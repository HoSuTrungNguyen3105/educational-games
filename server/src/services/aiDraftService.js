// services/aiDraftService.js — Hàng duyệt nội dung AI nháp (đợt 2 automation).
//
// Luồng: giáo viên/admin yêu cầu AI soạn bài học / bộ câu hỏi / game →
// nội dung được validate (đáp án duy nhất, điểm, trùng trong batch và
// trùng ngân hàng câu hỏi) rồi lưu ở trạng thái NHÁP chờ duyệt trong
// collection `ai_drafts`. KHÔNG tự xuất bản: chỉ khi bấm Duyệt mới
// publish bài học/game hoặc đưa câu hỏi vào ngân hàng; Từ chối bắt buộc
// kèm lý do. Mọi bước ghi audit (mảng `audit` trong draft + nhật ký hệ
// thống qua auditService).
//
// Nguồn tạo:
//  · source "groq" (mặc định): callAiBackend sẵn có
//    (/api/ai/generate-lesson, /api/ai/quizzes/generate), vẫn chịu cờ
//    system_config ai.enabled như routes/ai.js.
//  · source "n8n": POST sang automation.webhookUrl (admin cấu hình ở
//    trang Quản lý AI), ký HMAC-SHA256 bằng env AUTOMATION_WEBHOOK_SECRET
//    nếu có. Workflow n8n trả JSON cùng shape với đường Groq:
//    { lesson: {...} } | { questions: [...] } |
//    { game: { name, description, questions: [...] } } (bọc { data: … }
//    hoặc mảng câu hỏi trần cũng nhận).
//
// Các hàm validate/normalize ở đầu file là THUẦN (không chạm DB) để
// harness scripts/check-ai-drafts.mjs kiểm chứng không cần Mongo.
import { createHmac } from "node:crypto";
import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/response.js";
import { callAiBackend, aiProviderKind } from "./aiBackendService.js";
import { get as getConfigValue, isOn } from "./systemConfigService.js";
import * as lessonService from "./lessonService.js";
import * as gameService from "./gameService.js";
import * as questionService from "./questionService.js";
import * as questionBankService from "./questionBankService.js";
import { record as auditRecord } from "./auditService.js";

export const AI_DRAFTS_COLLECTION = "ai_drafts";
export const DRAFT_KINDS = ["lesson", "questions", "game"];
export const DRAFT_STATUSES = ["pending", "approved", "rejected"];
const DIFFICULTIES = ["easy", "medium", "hard"];
const N8N_TIMEOUT_MS = 60_000;

// Luật câu hỏi khớp ngân hàng câu hỏi (questionBankService.checkQuestion:
// 2–4 đáp án, không trùng, đáp án đúng phải trỏ vào một đáp án) + điểm
// 1–1000 như pipeline sinh câu hỏi AI (aiDirectService QUIZ_LIMITS).
export const QUESTION_LIMITS = {
  maxContentLength: 500,
  maxOptionLength: 200,
  minOptions: 2,
  maxOptions: 4,
  minPoints: 1,
  maxPoints: 1000,
  defaultPoints: 100,
  minTimeLimit: 5,
  maxTimeLimit: 300,
  defaultTimeLimit: 20,
};

// ───────────────────────── Hàm thuần: chuẩn hoá đầu vào ─────────────────────────

const cleanStr = (v, max) => String(v ?? "").trim().slice(0, max);

/**
 * Chuẩn hoá body POST /generate. Ném httpError 400 với message rõ ràng
 * khi thiếu/sai — route chỉ việc chuyển thành envelope lỗi.
 */
export function normalizeGenerateInput(body = {}) {
  const kind = cleanStr(body.kind, 16).toLowerCase();
  if (!DRAFT_KINDS.includes(kind)) {
    throw httpError(`kind phải là một trong: ${DRAFT_KINDS.join(", ")}`, 400);
  }
  const subject = cleanStr(body.subject, 100);
  if (!subject) throw httpError("Vui lòng nhập môn học (subject).", 400);
  const topic = cleanStr(body.topic, 200);
  if (!topic) throw httpError("Vui lòng nhập chủ đề (topic).", 400);
  const grade = Number(body.grade);
  // Bài học chỉ lớp 1–5 (schema lessons + directGenerateLesson); câu
  // hỏi/game nhận 1–12 như endpoint quizzes/generate hiện có.
  const maxGrade = kind === "lesson" ? 5 : 12;
  if (!Number.isInteger(grade) || grade < 1 || grade > maxGrade) {
    throw httpError(`grade phải là số nguyên từ 1 đến ${maxGrade}.`, 400);
  }
  const difficultyRaw = cleanStr(body.difficulty, 16).toLowerCase();
  const difficulty = DIFFICULTIES.includes(difficultyRaw) ? difficultyRaw : "medium";
  const countRaw = Number(body.count);
  const count = Number.isFinite(countRaw) && countRaw > 0
    ? Math.max(1, Math.min(20, Math.trunc(countRaw)))
    : 5;
  const source = cleanStr(body.source, 16).toLowerCase() === "n8n" ? "n8n" : "groq";
  const prompt = cleanStr(body.prompt, 2000);
  const length = cleanStr(body.length, 32) || undefined;
  return { kind, subject, grade, topic, difficulty, count, source, prompt, length };
}

// ───────────────────────── Hàm thuần: validate câu hỏi ─────────────────────────

/** Gập khoảng trắng + hoa/thường để so trùng (như squeeze ở aiDirectService). */
export function squeezeText(value) {
  return String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

function optionText(raw) {
  if (raw == null) return "";
  if (typeof raw === "string") return raw.trim();
  return String(raw.content ?? raw.text ?? raw.label ?? "").trim();
}

function correctOptionText(q) {
  const opts = Array.isArray(q?.options) ? q.options : [];
  const hit = opts.find((o) => o && typeof o === "object" && o.id != null && String(o.id) === String(q.correctAnswer));
  return hit ? optionText(hit) : "";
}

/**
 * Chữ ký chống trùng: nội dung + đáp án đúng dạng chữ (cùng ý tưởng
 * sig() trong questionBankService.createMany, gập thêm khoảng trắng).
 * Dùng cho cả câu trong batch lẫn câu đã có trong ngân hàng.
 */
export function questionSignature(q) {
  return `${squeezeText(q?.content)}|${squeezeText(correctOptionText(q))}`;
}

/**
 * Validate MỘT câu hỏi thô (từ AI/n8n). Trả { question } đã chuẩn hoá
 * hoặc { errors: [...] } — không ném lỗi để batch báo được từng câu.
 * Đáp án đúng nhận 3 dạng: correctAnswer = id đáp án, correctAnswer =
 * nguyên văn đáp án (shape AI Groq), hoặc cờ isCorrect/correct trên đáp
 * án (shape n8n hay trả). Hơn một đáp án đúng → loại câu.
 */
export function validateQuestion(raw, meta = {}) {
  const errors = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { errors: ["Câu hỏi không phải object hợp lệ"] };
  }
  const content = cleanStr(raw.content ?? raw.question, QUESTION_LIMITS.maxContentLength);
  if (!content) errors.push("Thiếu nội dung câu hỏi");

  const rawOptions = Array.isArray(raw.options) ? raw.options : [];
  const texts = rawOptions.map(optionText);
  if (texts.length < QUESTION_LIMITS.minOptions || texts.length > QUESTION_LIMITS.maxOptions) {
    errors.push(`Cần ${QUESTION_LIMITS.minOptions}–${QUESTION_LIMITS.maxOptions} đáp án (đang có ${texts.length})`);
  }
  if (texts.some((t) => !t)) errors.push("Có đáp án đang để trống");
  if (texts.some((t) => t.length > QUESTION_LIMITS.maxOptionLength)) {
    errors.push(`Có đáp án dài quá ${QUESTION_LIMITS.maxOptionLength} ký tự`);
  }
  const squeezed = texts.map(squeezeText);
  if (new Set(squeezed).size !== squeezed.length) errors.push("Có đáp án trùng nhau");

  // Xác định đáp án đúng duy nhất.
  const flagged = rawOptions
    .map((o, i) => (o && typeof o === "object" && (o.isCorrect === true || o.correct === true) ? i : -1))
    .filter((i) => i >= 0);
  let correctIndex = -1;
  if (flagged.length > 1) {
    errors.push("Có nhiều hơn một đáp án được đánh dấu đúng");
  } else if (flagged.length === 1) {
    correctIndex = flagged[0];
  }
  const rawCorrect = raw.correctAnswer ?? raw.correct_answer;
  if (rawCorrect != null && String(rawCorrect).trim() !== "") {
    const byId = rawOptions.findIndex(
      (o) => o && typeof o === "object" && o.id != null && String(o.id) === String(rawCorrect),
    );
    const byText = squeezed.indexOf(squeezeText(rawCorrect));
    const resolved = byId >= 0 ? byId : byText;
    if (resolved < 0) {
      errors.push("Đáp án đúng không khớp với đáp án nào");
    } else if (correctIndex >= 0 && correctIndex !== resolved) {
      errors.push("Đáp án đúng bị khai hai nơi mâu thuẫn nhau");
    } else {
      correctIndex = resolved;
    }
  }
  if (correctIndex < 0 && !errors.some((e) => e.includes("đáp án đúng") || e.includes("Đáp án đúng"))) {
    errors.push("Chưa xác định được đáp án đúng duy nhất");
  }

  let points = QUESTION_LIMITS.defaultPoints;
  if (raw.points != null && raw.points !== "") {
    points = Number(raw.points);
    if (!Number.isFinite(points) || points < QUESTION_LIMITS.minPoints || points > QUESTION_LIMITS.maxPoints) {
      errors.push(`Điểm phải từ ${QUESTION_LIMITS.minPoints} đến ${QUESTION_LIMITS.maxPoints}`);
    } else {
      points = Math.trunc(points);
    }
  }
  let timeLimit = QUESTION_LIMITS.defaultTimeLimit;
  if (raw.timeLimit != null && raw.timeLimit !== "") {
    const t = Number(raw.timeLimit);
    if (Number.isFinite(t)) {
      timeLimit = Math.max(QUESTION_LIMITS.minTimeLimit, Math.min(QUESTION_LIMITS.maxTimeLimit, Math.trunc(t)));
    }
  }

  if (errors.length) return { errors };

  const options = texts.map((text) => ({ id: uid("answer"), content: text }));
  return {
    question: {
      id: uid("question"),
      content,
      inputMode: "choice",
      options,
      correctAnswer: options[correctIndex].id,
      points,
      timeLimit,
      explanation: cleanStr(raw.explanation, 300),
      subject: cleanStr(raw.subject ?? meta.subject, 100),
      category: cleanStr(raw.category ?? meta.topic, 200),
      difficulty: DIFFICULTIES.includes(cleanStr(raw.difficulty ?? meta.difficulty, 16).toLowerCase())
        ? cleanStr(raw.difficulty ?? meta.difficulty, 16).toLowerCase()
        : "medium",
      grade: Number.isInteger(Number(raw.grade ?? meta.grade)) ? Number(raw.grade ?? meta.grade) : null,
      tags: ["ai-draft"],
    },
  };
}

/**
 * Validate cả batch: từng câu theo validateQuestion + trùng trong batch
 * + trùng ngân hàng (existingSignatures = Set chữ ký câu đã có).
 * Câu lỗi/trùng bị loại và ghi rõ lý do; câu đạt giữ nguyên thứ tự.
 */
export function validateQuestionBatch(rawQuestions, { existingSignatures = new Set(), meta = {} } = {}) {
  const list = Array.isArray(rawQuestions) ? rawQuestions : [];
  const valid = [];
  const rejected = [];
  const seenInBatch = new Set();
  let duplicatesInBatch = 0;
  let duplicatesInBank = 0;

  list.forEach((raw, index) => {
    const { question, errors } = validateQuestion(raw, meta);
    if (errors) {
      rejected.push({ index, content: cleanStr(raw?.content ?? raw?.question, 120), errors });
      return;
    }
    const sig = questionSignature(question);
    if (seenInBatch.has(sig)) {
      duplicatesInBatch += 1;
      rejected.push({ index, content: question.content.slice(0, 120), errors: ["Trùng với câu khác trong cùng đợt tạo"] });
      return;
    }
    if (existingSignatures.has(sig)) {
      duplicatesInBank += 1;
      rejected.push({ index, content: question.content.slice(0, 120), errors: ["Đã có câu tương tự trong ngân hàng câu hỏi"] });
      return;
    }
    seenInBatch.add(sig);
    valid.push(question);
  });

  const warnings = [];
  if (rejected.length) warnings.push(`${rejected.length}/${list.length} câu bị loại khi kiểm tra (xem chi tiết từng câu).`);
  if (duplicatesInBatch) warnings.push(`${duplicatesInBatch} câu trùng nhau trong cùng đợt tạo.`);
  if (duplicatesInBank) warnings.push(`${duplicatesInBank} câu đã có trong ngân hàng câu hỏi.`);
  return {
    valid,
    rejected,
    warnings,
    duplicatesInBatch,
    duplicatesInBank,
    total: list.length,
  };
}

/**
 * Bóc payload n8n trả về về đúng shape nội bộ theo kind. Thuần — harness
 * kiểm chứng các shape. Trả null khi không nhận diện được.
 */
export function extractSourcePayload(kind, data) {
  let root = data;
  if (root && typeof root === "object" && !Array.isArray(root) && root.data != null
    && root.lesson == null && root.questions == null && root.game == null) {
    root = root.data;
  }
  if (kind === "lesson") {
    if (root?.lesson && typeof root.lesson === "object") return { lesson: root.lesson, meta: root.meta || null };
    if (root && typeof root === "object" && Array.isArray(root.pages)) return { lesson: root, meta: null };
    return null;
  }
  if (kind === "questions") {
    if (Array.isArray(root)) return { questions: root, meta: null };
    if (Array.isArray(root?.questions)) return { questions: root.questions, meta: root.meta || null };
    return null;
  }
  if (kind === "game") {
    if (root?.game && typeof root.game === "object") {
      return { game: root.game, questions: Array.isArray(root.game.questions) ? root.game.questions : root.questions, meta: root.meta || null };
    }
    if (Array.isArray(root?.questions)) return { game: {}, questions: root.questions, meta: root.meta || null };
    if (Array.isArray(root)) return { game: {}, questions: root, meta: null };
    return null;
  }
  return null;
}

// ───────────────────────── Nguồn tạo nội dung ─────────────────────────

async function assertAiEnabledForGroq() {
  let on = false;
  try {
    on = await isOn("ai.enabled");
  } catch {
    on = false;
  }
  if (!on) {
    throw httpError("Trợ lý AI đang được cấu hình, chưa sử dụng được. Bạn vẫn học và chơi game bình thường.", 503);
  }
}

async function generateViaGroq(input, req) {
  await assertAiEnabledForGroq();
  if (input.kind === "lesson") {
    if (aiProviderKind() === "ai-service") {
      throw httpError("Tạo bài học bằng AI hiện chỉ hỗ trợ khi AI chạy ở đường trực tiếp (Groq/Ollama Cloud).", 503);
    }
    const prompt = input.prompt
      || `Soạn bài học về chủ đề "${input.topic}" cho học sinh lớp ${input.grade}, độ khó ${input.difficulty}.`;
    const data = await callAiBackend("/api/ai/generate-lesson", {
      prompt: prompt.slice(0, 2000),
      subject: input.subject.slice(0, 100),
      gradeLevel: input.grade,
      length: input.length,
    }, req);
    const payload = extractSourcePayload("lesson", data);
    if (!payload) throw httpError("AI trả về bài học không đúng cấu trúc. Hãy thử lại.", 502);
    return payload;
  }
  const data = await callAiBackend("/api/ai/quizzes/generate", {
    subject: input.subject.slice(0, 80),
    grade: input.grade,
    topic: input.topic.slice(0, 120),
    difficulty: input.difficulty,
    count: input.count,
  }, req);
  const payload = extractSourcePayload(input.kind, data);
  if (!payload) throw httpError("AI trả về câu hỏi không đúng cấu trúc. Hãy thử lại.", 502);
  // Cảnh báo của pipeline sinh câu hỏi (câu bị loại, cần chọn đáp án tay…)
  // đi theo meta để gộp vào validation của draft.
  if (Array.isArray(data?.warnings)) payload.meta = { ...(payload.meta || {}), warnings: data.warnings };
  return payload;
}

async function generateViaN8n(input, actor) {
  let webhookUrl = "";
  try {
    webhookUrl = String((await getConfigValue("automation.webhookUrl", { fresh: true })) || "").trim();
  } catch {
    webhookUrl = "";
  }
  if (!/^https?:\/\/[^\s]+$/.test(webhookUrl)) {
    throw httpError("Chưa cấu hình automation.webhookUrl — admin nhập địa chỉ webhook n8n ở trang Quản lý AI rồi thử lại.", 503);
  }
  const body = JSON.stringify({
    event: "ai-draft.generate",
    kind: input.kind,
    subject: input.subject,
    grade: input.grade,
    topic: input.topic,
    difficulty: input.difficulty,
    count: input.count,
    prompt: input.prompt || undefined,
    requestedBy: { id: actor.id, role: actor.role },
    ts: new Date().toISOString(),
  });
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  const secret = String(process.env.AUTOMATION_WEBHOOK_SECRET || "").trim();
  if (secret) {
    headers["x-eduplay-signature"] = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), N8N_TIMEOUT_MS);
  let data = null;
  try {
    const res = await fetch(webhookUrl, { method: "POST", headers, body, signal: ctrl.signal });
    const text = await res.text().catch(() => "");
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) {
      throw httpError(`Webhook n8n trả lỗi HTTP ${res.status}. Kiểm tra workflow n8n rồi thử lại.`, 502);
    }
  } catch (e) {
    if (e?.status) throw e;
    throw httpError("Không gọi được webhook n8n — máy nhà đang tắt hoặc workflow chưa bật. Bật n8n rồi thử lại.", 502);
  } finally {
    clearTimeout(timer);
  }
  const payload = extractSourcePayload(input.kind, data);
  if (!payload) {
    throw httpError("Webhook n8n trả về dữ liệu không đúng cấu trúc mong đợi (lesson/questions/game). Kiểm tra node Respond của workflow.", 502);
  }
  return payload;
}

// ───────────────────────── Draft: tạo / liệt kê / duyệt ─────────────────────────

function auditEntry(action, actor, detail = "") {
  return {
    action,
    actorId: actor?.id || null,
    actorRole: actor?.role || null,
    at: new Date().toISOString(),
    ...(detail ? { detail: String(detail).slice(0, 300) } : {}),
  };
}

function serializeDraft(doc) {
  if (!doc) return null;
  const { _id, decidingAt, ...rest } = doc;
  return rest;
}

async function bankSignatures() {
  const docs = await getCollection("question_banks")
    .find({}, { projection: { content: 1, options: 1, correctAnswer: 1 } })
    .toArray();
  return new Set(docs.map(questionSignature));
}

async function insertDraft(doc, req) {
  await getCollection(AI_DRAFTS_COLLECTION).insertOne(doc);
  auditRecord({
    req,
    action: "ai_draft.generate",
    target: `ai-draft:${doc.id}`,
    message: `AI tạo nháp ${doc.kind}: ${doc.title}`,
    meta: { kind: doc.kind, source: doc.source, refId: doc.refId },
  }).catch(() => {});
  return serializeDraft(doc);
}

/**
 * Tạo một bản nháp AI chờ duyệt. KHÔNG xuất bản bất cứ thứ gì:
 * bài học/game tạo ở status draft, câu hỏi chỉ nằm trong payload draft.
 */
export async function generateDraft(body, actor, req) {
  const input = normalizeGenerateInput(body);
  const payload = input.source === "n8n"
    ? await generateViaN8n(input, actor)
    : await generateViaGroq(input, req);

  const now = new Date().toISOString();
  const base = {
    id: uid("ai-draft"),
    kind: input.kind,
    status: "pending",
    refId: null,
    refIds: [],
    title: "",
    subject: input.subject,
    grade: input.grade,
    topic: input.topic,
    difficulty: input.difficulty,
    source: input.source,
    createdBy: { id: actor.id, role: actor.role },
    rejectReason: null,
    decidedBy: null,
    decidedAt: null,
    audit: [auditEntry("generate", actor, `source=${input.source}`)],
    createdAt: now,
    updatedAt: now,
  };

  if (input.kind === "lesson") {
    const raw = payload.lesson || {};
    // Môn/lớp lấy từ lựa chọn của giáo viên, không tin bản echo của AI
    // (cùng nguyên tắc directGenerateLesson). Mô tả trống thì điền sẵn
    // để bước Duyệt không gãy vì thiếu description (publishLesson đòi).
    const lesson = await lessonService.createLesson(actor.id, {
      ...raw,
      title: cleanStr(raw.title, 200) || `Bài học ${input.topic} — ${input.subject} lớp ${input.grade}`,
      subject: input.subject,
      grade: input.grade,
      description: cleanStr(raw.description, 2000)
        || `Bài học AI soạn về "${input.topic}" (${input.subject} lớp ${input.grade}) — chờ giáo viên duyệt trước khi xuất bản.`,
      status: "draft",
    });
    const warnings = [...(payload.meta?.warnings || [])];
    if (!lesson.subjectId) {
      warnings.push(`Môn "${input.subject}" chưa khớp danh mục môn học — chọn lại môn cho bài trước khi duyệt xuất bản.`);
    }
    const publishErrors = await lessonService.collectPublishErrors(lesson).catch(() => []);
    for (const e of publishErrors) warnings.push(`Chưa đủ điều kiện xuất bản: ${e.message}`);
    return insertDraft({
      ...base,
      refId: lesson.id,
      title: lesson.title,
      payload: { lessonId: lesson.id, pages: Array.isArray(lesson.pages) ? lesson.pages.length : 0 },
      validation: {
        validCount: Array.isArray(lesson.pages) ? lesson.pages.length : 0,
        rejectedCount: 0,
        duplicatesInBatch: 0,
        duplicatesInBank: 0,
        warnings,
        rejected: [],
        publishErrors,
        aiMeta: payload.meta || null,
      },
    }, req);
  }

  // questions + game đều đi qua validate câu hỏi + chống trùng ngân hàng.
  const meta = { subject: input.subject, grade: input.grade, topic: input.topic, difficulty: input.difficulty };
  const check = validateQuestionBatch(payload.questions, {
    existingSignatures: await bankSignatures(),
    meta,
  });
  const warnings = [...(payload.meta?.warnings || []), ...check.warnings];
  if (check.valid.length === 0) {
    const err = httpError(
      "AI không tạo được câu hỏi nào đạt kiểm tra (đáp án/điểm/trùng lặp). Hãy đổi chủ đề hoặc thử lại.",
      422,
    );
    err.validation = { warnings, rejected: check.rejected };
    throw err;
  }
  const validation = {
    validCount: check.valid.length,
    rejectedCount: check.rejected.length,
    duplicatesInBatch: check.duplicatesInBatch,
    duplicatesInBank: check.duplicatesInBank,
    warnings,
    rejected: check.rejected,
    aiMeta: payload.meta || null,
  };

  if (input.kind === "questions") {
    return insertDraft({
      ...base,
      title: `Bộ câu hỏi ${input.subject} lớp ${input.grade}: ${input.topic} (${check.valid.length} câu)`,
      payload: { questions: check.valid },
      validation,
    }, req);
  }

  // game: tạo game draft + gắn câu hỏi thật vào collection questions
  // (gameMode quiz đọc từ đó) và ghi config truy vết nguồn AI.
  const gameName = cleanStr(payload.game?.name, 200)
    || `Game ${input.topic} — ${input.subject} lớp ${input.grade}`;
  const game = await gameService.create({
    name: gameName,
    description: cleanStr(payload.game?.description, 2000)
      || `Game AI soạn về "${input.topic}" (${input.subject} lớp ${input.grade}) — chờ giáo viên duyệt trước khi xuất bản.`,
    subject: input.subject,
    topic: input.topic,
    status: "draft",
    gameMode: "quiz",
    questionsCount: check.valid.length,
    config: {
      key: "ai-draft",
      schemaVersion: 1,
      values: {
        source: input.source,
        subject: input.subject,
        grade: input.grade,
        topic: input.topic,
        difficulty: input.difficulty,
        questionIds: check.valid.map((q) => q.id),
      },
    },
  });
  const gameId = String(game._id);
  await questionService.save(gameId, check.valid);
  return insertDraft({
    ...base,
    refId: gameId,
    title: gameName,
    payload: { gameId, questionIds: check.valid.map((q) => q.id) },
    validation,
  }, req);
}

/** Phạm vi nhìn: admin thấy mọi draft, giáo viên chỉ draft của mình. */
function scopeFilter(actor) {
  return actor?.role === "admin" ? {} : { "createdBy.id": actor.id };
}

export async function listDrafts(actor, { status, kind, limit } = {}) {
  const filter = { ...scopeFilter(actor) };
  if (DRAFT_KINDS.includes(kind)) filter.kind = kind;
  const lim = Math.max(1, Math.min(100, Number(limit) || 50));
  const coll = getCollection(AI_DRAFTS_COLLECTION);
  if (DRAFT_STATUSES.includes(status)) {
    const items = await coll.find({ ...filter, status }).sort({ createdAt: -1 }).limit(lim).toArray();
    return { items: items.map(serializeDraft), total: items.length };
  }
  // Mặc định: hàng chờ duyệt lên trước, kèm các bản vừa quyết gần đây
  // để trang Quản lý AI hiện được trạng thái đã duyệt/từ chối.
  const [pending, decided] = await Promise.all([
    coll.find({ ...filter, status: "pending" }).sort({ createdAt: -1 }).limit(lim).toArray(),
    coll.find({ ...filter, status: { $in: ["approved", "rejected"] } }).sort({ decidedAt: -1 }).limit(20).toArray(),
  ]);
  const items = [...pending, ...decided].slice(0, lim);
  return { items: items.map(serializeDraft), total: items.length, pendingCount: pending.length };
}

async function loadVisibleDraft(id, actor) {
  const doc = await getCollection(AI_DRAFTS_COLLECTION).findOne({ id: String(id || "") });
  if (!doc || (actor?.role !== "admin" && doc.createdBy?.id !== actor.id)) {
    throw httpError("Không tìm thấy bản nháp AI", 404);
  }
  return doc;
}

export async function getDraft(id, actor) {
  return serializeDraft(await loadVisibleDraft(id, actor));
}

/**
 * Chiếm quyền quyết một draft pending (chống hai lượt duyệt song song
 * chèn trùng vào ngân hàng). Thất bại giữa chừng phải releaseClaim để
 * draft quay lại hàng chờ thay vì kẹt.
 */
async function claimDraft(id, actor) {
  const doc = await loadVisibleDraft(id, actor);
  if (doc.status !== "pending") {
    throw httpError(`Bản nháp đã được ${doc.status === "approved" ? "duyệt" : "từ chối"} trước đó.`, 409);
  }
  const claimed = await getCollection(AI_DRAFTS_COLLECTION).findOneAndUpdate(
    { id: doc.id, status: "pending", decidingAt: { $exists: false } },
    { $set: { decidingAt: new Date().toISOString() } },
    { returnDocument: "after" },
  );
  if (!claimed) throw httpError("Bản nháp đang được xử lý bởi lượt duyệt khác. Tải lại danh sách rồi thử lại.", 409);
  return claimed;
}

async function releaseClaim(id) {
  await getCollection(AI_DRAFTS_COLLECTION)
    .updateOne({ id }, { $unset: { decidingAt: "" } })
    .catch(() => {});
}

async function finalizeDraft(id, actor, patch, req, action, message) {
  const now = new Date().toISOString();
  const updated = await getCollection(AI_DRAFTS_COLLECTION).findOneAndUpdate(
    { id },
    {
      $set: { ...patch, decidedBy: { id: actor.id, role: actor.role }, decidedAt: now, updatedAt: now },
      $unset: { decidingAt: "" },
      $push: { audit: auditEntry(action, actor, patch.rejectReason || "") },
    },
    { returnDocument: "after" },
  );
  auditRecord({
    req,
    action: `ai_draft.${action}`,
    target: `ai-draft:${id}`,
    message,
    meta: { kind: updated?.kind, refId: updated?.refId },
  }).catch(() => {});
  return serializeDraft(updated);
}

/**
 * Duyệt = xuất bản thật: bài học publishLesson, game status published,
 * câu hỏi vào ngân hàng (validate + chống trùng lại tại thời điểm duyệt
 * qua questionBankService.createMany mode merge).
 */
export async function approveDraft(id, actor, req) {
  const draft = await claimDraft(id, actor);
  try {
    let refIds = draft.refIds || [];
    let detail = "";
    if (draft.kind === "lesson") {
      // Quyền duyệt hàng chờ thay cho kiểm tra chủ sở hữu của
      // publishLesson (giáo viên duyệt hộ bài của đồng nghiệp được);
      // người duyệt thật vẫn ghi trong audit/decidedBy.
      const ownerActor = { id: draft.createdBy?.id, role: actor.role };
      const lesson = await lessonService.publishLesson(draft.refId, ownerActor);
      detail = `Đã xuất bản bài học "${lesson.title}"`;
    } else if (draft.kind === "game") {
      const game = await gameService.get(draft.refId);
      if (!game) throw httpError("Game nháp không còn tồn tại — không duyệt được.", 409);
      const questions = await questionService.listByGame(draft.refId);
      if (!questions.length) throw httpError("Game nháp chưa có câu hỏi nào — không xuất bản được.", 409);
      await gameService.update(draft.refId, { status: "published", questionsCount: questions.length });
      detail = `Đã xuất bản game "${game.name}" (${questions.length} câu)`;
    } else {
      const questions = Array.isArray(draft.payload?.questions) ? draft.payload.questions : [];
      if (!questions.length) throw httpError("Bản nháp không còn câu hỏi nào để đưa vào ngân hàng.", 409);
      const result = await questionBankService.createMany(questions, { mode: "merge" });
      if (result.created === 0) {
        throw httpError("Toàn bộ câu hỏi đã có trong ngân hàng hoặc không còn hợp lệ — không có câu mới nào được thêm.", 409);
      }
      const inserted = await getCollection("question_banks")
        .find({ id: { $in: questions.map((q) => q.id) } }, { projection: { id: 1 } })
        .toArray();
      refIds = inserted.map((d) => d.id);
      detail = `Đã đưa ${result.created} câu vào ngân hàng${result.skipped ? `, bỏ qua ${result.skipped} câu trùng/lỗi` : ""}`;
    }
    const updated = await finalizeDraft(
      draft.id, actor,
      { status: "approved", refIds },
      req, "approve", detail,
    );
    return { draft: updated, detail };
  } catch (e) {
    await releaseClaim(draft.id);
    throw e;
  }
}

/** Từ chối: bắt buộc lý do; nội dung nháp giữ nguyên trạng thái draft. */
export async function rejectDraft(id, actor, reason, req) {
  const cleanReason = cleanStr(reason, 500);
  if (!cleanReason) throw httpError("Vui lòng nhập lý do từ chối.", 400);
  const draft = await claimDraft(id, actor);
  try {
    const updated = await finalizeDraft(
      draft.id, actor,
      { status: "rejected", rejectReason: cleanReason },
      req, "reject", `Đã từ chối nháp ${draft.kind}: ${draft.title} — ${cleanReason}`,
    );
    return { draft: updated, detail: "Đã từ chối bản nháp." };
  } catch (e) {
    await releaseClaim(draft.id);
    throw e;
  }
}

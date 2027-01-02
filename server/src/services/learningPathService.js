// learningPathService.js — Mục 1–3 (28/12/2026):
//  1. Bản đồ kỹ năng + kiểm tra xếp lớp (skill map / placement):
//     kỹ năng = chủ đề của câu ngân hàng (category, thiếu thì nhãn môn —
//     ĐÚNG luật heatmap/remediation), xếp theo môn + lớp; placement lấy
//     câu dễ→khó của một môn, chấm phía server, lưu mức + kỹ năng nên
//     bắt đầu. Không khoá cứng kỹ năng nào (bé vẫn học tự do như cũ).
//  2. Câu hỏi dùng nhiều ngữ cảnh + ôn câu sai đến hạn (multi-use /
//     wrong-due): CÙNG một câu ngân hàng dùng được ở placement, luyện
//     tập, gỡ điểm nghẽn và ôn câu sai; mọi lượt trả lời ghi vào
//     `learning_path_attempts` kèm ngữ cảnh, lần luyện sau ưu tiên câu
//     lâu chưa gặp (xoay vòng, tránh lặp). Trả lời sai → vào sổ câu sai
//     sẵn có (`wrong_answers`) kèm lịch ôn cách quãng 1→3→7→14 ngày;
//     ôn đúng tăng streak + giãn lịch, đúng 3 lần liên tiếp = đã thuộc.
//  3. Gỡ điểm nghẽn (bottleneck remediation): kỹ năng có độ chính xác
//     thấp / nhiều câu sai được gắn cờ kèm kế hoạch: luyện câu CƠ BẢN
//     cùng chủ đề (dùng lại findTopicEasyQuestions của gói can thiệp
//     giáo viên), bài học đã xuất bản cùng môn/lớp, kỹ năng nền lớp
//     thấp hơn cùng môn, và số câu sai đang đến hạn phải ôn trước.
// Mọi dữ liệu chỉ của chính học sinh đăng nhập (userId từ token).
import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/response.js";
import { subjectLabelOf } from "./heatmapService.js";
import { findTopicEasyQuestions } from "./remediationService.js";
import { placementLevel, nextReviewSchedule, isBottleneck } from "./learningPathLogic.js";

const ATTEMPTS = "learning_path_attempts";
const PROFILES = "learning_path_profiles";
const WRONG = "wrong_answers";
const DIFF_RANK = { easy: 0, medium: 1, hard: 2 };

const norm = (v) => String(v || "").trim();
// Category trong DB có bản dính chữ ("Địa líViệt Nam") → tách khoảng
// trắng trước chữ hoa đứng sau chữ thường khi hiển thị kỹ năng.
export const skillOfQuestion = (q) =>
  (norm(q?.category) || subjectLabelOf(q?.subject) || "Chưa phân chủ đề")
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");
export const subjectOfQuestion = (q) => subjectLabelOf(q?.subject) || "Khác";
const isUsable = (q) =>
  norm(q?.content) &&
  Array.isArray(q?.options) &&
  q.options.filter((o) => norm(o?.content)).length >= 2 &&
  q.options.some((o) => o?.id === q.correctAnswer);

async function loadBank() {
  const docs = await getCollection("question_banks").find({}).toArray();
  return docs.filter(isUsable);
}

async function loadLessonsBySubject() {
  const [subjects, lessons] = await Promise.all([
    getCollection("subjects").find({}).toArray().catch(() => []),
    getCollection("lessons").find({ status: "published" }).toArray().catch(() => []),
  ]);
  const nameById = new Map(subjects.map((s) => [String(s._id), s.name]));
  return lessons.map((l) => ({
    id: l.id, title: l.title || "", grade: l.grade ?? null,
    subjectName: nameById.get(String(l.subjectId)) || "",
  }));
}

const publicQuestion = (q) => ({
  id: q.id, content: q.content, difficulty: q.difficulty || "medium",
  grade: q.grade ?? null, skill: skillOfQuestion(q), subject: subjectOfQuestion(q),
  options: q.options.map((o) => ({ id: o.id, content: o.content })),
});

/** Ghi lượt trả lời + (nếu sai) đẩy vào sổ câu sai kèm lịch ôn. */
async function recordAnswer(userId, q, answerId, mode) {
  const correct = String(answerId || "") === String(q.correctAnswer);
  const now = new Date();
  await getCollection(ATTEMPTS).insertOne({
    id: uid("lpa"), userId, mode, questionId: q.id,
    skill: skillOfQuestion(q), subject: subjectOfQuestion(q),
    difficulty: q.difficulty || "medium", correct, at: now,
  });
  if (!correct) {
    const correctText = norm(q.options.find((o) => o.id === q.correctAnswer)?.content);
    const yourText = norm(q.options.find((o) => o.id === answerId)?.content);
    const col = getCollection(WRONG);
    const existing = await col.findOne({ userId, question: norm(q.content), correctAnswer: correctText });
    const sched = nextReviewSchedule({ correct: false, now });
    if (existing) {
      await col.updateOne({ id: existing.id }, {
        $inc: { count: 1 },
        $set: { lastAt: now, yourAnswer: yourText, subject: subjectOfQuestion(q), skill: skillOfQuestion(q), questionId: q.id, streak: 0, intervalDays: sched.intervalDays, dueAt: sched.dueAt },
      });
    } else {
      await col.insertOne({
        id: uid("wa"), userId, question: norm(q.content), correctAnswer: correctText,
        yourAnswer: yourText, subject: subjectOfQuestion(q), skill: skillOfQuestion(q),
        questionId: q.id, source: `learning-path:${mode}`, count: 1,
        streak: 0, intervalDays: sched.intervalDays, dueAt: sched.dueAt,
        createdAt: now, lastAt: now,
      });
    }
  }
  return correct;
}

async function gradeAnswers(userId, answers, mode) {
  const bank = await loadBank();
  const byId = new Map(bank.map((q) => [q.id, q]));
  const results = [];
  for (const a of Array.isArray(answers) ? answers.slice(0, 30) : []) {
    const q = byId.get(a?.questionId);
    if (!q) continue;
    const correct = await recordAnswer(userId, q, a.answer, mode);
    results.push({
      questionId: q.id, skill: skillOfQuestion(q), difficulty: q.difficulty || "medium",
      correct, correctAnswer: q.correctAnswer,
      explanation: norm(q.explanation),
    });
  }
  if (!results.length) throw httpError("Không có câu trả lời hợp lệ", 400);
  return results;
}

/** 1+3. Bản đồ kỹ năng của bé: mức thành thạo, trạng thái, điểm nghẽn + kế hoạch gỡ. */
export async function getSkillMap(userId) {
  const [bank, attempts, wrong, lessons, profile] = await Promise.all([
    loadBank(),
    getCollection(ATTEMPTS).find({ userId }).toArray(),
    getCollection(WRONG).find({ userId }).toArray(),
    loadLessonsBySubject(),
    getCollection(PROFILES).findOne({ userId }),
  ]);
  const now = Date.now();
  const skills = new Map();
  for (const q of bank) {
    const key = skillOfQuestion(q);
    if (!skills.has(key)) {
      skills.set(key, {
        skill: key, subject: subjectOfQuestion(q), grades: new Set(),
        questionCount: 0, easyCount: 0, attempts: 0, correct: 0,
        contexts: new Set(), wrongCount: 0, dueCount: 0,
      });
    }
    const s = skills.get(key);
    s.questionCount += 1;
    if ((q.difficulty || "medium") === "easy") s.easyCount += 1;
    if (q.grade != null) s.grades.add(Number(q.grade));
  }
  for (const a of attempts) {
    const s = skills.get(a.skill);
    if (!s) continue;
    s.attempts += 1;
    if (a.correct) s.correct += 1;
    if (a.mode) s.contexts.add(a.mode);
  }
  for (const w of wrong) {
    const s = skills.get(w.skill || w.subject);
    if (!s) continue;
    s.wrongCount += Number(w.count) || 1;
    if (!w.dueAt || new Date(w.dueAt).getTime() <= now) s.dueCount += 1;
  }
  const list = [...skills.values()].map((s) => {
    const accuracy = s.attempts ? s.correct / s.attempts : null;
    const mastery = s.attempts ? Math.round(((s.correct + 1) / (s.attempts + 2)) * 100) : null;
    const bottleneck = isBottleneck({ attempts: s.attempts, accuracy, wrongCount: s.wrongCount });
    const grades = [...s.grades].sort((a, b) => a - b);
    const lesson = lessons.find((l) =>
      l.subjectName && (l.subjectName === s.subject || s.subject.includes(l.subjectName) || l.subjectName.includes(s.subject)) &&
      (l.grade == null || !grades.length || grades.includes(Number(l.grade))));
    return {
      skill: s.skill, subject: s.subject, grades,
      questionCount: s.questionCount, easyCount: s.easyCount,
      attempts: s.attempts, accuracy: accuracy == null ? null : Math.round(accuracy * 100),
      mastery, wrongCount: s.wrongCount, dueCount: s.dueCount,
      contextsUsed: [...s.contexts],
      status: bottleneck ? "bottleneck"
        : mastery != null && mastery >= 85 && s.attempts >= 5 ? "mastered"
        : s.attempts > 0 ? "in-progress" : "not-started",
      bottleneck,
      remediation: bottleneck ? {
        easyQuestionCount: s.easyCount,
        dueReviewCount: s.dueCount,
        lesson: lesson ? { id: lesson.id, title: lesson.title, grade: lesson.grade } : null,
        prerequisiteSkill: null, // điền ở dưới khi đã có đủ danh sách
        steps: [
          ...(s.dueCount ? [`Ôn ${s.dueCount} câu sai đã đến hạn trước`] : []),
          ...(lesson ? [`Học lại bài “${lesson.title}”`] : []),
          `Luyện câu cơ bản của “${s.skill}” (${s.easyCount} câu)`,
        ],
      } : null,
    };
  }).sort((a, b) =>
    a.subject.localeCompare(b.subject, "vi") ||
    (a.grades[0] ?? 99) - (b.grades[0] ?? 99) ||
    a.skill.localeCompare(b.skill, "vi"));
  for (const s of list) {
    if (!s.remediation) continue;
    const pre = list
      .filter((o) => o.subject === s.subject && o.skill !== s.skill &&
        (o.grades[0] ?? 99) < (s.grades[0] ?? 99))
      .sort((a, b) => (b.grades[0] ?? 0) - (a.grades[0] ?? 0))[0];
    s.remediation.prerequisiteSkill = pre ? pre.skill : null;
    if (pre) s.remediation.steps.push(`Nếu vẫn khó, ôn kỹ năng nền “${pre.skill}”`);
  }
  const subjects = [...new Set(list.map((s) => s.subject))];
  return {
    subjects,
    skills: list,
    placements: profile?.placements || {},
    dueReviewTotal: wrong.filter((w) => !w.dueAt || new Date(w.dueAt).getTime() <= now).length,
    bottleneckCount: list.filter((s) => s.bottleneck).length,
    nextRecommended: list.find((s) => s.bottleneck)?.skill
      || list.find((s) => s.status === "in-progress")?.skill
      || list.find((s) => s.status === "not-started")?.skill || null,
  };
}

/** 1. Đề xếp lớp một môn: tối đa 8 câu trải dễ→khó, không kèm đáp án. */
export async function getPlacement(userId, subject) {
  const bank = await loadBank();
  const pool = bank.filter((q) => !subject || subjectOfQuestion(q) === subject);
  if (!pool.length) throw httpError("Môn này chưa có câu hỏi để xếp lớp", 404);
  const byDiff = { easy: [], medium: [], hard: [] };
  for (const q of pool) (byDiff[q.difficulty] || byDiff.medium).push(q);
  const picked = [];
  for (const [diff, take] of [["easy", 3], ["medium", 3], ["hard", 2]]) {
    picked.push(...byDiff[diff].slice(0, take));
  }
  if (picked.length < 4) { // môn ít câu: lấy thêm bất kỳ cho đủ tối thiểu
    for (const q of pool) {
      if (picked.length >= Math.min(8, pool.length)) break;
      if (!picked.includes(q)) picked.push(q);
    }
  }
  picked.sort((a, b) => (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1));
  return { subject: subject || subjectOfQuestion(picked[0]), questions: picked.map(publicQuestion) };
}

export async function submitPlacement(userId, { subject, answers } = {}) {
  const results = await gradeAnswers(userId, answers, "placement");
  const correct = results.filter((r) => r.correct);
  const scorePct = Math.round((correct.length / results.length) * 100);
  const hardest = correct.reduce((m, r) => Math.max(m, DIFF_RANK[r.difficulty] ?? 1), -1);
  const level = placementLevel(scorePct, hardest);
  const weakSkill = results.find((r) => !r.correct)?.skill || results[0]?.skill || null;
  const subj = norm(subject) || "Khác";
  const entry = { level, scorePct, recommendedSkill: weakSkill, at: new Date() };
  await getCollection(PROFILES).updateOne(
    { userId },
    { $set: { userId, [`placements.${subj}`]: entry, updatedAt: new Date() } },
    { upsert: true },
  );
  return { subject: subj, ...entry, total: results.length, correctCount: correct.length, results };
}

/** 2+3. Luyện tập một kỹ năng (mode practice/remediation): ưu tiên câu lâu chưa gặp. */
export async function getPractice(userId, { skill, mode = "practice" } = {}) {
  const key = norm(skill);
  if (!key) throw httpError("Thiếu kỹ năng (skill)", 400);
  let pool;
  if (mode === "remediation") {
    pool = (await findTopicEasyQuestions(key)).filter(isUsable);
    if (!pool.length) throw httpError(`Chủ đề “${key}” chưa có câu cơ bản để gỡ điểm nghẽn`, 404);
  } else {
    pool = (await loadBank()).filter((q) => skillOfQuestion(q) === key);
    if (!pool.length) throw httpError(`Kỹ năng “${key}” chưa có câu hỏi`, 404);
  }
  const seen = await getCollection(ATTEMPTS)
    .find({ userId, questionId: { $in: pool.map((q) => q.id) } })
    .sort({ at: -1 }).toArray();
  const lastSeen = new Map();
  for (const a of seen) if (!lastSeen.has(a.questionId)) lastSeen.set(a.questionId, new Date(a.at).getTime());
  const ordered = [...pool].sort((a, b) =>
    (lastSeen.get(a.id) || 0) - (lastSeen.get(b.id) || 0) ||
    (DIFF_RANK[a.difficulty] ?? 1) - (DIFF_RANK[b.difficulty] ?? 1));
  return { skill: key, mode, questions: ordered.slice(0, 8).map(publicQuestion) };
}

export async function submitPractice(userId, { answers, mode = "practice" } = {}) {
  const safeMode = mode === "remediation" ? "remediation" : "practice";
  const results = await gradeAnswers(userId, answers, safeMode);
  const correctCount = results.filter((r) => r.correct).length;
  return {
    mode: safeMode, total: results.length, correctCount,
    scorePct: Math.round((correctCount / results.length) * 100), results,
    wrongSaved: results.length - correctCount,
  };
}

/** 2. Câu sai ĐẾN HẠN ôn (dueAt trống = bản ghi cũ, coi như đến hạn ngay). */
export async function getDueReviews(userId) {
  const now = new Date();
  const [wrong, bank] = await Promise.all([
    getCollection(WRONG).find({ userId }).sort({ dueAt: 1, lastAt: 1 }).toArray(),
    loadBank(),
  ]);
  const byId = new Map(bank.map((q) => [q.id, q]));
  const byContent = new Map(bank.map((q) => [norm(q.content), q]));
  const due = wrong.filter((w) => !w.dueAt || new Date(w.dueAt) <= now);
  return {
    total: due.length,
    upcoming: wrong.length - due.length,
    items: due.slice(0, 20).map((w) => {
      const q = byId.get(w.questionId) || byContent.get(norm(w.question));
      return {
        id: w.id, question: w.question, subject: w.subject || "", skill: w.skill || w.subject || "",
        count: w.count || 1, streak: w.streak || 0, dueAt: w.dueAt || null,
        // Có câu ngân hàng khớp → ôn dạng trắc nghiệm chấm server;
        // không khớp → thẻ lật tự kiểm tra (đáp án chỉ hiện khi bé bấm xem).
        options: q ? q.options.map((o) => ({ id: o.id, content: o.content })) : null,
        correctAnswerText: q ? null : w.correctAnswer,
      };
    }),
  };
}

/** 2. Trả lời một câu ôn đến hạn: đúng giãn lịch/đã thuộc, sai hẹn lại ngày mai. */
export async function answerReview(userId, wrongId, { answer, correct: selfCorrect } = {}) {
  const col = getCollection(WRONG);
  const w = await col.findOne({ id: String(wrongId || ""), userId });
  if (!w) throw httpError("Không tìm thấy câu sai này trong sổ của bé", 404);
  const bank = await loadBank();
  const q = bank.find((x) => x.id === w.questionId) || bank.find((x) => norm(x.content) === norm(w.question));
  let correct;
  if (q && answer != null) {
    correct = await recordAnswer(userId, q, answer, "review");
  } else if (typeof selfCorrect === "boolean") {
    correct = selfCorrect;
    await getCollection(ATTEMPTS).insertOne({
      id: uid("lpa"), userId, mode: "review", questionId: w.questionId || null,
      skill: w.skill || w.subject || "", subject: w.subject || "",
      difficulty: "medium", correct, at: new Date(),
    });
  } else {
    throw httpError("Thiếu đáp án ôn tập", 400);
  }
  const sched = nextReviewSchedule({ correct, streak: w.streak || 0 });
  if (sched.mastered) {
    await col.deleteOne({ id: w.id, userId });
    return { correct, mastered: true, streak: sched.streak, message: "Giỏi lắm! Câu này đã thuộc rồi 🎉" };
  }
  await col.updateOne({ id: w.id, userId }, {
    // Đường trắc nghiệm sai đã được recordAnswer tăng count + hẹn lại rồi.
    ...(correct || (q && answer != null) ? {} : { $inc: { count: 1 } }),
    $set: { streak: sched.streak, intervalDays: sched.intervalDays, dueAt: sched.dueAt, lastAt: new Date() },
  });
  return {
    correct, mastered: false, streak: sched.streak,
    intervalDays: sched.intervalDays, dueAt: sched.dueAt,
    correctAnswerText: w.correctAnswer,
  };
}

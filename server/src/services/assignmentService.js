import { getCollection } from "../db.js";
import { isAnswerCorrect } from "../lib/gradeAnswer.js";
import { getClassStudents } from "./classService.js";
import { assignmentProgress } from "./metricsDefinitions.js";
export { assignmentProgress };
import { awardExamRank, ensureRankBackfill, getClassRankOf } from "./rankService.js";

import { uid } from "../utils/id.js";
import { normalizeDeadline, parseDateVn } from "../lib/dateTimeVn.js";

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Bài giao chọn template, không còn gắn với game. Docs cũ vẫn còn field
 * `gameId` trong DB → bỏ khỏi mọi response để client chỉ thấy templateId.
 * Bỏ luôn `_id`: trước đây doc mang HAI id khác nhau (`_id: uid(...)` và
 * `id: uid(...)` là 2 lần gọi uid riêng) khiến API trả 2 định danh cho
 * cùng một bài. Nay `id` là định danh DUY NHẤT (mọi truy vấn đều theo
 * `id`); `_id` của Mongo chỉ còn là việc nội bộ của DB.
 */
function withoutGame(doc) {
  if (!doc) return doc;
  const { gameId: _gameId, _id: _mongoId, ...rest } = doc;
  return rest;
}

/** Bài nộp cũng chỉ còn MỘT định danh `id` — bỏ `_id` khỏi response. */
function publicSubmission(doc) {
  if (!doc) return doc;
  const { _id: _mongoId, ...rest } = doc;
  return rest;
}

// ── Assignment CRUD ──

// ── Nối môn học bằng subjectId (cùng quy ước với games, PR #94) ──────
// Collection `subjects` là nguồn tên chuẩn: bản ghi giữ subjectId + bản
// sao tên (subject). Đổi tên môn ở subjects thì tên hiển thị theo tên mới
// khi resolve ở các đường đọc có áp dụng; ở đây chuẩn hoá lúc GHI.
async function loadSubjectMaps() {
  const docs = await getCollection("subjects").find({}).toArray();
  const byId = new Map();
  const byName = new Map();
  for (const d of docs) {
    const id = d._id.toString();
    byId.set(id, d.name);
    if (d.name && !byName.has(d.name)) byName.set(d.name, id);
  }
  return { byId, byName };
}

// - subjectId hợp lệ → subject = tên HIỆN TẠI của môn đó
// - chưa có subjectId mà tên khớp một môn → suy ra subjectId từ tên
// - không khớp gì → giữ nguyên subject cũ, subjectId = null
function resolveSubjectFields(source, maps) {
  const rawId = source.subjectId ? String(source.subjectId) : "";
  if (rawId && maps.byId.has(rawId)) {
    return { subjectId: rawId, subject: maps.byId.get(rawId) };
  }
  const name = typeof source.subject === "string" ? source.subject : "";
  if (name && maps.byName.has(name)) {
    return { subjectId: maps.byName.get(name), subject: name };
  }
  return { subjectId: null, subject: name };
}

async function resolveSubjectPair(source = {}) {
  return resolveSubjectFields(source, await loadSubjectMaps());
}

export async function createAssignment({ teacherId, templateId, questionIds, title, description, classId, isExam, examDuration, deadline, maxAttempts, targetStudentIds, source, topicKey, subjectId, subject }) {
  if (!teacherId || !title || !classId) {
    throw new Error("teacherId, title, classId là bắt buộc");
  }
  const now = new Date().toISOString();
  const subjectPair = await resolveSubjectPair({ subjectId, subject });
  const doc = {
    id: uid("asgn"),
    teacherId,
    // Mẫu đề thi (thithap, thithap-3d…) — bài giao không còn gắn với game.
    templateId: templateId || null,
    questionIds: questionIds || [],
    title,
    description: description || null,
    classId,
    // Môn học nối bằng subjectId (collection subjects là nguồn chuẩn)
    // + bản sao tên — cùng quy ước với games (PR #94) và lessons.
    subjectId: subjectPair.subjectId,
    subject: subjectPair.subject || null,
    code: generateCode(),
    isExam: !!isExam,
    examDuration: isExam ? (examDuration || 60) : null,
    deadline: normalizeDeadline(deadline),
    maxAttempts: maxAttempts != null ? maxAttempts : 1,
    status: "ACTIVE",
    // Bài ĐÍCH DANH (Gói can thiệp 1 chạm — Đợt 2): chỉ giao cho một nhóm
    // học sinh thay vì cả lớp. Ba field này chỉ ghi khi người gọi truyền
    // vào; bài thường vắng/rỗng → hành vi cả lớp y như cũ (danh sách phía
    // học sinh + startSubmission chỉ lọc khi danh sách đích danh khác rỗng).
    ...(Array.isArray(targetStudentIds) && targetStudentIds.length
      ? { targetStudentIds: [...new Set(targetStudentIds)] }
      : {}),
    ...(source ? { source } : {}),
    ...(topicKey ? { topicKey } : {}),
    createdAt: now,
    updatedAt: now,
  };
  await getCollection("assignments").insertOne(doc);
  return withoutGame(doc);
}

export async function getAssignmentById(id) {
  return withoutGame(await getCollection("assignments").findOne({ id }));
}

export async function getAssignmentByCode(code) {
  return withoutGame(await getCollection("assignments").findOne({ code: String(code) }));
}

export async function listAssignments({ classId, teacherId, templateId, status, includeProgress = false } = {}) {
  const query = {};
  if (classId) query.classId = classId;
  if (teacherId) query.teacherId = teacherId;
  if (templateId) query.templateId = templateId;
  if (status) query.status = status;
  const docs = await getCollection("assignments").find(query).sort({ createdAt: -1 }).toArray();
  const items = docs.map(withoutGame);
  if (!includeProgress || !items.length) return items;
  // Chỉ phía giáo viên/admin xin includeProgress (route chặn): gắn sẵn
  // lớp/hạn/% đã nộp để danh sách khỏi gọi stats từng bài (N+1).
  const classIds = [...new Set(items.map((a) => a.classId).filter(Boolean))];
  const [students, submissions, classes] = await Promise.all([
    getCollection("users")
      .find({ role: "student", classId: { $in: classIds } })
      .project({ id: 1, role: 1, classId: 1, deletedAt: 1, isDeleted: 1, status: 1 })
      .toArray().catch(() => []),
    getCollection("submissions")
      .find({ assignmentId: { $in: items.map((a) => a.id) }, status: "SUBMITTED" })
      .project({ assignmentId: 1, studentId: 1, status: 1 })
      .toArray().catch(() => []),
    getCollection("classes").find({ id: { $in: classIds } })
      .project({ id: 1, name: 1, status: 1 }).toArray().catch(() => []),
  ]);
  const now = Date.now();
  return items.map((a) => ({ ...a, ...assignmentProgress(a, { students, submissions, classes, now }) }));
}

export async function updateAssignment(id, data = {}) {
  if ("deadline" in data) data = { ...data, deadline: normalizeDeadline(data.deadline) };
  // Đổi môn: chuẩn hoá cặp subject/subjectId trên nền bản ghi hiện tại.
  if ("subjectId" in data || "subject" in data) {
    const current = await getCollection("assignments").findOne({ id });
    const merged = { subject: current?.subject, subjectId: current?.subjectId, ...data };
    const pair = await resolveSubjectPair(merged);
    data = { ...data, subjectId: pair.subjectId, subject: pair.subject || null };
  }
  const now = new Date().toISOString();
  const update = { $set: { ...data, updatedAt: now } };
  // Sửa bài = chuyển sang dùng template → xóa hẳn field cũ của docs trước đây.
  if ("templateId" in data) update.$unset = { gameId: "" };
  await getCollection("assignments").updateOne({ id }, update);
  return getAssignmentById(id);
}

export async function closeAssignment(id) {
  return updateAssignment(id, { status: "CLOSED" });
}

export async function deleteAssignment(id) {
  await getCollection("assignments").deleteOne({ id });
  await getCollection("submissions").deleteMany({ assignmentId: id });
  return true;
}

// ── Submissions ──

/**
 * Câu hỏi của một bài giao — luôn lấy từ `questionIds` do giáo viên chọn.
 * Bài mới chọn từ Ngân hàng câu hỏi (collection `question_banks`); bài cũ
 * mang id câu hỏi theo game (collection `questions`). Tra `questions` trước,
 * id nào chưa thấy thì tra tiếp `question_banks`, và trả theo đúng thứ tự
 * trong `questionIds` (trước đây trả theo thứ tự tự nhiên của DB).
 */
async function loadAssignmentQuestions(assignment) {
  const ids = assignment?.questionIds || [];
  if (!ids.length) return [];
  const found = new Map();
  const gameQs = await getCollection("questions").find({ id: { $in: ids } }).toArray();
  for (const q of gameQs) found.set(q.id, q);
  const missing = ids.filter((id) => !found.has(id));
  if (missing.length) {
    const bankQs = await getCollection("question_banks").find({ id: { $in: missing } }).toArray();
    for (const q of bankQs) found.set(q.id, q);
  }
  return ids.map((id) => found.get(id)).filter(Boolean);
}

/**
 * CHỈ ĐỌC cho admin: xem nội dung mọi bài giao (kể cả bài đích danh,
 * đã đóng/hết hạn) kèm đáp án đúng để kiểm tra. Không tạo submission,
 * không chấm điểm — route chặn admin ở start/submit.
 */
export async function getAssignmentPreview(codeOrId, { includeCorrectAnswer = true } = {}) {
  const assignment = (await getAssignmentById(codeOrId)) || (await getAssignmentByCode(codeOrId));
  if (!assignment) return null;
  const questions = await loadAssignmentQuestions(assignment);
  const optionText = (opt) => (typeof opt === "object" && opt !== null
    ? String(opt.content ?? opt.text ?? opt.label ?? opt.value ?? opt.id ?? opt.key ?? "")
    : String(opt));
  const optionKey = (opt) => (typeof opt === "object" && opt !== null ? (opt.id ?? opt.key ?? optionText(opt)) : opt);
  return {
    readOnly: true,
    assignment,
    questions: questions.map((q) => {
      const options = (q.options || q.answers || []).map(optionText);
      const correctKey = q.correctAnswer ?? q.answer;
      const correctOpt = (q.options || q.answers || []).find(
        (opt) => String(optionKey(opt)).toLowerCase() === String(correctKey).toLowerCase(),
      );
      return {
        id: q.id,
        content: q.content || q.question || "",
        type: q.questionType || q.type || "multiple_choice",
        options,
        ...(includeCorrectAnswer ? {
          correctAnswer: correctOpt ? optionText(correctOpt) : (correctKey ?? null),
          explanation: q.explanation || q.explain || null,
        } : {}),
      };
    }),
  };
}

export async function startSubmission({ assignmentId, studentId }) {
  const assignment = await getAssignmentById(assignmentId);
  if (!assignment) throw new Error("Bài giao không tồn tại");
  if (assignment.status !== "ACTIVE") throw new Error("Bài giao đã đóng");
  if (assignment.deadline && parseDateVn(assignment.deadline) < new Date()) {
    throw new Error("Đã hết hạn nộp bài");
  }
  // Bài đích danh (targetStudentIds khác rỗng): chỉ học sinh được giao mới
  // bắt đầu được — học sinh khác trong lớp (và khách) bị từ chối tại đây,
  // kể cả khi họ biết mã/id bài.
  if (Array.isArray(assignment.targetStudentIds) && assignment.targetStudentIds.length
    && !assignment.targetStudentIds.includes(studentId)) {
    throw new Error("Bài tập này không được giao cho bạn");
  }

  // Check if there's an IN_PROGRESS submission — return it
  const inProgress = await getCollection("submissions").findOne({
    assignmentId, studentId, status: "IN_PROGRESS",
  });
  if (inProgress) return publicSubmission(inProgress);

  const maxAttempts = assignment.maxAttempts ?? 1;

  // Count existing SUBMITTED submissions for this student+assignment
  const submittedCount = await getCollection("submissions").countDocuments({
    assignmentId, studentId, status: "SUBMITTED",
  });

  // If maxAttempts is 0 (unlimited) or haven't reached limit, allow redo
  if (maxAttempts === 0 || submittedCount < maxAttempts) {
    // Create a NEW submission document for each attempt (keep all history)
    const now = new Date().toISOString();
    const doc = {
      id: uid("sub"),
      assignmentId,
      studentId,
      startedAt: now,
      submittedAt: null,
      status: "IN_PROGRESS",
      score: null,
      correctCount: 0,
      wrongCount: 0,
      totalQuestions: 0,
      answers: [],
      attemptNumber: submittedCount + 1,
      createdAt: now,
      updatedAt: now,
    };
    await getCollection("submissions").insertOne(doc);
    return publicSubmission(doc);
  }

  // No attempts left — return the last SUBMITTED submission (read-only) so student can view result
  const lastSubmitted = await getCollection("submissions").findOne({
    assignmentId, studentId, status: "SUBMITTED",
  }, { sort: { submittedAt: -1 } });
  if (lastSubmitted) return lastSubmitted;

  throw new Error("Bạn đã hết số lần làm bài cho phép");
}

export async function submitAnswers({ submissionId, studentId, answers }) {
  const sub = await getCollection("submissions").findOne({ id: submissionId });
  if (!sub) throw new Error("Bài nộp không tồn tại");
  if (sub.studentId !== studentId) throw new Error("Không có quyền");
  if (sub.status !== "IN_PROGRESS") throw new Error("Bài nộp đã được nộp");

  const assignment = await getAssignmentById(sub.assignmentId);
  if (!assignment) throw new Error("Bài giao không tồn tại");

  const questions = await loadAssignmentQuestions(assignment);

  let correctCount = 0;
  let wrongCount = 0;
  const totalQuestions = questions.length;
  const answerList = Array.isArray(answers) ? answers : [];

  // Điểm luôn do server chấm từ từng câu trả lời — không nhận điểm tự khai.
  if (answerList.length > 0 && questions.length > 0) {
    const questionMap = {};
    for (const q of questions) questionMap[q.id] = q;

    for (const ans of answerList) {
      const q = questionMap[ans.questionId];
      if (!q) { wrongCount++; continue; }

      if (isAnswerCorrect(q, ans.value)) correctCount++;
      else wrongCount++;
    }
  }

  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const now = new Date().toISOString();

  // Thời gian làm bài: với BÀI THI (isExam) ghi thêm số giây quá giờ để giáo
  // viên thấy ở bảng điểm. KHÔNG chặn nộp khi quá giờ — học sinh có thể trễ vì
  // mạng/thiết bị, chặn cứng sẽ làm mất bài làm; việc "một lần, đúng giờ" được
  // giữ bằng maxAttempts + đồng hồ đếm ngược phía client + dấu quá giờ này.
  let timeUsedSec = null;
  let overtimeSec = 0;
  if (sub.startedAt) {
    timeUsedSec = Math.max(0, Math.round((Date.now() - new Date(sub.startedAt).getTime()) / 1000));
    if (assignment.isExam && assignment.examDuration) {
      overtimeSec = Math.max(0, timeUsedSec - assignment.examDuration * 60);
    }
  }

  await getCollection("submissions").updateOne(
    { id: submissionId },
    { $set: {
      answers: answerList,
      submittedAt: now,
      status: "SUBMITTED",
      score,
      correctCount,
      wrongCount,
      totalQuestions,
      timeUsedSec,
      overtimeSec,
      updatedAt: now,
    } },
  );

  // Điểm rank lớp cho bài giao/bài kiểm tra (xem rankService): bài kiểm
  // tra nhân 2, nộp lại chỉ cộng phần điểm cao hơn lần tốt nhất trước.
  let rank = { rankPointsGained: 0, rankTotal: null, classRank: null, classSize: null };
  try {
    const me = await getCollection("users").findOne({ id: studentId });
    if (me) {
      await ensureRankBackfill(me);
      const awarded = await awardExamRank({
        userId: studentId, classId: me.classId || null,
        assignmentId: sub.assignmentId, submissionId,
        score, isExam: !!assignment.isExam,
      });
      const standing = await getClassRankOf(studentId);
      const fresh = await getCollection("users").findOne({ id: studentId });
      rank = {
        rankPointsGained: awarded.awarded,
        rankTotal: standing?.rankTotal ?? fresh?.rankPoints ?? 0,
        classRank: standing?.classRank ?? null,
        classSize: standing?.classSize ?? null,
      };
    }
  } catch (e) {
    console.error("[assignment] awardExamRank failed:", e.message);
  }

  return { ...publicSubmission(sub), answers: answerList, score, correctCount, wrongCount, totalQuestions, status: "SUBMITTED", timeUsedSec, overtimeSec, ...rank };
}

/**
 * CHỈ ĐỌC — xem trạng thái làm bài hiện tại của học sinh mà KHÔNG tạo
 * submission mới (khác startSubmission ở chỗ không có bất kỳ side-effect nào).
 * Client dùng để dựng màn hình giới thiệu trước khi học sinh bấm Bắt đầu:
 * chưa từng bắt đầu → null; đang làm dở → IN_PROGRESS + thời gian còn lại;
 * đã nộp → SUBMITTED. Đồng hồ bài thi chỉ được phép chạy sau start thật.
 */
export async function peekSubmission(assignmentId, studentId) {
  const subs = getCollection("submissions");
  const inProgress = await subs.findOne({ assignmentId, studentId, status: "IN_PROGRESS" });
  if (inProgress) {
    const assignment = await getAssignmentById(assignmentId);
    let remainingTime = null;
    if (assignment?.isExam && assignment?.examDuration && inProgress.startedAt) {
      const elapsed = Math.floor((Date.now() - new Date(inProgress.startedAt).getTime()) / 1000);
      remainingTime = Math.max(0, assignment.examDuration * 60 - elapsed);
    }
    return { status: "IN_PROGRESS", startedAt: inProgress.startedAt, remainingTime };
  }
  const submitted = await subs.findOne(
    { assignmentId, studentId, status: "SUBMITTED" },
    { sort: { submittedAt: -1 } },
  );
  if (submitted) return { status: "SUBMITTED", startedAt: submitted.startedAt, remainingTime: null };
  return null;
}

export async function listSubmissions({ assignmentId, studentId } = {}) {
  const query = {};
  if (assignmentId) query.assignmentId = assignmentId;
  if (studentId) query.studentId = studentId;
  const subs = await getCollection("submissions").find(query).sort({ submittedAt: -1 }).toArray();
  return attachStudents(subs.map(publicSubmission));
}

/**
 * Gắn thông tin học sinh TỐI THIỂU vào từng bài nộp (field `student`:
 * id/username/name/avatarLoadout — cùng mẫu chiếu tối thiểu ở leaderboard và
 * users/directory) để phía giáo viên hiện TÊN học sinh thay vì mã `user-…`.
 * Bài nộp không có bản ghi user tương ứng (học sinh đã bị xoá, hoặc bài nộp
 * khách với studentId dạng `guest_…`) → `student: null`, client rơi về ID.
 */
async function attachStudents(subs) {
  const ids = [...new Set(subs.map((s) => s.studentId).filter(Boolean))];
  if (ids.length === 0) return subs;
  const users = await getCollection("users")
    .find({ id: { $in: ids } })
    .project({ _id: 0, id: 1, username: 1, name: 1, avatarLoadout: 1 })
    .toArray();
  const byId = new Map(users.map((u) => [u.id, { ...u, avatarLoadout: u.avatarLoadout || null }]));
  return subs.map((s) => ({ ...s, student: byId.get(s.studentId) || null }));
}

export async function getAssignmentResult(assignmentId, studentId, { showCorrectAnswer = false } = {}) {
  // Get ALL submissions for this student+assignment (keep history)
  const allSubs = await getCollection("submissions").find({
    assignmentId, studentId, status: "SUBMITTED",
  }).sort({ submittedAt: -1 }).toArray();
  if (allSubs.length === 0) return null;

  const latestSub = allSubs[0];
  const assignment = await getAssignmentById(assignmentId);
  const questions = await loadAssignmentQuestions(assignment);

  const questionMap = {};
  for (const q of questions) questionMap[q.id] = q;

  // Helper: resolve an option key/id to its display text
  function resolveOptionText(q, optionKey) {
    if (!optionKey && optionKey !== 0) return null;
    const options = q.options || q.answers || [];
    for (const opt of options) {
      const key = opt.id || opt.key || opt;
      const text = opt.content || opt.text || opt.label || opt.value || String(key);
      if (key === optionKey || String(key).toLowerCase() === String(optionKey).toLowerCase()) {
        return text;
      }
    }
    return String(optionKey);
  }

  // Build detail for each submission
  function buildDetail(sub) {
    return questions.map((q) => {
      const userAns = (sub.answers || []).find(a => a.questionId === q.id);
      const questionType = q.questionType || q.type || "multiple_choice";
      const correctAnsKey = q.correctAnswer || q.answer;
      const userAnswerKey = userAns ? userAns.value : null;
      const userAnswerText = resolveOptionText(q, userAnswerKey);

      const detail = {
        questionId: q.id,
        question: q.content || q.question,
        userAnswer: userAnswerText,
        isCorrect: userAns
          ? (questionType === "fill-in" || questionType === "text"
            ? String(userAns.value || "").trim().toLowerCase() === String(correctAnsKey || "").trim().toLowerCase()
            : userAns.value === correctAnsKey)
          : false,
      };

      if (showCorrectAnswer) {
        detail.correctAnswer = resolveOptionText(q, correctAnsKey);
      }

      return detail;
    });
  }

  const maxAttempts = assignment?.maxAttempts ?? 1;

  // Build all submissions with details
  const submissions = allSubs.map(sub => ({
    submission: publicSubmission(sub),
    detail: buildDetail(sub),
  }));

  return {
    submissions,
    submission: publicSubmission(latestSub),
    detail: buildDetail(latestSub),
    assignment,
    submittedCount: allSubs.length,
    maxAttempts,
  };
}

// ── Student completed assignments ──

export async function getStudentCompletedAssignments(studentId) {
  // Get all SUBMITTED submissions for this student, grouped by assignmentId
  const submissions = await getCollection("submissions").find({
    studentId, status: "SUBMITTED",
  }).sort({ submittedAt: -1 }).toArray();

  // Get unique assignment IDs
  const assignmentIds = [...new Set(submissions.map(s => s.assignmentId))];
  if (assignmentIds.length === 0) return [];

  // Fetch assignment details
  const assignments = await getCollection("assignments").find({
    id: { $in: assignmentIds },
  }).toArray();

  const assignmentMap = {};
  for (const a of assignments) assignmentMap[a.id] = withoutGame(a);

  // Group submissions by assignment, keep best score per assignment
  const result = [];
  const seenAssignments = new Set();
  for (const sub of submissions) {
    if (seenAssignments.has(sub.assignmentId)) continue;
    seenAssignments.add(sub.assignmentId);
    const assignment = assignmentMap[sub.assignmentId];
    if (!assignment) continue;
    // Find best score for this assignment
    const bestSub = submissions
      .filter(s => s.assignmentId === sub.assignmentId)
      .sort((a, b) => (b.score || 0) - (a.score || 0))[0];
    result.push({
      assignment,
      submission: publicSubmission(bestSub),
      attemptCount: submissions.filter(s => s.assignmentId === sub.assignmentId).length,
      maxAttempts: assignment.maxAttempts ?? 1,
    });
  }
  return result;
}

// ── Statistics ──

export async function getAssignmentStats(assignmentId) {
  const subs = await getCollection("submissions").find({ assignmentId, status: "SUBMITTED" }).toArray();
  const total = subs.length;
  const scores = subs.map(s => s.score || 0);
  const base = total === 0
    ? { total: 0, avgScore: 0, maxScore: 0, minScore: 0, submittedCount: 0 }
    : {
        total,
        submittedCount: total,
        avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / total),
        maxScore: Math.max(...scores),
        minScore: Math.min(...scores),
      };

  // ── Tiến độ nộp theo lớp ──
  // Sĩ số chỉ tính học sinh HIỆN CÒN trong lớp (roster sống); "đã nộp" ở đây
  // là SỐ HỌC SINH có ít nhất một bài SUBMITTED — khác `total` ở trên là số
  // BÀI nộp (một học sinh làm nhiều lần thì total đếm nhiều lần). Học sinh đã
  // nộp rồi rời lớp vẫn nằm trong `total` nhưng không vào mẫu số ở đây.
  // Bài đang IN_PROGRESS chưa tính là đã nộp.
  const assignment = await getAssignmentById(assignmentId);
  let classTotal = 0;
  let submittedStudents = 0;
  let notSubmitted = [];
  if (assignment?.classId) {
    const rosterAll = await getClassStudents(assignment.classId);
    // Bài đích danh: mẫu số + danh sách chưa nộp chỉ gồm học sinh được
    // giao (trước đây tính cả lớp → % nộp ở chi tiết thấp hơn danh sách).
    const roster = assignment.targetStudentIds?.length
      ? rosterAll.filter((u) => assignment.targetStudentIds.includes(u.id))
      : rosterAll;
    const submittedIds = new Set(subs.map((s) => s.studentId));
    classTotal = roster.length;
    submittedStudents = roster.filter((u) => submittedIds.has(u.id)).length;
    notSubmitted = roster
      .filter((u) => !submittedIds.has(u.id))
      .map((u) => ({ id: u.id, username: u.username, name: u.name, avatarLoadout: u.avatarLoadout || null }));
  }
  const submittedPercent = classTotal ? Math.round((submittedStudents / classTotal) * 100) : null;
  return { ...base, classTotal, submittedStudents, submittedPercent, notSubmitted };
}

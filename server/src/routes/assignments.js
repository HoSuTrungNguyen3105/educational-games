import { Router } from "express";
import * as assignmentService from "../services/assignmentService.js";
import * as notificationService from "../services/notificationService.js";
import * as classService from "../services/classService.js";
import { verifyToken } from "../services/authService.js";
import { getCollection } from "../db.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import { parseBulkUpdate, runBulkUpdate, bulkUpdatePayload } from "../utils/bulkDelete.js";

const r = Router();

function auth(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) return sendError(res, "Unauthorized", 401);
  try { req.user = verifyToken(h.slice(7)); next(); } catch { sendError(res, "Invalid token", 401); }
}

function optionalAuth(req, res, next) {
  const h = req.headers.authorization;
  if (h && h.startsWith("Bearer ")) {
    try { req.user = verifyToken(h.slice(7)); } catch { /* ignore invalid token */ }
  }
  next();
}

function requireTeacher(req, res, next) {
  if (!["teacher", "admin"].includes(req.user.role)) return sendError(res, "Teacher only", 403);
  next();
}

// Create assignment (teacher) → notify all students in class
r.post("/", auth, requireTeacher, async (req, res) => {
  try {
    const { templateId, title, description, classId, isExam, examDuration, deadline, questionIds, maxAttempts, subjectId, subject } = req.body;
    if (!title || !classId) {
      return sendError(res, "title, classId là bắt buộc", 400);
    }
    if (!questionIds?.length) {
      return sendError(res, "Cần chọn ít nhất 1 câu hỏi", 400);
    }
    const assignment = await assignmentService.createAssignment({
      teacherId: req.user.sub, templateId, title, description, classId, isExam, examDuration, deadline, questionIds, maxAttempts, subjectId, subject,
    });

    // Notify all students in class
    try {
      const students = await classService.getClassStudents(classId);
      const fromUser = await getCollection("users").findOne({ id: req.user.sub });
      for (const student of students) {
        await notificationService.createNotification({
          toUserId: student.id,
          fromUserId: req.user.sub,
          fromUsername: fromUser?.username || "",
          fromName: fromUser?.name || "",
          type: "ASSIGNMENT",
          title: "📝 Bài tập mới",
          message: `Bạn có bài tập mới: ${title} từ ${fromUser?.name || "giáo viên"}`,
          link: `#/assignment/${assignment.code}`,
        });
      }
    } catch (notifyErr) {
      console.error("Failed to send assignment notifications:", notifyErr);
    }

    // Báo phụ huynh đã liên kết của học sinh trong lớp (thông báo chủ động
    // cho phụ huynh, Nguyên giao 2026-12-11) — lỗi không làm hỏng việc giao bài.
    try {
      const students = await classService.getClassStudents(classId);
      const fromUser = await getCollection("users").findOne({ id: req.user.sub });
      const { notifyParentsNewAssignment } = await import("../services/notificationService.js");
      await notifyParentsNewAssignment({
        assignment,
        students,
        teacherName: fromUser?.name || "",
      });
    } catch (notifyErr) {
      console.error("Failed to send parent assignment notifications:", notifyErr);
    }

    sendCreated(res, assignment);
  } catch (e) { sendError(res, e.message, 400); }
});

// List assignments
r.get("/", auth, async (req, res) => {
  try {
    const { classId, status } = req.query;
    let assignments;
    if (req.user.role === "teacher" || req.user.role === "admin") {
      assignments = await assignmentService.listAssignments({
        classId, teacherId: req.user.sub, status, includeProgress: true,
      });
    } else {
      // Student: get assignments from their class
      const cls = await classService.getStudentClass(req.user.sub);
      const classAssignments = cls
        ? await assignmentService.listAssignments({ classId: cls.id, status: "ACTIVE" })
        : [];
      // Bài đích danh (targetStudentIds khác rỗng — gói can thiệp) chỉ hiện
      // với học sinh được giao; bài cả lớp (vắng/rỗng) hiện như cũ.
      assignments = classAssignments.filter(
        (a) => !a.targetStudentIds?.length || a.targetStudentIds.includes(req.user.sub),
      );
    }
    // ?from=&to= (phân đoạn bản ghi cho dashboard) — không có thì giữ nguyên.
    if (respondWithRange(req, res, assignments)) return;
    sendSuccess(res, assignments);
  } catch (e) { sendError(res, e.message, 500); }
});

// Get student's completed assignments
r.get("/my-completed", auth, async (req, res) => {
  try {
    const completed = await assignmentService.getStudentCompletedAssignments(req.user.sub);
    sendSuccess(res, completed);
  } catch (e) { sendError(res, e.message, 500); }
});

// Resolve assignment by code or ID (public — no auth required)
// Used when student opens a direct assignment URL like /assignment/ABC123
r.get("/resolve/:codeOrId", async (req, res) => {
  try {
    const { codeOrId } = req.params;
    let assignment = await assignmentService.getAssignmentByCode(codeOrId);
    if (!assignment) {
      assignment = await assignmentService.getAssignmentById(codeOrId);
    }
    if (!assignment) return sendError(res, "Không tìm thấy bài tập", 404);
    if (assignment.status !== "ACTIVE") return sendError(res, "Bài giao đã đóng", 400);
    if (assignment.deadline && new Date(assignment.deadline) < new Date()) {
      return sendError(res, "Đã hết hạn nộp bài", 400);
    }
    sendSuccess(res, {
      id: assignment.id,
      code: assignment.code,
      title: assignment.title,
      description: assignment.description,
      isExam: assignment.isExam,
      examDuration: assignment.examDuration,
      // templateId: mẫu đề thi (thithap, thithap-3d…) quyết định cách render câu hỏi.
      // Client không có templateId → hiện form trắc nghiệm React mặc định.
      templateId: assignment.templateId || null,
      questionIds: assignment.questionIds || [],
      questionCount: assignment.questionIds?.length || 0,
      maxAttempts: assignment.maxAttempts ?? 1,
      status: assignment.status,
    });
  } catch (e) { sendError(res, e.message, 500); }
});

// Admin xem nội dung mọi bài giao ở chế độ chỉ đọc (kể cả bài đích danh,
// đã đóng/hết hạn) — không tạo submission, không nộp/chấm được.
r.get("/:id/preview", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") return sendError(res, "Chỉ admin mới xem trước bài giao", 403);
    const preview = await assignmentService.getAssignmentPreview(req.params.id);
    if (!preview) return sendError(res, "Không tìm thấy bài giao", 404);
    sendSuccess(res, preview);
  } catch (e) { sendError(res, e.message, 500); }
});

// Get assignment by id (auth required for full details, but also used by guest flow)
r.get("/:id", auth, async (req, res) => {
  try {
    const assignment = await assignmentService.getAssignmentById(req.params.id);
    if (!assignment) return sendError(res, "Không tìm thấy bài giao", 404);
    sendSuccess(res, assignment);
  } catch (e) { sendError(res, e.message, 500); }
});

// Get assignment by id — guest/public variant (minimal info for guest flow)
r.get("/:id/public", async (req, res) => {
  try {
    const assignment = await assignmentService.getAssignmentById(req.params.id);
    if (!assignment) return sendError(res, "Không tìm thấy bài giao", 404);
    if (assignment.status !== "ACTIVE") return sendError(res, "Bài giao đã đóng", 400);
    sendSuccess(res, {
      id: assignment.id,
      code: assignment.code,
      title: assignment.title,
      description: assignment.description,
      isExam: assignment.isExam,
      examDuration: assignment.examDuration,
      questionCount: assignment.questionIds?.length || 0,
      status: assignment.status,
    });
  } catch (e) { sendError(res, e.message, 500); }
});

// Join assignment by code (student enters 6-digit code)
r.post("/join", auth, async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return sendError(res, "code là bắt buộc", 400);
    const assignment = await assignmentService.getAssignmentByCode(code);
    if (!assignment) return sendError(res, "Mã bài tập không hợp lệ", 404);
    if (assignment.status !== "ACTIVE") return sendError(res, "Bài giao đã đóng", 400);
    sendSuccess(res, assignment);
  } catch (e) { sendError(res, e.message, 500); }
});

// Start submission (student/guest) — also returns remainingTime for exams
r.post("/:id/start", optionalAuth, async (req, res) => {
  try {
    if (req.user?.role === "admin") return sendError(res, "Admin chỉ xem bài giao, không làm/nộp bài được", 403);
    const { guestName } = req.body || {};
    const studentId = req.user?.sub || (guestName ? `guest_${guestName}_${req.params.id}` : null);
    if (!studentId) return sendError(res, "Cần đăng nhập hoặc nhập tên để bắt đầu", 400);

    const submission = await assignmentService.startSubmission({
      assignmentId: req.params.id,
      studentId,
    });
    const assignment = await assignmentService.getAssignmentById(req.params.id);
    let remainingTime = null;
    if (assignment?.isExam && assignment?.examDuration && submission?.startedAt) {
      const elapsed = Math.floor((Date.now() - new Date(submission.startedAt).getTime()) / 1000);
      remainingTime = Math.max(0, assignment.examDuration * 60 - elapsed);
    }
    sendSuccess(res, { ...submission, remainingTime });
  } catch (e) { sendError(res, e.message, 400); }
});

// Peek own submission (student/guest) — READ-ONLY, không bao giờ tạo submission.
// Client gọi trước màn hình giới thiệu của bài thi tính giờ để biết học sinh
// chưa bắt đầu / đang làm dở / đã nộp, mà không làm đồng hồ chạy sớm.
r.get("/:id/my-submission", optionalAuth, async (req, res) => {
  try {
    const { guestName } = req.query;
    const studentId = req.user?.sub || (guestName ? `guest_${guestName}_${req.params.id}` : null);
    if (!studentId) return sendSuccess(res, null);
    const peek = await assignmentService.peekSubmission(req.params.id, studentId);
    sendSuccess(res, peek);
  } catch (e) { sendError(res, e.message, 500); }
});

// Submit answers (student/guest)
r.post("/:id/submit", optionalAuth, async (req, res) => {
  try {
    if (req.user?.role === "admin") return sendError(res, "Admin chỉ xem bài giao, không làm/nộp bài được", 403);
    const { submissionId, answers, guestName } = req.body;
    if (!submissionId) return sendError(res, "submissionId là bắt buộc", 400);
    const studentId = req.user?.sub || (guestName ? `guest_${guestName}_${req.params.id}` : null);
    if (!studentId) return sendError(res, "Cần đăng nhập hoặc nhập tên", 400);

    // Điểm chỉ do server chấm từ từng câu trả lời — không nhận điểm tự khai.
    // Khử trùng theo questionId (lấy lượt đầu) trước khi chấm/ghi sổ câu sai:
    // client bấm nhanh hoặc gửi lại không được nhân điểm cho cùng một câu.
    const seenQuestionIds = new Set();
    const uniqueAnswers = (Array.isArray(answers) ? answers : []).filter((ans) => {
      if (ans?.questionId == null) return true;
      const key = String(ans.questionId);
      if (seenQuestionIds.has(key)) return false;
      seenQuestionIds.add(key);
      return true;
    });
    const result = await assignmentService.submitAnswers({
      submissionId,
      studentId,
      answers: uniqueAnswers,
    });
    // Sổ câu sai: học sinh đăng nhập nộp bài → câu sai tự vào sổ để ôn.
    // Best-effort, không chặn kết quả nộp bài.
    if (req.user?.sub) {
      try {
        const full = await assignmentService.getAssignmentResult(req.params.id, studentId, { showCorrectAnswer: true });
        const detail = full?.detail || full?.submissions?.at(-1)?.detail || [];
        const assignment = await assignmentService.getAssignmentById(req.params.id).catch(() => null);
        const col = getCollection("wrong_answers");
        for (const d of detail) {
          if (d.isCorrect || !d.question || !d.correctAnswer) continue;
          const question = String(d.question).slice(0, 1000);
          const correctAnswer = String(d.correctAnswer).slice(0, 500);
          const existing = await col.findOne({ userId: studentId, question, correctAnswer });
          if (existing) {
            await col.updateOne({ id: existing.id }, {
              $inc: { count: 1 },
              $set: { lastAt: new Date(), yourAnswer: String(d.userAnswer || "").slice(0, 500) },
            });
          } else {
            await col.insertOne({
              id: `wa_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
              userId: studentId, question, correctAnswer,
              yourAnswer: String(d.userAnswer || "").slice(0, 500),
              subject: String(assignment?.subject || "").slice(0, 80),
              source: String(assignment?.title || "Bài tập").slice(0, 120),
              count: 1, createdAt: new Date(), lastAt: new Date(),
            });
          }
        }
      } catch (e) { console.warn("[wrong-answers]", e.message); }
    }
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

// Get student result (student/guest)
r.get("/:id/result", optionalAuth, async (req, res) => {
  try {
    const { guestName } = req.query;
    const studentId = req.user?.sub || (guestName ? `guest_${guestName}_${req.params.id}` : null);
    if (!studentId) return sendError(res, "Cần đăng nhập hoặc nhập tên", 400);

    // Đáp án đúng CHỈ được lộ khi một trong các điều kiện phía SERVER thỏa:
    //   - người xem là giáo viên/admin; hoặc
    //   - bài đã ĐÓNG; hoặc
    //   - học sinh đã dùng HẾT số lượt làm (maxAttempts > 0).
    // Trước đây route tin query `admin=true` / `final=true&correctShow=true`
    // do CLIENT tự gắn — học sinh xem được đáp án sau lượt nộp đầu rồi làm lại
    // lượt sau đạt điểm tối đa. Các query đó nay bị BỎ QUA (client cũ vẫn gọi
    // được, chỉ là không còn tác dụng cấp quyền). getAssignmentResult vốn chỉ
    // trả dữ liệu khi học sinh đã có ít nhất một bài SUBMITTED.
    let showCorrectAnswer = false;
    if (req.user && (req.user.role === "teacher" || req.user.role === "admin")) {
      showCorrectAnswer = true;
    } else {
      const assignment = await assignmentService.getAssignmentById(req.params.id);
      if (assignment) {
        const maxAttempts = assignment.maxAttempts ?? 1;
        if (assignment.status === "CLOSED") {
          showCorrectAnswer = true;
        } else if (maxAttempts > 0) {
          const submittedCount = await getCollection("submissions").countDocuments({
            assignmentId: req.params.id, studentId, status: "SUBMITTED",
          });
          showCorrectAnswer = submittedCount >= maxAttempts;
        }
      }
    }

    const result = await assignmentService.getAssignmentResult(req.params.id, studentId, { showCorrectAnswer });
    if (!result) return sendError(res, "Chưa có kết quả", 404);
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 500); }
});

// Get assignment stats (teacher)
r.get("/:id/stats", auth, requireTeacher, async (req, res) => {
  try {
    const stats = await assignmentService.getAssignmentStats(req.params.id);
    sendSuccess(res, stats);
  } catch (e) { sendError(res, e.message, 500); }
});

// List submissions for assignment (teacher)
r.get("/:id/submissions", auth, requireTeacher, async (req, res) => {
  try {
    const subs = await assignmentService.listSubmissions({ assignmentId: req.params.id });
    if (respondWithRange(req, res, subs)) return;
    sendSuccess(res, subs);
  } catch (e) { sendError(res, e.message, 500); }
});

// Nhân bản bài tập sang lớp khác (teacher/admin): mỗi lớp đích nhận một
// bản sao độc lập (mã bài mới, trạng thái ACTIVE, không kèm bài nộp).
// Bài đích danh nhân bản thành bài cả lớp (bỏ targetStudentIds vì học
// sinh đích danh thuộc lớp gốc). Hạn nộp: body.deadline nếu truyền,
// không thì giữ hạn của bài gốc.
r.post("/:id/duplicate", auth, requireTeacher, async (req, res) => {
  try {
    const source = await assignmentService.getAssignmentById(req.params.id);
    if (!source) return sendError(res, "Không tìm thấy bài giao", 404);
    const classIds = [...new Set((Array.isArray(req.body?.classIds) ? req.body.classIds : [])
      .map((c) => String(c || "").trim()).filter(Boolean))];
    if (!classIds.length) return sendError(res, "Chọn ít nhất 1 lớp đích", 400);
    if (classIds.length > 30) return sendError(res, "Nhân bản tối đa 30 lớp mỗi lần", 400);
    const deadline = req.body?.deadline !== undefined ? (req.body.deadline || null) : source.deadline;
    if (deadline && Number.isNaN(new Date(deadline).getTime())) {
      return sendError(res, "Hạn nộp không hợp lệ", 400);
    }
    const fromUser = await getCollection("users").findOne({ id: req.user.sub });
    const created = [];
    const failed = [];
    for (const classId of classIds) {
      try {
        const cls = await classService.getClassById(classId);
        if (!cls) throw new Error("Lớp không tồn tại");
        const copy = await assignmentService.createAssignment({
          teacherId: req.user.sub,
          templateId: source.templateId,
          questionIds: source.questionIds || [],
          title: source.title,
          description: source.description,
          classId,
          isExam: source.isExam,
          examDuration: source.examDuration,
          deadline,
          maxAttempts: source.maxAttempts,
          subjectId: source.subjectId,
          subject: source.subject,
        });
        created.push({ ...copy, className: cls.name || classId });
        // Báo học sinh + phụ huynh lớp đích như khi giao bài mới (best-effort).
        try {
          const students = await classService.getClassStudents(classId);
          for (const student of students) {
            await notificationService.createNotification({
              toUserId: student.id,
              fromUserId: req.user.sub,
              fromUsername: fromUser?.username || "",
              fromName: fromUser?.name || "",
              type: "ASSIGNMENT",
              title: "📝 Bài tập mới",
              message: `Bạn có bài tập mới: ${copy.title} từ ${fromUser?.name || "giáo viên"}`,
              link: `#/assignment/${copy.code}`,
            });
          }
          const { notifyParentsNewAssignment } = await import("../services/notificationService.js");
          await notifyParentsNewAssignment({ assignment: copy, students, teacherName: fromUser?.name || "" });
        } catch (notifyErr) {
          console.error("Failed to send duplicate assignment notifications:", notifyErr);
        }
      } catch (e) {
        failed.push({ classId, error: e.message || "Không nhân bản được" });
      }
    }
    if (!created.length) {
      return sendError(res, failed[0]?.error || "Không nhân bản được bài tập", 400);
    }
    sendCreated(res, { created, failed, total: created.length });
  } catch (e) { sendError(res, e.message, 500); }
});

// Close assignment (teacher)
r.put("/:id/close", auth, requireTeacher, async (req, res) => {
  try {
    const updated = await assignmentService.closeAssignment(req.params.id);
    sendSuccess(res, updated);
  } catch (e) { sendError(res, e.message, 500); }
});

// Update assignment (teacher)
r.put("/:id", auth, requireTeacher, async (req, res) => {
  try {
    const existing = await assignmentService.getAssignmentById(req.params.id);
    if (!existing) return sendError(res, "Không tìm thấy bài giao", 404);
    if (existing.status !== "ACTIVE") return sendError(res, "Bài giao đã đóng, không thể chỉnh sửa", 400);

    const { title, description, classId, isExam, examDuration, deadline, questionIds, templateId, maxAttempts, subjectId, subject } = req.body;
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (classId !== undefined) updateData.classId = classId;
    if (isExam !== undefined) updateData.isExam = isExam;
    if (examDuration !== undefined) updateData.examDuration = isExam ? (examDuration || 60) : null;
    if (deadline !== undefined) updateData.deadline = deadline || null;
    if (questionIds !== undefined) updateData.questionIds = questionIds;
    if (templateId !== undefined) updateData.templateId = templateId || null;
    if (maxAttempts !== undefined) updateData.maxAttempts = maxAttempts;
    if (subjectId !== undefined) updateData.subjectId = subjectId;
    if (subject !== undefined) updateData.subject = subject;

    const updated = await assignmentService.updateAssignment(req.params.id, updateData);
    sendSuccess(res, updated);
  } catch (e) { sendError(res, e.message, 400); }
});

// Xóa HÀNG LOẠT bài tập — PHẢI khai báo TRƯỚC "/:id" để "bulk" không bị
// nuốt thành một id. Body: { ids: string[] } (tối đa BULK_DELETE_MAX_IDS),
// từng id độc lập (xóa bài kèm submissions như đường xóa đơn lẻ).
// Cập nhật HÀNG LOẠT bài tập — chỉ field status (ACTIVE/CLOSED), đi qua
// đúng updateAssignment như thao tác đơn lẻ. Body: { ids, patch }.
r.patch("/bulk", auth, requireTeacher, async (req, res) => {
  const parsed = parseBulkUpdate(req.body, ["status"], (p) =>
    ["ACTIVE", "CLOSED"].includes(p.status) ? null : 'status phải là "ACTIVE" hoặc "CLOSED"');
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkUpdate(parsed.ids, parsed.patch, (id, p) => assignmentService.updateAssignment(id, { status: p.status }));
  sendSuccess(res, bulkUpdatePayload(result), "Đã xử lý cập nhật hàng loạt");
});

r.delete("/bulk", auth, requireTeacher, async (req, res) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkDelete(parsed.ids, (id) => assignmentService.deleteAssignment(id));
    sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
  } catch (e) { sendError(res, e.message, 500); }
});

// Delete assignment (teacher)
r.delete("/:id", auth, requireTeacher, async (req, res) => {
  try {
    await assignmentService.deleteAssignment(req.params.id);
    sendSuccess(res, { ok: true });
  } catch (e) { sendError(res, e.message, 500); }
});

export default r;

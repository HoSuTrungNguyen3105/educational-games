import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import * as contactBook from "../services/contactBookService.js";
import { revokeAllForUser } from "../services/refreshTokenService.js";

// ── Sổ liên lạc điện tử: /api/contact-book (Nguyên giao 2026-12-20) ──────
// Điểm danh của con, đơn xin nghỉ, nhận xét giáo viên, tin nhắn
// phụ huynh ↔ giáo viên chủ nhiệm. Kiểm tra liên kết/lớp ở service.

const router = Router();

function fail(res, e) {
  return sendError(res, e.message || "Thao tác thất bại", e.status || 400);
}

// Điểm danh của con (phụ huynh)
router.get("/children/:studentId/attendance", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.getChildAttendance(req.user.sub, req.params.studentId, { month: req.query.month }));
  } catch (e) { return fail(res, e); }
});

// Đơn xin nghỉ học
router.post("/children/:studentId/leave-requests", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendCreated(res, await contactBook.createLeaveRequest(req.user, req.params.studentId, req.body || {}));
  } catch (e) { return fail(res, e); }
});

router.get("/leave-requests", authenticate, requireRoles("parent", "teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listLeaveRequests(req.user));
  } catch (e) { return fail(res, e); }
});

router.patch("/leave-requests/:id/decide", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const result = await contactBook.decideLeaveRequest(req.user, req.params.id, !!req.body?.approve);
    sendSuccess(res, result, req.body?.approve ? "Đã duyệt đơn xin nghỉ" : "Đã từ chối đơn xin nghỉ");
  } catch (e) { return fail(res, e); }
});

// Nhận xét của giáo viên
router.post("/students/:studentId/comments", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendCreated(res, await contactBook.createTeacherComment(req.user, req.params.studentId, req.body || {}));
  } catch (e) { return fail(res, e); }
});

router.get("/students/:studentId/comments", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listTeacherComments(req.user, req.params.studentId));
  } catch (e) { return fail(res, e); }
});

router.get("/children/:studentId/comments", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listTeacherComments(req.user, req.params.studentId));
  } catch (e) { return fail(res, e); }
});

// Tin nhắn phụ huynh ↔ giáo viên
router.post("/children/:studentId/messages", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendCreated(res, await contactBook.sendContactMessage(req.user, req.params.studentId, req.body || {}));
  } catch (e) { return fail(res, e); }
});

router.get("/children/:studentId/messages", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listContactMessages(req.user, req.params.studentId));
  } catch (e) { return fail(res, e); }
});

router.post("/students/:studentId/messages", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendCreated(res, await contactBook.sendContactMessage(req.user, req.params.studentId, req.body || {}));
  } catch (e) { return fail(res, e); }
});

router.get("/students/:studentId/messages", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listContactMessages(req.user, req.params.studentId, { parentId: req.query.parentId }));
  } catch (e) { return fail(res, e); }
});

// Đánh dấu đã xử lý / giao việc cho luồng tin nhắn của một phụ huynh.
router.patch("/students/:studentId/thread", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.updateThreadState(req.user, req.params.studentId, req.body || {}));
  } catch (e) { return fail(res, e); }
});

// Danh bạ học sinh trong phạm vi (admin tất cả, giáo viên lớp mình) để
// nhắn riêng phụ huynh từng em kể cả chưa từng có luồng tin nhắn.
router.get("/students", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listContactStudents(req.user, { q: req.query.q, classId: req.query.classId }));
  } catch (e) { return fail(res, e); }
});

router.get("/inbox", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.teacherInbox(req.user));
  } catch (e) { return fail(res, e); }
});

// Mục tiêu học tập + thưởng xu
router.post("/children/:studentId/goals", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendCreated(res, await contactBook.createParentGoal(req.user, req.params.studentId, req.body || {}));
  } catch (e) { return fail(res, e); }
});

router.get("/children/:studentId/goals", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.listParentGoals(req.user, req.params.studentId));
  } catch (e) { return fail(res, e); }
});

router.put("/goals/:id", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.updateParentGoal(req.user, req.params.id, req.body || {}));
  } catch (e) { return fail(res, e); }
});

router.delete("/goals/bulk", authenticate, requireRoles("parent"), async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => contactBook.deleteParentGoal(req.user, id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/goals/:id", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.deleteParentGoal(req.user, req.params.id), "Đã xoá mục tiêu");
  } catch (e) { return fail(res, e); }
});

// Lịch sử đăng nhập của con + đăng xuất mọi thiết bị của con
router.get("/children/:studentId/login-history", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    sendSuccess(res, await contactBook.getChildLoginHistory(req.user.sub, req.params.studentId));
  } catch (e) { return fail(res, e); }
});

router.post("/children/:studentId/revoke-sessions", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    // Kiểm tra liên kết qua chính hàm lịch sử đăng nhập (ném 403 nếu chưa).
    await contactBook.getChildLoginHistory(req.user.sub, req.params.studentId);
    await revokeAllForUser(req.params.studentId);
    sendSuccess(res, { ok: true }, "Đã đăng xuất con khỏi mọi thiết bị");
  } catch (e) { return fail(res, e); }
});

export default router;

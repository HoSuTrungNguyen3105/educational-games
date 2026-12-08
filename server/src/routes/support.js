/**
 * support.js — API ticket hỗ trợ.
 *
 * · POST  /api/support/tickets               — người dùng đăng nhập gửi yêu cầu
 *     (server tự gán cho GV chủ nhiệm lớp người gửi; không có lớp → admin tổng)
 * · GET   /api/support/tickets/mine          — danh sách ticket của chính mình
 * · GET   /api/support/tickets/assigned      — GV: ticket được gán cho mình;
 *     tài khoản có `support_all` (admin tổng): xem hết của mọi GV
 * · PATCH /api/support/tickets/assigned/:id  — GV trả lời/cập nhật ticket được gán
 * · GET   /api/support/admin/tickets         — admin tổng (support_all) xem toàn bộ
 * · PATCH /api/support/admin/tickets/:id     — admin tổng đổi trạng thái/ưu tiên/trả lời
 * · DELETE /api/support/admin/tickets/:id    — admin tổng xóa ticket
 *
 * Quyền: middleware/permission.js — /admin/ đòi `support_all`, /tickets/assigned
 * đòi `support.view` (route còn lại kiểm tra người được gán), phần còn lại cần
 * quyền cơ bản `profile`.
 */
import { Router } from "express";
import { parseBulkUpdate, runBulkUpdate, bulkUpdatePayload } from "../utils/bulkUpdate.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import {
  createTicket,
  listTickets,
  listMyTickets,
  listAssignedTickets,
  getTicket,
  updateTicket,
  deleteTicket,
} from "../services/supportService.js";
import {
  createReport,
  listReports,
  updateReportStatus,
} from "../services/reportService.js";
import { getRolePermissionsCached } from "../services/permissionService.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { respondWithRange } from "../utils/rangeList.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";

const router = Router();

/** Tài khoản này có "toàn quyền" xem mọi ticket? (quyền `support_all`) */
async function hasAllAccess(role) {
  const perms = await getRolePermissionsCached(role).catch(() => []);
  return perms.includes("support_all");
}

// ── Người dùng ──────────────────────────────────────────────────────────
router.post("/tickets", authenticate, async (req, res, next) => {
  try {
    const { title, content, priority } = req.body || {};
    if (!String(title || "").trim() || !String(content || "").trim()) {
      return sendError(res, "Tiêu đề và nội dung là bắt buộc", 400);
    }
    const ticket = await createTicket({ title, content, priority, user: req.user });
    sendCreated(res, ticket, "Đã gửi yêu cầu hỗ trợ");
  } catch (e) { next(e); }
});

router.get("/tickets/mine", authenticate, async (req, res, next) => {
  try {
    const data = await listMyTickets(req.user.sub);
    sendSuccess(res, data);
  } catch (e) { next(e); }
});

// ── Giáo viên được gán / admin tổng ────────────────────────────────────
// GV chỉ thấy ticket của mình; ai có `support_all` (admin tổng) thấy tất cả.
router.get("/tickets/assigned", authenticate, async (req, res, next) => {
  try {
    const data = (await hasAllAccess(req.user.role))
      ? await listTickets()
      : await listAssignedTickets(req.user.sub);
    if (respondWithRange(req, res, data)) return;
    sendSuccess(res, data);
  } catch (e) { next(e); }
});

// GV trả lời / đổi trạng thái ticket được gán cho mình (admin tổng làm được mọi ticket).
router.patch("/tickets/assigned/:id", authenticate, async (req, res, next) => {
  try {
    const ticket = await getTicket(req.params.id);
    if (!ticket) return sendError(res, "Không tìm thấy ticket", 404);
    const mine = ticket.assigneeId && ticket.assigneeId === req.user.sub;
    if (!mine && !(await hasAllAccess(req.user.role))) {
      return sendError(res, "Ticket này không được gán cho bạn", 403);
    }
    const updated = await updateTicket(req.params.id, req.body || {});
    sendSuccess(res, updated, "Đã cập nhật ticket");
  } catch (e) {
    if (e.message === "Không tìm thấy ticket") return sendError(res, e.message, 404);
    next(e);
  }
});

// ── Admin ───────────────────────────────────────────────────────────────
router.get("/admin/tickets", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const data = await listTickets();
    if (respondWithRange(req, res, data)) return;
    sendSuccess(res, data);
  } catch (e) { next(e); }
});

// Cập nhật HÀNG LOẠT ticket — chỉ field status, validate nằm trong
// updateTicket như thao tác đơn lẻ. Body: { ids, patch }. TRƯỚC "/:id".
router.patch("/admin/tickets/bulk", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkUpdate(req.body, ["status"]);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkUpdate(parsed.ids, parsed.patch, (id, p) => updateTicket(id, { status: p.status }));
    sendSuccess(res, bulkUpdatePayload(result), "Đã xử lý cập nhật hàng loạt");
  } catch (e) { next(e); }
});

router.patch("/admin/tickets/:id", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const ticket = await updateTicket(req.params.id, req.body || {});
    sendSuccess(res, ticket, "Đã cập nhật ticket");
  } catch (e) {
    if (e.message === "Không tìm thấy ticket") return sendError(res, e.message, 404);
    sendError(res, e.message, 400);
  }
});

// Xóa HÀNG LOẠT ticket — PHẢI khai báo TRƯỚC "/admin/tickets/:id".
// Body: { ids: string[] } (tối đa BULK_DELETE_MAX_IDS), từng id độc lập:
// ticket không tồn tại chỉ vào `failed`, không hỏng cả batch.
router.delete("/admin/tickets/bulk", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkDelete(parsed.ids, (id) => deleteTicket(id));
    sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

router.delete("/admin/tickets/:id", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    await deleteTicket(req.params.id);
    sendSuccess(res, { id: req.params.id }, "Đã xóa ticket");
  } catch (e) {
    if (e.message === "Không tìm thấy ticket") return sendError(res, e.message, 404);
    next(e);
  }
});

// ── Báo cáo người dùng (an toàn cho bé) ──────────────────────────────────
// Khác ticket hỗ trợ: báo cáo có NGƯỜI BỊ BÁO CÁO + lý do chuẩn hoá, lưu ở
// collection `reports` riêng (xem reportService). Người dùng đăng nhập gửi
// từ màn hình chat; chỉ admin xem danh sách và đánh dấu đã xử lý.
router.post("/reports", authenticate, async (req, res) => {
  try {
    const { reportedId, reason, note } = req.body || {};
    const report = await createReport({
      reporterId: req.user.sub,
      reportedId: reportedId ? String(reportedId) : "",
      reason: String(reason || ""),
      note,
    });
    sendCreated(res, report, "Đã gửi báo cáo");
  } catch (e) {
    sendError(res, e.message, e.status || 400);
  }
});

router.get("/admin/reports", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const data = await listReports();
    if (respondWithRange(req, res, data)) return;
    sendSuccess(res, data);
  } catch (e) { next(e); }
});

router.patch("/admin/reports/:id", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const report = await updateReportStatus(req.params.id, String(req.body?.status || ""));
    sendSuccess(res, report, "Đã cập nhật báo cáo");
  } catch (e) {
    sendError(res, e.message, e.status || 400);
  }
});

export default router;

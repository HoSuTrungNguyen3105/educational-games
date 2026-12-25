import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import * as notificationService from "../services/notificationService.js";
import * as broadcastService from "../services/broadcastService.js";
import * as scheduledBroadcastService from "../services/broadcastService.js";
import * as userDeviceService from "../services/fcmService.js";
import { sendSuccess, sendError, buildPagination } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";

const router = Router();

// ── Device Token Management ──

// POST /api/notifications/device-token — register device
router.post("/device-token", authenticate, async (req, res, next) => {
  try {
    const { token, deviceType } = req.body || {};
    if (!token) return sendError(res, "Token là bắt buộc", 400);
    const device = await userDeviceService.registerDevice(req.user.sub, token, deviceType || "WEB");
    console.log(`[API] device-token registered/updated for user=${req.user.sub} active=${device.isActive}`);
    sendSuccess(res, device);
  } catch (e) { next(e); }
});

// DELETE /api/notifications/device-token — remove device
router.delete("/device-token", authenticate, async (req, res, next) => {
  try {
    const { token } = req.body || {};
    if (!token) return sendError(res, "Token là bắt buộc", 400);
    const removed = await userDeviceService.removeDevice(token);
    console.log(`[API] device-token removed for user=${req.user.sub} removed=${removed}`);
    sendSuccess(res, { ok: true });
  } catch (e) { next(e); }
});

// (GET /api/notifications/devices đã bị gỡ: không còn caller nào trong
// client — client chỉ đăng ký/gỡ device-token và reset toàn bộ token.)

// DELETE /api/notifications/devices/reset — reset all device tokens for current user (re-register after reinstall)
router.delete("/devices/reset", authenticate, async (req, res, next) => {
  try {
    const result = await userDeviceService.deactivateAllByUser(req.user.sub);
    sendSuccess(res, { ok: true, deactivated: result.modifiedCount });
  } catch (e) { next(e); }
});

// ── Notification CRUD ──

// GET /api/notifications — list current user's notifications
router.get("/", authenticate, async (req, res, next) => {
  try {
    const unreadOnly = req.query.unread === "true";
    // Banner home/phụ huynh gọi ?source=broadcast để chỉ lấy thông báo
    // Trung tâm gửi; danh sách chung (chuông) giữ nguyên mọi loại.
    const notifications = req.query.source === "broadcast"
      ? await notificationService.listBannerByUser(req.user.sub, {})
      : await notificationService.listByUser(req.user.sub, { unreadOnly });
    sendSuccess(res, notifications);
  } catch (e) {
    next(e);
  }
});

// GET /api/notifications/unread-count
router.get("/unread-count", authenticate, async (req, res, next) => {
  try {
    const count = await notificationService.getUnreadCount(req.user.sub);
    sendSuccess(res, { count });
  } catch (e) {
    next(e);
  }
});

// POST /api/notifications/:id/read
router.post("/:id/read", authenticate, async (req, res, next) => {
  try {
    await notificationService.markRead(req.params.id, req.user.sub);
    sendSuccess(res, { ok: true });
  } catch (e) {
    next(e);
  }
});

// POST /api/notifications/read-all
router.post("/read-all", authenticate, async (req, res, next) => {
  try {
    await notificationService.markAllRead(req.user.sub, { bannerOnly: req.query.source === "broadcast" });
    sendSuccess(res, { ok: true });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/notifications/bulk — xoá thông báo của mình theo { ids: [...] } một request.
router.delete("/bulk", authenticate, async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const { getCollection } = await import("../db.js");
    const col = getCollection("notifications");
    const rows = await col.find({ id: { $in: parsed.ids }, toUserId: req.user.sub }).project({ id: 1 }).toArray();
    const deleted = [...new Set(rows.map((r) => r.id))];
    if (deleted.length) await col.deleteMany({ id: { $in: deleted }, toUserId: req.user.sub });
    const set = new Set(deleted);
    const failed = parsed.ids.filter((id) => !set.has(id)).map((id) => ({ id, error: "Không tìm thấy thông báo" }));
    sendSuccess(res, bulkResultPayload({ deleted, failed }), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

// DELETE /api/notifications/all — xóa hết thông báo (dùng để test)
router.delete("/all", authenticate, async (req, res, next) => {
  try {
    const { getCollection } = await import("../db.js");
    const result = await getCollection("notifications").deleteMany({ toUserId: req.user.sub });
    sendSuccess(res, { deleted: result.deletedCount });
  } catch (e) {
    next(e);
  }
});

// POST /api/notifications/test-push — send a test push notification to current user's registered devices
router.post("/test-push", authenticate, async (req, res, next) => {
  try {
    const { sendPushToUser } = await import("../services/fcmService.js");
    console.log(`[API] test-push requested by user: ${req.user.sub}`);
    const result = await sendPushToUser(req.user.sub, {
      title: "🧪 Kiểm tra thông báo",
      body: "Chúc mừng! Thiết bị di động của bạn đã nhận được thông báo đẩy từ EduPlay.",
      type: "TEST",
      data: { test: "true", timestamp: new Date().toISOString() },
    });
    console.log(`[API] test-push result:`, JSON.stringify(result));
    // Hiển thị thông báo về token đã bị remove
    if (result.invalidTokensRemoved > 0) {
      console.log(`[API] ${result.invalidTokensRemoved} token(s) không còn hợp lệ đã được xóa khỏi database.`);
    }
    sendSuccess(res, result);
  } catch (e) {
    console.error("[API] test-push error:", e);
    next(e);
  }
});

// ── Trung tâm gửi thông báo (admin/giáo viên, Nguyên giao 2026-12-11) ────
// POST /api/notifications/broadcast — gửi tới nhóm người nhận; giáo viên chỉ
// gửi cho lớp mình phụ trách, toàn trường chỉ admin (broadcastService chặn).
router.post("/broadcast", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const record = await broadcastService.sendBroadcast(req.user, req.body || {});
    sendSuccess(res, record, `Đã gửi thông báo tới ${record.sentCount} người`);
  } catch (e) {
    return sendError(res, e.message || "Gửi thông báo thất bại", e.status || 400);
  }
});

// POST /api/notifications/broadcast/preview — xem trước số người nhận thật
// theo đúng luật phạm vi (không gửi). Giáo viên lớp khác → 403 như gửi thật.
router.post("/broadcast/preview", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await broadcastService.previewBroadcast(req.user, req.body || {}));
  } catch (e) {
    return sendError(res, e.message || "Không xem trước được người nhận", e.status || 400);
  }
});

// Nháp & mẫu thông báo — lưu thật, chỉ chủ sở hữu (kể cả admin không xem
// nháp của người khác). Xoá nhiều = một request { ids: [...] }.
router.get("/broadcast-drafts", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await broadcastService.listBroadcastDrafts(req.user));
  } catch (e) {
    return sendError(res, e.message || "Không tải được nháp/mẫu", e.status || 400);
  }
});

router.post("/broadcast-drafts", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await broadcastService.saveBroadcastDraft(req.user, req.body || {}), "Đã lưu nháp/mẫu");
  } catch (e) {
    return sendError(res, e.message || "Lưu nháp/mẫu thất bại", e.status || 400);
  }
});

router.delete("/broadcast-drafts/bulk", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => broadcastService.deleteBroadcastDraft(req.user, id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/broadcast-drafts/:id", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await broadcastService.deleteBroadcastDraft(req.user, req.params.id), "Đã xoá nháp/mẫu");
  } catch (e) {
    return sendError(res, e.message || "Xoá nháp/mẫu thất bại", e.status || 400);
  }
});

// GET /api/notifications/broadcasts — lịch sử đã gửi (admin thấy tất cả,
// giáo viên chỉ thấy lượt của mình).
router.get("/broadcasts", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const items = await broadcastService.listBroadcasts(req.user, { limit: req.query.limit });
    if (respondWithRange(req, res, items)) return;
    sendSuccess(res, items, "success", buildPagination({ page: 1, perPage: Math.max(1, items.length), total: items.length }));
  } catch (e) {
    return sendError(res, e.message || "Không tải được lịch sử gửi", e.status || 400);
  }
});

// DELETE /api/notifications/broadcasts — xoá lịch sử + bản người nhận
// (chọn nhiều). Admin xoá mọi lượt, giáo viên chỉ lượt của mình.
router.delete("/broadcasts", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const result = await broadcastService.deleteBroadcasts(req.user, req.body?.ids);
    sendSuccess(res, result, `Đã xoá ${result.deletedBroadcasts} thông báo`);
  } catch (e) {
    return sendError(res, e.message || "Xoá thông báo thất bại", e.status || 400);
  }
});

// ── Hẹn giờ gửi thông báo (Nguyên giao 2026-12-20) ──────────────────────
router.post("/scheduled", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const item = await scheduledBroadcastService.scheduleBroadcast(req.user, req.body || {});
    sendSuccess(res, item, "Đã hẹn giờ gửi thông báo");
  } catch (e) {
    return sendError(res, e.message || "Hẹn giờ thất bại", e.status || 400);
  }
});

router.get("/scheduled", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const items = await scheduledBroadcastService.listScheduledBroadcasts(req.user);
    if (respondWithRange(req, res, items)) return;
    sendSuccess(res, items, "success", buildPagination({ page: 1, perPage: Math.max(1, items.length), total: items.length }));
  } catch (e) {
    return sendError(res, e.message || "Không tải được lịch gửi", e.status || 400);
  }
});

router.delete("/scheduled/bulk", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => scheduledBroadcastService.cancelScheduledBroadcast(req.user, id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/scheduled/:id", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await scheduledBroadcastService.cancelScheduledBroadcast(req.user, req.params.id), "Đã huỷ lịch gửi");
  } catch (e) {
    return sendError(res, e.message || "Huỷ lịch gửi thất bại", e.status || 400);
  }
});

export default router;

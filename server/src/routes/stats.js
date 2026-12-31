import { Router } from "express";
import * as statsService from "../services/statsService.js";
import { getTodoCounts, getCoinProgressSummary } from "../services/metricsService.js";
import { getStudentAlerts } from "../services/studentAlertService.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { authenticate, requireRoles } from "../middleware/auth.js";

const router = Router();

// GET /api/stats/student-alerts — học sinh cần chú ý (không hoạt động,
// nhiều bài quá hạn, độ chính xác tụt mạnh). Admin mọi lớp, giáo viên
// chỉ lớp mình phụ trách.
router.get("/student-alerts", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await getStudentAlerts(req.user, req.query));
  } catch (e) {
    return sendError(res, e.message || "Không tải được cảnh báo học sinh", e.status || 400);
  }
});

// GET /api/stats/overview — thống kê tổng quan theo PHẠM VI tài khoản
// (metricsService): admin toàn hệ thống, giáo viên tổng hợp hệ thống,
// phụ huynh CHỈ con đã liên kết active (không nhận tổng hệ thống).
router.get("/overview", authenticate, requireRoles("teacher", "admin", "parent"), async (req, res, next) => {
  try {
    sendSuccess(res, await statsService.getOverview(req.user));
  } catch (e) {
    next(e);
  }
});

// GET /api/stats/todo-counts — badge việc cần làm ở menu quản trị:
// đơn xin nghỉ chờ duyệt + ticket chưa xong + thông báo chưa đọc,
// đúng phạm vi từng vai trò (giáo viên: lớp mình/ticket được gán).
router.get("/todo-counts", authenticate, requireRoles("teacher", "admin", "parent"), async (req, res, next) => {
  try {
    sendSuccess(res, await getTodoCounts(req.user));
  } catch (e) {
    next(e);
  }
});

// GET /api/stats/coin-progress — tổng Xu & Tiến trình MỘT nguồn
// (metricsDefinitions.summarizeCoinProgress): xu/sao từ ví users.coins/stars,
// XP chuẩn như /auth/me, progress loại sổ XP. Trang CoinManagement dùng số
// này cho thẻ tổng + XP/cấp từng người thay vì tự cộng hai danh sách ở client.
router.get("/coin-progress", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    sendSuccess(res, await getCoinProgressSummary(req.user));
  } catch (e) {
    next(e);
  }
});

router.get("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    // ?days=...&fields=totals.games,activity hoặc ?scope=library — lọc server, không trả full definitions/sources.
    if (req.query.scope && !statsService.STATS_SCOPES[req.query.scope]) return sendError(res, "scope không hợp lệ", 400);
    const data = await statsService.getStats({ days: req.query.days, fields: req.query.fields, scope: req.query.scope });
    const body = { status: true, code: 200, msg: "success", data };
    res.set("Content-Type", "application/json; charset=utf-8");
    res.send(JSON.stringify(body));
  } catch (e) {
    next(e);
  }
});

export default router;

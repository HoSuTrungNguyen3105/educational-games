import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { listLeaderboard } from "../services/authService.js";
import { getClassLeaderboard, getWeeklyLeaderboard } from "../services/rankService.js";
import { sendSuccess, buildPagination } from "../utils/response.js";

// ── Bảng xếp hạng: /api/leaderboard ───────────────────────────────────────
// Endpoint RIÊNG cho trang Bảng xếp hạng phía người dùng. Trước đây trang
// này gọi GET /api/users (chỉ giáo viên/admin + quyền users.view) nên học
// sinh vào luôn bị 403. Endpoint này chỉ cần đăng nhập (mọi vai trò), trả
// field tối thiểu của học sinh — KHÔNG nới lỏng /api/users.
const router = Router();

router.use(authenticate);

router.get("/", async (_req, res, next) => {
  try {
    const data = await listLeaderboard(50);
    sendSuccess(res, data, "success", buildPagination({ total: data.length }));
  } catch (e) {
    next(e);
  }
});

// GET /api/leaderboard/class — xếp hạng điểm rank trong lớp của học sinh
// (giáo viên: ?classId= lớp mình phụ trách; admin: bất kỳ lớp).
router.get("/class", async (req, res, next) => {
  try {
    const data = await getClassLeaderboard(req.user, req.query.classId || null);
    sendSuccess(res, data);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ status: false, code: e.status, msg: e.message, data: null });
    next(e);
  }
});

// GET /api/leaderboard/weekly — xếp hạng tuần này (thứ Hai–Chủ nhật VN).
router.get("/weekly", async (_req, res, next) => {
  try { sendSuccess(res, await getWeeklyLeaderboard(50)); } catch (e) { next(e); }
});

export default router;

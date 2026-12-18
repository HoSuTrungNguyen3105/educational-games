import { Router } from "express";
import * as statsService from "../services/statsService.js";
import { getStudentAlerts } from "../services/studentAlertService.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { authenticate, requireRoles } from "../middleware/auth.js";

const router = Router();

// GET /api/stats/student-alerts — học sinh cần chú ý (không hoạt động,
// nhiều bài quá hạn, độ chính xác tụt mạnh). Admin mọi lớp, giáo viên
// chỉ lớp mình phụ trách.
router.get("/student-alerts", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    sendSuccess(res, await getStudentAlerts(req.user));
  } catch (e) {
    return sendError(res, e.message || "Không tải được cảnh báo học sinh", e.status || 400);
  }
});

// GET /api/stats/overview — thống kê tổng quan hệ thống (người dùng theo
// vai trò, lớp + sĩ số, bài học, đăng ký mới, điểm danh/nộp bài hôm nay,
// việc cần chú ý) cho khối tổng quan đầu Dashboard.
router.get("/overview", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    sendSuccess(res, await statsService.getOverview());
  } catch (e) {
    next(e);
  }
});

router.get("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    // ?days=7|14|30|90|180 — cửa sổ biểu đồ; statsService tự chặn về khoảng hợp lệ.
    const data = await statsService.getStats({ days: req.query.days });
    const body = { status: true, code: 200, msg: "success", data };
    res.set("Content-Type", "application/json; charset=utf-8");
    res.send(JSON.stringify(body));
  } catch (e) {
    next(e);
  }
});

export default router;

import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import {
  getSkillMap, getPlacement, submitPlacement,
  getPractice, submitPractice, getDueReviews, answerReview,
} from "../services/learningPathService.js";

// Lộ trình học của chính học sinh (mục 1–3): bản đồ kỹ năng + xếp lớp,
// luyện tập câu dùng nhiều ngữ cảnh, ôn câu sai đến hạn, gỡ điểm nghẽn.
// Mọi endpoint chỉ đụng dữ liệu của người đăng nhập; đáp án không bao
// giờ gửi xuống client trước khi nộp (chấm phía server).
const router = Router();
router.use(authenticate);

const wrap = (fn) => async (req, res) => {
  try { return sendSuccess(res, await fn(req)); }
  catch (e) { return sendError(res, e.message || "Có lỗi xảy ra", e.status || 500); }
};

router.get("/map", wrap((req) => getSkillMap(req.user.sub)));
router.get("/placement", wrap((req) => getPlacement(req.user.sub, req.query.subject)));
router.post("/placement/submit", wrap((req) => submitPlacement(req.user.sub, req.body || {})));
router.get("/practice", wrap((req) => getPractice(req.user.sub, { skill: req.query.skill, mode: req.query.mode })));
router.post("/practice/submit", wrap((req) => submitPractice(req.user.sub, req.body || {})));
router.get("/review/due", wrap((req) => getDueReviews(req.user.sub)));
router.post("/review/:id/answer", wrap((req) => answerReview(req.user.sub, req.params.id, req.body || {})));

export default router;

// routes/englishB1.js — đồng bộ tiến độ English B1 của CHÍNH tài khoản đang
// đăng nhập (`req.user.sub`); không nhận userId từ client.
import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import * as progressService from "../services/englishB1ProgressService.js";

const router = Router();
router.use(authenticate);

function fail(res, err) {
  if (err?.status === 409 && err.current) {
    return sendError(res, err.message || "Tiến độ đã thay đổi", 409, { data: err.current });
  }
  return sendError(res, err?.message || "Thao tác thất bại", err?.status || 400);
}

// GET /api/english-b1/progress — bản cloud hiện tại của chính mình.
router.get("/progress", async (req, res) => {
  try {
    sendSuccess(res, await progressService.getProgress(req.user.sub));
  } catch (err) {
    fail(res, err);
  }
});

// PUT /api/english-b1/progress { progress, baseUpdatedAt } — ghi có kiểm tra
// xung đột; 409 trả bản hiện tại trong `data` để client gộp rồi thử lại.
router.put("/progress", async (req, res) => {
  try {
    const { progress, baseUpdatedAt = null } = req.body || {};
    sendSuccess(res, await progressService.saveProgress(req.user.sub, progress, baseUpdatedAt));
  } catch (err) {
    fail(res, err);
  }
});

// DELETE /api/english-b1/progress — xoá bản cloud của chính mình (reset).
router.delete("/progress", async (req, res) => {
  try {
    sendSuccess(res, await progressService.deleteProgress(req.user.sub));
  } catch (err) {
    fail(res, err);
  }
});

export default router;

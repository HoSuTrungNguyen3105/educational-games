// routes/portfolio.js — Mục 8: portfolio của bé + comment.
//
//   GET    /api/portfolio/me                          portfolio của chính bé
//   GET    /api/portfolio/students/:studentId         xem theo quyền (con đã
//                                                     liên kết / lớp mình dạy / admin)
//   POST   /api/portfolio/me/entries                  bé tự thêm mục
//   DELETE /api/portfolio/me/entries/bulk { ids }     xoá mục (một request)
//   PUT    /api/portfolio/me/state { pinnedKeys, hiddenKeys }
//   POST   /api/portfolio/students/:studentId/comments { body, entryKey? }
//   DELETE /api/portfolio/comments/bulk { ids }       xoá comment của mình
//
// Mọi chốt quyền nằm ở portfolioService.assertCanViewPortfolio — route
// chỉ xác thực đăng nhập rồi chuyển tiếp, không tin studentId từ client.

import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import * as portfolio from "../services/portfolioService.js";

const router = Router();
const fail = (res, e) => sendError(res, e.message || "Thao tác thất bại", e.status || 400);

router.get("/me", authenticate, async (req, res) => {
  try {
    sendSuccess(res, await portfolio.getPortfolio(req.user, req.user.sub));
  } catch (e) { fail(res, e); }
});

router.get("/students/:studentId", authenticate, async (req, res) => {
  try {
    sendSuccess(res, await portfolio.getPortfolio(req.user, req.params.studentId));
  } catch (e) { fail(res, e); }
});

router.post("/me/entries", authenticate, async (req, res) => {
  try {
    sendCreated(res, await portfolio.createEntry(req.user, req.body || {}), "Đã thêm vào portfolio");
  } catch (e) { fail(res, e); }
});

router.delete("/me/entries/bulk", authenticate, async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => portfolio.deleteEntry(req.user, id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.put("/me/state", authenticate, async (req, res) => {
  try {
    sendSuccess(res, await portfolio.saveState(req.user, req.body || {}), "Đã lưu sắp xếp portfolio");
  } catch (e) { fail(res, e); }
});

router.post("/students/:studentId/comments", authenticate, async (req, res) => {
  try {
    const comment = await portfolio.createComment(req.user, req.params.studentId, req.body || {});
    sendCreated(res, comment, "Đã gửi nhận xét");
  } catch (e) { fail(res, e); }
});

router.delete("/comments/bulk", authenticate, async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => portfolio.deleteComment(req.user, id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

export default router;

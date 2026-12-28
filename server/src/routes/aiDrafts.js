// routes/aiDrafts.js — Hàng duyệt nội dung AI nháp (/api/ai-drafts).
// Giáo viên/admin tạo nháp (bài học / bộ câu hỏi / game) bằng AI Groq
// trực tiếp hoặc webhook n8n; nội dung chỉ xuất bản khi bấm Duyệt.
// Logic nằm ở services/aiDraftService.js; file này chỉ chốt quyền +
// envelope. Tách riêng khỏi routes/automation.js (cấu hình automation).
import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import * as aiDraftService from "../services/aiDraftService.js";

const router = Router();
const staffOnly = [authenticate, requireRoles("teacher", "admin")];
const actorOf = (req) => ({ id: req.user.sub, role: req.user.role });

function fail(res, e, where) {
  const status = Number(e?.status) || Number(e?.httpCode) || 500;
  const extra = {};
  if (Array.isArray(e?.errors)) extra.errors = e.errors;
  if (e?.validation) extra.validation = e.validation;
  return sendError(
    res,
    e?.message || `Lỗi ${where}.`,
    status >= 400 && status < 600 ? status : 500,
    Object.keys(extra).length ? extra : null,
  );
}

// POST /api/ai-drafts/generate { kind, subject, grade, topic, difficulty, count, source? }
// → 201 draft pending (chưa xuất bản gì).
router.post("/generate", ...staffOnly, async (req, res) => {
  try {
    const draft = await aiDraftService.generateDraft(req.body || {}, actorOf(req), req);
    sendCreated(res, draft, "AI đã tạo bản nháp — chờ duyệt, chưa xuất bản.");
  } catch (e) {
    fail(res, e, "tạo bản nháp AI");
  }
});

// GET /api/ai-drafts?status=pending|approved|rejected&kind=&limit=
// Mặc định: pending lên trước + bản vừa quyết gần đây. Admin thấy tất
// cả, giáo viên chỉ thấy nháp của mình.
router.get("/", ...staffOnly, async (req, res) => {
  try {
    const { items, total, pendingCount } = await aiDraftService.listDrafts(actorOf(req), {
      status: req.query.status,
      kind: req.query.kind,
      limit: req.query.limit,
    });
    sendSuccess(res, { items, total, ...(pendingCount != null ? { pendingCount } : {}) });
  } catch (e) {
    fail(res, e, "đọc hàng duyệt nháp AI");
  }
});

// GET /api/ai-drafts/:id — chi tiết một draft (kèm payload/validation).
router.get("/:id", ...staffOnly, async (req, res) => {
  try {
    sendSuccess(res, await aiDraftService.getDraft(req.params.id, actorOf(req)));
  } catch (e) {
    fail(res, e, "đọc bản nháp AI");
  }
});

// POST /api/ai-drafts/:id/approve — xuất bản thật theo kind.
router.post("/:id/approve", ...staffOnly, async (req, res) => {
  try {
    const { draft, detail } = await aiDraftService.approveDraft(req.params.id, actorOf(req), req);
    sendSuccess(res, draft, detail);
  } catch (e) {
    fail(res, e, "duyệt bản nháp AI");
  }
});

// POST /api/ai-drafts/:id/reject { reason } — lý do bắt buộc.
router.post("/:id/reject", ...staffOnly, async (req, res) => {
  try {
    const { draft, detail } = await aiDraftService.rejectDraft(
      req.params.id, actorOf(req), req.body?.reason, req,
    );
    sendSuccess(res, draft, detail);
  } catch (e) {
    fail(res, e, "từ chối bản nháp AI");
  }
});

export default router;

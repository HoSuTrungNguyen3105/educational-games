// routes/automation.js — Tự động hoá n8n cho trang Quản lý AI.
// CHỈ admin (route tự chốt requireRoles("admin") như /api/ai/chat-logs;
// permissionFilter toàn cục chỉ là tầng lọc thô). Server giữ API key của
// n8n (env N8N_API_KEY) và proxy sang n8n tự host — frontend không bao
// giờ thấy key.
import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { getN8nStatus, listN8nWorkflows, setN8nWorkflowActive, n8nConfigured } from "../services/n8nService.js";

const router = Router();

function fail(res, e, where) {
  const status = Number(e?.status) || 500;
  return sendError(res, e?.message || `Lỗi ${where}.`, status >= 400 && status < 600 ? status : 500);
}

router.get("/n8n/status", authenticate, requireRoles("admin"), async (_req, res) => {
  try {
    sendSuccess(res, await getN8nStatus());
  } catch (e) {
    fail(res, e, "đọc trạng thái n8n");
  }
});

router.get("/n8n/workflows", authenticate, requireRoles("admin"), async (_req, res) => {
  try {
    if (!n8nConfigured()) {
      return sendError(res, "Chưa cấu hình N8N_API_KEY trên server — xem hướng dẫn ở mục Tự động hoá trong trang Quản lý AI.", 503);
    }
    sendSuccess(res, await listN8nWorkflows());
  } catch (e) {
    fail(res, e, "đọc danh sách workflow n8n");
  }
});

router.post("/n8n/workflows/:id/toggle", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    if (!n8nConfigured()) {
      return sendError(res, "Chưa cấu hình N8N_API_KEY trên server.", 503);
    }
    const active = req.body?.active === true;
    sendSuccess(res, await setN8nWorkflowActive(req.params.id, active));
  } catch (e) {
    fail(res, e, "đổi trạng thái workflow n8n");
  }
});

export default router;

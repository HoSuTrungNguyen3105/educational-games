// routes/automation.js — Tự động hoá: n8n (trang Quản lý AI) + automation
// đợt 1 (nhắc sắp hạn / báo quá hạn / báo cáo tuần / webhook).
// CHỈ admin (route tự chốt requireRoles("admin") như /api/ai/chat-logs;
// permissionFilter toàn cục chỉ là tầng lọc thô). Server giữ API key của
// n8n (env N8N_API_KEY) và secret ký webhook (env
// AUTOMATION_WEBHOOK_SECRET) — frontend không bao giờ thấy chúng.
//
//   GET  /api/automation/config        nhánh automation của system_config
//                                      (ghi cấu hình vẫn qua PUT /api/system/config)
//   GET  /api/automation/runs          lịch sử lượt chạy (?kind=&limit=)
//   POST /api/automation/run/:kind     chạy tay deadline|overdue|weekly-report
//                                      body { force } bỏ qua cooldown/chống trùng tuần
//   POST /api/automation/webhook/test  gửi webhook thử tới automation.webhookUrl
import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError, sendList } from "../utils/response.js";
import { getN8nStatus, listN8nWorkflows, setN8nWorkflowActive, n8nConfigured } from "../services/n8nService.js";
import {
  getAutomationConfigView, listAutomationRuns, runAutomation, testAutomationWebhook,
} from "../services/automationService.js";
import * as auditService from "../services/auditService.js";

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


// ── Automation đợt 1 ──────────────────────────────────────────────────────

router.get("/config", authenticate, requireRoles("admin"), async (_req, res) => {
  try {
    sendSuccess(res, await getAutomationConfigView());
  } catch (e) {
    fail(res, e, "đọc cấu hình tự động hoá");
  }
});

router.get("/runs", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, Math.round(Number(req.query.limit) || 50)));
    const page = Math.max(1, Math.round(Number(req.query.page) || 1));
    const { items, total } = await listAutomationRuns({ kind: req.query.kind, limit, page });
    sendList(res, items, { page, perPage: limit, total });
  } catch (e) {
    fail(res, e, "đọc lịch sử tự động hoá");
  }
});

router.post("/run/:kind", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const run = await runAutomation(req.params.kind, req.user, {
      force: req.body?.force === true,
      trigger: "manual",
    });
    await auditService.record({
      req,
      action: auditService.AUDIT.AUTOMATION_RUN,
      target: `automation:${run.kind}`,
      result: run.errors > 0 ? "fail" : "success",
      message: `Chạy tay ${run.kind}${run.force ? " (force)" : ""}: gửi ${run.sent}, bỏ qua ${run.skipped}, lỗi ${run.errors}${run.skippedReason ? ` (${run.skippedReason})` : ""}`,
      meta: { runId: run.id, kind: run.kind, force: run.force, sent: run.sent, skipped: run.skipped, errors: run.errors },
    });
    sendSuccess(res, run, run.skippedReason === "disabled"
      ? "Loại tự động hoá này đang tắt trong Cấu hình hệ thống"
      : "Đã chạy tự động hoá");
  } catch (e) {
    fail(res, e, "chạy tự động hoá");
  }
});

router.post("/webhook/test", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const result = await testAutomationWebhook(req.user);
    await auditService.record({
      req,
      action: auditService.AUDIT.AUTOMATION_WEBHOOK_TEST,
      target: "automation:webhook",
      result: result.ok ? "success" : "fail",
      message: result.ok
        ? `Webhook thử thành công (HTTP ${result.status}, ${result.attempts} lần thử)`
        : `Webhook thử thất bại: ${result.error || "không rõ"}`,
      meta: { ok: result.ok, status: result.status, attempts: result.attempts, enabled: result.enabled },
    });
    // Trả 200 kèm ok=false để trang quản trị hiện chi tiết lỗi webhook
    // (envelope lỗi không mang data) — đây là kết quả kiểm tra, không
    // phải lỗi của API này.
    sendSuccess(res, result, result.ok ? "Webhook thử thành công" : "Webhook thử thất bại");
  } catch (e) {
    fail(res, e, "gửi webhook thử");
  }
});

export default router;

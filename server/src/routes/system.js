// routes/system.js — API cho trang Cài đặt quản trị.
//
//   GET  /api/system/status         tình trạng API / MongoDB / Supabase / tải HTML
//   GET  /api/system/storage        thống kê số game, HTML, thumbnail, dung lượng
//   POST /api/system/scan           quét link htmlUrl + thumbnail của template (chỉ đọc)
//   GET  /api/system/config         cấu hình hệ thống (admin)
//   PUT  /api/system/config         lưu cấu hình (whitelist + audit log)
//   GET  /api/system/logs           nhật ký thao tác, có tìm kiếm/lọc/phân trang
//   GET  /api/system/data-quality   báo cáo dữ liệu trùng/mồ côi (chỉ admin, chỉ đọc)
//   POST /api/system/backup         tải JSON sao lưu (chỉ admin, không bí mật)
//   POST /api/system/danger/delete  xoá dữ liệu theo phạm vi + gõ xác nhận (chỉ admin)
//   GET  /api/system/backups        danh sách snapshot sao lưu (chỉ admin)
//   POST /api/system/backups        tạo snapshot ngay (chỉ admin)
//   GET  /api/system/backups/:id/download  tải snapshot (chỉ admin)
//   POST /api/system/backups/:id/restore   khôi phục snapshot + gõ xác nhận (chỉ admin)
//   GET  /api/system/trash          thùng rác theo đợt xoá (chỉ admin)
//   POST /api/system/trash/:batchId/restore  khôi phục đợt xoá (chỉ admin)
//   POST /api/system/trash/:batchId/purge    xoá vĩnh viễn + gõ xác nhận (chỉ admin)
//   GET  /api/system/monitoring     lịch sử mẫu + cảnh báo + ngưỡng giám sát
//   PUT  /api/system/monitoring/thresholds  lưu ngưỡng cảnh báo (settings.edit)
//   POST /api/system/monitoring/sample      lấy một mẫu ngay (settings.edit)
//   GET  /api/system/public-config  banner bảo trì + tên site cho mọi client (không cần đăng nhập)
//
// Quyền: mọi đường dẫn /api/system/* bị middleware/permission.js gác bằng
// `settings.view` (đọc) / `settings.edit` (ghi) — kiểm tra ở SERVER, không chỉ ẩn nút.
// Response theo envelope chung: { status, code, msg, data }.

import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError, buildPagination } from "../utils/response.js";
import * as systemService from "../services/systemService.js";
import * as systemConfig from "../services/systemConfigService.js";
import * as auditService from "../services/auditService.js";
import { storeThumbnail } from "../services/templateStorageService.js";
import * as dataAdmin from "../services/dataAdminService.js";
import { getDataQualityReport } from "../services/dataQualityService.js";
import * as monitoring from "../services/monitoringService.js";

const router = Router();
router.use(authenticate);

/** data-URL ảnh → upload Supabase, trả URL; link thường giữ nguyên; rỗng → "". */
async function resolveImageUrl(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (!/^data:image\//i.test(v)) throw new Error("Logo/favicon phải là ảnh (PNG/JPG/WebP) hoặc link http(s)");
  const saved = await storeThumbnail(v);
  return saved.url;
}

// ── A. Tình trạng hệ thống ────────────────────────────────────────────────
router.get("/status", async (req, res, next) => {
  try {
    const refresh = req.query.refresh === "1" || req.query.refresh === "true";
    sendSuccess(res, await systemService.getSystemStatus({ force: refresh }));
  } catch (e) { next(e); }
});

// ── B. Lưu trữ game ───────────────────────────────────────────────────────
router.get("/storage", async (_req, res, next) => {
  try {
    sendSuccess(res, await systemService.getStorageStats());
  } catch (e) { next(e); }
});

// ── C. Kiểm tra URL game ─────────────────────────────────────────────────
router.post("/scan", async (req, res, next) => {
  try {
    const { page, perPage, force } = req.body || {};
    const result = await systemService.scanTemplates({ page, perPage, force: force === true });
    await auditService.record({
      req,
      action: auditService.AUDIT.SCAN_RUN,
      target: `templates page=${result.page}/${result.totalPages}`,
      result: "success",
      message: result.cached ? "Kết quả cũ (trong thời gian chờ)" : `Quét ${result.checked}/${result.total} template`,
      meta: { summary: result.summary, cached: result.cached },
    });
    sendSuccess(res, result, result.cached ? "cached" : "success");
  } catch (e) {
    if (e.code === "scan_running") return sendError(res, e.message, 409);
    next(e);
  }
});

// ── F/G. Cấu hình chung + thông báo ──────────────────────────────────────
const redactConfigForRole = (config, role) => {
  if (role === "admin" || !config) return config;
  const copy = JSON.parse(JSON.stringify(config));
  // Địa chỉ nội bộ (n8n/webhook) chỉ admin thấy; vai khác nhận rỗng.
  if (copy.automation) copy.automation = { ...copy.automation, n8nUrl: "", webhookUrl: "" };
  return copy;
};

router.get("/config", async (req, res, next) => {
  try {
    sendSuccess(res, redactConfigForRole(await systemConfig.getConfig(), req.user?.role));
  } catch (e) { next(e); }
});

router.put("/config", async (req, res, next) => {
  try {
    const patch = req.body && typeof req.body === "object" ? req.body : {};
    const clean = JSON.parse(JSON.stringify(patch));

    // Logo/favicon/banner gửi lên dạng ảnh (data-URL) → đổi thành link Supabase trước khi ghi DB.
    for (const key of ["logoUrl", "faviconUrl", "bannerImageUrl", "parentBannerImageUrl"]) {
      const v = clean?.site?.[key];
      if (typeof v === "string" && v.startsWith("data:")) {
        clean.site[key] = await resolveImageUrl(v);
      } else if (typeof v === "string") {
        clean.site[key] = v.trim();
      }
    }

    const result = await systemConfig.updateConfig(clean, req.user);
    await auditService.record({
      req,
      action: auditService.AUDIT.CONFIG_UPDATE,
      target: "system_config:global",
      result: "success",
      message: result.changed.length ? result.changed.join(", ") : "Không có thay đổi",
      // Chỉ ghi TÊN khoá thay đổi — không ghi giá trị (ảnh/logo có thể là URL dài).
      meta: { changed: result.changed, ignored: result.ignored },
    });
    sendSuccess(res, { config: redactConfigForRole(result.config, req.user?.role), changed: result.changed, ignored: result.ignored });
  } catch (e) {
    if (/phải là ảnh|link http/i.test(e.message)) return sendError(res, e.message, 400);
    next(e);
  }
});

// ── Vùng nguy hiểm: sao lưu + xoá dữ liệu (chỉ admin) ───────────────────
// Báo cáo dữ liệu trùng/mồ côi — CHỈ admin, CHỈ đọc (không tự gộp/xoá).
// Giáo viên/phụ huynh bị 403 ở đây kể cả khi có quyền settings.view.
router.get("/data-quality", requireRoles("admin"), async (_req, res, next) => {
  try {
    sendSuccess(res, await getDataQualityReport());
  } catch (e) { next(e); }
});

router.post("/backup", requireRoles("admin"), async (req, res, next) => {
  try {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    res.set({
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="eduplay-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    });
    const result = await dataAdmin.streamBackup(res, req.user);
    await auditService.record({
      req, action: auditService.AUDIT.DATA_BACKUP, target: "toàn bộ dữ liệu",
      message: `Sao lưu ${result.collections} collection`,
      meta: { collections: result.collections, bytes: result.bytes, counts: result.counts },
    });
  } catch (e) {
    if (res.headersSent) { res.destroy(e); return; }
    next(e);
  }
});

router.post("/danger/delete", requireRoles("admin"), async (req, res, next) => {
  try {
    const { scope, confirm } = req.body || {};
    const result = await dataAdmin.deleteScope(scope, confirm, req.user);
    await auditService.record({
      req, action: auditService.AUDIT.DATA_DELETE, target: `scope:${result.scope}`,
      message: `Đã xoá ${result.total} bản ghi (${result.scope}), ${result.trashCount} bản ghi vào thùng rác`,
      meta: { scope: result.scope, deleted: result.deleted, total: result.total, trashBatchId: result.trashBatchId, trashCount: result.trashCount },
    });
    sendSuccess(res, result, `Đã xoá ${result.total} bản ghi`);
  } catch (e) {
    if (e.status) return sendError(res, e.message, e.status);
    next(e);
  }
});

// ── Mục 13: snapshot sao lưu + thùng rác (chỉ admin) ────────────────────
router.get("/backups", requireRoles("admin"), async (_req, res, next) => {
  try { sendSuccess(res, await dataAdmin.listSnapshots()); } catch (e) { next(e); }
});

router.post("/backups", requireRoles("admin"), async (req, res, next) => {
  try {
    const snapshot = await dataAdmin.createSnapshot({ actor: req.user, kind: "manual" });
    await auditService.record({
      req, action: auditService.AUDIT.DATA_BACKUP, target: `snapshot:${snapshot.id}`,
      message: `Tạo bản sao lưu (${snapshot.collections} collection, ${snapshot.totalDocs} bản ghi)`,
      meta: { snapshotId: snapshot.id, kind: snapshot.kind, bytes: snapshot.bytes, pruned: snapshot.pruned },
    });
    sendSuccess(res, snapshot, "Đã tạo bản sao lưu");
  } catch (e) { next(e); }
});

router.get("/backups/:id/download", requireRoles("admin"), async (req, res, next) => {
  try {
    const { meta, json } = await dataAdmin.getSnapshotJson(req.params.id);
    const stamp = new Date(meta.createdAt).toISOString().slice(0, 19).replace(/[:T]/g, "-");
    res.set({
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="eduplay-backup-${stamp}.json"`,
      "Cache-Control": "no-store",
    });
    res.send(json);
    await auditService.record({
      req, action: auditService.AUDIT.DATA_BACKUP, target: `snapshot:${meta.id}`,
      message: "Tải bản sao lưu đã lưu",
      meta: { snapshotId: meta.id, kind: meta.kind, bytes: meta.bytes },
    });
  } catch (e) {
    if (e.status) return sendError(res, e.message, e.status);
    next(e);
  }
});

router.post("/backups/:id/restore", requireRoles("admin"), async (req, res, next) => {
  try {
    const result = await dataAdmin.restoreSnapshot(req.params.id, req.body?.confirm, req.user);
    await auditService.record({
      req, action: auditService.AUDIT.DATA_RESTORE, target: `snapshot:${result.snapshotId}`,
      message: `Khôi phục sao lưu: thêm ${result.totalInserted}, cập nhật ${result.totalUpdated} bản ghi`,
      meta: { snapshotId: result.snapshotId, inserted: result.totalInserted, updated: result.totalUpdated, skippedCollections: result.skippedCollections },
    });
    sendSuccess(res, result, `Đã khôi phục: thêm ${result.totalInserted}, cập nhật ${result.totalUpdated} bản ghi`);
  } catch (e) {
    if (e.status) return sendError(res, e.message, e.status);
    next(e);
  }
});

router.get("/trash", requireRoles("admin"), async (_req, res, next) => {
  try { sendSuccess(res, await dataAdmin.listTrash()); } catch (e) { next(e); }
});

router.post("/trash/:batchId/restore", requireRoles("admin"), async (req, res, next) => {
  try {
    const result = await dataAdmin.restoreTrashBatch(req.params.batchId, req.user);
    await auditService.record({
      req, action: auditService.AUDIT.TRASH_RESTORE, target: `trash:${result.batchId}`,
      message: `Khôi phục ${result.restored} bản ghi từ thùng rác (${result.scope}), bỏ qua ${result.skipped} bản ghi đã tồn tại`,
      meta: { batchId: result.batchId, scope: result.scope, restored: result.restored, skipped: result.skipped },
    });
    sendSuccess(res, result, `Đã khôi phục ${result.restored} bản ghi`);
  } catch (e) {
    if (e.status) return sendError(res, e.message, e.status);
    next(e);
  }
});

router.post("/trash/:batchId/purge", requireRoles("admin"), async (req, res, next) => {
  try {
    const result = await dataAdmin.purgeTrashBatch(req.params.batchId, req.body?.confirm);
    await auditService.record({
      req, action: auditService.AUDIT.TRASH_PURGE, target: `trash:${result.batchId}`,
      message: `Xoá vĩnh viễn ${result.purged} bản ghi khỏi thùng rác (${result.scope})`,
      meta: { batchId: result.batchId, scope: result.scope, purged: result.purged },
    });
    sendSuccess(res, result, `Đã xoá vĩnh viễn ${result.purged} bản ghi`);
  } catch (e) {
    if (e.status) return sendError(res, e.message, e.status);
    next(e);
  }
});

// ── E. Nhật ký hoạt động ─────────────────────────────────────────────────
router.get("/logs", async (req, res, next) => {
  try {
    const q = req.query;
    const data = await auditService.list({
      page: q.page || q.current_page,
      perPage: q.perPage || q.per_page,
      keyword: q.keyword,
      action: q.action,
      actor: q.actor,
      result: q.result,
      from: q.from || q.from_date,
      to: q.to || q.to_date,
    });
    sendSuccess(res, data, "success", buildPagination({
      page: data.page, perPage: data.perPage, total: data.total,
      keyword: q.keyword || "", sortBy: "at", sortDir: "DESC",
      fromDate: q.from || "", toDate: q.to || "", dateCol: "at",
    }));
  } catch (e) { next(e); }
});

// ── Giám sát hệ thống: lịch sử mẫu + cảnh báo ngưỡng ─────────────────────
// Đọc (GET) cần settings.view theo rule chung /api/system/*; ghi ngưỡng và
// lấy mẫu ngay cần settings.edit (rule riêng trong middleware/permission.js).
router.get("/monitoring", async (req, res, next) => {
  try {
    sendSuccess(res, await monitoring.getMonitoring({ hours: req.query.hours }));
  } catch (e) { next(e); }
});

router.put("/monitoring/thresholds", async (req, res, next) => {
  try {
    const result = await monitoring.updateThresholds(req.body || {}, req.user);
    await auditService.record({
      req,
      action: auditService.AUDIT.CONFIG_UPDATE,
      target: "system_config:monitoring",
      result: "success",
      message: result.changed.length ? result.changed.join(", ") : "Không có thay đổi",
      meta: { changed: result.changed },
    });
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post("/monitoring/sample", async (_req, res, next) => {
  try {
    const sample = await monitoring.collectSample();
    if (!sample) return sendError(res, "Chưa lấy được mẫu (cơ sở dữ liệu chưa sẵn sàng)", 503);
    sendSuccess(res, await monitoring.getMonitoring({ hours: 24 }));
  } catch (e) { next(e); }
});

export default router;

/**
 * Cấu hình công khai — mount RIÊNG trong app.js ở /api/system/public-config và
 * /api/public-config trước lớp kiểm tra quyền, để app học sinh hiển thị được
 * banner bảo trì mà không cần đăng nhập.
 */
export const publicRouter = Router();
publicRouter.get("/", async (_req, res, next) => {
  try {
    // Admin đổi nền/banner xong home phải nhận ngay — cấm HTTP cache giữ bản cũ.
    res.set("Cache-Control", "no-store");
    sendSuccess(res, await systemConfig.getPublicConfig());
  } catch (e) { next(e); }
});

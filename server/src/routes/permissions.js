import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import {
  listRoles,
  getRole,
  createRole,
  updateRole,
  deleteRole,
  getUserCounts,
  listPermissionsPaged,
  seedAllAccessPermissions,
  createPermission,
  updatePermission,
} from "../services/permissionService.js";
import { sendSuccess, sendCreated, sendNoContent, sendError, buildPagination } from "../utils/response.js";
import { respondWithRange, respondWithPagedRange } from "../utils/rangeList.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";

const router = Router();

router.use(authenticate);

// GET /api/permissions — danh sách quyền hạn phẳng, phân trang kiểu HiWeb:
//   ?page=1&perPage=10&keyword=&sort_by=&sort_dir=&from_date=&to_date=&date_col=created_at
// Mỗi bản ghi: { id, slug, name_vi, name_en, module, created_at, updated_at }
// (route cũ /catalog vẫn giữ cho modal ma trận quyền.)
router.get("/", requireRoles("admin", "teacher"), async (req, res, next) => {
  try {
    const q = req.query || {};
    // ?from=&to= (phân đoạn bản ghi): hỗ trợ song song kiểu page/perPage cũ —
    // thu thập qua listPermissionsPaged rồi cắt theo hợp đồng rangeList.
    if (await respondWithPagedRange(req, res, async (p, pp) => {
      const r = await listPermissionsPaged({ ...q, page: p, perPage: pp });
      return { items: r.data, total: r.total };
    })) return;
    const { data, total, page, perPage } = await listPermissionsPaged(q);
    sendSuccess(res, data, "success", buildPagination({
      page,
      perPage,
      total,
      keyword: String(q.keyword || "").trim(),
      sortBy: String(q.sort_by || "").trim(),
      sortDir: String(q.sort_dir || "DESC"),
      fromDate: String(q.from_date || "").trim(),
      toDate: String(q.to_date || "").trim(),
      dateCol: String(q.date_col || "created_at"),
    }));
  } catch (e) {
    next(e);
  }
});

// POST /api/permissions — admin tạo quyền hạn mới.
router.post("/", requireRoles("admin"), async (req, res, next) => {
  try {
    const permission = await createPermission(req.body || {});
    audit({ req, action: AUDIT.PERMISSION_CREATE, target: permission.slug, message: `Tạo quyền "${permission.name_vi}" (${permission.slug})` }).catch(() => {});
    sendCreated(res, permission, "Đã tạo quyền hạn");
  } catch (e) {
    if (e.statusCode) return sendError(res, e.message, e.statusCode);
    next(e);
  }
});

// PUT/PATCH /api/permissions/:id — admin cập nhật tên/mô-đun (slug giữ nguyên).
async function handleUpdatePermission(req, res, next) {
  try {
    const permission = await updatePermission(req.params.id, req.body || {});
    audit({ req, action: AUDIT.PERMISSION_UPDATE, target: permission.slug, message: `Cập nhật quyền "${permission.name_vi}" (${permission.slug})` }).catch(() => {});
    sendSuccess(res, permission, "Đã cập nhật quyền hạn");
  } catch (e) {
    if (e.statusCode) return sendError(res, e.message, e.statusCode);
    next(e);
  }
}
router.put("/:id", requireRoles("admin"), handleUpdatePermission);
router.patch("/:id", requireRoles("admin"), handleUpdatePermission);

// POST /api/permissions/all — admin tạo/seed các quyền `<module>_all` (toàn
// quyền, chỉ admin tổng có) vào collection `permissions`. Chạy lại không sao cả
// (idempotent) — thiếu slug nào chèn slug đó.
router.post("/all", requireRoles("admin"), async (req, res, next) => {
  try {
    const data = await seedAllAccessPermissions();
    audit({ req, action: AUDIT.PERMISSION_ALL, target: "quyền _all", message: `Đồng bộ ${data.seeded}/${data.total} quyền toàn truy cập` }).catch(() => {});
    sendSuccess(res, data, `Đã có ${data.seeded}/${data.total} quyền toàn truy cập (_all)`);
  } catch (e) {
    next(e);
  }
});

// GET /api/permissions/catalog — Permission Catalog CHUẨN HOÁ: bản ghi
// PHẲNG từng quyền { id, slug, name_vi, name_en, module, created_at,
// updated_at } đọc từ collection `permissions`, có phân trang
// (?from=&to= hoặc ?page=&perPage=, tìm kiếm ?keyword=) — cùng handler
// với GET /api/permissions. (Endpoint /api/permissions/features cũ —
// cấu trúc object {view, edit, delete} — ĐÃ BỊ LOẠI BỎ ở đợt refactor
// Role & Permission; gọi vào sẽ 404.)
router.get("/catalog", requireRoles("admin", "teacher"), async (req, res, next) => {
  try {
    const q = req.query || {};
    if (await respondWithPagedRange(req, res, async (p, pp) => {
      const r = await listPermissionsPaged({ ...q, page: p, perPage: pp });
      return { items: r.data, total: r.total };
    })) return;
    const { data, total, page, perPage } = await listPermissionsPaged(q);
    sendSuccess(res, data, "success", buildPagination({
      page,
      perPage,
      total,
      keyword: String(q.keyword || "").trim(),
      sortBy: String(q.sort_by || "").trim(),
      sortDir: String(q.sort_dir || "DESC"),
      fromDate: String(q.from_date || "").trim(),
      toDate: String(q.to_date || "").trim(),
      dateCol: String(q.date_col || "created_at"),
    }));
  } catch (e) {
    next(e);
  }
});

// GET /api/permissions/roles — list roles + account counts + matrix
router.get("/roles", requireRoles("admin", "teacher"), async (req, res, next) => {
  try {
    const data = await listRoles();
    if (respondWithRange(req, res, data)) return;
    sendSuccess(res, data, "success", buildPagination({ total: data.length }));
  } catch (e) {
    next(e);
  }
});

// GET /api/permissions/roles/:key — one role
router.get("/roles/:key", requireRoles("admin", "teacher"), async (req, res, next) => {
  try {
    const role = await getRole(req.params.key);
    if (!role) return sendError(res, "Không tìm thấy vai trò", 404);
    sendSuccess(res, role);
  } catch (e) {
    next(e);
  }
});

// GET /api/permissions/counts — { admin: n, teacher: n, ... }
router.get("/counts", requireRoles("admin", "teacher"), async (_req, res, next) => {
  try {
    const data = await getUserCounts();
    sendSuccess(res, data);
  } catch (e) {
    next(e);
  }
});

// POST /api/permissions/roles — create custom role
router.post("/roles", requireRoles("admin"), async (req, res, next) => {
  try {
    const role = await createRole(req.body || {});
    audit({ req, action: AUDIT.ROLE_CREATE, target: role?.key || req.body?.key || "", message: `Tạo vai trò "${role?.label || req.body?.label || ""}"` }).catch(() => {});
    sendCreated(res, role, "Đã tạo vai trò");
  } catch (e) {
    audit({ req, action: AUDIT.ROLE_CREATE, target: req.body?.key || "", result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

// PUT /api/permissions/roles/:key — update label / matrix / dashboardAccess
router.put("/roles/:key", requireRoles("admin"), async (req, res, next) => {
  try {
    const role = await updateRole(req.params.key, req.body || {});
    audit({
      req, action: AUDIT.ROLE_UPDATE, target: req.params.key,
      message: "Cập nhật vai trò / ma trận quyền",
      meta: { fields: Object.keys(req.body || {}), soQuyen: Array.isArray(req.body?.permissions) ? req.body.permissions.length : undefined },
    }).catch(() => {});
    sendSuccess(res, role, "Đã cập nhật vai trò");
  } catch (e) {
    audit({ req, action: AUDIT.ROLE_UPDATE, target: req.params.key, result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

// PATCH alias (some clients use PATCH)
router.patch("/roles/:key", requireRoles("admin"), async (req, res, next) => {
  try {
    const role = await updateRole(req.params.key, req.body || {});
    audit({ req, action: AUDIT.ROLE_UPDATE, target: req.params.key, message: "Cập nhật vai trò (PATCH)" }).catch(() => {});
    sendSuccess(res, role, "Đã cập nhật vai trò");
  } catch (e) {
    sendError(res, e.message, 400);
  }
});

// DELETE /api/permissions/roles/:key — delete custom role only
router.delete("/roles/bulk", requireRoles("admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkDelete(parsed.ids, (key) => deleteRole(key));
    audit({ req, action: AUDIT.ROLE_DELETE, target: "roles/bulk", message: `Xóa hàng loạt vai trò: ${result.deleted.length} thành công, ${result.failed.length} thất bại` }).catch(() => {});
    sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

router.delete("/roles/:key", requireRoles("admin"), async (req, res, next) => {
  try {
    await deleteRole(req.params.key);
    audit({ req, action: AUDIT.ROLE_DELETE, target: req.params.key, message: "Xóa vai trò" }).catch(() => {});
    sendNoContent(res);
  } catch (e) {
    audit({ req, action: AUDIT.ROLE_DELETE, target: req.params.key, result: "fail", message: e.message }).catch(() => {});
    sendError(res, e.message, 400);
  }
});

export default router;

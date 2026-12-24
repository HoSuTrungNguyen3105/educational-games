import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError, buildPagination } from "../utils/response.js";
import { parseBulkIds, bulkResultPayload } from "../utils/bulkDelete.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import * as auditService from "../services/auditService.js";

const router = Router();

/**
 * GET /api/audit-logs — nhật ký thao tác quản trị (chỉ admin).
 * Cùng dữ liệu với GET /api/system/logs (collection admin_logs,
 * auditService.list) nhưng đường dẫn riêng cho trang Nhật ký thao tác,
 * không phụ thuộc quyền settings.view của nhóm /api/system/*.
 * Lọc: ?action=&actor=&keyword=&result=success|fail&from=&to=
 * Phân trang: ?page=&perPage= (hoặc current_page/per_page).
 */
router.get("/", authenticate, requireRoles("admin"), async (req, res, next) => {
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

/** DELETE /api/audit-logs/bulk — chọn nhiều xoá MỘT request { ids: [...] }, chỉ admin. */
router.delete("/bulk", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const deleted = await auditService.deleteByIds(parsed.ids);
    const deletedSet = new Set(deleted);
    const failed = parsed.ids.filter((id) => !deletedSet.has(id)).map((id) => ({ id, error: "Không tìm thấy bản ghi" }));
    await audit({ req, action: AUDIT.AUDIT_LOG_BULK_DELETE, target: "audit-logs/bulk",
      message: `Xoá hàng loạt nhật ký: ${deleted.length} thành công, ${failed.length} thất bại`,
      meta: { deletedCount: deleted.length, failedCount: failed.length } });
    sendSuccess(res, bulkResultPayload({ deleted, failed }), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

export default router;

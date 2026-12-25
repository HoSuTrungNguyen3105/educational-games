import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError, buildPagination } from "../utils/response.js";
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

/** Nhật ký thao tác không được xoá — giữ endpoint cũ để trả 403 rõ ràng. */
router.delete("/bulk", authenticate, requireRoles("admin"), async (_req, res) => {
  return sendError(res, "Nhật ký thao tác không được phép xoá", 403);
});

export default router;

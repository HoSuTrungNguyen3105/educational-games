import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { getRolePermissionsCached } from "../services/permissionService.js";
import { sendSuccess, sendError } from "../utils/response.js";

const router = Router();

/**
 * GET /api/anime-theme/access — chốt quyền trang Anime Theme Studio
 * (#/dashboard/anime-theme) ở SERVER: chỉ vai trò admin VÀ có quyền
 * anime_theme.view mới vào được. Frontend ẩn mục menu theo quyền nhưng
 * không tin client — trang gọi endpoint này trước khi render studio,
 * thiếu quyền trả 403. Middleware permission.js cũng có rule riêng cho
 * /anime-theme (anime_theme.view) chạy trước router này.
 */
router.get("/access", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const permissions = await getRolePermissionsCached(req.user.role).catch(() => []);
    if (!permissions.includes("anime_theme.view") && !permissions.includes("*")) {
      return sendError(res, "Bạn chưa có quyền anime_theme.view để mở trang Anime Theme", 403);
    }
    return sendSuccess(res, { permission: "anime_theme.view" });
  } catch (e) { return next(e); }
});

export default router;

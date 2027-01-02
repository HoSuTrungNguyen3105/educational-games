import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess } from "../utils/response.js";
import { buildApiCatalog } from "../services/apiCatalogService.js";

const router = Router();

/**
 * GET /api/dev/routes — catalog API cho trang Dev (chỉ admin).
 * Quét mã nguồn route của chính bản đang chạy; không trả secret/env.
 * Việc gửi request thử do frontend gọi thẳng endpoint đích bằng phiên
 * đăng nhập hiện tại (BFF cookie), server không proxy hộ.
 */
router.get("/routes", authenticate, requireRoles("admin"), (_req, res) => {
  sendSuccess(res, buildApiCatalog());
});

export default router;

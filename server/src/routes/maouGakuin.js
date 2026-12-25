import { Router } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { authenticate } from "../middleware/auth.js";
import { getRolePermissionsCached } from "../services/permissionService.js";
import { sendError } from "../utils/response.js";

const router = Router();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Trang giới thiệu Maou Gakuin nằm ở visualizations/maougakuin (gốc repo),
// không nằm trong public/ nên production không phục vụ tĩnh công khai được.
// Route này là lối vào duy nhất: frontend mở qua BFF proxy
// (<base>/api/maou-gakuin/home_mgk.html, cookie phiên → Bearer) và server
// chốt quyền maou_gakuin_home.view trước khi trả file — ẩn mục menu ở
// client không phải là chốt chặn.
const PAGE_DIR = path.join(__dirname, "../../../visualizations/maougakuin");

// Chỉ phục vụ đúng các file của trang (allowlist, không duyệt thư mục,
// không nhận đường dẫn tuỳ ý từ client). anos-ranking.html là link sẵn có
// trong home gốc trỏ tới file thật anos_ranking.html.
const FILES = {
  "home_mgk.html": "home_mgk.html",
  "light-novel.html": "light-novel.html",
  "magic.html": "magic.html",
  "items.html": "items.html",
  "anos_ranking.html": "anos_ranking.html",
  "anos-ranking.html": "anos_ranking.html",
  "diagram.html": "diagram.html",
  "info.css": "info.css",
  "info.js": "info.js",
};

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

async function requireMaouGakuinPermission(req, res, next) {
  try {
    const permissions = await getRolePermissionsCached(req.user.role).catch(() => []);
    if (!permissions.includes("maou_gakuin_home.view") && !permissions.includes("*")) {
      return sendError(res, "Bạn chưa có quyền maou_gakuin_home.view để mở trang Maou Gakuin", 403);
    }
    return next();
  } catch (e) {
    return next(e);
  }
}

function servePage(fileName) {
  return (req, res, next) => {
    const filePath = path.join(PAGE_DIR, fileName);
    fs.readFile(filePath, (err, data) => {
      if (err) return next(err);
      res.setHeader("Content-Type", CONTENT_TYPES[path.extname(fileName)] || "application/octet-stream");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.send(data);
    });
  };
}

router.get(["/", "/home_mgk.html"], authenticate, requireMaouGakuinPermission, servePage("home_mgk.html"));
router.get("/:file", authenticate, requireMaouGakuinPermission, (req, res, next) => {
  const fileName = FILES[req.params.file];
  if (!fileName) return sendError(res, "Không tìm thấy trang Maou Gakuin", 404);
  return servePage(fileName)(req, res, next);
});

export default router;

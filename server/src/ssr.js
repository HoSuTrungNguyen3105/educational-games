import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { createRequestHandler } from "react-router";

// ── SSR React Router cùng tiến trình API/BFF/socket (đợt 4 migration) ────
// Frontend build bằng `react-router build` ở gốc repo (build/client +
// build/server). Handler này gắn vào Express SAU route /api và BFF
// (auth/proxy) nên một origin phục vụ tất cả: trang SSR, asset tĩnh,
// /educational-games/bff/*, /api/*, Socket.IO — cookie first-party,
// hết lỗi CORS chéo origin kiểu GitHub Pages ↔ Render.
//
// An toàn/rollback:
//   - Chưa có build/ (local chưa build, hoặc buildCommand cũ vite dist)
//     → trả false, BFF phục vụ dist SPA như trước, không sập server.
//   - SSR_ENABLED=0 → tắt SSR ngay bằng env trên Render, quay về dist
//     (nếu còn) mà không cần deploy lại code.
//   - Lỗi import/render → log rõ + 500 cho riêng request trang, API và
//     socket không bị ảnh hưởng.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const clientDir = path.join(repoRoot, "build/client");
const serverBuild = path.join(repoRoot, "build/server/index.js");

export function ssrAvailable() {
  return process.env.SSR_ENABLED !== "0" && fs.existsSync(serverBuild);
}

/** Chuyển request Express → Fetch Request cho React Router. */
function toFetchRequest(req) {
  const origin = `${req.protocol}://${req.get("host")}`;
  const url = new URL(req.originalUrl, origin);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  const init = { method: req.method, headers };
  if (req.method !== "GET" && req.method !== "HEAD") {
    // Trang SSR chỉ nhận GET; body (nếu có) đã được express.json parse ở
    // app.js — gửi lại dạng JSON cho action tương lai.
    if (req.body && Object.keys(req.body).length) {
      init.body = JSON.stringify(req.body);
      headers.set("content-type", "application/json");
    }
  }
  return new Request(url, init);
}

/**
 * Gắn SSR vào app Express dưới basePath (vd "/educational-games").
 * Trả true nếu đã gắn; false nếu không có build SSR (caller giữ fallback
 * dist SPA của BFF).
 */
export async function mountSsr(app, basePath) {
  if (!ssrAvailable()) {
    console.log("[SSR] Không có build/server (hoặc SSR_ENABLED=0) — giữ frontend dist SPA như cũ.");
    return false;
  }

  let handler;
  try {
    const build = await import(pathToFileURL(serverBuild).href);
    handler = createRequestHandler(build, process.env.NODE_ENV || "production");
  } catch (e) {
    console.error("[SSR] Không nạp được build/server, giữ fallback dist:", e);
    return false;
  }

  // Asset tĩnh của bản build client (JS/CSS/ảnh public/sw.js/manifest).
  // index:false — trang HTML luôn qua SSR, không phục vụ file tĩnh.
  app.use(
    basePath,
    express.static(clientDir, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          // Asset có hash trong tên → cache dài, immutable.
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (/\.(html|json|webmanifest)$/i.test(filePath) || filePath.endsWith("sw.js")) {
          res.setHeader("Cache-Control", "no-cache");
        } else if (/\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|mp3|wav|ogg|mp4|webm|glb)$/i.test(filePath)) {
          // Ảnh/font/media trong public/ không có hash trong tên nhưng ít
          // khi đổi nội dung tại chỗ: cache 30 ngày + stale-while-revalidate
          // thay cho mặc định express max-age=0 (trước đây logo/nền ~1,3–1,6MB
          // tải lại mỗi lần mở trang). Đổi ảnh cùng tên thì tối đa 30 ngày
          // mới thấy bản mới ở máy đã cache — đổi tên file khi thay ảnh lớn.
          res.setHeader("Cache-Control", "public, max-age=2592000, stale-while-revalidate=604800");
        }
      },
    }),
  );

  app.get("/", (_req, res) => res.redirect(`${basePath}/`));

  app.all(`${basePath}/*`, async (req, res, next) => {
    // BFF auth/proxy đã đăng ký trước handler này; path lạ dưới /bff|/api
    // nhường 404 handler JSON của app chủ, không trả HTML SSR.
    if (
      req.path.startsWith(`${basePath}/bff`) ||
      req.path.startsWith(`${basePath}/api`)
    ) {
      return next();
    }
    try {
      const response = await handler(toFetchRequest(req));
      res.status(response.status);
      // HTML SSR chứa hash bundle của bản build hiện tại: tuyệt đối không
      // để trình duyệt/proxy giữ HTML cũ sau deploy (kẹt bundle cũ dù
      // server đã lên bản mới — sự cố kiểm chứng #312 ngày 15/12).
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.setHeader("Cache-Control", "no-cache");
      if (!response.body) return res.end();
      // Stream HTML về client theo từng chunk (renderToReadableStream).
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
    } catch (e) {
      console.error("[SSR] Lỗi xử lý request trang:", e);
      if (!res.headersSent) res.status(500).send("Lỗi máy chủ khi dựng trang. Vui lòng tải lại.");
      else res.end();
    }
  });

  console.log(`[SSR] React Router SSR phục vụ tại ${basePath}/ (build/client + build/server)`);
  return true;
}


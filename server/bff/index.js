import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "./config.js";
import { connectSessionStore, closeSessionStore, cleanupExpiredSessions } from "./sessionStore.js";
import authRoutes from "./routes/auth.js";
import proxyRoutes from "./routes/proxy.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ── BFF (Backend for Frontend) ────────────────────────────────────────────
// File này có HAI chế độ chạy:
//   1. Standalone (cũ): `node bff/index.js` — tự listen ở config.port, tự
//      kết nối session store. Đăng ký routes CẢ theo basePath LẪN ở root
//      (cho reverse proxy lẫn truy cập trực tiếp/dev).
//   2. Embedded (mới, từ 2026-11-29): service API import `createBffApp`
//      rồi `app.use(...)` vào CÙNG tiến trình — frontend + BFF + API chung
//      một URL duy nhất trên service `educational-games` (Nguyên chốt bỏ
//      service BFF riêng để cookie thành first-party, iPhone/Safari không
//      chặn cookie bên thứ ba). Chế độ này CHỈ đăng ký routes theo
//      basePrefix: TUYỆT ĐỐI không gắn proxy `/api` ở root, vì như vậy sẽ
//      nuốt mất API thật của service chủ.
//
// `config` được re-export để bên gắn (server/src/app.js) ghi đè runtime
// (backendUrl trỏ loopback, basePath mặc định) TRƯỚC khi tạo app.

export { config };
export { connectSessionStore as connectBffSessions };

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * CORS cho chế độ embedded: chỉ cho phép origin CÙNG host với request
 * (same-origin — frontend do chính service này phục vụ) hoặc origin nằm
 * trong config.frontendOrigins. cors() của package không nhìn thấy host
 * của request nên phải tự viết middleware này.
 */
function embeddedCors(req, res, next) {
  const origin = req.headers.origin;
  if (!origin) return next();

  let allowed = false;
  try {
    const o = new URL(origin);
    allowed =
      o.host === req.headers.host ||
      config.frontendOrigins.includes(o.origin);
  } catch {
    allowed = false;
  }
  if (!allowed) return next();

  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      req.headers["access-control-request-headers"] ||
        `Content-Type, Authorization, ${config.csrfHeaderName}`
    );
    return res.sendStatus(204);
  }
  next();
}

/** Đăng ký health + auth + proxy dưới MỘT prefix ("" = root). */
function registerRoutes(app, prefix) {
  const p = prefix || "";

  // Health check
  app.get(`${p}/health`, (req, res) => {
    res.json({ status: "ok", service: "bff", timestamp: new Date().toISOString() });
  });

  // Health check under bff prefix (for Vite proxy)
  app.get(`${p}/bff/health`, (req, res) => {
    res.json({ status: "ok", service: "bff", timestamp: new Date().toISOString() });
  });

  // Auth routes (no proxy, handled by BFF)
  app.use(`${p}/bff/auth`, authRoutes);

  // Proxy all other /api/* requests to backend (under /bff for backward compat)
  app.use(`${p}/bff`, proxyRoutes);

  // Also proxy /api/* directly (without bff in URL)
  app.use(`${p}/api`, proxyRoutes);
}

/**
 * Phục vụ bản build frontend (dist ở gốc repo) dưới basePrefix + redirect
 * `/` → basePrefix + SPA fallback. Trả true nếu có dist để phục vụ.
 * Máy local chưa build thì không có dist → bỏ qua, dev vẫn chạy qua Vite.
 */
function serveFrontend(app, basePrefix) {
  // Có build SSR React Router thì SSR (server/src/ssr.js) sở hữu frontend;
  // dist SPA chỉ còn là fallback rollback khi chưa build SSR/SSR tắt.
  const ssrBuild = path.resolve(__dirname, "../../build/server/index.js");
  if (process.env.SSR_ENABLED !== "0" && fs.existsSync(ssrBuild)) return false;
  const distDir = path.resolve(__dirname, "../../dist");
  if (!fs.existsSync(path.join(distDir, "index.html"))) return false;

  app.use(basePrefix || "/", express.static(distDir));
  if (basePrefix) {
    app.get("/", (req, res) => res.redirect(`${basePrefix}/`));
    // SPA fallback: path không thuộc BFF/API thì trả index.html
    app.get(`${basePrefix}/*`, (req, res, next) => {
      if (req.path.startsWith(`${basePrefix}/bff`) || req.path.startsWith(`${basePrefix}/api`)) return next();
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  console.log(`[BFF] Serving frontend from ${distDir} at ${basePrefix || "/"}`);
  return true;
}

/**
 * Tạo express app BFF. KHÔNG listen, KHÔNG tự kết nối session store —
 * bên gọi tự quyết (standalone thì start() lo; embedded thì app.js gọi
 * connectBffSessions()).
 */
export function createBffApp({ embedded = false } = {}) {
  const app = express();

  // Trust proxy for correct IP behind reverse proxy
  app.set("trust proxy", 1);

  if (embedded) {
    // Cùng origin là chính; vẫn giữ credentials cho các origin quen thuộc.
    app.use(embeddedCors);
  } else {
    // CORS - allow frontend origin with credentials
    app.use(cors({
      origin: config.frontendOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", config.csrfHeaderName, "x-bff-session"],
    }));
  }

  // Parse JSON and cookies
  app.use(express.json({ limit: "10mb" }));
  app.use(cookieParser());

  // Request logging
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      if (duration > 1000 || res.statusCode >= 400) {
        console.log(`[BFF] ${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
      }
    });
    next();
  });

  // Build route prefix with base path
  const basePrefix = config.basePath || "";

  if (embedded) {
    // CHỈ theo basePrefix — không đăng ký bản root (tránh nuốt /api thật).
    registerRoutes(app, basePrefix);
  } else {
    // Register with base path (for reverse proxy)
    if (basePrefix) {
      registerRoutes(app, basePrefix);
    }
    // Also register at root (for direct access / dev)
    registerRoutes(app, "");
  }

  // ── Serve frontend build (dist ở gốc repo) ────────────────────────────
  // Mục đích của BFF là MỘT domain duy nhất cho cả frontend + API: cookie
  // session thành first-party nên điện thoại/Safari không chặn như cookie
  // bên thứ ba. Muốn vậy BFF phải tự phục vụ luôn bản build frontend.
  // Render build cả frontend cho service này (xem buildCommand trong
  // render.yaml) nên dist nằm ở ../../dist so với file này.
  serveFrontend(app, basePrefix);

  if (!embedded) {
    // 404 handler (embedded thì nhường cho 404 handler của app chủ —
    // app BFF khi gắn bằng app.use() sẽ tự fallthrough nếu không handler
    // nào ở đây kết thúc response)
    app.use((req, res) => {
      res.status(404).json({ status: false, code: 404, msg: "Not found" });
    });
  }

  // Error handler
  app.use((err, req, res, next) => {
    console.error("[BFF] Error:", err);
    res.status(500).json({ status: false, code: 500, msg: "Internal server error" });
  });

  return app;
}

// ── Chế độ standalone: `node bff/index.js` ────────────────────────────────
// Chỉ tự chạy khi file được thực thi trực tiếp; khi app.js của API import
// (chế độ embedded) thì KHÔNG listen cổng riêng, KHÔNG tự kết nối store.
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const app = createBffApp();

  async function start() {
    try {
      await connectSessionStore();

      // Periodic cleanup of expired sessions
      setInterval(cleanupExpiredSessions, 60 * 60 * 1000); // Every hour

      const server = app.listen(config.port, () => {
        console.log(`[BFF] Server running on port ${config.port}`);
        console.log(`[BFF] Base path: ${config.basePath || "(root)"}`);
        console.log(`[BFF] Frontend origins: ${config.frontendOrigins.join(", ")}`);
        console.log(`[BFF] Backend URL: ${config.backendUrl}`);
      });

      // Graceful shutdown
      const shutdown = async (signal) => {
        console.log(`[BFF] ${signal} received, shutting down...`);
        server.close(async () => {
          await closeSessionStore();
          process.exit(0);
        });

        // Force close after 10s
        setTimeout(() => {
          console.error("[BFF] Force shutdown");
          process.exit(1);
        }, 10000);
      };

      process.on("SIGTERM", () => shutdown("SIGTERM"));
      process.on("SIGINT", () => shutdown("SIGINT"));
    } catch (e) {
      console.error("[BFF] Failed to start:", e);
      process.exit(1);
    }
  }

  start();
}

export default createBffApp;

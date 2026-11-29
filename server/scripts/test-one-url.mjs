// Test TĨNH cho đợt "một URL duy nhất" (2026-11-29): BFF chạy embedded
// trong service API thay vì service Render riêng.
//   node server/scripts/test-one-url.mjs
//
// Chỉ đọc file dạng text rồi assert cấu trúc — KHÔNG cần Mongo, KHÔNG
// khởi động server. Phần chạy thật (health/static/login/proxy) được
// kiểm chứng riêng bằng curl khi có Mongo local.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}`); }
}

const bff = read("server/bff/index.js");
const appJs = read("server/src/app.js");
const renderYaml = read("render.yaml");
const envProd = read(".env.production");

// ── server/bff/index.js: tách app khỏi tiến trình ─────────────────────
ok(/export function createBffApp/.test(bff), "bff/index.js export createBffApp");
ok(/connectSessionStore as connectBffSessions/.test(bff), "bff/index.js export connectBffSessions");
ok(/export \{ config \}/.test(bff), "bff/index.js re-export config cho bên gắn ghi đè runtime");
ok(/embedded/.test(bff) && /createBffApp\(\{ embedded = false \}/.test(bff), "createBffApp nhận cờ embedded, mặc định false (standalone)");
ok(/isDirectRun/.test(bff), "standalone chỉ tự start khi chạy trực tiếp (node bff/index.js)");

// Embedded: chỉ đăng ký theo basePrefix — đoạn rẽ nhánh embedded không
// được gọi registerRoutes(app, "") (bản root sẽ nuốt /api thật).
const routesSection = bff.slice(bff.indexOf("const basePrefix"), bff.indexOf("serveFrontend(app, basePrefix);"));
const embeddedBranch = routesSection.slice(0, routesSection.indexOf("} else {"));
ok(embeddedBranch.includes("registerRoutes(app, basePrefix)"), "nhánh embedded đăng ký routes theo basePrefix");
ok(!embeddedBranch.includes('registerRoutes(app, "")'), "nhánh embedded KHÔNG đăng ký routes ở root");
ok(!/app\.use\(`\$\{p\}\/api`/.test(embeddedBranch), "nhánh embedded không tự gắn proxy /api ở root");

// CORS embedded: same-origin theo host của request + frontendOrigins.
ok(/function embeddedCors/.test(bff), "có embeddedCors riêng cho chế độ embedded");
ok(/o\.host === req\.headers\.host/.test(bff), "embeddedCors cho phép origin cùng host với request");
ok(/config\.frontendOrigins\.includes\(o\.origin\)/.test(bff), "embeddedCors vẫn chấp nhận origin trong frontendOrigins");
ok(/Access-Control-Allow-Credentials", "true"/.test(bff), "embeddedCors bật credentials");

// Standalone giữ nguyên: đăng ký cả root, listen trong start().
ok(/registerRoutes\(app, ""\)/.test(bff), "standalone vẫn đăng ký routes ở root như cũ");
ok(/app\.listen\(config\.port/.test(bff), "standalone vẫn listen config.port trong start()");

// ── server/src/app.js: gắn BFF embedded ───────────────────────────────
ok(/from "\.\.\/bff\/index\.js"/.test(appJs), "app.js import từ ../bff/index.js");
ok(/createBffApp\(\{ embedded: true \}\)/.test(appJs), "app.js gắn createBffApp({ embedded: true })");
ok(/connectBffSessions\(\)\.catch/.test(appJs), "app.js gọi connectBffSessions() fire-and-forget có .catch log");
ok(/127\.0\.0\.1:\$\{config\.port\}\/api/.test(appJs), "app.js đặt backendUrl loopback về chính cổng API khi chưa có env BACKEND_URL");
ok(/bffConfig\.basePath = "\/educational-games"/.test(appJs), "app.js đặt basePath mặc định /educational-games khi chưa có env BFF_BASE_PATH");
ok(/bffConfig\.sessionCookiePath = "\/educational-games"/.test(appJs), "app.js đồng bộ sessionCookiePath với basePath mặc định");

// Thứ tự gắn: mount BFF phải đứng TRƯỚC 404 handler của API, nếu không
// /educational-games/* bị 404 handler nuốt trước khi tới BFF.
const mountIdx = appJs.indexOf("createBffApp({ embedded: true })");
const notFoundIdx = appJs.indexOf("Không tìm thấy endpoint");
ok(mountIdx > -1 && notFoundIdx > -1 && mountIdx < notFoundIdx, "mount BFF nằm trước 404 handler của API");
// Và SAU các route /api chính (auth + users).
ok(mountIdx > appJs.indexOf('app.use("/api/auth"'), "mount BFF nằm sau route /api/auth");
ok(mountIdx > appJs.indexOf('app.use("/api/users"'), "mount BFF nằm sau route /api/users");

// ── render.yaml: một service duy nhất gánh cả ba ──────────────────────
ok(/name: edu-games-api/.test(renderYaml), "render.yaml còn service edu-games-api");
ok(!/name: edu-games-bff/.test(renderYaml), "render.yaml KHÔNG còn service edu-games-bff riêng");
const apiBlock = renderYaml.slice(0, renderYaml.indexOf("# ── BFF"));
ok(/buildCommand: npm install && cd \.\. && npm install && npm run build/.test(apiBlock), "edu-games-api buildCommand build cả frontend (npm run build)");
ok(/BFF_BASE_PATH\s*\n\s*value: \/educational-games/.test(apiBlock), "edu-games-api có env BFF_BASE_PATH=/educational-games");
ok(/BFF_COOKIE_SAMESITE\s*\n\s*value: lax/.test(apiBlock), "edu-games-api có env BFF_COOKIE_SAMESITE=lax (cùng origin)");

// ── .env.production: chế độ một-URL không cần VITE_BFF_BASE ───────────
ok(!/^VITE_BFF_BASE=/m.test(envProd), ".env.production KHÔNG chứa VITE_BFF_BASE (frontend dùng cùng origin)");

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);

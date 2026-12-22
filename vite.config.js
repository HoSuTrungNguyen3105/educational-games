import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { reactRouter } from '@react-router/dev/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Một vite.config.js phục vụ HAI đường build:
//   - `vite build` (GitHub Pages / dist SPA — đường rollback, giữ nguyên)
//   - `react-router build` (Render SSR, đợt 2–4 migration): CLI React
//     Router tự nạp config này và đòi plugin reactRouter() trong plugins.
// Nhận diện theo argv của tiến trình CLI thay vì biến môi trường để
// Windows (dev:rr) và Render (build:rr) chạy giống nhau, không cần
// cross-env. Khi build RR thì KHÔNG gắn @vitejs/plugin-react riêng —
// reactRouter() đã tự lo React (gắn cả hai gây cảnh báo/trùng transform).
const IS_REACT_ROUTER = process.argv.some((a) => /react-router/.test(a))
import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'

// Build id duy nhất cho mỗi lần build — nhúng vào bundle qua define
// __BUILD_ID__ và ghi ra dist/version.json (plugin 'build-version-file'
// bên dưới) để client tự phát hiện bản mới sau mỗi lần deploy
// (cơ chế trong src/lib/appUpdate.js). Ưu tiên biến môi trường BUILD_ID
// nếu nơi deploy có truyền; mặc định là timestamp + git sha ngắn (lấy
// được thì lấy, không được thì chỉ timestamp). Không cần bước thủ công
// nào thêm khi deploy: cứ `npm run build` như cũ là có dấu phiên bản.
function resolveBuildId() {
  if (process.env.BUILD_ID) return process.env.BUILD_ID
  const ts = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)
  try {
    const sha = execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
    return sha ? `${ts}-${sha}` : ts
  } catch {
    return ts
  }
}
// Đích proxy khi dev: BFF nay ĐÃ NHÚNG trong chính API server
// (server/src/app.js mount BFF ở /educational-games/bff) nên proxy phải
// trỏ về cổng của API server — cùng quy tắc lấy cổng với scripts/dev.mjs:
// PORT trong server/.env → env PORT → 5000. Trước đây proxy trỏ cứng về
// localhost:3001 (cổng BFF độc lập ngày xưa, nay không còn tiến trình nào
// nghe ở đó nữa) nên mọi request qua proxy đều 502 Bad Gateway.
function resolveDevApiTarget() {
  let port = process.env.PORT || '5000'
  try {
    const envText = fs.readFileSync(path.join(process.cwd(), 'server', '.env'), 'utf8')
    const m = envText.match(/^\s*PORT\s*=\s*(\d+)\s*$/m)
    if (m) port = m[1]
  } catch {
    // Chưa có server/.env — dùng mặc định ở trên.
  }
  return `http://localhost:${port}`
}
const DEV_API_TARGET = resolveDevApiTarget()

const BUILD_ID = resolveBuildId()

// https://vite.dev/config/
export default defineConfig({
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  server: {
    port: 5173,
proxy: {
      // Proxy BFF requests to the API server (BFF is embedded in it)
      '/educational-games/bff': {
        target: DEV_API_TARGET,
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
      },
      // Proxy API requests to the API server's embedded BFF
      '/educational-games/api': {
        target: DEV_API_TARGET,
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
      },
    },
  },
  plugins: [
    ...(IS_REACT_ROUTER ? [reactRouter()] : [react()]),
    {
      name: 'build-version-file',
      generateBundle() {
        // Dấu phiên bản cho cơ chế tự cập nhật phía client. version.json
        // cố ý KHÔNG khớp globPatterns precache của Workbox bên dưới
        // (chỉ gồm js/css/html) và không có rule runtimeCaching nào
        // khớp nó, nên service worker không bao giờ cache file này —
        // client fetch là ra bản mới nhất trên server.
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify(
            { buildId: BUILD_ID, builtAt: new Date().toISOString() },
            null,
            2,
          ),
        })
      },
    },
    {
      name: 'cleanup-dist',
      closeBundle() {
        const folders = ['dist/farmgame', 'dist/games', 'dist/src/games'];
        folders.forEach(f => {
          const p = path.resolve(import.meta.dirname, f);
          if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
        });

        // import.meta.glob('public/*') bản sao ảnh vào dist/assets kèm hash,
        // trong khi src/lib/gameThumbnail.js luôn trỏ về bản gốc ở gốc dist
        // (public/). Xóa bản sao để không tải trùng ~2MB ảnh.
        const assets = path.resolve(import.meta.dirname, 'dist/assets');
        if (fs.existsSync(assets)) {
          const publicNames = new Set(
            fs.readdirSync(path.resolve(import.meta.dirname, 'public')).filter(f => /\.(png|webp|jpe?g|svg)$/i.test(f))
          );
          for (const f of fs.readdirSync(assets)) {
            const match = f.match(/^(.+)-[A-Za-z0-9_-]{8}\.(png|webp|jpe?g|svg)$/i);
            if (match && publicNames.has(`${match[1]}.${match[2]}`)) fs.rmSync(path.join(assets, f));
          }
        }
      }
    },
    VitePWA({
      // Build RR xuất client vào build/client (không phải dist) — không
      // khai outDir thì SW sinh vào dist/ rỗng, precache 0 file và
      // /educational-games/sw.js 404 trên Render.
      outDir: IS_REACT_ROUTER ? 'build/client' : 'dist',
      registerType: 'autoUpdate',
      // Đăng ký SW thủ công trong src/main.jsx để kiểm soát chặt chẽ.
      // Mặc định 'auto' tự chèn thêm 1 script vào index.html -> đăng ký 2 lần.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons.svg', 'eduplay-icon.svg', 'eduplay-icon-192x192.png', 'eduplay-icon-512x512.svg', 'eduplay-logo.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Educational Games - Trò chơi giáo dục',
        short_name: 'EduGames',
        description: 'Nền tảng trò chơi giáo dục tương tác cho học sinh - Học mà chơi, chơi mà giỏi!',
        theme_color: '#6C3BF5',
        background_color: '#FBF7EE',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
        orientation: 'any',
        scope: '/educational-games/',
        start_url: '/educational-games/',
        id: '/educational-games/',
        lang: 'vi',
        dir: 'ltr',
        categories: ['education', 'games', 'entertainment'],
        launch_handler: { client_mode: 'navigate-existing' },
        handle_links: 'preferred',
        edge_side_panel: { preferred_width: 400 },
        icons: [
          {
            src: 'eduplay-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'eduplay-icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'eduplay-icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'eduplay-icon-512x512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: 'eduplay-icon-512x512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
        screenshots: [
          {
            src: 'banner.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Trang chủ EduPlay - Trò chơi giáo dục',
          },
        ],
        shortcuts: [
          {
            name: 'Chơi game',
            short_name: 'Chơi',
            description: 'Khám phá trò chơi giáo dục',
            url: '/educational-games/#/games',
            icons: [{ src: 'eduplay-icon-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Lớp học',
            short_name: 'Lớp',
            description: 'Xem lớp học của tôi',
            url: '/educational-games/#/profile',
            icons: [{ src: 'eduplay-icon-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
        file_handlers: [],
        share_target: {
          action: '/educational-games/',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
      },
      workbox: {
        // Dọn cache Workbox cũ không còn dùng sau mỗi lần deploy (mục 4).
        // Không có dòng này thì cache tích tụ theo từng phiên bản.
        cleanupOutdatedCaches: true,
        // SW mới phải chiếm quyền (clientsClaim) các tab đang mở, nếu không
        // tab cũ vẫn chạy SW cũ tới lần F12/đóng tab kế tiếp -> user thấy
        // bản cũ dù deploy đã lên (đúng triệu chứng mục 14 mô tả).
        clientsClaim: true,
        // Kích hoạt SW mới ngay khi cài xong, không chờ mọi tab đóng.
        // (registerType 'autoUpdate' của vite-plugin-pwa vốn đã ngầm bật
        // cờ này; khai báo tường minh để cấu hình tự nói rõ ý định.)
        skipWaiting: true,
        importScripts: ['firebase-messaging-sw.js'],
        globPatterns: ['**/*.{js,css,html}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globIgnores: [
          '**/games/**',
          '**/game/**',
          '**/*.mp3',
          '**/*.wav',
          '**/*.ogg',
          '**/*.mp4',
          '**/*.aac',
          '**/*.m4a',
          '**/*.md',
        ],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/cdn\.tailwindcss\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tailwindcss-cache',
              expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // ── HTML GAME / TEMPLATE ĐỘNG (mục 6, 9, 10, 18) ─────────────
            // Admin sửa HTML trên Storage/API là người dùng phải nhận bản mới
            // NGAY, không cần build lại frontend. Vì vậy tuyệt đối KHÔNG dùng
            // CacheFirst cho nhóm này — chỉ dùng cache khi mất mạng.
            //
            // Khớp được mọi nguồn HTML động của hệ thống:
            //   · Firebase : https://firebasestorage.googleapis.com/.../x.html?alt=media
            //   · R2 / CDN  : https://pub-xxx.r2.dev/templates/x.html
            //   · API       : https://api.hiweb.vn/templates/x.html
            //   · Cùng origin: /educational-games/index.html
            //
            // Phải khai trước rule /\/api\/.* bên dưới vì Workbox dừng ở
            // rule khớp đầu tiên.
            urlPattern: /\.html?(\?.*)?$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'game-html-cache',
              cacheableResponse: { statuses: [0, 200] },
              // Online: luôn chờ mạng tối đa 5s để lấy HTML mới nhất.
              // Quá 5s (mạng chậm/yếu) thì dùng bản cache để game vẫn mở được.
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 60 * 60 * 24 * 7,
                purgeOnQuotaError: true,
              },
            },
          },
          {
            // Ảnh tĩnh (thumbnail game, nền home, logo/mascot): CacheFirst
            // 30 ngày — trước đây SW không cache ảnh nên mỗi lần mở lại
            // tải qua mạng dù HTTP cache đã có. Không gồm sprite sheet
            // .svg (đổi frame cùng tên) và HTML game ở rule trên.
            urlPattern: /\.(?:png|webp|jpe?g)(?:\?.*)?$|\/(?:home-bg\/[^/]+|eduplay-logo|hero-mascot)\.svg(?:\?.*)?$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-images-cache',
              expiration: { maxEntries: 160, maxAgeSeconds: 60 * 60 * 24 * 30, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // ── HỒ SƠ/PHIÊN THEO TÀI KHOẢN — KHÔNG CACHE ─────────────────
            // Lỗi thật 2026-12-09: rule /api/* bên dưới dùng NetworkFirst
            // với networkTimeoutSeconds 5s. Backend Render free thức dậy
            // mất 18–25s nên request /api/auth/me lần đầu sau khi đổi tài
            // khoản quá 5s → service worker trả bản cache của NGƯỜI TRƯỚC
            // (URL giống nhau cho mọi tài khoản) → hồ sơ hiện avatar/pet
            // của người khác. /api/auth/* và /api/users/* không bao giờ
            // được qua cache; khai trước rule /api/* vì Workbox dừng ở
            // rule khớp đầu tiên.
            urlPattern: /\/api\/(auth|users)\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              // Danh sách game / cấu hình đổi thường xuyên — cache ngắn lại
              // để trang chủ và trang cấu hình không bị kẹt dữ liệu cũ.
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 10 },
              cacheableResponse: { statuses: [0, 200] },
              // 5s quá ngắn: backend Render free thức dậy mất 18–25s,
              // quá ngưỡng là fallback cache cũ. 30s đủ để đọc trong lúc
              // backend lạnh, vẫn fallback cache khi mất mạng hẳn.
              networkTimeoutSeconds: 30,
            },
          },
        ],
      },
    }),
  ],
  base: '/educational-games/',
  build: {
    target: 'es2020',
    // Bỏ bước tính gzip size cho từng chunk → build nhanh hơn
    reportCompressedSize: false,
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
})

import type { Config } from "@react-router/dev/config";

export default {
  // Migration đợt 2–4 (13/12/2026): bật SSR thật, frontend chạy trên
  // Render cùng tiến trình với API/BFF/socket (server/src/ssr.js gắn
  // handler này vào Express) — một origin duy nhất, bỏ GitHub Pages.
  // basename khớp BFF_BASE_PATH + vite base "/educational-games/" để
  // cookie session, PWA scope và mọi link cũ giữ nguyên.
  // Đường rollback: buildCommand Render về `npm run build` (vite SPA
  // dist) + GitHub Pages như cũ — code dist vẫn còn nguyên.
  ssr: true,
  basename: "/educational-games",
  appDirectory: "app",
} satisfies Config;

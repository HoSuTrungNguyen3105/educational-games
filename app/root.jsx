import { Links, Meta, Outlet, Scripts } from "react-router";
import AppErrorBoundary from "../src/components/AppErrorBoundary.jsx";
import studentCss from "../src/styles/student-tailwind.css?url";
import adminParentCss from "../src/styles/admin-parent.css?url";
import baseCss from "../src/styles/base.css?url";
import adminCss from "../src/styles/admin.css?url";
import classOpsCss from "../src/styles/pages/class-ops.css?url";

// <head> của bản SSR phải khớp index.html (bản vite SPA/Pages): font,
// script theme/iOS chạy TRƯỚC khi trang vẽ. Tailwind build tĩnh vào
// student-tailwind.css (chỉ học sinh) + admin-parent.css + base.css,
// nạp trước admin.css để giữ nguyên thứ tự cascade. Đường dẫn asset dùng tiền tố
// basename /educational-games để khớp vite base + BFF_BASE_PATH.
const BASE = "/educational-games";

export const meta = () => [
  { charset: "utf-8" },
  { title: "Lớp Học Vui — Hội Chợ Trò Chơi Học Tập" },
  { name: "description", content: "Nền tảng trò chơi giáo dục tương tác cho học sinh - Học mà chơi, chơi mà giỏi!" },
  { name: "viewport", content: "width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover, interactive-widget=resizes-content" },
  { name: "theme-color", content: "#6C3BF5" },
  { name: "mobile-web-app-capable", content: "yes" },
  { name: "apple-mobile-web-app-capable", content: "yes" },
  { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
  { name: "apple-mobile-web-app-title", content: "EduGames" },
  { name: "application-name", content: "EduGames" },
];

export const links = () => [
  { rel: "icon", type: "image/svg+xml", href: `${BASE}/eduplay-icon.svg` },
  { rel: "icon", type: "image/png", sizes: "192x192", href: `${BASE}/eduplay-icon-192x192.png` },
  { rel: "apple-touch-icon", href: `${BASE}/eduplay-icon.svg` },
  { rel: "manifest", href: `${BASE}/manifest.webmanifest` },
  { rel: "stylesheet", href: studentCss },
  { rel: "stylesheet", href: adminParentCss },
  { rel: "stylesheet", href: baseCss },
  { rel: "stylesheet", href: adminCss },
  { rel: "stylesheet", href: classOpsCss },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Lexend:wght@400;500;600;700;800&family=Fredoka:wght@500;600;700&family=Be+Vietnam+Pro:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;600;700&display=swap",
  },
  { rel: "preload", as: "image", href: `${BASE}/eduplay-logo.svg`, fetchPriority: "high" },
  {
    rel: "preload",
    as: "fetch",
    crossOrigin: "anonymous",
    href: `${BASE}/sprites/characters/star_mascot/metadata.json`,
  },
];

// Script inline chạy trước khi React hydrate — giữ nguyên văn index.html:
// (1) sửa viewport iOS "Request Desktop Website", (2) áp theme Tối đã lưu
// để không nháy sáng.
const HEAD_SCRIPTS = `
(function(){if(location.hostname!=='hosutrungnguyen3105.github.io')return;try{if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister();});});}}catch(e){}location.replace('https://educational-games-lp4z.onrender.com/educational-games/'+location.search+location.hash);})();
(function(){var vp=document.querySelector('meta[name="viewport"]');if(!vp)return;var isIOS=/iPhone|iPad|iPod/.test(navigator.platform)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent));if(isIOS&&/Macintosh/.test(navigator.userAgent)){vp.setAttribute('content','width=1024, initial-scale=0.33');}})();
(function(){try{if(window.localStorage.getItem('eduplay-theme')==='dark'){document.documentElement.dataset.theme='dark';}}catch(e){}})();
(function(){try{var t=JSON.parse(window.localStorage.getItem('eduplay-anime-theme')||'null');if(!t||typeof t!=='object')return;var r=document.documentElement;var num=function(v,d){var n=Number(v);return isFinite(n)?n:d;};r.dataset.animeLoading=t.loadingStyle==='summon'?'summon':'current';r.dataset.animeHome=t.enabled&&t.applyHome!==false?'1':'0';r.dataset.animeToast=t.enabled&&t.applyToast!==false?'1':'0';r.style.setProperty('--edu-anime-hue',num(t.hue,0)+'deg');r.style.setProperty('--edu-anime-hue-num',String(num(t.hue,0)));r.style.setProperty('--edu-anime-sat',String(num(t.sat,1)));r.style.setProperty('--edu-anime-light',String(num(t.light,1)));r.style.setProperty('--edu-anime-contrast',String(num(t.contrast,1)));r.style.setProperty('--edu-anime-speed',String(num(t.speed,1)));}catch(e){}})();
`;

export function Layout({ children }) {
  return (
    <html lang="vi">
      <head>
        <Meta />
        <Links />
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPTS }} />
      </head>
      <body>
        {children}
        {/* Không dùng ScrollRestoration: router hash tự đưa mọi trang mới
            về đầu trang (src/lib/router.js), khôi phục vị trí cũ sẽ chống
            lại yêu cầu đó khi quay lại/đổi route. */}
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  // Boundary ngoài cùng như src/main.jsx: app không bao giờ trắng trang
  // kể cả khi render lần đầu lỗi (kể cả phía server SSR).
  return (
    <AppErrorBoundary>
      <Outlet />
    </AppErrorBoundary>
  );
}

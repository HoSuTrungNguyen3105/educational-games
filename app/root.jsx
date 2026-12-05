import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import AppErrorBoundary from "../src/components/AppErrorBoundary.jsx";
import indexCss from "../src/index.css?url";
import adminCss from "../src/styles/admin.css?url";

export const meta = () => [
  { charset: "utf-8" },
  { title: "Lớp Học Vui — Hội Chợ Trò Chơi Học Tập" },
  { name: "description", content: "Nền tảng trò chơi giáo dục tương tác cho học sinh - Học mà chơi, chơi mà giỏi!" },
  { name: "viewport", content: "width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover, interactive-widget=resizes-content" },
  { name: "theme-color", content: "#6C3BF5" },
];

export const links = () => [
  { rel: "icon", type: "image/svg+xml", href: "/eduplay-icon.svg" },
  { rel: "apple-touch-icon", href: "/eduplay-icon.svg" },
  { rel: "stylesheet", href: indexCss },
  { rel: "stylesheet", href: adminCss },
];

export function Layout({ children }) {
  return (
    <html lang="vi">
      <head>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  // Boundary ngoai cung nhu src/main.jsx hien tai: app khong bao gio
  // trang trang ke ca khi render lan dau loi.
  return (
    <AppErrorBoundary>
      <Outlet />
    </AppErrorBoundary>
  );
}

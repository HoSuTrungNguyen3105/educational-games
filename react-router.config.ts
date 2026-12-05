import type { Config } from "@react-router/dev/config";

export default {
  // Migration theo đơt (xem Migration_ReactRouter_v7_Framework.md):
  // Đơt 1-2 chay SPA mode (ssr: false) — app giu nguyen hanh vi hien tai
  // nhung build bang React Router Framework va chay tren host Node
  // (Render). Bat ssr: true o đơt sau, sau khi audit cac trang cong khai
  // (trang chu, danh muc, bai hoc, bang xep hang) cho an toan SSR.
  ssr: false,
  appDirectory: "app",
} satisfies Config;

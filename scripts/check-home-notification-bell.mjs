// Chuông thông báo phải ở header home (desktop + mobile), không còn
// trong modal Menu và không trùng badge ở tab Cài đặt/nút Menu mobile.
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const bell = read("src/components/home/HomeNotificationBell.jsx");
const header = read("src/components/home/HomeHeader.jsx");
const mobile = read("src/components/home/MobileHeader.jsx");
const menu = read("src/components/home/HomeMenuSheet.jsx");
const home = read("src/screens/HomeScreen.jsx");
const css = read("src/styles/pages/home-gq.css");
const checks = [
  ["badge chưa đọc + 99+", bell.includes("gq-notif-bell__n") && bell.includes('"99+"')],
  ["aria chưa đọc/mở panel", bell.includes("chưa đọc") && bell.includes("aria-expanded")],
  ["chuông header desktop", header.includes("<HomeNotificationBell")],
  ["chuông header mobile", mobile.includes("<HomeNotificationBell")],
  ["bỏ badge trùng tab Cài đặt", !header.includes("gq-iconbtn__n")],
  ["bỏ badge trùng nút Menu mobile", !mobile.includes("gq-iconbtn__n")],
  ["modal Menu không còn chuông/panel", !menu.includes("MenuNotifications") && !menu.includes("menuNotifOpen")],
  ["panel một lần ở HomeScreen", (home.match(/gq-notif-popover/g) || []).length >= 1 && home.includes("<MenuNotifications")],
  ["bấm chuông nạp thông báo", home.includes("notif.loadNotifications()")],
  ["ESC/bấm ngoài đóng panel", home.includes('e.key === "Escape"') && home.includes(".gq-notif-popover")],
  ["CSS panel responsive mobile", css.includes("@media (max-width: 820px)") && css.includes(".gq-notif-popover")],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed += 1; }
if (failed) process.exit(1);
console.log("check-home-notification-bell OK");

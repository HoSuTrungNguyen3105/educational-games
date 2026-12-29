import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const header = read("src/components/home/HomeHeader.jsx");
const mobile = read("src/components/home/MobileHeader.jsx");
const router = read("src/lib/router.js");
const app = read("src/App.jsx");
const intro = read("src/pages/IntroPage.jsx");
const fail = (m) => { console.error("FAIL", m); process.exit(1); };
// Tab giữa không còn Cài đặt, thay Giới thiệu
if (header.includes('label: "Cài đặt"')) fail("nav giữa còn tab Cài đặt");
if (!header.includes('label: "Giới thiệu"') || !header.includes('goTo("/gioi-thieu")')) fail("thiếu tab Giới thiệu");
// Bánh răng Cài đặt nằm SAU chuông ở cả desktop lẫn mobile
for (const [name, src] of [["desktop", header], ["mobile", mobile]]) {
  const bell = src.indexOf("HomeNotificationBell");
  const gear = src.indexOf('aria-label="Cài đặt"');
  if (bell < 0 || gear < bell) fail(`bánh răng ${name} không nằm sau chuông`);
  if (!src.includes("gq-menu-root")) fail(`bánh răng ${name} thiếu gq-menu-root`);
}
if (!router.includes('pattern: "/gioi-thieu"')) fail("thiếu route /gioi-thieu");
if (!app.includes("IntroPage") || !app.includes("intro: () =>")) fail("App chưa render IntroPage");
for (const role of ["student", "teacher", "parent", "admin", "guest"]) {
  if (!intro.includes(`${role}: {`)) fail(`thiếu phần giới thiệu vai ${role}`);
}
for (const to of ["/lessons", "/learning-path", "/ai-tutor", "/dashboard/users", "/parent/assignments"]) {
  if (!intro.includes(`to: "${to}"`)) fail(`thiếu lối vào thật ${to}`);
}
console.log("check-intro-header OK");

import { readFileSync } from "node:fs";
import { usernameFromName, randomPassword, randomString } from "../src/lib/autoAccount.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("src/App.jsx");
const routes = read("src/routes.jsx");
const shell = read("src/components/RouteShell.jsx");
let fail = 0;
const ok = (cond, msg) => { console.log(`${cond ? "OK " : "FAIL"} ${msg}`); if (!cond) fail += 1; };

// 1. đ/Đ không bị xoá
ok(/^dat_[a-z0-9]{6}$/.test(usernameFromName("Đạt")), "Đạt -> dat_xxxxxx");
ok(/^dang_[a-z0-9]{6}$/.test(usernameFromName("Đặng")), "Đặng -> dang_xxxxxx");
ok(/^hocsinh_[a-z0-9]{6}$/.test(usernameFromName("")), "rỗng -> hocsinh_xxxxxx");
ok(randomPassword().length === 10, "randomPassword 10 ký tự");
ok(randomString(6, "ab").length === 6, "randomString đúng độ dài");

// 2. LearningPlatformWithAITutor lazy, không import tĩnh
ok(routes.includes('export const LearningPlatformWithAITutor = lazy('), "LearningPlatformWithAITutor lazy trong routes.jsx");
ok(!app.includes("LearningPlatformWithAITutor"), "App.jsx không còn import tĩnh LearningPlatformWithAITutor");

// 3. useShallow + toast store
ok(app.includes("useShallow") && app.includes("user: s.user, login: s.login, register: s.register, logout: s.logout, init: s.init"), "useShallow chỉ lấy user/login/register/logout/init");
ok(!app.includes("useToast()") && app.includes("useToastStore"), "App không giữ state toast");
ok(shell.includes("useToastStore"), "RouteShell tự lấy toast từ store");

// 4. shell helper + gộp profile/kid-dashboard + chat fullHeight
ok(routes.includes("const shell = (page, shellProps)"), "helper shell(page)");
ok(routes.includes("{ fullHeight: true }"), "chat giữ fullHeight");
ok(routes.includes("profile: renderKidDashboard") && routes.includes('"kid-dashboard": renderKidDashboard'), "profile/kid-dashboard chung một hàm");
ok(!routes.includes("toast={toast}"), "routes không truyền toast prop nữa");

// 5. Tách file + giữ ràng buộc
ok(app.includes('from "./routes.jsx"') && app.includes('from "./components/AuthOverlay.jsx"') && app.includes('from "./lib/autoAccount.js"'), "App import 3 file đã tách");
ok(app.includes("const userAuth = useMemo"), "userAuth vẫn useMemo");
ok(app.includes("<AuthOverlay"), "đăng nhập/đăng ký vẫn lớp phủ");
for (const name of ["student", "chat", "parent", "ai-tutor", "categories", "lessons", "english-b1", "not-found", "LearningPlatformWithAITutor"]) {
  ok(routes.includes(name), `route ${name} còn trong bảng route`);
}

if (fail) { console.error(`${fail} check FAIL`); process.exit(1); }
console.log("check-app-refactor OK");

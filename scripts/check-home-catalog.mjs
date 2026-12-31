import assert from "node:assert";
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const {
  HOME_CATALOG_GROUPS,
  HOME_GROUPS,
  catalogVersionOf,
  versionOfValue,
  unavailableVersion,
  maxUpdatedAt,
  rememberHomeCatalogState,
  getHomeCatalogState,
} = await import("../server/src/services/homeCatalogLogic.js");

assert.deepEqual(HOME_CATALOG_GROUPS, ["games", "templates", "plantTypes"]);
assert.deepEqual(HOME_GROUPS, [
  "games", "templates", "plantTypes", "wallet", "dailyTasks",
  "recentProgress", "continueLesson", "events", "pet", "chatUnread",
  "dueReminders", "upcomingAssignments",
]);
assert.ok(!HOME_GROUPS.includes("notifications"), "notifications không nằm trong /home");

// Version ổn định khi nội dung không đổi, đổi khi sửa/xoá/thêm bất kỳ mục nào.
const games = [
  { id: "a", name: "Game A", updatedAt: "2026-12-27T00:00:00.000Z" },
  { id: "b", name: "Game B", updatedAt: "2026-12-28T00:00:00.000Z" },
];
const v1 = catalogVersionOf(games);
assert.equal(v1.count, 2);
assert.equal(v1.updatedAt, "2026-12-28T00:00:00.000Z");
assert.equal(v1.available, true);
assert.equal(catalogVersionOf(structuredClone(games)).version, v1.version);
assert.notEqual(
  catalogVersionOf(games.map((g) => (g.id === "a" ? { ...g, name: "Game A2" } : g))).version,
  v1.version,
  "sửa tên một game phải đổi version dù updatedAt không đổi"
);
assert.notEqual(catalogVersionOf(games.slice(1)).version, v1.version, "xoá game đổi version");
assert.equal(catalogVersionOf([]).count, 0);
assert.equal(catalogVersionOf(null).updatedAt, null);

// Version cho nhóm không phải mảng (ví, số chưa đọc, bài học tiếp).
assert.equal(versionOfValue({ coins: 5, updatedAt: "2026-12-28T01:00:00.000Z" }).updatedAt,
  "2026-12-28T01:00:00.000Z");
assert.notEqual(versionOfValue(3).version, versionOfValue(4).version);
assert.deepEqual(unavailableVersion(),
  { version: null, updatedAt: null, count: 0, available: false });
assert.equal(maxUpdatedAt({ a: v1, b: unavailableVersion() }), "2026-12-28T00:00:00.000Z");

// Health chỉ nhớ mốc catalog, không dữ liệu chi tiết/theo user.
rememberHomeCatalogState({ games: v1, wallet: versionOfValue({ coins: 1 }) });
const healthHome = getHomeCatalogState();
assert.equal(healthHome.updatedAt, "2026-12-28T00:00:00.000Z");
assert.ok(healthHome.checkedAt);
assert.deepEqual(Object.keys(healthHome).sort(), ["checkedAt", "updatedAt"]);

// /api/home: chỉ updatedAt/checkedAt/versions — không notifications,
// không chi tiết từng nhóm, không checkin/dailyGift.
const home = read("server/src/routes/home.js");
assert.ok(!home.includes("notificationService"), "/home không nạp notifications");
assert.ok(!home.includes("dailyGift"), "/home không còn dailyGift");
assert.ok(!home.includes("getCheckinStatus"), "/home không còn checkin");
assert.ok(home.includes("updatedAt: maxUpdatedAt(versions)"), "/home trả updatedAt tổng");
assert.ok(home.includes("checkedAt,"), "/home trả checkedAt");
assert.ok(home.includes("versions,"), "/home trả versions");
for (const group of HOME_GROUPS) {
  assert.ok(home.includes(`case "${group}":`), `server switch/case nhóm ${group}`);
}
assert.ok(home.includes('router.get("/catalog/:group"'), "có route catalog theo nhóm");

// Client: switch/case đúng API riêng từng nhóm, cache localStorage,
// chỉ fetch khi lệch, hỏng/rỗng/lỗi API đều có fallback.
const cache = read("src/lib/homeCatalogCache.js");
for (const group of HOME_GROUPS) {
  assert.ok(cache.includes(`case "${group}":`), `client switch/case nhóm ${group}`);
}
assert.ok(cache.includes("localStorage"), "cache ở localStorage");
assert.ok(cache.includes("cached.version === meta?.version"), "khớp version dùng cache");
assert.ok(cache.includes("meta.available === false"), "nhóm không áp dụng dùng mặc định");
assert.ok(cache.includes("cached ? cached.value : homeGroupDefault(group)"),
  "lỗi mạng/thiếu cache dùng cache cũ hoặc mặc định");
assert.ok(cache.includes("isValidValue(group, parsed.value)"), "cache hỏng bị loại");
for (const api of [
  "walletService.get()", "taskService.getTasks", "gameProgressService.listGames()",
  "lessonService.continueLesson()", "eventService.active()", "myPetService.get()", "assignmentService.list()", "assignmentService.getMyCompleted()",
  "conversationApi.list()", "reminderService.getDue()",
]) {
  assert.ok(cache.includes(api), `API riêng ${api}`);
}
assert.ok(!cache.includes("notificationService"), "client cache không đụng notifications");

// useHomeData: hiện cache ngay, không đọc notifications/chi tiết từ /home.
const useHomeData = read("src/hooks/useHomeData.js");
assert.ok(useHomeData.includes("peekHomeData(user)"), "hiện cache ngay khi mở");
assert.ok(useHomeData.includes("resolveHomeData(data?.versions, user)"), "đối chiếu versions");
assert.ok(!useHomeData.includes("data?.notifications"), "không đọc notifications từ /home");
assert.ok(!useHomeData.includes("listBanner"), "banner không gọi trùng ở useHomeData");
assert.ok(useHomeData.includes('user.role === "student"'), "quà ngày chỉ gọi khi học sinh");
assert.ok(!useHomeData.includes("data?.dailyGift"), "không đọc dailyGift từ /home");

// Thông báo vẫn có API riêng ở hook chuông/banner.
const notifHook = read("src/hooks/useHomeNotifications.js");
assert.ok(notifHook.includes("notificationService.list()"), "chuông gọi API riêng");
assert.ok(notifHook.includes("notificationService.listBanner()"), "banner gọi API riêng");

// Bài học tiếp có API riêng chỉ học sinh, khai báo trước /:id.
const lessons = read("server/src/routes/lessons.js");
assert.ok(lessons.includes('router.get("/continue", authenticate'), "continue cho mọi vai đã đăng nhập");
assert.ok(lessons.indexOf('"/continue"') < lessons.indexOf('router.get("/:id"'),
  "/continue không bị /:id nuốt");

// Health: giữ field cũ cho monitor + home nhẹ, không truy vấn DB.
const app = read("server/src/app.js");
const healthBlock = app.slice(app.indexOf('app.get("/api/health"'), app.indexOf("// Trong lúc DB"));
assert.ok(healthBlock.includes("ok: true") && healthBlock.includes("buildId"));
assert.ok(healthBlock.includes("home: getHomeCatalogState()"), "health báo mốc home");
assert.ok(!healthBlock.includes("getDb"), "health không truy vấn DB");

// Check-in + quà ngày: API riêng, chỉ học sinh ở cả client lẫn server.
const homeScreen = read("src/screens/HomeScreen.jsx");
assert.ok(!homeScreen.includes("homeData?.checkin"), "HomeScreen không seed checkin từ /home");
assert.ok(homeScreen.includes('useCheckin(userAuth?.user?.role === "student")'));
const users = read("server/src/routes/users.js");
assert.ok(users.includes('router.get("/me/check-in", requireRoles("student")'));
assert.ok(users.includes('router.post("/me/check-in", requireRoles("student")'));
const auth = read("server/src/routes/auth.js");
assert.ok(auth.includes('"/me/wallet/daily-gift", authenticate, requireRoles("student")'));


// Section Bài tập sắp hạn dưới Học tiếp: panel sau ContinueLessonPanel ở
// cột phải, mobile dưới Tiện ích, điều hướng đúng từng vai.
const hero = read("src/components/home/HomeHero.jsx");
assert.ok(hero.includes("UpcomingAssignmentsPanel"), "có panel Bài tập sắp hạn");
assert.ok(hero.indexOf("<ContinueLessonPanel") < hero.indexOf("<UpcomingAssignmentsPanel\n            user={user}"),
  "panel nằm dưới Học tiếp ở cột phải");
for (const dest of ["/assignment/${next.code || next.id}", "/dashboard/assignments/${next.id}", "/parent/assignments"]) {
  assert.ok(hero.includes(dest), `điều hướng ${dest}`);
}
assert.ok(homeScreen.includes("gq-upcoming--mobile"), "mobile có section Bài tập sắp hạn");
assert.ok(home.includes('case "upcomingAssignments":'), "server switch/case upcomingAssignments");
const homeCss = read("src/styles/pages/home-gq.css");
assert.ok(homeCss.includes(".gq-upcoming--mobile"), "CSS mobile cho section mới");

// Sự kiện chuyển từ thẻ lớn cột phải vào nút thứ 5 của rail (28/12):
// không còn thẻ gq-academy-event, rail đủ 5 nút, cột phải 2 panel giãn đều.
assert.ok(!hero.includes("gq-academy-event"), "không còn thẻ sự kiện cột phải");
assert.ok(hero.includes('goTo("/events")') && hero.includes("<span>Sự kiện</span>"), "nút Sự kiện trong rail");
assert.ok(hero.indexOf("<span>AI Gia Sư</span>") < hero.indexOf("<span>Sự kiện</span>"), "Sự kiện là nút thứ 5 sau AI Gia Sư");
assert.ok(homeCss.includes(".gq-academy-rail button:nth-child(5)"), "CSS icon nút Sự kiện");
assert.ok(homeCss.includes(".gq-academy__right .gq-continue { flex: 1 1 0; }"), "cột phải 2 panel giãn đều");

console.log("check-home-catalog: OK");

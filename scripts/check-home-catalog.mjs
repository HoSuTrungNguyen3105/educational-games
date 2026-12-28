import assert from "node:assert";
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const { HOME_CATALOG_GROUPS, catalogVersionOf } = await import(
  "../server/src/services/homeCatalogLogic.js"
);

assert.deepEqual(HOME_CATALOG_GROUPS, ["games", "templates", "plantTypes"]);

// Version ổn định khi nội dung không đổi, đổi khi sửa/xoá/thêm bất kỳ mục nào.
const games = [
  { id: "a", name: "Game A", updatedAt: "2026-12-27T00:00:00.000Z" },
  { id: "b", name: "Game B", updatedAt: "2026-12-28T00:00:00.000Z" },
];
const v1 = catalogVersionOf(games);
assert.equal(v1.count, 2);
assert.equal(v1.updatedAt, "2026-12-28T00:00:00.000Z");
assert.equal(catalogVersionOf(structuredClone(games)).version, v1.version);
assert.notEqual(
  catalogVersionOf(games.map((g) => (g.id === "a" ? { ...g, name: "Game A2" } : g))).version,
  v1.version,
  "sửa tên một game phải đổi version dù updatedAt không đổi"
);
assert.notEqual(catalogVersionOf(games.slice(1)).version, v1.version, "xoá game đổi version");
assert.equal(catalogVersionOf([]).count, 0);
assert.equal(catalogVersionOf(null).updatedAt, null);

// /api/home: chỉ versions + dữ liệu nhẹ, không games/templates/checkin/dailyGift.
const home = read("server/src/routes/home.js");
assert.ok(home.includes("data.versions"), "/home trả versions");
assert.ok(!home.includes("dailyGift"), "/home không còn dailyGift");
assert.ok(!home.includes("getCheckinStatus"), "/home không còn checkin");
assert.ok(home.includes('router.get("/catalog/:group"'), "có route catalog theo nhóm");
for (const group of HOME_CATALOG_GROUPS) {
  assert.ok(home.includes(`case "${group}":`), `server switch/case nhóm ${group}`);
}

// Client: switch/case đúng nhóm, cache localStorage, chỉ fetch khi lệch.
const cache = read("src/lib/homeCatalogCache.js");
for (const group of HOME_CATALOG_GROUPS) {
  assert.ok(cache.includes(`case "${group}":`), `client switch/case nhóm ${group}`);
}
assert.ok(cache.includes("localStorage"), "cache ở localStorage");
assert.ok(cache.includes("cached.version === meta.version"), "khớp version dùng cache");
assert.ok(cache.includes("cached?.items || []"), "lỗi mạng giữ cache cũ");

// Check-in + quà ngày: API riêng, chỉ học sinh ở cả client lẫn server.
const homeScreen = read("src/screens/HomeScreen.jsx");
assert.ok(!homeScreen.includes("homeData?.checkin"), "HomeScreen không seed checkin từ /home");
assert.ok(homeScreen.includes('useCheckin(userAuth?.user?.role === "student")'));
const useHomeData = read("src/hooks/useHomeData.js");
assert.ok(useHomeData.includes('user.role === "student"'), "quà ngày chỉ gọi khi học sinh");
assert.ok(!useHomeData.includes("data?.dailyGift"), "không đọc dailyGift từ /home");
const users = read("server/src/routes/users.js");
assert.ok(users.includes('router.get("/me/check-in", requireRoles("student")'));
assert.ok(users.includes('router.post("/me/check-in", requireRoles("student")'));
const auth = read("server/src/routes/auth.js");
assert.ok(auth.includes('"/me/wallet/daily-gift", authenticate, requireRoles("student")'));

console.log("check-home-catalog: OK");

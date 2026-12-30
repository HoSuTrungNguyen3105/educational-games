import { readFileSync, existsSync, readdirSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const fail = (m) => { console.error("FAIL", m); process.exit(1); };
const manifest = read("src/games/offline/games-src/manifest.js");
const ids = [...manifest.matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]);
const html = readdirSync(new URL("../src/games/offline/", import.meta.url))
  .filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));
for (const id of html) if (!ids.includes(id)) fail(`game offline ${id} chưa có trong manifest`);
for (const id of ["congvienparkour", "mewminigames", "phithuyentrithuc", "truong-hoc-ma-am"]) {
  if (!ids.includes(id)) fail(`thiếu ${id} trong manifest`);
}
const horror = manifest.split("\n").find((l) => l.includes("truong-hoc-ma-am"));
if (!horror.includes("minAge: 13") || !horror.includes("parentHidden")) fail("Trường Học Ma Ám chưa gắn minAge 13/parentHidden");
for (const t of [...manifest.matchAll(/thumbnail:\s*'([^']+)'/g)].map((m) => m[1])) {
  if (!t.startsWith("http") && !existsSync(new URL(`../public/${t}`, import.meta.url))) fail(`thiếu thumbnail ${t}`);
}
// Backend có mà frontend chưa có -> đã nối UI
const api = read("src/services/api.js");
for (const fn of ["bulkRemoveSets", "deleteOrphans", "bulkRemoveStudents"]) {
  if (!api.includes(fn)) fail(`api.js thiếu ${fn}`);
}
if (!read("src/pages/teacher/QuestionSetsPanel.jsx").includes("bulkRemoveSets")) fail("QuestionSetsPanel chưa nối xoá hàng loạt bộ đề");
if (!read("src/pages/teacher/ClassStudents.jsx").includes("bulkRemoveStudents")) fail("ClassStudents chưa nối gỡ hàng loạt");
const dash = read("src/pages/teacher/TeacherDashboard.jsx");
if (!dash.includes("deleteOrphans") || !dash.includes('user?.role === "admin"')) fail("Dashboard chưa nối dọn phiếu mồ côi cho admin");
// Công Viên Parkour dạng folder riêng + section home riêng (30/12)
if (existsSync(new URL("../src/games/offline/congvienparkour.html", import.meta.url))) fail("html parkour cũ chưa xoá");
for (const f of ["index.html", "style.css", "game.js", "three.min.js"]) {
  if (!existsSync(new URL(`../src/games/offline/congvienparkour/parkour/${f}`, import.meta.url))) fail(`thiếu file parkour ${f}`);
}
const parkourLine = manifest.split("\n").find((l) => l.includes("'congvienparkour'"));
if (!parkourLine.includes("congvienparkour/parkour/index.html") || !parkourLine.includes("collection: 'parkour'")) fail("manifest parkour chưa trỏ folder/collection");
if (!read("src/pages/OfflineGamePage.jsx").includes("loadParkourFolderHtml")) fail("OfflineGamePage chưa nạp game folder parkour");
if (!read("src/screens/HomeScreen.jsx").includes('id="parkour-section"')) fail("home chưa có section parkour riêng");
if (!read("src/hooks/useHomeGameCards.js").includes("c.key !== PARKOUR_GAME?.id")) fail("parkour còn lặp ở rail Game thư giãn");
// Khu Cầu Trượt Cầu Vồng: rộng hơn, nhiều thử thách, khu nghỉ/khám phá (30/12)
const parkGame = read("src/games/offline/congvienparkour/parkour/game.js");
for (const marker of ["KHU CẦU TRƯỢT CẦU VỒNG", "'tube'", "'spiral'", "'double'", "'climb'", "'swing'",
  "'balance'", "'merry'", "'rest'", "'race-start'", "'race-end'", "parkUpdate", "benchPts", "coinN",
  "Khu Cầu Trượt Cầu Vồng", "Đảo picnic", "Đảo hồ băng"]) {
  if (!parkGame.includes(marker)) fail(`game parkour thiếu ${marker}`);
}
if ((parkGame.match(/coin\(/g) || []).length < 8) fail("khu cầu trượt quá ít xu khám phá");
if (!parkGame.includes("r:18")) fail("nền khu cầu trượt chưa mở rộng r18");
if (parkGame.includes("PlayViet") || parkGame.includes("0903")) fail("không được copy watermark/hotline ảnh mẫu");
console.log(`check-parkour-audit OK (${html.length} game offline đều có manifest, parkour folder + section riêng)`);

// Panel năng lực bên phải, không bị nút/minimap che (30/12)
const parkHtml = read("src/games/offline/congvienparkour/parkour/index.html");
const parkCss = read("src/games/offline/congvienparkour/parkour/style.css");
for (const id of ["abilities", "ab-jump", "ab-speed", "ab-float", "ab-shield", "navbtns"]) {
  if (!parkHtml.includes(`id="${id}"`)) fail(`HUD parkour thiếu #${id}`);
}
if (parkHtml.indexOf('id="abilities"') > parkHtml.indexOf('id="map"')) fail("panel năng lực phải nằm trên minimap");
for (const marker of ["#abilities", ".ab.on", "@media(max-width:640px)", "z-index:6"]) {
  if (!parkCss.includes(marker)) fail(`CSS HUD parkour thiếu ${marker}`);
}
if (!parkGame.includes("$('ab-'+k)") || parkGame.includes("Có khiên':''")) fail("năng lực chưa tách khỏi HUD trái sang panel phải");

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
console.log(`check-parkour-audit OK (${html.length} game offline đều có manifest)`);

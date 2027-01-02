import assert from "node:assert";
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// Xu dễ đọc
const { shortCount } = await import("../src/lib/homeUtils.js");
assert.equal(shortCount(11264280), "11,26 triệu");
assert.equal(shortCount(112640), "112,64 nghìn");
assert.equal(shortCount(11264), "11.264");

// Icon môn phân biệt
const subj = read("src/components/SubjectIcon.jsx");
for (const k of ["history:", "geo:", "art:", "life:"]) assert.ok(subj.includes(k), k);
assert.match(subj, /lich su.*history/);
assert.match(subj, /my thuat.*art/);
assert.match(subj, /ky nang song.*life/);

// Lộ trình tương phản tường minh, không utility teal/rose có thể thiếu bundle
const lp = read("src/pages/user/LearningPathPage.jsx");
assert.match(lp, /backgroundColor: "#0d9488"/);
assert.match(lp, /backgroundColor: "#e11d48"/);
assert.doesNotMatch(lp, /tab === "map" \? "bg-teal-600/);
const tm = read("src/pages/user/TreasureMap.jsx");
assert.match(tm, /backgroundColor: "#0d9488"/);

// Icon nhiệm vụ nền hex, không gradient utility
const ti = read("src/components/tasks/TaskItem.jsx");
assert.match(ti, /linear-gradient\(135deg,#0891b2,#2563eb\)/);
assert.doesNotMatch(ti, /"from-cyan-600/);

// Vòng quay không trùng câu lượt
const spin = read("src/pages/user/SpinWheel.jsx");
assert.equal((spin.match(/Bạn có <strong>0 lượt/g) || []).length, 1);
assert.match(spin, /Hết lượt quay/);
assert.doesNotMatch(spin, /> Bạn có 0 lượt</);

// Sự kiện banner hiện ngay khi đang tải
const ev = read("src/pages/user/StudentEventsPage.jsx");
const loadingBranch = ev.slice(ev.indexOf("views === null"), ev.indexOf("views.length === 0"));
assert.match(loadingBranch, /EventSeasonBanner/);

// Pet tên/biểu cảm theo dữ liệu thật + sprite timeout fallback
const pet = read("src/pages/PetPage.jsx");
assert.match(pet, /petDisplayName\(pet\)/);
assert.match(pet, /petExpression\(pet\)\.label/);
const px = read("src/components/avatar/PixelSprite.jsx");
assert.match(px, /4000/);
assert.match(px, /onFailRef\.current/);

// Đăng nhập hôm nay: chu kỳ giờ VN + ghi LOGIN khi mở nhiệm vụ
const engine = read("server/src/services/taskEngineService.js");
assert.match(engine, /Asia\/Ho_Chi_Minh/);
const routes = read("server/src/routes/tasks.js");
assert.ok((routes.match(/processTaskEvent\(req\.user\.sub, \{ type: "LOGIN" \}\)/g) || []).length >= 2);

// Kỹ năng dính chữ
const lpSvc = read("server/src/services/learningPathService.js");
assert.match(lpSvc, /\\p\{Ll\}.*\\p\{Lu\}/);
assert.equal("Địa líViệt Nam".replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2"), "Địa lí Việt Nam");

console.log("check-live-findings-20270102 OK");

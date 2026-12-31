// Harness kiểm tra tĩnh đợt nâng cấp trang /pet ("Bạn Mèo Của Em"):
//   node scripts/test-pet-stage.mjs
// Đọc các file dạng text và assert đủ cụm khớp / action / nút bấm, và
// FOODS phía client khớp FOODS phía server (giá + tác dụng từng món).

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(root, rel), "utf8");

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}`); }
}
const has = (text, needle, label) => ok(text.includes(needle), label || `chứa "${needle}"`);

// ── PetCatStage ────────────────────────────────────────────────────────
const stage = read("src/components/pet/PetCatStage.jsx");
for (const part of ["ps-tail", "ps-head", "ps-ear-l", "ps-ear-r", "ps-body", "ps-eye-open", "ps-eye-closed", "ps-kibble", "ps-cat"]) {
  has(stage, part, `PetCatStage có cụm ${part}`);
}
for (const act of ["eating", "cuddle-chin", "cuddle-back", "celebrate"]) {
  has(stage, `"${act}"`, `PetCatStage hỗ trợ action ${act}`);
}
has(stage, "Mình đói quá", "PetCatStage có thoại khi đói");
has(stage, "pet-stage.css", "PetCatStage import pet-stage.css");

const css = read("src/styles/components/pet/pet-stage.css");
for (const kf of ["@keyframes ps-breathe", "@keyframes ps-tail-wag", "@keyframes ps-eat-bob", "@keyframes ps-purr", "@keyframes ps-jump", "@keyframes ps-heart-float"]) {
  has(css, kf, `CSS có ${kf}`);
}
has(css, "prefers-reduced-motion", "CSS tôn trọng prefers-reduced-motion");

// ── AnimatedUserAvatar ─────────────────────────────────────────────────
const aua = read("src/components/avatar/AnimatedUserAvatar.jsx");
has(aua, 'kind="avatar"', "AnimatedUserAvatar vẽ DressUpAvatar kind=avatar");
has(aua, "svgAvatarMotion.css", "AnimatedUserAvatar dùng CSS khớp chuyển động sẵn có");
has(aua, "av-state-jump", "AnimatedUserAvatar vẫy/nhảy khi bấm");

// ── PetPage ────────────────────────────────────────────────────────────
const page = read("src/pages/PetPage.jsx");
for (const label of ["Bạn Mèo Của Em", "Cho ăn", "Vuốt cằm", "Vuốt lưng", "Kho thức ăn", "Nhiệm vụ hằng ngày", "Chu trình chăm sóc", "Trạng thái hôm nay"]) {
  has(page, label, `PetPage có "${label}"`);
}
for (const fn of ["feedPet", "cuddlePet", "buyPetFood", "PetCatStage", "AnimatedUserAvatar"]) {
  has(page, fn, `PetPage dùng ${fn}`);
}
has(page, "/pet-wardrobe", "PetPage giữ nút Thay đồ → /pet-wardrobe");

// ── petApi: hàm mới + FOODS khớp server ───────────────────────────────
const api = read("src/pet/petApi.js");
for (const fn of ["feedPet", "cuddlePet", "buyPetFood"]) {
  has(api, `export async function ${fn}`, `petApi export ${fn}`);
}
has(api, '"/feed"', "petApi gọi POST /feed");
has(api, '"/cuddle"', "petApi gọi POST /cuddle");
has(api, '"/buy-food"', "petApi gọi POST /buy-food");

function parseFoods(text) {
  const out = {};
  const re = /\{\s*id:\s*"(\w+)"[^}]*price:\s*(\d+)[^}]*hunger:\s*(\d+)[^}]*happiness:\s*(\d+)[^}]*weight:\s*([\d.]+)\s*\}/g;
  let m;
  while ((m = re.exec(text))) out[m[1]] = { price: +m[2], hunger: +m[3], happiness: +m[4], weight: +m[5] };
  return out;
}
const clientFoods = parseFoods(api);
const serverFoods = parseFoods(read("server/src/services/petService.js"));
ok(JSON.stringify(clientFoods) === JSON.stringify(serverFoods),
  `FOODS client khớp server (${JSON.stringify(clientFoods)})`);
ok(Object.keys(clientFoods).length === 3, "FOODS đủ 3 món ở cả hai phía");

// ── Server routes ──────────────────────────────────────────────────────
const routes = read("server/src/routes/users.js");
for (const r of ['"/me/pet/feed"', '"/me/pet/cuddle"', '"/me/pet/buy-food"']) {
  has(routes, r, `users.js có route ${r}`);
}

console.log(`\ntest-pet-stage: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

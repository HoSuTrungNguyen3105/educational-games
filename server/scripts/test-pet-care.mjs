// Test logic THUẦN của khối chăm sóc pet (care) — đợt "Bạn Mèo Của Em".
//   node server/scripts/test-pet-care.mjs
//
// Chỉ import các hàm thuần từ services/petService.js (FOODS,
// buildDefaultCare, careDayKey, normalizeCare, applyDecay, applyFeedCare,
// applyCuddleCare) nên KHÔNG cần Mongo: các hàm này không chạm DB.
// feed/cuddle/buyFood (bản ghi DB + trừ xu qua authService.addCoins) được
// kiểm chứng bằng test tích hợp riêng khi có Mongo — ở đây chỉ kiểm tra
// số học giá/tác dụng của FOODS mà các hàm đó dùng.

import {
  FOODS, foodById, buildDefaultCare, careDayKey, normalizeCare,
  applyDecay, applyFeedCare, applyCuddleCare,
} from "../src/services/petService.js";

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label}`); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── FOODS ──────────────────────────────────────────────────────────────
ok(FOODS.length === 3, "FOODS có đúng 3 món");
ok(eq(FOODS.map((f) => f.id), ["thuong", "dinhduong", "caocap"]), "FOODS đúng id theo thứ tự");
ok(foodById("thuong")?.price === 30 && foodById("dinhduong")?.price === 80 && foodById("caocap")?.price === 150,
  "Giá FOODS: 30 / 80 / 150 xu");
ok(foodById("khong-co") === null, "foodById lạ → null");

// ── Mặc định ───────────────────────────────────────────────────────────
const t0 = new Date("2026-11-29T03:00:00.000Z"); // 10:00 giờ VN
const def = buildDefaultCare(t0);
ok(def.hunger === 60 && def.happiness === 80 && def.energy === 90, "Mặc định: no 60 / vui 80 / năng lượng 90");
ok(def.weightKg === 2.4 && def.weightYesterdayKg === 2.4, "Mặc định cân nặng 2,4 kg");
ok(eq(def.foodStock, { thuong: 12, dinhduong: 6, caocap: 2 }), "Kho mặc định 12 / 6 / 2 (khớp ảnh mẫu)");
ok(def.careDay.date === "2026-11-29" && def.careDay.fed === 0 && def.careDay.cuddled === 0,
  "careDay mặc định = hôm nay (Asia/Ho_Chi_Minh), fed/cuddled = 0");
ok(careDayKey(new Date("2026-11-29T17:30:00.000Z")) === "2026-11-30",
  "careDayKey: 00:30 VN hôm sau dù UTC vẫn 29 (không dùng UTC thô)");

// ── normalizeCare ──────────────────────────────────────────────────────
const migrated = normalizeCare(undefined, t0);
ok(eq(migrated.foodStock, def.foodStock) && migrated.hunger === 60, "Pet cũ chưa có care → bổ sung mặc định");
const oldDay = normalizeCare({
  hunger: 50, happiness: 50, energy: 50, weightKg: 3.0, weightYesterdayKg: 2.8,
  foodStock: { thuong: 1, dinhduong: 2, caocap: 3 },
  careDay: { date: "2026-11-28", fed: 2, cuddled: 5 },
  lastCareAt: "2026-11-28T10:00:00.000Z",
}, t0);
ok(oldDay.careDay.date === "2026-11-29" && oldDay.careDay.fed === 0 && oldDay.careDay.cuddled === 0,
  "Sang ngày mới → careDay reset");
ok(oldDay.weightYesterdayKg === 3.0, "Sang ngày mới → cân nặng hiện tại thành cân nặng hôm qua");

// ── applyDecay ─────────────────────────────────────────────────────────
const after10h = applyDecay({ ...def, lastCareAt: "2026-11-29T03:00:00.000Z" }, new Date("2026-11-29T13:00:00.000Z"));
ok(after10h.hunger === 30 && after10h.happiness === 60 && after10h.energy === 80,
  "Decay 10 giờ: no -30, vui -20, năng lượng -10");
const after48h = applyDecay({ ...def, lastCareAt: "2026-11-27T03:00:00.000Z" }, t0);
ok(after48h.hunger === 0 && after48h.energy === 66, "Decay chỉ tính tối đa 24 giờ + kẹp 0");
const noDecay = applyDecay(def, t0);
ok(noDecay.hunger === 60, "Vừa chăm xong → không decay");

// ── applyFeedCare / applyCuddleCare ────────────────────────────────────
const fed = applyFeedCare(def, foodById("thuong"), t0);
ok(fed.hunger === 80 && fed.happiness === 82, "Ăn thường: no +20, vui +2");
ok(fed.weightKg === 2.4 + 0.02 || Math.abs(fed.weightKg - 2.42) < 1e-9, "Ăn thường: cân +0,02 kg");
ok(fed.careDay.fed === 1, "Ăn → careDay.fed = 1");
const fedFull = applyFeedCare({ ...def, hunger: 95 }, foodById("caocap"), t0);
ok(fedFull.hunger === 100, "Ăn cao cấp khi gần no → kẹp 100");
const cud = applyCuddleCare(def, t0);
ok(cud.happiness === 85 && cud.energy === 89 && cud.careDay.cuddled === 1,
  "Vuốt ve: vui +5, năng lượng -1, cuddled = 1");

// ── Số học mua thức ăn (buyFood dùng: price × qty, kiểm tra đủ xu) ────
ok(foodById("caocap").price * 2 === 300, "Mua 2 cao cấp = 300 xu");
ok(FOODS.every((f) => f.price > 0 && f.hunger > 0 && f.weight > 0), "Mọi món đều có giá/tác dụng dương");

console.log(`\ntest-pet-care: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

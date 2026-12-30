// Vòng quay hạt giống Khu vườn: tỉ lệ % từng cây do admin set ở backend,
// tổng phải đúng 100. Logic thuần để harness kiểm chứng không cần DB.
export const DEFAULT_SPIN_CHANCES = {
  sunflower: 22, rose: 18, cactus: 14, apple: 12, bamboo: 9, cherry: 7,
  watermelon: 6, coconut: 4, oak: 3, magic: 2, golden: 2, "rare-flower": 1,
};

export function spinChanceOf(type) {
  const raw = type?.spinChancePercent;
  if (raw !== undefined && raw !== null && Number.isFinite(Number(raw))) {
    return Math.max(0, Math.min(100, Number(raw)));
  }
  return DEFAULT_SPIN_CHANCES[type?.id] ?? 0;
}

export function withSpinChance(type) {
  return { ...type, spinChancePercent: spinChanceOf(type) };
}

/** Validate bảng % admin gửi: đủ mọi cây, 0–100, tổng đúng 100. */
export function validateSpinChances(types, chances) {
  if (!chances || typeof chances !== "object" || Array.isArray(chances)) {
    throw new Error("Thiếu bảng tỉ lệ vòng quay");
  }
  const ids = new Set(types.map((t) => t.id));
  for (const id of Object.keys(chances)) {
    if (!ids.has(id)) throw new Error(`Loại cây không tồn tại: ${id}`);
  }
  const out = {};
  let total = 0;
  for (const t of types) {
    if (chances[t.id] === undefined) throw new Error(`Thiếu tỉ lệ cho ${t.name || t.id}`);
    const n = Math.round(Number(chances[t.id]) * 100) / 100;
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      throw new Error(`Tỉ lệ ${t.name || t.id} phải là 0–100%`);
    }
    out[t.id] = n;
    total += n;
  }
  if (Math.abs(total - 100) > 0.01) {
    throw new Error(`Tổng tỉ lệ vòng quay phải đúng 100% (hiện ${Math.round(total * 100) / 100}%)`);
  }
  return out;
}

/** roll 0–<100 → cây trúng theo % tích luỹ. Cây 0% không bao giờ trúng. */
export function pickByChance(types, roll) {
  const entries = types
    .map((t) => ({ type: t, chance: spinChanceOf(t) }))
    .filter((e) => e.chance > 0);
  const total = entries.reduce((s, e) => s + e.chance, 0);
  if (!entries.length || total <= 0) throw new Error("Vòng quay chưa được cấu hình tỉ lệ");
  let cursor = (Math.max(0, Math.min(0.999999, Number(roll) || 0))) * total;
  for (const e of entries) {
    if (cursor < e.chance) return e.type;
    cursor -= e.chance;
  }
  return entries[entries.length - 1].type;
}

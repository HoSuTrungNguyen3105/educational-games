// services/petService.js
//
// Lưu thú cưng trên server (collection `userPets`) — mỗi người dùng 1 pet.
// File này giữ phần "nurture": cấp, EXP, tâm tính, độ gắn kết, tên.
//
// DIỆN MẠO MÀ APP VẼ = `look` (bộ đồ DressUp trong hồ sơ `users.pet`), KHÔNG
// phải `species`/`color`/`outfits` của `userPets`. Hai hệ này từng song song và
// người chơi sửa trong game "Tiệm thay đồ thú cưng" / trang Profile rồi ra home
// vẫn thấy con chó mặc định — nên GET /api/users/me/pet trả kèm `look`, client chỉ vẽ
// `look`. `species`/`color`/`outfits` vẫn tồn tại cho trang quản lý danh mục
// (petCatalog) và cho dữ liệu cũ, nhưng không còn là nguồn hiển thị.
//
// Màu / trang phục / loài legacy đều kiểm tra theo petCatalog nên không thể gán
// giá trị bừa. Loài và đồ mới thêm vào catalog là dùng được, không phải sửa file
// này.
//
// petCatalog giờ đọc từ Mongo (`petCatalog`) và nạp vào cache ở RAM, nên mọi
// hàm ở đây phải `await catalog.ensureLoaded()` TRƯỚC khi đọc catalog — nếu
// không, `getSpecies`/`validateLook` sẽ trả null và chặn nhầm người chơi.

import { getCollection } from "../db.js";
import * as catalog from "./petCatalog.js";
import { sanitizePet } from "../lib/outfitCatalog.js";
import { addCoins, getCoins } from "./authService.js";

const COLLECTION = "userPets";
const USERS = "users";

import { uid } from "../utils/id.js";
const nowIso = () => new Date().toISOString();

/** 7 ô trang phục, dùng khi tạo pet mới và khi reset. */
function emptyOutfits() {
  return Object.fromEntries(catalog.SLOTS.map((s) => [s, null]));
}

/** EXP cần để lên cấp tiếp theo. */
export function expNeededFor(level) {
  return Math.round(200 * Math.pow(1.18, Math.max(0, level - 1)));
}

/** Pet mặc định: chó, màu kem, chưa mặc gì. */
export const DEFAULT_PET_NAME = "Cún của tôi";
/** Tên mặc định thời kỳ đầu — chỉ để nâng cấp pet cũ sang tên mới. */
const LEGACY_DEFAULT_NAMES = new Set(["Bồng"]);

export function buildDefault(userId, name = DEFAULT_PET_NAME) {
  const sp = catalog.getSpecies("dog") || { id: "dog" };
  const col = catalog.defaultColorFor("dog") || { id: "cream" };
  return {
    _id: uid("upet"),
    userId,
    species: sp.id,
    name: String(name || DEFAULT_PET_NAME).slice(0, 24),
    color: col.id,
    outfits: emptyOutfits(),
    level: 1,
    exp: 0,
    expNeeded: expNeededFor(1),
    mood: "happy",
    bonded: 10,
    totalCorrect: 0,
    totalWrong: 0,
    care: buildDefaultCare(),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}

/** Bảo đảm luôn có 1 document pet cho user (tạo nếu chưa có). */
export async function getOrCreate(userId, name) {
  await catalog.ensureLoaded();
  const col = getCollection(COLLECTION);
  let doc = await col.findOne({ userId });
  if (doc) {
    // Migration lười khối "care": pet tạo trước đợt chăm sóc chưa có field
    // này → bổ sung mặc định + áp decay theo thời gian đã trôi, ghi lại DB
    // một lần để các lần đọc sau không phải tính lại từ đầu.
    const careBefore = doc.care;
    const careAfter = applyDecay(normalizeCare(careBefore));
    if (!careBefore || JSON.stringify(careBefore) !== JSON.stringify(careAfter)) {
      await col.updateOne({ _id: doc._id }, { $set: { care: careAfter, updatedAt: nowIso() } });
      doc = { ...doc, care: careAfter };
    }
    // Pet tạo trước đây vẫn mang tên mặc định cũ "Bồng" → đổi sang tên mới.
    if (LEGACY_DEFAULT_NAMES.has(doc.name)) {
      await col.updateOne(
        { _id: doc._id },
        { $set: { name: DEFAULT_PET_NAME, updatedAt: nowIso() } },
      );
      doc = { ...doc, name: DEFAULT_PET_NAME };
    }
    return doc;
  }

  const fresh = buildDefault(userId, name);
  try {
    await col.insertOne(fresh);
  } catch (e) {
    // Hai request song song có thể cùng tạo → đọc lại bản đã có
    if (e?.code !== 11000) throw e;
    doc = await col.findOne({ userId });
    if (doc) return doc;
    throw e;
  }
  return fresh;
}

export async function getByUser(userId) {
  return getOrCreate(userId);
}

/**
 * Trạng thái pet ĐẦY ĐỦ cho hồ sơ (profile): pet đã serialize kèm `look` —
 * đúng payload mà GET /api/users/me/pet trả. Hồ sơ (GET /api/auth/me,
 * response login, GET /api/users/me) nhúng thẳng kết quả này vào field
 * `pet` để client chỉ cần đọc hồ sơ là đủ, khỏi gọi thêm endpoint pet.
 */
export async function getFullState(userId) {
  const pet = await getByUser(userId);
  return serialize(pet, await getLook(userId));
}

/**
 * Diện mạo thật của bé = bộ đồ DressUp đã lưu trong hồ sơ (`users.pet`).
 * Đây là field mà modal "Tùy chỉnh Thú cưng" ở trang Profile và game
 * "Tiệm thay đồ thú cưng" ghi vào, nên lấy từ đây thì mọi màn hình khớp nhau.
 * Trả null nếu hồ sơ chưa chọn bộ đồ nào — client khi đó dùng bộ mặc định.
 */
export async function getLook(userId) {
  const user = await getCollection(USERS).findOne({ id: userId }, { projection: { pet: 1 } });
  const clean = sanitizePet(user?.pet);
  if (!clean) return null;
  return { ...clean, updatedAt: user.pet.updatedAt || null };
}

/** Bỏ trường private trước khi trả về cho client. */
export function serialize(doc, look) {
  if (!doc) return null;
  // Bỏ các trường nội bộ trước khi trả về cho client.
  const out = { ...doc, id: String(doc._id) };
  delete out._id;
  delete out.userId;
  if (look !== undefined) out.look = look;
  return out;
}

/**
 * Cập nhật diện mạo (loài, màu, trang phục, tên).
 * Chỉ nhận các trường được chỉ định; trường khác bị bỏ qua.
 * @returns {{ ok: boolean, pet?: object, errors?: string[], locked?: string[] }}
 */
export async function updateLook(userId, patch = {}) {
  const current = await getOrCreate(userId);
  const set = { updatedAt: nowIso() };

  if (patch.name != null) {
    const n = String(patch.name).trim().slice(0, 24);
    if (!n) return { ok: false, errors: ["Tên không được để trống"] };
    set.name = n;
  }

  // Gom species/color/outfits lại rồi kiểm tra 1 lần theo catalog
  const wantsLook =
    patch.species != null || patch.color != null || patch.outfits != null;

  if (wantsLook) {
    const candidate = {
      species: patch.species ?? current.species,
      color: patch.color ?? current.color,
      outfits: { ...current.outfits, ...(patch.outfits || {}) },
    };
    const check = catalog.validateLook(candidate);
    if (!check.ok) return { ok: false, errors: check.errors };

    // Chỉ cho dùng loài / trang phục đã mở khoá theo cấp
    const locked = [];
    const sp = catalog.getSpecies(check.value.species);
    if (sp.minLevel > current.level) locked.push(`Loài "${sp.name}" cần cấp ${sp.minLevel}`);

    for (const slot of Object.keys(check.value.outfits)) {
      const entry = check.value.outfits[slot];
      if (!entry) continue;
      const item = catalog.getOutfit(entry.id);
      if (item && item.minLevel > current.level) locked.push(`"${item.name}" cần cấp ${item.minLevel}`);
    }
    if (locked.length) return { ok: false, errors: locked, locked };

    set.species = check.value.species;
    set.color = check.value.color;
    set.outfits = check.value.outfits;
  }
  await getCollection(COLLECTION).updateOne({ _id: current._id }, { $set: set });
  return { ok: true, pet: serialize({ ...current, ...set }) };
}

/**
 * Cộng EXP, tự lên cấp. Trả về cờ levelUp để UI bật hiệu ứng.
 * @param {string} userId
 * @param {number} amount
 * @param {object} stats   { correct, wrong } — tích luỹ số câu đúng/sai
 */
export async function addExp(userId, amount = 5, stats = {}) {
  const pet = await getOrCreate(userId);

  let exp = pet.exp + Math.max(0, Number(amount) || 0);
  let level = pet.level;
  let expNeeded = pet.expNeeded || expNeededFor(level);
  const levelsGained = [];

  while (exp >= expNeeded && level < 99) {
    exp -= expNeeded;
    level += 1;
    expNeeded = expNeededFor(level);
    levelsGained.push(level);
  }

  // Độ gắn kết tăng theo cấp, tối đa 100
  const bonded = Math.min(100, pet.bonded + levelsGained.length * 5 + (stats.correct || 0));

  const set = {
    exp,
    level,
    expNeeded,
    bonded,
    mood: levelsGained.length ? "excited" : "happy",
    totalCorrect: (pet.totalCorrect || 0) + (stats.correct || 0),
    totalWrong: (pet.totalWrong || 0) + (stats.wrong || 0),
    updatedAt: nowIso(),
  };

  await getCollection(COLLECTION).updateOne({ _id: pet._id }, { $set: set });
  return { ok: true, pet: serialize({ ...pet, ...set }), levelUp: levelsGained.length > 0, levelsGained };
}

/** Đổi tâm tính (mood). */
export async function setMood(userId, mood) {
  if (!catalog.MOOD_LIST[mood]) return { ok: false, errors: [`mood không hợp lệ: ${mood}`] };
  const pet = await getOrCreate(userId);
  const set = { mood, updatedAt: nowIso() };
  await getCollection(COLLECTION).updateOne({ _id: pet._id }, { $set: set });
  return { ok: true, pet: serialize({ ...pet, ...set }) };
}

/** Đặt lại về mặc định (giữ nguyên tên và cấp độ). */
export async function reset(userId) {
  await catalog.ensureLoaded();
  const pet = await getOrCreate(userId);
  const sp = catalog.getSpecies("dog") || { id: "dog" };
  const col = catalog.defaultColorFor("dog") || { id: "cream" };
  const set = {
    species: sp.id,
    color: col.id,
    outfits: emptyOutfits(),
    mood: "happy",
    updatedAt: nowIso(),
  };
  await getCollection(COLLECTION).updateOne({ _id: pet._id }, { $set: set });
  return { ok: true, pet: serialize({ ...pet, ...set }) };
}
// ── Chăm sóc hằng ngày (care) ──────────────────────────────────────────
// Khối `care` nằm ngay trong document userPets:
//   hunger    Độ no 0..100 (mặc định 60)
//   happiness Vui vẻ 0..100 (mặc định 80)
//   energy    Năng lượng 0..100 (mặc định 90)
//   weightKg / weightYesterdayKg  cân nặng (1 chữ số thập phân)
//   foodStock { thuong, dinhduong, caocap } — kho thức ăn (khớp ảnh mẫu)
//   careDay   { date: "YYYY-MM-DD" (Asia/Ho_Chi_Minh), fed, cuddled }
//             tự reset khi sang ngày mới
//   lastCareAt mốc ISO lần chăm sóc / lần tính decay gần nhất
// Các hàm thuần (không chạm DB) export riêng để test không cần Mongo:
// buildDefaultCare, careDayKey, normalizeCare, applyDecay, applyFeedCare,
// applyCuddleCare.

/** Danh mục thức ăn — PHẢI khớp FOODS phía client (src/pet/petApi.js). */
export const FOODS = [
  { id: "thuong", name: "Thức ăn hạt (Thường)", price: 30, hunger: 20, happiness: 2, weight: 0.02 },
  { id: "dinhduong", name: "Thức ăn hạt (Dinh dưỡng)", price: 80, hunger: 35, happiness: 4, weight: 0.03 },
  { id: "caocap", name: "Thức ăn hạt (Cao cấp)", price: 150, hunger: 55, happiness: 8, weight: 0.05 },
];
export const foodById = (id) => FOODS.find((f) => f.id === id) || null;

const clampCare = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
// Cân nặng LƯU 2 chữ số thập phân (mỗi lần ăn chỉ +0,02..0,05 kg — lưu 1 chữ số
// là nuốt mất phần tăng), giao diện tự hiển thị 1 chữ số.
const round1 = (v) => Math.round((Number(v) || 0) * 100) / 100;

/** Ngày "YYYY-MM-DD" theo giờ Việt Nam — không dùng UTC thô. */
export function careDayKey(now = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(now);
  } catch {
    // Node bản nhỏ thiếu dữ liệu múi giờ → cộng tay UTC+7.
    return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
  }
}

/** Khối care mặc định cho pet mới. */
export function buildDefaultCare(now = new Date()) {
  return {
    hunger: 60,
    happiness: 80,
    energy: 90,
    weightKg: 2.4,
    weightYesterdayKg: 2.4,
    foodStock: { thuong: 12, dinhduong: 6, caocap: 2 },
    careDay: { date: careDayKey(now), fed: 0, cuddled: 0 },
    lastCareAt: now.toISOString(),
  };
}

/**
 * Chuẩn hoá khối care đọc từ DB: field thiếu → mặc định; sang ngày mới →
 * careDay reset và cân nặng hiện tại thành "cân nặng hôm qua".
 */
export function normalizeCare(rawCare, now = new Date()) {
  const base = buildDefaultCare(now);
  const raw = rawCare && typeof rawCare === "object" ? rawCare : {};
  const today = careDayKey(now);
  const rawDay = raw.careDay && typeof raw.careDay === "object" ? raw.careDay : {};
  const sameDay = rawDay.date === today;
  const weightKg = raw.weightKg != null ? round1(raw.weightKg) : base.weightKg;
  return {
    hunger: raw.hunger != null ? clampCare(raw.hunger) : base.hunger,
    happiness: raw.happiness != null ? clampCare(raw.happiness) : base.happiness,
    energy: raw.energy != null ? clampCare(raw.energy) : base.energy,
    weightKg,
    weightYesterdayKg: sameDay
      ? (raw.weightYesterdayKg != null ? round1(raw.weightYesterdayKg) : weightKg)
      : weightKg,
    foodStock: {
      thuong: Math.max(0, Math.floor(Number(raw.foodStock?.thuong ?? base.foodStock.thuong)) || 0),
      dinhduong: Math.max(0, Math.floor(Number(raw.foodStock?.dinhduong ?? base.foodStock.dinhduong)) || 0),
      caocap: Math.max(0, Math.floor(Number(raw.foodStock?.caocap ?? base.foodStock.caocap)) || 0),
    },
    careDay: sameDay
      ? { date: today, fed: Math.max(0, Math.floor(Number(rawDay.fed)) || 0), cuddled: Math.max(0, Math.floor(Number(rawDay.cuddled)) || 0) }
      : { date: today, fed: 0, cuddled: 0 },
    lastCareAt: typeof raw.lastCareAt === "string" && raw.lastCareAt ? raw.lastCareAt : base.lastCareAt,
  };
}

/**
 * Hao hụt theo thời gian kể từ lastCareAt: Độ no -3/giờ, Vui vẻ -2/giờ,
 * Năng lượng -1/giờ; kẹp 0..100 và chỉ tính tối đa 24 giờ.
 */
export function applyDecay(care, now = new Date()) {
  const c = normalizeCare(care, now);
  const last = Date.parse(c.lastCareAt);
  const hours = Number.isFinite(last)
    ? Math.min(24, Math.max(0, (now.getTime() - last) / 3600_000))
    : 0;
  if (hours > 0) {
    c.hunger = clampCare(c.hunger - 3 * hours);
    c.happiness = clampCare(c.happiness - 2 * hours);
    c.energy = clampCare(c.energy - 1 * hours);
  }
  c.lastCareAt = now.toISOString();
  return c;
}

/** Thuần: cho ăn 1 phần `food` lên khối care (không trừ kho — caller lo). */
export function applyFeedCare(care, food, now = new Date()) {
  const c = normalizeCare(care, now);
  c.hunger = clampCare(c.hunger + food.hunger);
  c.happiness = clampCare(c.happiness + food.happiness);
  c.weightKg = round1(c.weightKg + food.weight);
  c.careDay = { ...c.careDay, fed: c.careDay.fed + 1 };
  c.lastCareAt = now.toISOString();
  return c;
}

/** Thuần: vuốt ve (zone "chin" | "back") lên khối care. */
export function applyCuddleCare(care, now = new Date()) {
  const c = normalizeCare(care, now);
  c.happiness = clampCare(c.happiness + 5);
  c.energy = clampCare(c.energy - 1);
  c.careDay = { ...c.careDay, cuddled: c.careDay.cuddled + 1 };
  c.lastCareAt = now.toISOString();
  return c;
}

/** Ghi khối care mới + độ gắn kết (nếu đổi) vào DB, trả pet đã serialize. */
async function saveCare(userId, pet, care, bondedDelta = 0) {
  const set = { care, updatedAt: nowIso() };
  if (bondedDelta) set.bonded = Math.min(100, (pet.bonded || 0) + bondedDelta);
  await getCollection(COLLECTION).updateOne({ _id: pet._id }, { $set: set });
  return { ...pet, ...set };
}

/** Cho mèo ăn 1 phần từ kho. Hết hàng → { ok:false, error }. */
export async function feed(userId, foodId) {
  const food = foodById(foodId);
  if (!food) return { ok: false, error: "Món ăn không hợp lệ" };
  const pet = await getOrCreate(userId);
  const care = applyDecay(normalizeCare(pet.care));
  if ((care.foodStock[food.id] || 0) <= 0) {
    return { ok: false, error: `Đã hết "${food.name}" — mua thêm ở cửa hàng nhé` };
  }
  care.foodStock = { ...care.foodStock, [food.id]: care.foodStock[food.id] - 1 };
  const next = applyFeedCare(care, food);
  const saved = await saveCare(userId, pet, next, 1);
  return { ok: true, pet: serialize(saved) };
}

/** Vuốt ve mèo: zone "chin" (vuốt cằm) hoặc "back" (vuốt lưng). */
export async function cuddle(userId, zone) {
  if (zone !== "chin" && zone !== "back") return { ok: false, error: "Vị trí vuốt không hợp lệ" };
  const pet = await getOrCreate(userId);
  const care = applyDecay(normalizeCare(pet.care));
  const next = applyCuddleCare(care);
  const saved = await saveCare(userId, pet, next, 1);
  return { ok: true, pet: serialize(saved) };
}

/**
 * Mua thức ăn bằng xu của user: xu nằm ở field `coins` trên `users`,
 * trừ qua đúng `addCoins()` của authService (cùng cơ chế check-in /
 * nhiệm vụ ngày vẫn dùng) — kiểm tra đủ xu TRƯỚC khi trừ.
 */
export async function buyFood(userId, foodId, qty = 1) {
  const food = foodById(foodId);
  if (!food) return { ok: false, error: "Món ăn không hợp lệ" };
  const n = Math.max(1, Math.min(20, Math.floor(Number(qty)) || 1));
  const total = food.price * n;
  const coins = await getCoins(userId);
  if (coins < total) return { ok: false, error: "Không đủ xu" };
  const pet = await getOrCreate(userId);
  const care = applyDecay(normalizeCare(pet.care));
  care.foodStock = { ...care.foodStock, [food.id]: (care.foodStock[food.id] || 0) + n };
  care.lastCareAt = new Date().toISOString();
  const saved = await saveCare(userId, pet, care, 0);
  const coinsLeft = await addCoins(userId, -total);
  return { ok: true, pet: serialize(saved), coins: coinsLeft };
}

export async function applyInventoryPetItem(userId, effect) {
  const pet = await getOrCreate(userId);
  const care = applyDecay(normalizeCare(pet.care));
  if (effect?.type === "pet_food") {
    care.foodStock = { ...care.foodStock, dinhduong: (care.foodStock.dinhduong || 0) + (effect.amount || 2) };
    care.lastCareAt = new Date().toISOString();
    const saved = await saveCare(userId, pet, care, 0);
    return serialize(saved);
  }
  care.happiness = clampCare(care.happiness + (effect?.amount || 15));
  care.energy = clampCare(care.energy + 5);
  care.lastCareAt = new Date().toISOString();
  const saved = await saveCare(userId, pet, care, 2);
  return serialize(saved);
}

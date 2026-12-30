import { getCollection } from "../db.js";
import { addCoins, addXp, adjustWallet } from "./authService.js";
import { INVENTORY_ITEMS, inventoryItemById } from "../lib/inventoryCatalog.js";
import { applyInventoryPetItem } from "./petService.js";
import { REWARD_LIMITS, validateRewardNumber, rewardWarningsForPlantType } from "../utils/rewardLimits.js";
import { DEFAULT_SPIN_CHANCES, spinChanceOf, withSpinChance, validateSpinChances, pickByChance } from "../lib/gardenWheelLogic.js";
import { RARE_FLOWER_ID, LEGACY_RARE_FLOWER_ID, RARE_FLOWER_IMAGE, normalizeRareFlowerDoc, migrateGardenRareFlowerRefs, migrateEventRareFlowerRefs } from "../lib/rareFlowerLogic.js";

const GARDEN_SIZE = 12;
const WATER_MAX = 50;
const WATER_REGEN_MS = 5 * 60 * 1000; // 5 minutes per drop


function ensureInventory(garden) {
  if (!garden.inventory || typeof garden.inventory !== "object") garden.inventory = {};
  for (const item of INVENTORY_ITEMS) {
    const n = Math.floor(Number(garden.inventory[item.id]));
    garden.inventory[item.id] = Number.isFinite(n) && n > 0 ? n : 0;
  }
  // Vật phẩm admin tự thêm (custom) không nằm trong INVENTORY_ITEMS: giữ
  // số lượng đã sở hữu, chỉ chuẩn hoá về số nguyên >= 0.
  for (const [id, qty] of Object.entries(garden.inventory)) {
    const n = Math.floor(Number(qty));
    garden.inventory[id] = Number.isFinite(n) && n > 0 ? n : 0;
  }
}

/* ── Catalog Kho đồ: mặc định trong code + bản ghi admin trong
   collection inventoryCatalog. Bản ghi có thể là:
   - override vật phẩm mặc định { id, price?, active?, name?, ... }
   - vật phẩm tự thêm { id, custom:true, name, desc, category, rarity,
     price, icon, tone, effect, active }
   - bia mộ xoá vật phẩm mặc định { id, deleted:true } (khôi phục được;
     học sinh đã sở hữu vẫn dùng được vì useGardenItem tra cả bản đã xoá). */
const INVENTORY_CATEGORIES = new Set(["garden", "study", "pet", "special"]);
const INVENTORY_RARITIES = new Set(["common", "rare", "epic", "legendary"]);
const INVENTORY_ICONS = new Set(INVENTORY_ITEMS.map((i) => i.icon));
// Trần hiệu ứng theo loại — khớp cách useGardenItem áp hiệu ứng thật.
const EFFECT_LIMITS = {
  boost: ["percent", 1, 100], lens: ["percent", 0, 100],
  water: ["amount", 1, 50], xp: ["amount", 1, 1000], star: ["amount", 1, 10],
  streak_shield: ["amount", 1, 10], spin: ["amount", 1, 10],
  pet_food: ["amount", 1, 20], pet_toy: ["amount", 1, 100], protect: ["hours", 1, 168],
};

export function validateInventoryEffect(effect) {
  if (!effect || typeof effect !== "object" || Array.isArray(effect)) throw new Error("Hiệu ứng không hợp lệ");
  if (effect.type === "seeds") {
    const seeds = effect.seeds;
    if (!seeds || typeof seeds !== "object" || Array.isArray(seeds) || !Object.keys(seeds).length) {
      throw new Error("Hiệu ứng hạt giống cần danh sách hạt");
    }
    const out = {};
    for (const [plantId, count] of Object.entries(seeds)) {
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(plantId)) throw new Error(`Mã hạt giống không hợp lệ: ${plantId}`);
      const n = Math.floor(Number(count));
      if (!Number.isFinite(n) || n < 1 || n > 10) throw new Error("Số hạt mỗi loại phải là 1–10");
      out[plantId] = n;
    }
    return { type: "seeds", seeds: out };
  }
  const limit = EFFECT_LIMITS[effect.type];
  if (!limit) throw new Error(`Loại hiệu ứng không hỗ trợ: ${effect.type || "(trống)"}`);
  const [field, min, max] = limit;
  const n = Math.floor(Number(effect[field]));
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`Hiệu ứng ${effect.type}: ${field} phải là ${min}–${max}`);
  return { type: effect.type, [field]: n };
}

/** Chuẩn hoá field vật phẩm; partial=true chỉ lấy field có mặt (sửa). */
export function validateInventoryItemInput(input = {}, { partial = false } = {}) {
  const out = {};
  const has = (k) => input[k] !== undefined;
  const need = (k) => { if (!partial && !has(k)) throw new Error(`Thiếu ${k}`); return has(k); };
  if (need("name")) {
    out.name = String(input.name || "").trim().slice(0, 80);
    if (!out.name) throw new Error("Tên vật phẩm không được trống");
  }
  if (has("desc")) out.desc = String(input.desc || "").trim().slice(0, 300);
  else if (!partial) out.desc = "";
  if (need("category")) {
    if (!INVENTORY_CATEGORIES.has(input.category)) throw new Error("Danh mục không hợp lệ");
    out.category = input.category;
  }
  if (has("rarity")) {
    if (!INVENTORY_RARITIES.has(input.rarity)) throw new Error("Độ hiếm không hợp lệ");
    out.rarity = input.rarity;
  } else if (!partial) out.rarity = "common";
  if (need("price")) {
    const n = Math.floor(Number(input.price));
    if (!Number.isFinite(n) || n < 0 || n > 100000) throw new Error("Giá phải là số nguyên 0–100.000 xu");
    out.price = n;
  }
  if (has("icon")) {
    if (!INVENTORY_ICONS.has(input.icon)) throw new Error("Icon không hợp lệ");
    out.icon = input.icon;
  } else if (!partial) out.icon = "star";
  if (has("tone")) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(input.tone || ""))) throw new Error("Màu phải dạng #rrggbb");
    out.tone = String(input.tone).toLowerCase();
  } else if (!partial) out.tone = "#0f766e";
  if (need("effect")) out.effect = validateInventoryEffect(input.effect);
  if (has("active")) out.active = input.active !== false;
  return out;
}

async function inventoryCatalogDocs() {
  return getCollection("inventoryCatalog").find({}).toArray().catch(() => []);
}

function mergeCatalogItem(base, doc) {
  const merged = { ...base };
  for (const k of ["name", "desc", "category", "rarity", "icon", "tone", "effect"]) {
    if (doc?.[k] !== undefined) merged[k] = doc[k];
  }
  if (doc?.price !== undefined && Number.isFinite(Number(doc.price))) {
    merged.price = Math.max(0, Math.floor(Number(doc.price)));
  }
  merged.active = doc?.active !== false;
  merged.custom = doc?.custom === true;
  merged.deleted = doc?.deleted === true;
  return merged;
}

/** Catalog đang bán/hiển thị (không gồm vật phẩm đã xoá). */
export async function getInventoryCatalog() {
  const docs = await inventoryCatalogDocs();
  const map = new Map(docs.map((o) => [o.id, o]));
  const builtins = INVENTORY_ITEMS
    .map((item) => mergeCatalogItem(item, map.get(item.id)))
    .filter((item) => !item.deleted);
  const customs = docs
    .filter((doc) => doc.custom === true && doc.deleted !== true && !inventoryItemById(doc.id))
    .map((doc) => mergeCatalogItem({ id: doc.id }, doc));
  return [...builtins, ...customs].map(({ deleted, ...item }) => item);
}

/** Vật phẩm đã xoá (admin khôi phục) — chỉ id + tên. */
export async function getDeletedInventoryItems() {
  const docs = await inventoryCatalogDocs();
  return docs.filter((doc) => doc.deleted === true).map((doc) => ({
    id: doc.id,
    name: doc.name || inventoryItemById(doc.id)?.name || doc.id,
    custom: doc.custom === true,
  }));
}

async function catalogItem(id, { includeDeleted = false } = {}) {
  const doc = (await inventoryCatalogDocs()).find((o) => o.id === id) || null;
  const base = inventoryItemById(id) || (doc?.custom ? { id } : null);
  if (!base) return null;
  const item = mergeCatalogItem(base, doc);
  if (item.deleted && !includeDeleted) return null;
  return item;
}

export async function createInventoryCatalogItem(input = {}) {
  const id = String(input.id || "").trim().toLowerCase();
  if (!/^[a-z][a-z0-9_]{2,59}$/.test(id)) {
    throw new Error("Mã vật phẩm phải là chữ thường/số/gạch dưới, bắt đầu bằng chữ, 3–60 ký tự");
  }
  if (inventoryItemById(id)) throw new Error("Mã vật phẩm đã tồn tại trong catalog mặc định");
  const existing = await getCollection("inventoryCatalog").findOne({ id });
  if (existing && existing.deleted !== true) throw new Error("Mã vật phẩm đã tồn tại");
  const item = { id, custom: true, deleted: false, active: true, ...validateInventoryItemInput(input), updatedAt: new Date().toISOString() };
  await getCollection("inventoryCatalog").updateOne({ id }, { $set: item }, { upsert: true });
  return catalogItem(id);
}

export async function updateInventoryCatalogItem(id, input = {}) {
  const current = await catalogItem(id, { includeDeleted: true });
  if (!current) throw new Error("Vật phẩm không tồn tại");
  if (current.deleted && input.deleted !== false) throw new Error("Vật phẩm đã xoá — khôi phục trước khi sửa");
  const patch = { id, updatedAt: new Date().toISOString() };
  if (input.deleted === false) patch.deleted = false;
  Object.assign(patch, validateInventoryItemInput(input, { partial: true }));
  if (Object.keys(patch).length <= 2) throw new Error("Không có gì để cập nhật");
  await getCollection("inventoryCatalog").updateOne({ id }, { $set: patch }, { upsert: true });
  return catalogItem(id, { includeDeleted: true });
}

export async function deleteInventoryCatalogItem(id) {
  const current = await catalogItem(id, { includeDeleted: true });
  if (!current) throw new Error("Vật phẩm không tồn tại");
  if (current.deleted) throw new Error("Vật phẩm đã xoá rồi");
  // Xoá mềm cho cả custom lẫn mặc định: học sinh đã sở hữu vẫn dùng được,
  // admin khôi phục được; chỉ gỡ khỏi cửa hàng/catalog hiển thị.
  await getCollection("inventoryCatalog").updateOne(
    { id },
    { $set: { id, deleted: true, custom: current.custom === true, name: current.name, updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  return { id, name: current.name, deleted: true };
}

function ensureWater(garden) {
  if (typeof garden.waterDrops !== 'number') garden.waterDrops = 5;
  if (!garden.lastWaterRegenAt) garden.lastWaterRegenAt = Date.now();
}

function calcWaterRegen(garden) {
  ensureWater(garden);
  const now = Date.now();
  const elapsed = now - garden.lastWaterRegenAt;
  if (elapsed <= 0) return;
  const dropsToAdd = Math.min(WATER_MAX - garden.waterDrops, Math.floor(elapsed / WATER_REGEN_MS));
  if (dropsToAdd > 0) {
    garden.waterDrops = Math.min(WATER_MAX, garden.waterDrops + dropsToAdd);
    garden.lastWaterRegenAt = now - (elapsed % WATER_REGEN_MS);
  }
}

async function getPlantTypeMap() {
  const col = getCollection("plantTypes");
  const types = await col.find({}).toArray();
  const map = {};
  for (const t of types) map[t.id] = t;
  return map;
}

function calcProgress(plant, plantType) {
  const elapsed = Date.now() - new Date(plant.plantedAt).getTime();
  const growthTime = plantType?.growthTime || 300000;
  return Math.min(100, Math.round((elapsed / growthTime) * 100));
}

function ensureSlots(garden) {
  if (!garden.slots) garden.slots = [];
  while (garden.slots.length < GARDEN_SIZE) {
    garden.slots.push({ index: garden.slots.length, plant: null });
  }
}

export async function getGarden(userId) {
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) {
    garden = { userId, slots: [], createdAt: new Date().toISOString() };
    ensureSlots(garden);
    await col.insertOne(garden);
  }
  ensureSlots(garden);
  ensureInventory(garden);
  ensureWater(garden);
  calcWaterRegen(garden);

  const typeMap = await getPlantTypeMap();

  const slots = garden.slots.map(slot => {
    if (!slot.plant) return { index: slot.index, plant: null };
    const pt = typeMap[slot.plant.plantType];
    const progress = calcProgress(slot.plant, pt);
    return {
      index: slot.index,
      plant: {
        id: slot.plant.id,
        plantType: slot.plant.plantType,
        plantedAt: slot.plant.plantedAt,
        waterCount: slot.plant.waterCount || 0,
        progress,
        isReady: progress >= 100,
      },
    };
  });

  await getCollection("gardens").updateOne(
    { userId },
    { $set: { waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt } }
  );

  return { slots, inventory: garden.inventory || {}, seeds: garden.seeds || {}, waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt };
}

export async function plantTree(userId, slotIndex, plantType) {
  const typeMap = await getPlantTypeMap();
  const type = typeMap[plantType];
  if (!type) throw new Error("Loại hạt giống không hợp lệ");
  if (slotIndex < 0 || slotIndex >= GARDEN_SIZE) throw new Error("Vị trí không hợp lệ");

  const userCol = getCollection("users");
  const user = await userCol.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");

  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) {
    garden = { userId, slots: [], createdAt: new Date().toISOString() };
    ensureSlots(garden);
    await col.insertOne(garden);
  }
  ensureSlots(garden);
  ensureInventory(garden);

  const slot = garden.slots[slotIndex];
  if (!slot) throw new Error("Vị trí không tồn tại");
  if (slot.plant) throw new Error("Vị trí này đã có cây");

  // Hạt ĐƯỢC TẶNG (thưởng sự kiện theo mùa — map `seeds` trên doc vườn)
  // được tiêu TRƯỚC: có hạt của đúng loại này thì trồng bằng hạt, không
  // trừ xu. Không có hạt → giữ nguyên hành vi cũ (trừ xu theo seedPrice).
  const giftedSeeds = Number(garden.seeds?.[plantType]) || 0;
  const useGiftedSeed = giftedSeeds > 0;
  if (!useGiftedSeed && (user.coins || 0) < type.seedPrice) {
    throw new Error("Không đủ xu để mua hạt giống");
  }

  if (useGiftedSeed) {
    garden.seeds[plantType] = giftedSeeds - 1;
  } else {
    await addCoins(userId, -type.seedPrice);
  }

  const plantId = `plant_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const plant = {
    id: plantId,
    plantType,
    plantedAt: new Date().toISOString(),
    waterCount: 0,
  };

  garden.slots[slotIndex].plant = plant;
  const setDoc = { slots: garden.slots };
  if (useGiftedSeed) setDoc.seeds = garden.seeds;
  await col.updateOne({ userId }, { $set: setDoc });

  return {
    success: true,
    usedGiftedSeed: useGiftedSeed,
    plant: { ...plant, progress: 0, isReady: false },
  };
}

export async function harvestTree(userId, slotIndex) {
  if (slotIndex < 0 || slotIndex >= GARDEN_SIZE) throw new Error("Vị trí không hợp lệ");

  const col = getCollection("gardens");
  const garden = await col.findOne({ userId });
  if (!garden) throw new Error("Không tìm thấy khu vườn");

  const slot = garden.slots[slotIndex];
  if (!slot || !slot.plant) throw new Error("Không có cây ở vị trí này");

  const typeMap = await getPlantTypeMap();
  const type = typeMap[slot.plant.plantType];
  if (!type) throw new Error("Loại cây không hợp lệ");

  const progress = calcProgress(slot.plant, type);
  if (progress < 100) throw new Error("Cây chưa trưởng thành");

  const configuredReward = Math.max(0, Number(type.harvestCoin) || 0);
  const coinReward = Math.min(REWARD_LIMITS.plantHarvestCoin, configuredReward);
  const rewardWarnings = rewardWarningsForPlantType(type);
  await addCoins(userId, coinReward);

  const harvestedType = slot.plant.plantType;
  garden.slots[slotIndex].plant = null;
  await col.updateOne({ userId }, { $set: { slots: garden.slots } });

  return { success: true, coinReward, configuredReward, rewardCapped: coinReward < configuredReward, rewardWarnings, plantType: harvestedType };
}

export async function removeTree(userId, slotIndex) {
  if (slotIndex < 0 || slotIndex >= GARDEN_SIZE) throw new Error("Vị trí không hợp lệ");

  const col = getCollection("gardens");
  const garden = await col.findOne({ userId });
  if (!garden) throw new Error("Không tìm thấy khu vườn");

  const slot = garden.slots[slotIndex];
  if (!slot || !slot.plant) throw new Error("Không có cây ở vị trí này");
  if (slot.plant.protectedUntil && new Date(slot.plant.protectedUntil).getTime() > Date.now()) throw new Error("Cây đang được khiên bảo vệ, chưa nhổ bỏ được");

  garden.slots[slotIndex].plant = null;
  await col.updateOne({ userId }, { $set: { slots: garden.slots } });

  return { success: true };
}

export async function waterTree(userId, slotIndex) {
  if (slotIndex < 0 || slotIndex >= GARDEN_SIZE) throw new Error("Vị trí không hợp lệ");

  const col = getCollection("gardens");
  const garden = await col.findOne({ userId });
  if (!garden) throw new Error("Không tìm thấy khu vườn");

  const slot = garden.slots[slotIndex];
  if (!slot || !slot.plant) throw new Error("Không có cây ở vị trí này");

  const typeMap = await getPlantTypeMap();
  const type = typeMap[slot.plant.plantType];
  if (!type) throw new Error("Loại cây không hợp lệ");

  const progress = calcProgress(slot.plant, type);
  if (progress >= 100) throw new Error("Cây đã trưởng thành, hãy thu hoạch");

  const bonusTime = (type.growthTime || 300000) * 0.1;
  const currentElapsed = Date.now() - new Date(slot.plant.plantedAt).getTime();
  const newPlantedAt = new Date(Date.now() - currentElapsed - bonusTime).toISOString();

  slot.plant.plantedAt = newPlantedAt;
  slot.plant.waterCount = (slot.plant.waterCount || 0) + 1;

  await col.updateOne({ userId }, { $set: { slots: garden.slots } });

  const newProgress = calcProgress(slot.plant, type);

  return {
    success: true,
    progress: newProgress,
    waterCount: slot.plant.waterCount,
  };
}

export async function getInventory(userId) {
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) {
    garden = { userId, slots: [], inventory: {}, createdAt: new Date().toISOString() };
    ensureSlots(garden);
    ensureInventory(garden);
    await col.insertOne(garden);
  }
  ensureInventory(garden);
  const user = await getCollection("users").findOne({ id: userId });
  return { inventory: garden.inventory, catalog: await getInventoryCatalog(), seeds: garden.seeds || {}, waterDrops: garden.waterDrops ?? 5, bonusSpins: Math.max(0, Number(user?.bonusSpins)||0), streakShields: Math.max(0, Number(user?.streakShields)||0), lensUntil: garden.lensUntil || null };
}

export async function buyGardenItem(userId, itemId) {
  const item = await catalogItem(itemId);
  if (!item || item.active === false) throw new Error("Vật phẩm không còn bán");
  const price = item.price;
  const userCol = getCollection("users");
  const user = await userCol.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  if ((user.coins || 0) < price) throw new Error("Không đủ xu");
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) { garden = { userId, slots: [], inventory: {}, createdAt: new Date().toISOString() }; ensureSlots(garden); ensureInventory(garden); await col.insertOne(garden); }
  ensureInventory(garden);
  await addCoins(userId, -price);
  garden.inventory[itemId] = (garden.inventory[itemId] || 0) + 1;
  await col.updateOne({ userId }, { $set: { inventory: garden.inventory } });
  return { success: true, inventory: garden.inventory, coins: (user.coins || 0) - price, item };
}

export async function useGardenItem(userId, itemId, slotIndex) {
  const item = await catalogItem(itemId, { includeDeleted: true });
  if (!item) throw new Error("Vật phẩm không hợp lệ");
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) throw new Error("Không tìm thấy khu vườn");
  ensureSlots(garden); ensureInventory(garden); ensureWater(garden); calcWaterRegen(garden);
  if (!garden.inventory[itemId]) throw new Error("Không có vật phẩm này");
  const fx = item.effect; let message = `Đã dùng ${item.name}!`; const extra = {};
  const hasTarget = slotIndex !== undefined && slotIndex !== null && Number.isFinite(Number(slotIndex));
  const targetSlot = hasTarget ? garden.slots[Number(slotIndex)] : null;
  if (hasTarget && (!targetSlot || !targetSlot.plant)) throw new Error("Ô cây đã chọn không có cây");
  const growing = hasTarget ? [targetSlot] : garden.slots.filter(slot => slot.plant);
  if (fx.type === "protect") {
    if (!hasTarget) throw new Error("Hãy chọn ô cây cần bảo vệ");
    targetSlot.plant.protectedUntil = new Date(Date.now() + (fx.hours||24)*3600_000).toISOString();
    message = `Đã bảo vệ cây ở ô ${Number(slotIndex)+1} trong ${fx.hours||24} giờ!`;
    extra.slotIndex = Number(slotIndex); extra.protectedUntil = targetSlot.plant.protectedUntil;
  } else if (fx.type === "boost" || fx.type === "lens") {
    if (!growing.length && fx.type === "boost") throw new Error("Chưa có cây đang lớn để dùng vật phẩm này");
    const typeMap = await getPlantTypeMap(); let boosted = 0;
    for (const slot of growing) {
      const pt = typeMap[slot.plant.plantType]; const gt = pt?.growthTime || 300000;
      if (calcProgress(slot.plant, pt) >= 100) continue;
      slot.plant.plantedAt = new Date(new Date(slot.plant.plantedAt).getTime() - gt * fx.percent / 100).toISOString(); boosted++;
    }
    if (!boosted && fx.type === "boost") throw new Error("Cây đã chín hết, hãy thu hoạch trước nhé");
    if (fx.type === "lens") garden.lensUntil = new Date(Date.now() + 24*3600_000).toISOString();
    message = fx.type === "lens" ? "Kính lúp đã bật 24 giờ, cây lớn thêm 5%!" : hasTarget ? `${item.name} đã thúc cây ở ô ${Number(slotIndex)+1} thêm ${fx.percent}%!` : `${item.name} đã thúc ${boosted} cây thêm ${fx.percent}%!`;
    extra.boosted = boosted;
  } else if (fx.type === "water") {
    if (garden.waterDrops >= WATER_MAX) throw new Error("Giọt nước đã đầy");
    garden.waterDrops = Math.min(WATER_MAX, garden.waterDrops + fx.amount);
    message = `Đã nhận giọt nước, hiện có ${garden.waterDrops}/${WATER_MAX}.`; extra.waterDrops = garden.waterDrops;
  } else if (fx.type === "seeds") {
    garden.seeds = { ...(garden.seeds || {}) };
    for (const [k,v] of Object.entries(fx.seeds)) garden.seeds[k] = (Number(garden.seeds[k])||0) + v;
    message = `Đã nhận hạt giống từ ${item.name}!`; extra.seeds = garden.seeds;
  } else if (fx.type === "xp") { extra.xp = await addXp(userId, fx.amount); message = `Đã nhận +${fx.amount} XP!`; }
  else if (fx.type === "star") { extra.wallet = await adjustWallet(userId, { stars: fx.amount }); message = `Đã nhận +${fx.amount} sao!`; }
  else if (fx.type === "streak_shield") { await getCollection("users").updateOne({id:userId},{$inc:{streakShields:fx.amount}}); const u=await getCollection("users").findOne({id:userId}); extra.streakShields=u?.streakShields||fx.amount; message="Đã kích hoạt khiên giữ chuỗi điểm danh!"; }
  else if (fx.type === "spin") { await getCollection("users").updateOne({id:userId},{$inc:{bonusSpins:fx.amount}}); const u=await getCollection("users").findOne({id:userId}); extra.bonusSpins=u?.bonusSpins||fx.amount; message="Đã thêm 1 lượt quay may mắn!"; }
  else if (fx.type === "pet_food" || fx.type === "pet_toy") { extra.pet = await applyInventoryPetItem(userId, fx); message = fx.type==="pet_food" ? "Đã thêm thức ăn dinh dưỡng cho thú cưng!" : "Thú cưng chơi vui vẻ hơn!"; }
  garden.inventory[itemId] -= 1;
  await col.updateOne({ userId }, { $set: { inventory: garden.inventory, slots: garden.slots, seeds: garden.seeds || {}, waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt, lensUntil: garden.lensUntil || null } });
  return { success: true, inventory: garden.inventory, item, message, ...extra };
}
export async function consumeBonusSpin(userId) {
  const res = await getCollection("users").updateOne({ id: userId, bonusSpins: { $gt: 0 } }, { $inc: { bonusSpins: -1 } });
  const user = await getCollection("users").findOne({ id: userId });
  return { consumed: !!res.modifiedCount, bonusSpins: Math.max(0, Number(user?.bonusSpins)||0) };
}

export async function getWater(userId) {
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) {
    garden = { userId, slots: [], waterDrops: 5, lastWaterRegenAt: Date.now(), createdAt: new Date().toISOString() };
    ensureSlots(garden);
    ensureInventory(garden);
    await col.insertOne(garden);
  }
  ensureWater(garden);
  calcWaterRegen(garden);
  await col.updateOne({ userId }, { $set: { waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt } });
  return { waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt };
}

export async function syncWater(userId, clientDrops) {
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) {
    garden = { userId, slots: [], waterDrops: 5, lastWaterRegenAt: Date.now(), createdAt: new Date().toISOString() };
    ensureSlots(garden);
    ensureInventory(garden);
    await col.insertOne(garden);
  }
  ensureWater(garden);
  calcWaterRegen(garden);

  // Use the higher value between server and client to avoid losing drops
  const serverDrops = garden.waterDrops;
  const finalDrops = Math.min(WATER_MAX, Math.max(serverDrops, clientDrops));
  garden.waterDrops = finalDrops;

  await col.updateOne({ userId }, { $set: { waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt } });
  return { waterDrops: garden.waterDrops, lastWaterRegenAt: garden.lastWaterRegenAt };
}

// ── Gộp từ plantTypeService.js (refactor giảm số file, giữ nguyên logic) ──
const DEFAULT_PLANT_TYPES = [
  { id: "sunflower", name: "Hoa hướng dương", icon: "sunflower", stages: 3, growthTime: 300000, harvestCoin: 20, seedPrice: 5, spinChancePercent: 22, rarity: "common", palette: { stem: "#5B8C3A", leaf: "#7CB342", leafDark: "#4C7A2A", accent: "#F4B93E", accentLight: "#FFE08A", accentDark: "#C97F17" } },
  { id: "rose", name: "Hoa hồng", icon: "rose", stages: 3, growthTime: 600000, harvestCoin: 30, seedPrice: 10, spinChancePercent: 18, rarity: "common", palette: { stem: "#4E7D3B", leaf: "#6FA84D", leafDark: "#3E6630", accent: "#E0486B", accentLight: "#F4A0B4", accentDark: "#A8254A" } },
  { id: "cactus", name: "Xương rồng", icon: "cactus", stages: 3, growthTime: 1200000, harvestCoin: 35, seedPrice: 12, spinChancePercent: 14, rarity: "common", palette: { stem: "#3E8E5B", leaf: "#57A873", leafDark: "#2C6B41", accent: "#E792B5", accentLight: "#FBD3E4", accentDark: "#B85685" } },
  { id: "apple", name: "Cây táo", icon: "apple", stages: 4, growthTime: 1800000, harvestCoin: 50, seedPrice: 15, spinChancePercent: 12, rarity: "common", palette: { stem: "#7A5230", leaf: "#4E8B3C", leafDark: "#356428", accent: "#D6483C", accentLight: "#F0847A", accentDark: "#A32A20" } },
  { id: "bamboo", name: "Cây tre", icon: "bamboo", stages: 3, growthTime: 3600000, harvestCoin: 80, seedPrice: 25, spinChancePercent: 9, rarity: "rare", palette: { stem: "#6FAE4A", leaf: "#8FCB5C", leafDark: "#4E8536", accent: "#8FCB5C", accentLight: "#C6E8A0", accentDark: "#3F6B2A" } },
  { id: "cherry", name: "Cây anh đào", icon: "cherry", stages: 3, growthTime: 7200000, harvestCoin: 120, seedPrice: 40, spinChancePercent: 7, rarity: "rare", palette: { stem: "#6B4A34", leaf: "#7CB342", leafDark: "#578A2E", accent: "#F3A6C6", accentLight: "#FFE1EE", accentDark: "#D4679A" } },
  { id: "watermelon", name: "Dưa hấu", icon: "watermelon", stages: 3, growthTime: 10800000, harvestCoin: 150, seedPrice: 45, spinChancePercent: 6, rarity: "rare", palette: { stem: "#4C8A3C", leaf: "#5FA347", leafDark: "#3B7030", accent: "#3E9B4F", accentLight: "#DDF3D8", accentDark: "#1F5C2A", flesh: "#E9556B" } },
  { id: "coconut", name: "Cây dừa", icon: "coconut", stages: 4, growthTime: 28800000, harvestCoin: 350, seedPrice: 100, spinChancePercent: 4, rarity: "epic", palette: { stem: "#8A6B3F", leaf: "#4E9B4C", leafDark: "#31753A", accent: "#8B6A46", accentLight: "#C7A876", accentDark: "#5C4326" } },
  { id: "oak", name: "Cây cổ thụ", icon: "oak", stages: 3, growthTime: 43200000, harvestCoin: 500, seedPrice: 150, spinChancePercent: 3, rarity: "epic", palette: { stem: "#6E4E30", leaf: "#3E6B32", leafDark: "#2A4E24", accent: "#3E6B32", accentLight: "#5C8B4C", accentDark: "#20381C" } },
  { id: "magic", name: "Cây thần kỳ", icon: "magic", stages: 4, growthTime: 86400000, harvestCoin: 1000, seedPrice: 400, spinChancePercent: 2, rarity: "legendary", palette: { stem: "#8A5CC4", leaf: "#B27FE0", leafDark: "#6B3FA0", accent: "#7FD8E8", accentLight: "#F4A6E0", accentDark: "#5C3FA0" } },
  { id: "golden", name: "Cây vàng", icon: "golden", stages: 4, growthTime: 172800000, harvestCoin: 2500, seedPrice: 800, spinChancePercent: 2, rarity: "legendary", palette: { stem: "#B8862F", leaf: "#E0B24A", leafDark: "#8C641F", accent: "#FFD866", accentLight: "#FFF1C2", accentDark: "#A8760F" } },
  { id: "rare-flower", name: "Hoa hiếm", icon: "rare-flower", imageUrl: "plants/rare-flower.svg", kind: "bloom", stages: 8, growthTime: 50000000, harvestCoin: 200000, seedPrice: 5, spinChancePercent: 1, rarity: "legendary", palette: { stem: "#4E7D3B", leaf: "#6FA84D", leafDark: "#3E6630", accent: "#8B5CF6", accentLight: "#F4A6E0", accentDark: "#6D28D9" } },
];

// Hoa hiếm từng được tạo tay với id "oke", icon chữ "Hiếm". Chuẩn hoá về
// id "rare-flower" + ảnh riêng, migrate mọi tham chiếu cũ, không mất cây/xu.
async function migrateRareFlower() {
  const col = getCollection("plantTypes");
  const [legacy, current] = await Promise.all([
    col.findOne({ id: LEGACY_RARE_FLOWER_ID }),
    col.findOne({ id: RARE_FLOWER_ID }),
  ]);
  const now = new Date().toISOString();
  if (legacy && !current) {
    const { _id, ...rest } = normalizeRareFlowerDoc(legacy);
    await col.updateOne({ _id: legacy._id }, { $set: { ...rest, updatedAt: now } });
  } else if (legacy && current) {
    await col.deleteOne({ _id: legacy._id });
    await col.updateOne({ _id: current._id }, { $set: { icon: RARE_FLOWER_ID, imageUrl: RARE_FLOWER_IMAGE, updatedAt: now } });
  } else if (current) {
    if (current.icon !== RARE_FLOWER_ID || current.imageUrl !== RARE_FLOWER_IMAGE) {
      await col.updateOne({ _id: current._id }, { $set: { icon: RARE_FLOWER_ID, imageUrl: RARE_FLOWER_IMAGE, updatedAt: now } });
    }
  } else {
    await col.insertOne({ ...DEFAULT_PLANT_TYPES.find((t) => t.id === RARE_FLOWER_ID), updatedAt: now });
  }
  // Cây đã trồng + hạt được tặng + thưởng sự kiện tham chiếu id cũ.
  const gardens = getCollection("gardens");
  for (const garden of await gardens.find({ $or: [{ "slots.plant.plantType": LEGACY_RARE_FLOWER_ID }, { "seeds.oke": { $exists: true } }] }).toArray()) {
    if (migrateGardenRareFlowerRefs(garden)) {
      await gardens.updateOne({ _id: garden._id }, { $set: { slots: garden.slots, seeds: garden.seeds || {} } });
    }
  }
  const events = getCollection("events");
  for (const event of await events.find({ "quests.reward.plantTypeId": LEGACY_RARE_FLOWER_ID }).toArray()) {
    if (migrateEventRareFlowerRefs(event)) {
      await events.updateOne({ _id: event._id }, { $set: { quests: event.quests } });
    }
  }
}

export async function initPlantTypes() {
  const col = getCollection("plantTypes");
  const count = await col.countDocuments();
  if (count === 0) {
    await col.insertMany(DEFAULT_PLANT_TYPES);
    console.log(`[plantTypes] Seeded ${DEFAULT_PLANT_TYPES.length} default types`);
    return;
  }
  await migrateRareFlower();
}

export async function getAllPlantTypes() {
  const col = getCollection("plantTypes");
  const rows = await col.find({}).sort({ seedPrice: 1 }).toArray();
  return rows.map((row) => ({ ...withSpinChance(row), rewardWarnings: rewardWarningsForPlantType(row) }));
}

export async function getPlantType(id) {
  const col = getCollection("plantTypes");
  return col.findOne({ id });
}

function validatePlantTypeRewards(data = {}) {
  const out = { ...data };
  if (out.harvestCoin !== undefined) out.harvestCoin = validateRewardNumber(out.harvestCoin, { label: "Xu thu hoạch", max: REWARD_LIMITS.plantHarvestCoin });
  if (out.seedPrice !== undefined) out.seedPrice = validateRewardNumber(out.seedPrice, { label: "Giá hạt giống", max: REWARD_LIMITS.plantSeedPrice });
  if (out.growthTime !== undefined) out.growthTime = validateRewardNumber(out.growthTime, { label: "Thời gian lớn (ms)", min: 1000, max: 365 * 24 * 3600 * 1000 });
  if (out.spinChancePercent !== undefined) { const n = Math.round(Number(out.spinChancePercent) * 100) / 100; if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error("Tỉ lệ vòng quay phải là 0–100%"); out.spinChancePercent = n; }
  if (out.stages !== undefined) out.stages = validateRewardNumber(out.stages, { label: "Số giai đoạn", min: 1, max: 12 });
  return out;
}

export async function createPlantType(data) {
  if (data?.id === LEGACY_RARE_FLOWER_ID) data = normalizeRareFlowerDoc(data);
  const col = getCollection("plantTypes");
  const existing = await col.findOne({ id: data.id });
  if (existing) throw new Error("ID đã tồn tại");
  const doc = { ...validatePlantTypeRewards(data), updatedAt: new Date().toISOString() };
  await col.insertOne(doc);
  return { ...doc, rewardWarnings: rewardWarningsForPlantType(doc) };
}

export async function updatePlantType(id, data) {
  const col = getCollection("plantTypes");
  const { _id, rewardWarnings: _ignoredWarnings, ...rawUpdate } = data || {};
  if (id === RARE_FLOWER_ID || rawUpdate.id === LEGACY_RARE_FLOWER_ID) {
    rawUpdate.id = RARE_FLOWER_ID; rawUpdate.icon = RARE_FLOWER_ID; rawUpdate.imageUrl = RARE_FLOWER_IMAGE;
  }
  const updateData = { ...validatePlantTypeRewards(rawUpdate), updatedAt: new Date().toISOString() };
  const result = await col.findOneAndUpdate({ id }, { $set: updateData }, { returnDocument: "after" });
  if (!result) throw new Error("Không tìm thấy loại cây");
  return { ...result, rewardWarnings: rewardWarningsForPlantType(result) };
}

export async function deletePlantType(id) {
  const col = getCollection("plantTypes");
  const result = await col.deleteOne({ id });
  if (result.deletedCount === 0) throw new Error("Không tìm thấy loại cây");
  return { success: true };
}

// ── Vòng quay hạt giống ──────────────────────────────────────────────────
// Bỏ chọn hạt trực tiếp: bấm ô đất trống → quay vòng may mắn. Server
// random theo spinChancePercent admin set (tổng 100). Trúng cây đủ xu →
// trừ đúng giá hạt + trồng ngay; không đủ xu → không trừ tiền, mất cây
// trúng/lượt quay đó. requestId chống quay trùng/refresh nhận lại.
let spinIndexPromise = null;
function ensureSpinHistoryIndex() {
  if (!spinIndexPromise) {
    spinIndexPromise = Promise.resolve(
      getCollection("gardenSpinHistory").createIndex({ userId: 1, requestId: 1 }, { unique: true }),
    ).catch(() => {});
  }
  return spinIndexPromise;
}

export async function updateSpinChances(chances) {
  const col = getCollection("plantTypes");
  const types = await col.find({}).toArray();
  if (!types.length) throw new Error("Chưa có loại cây nào");
  const validated = validateSpinChances(types, chances);
  const now = new Date().toISOString();
  for (const [id, spinChancePercent] of Object.entries(validated)) {
    await col.updateOne({ id }, { $set: { spinChancePercent, updatedAt: now } });
  }
  return getAllPlantTypes();
}

export async function spinPlantTree(userId, slotIndex, requestId) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= GARDEN_SIZE) {
    throw new Error("Vị trí không hợp lệ");
  }
  const reqId = String(requestId || "").trim().slice(0, 80);
  if (!reqId) throw new Error("Thiếu mã lượt quay");
  await ensureSpinHistoryIndex();
  const history = getCollection("gardenSpinHistory");
  const existing = await history.findOne({ userId, requestId: reqId });
  if (existing) return { ...existing.result, duplicate: true };

  const types = (await getCollection("plantTypes").find({}).sort({ seedPrice: 1 }).toArray()).map(withSpinChance);
  if (!types.length) throw new Error("Chưa có loại cây nào để quay");
  const totalChance = types.reduce((s, t) => s + spinChanceOf(t), 0);
  if (Math.abs(totalChance - 100) > 0.01) {
    throw new Error("Tỉ lệ vòng quay chưa đủ 100% — thầy cô kiểm tra ở trang Loại cây nhé");
  }
  const won = pickByChance(types, Math.random());

  const gardens = getCollection("gardens");
  let garden = await gardens.findOne({ userId });
  if (!garden) {
    garden = { userId, slots: [], createdAt: new Date().toISOString() };
    ensureSlots(garden); ensureInventory(garden);
    await gardens.insertOne(garden);
  }
  ensureSlots(garden); ensureInventory(garden);
  if (garden.slots[slotIndex]?.plant) throw new Error("Vị trí này đã có cây");

  const user = await getCollection("users").findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const gifted = Number(garden.seeds?.[won.id]) || 0;
  const price = Math.max(0, Math.floor(Number(won.seedPrice) || 0));
  const coins = Math.max(0, Math.floor(Number(user.coins) || 0));
  const affordable = gifted > 0 || coins >= price;

  const result = {
    success: true,
    slotIndex,
    plantType: { id: won.id, name: won.name, icon: won.icon || won.id, palette: won.palette, seedPrice: price, harvestCoin: won.harvestCoin, growthTime: won.growthTime, rarity: won.rarity, spinChancePercent: spinChanceOf(won) },
    planted: false,
    usedGiftedSeed: false,
    coinsSpent: 0,
    coins,
    message: "",
  };

  if (!affordable) {
    result.message = `Quay trúng ${won.name} giá ${price.toLocaleString("vi-VN")} xu nhưng bé chỉ có ${coins.toLocaleString("vi-VN")} xu — cây này bị mất, không trừ xu nào.`;
  } else {
    // Trừ xu nguyên tử: chỉ trừ khi số dư còn đủ (chống đua 2 tab).
    if (gifted <= 0 && price > 0) {
      const paid = await getCollection("users").updateOne(
        { id: userId, coins: { $gte: price } },
        { $inc: { coins: -price } },
      );
      if (!paid.modifiedCount) {
        result.message = `Quay trúng ${won.name} nhưng xu vừa thay đổi, không đủ ${price.toLocaleString("vi-VN")} xu — cây này bị mất, không trừ xu nào.`;
        await history.insertOne({ userId, requestId: reqId, slotIndex, plantTypeId: won.id, planted: false, coinsSpent: 0, result, createdAt: new Date().toISOString() }).catch(() => {});
        return result;
      }
      result.coinsSpent = price;
      result.coins = coins - price;
    }
    const plant = {
      id: `plant_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      plantType: won.id,
      plantedAt: new Date().toISOString(),
      waterCount: 0,
    };
    // Ghi cây chỉ khi ô vẫn trống (chống đua quay cùng ô 2 tab).
    const slotPath = `slots.${slotIndex}.plant`;
    const written = await gardens.updateOne(
      { userId, [slotPath]: null },
      { $set: { [slotPath]: plant } },
    );
    if (!written.modifiedCount) {
      if (result.coinsSpent > 0) await addCoins(userId, result.coinsSpent);
      throw new Error("Ô đất vừa có cây, hãy quay ở ô trống khác nhé");
    }
    if (gifted > 0) {
      garden.seeds[won.id] = gifted - 1;
      await gardens.updateOne({ userId }, { $set: { seeds: garden.seeds } });
      result.usedGiftedSeed = true;
    }
    result.planted = true;
    result.plant = { ...plant, progress: 0, isReady: false };
    result.message = result.usedGiftedSeed
      ? `Quay trúng ${won.name}! Đã trồng bằng hạt được tặng, không tốn xu.`
      : `Quay trúng ${won.name}! Đã trừ ${price.toLocaleString("vi-VN")} xu và trồng vào ô ${slotIndex + 1}.`;
  }

  try {
    await history.insertOne({ userId, requestId: reqId, slotIndex, plantTypeId: won.id, planted: result.planted, coinsSpent: result.coinsSpent, result, createdAt: new Date().toISOString() });
  } catch {
    const dup = await history.findOne({ userId, requestId: reqId });
    if (dup) return { ...dup.result, duplicate: true };
  }
  return result;
}

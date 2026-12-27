import { getCollection } from "../db.js";
import { addCoins, addXp, adjustWallet } from "./authService.js";
import { INVENTORY_ITEMS, inventoryItemById } from "../lib/inventoryCatalog.js";
import { applyInventoryPetItem } from "./petService.js";
import { REWARD_LIMITS, validateRewardNumber, rewardWarningsForPlantType } from "../utils/rewardLimits.js";

const GARDEN_SIZE = 12;
const WATER_MAX = 50;
const WATER_REGEN_MS = 5 * 60 * 1000; // 5 minutes per drop


function ensureInventory(garden) {
  if (!garden.inventory || typeof garden.inventory !== "object") garden.inventory = {};
  for (const item of INVENTORY_ITEMS) {
    const n = Math.floor(Number(garden.inventory[item.id]));
    garden.inventory[item.id] = Number.isFinite(n) && n > 0 ? n : 0;
  }
}
export async function getInventoryCatalog() {
  const overrides = await getCollection("inventoryCatalog").find({}).toArray().catch(() => []);
  const map = new Map(overrides.map(o => [o.id, o]));
  return INVENTORY_ITEMS.map(item => {
    const o = map.get(item.id) || {};
    return { ...item, price: Number.isFinite(Number(o.price)) && o.price !== undefined ? Math.max(0, Math.floor(Number(o.price))) : item.price, active: o.active !== false };
  });
}
export async function updateInventoryCatalogItem(id, { price, active } = {}) {
  const item = inventoryItemById(id); if (!item) throw new Error("Vật phẩm không tồn tại");
  const patch = { id, updatedAt: new Date().toISOString() };
  if (price !== undefined) { const n=Math.floor(Number(price)); if(!Number.isFinite(n)||n<0||n>100000) throw new Error("Giá không hợp lệ"); patch.price=n; }
  if (active !== undefined) patch.active = !!active;
  await getCollection("inventoryCatalog").updateOne({ id }, { $set: patch }, { upsert: true });
  return (await getInventoryCatalog()).find(i=>i.id===id);
}
async function catalogItem(id){ return (await getInventoryCatalog()).find(i=>i.id===id)||null; }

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

export async function useGardenItem(userId, itemId) {
  const item = inventoryItemById(itemId);
  if (!item) throw new Error("Vật phẩm không hợp lệ");
  const col = getCollection("gardens");
  let garden = await col.findOne({ userId });
  if (!garden) throw new Error("Không tìm thấy khu vườn");
  ensureSlots(garden); ensureInventory(garden); ensureWater(garden); calcWaterRegen(garden);
  if (!garden.inventory[itemId]) throw new Error("Không có vật phẩm này");
  const fx = item.effect; let message = `Đã dùng ${item.name}!`; const extra = {};
  const growing = garden.slots.filter(slot => slot.plant);
  if (fx.type === "boost" || fx.type === "lens") {
    if (!growing.length && fx.type === "boost") throw new Error("Chưa có cây đang lớn để dùng vật phẩm này");
    const typeMap = await getPlantTypeMap(); let boosted = 0;
    for (const slot of growing) {
      const pt = typeMap[slot.plant.plantType]; const gt = pt?.growthTime || 300000;
      if (calcProgress(slot.plant, pt) >= 100) continue;
      slot.plant.plantedAt = new Date(new Date(slot.plant.plantedAt).getTime() - gt * fx.percent / 100).toISOString(); boosted++;
    }
    if (!boosted && fx.type === "boost") throw new Error("Cây đã chín hết, hãy thu hoạch trước nhé");
    if (fx.type === "lens") garden.lensUntil = new Date(Date.now() + 24*3600_000).toISOString();
    message = fx.type === "lens" ? "Kính lúp đã bật 24 giờ, cây lớn thêm 5%!" : `${item.name} đã thúc ${boosted} cây thêm ${fx.percent}%!`;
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
  { id: "sunflower", name: "Hoa hướng dương", icon: "sunflower", stages: 3, growthTime: 300000, harvestCoin: 20, seedPrice: 5, rarity: "common", palette: { stem: "#5B8C3A", leaf: "#7CB342", leafDark: "#4C7A2A", accent: "#F4B93E", accentLight: "#FFE08A", accentDark: "#C97F17" } },
  { id: "rose", name: "Hoa hồng", icon: "rose", stages: 3, growthTime: 600000, harvestCoin: 30, seedPrice: 10, rarity: "common", palette: { stem: "#4E7D3B", leaf: "#6FA84D", leafDark: "#3E6630", accent: "#E0486B", accentLight: "#F4A0B4", accentDark: "#A8254A" } },
  { id: "cactus", name: "Xương rồng", icon: "cactus", stages: 3, growthTime: 1200000, harvestCoin: 35, seedPrice: 12, rarity: "common", palette: { stem: "#3E8E5B", leaf: "#57A873", leafDark: "#2C6B41", accent: "#E792B5", accentLight: "#FBD3E4", accentDark: "#B85685" } },
  { id: "apple", name: "Cây táo", icon: "apple", stages: 4, growthTime: 1800000, harvestCoin: 50, seedPrice: 15, rarity: "common", palette: { stem: "#7A5230", leaf: "#4E8B3C", leafDark: "#356428", accent: "#D6483C", accentLight: "#F0847A", accentDark: "#A32A20" } },
  { id: "bamboo", name: "Cây tre", icon: "bamboo", stages: 3, growthTime: 3600000, harvestCoin: 80, seedPrice: 25, rarity: "rare", palette: { stem: "#6FAE4A", leaf: "#8FCB5C", leafDark: "#4E8536", accent: "#8FCB5C", accentLight: "#C6E8A0", accentDark: "#3F6B2A" } },
  { id: "cherry", name: "Cây anh đào", icon: "cherry", stages: 3, growthTime: 7200000, harvestCoin: 120, seedPrice: 40, rarity: "rare", palette: { stem: "#6B4A34", leaf: "#7CB342", leafDark: "#578A2E", accent: "#F3A6C6", accentLight: "#FFE1EE", accentDark: "#D4679A" } },
  { id: "watermelon", name: "Dưa hấu", icon: "watermelon", stages: 3, growthTime: 10800000, harvestCoin: 150, seedPrice: 45, rarity: "rare", palette: { stem: "#4C8A3C", leaf: "#5FA347", leafDark: "#3B7030", accent: "#3E9B4F", accentLight: "#DDF3D8", accentDark: "#1F5C2A", flesh: "#E9556B" } },
  { id: "coconut", name: "Cây dừa", icon: "coconut", stages: 4, growthTime: 28800000, harvestCoin: 350, seedPrice: 100, rarity: "epic", palette: { stem: "#8A6B3F", leaf: "#4E9B4C", leafDark: "#31753A", accent: "#8B6A46", accentLight: "#C7A876", accentDark: "#5C4326" } },
  { id: "oak", name: "Cây cổ thụ", icon: "oak", stages: 3, growthTime: 43200000, harvestCoin: 500, seedPrice: 150, rarity: "epic", palette: { stem: "#6E4E30", leaf: "#3E6B32", leafDark: "#2A4E24", accent: "#3E6B32", accentLight: "#5C8B4C", accentDark: "#20381C" } },
  { id: "magic", name: "Cây thần kỳ", icon: "magic", stages: 4, growthTime: 86400000, harvestCoin: 1000, seedPrice: 400, rarity: "legendary", palette: { stem: "#8A5CC4", leaf: "#B27FE0", leafDark: "#6B3FA0", accent: "#7FD8E8", accentLight: "#F4A6E0", accentDark: "#5C3FA0" } },
  { id: "golden", name: "Cây vàng", icon: "golden", stages: 4, growthTime: 172800000, harvestCoin: 2500, seedPrice: 800, rarity: "legendary", palette: { stem: "#B8862F", leaf: "#E0B24A", leafDark: "#8C641F", accent: "#FFD866", accentLight: "#FFF1C2", accentDark: "#A8760F" } },
];

export async function initPlantTypes() {
  const col = getCollection("plantTypes");
  const count = await col.countDocuments();
  if (count === 0) {
    await col.insertMany(DEFAULT_PLANT_TYPES);
    console.log(`[plantTypes] Seeded ${DEFAULT_PLANT_TYPES.length} default types`);
  }
}

export async function getAllPlantTypes() {
  const col = getCollection("plantTypes");
  const rows = await col.find({}).sort({ seedPrice: 1 }).toArray();
  return rows.map((row) => ({ ...row, rewardWarnings: rewardWarningsForPlantType(row) }));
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
  if (out.stages !== undefined) out.stages = validateRewardNumber(out.stages, { label: "Số giai đoạn", min: 1, max: 12 });
  return out;
}

export async function createPlantType(data) {
  const col = getCollection("plantTypes");
  const existing = await col.findOne({ id: data.id });
  if (existing) throw new Error("ID đã tồn tại");
  const doc = validatePlantTypeRewards(data);
  await col.insertOne(doc);
  return { ...doc, rewardWarnings: rewardWarningsForPlantType(doc) };
}

export async function updatePlantType(id, data) {
  const col = getCollection("plantTypes");
  const { _id, rewardWarnings: _ignoredWarnings, ...rawUpdate } = data || {};
  const updateData = validatePlantTypeRewards(rawUpdate);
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

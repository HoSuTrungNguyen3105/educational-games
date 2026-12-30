// Logic thuần chuẩn hoá Hoa hiếm: id cũ "oke" → "rare-flower".
export const RARE_FLOWER_ID = "rare-flower";
export const LEGACY_RARE_FLOWER_ID = "oke";
export const RARE_FLOWER_IMAGE = "plants/rare-flower.svg";

export function normalizeRareFlowerDoc(doc) {
  if (!doc) return doc;
  return { ...doc, id: RARE_FLOWER_ID, name: doc.name || "Hoa hiếm", icon: RARE_FLOWER_ID, imageUrl: RARE_FLOWER_IMAGE, kind: doc.kind || "bloom" };
}

/** Đổi tham chiếu oke → rare-flower trong 1 doc vườn; trả true nếu có đổi. */
export function migrateGardenRareFlowerRefs(garden) {
  let changed = false;
  for (const slot of garden?.slots || []) {
    if (slot?.plant?.plantType === LEGACY_RARE_FLOWER_ID) { slot.plant.plantType = RARE_FLOWER_ID; changed = true; }
  }
  if (garden?.seeds && Object.hasOwn(garden.seeds, LEGACY_RARE_FLOWER_ID)) {
    garden.seeds[RARE_FLOWER_ID] = (Number(garden.seeds[RARE_FLOWER_ID]) || 0) + (Number(garden.seeds[LEGACY_RARE_FLOWER_ID]) || 0);
    delete garden.seeds[LEGACY_RARE_FLOWER_ID];
    changed = true;
  }
  return changed;
}

/** Đổi thưởng hạt giống oke → rare-flower trong 1 doc sự kiện. */
export function migrateEventRareFlowerRefs(event) {
  let changed = false;
  for (const quest of event?.quests || []) {
    if (quest?.reward?.plantTypeId === LEGACY_RARE_FLOWER_ID) { quest.reward.plantTypeId = RARE_FLOWER_ID; changed = true; }
  }
  return changed;
}


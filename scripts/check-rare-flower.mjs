import assert from "node:assert";
import fs from "node:fs";
import { normalizeRareFlowerDoc, migrateGardenRareFlowerRefs, migrateEventRareFlowerRefs } from "../server/src/lib/rareFlowerLogic.js";

const doc = normalizeRareFlowerDoc({ id: "oke", name: "Hoa hiếm", icon: "Hiếm", harvestCoin: 200000 });
assert.equal(doc.id, "rare-flower");
assert.equal(doc.icon, "rare-flower");
assert.equal(doc.imageUrl, "plants/rare-flower.svg");
assert.equal(doc.harvestCoin, 200000, "giữ nguyên xu thu hoạch cũ");

const garden = { slots: [{ plant: { plantType: "oke", plantedAt: "x" } }, { plant: { plantType: "rose" } }], seeds: { oke: 2, "rare-flower": 1 } };
assert.equal(migrateGardenRareFlowerRefs(garden), true);
assert.equal(garden.slots[0].plant.plantType, "rare-flower");
assert.equal(garden.slots[1].plant.plantType, "rose");
assert.deepEqual(garden.seeds, { "rare-flower": 3 });
assert.equal(migrateGardenRareFlowerRefs(garden), false, "idempotent");

const event = { quests: [{ reward: { kind: "seed", plantTypeId: "oke" } }] };
assert.equal(migrateEventRareFlowerRefs(event), true);
assert.equal(event.quests[0].reward.plantTypeId, "rare-flower");

const svg = fs.readFileSync(new URL("../public/plants/rare-flower.svg", import.meta.url), "utf8");
assert.ok(!svg.includes("data:image"), "Hoa hiếm phải là SVG vector thật, không bọc WebP/PNG");
assert.ok((svg.match(/<path/g) || []).length >= 12, "Hoa hiếm vẽ bằng path vector");
assert.ok(svg.includes("<linearGradient") && svg.includes("<radialGradient"), "Hoa hiếm có gradient cánh/nhụy");
assert.ok(!svg.includes("<image"), "không nhúng ảnh raster trong SVG");
const icon = fs.readFileSync(new URL("../src/components/garden/PlantIcon.jsx", import.meta.url), "utf8");
assert.ok(icon.includes('case "rare-flower"'), "PlantIcon vẽ Hoa hiếm inline như cây khác");
assert.ok(!icon.includes("PLANT_IMAGES"), "không hiện Hoa hiếm qua thẻ img bọc ảnh");
assert.ok(icon.includes('oke: "rare-flower"'), "cache cũ oke/Hiếm vẫn hiện ảnh");
const svc = fs.readFileSync(new URL("../server/src/services/gardenService.js", import.meta.url), "utf8");
assert.ok(svc.includes('id: "rare-flower"'), "seed có Hoa hiếm id chuẩn");
assert.ok(!svc.includes('id: "oke"'), "không còn seed id oke");
console.log("check-rare-flower OK");

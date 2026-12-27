import assert from "node:assert";
import { INVENTORY_ITEMS as client } from "../src/lib/inventoryCatalog.js";
import { INVENTORY_ITEMS as server } from "../server/src/lib/inventoryCatalog.js";
assert.deepEqual(client, server);
assert.ok(client.length >= 18, "ít nhất 18 phụ kiện");
assert.equal(new Set(client.map(i=>i.id)).size, client.length);
for (const item of client) {
  assert.ok(item.name && item.desc && item.price >= 0 && item.icon && item.effect?.type, item.id);
  assert.ok(["garden","study","pet","special"].includes(item.category), item.id);
}
for (const id of ["basic_fertilizer","premium_fertilizer","water_pack","seed_basket","xp_tonic","streak_shield","spin_ticket","pet_snack"])
  assert.ok(client.some(i=>i.id===id), id);
console.log(`check-inventory-catalog PASS (${client.length} phụ kiện)`);

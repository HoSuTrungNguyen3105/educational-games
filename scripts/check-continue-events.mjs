import assert from "node:assert";
import fs from "node:fs";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const { buildSeasonalEventSeedDocs, ensureSeasonalEvents } = await import("../server/src/services/seasonalEventSeed.js");

const now = new Date("2026-12-29T06:00:00.000Z");
const docs = buildSeasonalEventSeedDocs(now);
assert.equal(docs.length, 3);
assert.ok(docs[0].startsAt < now.toISOString() && docs[0].endsAt > now.toISOString(), "1 mùa đang diễn ra");
assert.ok(docs[1].startsAt > now.toISOString() && docs[2].startsAt > docs[1].startsAt, "2 mùa sắp tới");
assert.equal(new Set(docs.map((d) => d.seedKey)).size, 3, "seedKey duy nhất để xoá sau");
assert.ok(docs.every((d) => d.seedSource && d.enabled && d.quests.length), "marker + quest thật");

// Idempotent: lần 1 tạo 3, lần 2 cờ chặn, không tạo trùng.
const store = { events: [], seed_flags: [] };
const fakeDb = { collection: (name) => ({
  findOne: async (q) => store[name].find((d) => d._id === q._id) || null,
  updateOne: async (q, u, opts) => {
    const key = q.seedKey ? "seedKey" : "_id";
    const found = store[name].find((d) => d[key] === q[key]);
    if (found) { Object.assign(found, u.$set || {}); return { upsertedCount: 0 }; }
    if (opts?.upsert) { store[name].push({ ...(u.$setOnInsert || {}), ...(u.$set || {}), [key]: q[key] }); return { upsertedCount: 1 }; }
    return { upsertedCount: 0 };
  },
}) };
assert.equal(await ensureSeasonalEvents(fakeDb, now), 3);
assert.equal(await ensureSeasonalEvents(fakeDb, now), 0);
assert.equal(store.events.length, 3);

const eventService = read("server/src/services/eventService.js");
assert.ok(eventService.includes('status: event.finalizedAt ? "finalized" : upcoming ? "upcoming"'), "status upcoming");
assert.ok(eventService.includes("if (!upcoming && completed && !row)"), "upcoming không trao thưởng sớm");
assert.ok(eventService.includes('.find({ enabled: true, endsAt: { $gte: now } })'), "active gồm sắp tới");
const hero = read("src/components/home/HomeHero.jsx");
assert.ok(hero.includes("lessons.map") && hero.includes("gq-continue__item"), "Học tiếp hiện danh sách bài");
assert.ok(hero.includes("hasRunningEvent"), "badge rail chỉ khi đang diễn ra");
const lessonService = read("server/src/services/lessonService.js");
assert.ok(lessonService.includes("lessons: picked") && lessonService.includes(".slice(0, 2)"), "API trả tối đa 2 bài");
console.log("check-continue-events: OK");

const cache = read("src/lib/homeCatalogCache.js");
assert.ok(cache.includes("listPublished({ perPage: 20 })") && cache.includes("continueEmpty"), "Học tiếp rỗng fallback bài published + bỏ cache rỗng");
assert.ok(!hero.includes('"Đã học"'), "Học tiếp không hiện box Đã học");
assert.ok(hero.includes('item.status !== "done"'), "panel lọc bài đã học khỏi cache cũ");
assert.ok(!lessonService.includes("recentDone"), "API continue không xếp bài đã học vào Học tiếp");
assert.ok(lessonService.includes("doing.length ? doing : todo"), "không có đang học thì đề xuất bài chưa học");
assert.ok(cache.includes('l.status !== "done"') && cache.includes("doingItems"), "fallback/cache client không hiện bài đã học");

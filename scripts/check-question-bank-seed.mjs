import assert from "node:assert";
import { buildQuestionBankSeedDocs, ensureQuestionBankSeed } from "../server/src/services/questionBankSeed.js";
const docs = buildQuestionBankSeedDocs(new Date("2026-12-29T00:00:00Z"));
assert.equal(docs.length, 1000);
const counts = {};
for (const d of docs) {
  counts[`${d.subject}-${d.grade}`] = (counts[`${d.subject}-${d.grade}`] || 0) + 1;
  assert.equal(d.options.length, 4);
  assert.equal(new Set(d.options.map((o) => o.content.toLowerCase())).size, 4, d.content);
  assert.ok(d.options.some((o) => o.id === d.correctAnswer));
  assert.ok(d.explanation && d.seedKey);
}
assert.equal(Object.keys(counts).length, 50);
assert.ok(Object.values(counts).every((n) => n === 20));
assert.equal(new Set(docs.map((d) => d.content.toLowerCase())).size, 1000);
// Seed một lần + chống trùng: chạy 2 lần chỉ tạo 1000, lần 2 cờ chặn.
const store = { question_banks: [], seed_flags: [] };
const fakeDb = { collection: (name) => ({
  findOne: async (q) => store[name].find((d) => d._id === q._id) || null,
  find: () => ({ toArray: async () => store[name] }),
  updateOne: async (q, u) => {
    const key = q.seedKey || q._id;
    const hit = store[name].find((d) => (d.seedKey || d._id) === key);
    if (hit) { Object.assign(hit, u.$set || {}); return { upsertedCount: 0 }; }
    store[name].push({ ...(u.$setOnInsert || u.$set), ...(q._id ? { _id: q._id } : {}) });
    return { upsertedCount: 1 };
  },
}) };
assert.equal(await ensureQuestionBankSeed(fakeDb), 1000);
assert.equal(await ensureQuestionBankSeed(fakeDb), 0);
assert.equal(store.question_banks.length, 1000);
console.log("check-question-bank-seed OK 1000 câu, 20/môn/lớp");

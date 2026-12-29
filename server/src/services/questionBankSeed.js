// Seed ngân hàng câu hỏi phổ biến lớp 1–5 (20 câu/môn/lớp).
// v1: Tiếng Việt, Tiếng Anh, Khoa học, Địa lí – Lịch sử.
// v2: Toán, Địa lý, Vật lý, Lịch sử, Ngữ văn, Sinh học (các môn còn
// thiếu trong ma trận). Câu tự soạn theo chương trình tiểu học, mỗi
// version seed ĐÚNG MỘT LẦN theo cờ seed_flags riêng; chống trùng bằng
// seedKey cố định + chữ ký nội dung/đáp án đúng với câu đã có. Admin
// xoá câu seed rồi không tự tạo lại. "Thầy cô ra đề" không seed.
import { QUESTION_BANK_SEED } from "./questionBankSeedData.js";
import { SEED_V2_MATH_GEO } from "./questionBankSeedDataV2-math-geo.js";
import { SEED_V2_PHYSICS_HISTORY } from "./questionBankSeedDataV2-physics-history.js";
import { SEED_V2_LITERATURE_BIOLOGY } from "./questionBankSeedDataV2-literature-biology.js";

export const QUESTION_BANK_SEED_VERSION = 2;
const ICONS = {
  viet: "📚", eng: "🔤", sci: "🔬", geo: "🗺️",
  "Toán": "🧮", "Địa lý": "🌍", "Vật lý": "⚙️",
  "Lịch sử": "🏛️", "Ngữ văn": "📖", "Sinh học": "🌱",
};
const SEED_VERSIONS = [
  { version: 1, data: QUESTION_BANK_SEED },
  { version: 2, data: { ...SEED_V2_MATH_GEO, ...SEED_V2_PHYSICS_HISTORY, ...SEED_V2_LITERATURE_BIOLOGY } },
];

function buildDocs(version, data, now) {
  const docs = [];
  for (const [subject, grades] of Object.entries(data)) {
    for (const [grade, rows] of Object.entries(grades)) {
      rows.forEach(([content, correct, w1, w2, w3, explanation, category], i) => {
        const texts = [correct, w1, w2, w3];
        const shift = i % 4;
        const rotated = texts.slice(shift).concat(texts.slice(0, shift));
        const options = rotated.map((text, j) => ({ id: `o${j + 1}`, content: text }));
        docs.push({
          id: `qseed-v${version}-${subject}-${grade}-${i + 1}`,
          seedKey: `question-bank-v${version}-${subject}-${grade}-${i + 1}`,
          seedSource: `question-bank-v${version}`,
          content, options,
          correctAnswer: options[rotated.indexOf(correct)].id,
          timeLimit: 20, points: 100,
          subject, category: category || "", tags: ["seed", `lop-${grade}`],
          difficulty: i < 8 ? "easy" : i < 16 ? "medium" : "hard",
          grade: Number(grade), icon: ICONS[subject] || "❓",
          explanation, lang: subject === "eng" ? "en-US" : "vi-VN",
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        });
      });
    }
  }
  return docs;
}

export function buildQuestionBankSeedDocs(now = new Date()) {
  return SEED_VERSIONS.flatMap(({ version, data }) => buildDocs(version, data, now));
}

const sig = (d) => {
  const correct = (d.options || []).find((o) => o.id === d.correctAnswer)?.content || "";
  return `${String(d.content || "").trim().toLowerCase()}|${String(correct).trim().toLowerCase()}`;
};

export async function ensureQuestionBankSeed(database, now = new Date()) {
  const coll = database.collection("question_banks");
  let totalCreated = 0;
  for (const { version, data } of SEED_VERSIONS) {
    const flagId = `question-bank-v${version}`;
    if (await database.collection("seed_flags").findOne({ _id: flagId })) continue;
    const existing = await coll.find({}, { projection: { content: 1, options: 1, correctAnswer: 1, seedKey: 1 } }).toArray();
    const seen = new Set(existing.map(sig));
    const seenKeys = new Set(existing.map((d) => d.seedKey).filter(Boolean));
    let created = 0;
    for (const doc of buildDocs(version, data, now)) {
      if (seenKeys.has(doc.seedKey) || seen.has(sig(doc))) continue;
      const result = await coll.updateOne({ seedKey: doc.seedKey }, { $setOnInsert: doc }, { upsert: true });
      if (result.upsertedCount) created += 1;
    }
    await database.collection("seed_flags").updateOne(
      { _id: flagId },
      { $set: { version, ranAt: now.toISOString(), created } },
      { upsert: true },
    );
    totalCreated += created;
  }
  return totalCreated;
}

// Seed ngân hàng câu hỏi phổ biến lớp 1–5 (20 câu/môn/lớp, 4 môn hiện có
// của ngân hàng: Tiếng Việt, Tiếng Anh, Khoa học, Địa lí – Lịch sử).
// Câu tự soạn theo chương trình tiểu học, seed ĐÚNG MỘT LẦN theo cờ
// seed_flags; chống trùng bằng seedKey cố định + chữ ký nội dung/đáp án
// đúng với câu đã có. Admin xoá câu seed rồi không tự tạo lại.
import { QUESTION_BANK_SEED } from "./questionBankSeedData.js";

export const QUESTION_BANK_SEED_VERSION = 1;
const SUBJECTS = { viet: "📚", eng: "🔤", sci: "🔬", geo: "🗺️" };

export function buildQuestionBankSeedDocs(now = new Date()) {
  const docs = [];
  for (const [subject, grades] of Object.entries(QUESTION_BANK_SEED)) {
    for (const [grade, rows] of Object.entries(grades)) {
      rows.forEach(([content, correct, w1, w2, w3, explanation, category], i) => {
        // Xoay vị trí đáp án đúng theo thứ tự để không dồn vào ô đầu.
        const texts = [correct, w1, w2, w3];
        const shift = i % 4;
        const rotated = texts.slice(shift).concat(texts.slice(0, shift));
        const options = rotated.map((text, j) => ({ id: `o${j + 1}`, content: text }));
        docs.push({
          id: `qseed-v1-${subject}-${grade}-${i + 1}`,
          seedKey: `question-bank-v1-${subject}-${grade}-${i + 1}`,
          seedSource: "question-bank-v1",
          content, options,
          correctAnswer: options[rotated.indexOf(correct)].id,
          timeLimit: 20, points: 100,
          subject, category: category || "", tags: ["seed", `lop-${grade}`],
          difficulty: i < 8 ? "easy" : i < 16 ? "medium" : "hard",
          grade: Number(grade), icon: SUBJECTS[subject] || "❓",
          explanation, lang: subject === "eng" ? "en-US" : "vi-VN",
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        });
      });
    }
  }
  return docs;
}

const sig = (d) => {
  const correct = (d.options || []).find((o) => o.id === d.correctAnswer)?.content || "";
  return `${String(d.content || "").trim().toLowerCase()}|${String(correct).trim().toLowerCase()}`;
};

export async function ensureQuestionBankSeed(database, now = new Date()) {
  const flagId = `question-bank-v${QUESTION_BANK_SEED_VERSION}`;
  if (await database.collection("seed_flags").findOne({ _id: flagId })) return 0;
  const coll = database.collection("question_banks");
  const existing = await coll.find({}, { projection: { content: 1, options: 1, correctAnswer: 1, seedKey: 1 } }).toArray();
  const seen = new Set(existing.map(sig));
  const seenKeys = new Set(existing.map((d) => d.seedKey).filter(Boolean));
  let created = 0;
  for (const doc of buildQuestionBankSeedDocs(now)) {
    if (seenKeys.has(doc.seedKey) || seen.has(sig(doc))) continue;
    const result = await coll.updateOne({ seedKey: doc.seedKey }, { $setOnInsert: doc }, { upsert: true });
    if (result.upsertedCount) created += 1;
  }
  await database.collection("seed_flags").updateOne(
    { _id: flagId },
    { $set: { version: QUESTION_BANK_SEED_VERSION, ranAt: now.toISOString(), created } },
    { upsert: true },
  );
  return created;
}

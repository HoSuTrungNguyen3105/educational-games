// check-ai-drafts.mjs — Harness validate THUẦN cho hàng duyệt nháp AI
// (services/aiDraftService.js): không cần Mongo, không gọi AI/n8n.
// Kiểm chứng: chuẩn hoá đầu vào generate, luật câu hỏi (đáp án duy
// nhất/điểm/số đáp án), chống trùng trong batch + trùng ngân hàng,
// bóc payload n8n theo kind.
// Chạy: node server/scripts/check-ai-drafts.mjs
import {
  normalizeGenerateInput,
  validateQuestion,
  validateQuestionBatch,
  questionSignature,
  extractSourcePayload,
} from "../src/services/aiDraftService.js";

let passed = 0;
let failed = 0;
function check(name, cond, extra = "") {
  if (cond) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${name}${extra ? ` — ${extra}` : ""}`);
  }
}
function throwsWith(name, fn, status) {
  try {
    fn();
    check(name, false, "không ném lỗi");
  } catch (e) {
    check(name, e.status === status, `status=${e.status} msg=${e.message}`);
  }
}

const META = { subject: "Toán", grade: 3, topic: "Phép cộng", difficulty: "easy" };
const goodQ = (content, correct, wrongs) => ({
  content,
  options: [correct, ...wrongs],
  correctAnswer: correct,
  points: 100,
  timeLimit: 20,
});

console.log("— normalizeGenerateInput —");
{
  const input = normalizeGenerateInput({ kind: "questions", subject: " Toán ", grade: "3", topic: "Phép cộng", difficulty: "hard", count: 99, source: "n8n" });
  check("chuẩn hoá kind/subject/grade/source", input.kind === "questions" && input.subject === "Toán" && input.grade === 3 && input.source === "n8n");
  check("count kẹp tối đa 20", input.count === 20);
  const dflt = normalizeGenerateInput({ kind: "game", subject: "Toán", grade: 4, topic: "Nhân chia" });
  check("mặc định difficulty=medium count=5 source=groq", dflt.difficulty === "medium" && dflt.count === 5 && dflt.source === "groq");
  throwsWith("kind lạ → 400", () => normalizeGenerateInput({ kind: "video", subject: "Toán", grade: 3, topic: "x" }), 400);
  throwsWith("thiếu subject → 400", () => normalizeGenerateInput({ kind: "questions", grade: 3, topic: "x" }), 400);
  throwsWith("thiếu topic → 400", () => normalizeGenerateInput({ kind: "questions", subject: "Toán", grade: 3 }), 400);
  throwsWith("lesson grade 6 → 400 (bài học chỉ lớp 1–5)", () => normalizeGenerateInput({ kind: "lesson", subject: "Toán", grade: 6, topic: "x" }), 400);
  check("questions grade 6 vẫn nhận (1–12)", normalizeGenerateInput({ kind: "questions", subject: "Toán", grade: 6, topic: "x" }).grade === 6);
}

console.log("— validateQuestion: đáp án duy nhất + điểm —");
{
  const ok = validateQuestion(goodQ("2 + 3 = ?", "5", ["4", "6", "7"]), META);
  check("câu hợp lệ (correctAnswer nguyên văn)", !!ok.question && ok.question.options.length === 4);
  check("correctAnswer trỏ đúng id đáp án 5",
    ok.question.options.find((o) => o.id === ok.question.correctAnswer)?.content === "5");
  check("gắn meta môn/lớp/chủ đề", ok.question.subject === "Toán" && ok.question.grade === 3 && ok.question.category === "Phép cộng");

  const byId = validateQuestion({
    content: "Thủ đô Việt Nam?",
    options: [{ id: "a1", content: "Hà Nội" }, { id: "a2", content: "Huế" }],
    correctAnswer: "a1",
  }, META);
  check("correctAnswer theo id đáp án", !!byId.question
    && byId.question.options.find((o) => o.id === byId.question.correctAnswer)?.content === "Hà Nội");
  check("thiếu points → mặc định 100", byId.question.points === 100);

  const byFlag = validateQuestion({
    content: "1 + 1 = ?",
    options: [{ content: "2", isCorrect: true }, { content: "3" }, { content: "4" }],
  }, META);
  check("cờ isCorrect (shape n8n)", !!byFlag.question
    && byFlag.question.options.find((o) => o.id === byFlag.question.correctAnswer)?.content === "2");

  const twoFlags = validateQuestion({
    content: "1 + 1 = ?",
    options: [{ content: "2", isCorrect: true }, { content: "3", correct: true }, { content: "4" }],
  }, META);
  check("hai đáp án đúng → loại", !!twoFlags.errors?.some((e) => e.includes("nhiều hơn một")));

  const noCorrect = validateQuestion({ content: "2 + 2 = ?", options: ["3", "4", "5", "6"] }, META);
  check("không có đáp án đúng → loại", !!noCorrect.errors?.length);

  const wrongCorrect = validateQuestion(
    { content: "2 + 2 = ?", options: ["3", "4", "5", "6"], correctAnswer: "9" }, META);
  check("đáp án đúng không khớp đáp án nào → loại", !!wrongCorrect.errors?.some((e) => e.includes("không khớp")));

  const dupOptions = validateQuestion(goodQ("2 + 2 = ?", "4", ["4 ", "5", "6"]), META);
  check("đáp án trùng nhau → loại", !!dupOptions.errors?.some((e) => e.includes("trùng nhau")));

  const fiveOptions = validateQuestion(goodQ("2 + 2 = ?", "4", ["3", "5", "6", "7"]), META);
  check("5 đáp án → loại (ngân hàng tối đa 4)", !!fiveOptions.errors?.some((e) => e.includes("2–4")));

  const badPoints = validateQuestion({ ...goodQ("2 + 2 = ?", "4", ["3", "5", "6"]), points: 0 }, META);
  check("điểm 0 → loại", !!badPoints.errors?.some((e) => e.includes("Điểm")));
  const hugePoints = validateQuestion({ ...goodQ("2 + 2 = ?", "4", ["3", "5", "6"]), points: 5000 }, META);
  check("điểm 5000 → loại", !!hugePoints.errors?.some((e) => e.includes("Điểm")));

  const empty = validateQuestion({ content: "  ", options: ["1", "2"], correctAnswer: "1" }, META);
  check("thiếu nội dung → loại", !!empty.errors?.some((e) => e.includes("nội dung")));
}

console.log("— validateQuestionBatch: trùng batch + trùng ngân hàng —");
{
  const bankDoc = {
    content: "5 + 5 = ?",
    options: [{ id: "b1", content: "10" }, { id: "b2", content: "11" }],
    correctAnswer: "b1",
  };
  const batch = [
    goodQ("2 + 3 = ?", "5", ["4", "6", "7"]),
    goodQ("2+3 = ?", "5", ["4", "6", "8"]), // khác khoảng trắng nhưng cùng chữ ký? "2+3" ≠ "2 + 3"
    goodQ("2  +  3 = ?", "5", ["4", "6", "9"]), // gập khoảng trắng → trùng câu 1
    goodQ("5 + 5 = ?", "10", ["9", "11", "12"]), // trùng ngân hàng
    { content: "Câu hỏng", options: ["1", "2", "3", "4"] }, // không đáp án đúng
    goodQ("7 - 2 = ?", "5", ["4", "6", "3"]),
  ];
  const r = validateQuestionBatch(batch, {
    existingSignatures: new Set([questionSignature(bankDoc)]),
    meta: META,
  });
  check("giữ 3 câu đạt (1, 2, 6)", r.valid.length === 3, `valid=${r.valid.length}`);
  check("loại 3 câu", r.rejected.length === 3, `rejected=${r.rejected.length}`);
  check("đếm trùng trong batch = 1", r.duplicatesInBatch === 1);
  check("đếm trùng ngân hàng = 1", r.duplicatesInBank === 1);
  check("câu trùng ngân hàng ghi rõ lý do",
    r.rejected.some((x) => x.errors.some((e) => e.includes("ngân hàng"))));
  check("warnings tổng hợp cho UI", r.warnings.length >= 2);
  check("id câu/đáp án đều duy nhất",
    new Set(r.valid.map((q) => q.id)).size === r.valid.length
    && r.valid.every((q) => new Set(q.options.map((o) => o.id)).size === q.options.length));

  const emptyBatch = validateQuestionBatch([], { meta: META });
  check("batch rỗng → valid rỗng, không lỗi", emptyBatch.valid.length === 0 && emptyBatch.rejected.length === 0);
  const notArray = validateQuestionBatch(null, { meta: META });
  check("batch không phải mảng → valid rỗng", notArray.valid.length === 0);
}

console.log("— extractSourcePayload: shape n8n/Groq —");
{
  check("lesson {lesson}", !!extractSourcePayload("lesson", { lesson: { title: "x", pages: [] } })?.lesson);
  check("lesson trần có pages", !!extractSourcePayload("lesson", { title: "x", pages: [] })?.lesson);
  check("lesson bọc {data}", !!extractSourcePayload("lesson", { data: { lesson: { pages: [] } } })?.lesson);
  check("lesson sai shape → null", extractSourcePayload("lesson", { questions: [] }) === null);
  check("questions mảng trần", extractSourcePayload("questions", [{ content: "a" }])?.questions.length === 1);
  check("questions {questions}", extractSourcePayload("questions", { questions: [1, 2] })?.questions.length === 2);
  check("game {game:{questions}}", extractSourcePayload("game", { game: { name: "G", questions: [1] } })?.questions.length === 1);
  check("game chỉ {questions} vẫn nhận", extractSourcePayload("game", { questions: [1, 2, 3] })?.questions.length === 3);
  check("game sai shape → null", extractSourcePayload("game", { hello: 1 }) === null);
}

console.log(`\n${passed} đạt, ${failed} hỏng`);
process.exit(failed ? 1 : 0);

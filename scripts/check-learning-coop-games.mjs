// Chuẩn game học tập + coop: mọi game đóng gói phải báo ready/game-over,
// có phản hồi giải thích + chơi lại; coop thêm game-move/opponent-move/
// multiplayer-start. Loader chuẩn hoá kết quả + chống game-over trùng.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { normalizeGameResult, normalizeGameProgress } from "../src/games/_shared/gameResult.js";

const root = new URL("..", import.meta.url).pathname;
const fail = [];
const gamesIn = (dir) => readdirSync(join(root, dir), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(root, dir, d.name))
    .filter((f) => /^[A-Z].*\.html$/.test(f))
    .map((f) => join(dir, d.name, f)));

const learning = gamesIn("src/games/learning");
const coop = gamesIn("src/games/coop");
if (learning.length < 10) fail.push(`learning games=${learning.length}`);
if (coop.length < 25) fail.push(`coop games=${coop.length}`);

for (const rel of [...learning, ...coop]) {
  const html = readFileSync(join(root, rel), "utf8");
  for (const needle of ["postToParent('ready'", "postToParent('game-over'"]) {
    if (!html.includes(needle)) fail.push(`${rel} thiếu ${needle}`);
  }
  if (!/explain|why|feedback|toast|giải thích/i.test(html)) fail.push(`${rel} thiếu phản hồi giải thích`);
  if (!/chơi lại|replay/i.test(html)) fail.push(`${rel} thiếu chơi lại`);
}
for (const rel of coop) {
  const html = readFileSync(join(root, rel), "utf8");
  for (const needle of ["postToParent('game-move'", "opponent-move"]) {
    if (!html.includes(needle)) fail.push(`${rel} thiếu ${needle}`);
  }
  if (!html.includes("multiplayer-start") && !html.includes("invite-accepted")) {
    fail.push(`${rel} thiếu multiplayer-start/invite-accepted`);
  }
}

const r = normalizeGameResult({ score: -5, correct: 99, totalQuestions: 10, timeUsed: -1, coinReward: 99999 });
if (r.score !== 0 || r.correct !== 10 || r.coinReward !== 0 || r.accuracy !== 100 || r.stars !== 3) fail.push("normalize clamp sai");
if (normalizeGameResult({ score: 5000 }).coinReward !== 100) fail.push("trần xu sai");
if (normalizeGameProgress({ answered: 3, totalQuestions: 10 }) !== 0.3) fail.push("progress sai");

const loader = readFileSync(join(root, "src/games/_shared/HtmlGameLoader.jsx"), "utf8");
for (const needle of ["finishedPlayRef", "normalizeGameResult", "game-progress"]) {
  if (!loader.includes(needle)) fail.push(`loader thiếu ${needle}`);
}
const bridge = readFileSync(join(root, "src/games/_shared/injectAnswerBridge.js"), "utf8");
if (!bridge.includes("window.EG_GAME")) fail.push("bridge thiếu EG_GAME");

if (fail.length) { console.error(fail.join("\n")); process.exit(1); }
console.log(`check-learning-coop-games OK learning=${learning.length} coop=${coop.length}`);
// Câu hỏi API: StudentApp nạp cả game custom, bridge EG_QUESTIONS chấm
// server, learning + QuizCoop dùng câu API khi admin đã cấu hình.
const studentApp = readFileSync(join(root, "src/pages/student/StudentApp.jsx"), "utf8");
if (studentApp.includes('gameMode === "custom") { setQuestions([])')) fail.push("StudentApp còn bỏ qua API câu hỏi game custom");
if (!bridge.includes("EG_QUESTIONS") || !bridge.includes("check-answer")) fail.push("bridge thiếu EG_QUESTIONS/check-answer");
const loader2 = loader;
if (!loader2.includes("check-answer-result")) fail.push("loader thiếu check-answer-result");
for (const rel of learning) {
  const html = readFileSync(join(root, rel), "utf8");
  if (!html.includes("EG_QUESTIONS.rounds")) fail.push(`${rel} chưa dùng câu API`);
}
const quizCoop = readFileSync(join(root, "src/games/coop/quiz-coop/QuizCoop.html"), "utf8");
if (!quizCoop.includes("EG_QUESTIONS.rounds")) fail.push("QuizCoop chưa dùng câu API");
const qAdmin = readFileSync(join(root, "src/pages/teacher/QuestionManagement.jsx"), "utf8");
if (!qAdmin.includes("explanation")) fail.push("admin câu hỏi thiếu explanation");
if (fail.length) { console.error(fail.join("\n")); process.exit(1); }
console.log("check-game-questions-api OK");

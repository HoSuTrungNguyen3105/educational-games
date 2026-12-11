/**
 * Registry 4 game coop HTML đóng gói cùng frontend.
 *
 * Template trong DB (seed ở server/src/services/coopGameSeed.js) mang
 * `fileName: "coop/<slug>.html"` và playMode "coop"; GamePlayRouter tra
 * fileName ở đây để lấy HTML nhúng sẵn thay vì tải htmlUrl — một nguồn
 * duy nhất là chính các file .html trong thư mục này, sửa game là sửa
 * đúng một chỗ, không có bản copy trôi lệch.
 */
import mathCoopHtml from "./math-coop/MathCoop.html?raw";
import memoryTeamHtml from "./memory-team/MemoryTeam.html?raw";
import noiTuCoopHtml from "./noi-tu-coop/NoiTuCoop.html?raw";
import quizCoopHtml from "./quiz-coop/QuizCoop.html?raw";

const COOP_HTML_BY_FILE = {
  "coop/math-coop.html": mathCoopHtml,
  "coop/memory-team.html": memoryTeamHtml,
  "coop/noi-tu-coop.html": noiTuCoopHtml,
  "coop/quiz-coop.html": quizCoopHtml,
};

/** HTML của game coop theo fileName của template, hoặc null nếu không phải. */
export function coopHtmlForTemplate(tpl) {
  if (!tpl?.fileName) return null;
  return COOP_HTML_BY_FILE[tpl.fileName] || null;
}

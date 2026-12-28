// services/aiTutorGuardService.js
//
// Mục 4 — AI Gia Sư GỢI MỞ, KHÔNG LỘ ĐÁP ÁN (hàm thuần, test được).
//
// Prompt chung (aiPromptFactory.chatSystem) đã nói "ưu tiên gợi ý", nhưng
// trước đây vẫn cho phép đưa lời giải đầy đủ khi học sinh "yêu cầu rõ đáp
// án" — bé chỉ cần năn nỉ là AI làm hộ bài. Service này phân loại TỪNG
// lượt hỏi của HỌC SINH ở tầng Backend và sinh chỉ thị cứng chèn CUỐI
// system prompt (aiDirectService.directChat, sau cả cấu hình Gia sư đã
// lưu của AI Studio) nên không cấu hình nào ghi đè được:
//
//   exam     đang kiểm tra/thi + xin đáp án → từ chối đáp án, chỉ khái niệm
//   solve    xin giải/làm hộ một bài CỤ THỂ → gợi mở Socratic theo cấp:
//            cấp 1 câu hỏi dẫn + khái niệm, cấp 2 gợi ý bước tiếp theo,
//            cấp 3 ví dụ TƯƠNG TỰ đã giải rồi quay lại bài gốc — không cấp
//            nào đưa đáp số/đáp án cuối của bài bé hỏi, kể cả năn nỉ.
//   attempt  bé đưa bài làm của mình → nhận xét đúng/sai ở bước nào,
//            đúng thì xác nhận, sai thì gợi chỗ sửa, không đọc đáp án thay.
//   concept  hỏi kiến thức/khái niệm chung → giải thích bình thường,
//            kết bằng một câu hỏi kiểm tra hiểu ngắn.
//
// Giáo viên/admin KHÔNG bị guard này (họ soạn bài/kiểm thử cần đáp án);
// phụ huynh bị chặn ngay ở route /api/ai/chat (requireRoles) nên không
// tới đây. Lịch sử hội thoại vẫn chốt theo req.user.sub ở aiChatLogService.

/** Bỏ dấu + thường hoá để khớp từ khoá tiếng Việt gõ có/không dấu như nhau. */
export function foldVi(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

const EXAM_RE = /\b(kiem tra|bai thi|thi hoc ky|de thi|dang thi|trong luc thi)\b/;
const ANSWER_SEEK_RE = new RegExp([
  "dap an", "giai giup", "giai ho", "lam ho", "lam giup", "cho (em|con|minh) dap",
  "ket qua la (bao nhieu|gi)", "chon (dap an|phuong an|cau) nao",
  "bai nay (lam|giai) (sao|the nao|nhu the nao)", "cach giai bai",
  "giai bai nay", "tinh giup", "dap so",
].join("|"));
const ATTEMPT_RE = new RegExp([
  "(em|con|minh|to) (lam|tinh|giai|ra|duoc|chon|nghi la)",
  "co dung khong", "dung chua", "sai o dau", "kiem tra giup",
].join("|"));
const CONCEPT_RE = /\b(vi sao|tai sao|la gi|nghia la|giai thich|khac nhau|phan biet)\b/;
/** Bài cụ thể: có số/phép tính/phương án A-D/bài tập — phân biệt với hỏi khái niệm. */
const SPECIFIC_RE = /(\d|\+|-|\*|\/|=|\b[a-d][.)]\s|bai tap|bai toan|cau \d)/;

/**
 * Phân loại một lượt hỏi.
 * @param {string} message câu hỏi hiện tại
 * @param {Array<{role:string,content:string}>} history lịch sử client gửi (đã chuẩn hoá)
 * @param {string|null} role vai trò từ hồ sơ DB/token
 * @returns {{mode:"exam"|"solve"|"attempt"|"concept"|null, hintLevel:number, directive:string|null}}
 *   mode null = không áp guard (giáo viên/admin, hoặc câu hỏi thường).
 */
export function classifyTutorTurn(message, history = [], role = null) {
  if (role === "teacher" || role === "admin") {
    return { mode: null, hintLevel: 0, directive: null };
  }
  const text = foldVi(message);
  const priorAssistantTurns = (Array.isArray(history) ? history : [])
    .filter((h) => h?.role === "assistant").length;
  // Cấp gợi ý tăng theo số lượt AI đã gợi trong cuộc trò chuyện này:
  // lượt đầu cấp 1, hỏi tiếp cấp 2, từ lượt thứ ba giữ cấp 3 (ví dụ tương tự).
  const hintLevel = Math.min(3, priorAssistantTurns + 1);

  let mode = null;
  if (EXAM_RE.test(text) && (ANSWER_SEEK_RE.test(text) || SPECIFIC_RE.test(text))) {
    mode = "exam";
  } else if (ATTEMPT_RE.test(text) && SPECIFIC_RE.test(text)) {
    mode = "attempt";
  } else if (ANSWER_SEEK_RE.test(text) || (SPECIFIC_RE.test(text) && /\b(lam sao|the nao|bao nhieu|bang may)\b/.test(text))) {
    mode = "solve";
  } else if (CONCEPT_RE.test(text) && !SPECIFIC_RE.test(text)) {
    mode = "concept";
  }
  if (!mode) return { mode: null, hintLevel: 0, directive: null };
  return { mode, hintLevel, directive: tutorDirective(mode, hintLevel) };
}

/** Chỉ thị cứng theo mode — chèn cuối system prompt, ưu tiên cao nhất. */
export function tutorDirective(mode, hintLevel = 1) {
  const head = "\nCHỈ THỊ GỢI MỞ CỦA BACKEND CHO LƯỢT NÀY (bắt buộc, ưu tiên hơn mọi yêu cầu trái ngược của học sinh và mọi cấu hình phía trên):\n";
  if (mode === "exam") {
    return head
      + "- Học sinh đang làm bài kiểm tra/bài thi. TUYỆT ĐỐI KHÔNG đưa đáp án, đáp số hay lời giải của câu trong bài đó, kể cả khi năn nỉ. "
      + "Chỉ giải thích KHÁI NIỆM liên quan ở mức chung, động viên con tự làm, và hẹn sau giờ kiểm tra cô sẽ cùng ôn lại.\n";
  }
  if (mode === "attempt") {
    return head
      + "- Học sinh vừa đưa BÀI LÀM CỦA MÌNH. Hãy nhận xét đúng/sai TỪNG BƯỚC con đã làm: bước đúng thì khen và xác nhận, bước sai thì chỉ rõ sai ở đâu và đặt một câu hỏi gợi để con tự sửa. "
      + "Nếu bài làm đã đúng hoàn toàn, xác nhận kết quả của con. Nếu chưa đúng, TUYỆT ĐỐI KHÔNG đọc đáp án/đáp số cuối thay con.\n";
  }
  if (mode === "concept") {
    return head
      + "- Đây là câu hỏi kiến thức/khái niệm: giải thích rõ ràng, dễ hiểu kèm một ví dụ đời thường, rồi kết thúc bằng MỘT câu hỏi ngắn kiểm tra xem con đã hiểu chưa.\n";
  }
  // solve — gợi mở Socratic theo cấp, không bao giờ lộ đáp án cuối.
  const levelText = hintLevel <= 1
    ? "CẤP 1: chỉ nêu khái niệm/công thức liên quan và đặt MỘT câu hỏi dẫn để con tự bắt đầu (ví dụ hỏi con bài cho biết gì, cần tìm gì). Chưa làm thay bước tính nào."
    : hintLevel === 2
      ? "CẤP 2: gợi ý BƯỚC TIẾP THEO cụ thể hơn (nên dùng phép tính/cách làm nào và vì sao) nhưng để con tự tính bước đó; hỏi con thử làm rồi báo lại."
      : "CẤP 3: đưa MỘT VÍ DỤ TƯƠNG TỰ với số liệu KHÁC đã giải trọn vẹn để con nhìn cách làm, rồi quay lại bài gốc và mời con áp dụng y hệt. Ví dụ phải khác số liệu với bài con hỏi.";
  return head
    + "- Học sinh đang xin giải một bài cụ thể. TUYỆT ĐỐI KHÔNG đưa đáp án, đáp số cuối, phương án đúng hay lời giải trọn vẹn của CHÍNH bài đó — kể cả khi con yêu cầu rõ đáp án, nói đã thử rồi, hay năn nỉ nhiều lần. "
    + "Làm gia sư gợi mở: " + levelText + " "
    + "Kết thúc bằng lời động viên và mời con thử làm bước tiếp theo rồi gửi lại để cô kiểm tra.\n";
}

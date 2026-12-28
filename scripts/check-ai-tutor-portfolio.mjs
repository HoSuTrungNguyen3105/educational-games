// Kiểm chứng mục 4 (AI Gia Sư gợi mở không lộ đáp án/lịch sử đúng quyền)
// + mục 8 (portfolio bé/comment). Chạy: node scripts/check-ai-tutor-portfolio.mjs
import assert from "node:assert";
import fs from "node:fs";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/eduplay-check";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// ── 1. Guard gợi mở: phân loại lượt hỏi của học sinh ──
const { classifyTutorTurn, foldVi } = await import("../server/src/services/aiTutorGuardService.js");
assert.equal(foldVi("Đáp án"), "dap an");

// Xin đáp án bài cụ thể → solve, cấp 1, chỉ thị cấm lộ đáp án cuối.
let g = classifyTutorTurn("Cô ơi cho em đáp án bài 24 : 6 = ? đi", [], "student");
assert.equal(g.mode, "solve"); assert.equal(g.hintLevel, 1);
assert.match(g.directive, /KHÔNG đưa đáp án/);
assert.match(g.directive, /CẤP 1/);
// Năn nỉ sau 2 lượt gợi → cấp 3 ví dụ tương tự, vẫn cấm đáp án bài gốc.
g = classifyTutorTurn("em xin đáp án luôn đi mà", [
  { role: "user", content: "24:6" }, { role: "assistant", content: "gợi ý 1" },
  { role: "user", content: "nữa đi" }, { role: "assistant", content: "gợi ý 2" },
], "student");
assert.equal(g.mode, "solve"); assert.equal(g.hintLevel, 3);
assert.match(g.directive, /VÍ DỤ TƯƠNG TỰ/);
// Gõ không dấu vẫn bắt được.
assert.equal(classifyTutorTurn("giai giup em bai nay 15 + 27", [], "student").mode, "solve");
// Đang kiểm tra + xin đáp án → exam.
g = classifyTutorTurn("Em đang kiểm tra, câu 3 đáp án là gì ạ?", [], "student");
assert.equal(g.mode, "exam"); assert.match(g.directive, /bài kiểm tra/);
// Bé đưa bài làm → attempt (nhận xét từng bước, không đọc đáp án thay).
g = classifyTutorTurn("Mình làm ra 24 : 6 = 3, có đúng không?", [], "student");
assert.equal(g.mode, "attempt"); assert.match(g.directive, /TỪNG BƯỚC/);
// Hỏi khái niệm chung → concept, được giải thích.
assert.equal(classifyTutorTurn("Vì sao bầu trời có màu xanh?", [], "student").mode, "concept");
// Giáo viên/admin không bị guard (soạn bài/kiểm thử cần đáp án).
assert.equal(classifyTutorTurn("Cho đáp án bài 24:6", [], "teacher").mode, null);
assert.equal(classifyTutorTurn("Cho đáp án bài 24:6", [], "admin").directive, null);

// ── 2. Prompt chung không còn cho phép lời giải đầy đủ khi năn nỉ ──
const factory = read("server/src/services/aiPromptFactory.js");
assert.match(factory, /GIA SƯ GỢI MỞ, KHÔNG LỘ ĐÁP ÁN/);
assert.doesNotMatch(factory, /yêu cầu rõ đáp án\/lời giải, cung cấp lời giải đầy đủ/);
// Guard chèn cuối system prompt ở cả hai nhánh gọi model của directChat.
const direct = read("server/src/services/aiDirectService.js");
assert.equal((direct.match(/tutorGuard\.directive/g) || []).length >= 2, true);
assert.match(direct, /tutorMode: tutorGuard\.mode/);

// ── 3. Lịch sử đúng quyền: phụ huynh bị chặn, lịch sử chỉ của chính mình ──
const aiRoute = read("server/src/routes/ai.js");
for (const ep of ['"/chat"', '"/explain"', '"/conversations"', '"/conversations/:id"']) {
  const line = aiRoute.split("\n").find((l) => l.includes(`router.`) && l.includes(ep));
  assert.ok(line && line.includes('requireRoles("student", "teacher", "admin")'), ep);
}
const chatLog = read("server/src/services/aiChatLogService.js");
assert.match(chatLog, /ownFilter = \(userId\)/); // gom lịch sử theo đúng userId token

// ── 4. Portfolio: chuẩn hoá đầu vào (hàm thuần của service) ──
const pf = await import("../server/src/services/portfolioLogic.js");
assert.equal(pf.safeHttpUrl("https://example.com/a.png"), "https://example.com/a.png");
assert.equal(pf.safeHttpUrl("javascript:alert(1)"), null);
assert.equal(pf.safeHttpUrl("data:text/html,x"), null);
assert.deepEqual(pf.normalizeEntryInput({ title: " Tranh của em ", kind: "art", linkUrl: "javascript:x" }), {
  title: "Tranh của em", description: "", kind: "art", linkUrl: null, imageUrl: null,
});
assert.throws(() => pf.normalizeEntryInput({ title: "  " }), /bắt buộc/);
assert.equal(pf.normalizeEntryInput({ title: "x", kind: "hack" }).kind, "work");
assert.deepEqual(pf.normalizeCommentInput({ body: " Giỏi lắm! ", entryKey: "custom:pf1" }),
  { body: "Giỏi lắm!", entryKey: "custom:pf1" });
assert.throws(() => pf.normalizeCommentInput({ body: "" }), /bắt buộc/);
assert.deepEqual(pf.normalizeKeyList(["a", "a", " b ", 3, ""]), ["a", "b"]);

// ── 5. Portfolio: chốt quyền + nối route/trang ──
const pfService = read("server/src/services/portfolioService.js");
assert.match(pfService, /isLinked\(me, student\.id\)/);            // phụ huynh chỉ con đã liên kết
assert.match(pfService, /teacherCanManageStudent\(user, student\.id\)/); // giáo viên chỉ lớp mình
assert.match(pfService, /user\?\.role === "student" && me === String\(student\.id\)/);
assert.match(read("server/src/app.js"), /app\.use\("\/api\/portfolio", portfolioRouter\)/);
assert.match(read("server/src/middleware/permission.js"), /\\\/portfolio/);
assert.match(read("src/lib/router.js"), /pattern: "\/portfolio\/:studentId"/);
assert.match(read("src/App.jsx"), /PortfolioPage/);
const pfRoute = read("server/src/routes/portfolio.js");
assert.match(pfRoute, /\/me\/entries\/bulk/);   // xoá một request { ids }
assert.match(pfRoute, /\/comments\/bulk/);
assert.match(pfRoute, /\/students\/:studentId\/comments/);

console.log("check-ai-tutor-portfolio: OK");

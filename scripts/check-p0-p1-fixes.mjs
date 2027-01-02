import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8");
let n = 0;
const ok = (cond, msg) => { if (!cond) { console.error("FAIL", msg); process.exit(1); } n++; };

// P0 Document Studio AI thật, không nội dung mẫu
const editor = read("src/pages/teacher/DocumentStudioEditor.jsx");
ok(editor.includes("generateDocument"), "editor gọi generateDocument");
ok(!editor.includes("TODO: Gọi API AI") && !editor.includes("Tạm thời: tạo nội dung mẫu"), "bỏ nội dung mẫu giả lập");
ok(read("server/src/routes/ai.js").includes('"/generate-document"'), "route generate-document");
ok(read("server/src/services/aiDirectService.js").includes("directGenerateDocument"), "directGenerateDocument");
ok(read("src/services/aiApi.js").includes("/api/ai/generate-document"), "client generateDocument");

// P0 Sổ ghi chú đồng bộ tài khoản
ok(read("server/src/routes/notes.js").includes('router.get("/me"'), "GET /notes/me");
ok(read("server/src/routes/notes.js").includes('router.put("/me"'), "PUT /notes/me");
ok(read("server/src/app.js").includes('app.use("/api/notes", notesRouter)'), "mount notes");
const notesPage = read("src/pages/NotesPage.jsx");
ok(notesPage.includes('apiFetch("/notes/me"') && notesPage.includes("mergeNotes"), "NotesPage merge + sync");

// P1 generatedPassword plaintext
const auth = read("server/src/services/authService.js");
ok(!/generatedPassword:\s*(generated|pwd)\b/.test(auth), "không lưu generatedPassword plaintext");
ok(auth.includes("passwordGenerated: true") && auth.includes('$unset: { generatedPassword: "" }'), "cờ passwordGenerated + unset cũ");
ok(auth.includes("updateMany(") && auth.includes("generatedPassword: { $exists: true }"), "dọn plaintext cũ trong DB");

// P1 mã lỗi trùng username/email
ok(auth.includes('"USERNAME_TAKEN"') && auth.includes('"EMAIL_TAKEN"'), "mã USERNAME_TAKEN/EMAIL_TAKEN");
ok(read("server/src/routes/auth.js").includes("errorCode: e.errorCode"), "register trả errorCode");
ok(read("server/src/app.js").includes("err.errorCode"), "global handler trả errorCode");
ok(read("server/src/services/parentService.js").includes("USERNAME_TAKEN"), "parentService mã lỗi");

// P1 window.confirm cờ tỷ phú
for (const f of ["src/games/arcade/co-ty-phu/CoTyPhu.html", "src/games/arcade/co-ty-phu/CoTyPhu_nangcap.html"]) {
  const s = read(f);
  ok(!s.includes("window.confirm") && !/[^_]confirm\(/.test(s), `${f} không window.confirm`);
  ok(s.includes("askConfirmGame") && s.includes("m.type === 'confirm'"), `${f} modal confirm trong game`);
}

console.log(`check-p0-p1-fixes OK ${n}`);

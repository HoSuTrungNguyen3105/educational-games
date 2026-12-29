// Kiểm chứng mục 9: mã QR lớp/phụ huynh có hạn + chống thử + nhập Excel
// xem trước. Logic thuần chạy trực tiếp; phần nối dây (route/menu/API)
// kiểm tĩnh trên source như các check-*.mjs khác.
import assert from "node:assert";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const {
  generateAccessCode, normalizeAccessCode, isAccessCodeShape, hashAccessCode,
  normalizeCodeOptions, accessCodeStatus, AttemptLimiter,
  classifyImportRows, summarizeImport, usernameBase,
} = await import("../server/src/services/classAccessLogic.js");

// ── 1. Sinh/chuẩn hoá mã ──
for (let i = 0; i < 200; i++) {
  const code = generateAccessCode();
  assert.match(code, /^[2-9A-HJ-KM-NP-Z]{4}-[2-9A-HJ-KM-NP-Z]{4}-[2-9A-HJ-KM-NP-Z]{2}$/, code);
  assert.ok(isAccessCodeShape(code));
  assert.ok(isAccessCodeShape(code.toLowerCase().replace(/-/g, " ")), "gõ thường/cách vẫn nhận");
}
assert.equal(normalizeAccessCode(" ab-cd 12 "), "ABCD12");
assert.ok(!isAccessCodeShape("123456"), "mã 6 số cũ không phải mã QR");
assert.ok(!isAccessCodeShape("OOOO-OOOO-OO"), "ký tự dễ nhầm bị loại khỏi bảng mã");
assert.equal(hashAccessCode("ABCD-EFGH-JK"), hashAccessCode("abcdefghjk"));
assert.notEqual(hashAccessCode("ABCD-EFGH-JK"), hashAccessCode("ABCD-EFGH-JM"));

// ── 2. Hạn dùng + lượt dùng có trần theo loại ──
assert.deepEqual(normalizeCodeOptions("class", {}), { expiresInHours: 168, maxUses: 50 });
assert.deepEqual(normalizeCodeOptions("parent", {}), { expiresInHours: 72, maxUses: 2 });
assert.deepEqual(normalizeCodeOptions("parent", { expiresInHours: 99999, maxUses: 999 }),
  { expiresInHours: 336, maxUses: 5 });
assert.deepEqual(normalizeCodeOptions("class", { expiresInHours: 0, maxUses: -3 }),
  { expiresInHours: 1, maxUses: 1 });
const now = Date.now();
const base = { revokedAt: null, expiresAt: new Date(now + 3600e3).toISOString(), usedCount: 0, maxUses: 2 };
assert.equal(accessCodeStatus(base, now), "active");
assert.equal(accessCodeStatus({ ...base, expiresAt: new Date(now - 1).toISOString() }, now), "expired");
assert.equal(accessCodeStatus({ ...base, revokedAt: new Date(now).toISOString() }, now), "revoked");
assert.equal(accessCodeStatus({ ...base, usedCount: 2 }, now), "exhausted");

// ── 3. Chống thử mã ──
const limiter = new AttemptLimiter({ maxFails: 3, windowMs: 60_000, lockMs: 120_000 });
assert.equal(limiter.retryAfterSec("k", now), null);
limiter.recordFailure("k", now);
limiter.recordFailure("k", now);
assert.equal(limiter.retryAfterSec("k", now), null, "chưa đủ số lần sai thì chưa khoá");
limiter.recordFailure("k", now);
assert.ok(limiter.retryAfterSec("k", now) > 0, "sai đủ lần thì khoá tạm");
assert.equal(limiter.retryAfterSec("k", now + 121_000), null, "hết thời gian khoá thì mở");
limiter.recordFailure("k2", now);
limiter.recordSuccess("k2");
assert.equal(limiter.retryAfterSec("k2", now), null);

// ── 4. Phân loại dòng nhập Excel ──
assert.equal(usernameBase("Nguyễn Văn An"), "annv");
const classesByKey = new Map([
  ["2a5", { id: "cls-1", name: "2A5", code: "2A5", allowed: true }],
  ["3n2", { id: "cls-2", name: "3N2", code: "3N2", allowed: false }],
]);
const ctx = {
  actorRole: "teacher",
  existingUsernames: new Set(["annv", "taken"]),
  existingEmails: new Set(["used@example.com"]),
  existingStudentKeys: new Set(["tran thi binh|cls-1"]),
  classesByKey,
  defaultClass: { id: "cls-1", name: "2A5", code: "2A5", allowed: true },
  defaultPassword: "123456",
};
const rows = classifyImportRows([
  { name: "Nguyễn Văn An", classCode: "2A5", gender: "Nam" },                 // ok, username tự sinh annv2
  { name: "Trần Thị Bình", username: "taken", classCode: "2A5" },             // trùng username đã có
  { name: "Lê Cường", username: "cuongle", email: "used@example.com" },       // trùng email đã có
  { name: "Phạm Dũng", username: "dungpham" },                                // ok (lớp mặc định)
  { name: "Hoàng Em", username: "dungpham" },                                 // trùng trong file
  { name: "", username: "noname" },                                           // lỗi thiếu họ tên
  { name: "Vũ Giang", username: "có dấu" },                                   // lỗi username
  { name: "Đỗ Hà", classCode: "9Z9" },                                        // lỗi lớp không tồn tại
  { name: "Bùi Khánh", classCode: "3N2" },                                    // lỗi lớp ngoài phạm vi GV
  { name: "Ngô Lan", role: "Giáo viên" },                                     // GV không nhập giáo viên
  { name: "Trần Thị Bình", classCode: "2A5" },                                // ok + cảnh báo trùng tên trong lớp
], ctx);
assert.equal(rows[0].status, "ok");
assert.equal(rows[0].username, "annv2");
assert.equal(rows[0].usernameAuto, true);
assert.equal(rows[1].status, "duplicate");
assert.equal(rows[2].status, "duplicate");
assert.equal(rows[3].status, "ok");
assert.equal(rows[3].classId, "cls-1");
assert.equal(rows[4].status, "duplicate");
assert.match(rows[4].issues[0], /trùng dòng 5/);
assert.equal(rows[5].status, "error");
assert.equal(rows[6].status, "error");
assert.equal(rows[7].status, "error");
assert.equal(rows[8].status, "error");
assert.equal(rows[9].status, "error");
assert.equal(rows[10].status, "ok");
assert.ok(rows[10].warnings.some((w) => w.includes("cùng họ tên")));
assert.deepEqual(summarizeImport(rows), { total: 11, ok: 3, duplicate: 3, error: 5, warning: 3 });
assert.ok(!("password" in rows[0]), "preview không lộ mật khẩu");

// Admin nhập vai trò người lớn: mật khẩu mặc định yếu → lỗi dòng, đặt đủ mạnh → ok.
const adult = classifyImportRows(
  [{ name: "Cô Giáo", role: "teacher" }, { name: "Mẹ Bé", role: "parent", password: "matkhau123" }],
  { ...ctx, actorRole: "admin", defaultClass: null },
);
assert.equal(adult[0].status, "error");
assert.equal(adult[1].status, "ok");

// ── 5. Nối dây backend ──
const app = read("server/src/app.js");
assert.ok(app.includes('app.use("/api/class-access", classAccessRouter)'), "mount /api/class-access");
const route = read("server/src/routes/classAccess.js");
for (const path of ["/codes", "/codes/bulk-revoke", "/peek", "/redeem", "/import/preview", "/import/commit"]) {
  assert.ok(route.includes(`"${path}"`), `route ${path}`);
}
const service = read("server/src/services/classAccessService.js");
assert.ok(service.includes("codeHash: hashAccessCode(code)"), "DB chỉ lưu hash mã");
assert.ok(!service.includes("code: formatAccessCode(code),"), "không lưu mã gốc");
assert.ok(service.includes("findOneAndUpdate"), "tiêu lượt dùng nguyên tử");
assert.ok(service.includes("assertCodeAttemptAllowed"), "chống thử mã");
const classesRoute = read("server/src/routes/classes.js");
assert.ok(classesRoute.includes("redeemClassCode") && classesRoute.includes("assertCodeAttemptAllowed"),
  "join lớp nhận mã QR + chống thử");
const parentsRoute = read("server/src/routes/parents.js");
assert.ok(parentsRoute.includes("redeemParentCode") && parentsRoute.includes("assertCodeAttemptAllowed"),
  "liên kết/đăng ký phụ huynh nhận mã QR + chống thử");
const permission = read("server/src/middleware/permission.js");
assert.ok(permission.includes("class-access"), "middleware quyền có rule class-access");
const db = read("server/src/db.js");
assert.ok(db.includes('"class_access_codes", { codeHash: 1 }, { unique: true }'), "index hash duy nhất");

// ── 6. Nối dây frontend ──
assert.ok(read("src/lib/router.js").includes('"/dashboard/class-access"'), "route admin");
assert.ok(read("src/lib/router.js").includes('"/join-code/:code"'), "route quét QR");
assert.ok(read("src/pages/teacher/adminPages.js").includes("ClassAccessPage"), "lazy page");
assert.ok(read("src/pages/teacher/TeacherApp.jsx").includes("admin-class-access"), "render page");
assert.ok(read("src/lib/sidebarMenu.js").includes("Mã QR & nhập Excel"), "menu sidebar");
assert.ok(read("src/lib/adminAccess.js").includes("admin-class-access"), "guard quyền trang");
assert.ok(read("src/routes.jsx").includes("JoinCodePage"), "trang dùng mã");
const page = read("src/pages/teacher/ClassAccessPage.jsx");
for (const label of ["Mã QR vào lớp", "Mã QR phụ huynh", "Nhập Excel / CSV", "Thu hồi"]) {
  assert.ok(page.includes(label), `trang có mục ${label}`);
}
assert.ok(read("src/components/QrCodeImage.jsx").includes('import("qrcode")'),
  "QR sinh tại client, không gửi mã ra dịch vụ ngoài");
assert.ok(read("src/pages/user/ParentPage.jsx").includes("createCode({ kind: \"parent\""),
  "học sinh tự tạo mã QR phụ huynh");
assert.ok(read("package.json").includes('"qrcode"'), "dependency qrcode");

console.log("OK: mục 9 mã QR có hạn/chống thử + nhập Excel preview/trùng/lỗi");

// ── Xem lại QR + icon giới tính ──
{
  const { encryptAccessCode, decryptAccessCode } = await import("../server/src/services/classAccessLogic.js");
  const cipher = encryptAccessCode("ABCD-EFGH-JK", "test-secret");
  assert.equal(decryptAccessCode(cipher, "test-secret"), "ABCDEFGHJK");
  assert.equal(decryptAccessCode(cipher, "wrong"), null);
  const svc = read("server/src/services/classAccessService.js");
  assert.ok(svc.includes("codeCipher: encryptAccessCode"), "mã mới lưu bản mã hoá");
  assert.ok(svc.includes("const { _id, codeHash, codeCipher, ...rest }"), "list không lộ hash/cipher");
  assert.ok(svc.includes("canReveal: Boolean(codeCipher)"), "mã cũ hash-only báo canReveal=false");
  const page = read("src/pages/teacher/ClassAccessPage.jsx");
  assert.ok(page.includes("classAccessApi.revealCode(latest.id)"), "vào lại tự hiện QR mã còn hạn mới nhất");
  assert.ok(page.includes("Hiện QR") && page.includes("Mã cũ, không hiện lại QR được"));
  for (const f of ["src/pages/OnboardingScreen.jsx", "src/components/profile/KidSettingsCard.jsx"]) {
    const s = read(f);
    assert.ok(s.includes("avatars/gender-boy.svg") && s.includes("avatars/gender-girl.svg"), f);
    assert.ok(!s.includes('face: "👦"') && !s.includes('face: "👧"'), f);
  }
  for (const f of ["public/avatars/gender-boy.svg", "public/avatars/gender-girl.svg"]) {
    assert.ok(read(f).includes("data:image/webp;base64,"), f);
  }
}
console.log("check-class-access + gender icons OK");

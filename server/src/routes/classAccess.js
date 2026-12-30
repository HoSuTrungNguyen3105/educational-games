import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import * as classAccess from "../services/classAccessService.js";

// ── Mục 9: /api/class-access ──────────────────────────────────────────────
// Mã QR lớp/phụ huynh có hạn + chống thử + nhập Excel xem trước.
// Quyền theo vai trò chốt ở service; middleware permission.js lọc thêm
// theo quyền menu (classes.* / profile / parent.children.view).

const router = Router();

function fail(res, e) {
  const extra = e.retryAfterSec ? { retryAfterSec: e.retryAfterSec } : null;
  return sendError(res, e.message || "Thao tác thất bại", e.status || e.statusCode || 400, extra);
}

// Tạo mã: giáo viên/admin (mã lớp, mã phụ huynh hộ) + học sinh (mã phụ
// huynh của chính mình). Mã gốc trả khi tạo/reveal cho người quản lý.
router.post("/codes", authenticate, requireRoles("admin", "teacher", "student"), async (req, res) => {
  try {
    const result = await classAccess.createAccessCode(req.user, req.body || {});
    audit({
      req, action: AUDIT.USER_UPDATE, target: `class-access:${result.id}`,
      message: result.kind === "class"
        ? `Tạo mã QR vào lớp ${result.className} (hạn ${result.expiresAt}, tối đa ${result.maxUses} lượt)`
        : `Tạo mã QR phụ huynh cho học sinh ${result.studentName} (hạn ${result.expiresAt}, tối đa ${result.maxUses} lượt)`,
    }).catch(() => {});
    sendCreated(res, result, "Đã tạo mã QR");
  } catch (e) { return fail(res, e); }
});

router.get("/codes", authenticate, requireRoles("admin", "teacher", "student"), async (req, res) => {
  try {
    sendSuccess(res, await classAccess.listAccessCodes(req.user, {
      classId: req.query.classId || undefined,
      studentId: req.query.studentId || undefined,
    }));
  } catch (e) { return fail(res, e); }
});

// Thu hồi hàng loạt MỘT request { ids: [...] } (luật bulk của hệ thống).
router.post("/codes/bulk-revoke", authenticate, requireRoles("admin", "teacher", "student"), async (req, res) => {
  try {
    const result = await classAccess.revokeAccessCodes(req.user, req.body?.ids);
    audit({
      req, action: AUDIT.USER_UPDATE, target: "class-access:bulk-revoke",
      message: `Thu hồi ${result.revoked.length} mã QR${result.failed.length ? `, ${result.failed.length} mã không thu hồi được` : ""}`,
    }).catch(() => {});
    sendSuccess(res, result, `Đã thu hồi ${result.revoked.length} mã`);
  } catch (e) { return fail(res, e); }
});

router.get("/codes/:id/reveal", authenticate, requireRoles("admin", "teacher", "student"), async (req, res) => {
  try {
    const result = await classAccess.revealAccessCode(req.user, req.params.id);
    audit({ req, action: AUDIT.USER_UPDATE, target: `class-access:${result.id}`, message: "Xem lại mã QR còn hạn" }).catch(() => {});
    sendSuccess(res, result);
  } catch (e) { return fail(res, e); }
});

// Mở lại QR: nhập lại mật khẩu, đúng mới hiện; mã cũ hash-only cấp mã mới.
router.post("/codes/:id/reopen", authenticate, requireRoles("admin", "teacher", "student"), async (req, res) => {
  try {
    classAccess.assertReopenAllowed(req, req.user.sub);
    const result = await classAccess.reopenAccessCode(req.user, req.params.id, req.body?.password);
    classAccess.recordReopenSuccess(req, req.user.sub);
    audit({ req, action: AUDIT.USER_UPDATE, target: `class-access:${result.id}`,
      message: result.replaced ? "Xác thực mật khẩu, cấp lại mã QR thay mã cũ hash-only (mã cũ đã thu hồi)" : "Xác thực mật khẩu, mở lại mã QR" }).catch(() => {});
    sendSuccess(res, result, result.message || "Đã hiện mã QR");
  } catch (e) {
    if (e.status === 401) { classAccess.recordReopenFailure(req, req.user.sub);
      audit({ req, action: AUDIT.USER_UPDATE, target: `class-access:${req.params.id}`, message: "Mở lại QR thất bại: sai mật khẩu" }).catch(() => {}); }
    return fail(res, e);
  }
});

router.delete("/codes/:id", authenticate, requireRoles("admin", "teacher", "student"), async (req, res) => {
  try {
    const result = await classAccess.revokeAccessCodes(req.user, [req.params.id]);
    if (result.failed.length) return sendError(res, result.failed[0].message, 403);
    audit({
      req, action: AUDIT.USER_UPDATE, target: `class-access:${req.params.id}`,
      message: "Thu hồi một mã QR",
    }).catch(() => {});
    sendSuccess(res, { ok: true }, "Đã thu hồi mã");
  } catch (e) { return fail(res, e); }
});

// Xem trước mã quét được (không tiêu lượt) — vẫn chống thử như redeem.
router.post("/peek", authenticate, async (req, res) => {
  try {
    classAccess.assertCodeAttemptAllowed(req, req.user.sub);
    const result = await classAccess.peekAccessCode(req.body?.code);
    sendSuccess(res, result);
  } catch (e) {
    if (e.status === 404 || e.status === 410) classAccess.recordCodeFailure(req, req.user.sub);
    return fail(res, e);
  }
});

// Dùng mã: học sinh vào lớp / phụ huynh liên kết con.
router.post("/redeem", authenticate, requireRoles("student", "parent"), async (req, res) => {
  try {
    classAccess.assertCodeAttemptAllowed(req, req.user.sub);
    const result = await classAccess.redeemAccessCode(req.user, req.body?.code);
    classAccess.recordCodeSuccess(req, req.user.sub);
    audit({
      req,
      action: result.kind === "parent" ? AUDIT.PARENT_LINK : AUDIT.USER_UPDATE,
      target: result.kind === "parent" ? `parent:${req.user.sub}` : `class:${result.classId}`,
      message: result.kind === "parent"
        ? `Phụ huynh liên kết với học sinh ${result.studentName} bằng mã QR có hạn`
        : `Học sinh vào lớp ${result.className} bằng mã QR có hạn`,
    }).catch(() => {});
    sendSuccess(res, result, result.kind === "parent" ? "Đã liên kết với con" : `Đã vào lớp ${result.className}`);
  } catch (e) {
    if ([400, 404, 410].includes(e.status)) classAccess.recordCodeFailure(req, req.user.sub);
    return fail(res, e);
  }
});

// ── Nhập Excel/CSV: xem trước rồi mới nhập ───────────────────────────────
router.post("/import/preview", authenticate, requireRoles("admin", "teacher"), async (req, res) => {
  try {
    const { rows, defaultClassId, defaultPassword } = req.body || {};
    sendSuccess(res, await classAccess.previewImport(req.user, rows, { defaultClassId, defaultPassword }));
  } catch (e) { return fail(res, e); }
});

router.post("/import/commit", authenticate, requireRoles("admin", "teacher"), async (req, res) => {
  try {
    const { rows, defaultClassId, defaultPassword } = req.body || {};
    const result = await classAccess.commitImport(req.user, rows, { defaultClassId, defaultPassword });
    audit({
      req, action: AUDIT.USER_CREATE, target: "class-access/import",
      message: `Nhập Excel: tạo ${result.created.length} tài khoản, bỏ qua ${result.skipped.length} dòng trùng, ${result.errors.length} dòng lỗi`,
    }).catch(() => {});
    sendSuccess(res, result, `Đã tạo ${result.created.length} tài khoản`);
  } catch (e) { return fail(res, e); }
});

export default router;

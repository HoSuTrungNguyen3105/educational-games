/**
 * passwordResetService.js — quên mật khẩu qua email.
 *
 * Luồng: POST /auth/forgot-password { identifier } → nếu tài khoản có
 * email và máy chủ đã cấu hình gửi thư, tạo token ngẫu nhiên (chỉ lưu
 * bản băm SHA-256 trong collection password_resets, hạn 30 phút, dùng
 * một lần) và gửi link #/reset-password?token=… về email đó.
 * POST /auth/reset-password { token, password } → đổi mật khẩu, xoá
 * token, thu hồi mọi phiên đăng nhập cũ.
 *
 * Tài khoản không có email (đa số học sinh): không gửi được — client
 * hiện hướng dẫn nhờ giáo viên/admin đặt lại trong trang Người dùng.
 * Phản hồi forgot-password LUÔN giống nhau dù tài khoản có tồn tại hay
 * không, tránh lộ thông tin dò tài khoản.
 */
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getCollection } from "../db.js";
import { findByUsername, findByEmail } from "./authService.js";
import { isMailConfigured, sendMail } from "./mailService.js";
import { revokeAllForUser } from "./refreshTokenService.js";
import { validatePasswordForRole } from "../utils/passwordPolicy.js";

const COLLECTION = "password_resets";
const TTL_MS = 30 * 60 * 1000;
const hashToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");

export async function requestPasswordReset(identifier, appOrigin) {
  const id = String(identifier || "").trim();
  if (!id || !isMailConfigured()) return { sent: false };
  const user = (await findByUsername(id)) || (await findByEmail(id));
  if (!user?.email || user.suspendedAt) return { sent: false };

  const raw = crypto.randomBytes(32).toString("hex");
  const col = getCollection(COLLECTION);
  await col.deleteMany({ userId: user.id });
  await col.insertOne({
    tokenHash: hashToken(raw),
    userId: user.id,
    email: user.email,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + TTL_MS),
  });
  const base = String(appOrigin || "").replace(/\/$/, "");
  const link = `${base}/#/reset-password?token=${raw}`;
  await sendMail({
    to: user.email,
    subject: "EduPlay — Đặt lại mật khẩu",
    fromName: "EduPlay",
    text: [
      `Xin chào ${user.name || user.username},`,
      "",
      "Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu EduPlay.",
      `Bấm vào link sau trong 30 phút để đặt mật khẩu mới: ${link}`,
      "",
      "Nếu không phải bạn yêu cầu, hãy bỏ qua email này — mật khẩu hiện tại vẫn giữ nguyên.",
    ].join("\n"),
  });
  return { sent: true };
}

export async function resetPasswordWithToken(rawToken, newPassword) {
  const raw = String(rawToken || "").trim();
  const password = String(newPassword || "");
  if (!raw) throw Object.assign(new Error("Thiếu mã đặt lại mật khẩu"), { status: 400 });
  if (password.length < 6) {
    throw Object.assign(new Error("Mật khẩu mới cần ít nhất 6 ký tự"), { status: 400 });
  }
  const col = getCollection(COLLECTION);
  const doc = await col.findOne({ tokenHash: hashToken(raw) });
  if (!doc || new Date(doc.expiresAt).getTime() < Date.now()) {
    if (doc) await col.deleteOne({ tokenHash: doc.tokenHash });
    throw Object.assign(
      new Error("Link đặt lại mật khẩu đã hết hạn hoặc đã dùng. Hãy yêu cầu lại từ trang đăng nhập."),
      { status: 400 },
    );
  }
  const user = await getCollection("users").findOne({ id: doc.userId });
  if (!user) throw Object.assign(new Error("Không tìm thấy tài khoản"), { status: 404 });
  validatePasswordForRole(password, user.role);
  await getCollection("users").updateOne(
    { id: doc.userId },
    { $set: { passwordHash: bcrypt.hashSync(password, 10), passwordGenerated: false }, $unset: { generatedPassword: "" } },
  );
  await col.deleteMany({ userId: doc.userId });
  await revokeAllForUser(doc.userId).catch(() => {});
  return { userId: doc.userId };
}

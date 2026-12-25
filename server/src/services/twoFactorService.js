import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getCollection } from "../db.js";
import { config } from "../config.js";

// 2FA TOTP chỉ cho admin, bật chủ động trong Hồ sơ quản trị.
// Secret không lưu plaintext: mã hoá AES-256-GCM bằng khoá suy ra từ
// JWT_SECRET của server. Mã khôi phục chỉ lưu SHA-256 và dùng một lần.
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(text) {
  const clean = String(text || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of clean) {
    value = (value << 5) | BASE32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function encryptionKey() {
  return crypto.createHash("sha256").update(`${config.jwtSecret}:eduplay-2fa-v1`).digest();
}

function encryptSecret(secret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return {
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
  };
}

function decryptSecret(payload) {
  if (!payload?.iv || !payload?.tag || !payload?.data) return null;
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(payload.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(payload.data, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

export function totpCode(secret, at = Date.now()) {
  const counter = Math.floor(at / 30000);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac("sha1", base32Decode(secret)).update(msg).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = ((digest[offset] & 0x7f) << 24)
    | ((digest[offset + 1] & 0xff) << 16)
    | ((digest[offset + 2] & 0xff) << 8)
    | (digest[offset + 3] & 0xff);
  return String(binary % 1000000).padStart(6, "0");
}

export function verifyTotp(secret, code, at = Date.now()) {
  const clean = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(clean) || !secret) return false;
  return [-1, 0, 1].some((step) => {
    const expected = totpCode(secret, at + step * 30000);
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(clean));
  });
}

const hashRecovery = (code) => crypto.createHash("sha256")
  .update(String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""))
  .digest("hex");

function makeRecoveryCodes() {
  return Array.from({ length: 8 }, () => {
    const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}

async function adminUser(userId) {
  const user = await getCollection("users").findOne({ id: userId });
  if (!user) throw Object.assign(new Error("Không tìm thấy tài khoản"), { status: 404 });
  if (user.role !== "admin") throw Object.assign(new Error("2FA hiện chỉ dành cho tài khoản quản trị"), { status: 403 });
  return user;
}

async function requireCurrentPassword(user, currentPassword) {
  const ok = user.passwordHash && currentPassword
    && await bcrypt.compare(String(currentPassword), user.passwordHash);
  if (!ok) throw Object.assign(new Error("Mật khẩu hiện tại không đúng"), { status: 400 });
}

export async function twoFactorStatus(userId) {
  const user = await adminUser(userId);
  return {
    enabled: !!user.twoFactorEnabled,
    pending: !!user.twoFactorPendingSecret,
    recoveryCodesRemaining: Array.isArray(user.twoFactorRecoveryHashes)
      ? user.twoFactorRecoveryHashes.length
      : 0,
    enabledAt: user.twoFactorEnabledAt || null,
  };
}

export async function beginTwoFactorSetup(userId, currentPassword) {
  const user = await adminUser(userId);
  await requireCurrentPassword(user, currentPassword);
  if (user.twoFactorEnabled) {
    throw Object.assign(new Error("2FA đang bật. Hãy tắt 2FA trước khi tạo mã mới."), { status: 400 });
  }
  const secret = base32Encode(crypto.randomBytes(20));
  const recoveryCodes = makeRecoveryCodes();
  await getCollection("users").updateOne(
    { id: userId },
    {
      $set: {
        twoFactorPendingSecret: encryptSecret(secret),
        twoFactorPendingRecoveryHashes: recoveryCodes.map(hashRecovery),
        twoFactorPendingAt: new Date().toISOString(),
      },
    },
  );
  const label = encodeURIComponent(`EduPlay:${user.username}`);
  return {
    secret,
    otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=EduPlay&algorithm=SHA1&digits=6&period=30`,
    recoveryCodes,
  };
}

export async function enableTwoFactor(userId, code) {
  const user = await adminUser(userId);
  const secret = decryptSecret(user.twoFactorPendingSecret);
  if (!secret) throw Object.assign(new Error("Chưa có phiên thiết lập 2FA. Hãy bấm Thiết lập lại."), { status: 400 });
  if (!verifyTotp(secret, code)) {
    throw Object.assign(new Error("Mã 2FA chưa đúng. Kiểm tra giờ trên điện thoại rồi thử mã mới."), { status: 400 });
  }
  await getCollection("users").updateOne(
    { id: userId },
    {
      $set: {
        twoFactorEnabled: true,
        twoFactorSecret: user.twoFactorPendingSecret,
        twoFactorRecoveryHashes: user.twoFactorPendingRecoveryHashes || [],
        twoFactorEnabledAt: new Date().toISOString(),
      },
      $unset: {
        twoFactorPendingSecret: "",
        twoFactorPendingRecoveryHashes: "",
        twoFactorPendingAt: "",
      },
    },
  );
  return twoFactorStatus(userId);
}

export async function disableTwoFactor(userId, { currentPassword, code } = {}) {
  const user = await adminUser(userId);
  await requireCurrentPassword(user, currentPassword);
  if (user.twoFactorEnabled && !(await verifyTwoFactorForUser(user, code))) {
    throw Object.assign(new Error("Mã 2FA hoặc mã khôi phục chưa đúng"), { status: 400 });
  }
  await getCollection("users").updateOne(
    { id: userId },
    {
      $set: { twoFactorEnabled: false },
      $unset: {
        twoFactorSecret: "",
        twoFactorRecoveryHashes: "",
        twoFactorEnabledAt: "",
        twoFactorPendingSecret: "",
        twoFactorPendingRecoveryHashes: "",
        twoFactorPendingAt: "",
      },
    },
  );
  return twoFactorStatus(userId);
}

/** Kiểm mã khi đăng nhập; mã khôi phục đúng sẽ bị tiêu thụ ngay. */
export async function verifyTwoFactorForUser(inputUser, code) {
  // Luôn đọc lại bản ghi mới nhất: mã khôi phục vừa tiêu thụ không được
  // dùng lại chỉ vì caller còn giữ object user cũ trong bộ nhớ.
  const user = inputUser?.id
    ? await getCollection("users").findOne({ id: inputUser.id }) || inputUser
    : inputUser;
  if (!user?.twoFactorEnabled) return true;
  const secret = decryptSecret(user.twoFactorSecret);
  if (secret && verifyTotp(secret, code)) return true;
  const hashed = hashRecovery(code);
  const hashes = Array.isArray(user.twoFactorRecoveryHashes) ? user.twoFactorRecoveryHashes : [];
  if (!hashes.includes(hashed)) return false;
  await getCollection("users").updateOne(
    { id: user.id },
    { $pull: { twoFactorRecoveryHashes: hashed } },
  );
  return true;
}

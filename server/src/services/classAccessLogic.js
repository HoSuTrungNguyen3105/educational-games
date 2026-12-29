// services/classAccessLogic.js
//
// Logic THUẦN cho mục 9 (mã QR lớp/phụ huynh + nhập Excel có xem trước):
// sinh/chuẩn hoá mã, hạn dùng, chống thử mã, phân loại dòng nhập.
// Không đụng DB — classAccessService lo phần lưu trữ, file này test được
// độc lập bằng scripts/check-class-access.mjs.

import crypto from "node:crypto";
import { isValidUsername, normalizeUsername } from "../utils/username.js";
import { validatePasswordForRole } from "../utils/passwordPolicy.js";

/** Họ tên → gốc tên đăng nhập: bỏ dấu, lấy tên + chữ cái đầu họ/đệm.
 *  (Chuyển từ userImportService sang đây để logic nhập dùng chung một bản;
 *  userImportService import lại + re-export giữ nguyên API cũ.) */
export function usernameBase(name) {
  const parts = String(name || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!parts.length) return "user";
  const last = parts[parts.length - 1];
  const initials = parts.slice(0, -1).map((p) => p[0]).join("");
  const base = `${last}${initials}`.slice(0, 24) || "user";
  return base.length >= 3 ? base : `${base}123`.slice(0, 3);
}

// ── Mã truy cập có hạn ────────────────────────────────────────────────────
// 10 ký tự từ bảng 31 ký tự bỏ các ký tự dễ nhầm (0/O, 1/I/L) ≈ 49 bit
// entropy — đủ chống dò kể cả khi chưa tính giới hạn thử ở dưới. Hiển thị
// dạng XXXX-XXXX-XX cho dễ đọc/gõ tay khi không quét được QR.
export const ACCESS_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const ACCESS_CODE_LENGTH = 10;

export function generateAccessCode(randomInt = crypto.randomInt) {
  let raw = "";
  for (let i = 0; i < ACCESS_CODE_LENGTH; i++) {
    raw += ACCESS_CODE_ALPHABET[randomInt(ACCESS_CODE_ALPHABET.length)];
  }
  return formatAccessCode(raw);
}

export function formatAccessCode(raw) {
  const clean = normalizeAccessCode(raw);
  if (clean.length !== ACCESS_CODE_LENGTH) return clean;
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8)}`;
}

/** Bỏ dấu gạch/khoảng trắng, viết hoa — người dùng gõ thường vẫn khớp. */
export function normalizeAccessCode(value) {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isAccessCodeShape(value) {
  const clean = normalizeAccessCode(value);
  return clean.length === ACCESS_CODE_LENGTH
    && [...clean].every((ch) => ACCESS_CODE_ALPHABET.includes(ch));
}

/** DB lưu hash để tra cứu; bản mã hoá AES-GCM (khoá suy ra từ JWT_SECRET
 * ở service) chỉ để người quản lý lớp xem lại QR/link khi vào lại trang. */
export function encryptAccessCode(value, secret) {
  const key = crypto.createHash("sha256").update(`${secret}:eduplay-class-access-v1`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(normalizeAccessCode(value), "utf8"), cipher.final()]);
  return { iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
}
export function decryptAccessCode(payload, secret) {
  if (!payload?.iv || !payload?.tag || !payload?.data) return null;
  try {
    const key = crypto.createHash("sha256").update(`${secret}:eduplay-class-access-v1`).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(payload.iv, "base64"));
    decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(payload.data, "base64")), decipher.final()]).toString("utf8");
  } catch { return null; }
}

export function hashAccessCode(value) {
  return crypto.createHash("sha256")
    .update(`class-access:${normalizeAccessCode(value)}`)
    .digest("hex");
}

export const CODE_KINDS = ["class", "parent"];
export const CODE_DEFAULTS = {
  // Mã lớp dán ở lớp học: 7 ngày, tối đa 50 lượt vào.
  class: { expiresInHours: 24 * 7, maxUses: 50, maxExpiresInHours: 24 * 30, maxMaxUses: 200 },
  // Mã phụ huynh của một học sinh: 3 ngày, 2 lượt (bố + mẹ).
  parent: { expiresInHours: 24 * 3, maxUses: 2, maxExpiresInHours: 24 * 14, maxMaxUses: 5 },
};

function clampInt(value, fallback, min, max) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Chuẩn hoá tuỳ chọn tạo mã: hạn 1 giờ…trần theo loại, lượt dùng có trần. */
export function normalizeCodeOptions(kind, { expiresInHours, maxUses } = {}) {
  const d = CODE_DEFAULTS[kind] || CODE_DEFAULTS.class;
  return {
    expiresInHours: clampInt(expiresInHours, d.expiresInHours, 1, d.maxExpiresInHours),
    maxUses: clampInt(maxUses, d.maxUses, 1, d.maxMaxUses),
  };
}

/** Trạng thái suy ra tại thời điểm `now` — một nguồn sự thật cho UI/API. */
export function accessCodeStatus(doc, now = Date.now()) {
  if (!doc) return "missing";
  if (doc.revokedAt) return "revoked";
  if (doc.expiresAt && new Date(doc.expiresAt).getTime() <= now) return "expired";
  if (Number(doc.usedCount || 0) >= Number(doc.maxUses || 1)) return "exhausted";
  return "active";
}

export const ACCESS_CODE_STATUS_LABEL = {
  active: "Đang dùng được",
  expired: "Đã hết hạn",
  revoked: "Đã thu hồi",
  exhausted: "Đã hết lượt dùng",
  missing: "Không tồn tại",
};

// ── Chống thử mã (brute-force) ────────────────────────────────────────────
// Đếm lần nhập SAI theo khoá (IP + tài khoản): sai `maxFails` lần trong
// cửa sổ → khoá tạm `lockMs`. Nhập đúng xoá bộ đếm. Thuần bộ nhớ như
// authRateLimit (một tiến trình Render) — khởi động lại thì đếm lại từ đầu,
// chấp nhận được vì mã đủ dài + có hạn + giới hạn lượt dùng.
export class AttemptLimiter {
  constructor({ maxFails = 8, windowMs = 15 * 60 * 1000, lockMs = 15 * 60 * 1000 } = {}) {
    this.maxFails = maxFails;
    this.windowMs = windowMs;
    this.lockMs = lockMs;
    this.buckets = new Map();
  }

  /** Giây còn phải chờ nếu đang bị khoá, null nếu được thử tiếp. */
  retryAfterSec(key, now = Date.now()) {
    const b = this.buckets.get(key);
    if (!b || !b.lockedUntil || b.lockedUntil <= now) return null;
    return Math.ceil((b.lockedUntil - now) / 1000);
  }

  recordFailure(key, now = Date.now()) {
    if (this.buckets.size > 5000) {
      for (const [k, v] of this.buckets) {
        if ((v.lockedUntil || 0) <= now && now - v.firstAt > this.windowMs) this.buckets.delete(k);
      }
    }
    let b = this.buckets.get(key);
    if (!b || now - b.firstAt > this.windowMs) {
      b = { fails: 0, firstAt: now, lockedUntil: 0 };
      this.buckets.set(key, b);
    }
    b.fails += 1;
    if (b.fails >= this.maxFails) b.lockedUntil = now + this.lockMs;
    return this.retryAfterSec(key, now);
  }

  recordSuccess(key) {
    this.buckets.delete(key);
  }
}

// ── Nhập Excel/CSV: phân loại dòng trước khi tạo tài khoản ───────────────
export const IMPORT_MAX_ROWS = 500;
const ROLE_ALIASES = {
  student: "student", "học sinh": "student", "hoc sinh": "student",
  teacher: "teacher", "giáo viên": "teacher", "giao vien": "teacher",
  parent: "parent", "phụ huynh": "parent", "phu huynh": "parent",
  admin: "admin", "quản trị": "admin", "quan tri": "admin",
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeImportRole(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return "student";
  return ROLE_ALIASES[key] || null; // null = vai trò không nhận diện được
}

function foldKey(value) {
  return String(value || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .trim().toLowerCase();
}

function normalizeGender(value) {
  const v = foldKey(value);
  if (["nam", "boy", "male", "m", "1"].includes(v)) return "boy";
  if (["nu", "girl", "female", "f", "0"].includes(v)) return "girl";
  return undefined;
}

function phoneWarning(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/[^\d+]/g, "");
  if (/^(\+84|0)\d{9}$/.test(digits)) return null;
  return "Số điện thoại trông không đúng định dạng Việt Nam";
}

/**
 * Phân loại từng dòng nhập mà KHÔNG ghi DB.
 * ctx: {
 *   actorRole,                       // 'admin' | 'teacher'
 *   existingUsernames: Set<string>,  // đã chuẩn hoá chữ thường
 *   existingEmails: Set<string>,
 *   existingStudentKeys: Set<string>,// `${fold(name)}|${classId}` học sinh đã có
 *   classesByKey: Map<string, {id,name,code,allowed}>, // khoá: mã + tên lớp (fold)
 *   defaultClass: {id,name,code,allowed} | null,
 *   defaultPassword: string,
 * }
 * Trả mảng dòng: { line, name, username, usernameAuto, email, phone, role,
 *   classId, className, gender, passwordSet, status, issues[], warnings[] }
 * status: 'ok' (tạo được) | 'duplicate' (trùng, bỏ qua khi nhập) |
 *         'error' (sai dữ liệu, phải sửa file).
 * Mật khẩu KHÔNG nằm trong kết quả preview (chỉ cờ passwordSet).
 */
export function classifyImportRows(rows, ctx = {}) {
  const {
    actorRole = "admin",
    existingUsernames = new Set(),
    existingEmails = new Set(),
    existingStudentKeys = new Set(),
    classesByKey = new Map(),
    defaultClass = null,
    defaultPassword = "123456",
  } = ctx;

  const plannedUsernames = new Set();
  const seenUsernames = new Map(); // username -> line đầu tiên trong file
  const seenEmails = new Map();

  return (Array.isArray(rows) ? rows : []).map((raw, i) => {
    const row = raw || {};
    const line = Number(row.__line) || i + 2; // dòng 1 là tiêu đề
    const issues = [];
    const warnings = [];
    let duplicate = false;

    const name = String(row.name || "").trim();
    if (!name) issues.push("Thiếu họ tên");

    const role = normalizeImportRole(row.role);
    if (!role) issues.push(`Vai trò "${row.role}" không hợp lệ`);
    if (actorRole === "teacher" && role && role !== "student") {
      issues.push("Giáo viên chỉ nhập được học sinh vào lớp mình phụ trách");
    }

    // Lớp: cột Lớp trong file thắng lớp mặc định chọn trên giao diện.
    const classKey = foldKey(row.classCode || row.className || "");
    let cls = classKey ? classesByKey.get(classKey) || null : defaultClass;
    if (classKey && !cls) issues.push(`Không tìm thấy lớp "${row.classCode || row.className}"`);
    if (cls && !cls.allowed) {
      issues.push(`Lớp ${cls.name} không thuộc phạm vi bạn phụ trách`);
      cls = null;
    }
    if (actorRole === "teacher" && role === "student" && !cls && !issues.length) {
      issues.push("Chưa chọn lớp cho học sinh (cột Lớp hoặc lớp mặc định)");
    }
    if (actorRole === "admin" && role === "student" && !cls && !classKey) {
      warnings.push("Học sinh chưa được gán lớp");
    }

    // Tên đăng nhập: có sẵn thì kiểm luật + trùng; trống thì tự sinh và
    // CHỐT trước tên sẽ tạo (kể cả hậu tố khi trùng) để preview khớp thật.
    let username = normalizeUsername(row.username || "");
    let usernameAuto = false;
    if (username) {
      if (!isValidUsername(username)) {
        issues.push("Tên đăng nhập phải 3–30 ký tự a-z/0-9/./_/- không dấu, không khoảng trắng");
      } else if (existingUsernames.has(username)) {
        duplicate = true;
        issues.push(`Tên đăng nhập "${username}" đã tồn tại`);
      } else if (seenUsernames.has(username)) {
        duplicate = true;
        issues.push(`Tên đăng nhập "${username}" trùng dòng ${seenUsernames.get(username)} trong file`);
      }
      if (isValidUsername(username) && !seenUsernames.has(username)) seenUsernames.set(username, line);
    } else if (name) {
      usernameAuto = true;
      const base = usernameBase(name);
      username = base;
      for (let n = 2; existingUsernames.has(username) || plannedUsernames.has(username) || seenUsernames.has(username); n++) {
        username = `${base}${n}`;
      }
      if (username !== base) warnings.push(`Tên đăng nhập tự sinh "${username}" (gốc "${base}" đã có người dùng)`);
    }
    if (username) plannedUsernames.add(username);

    const email = String(row.email || "").trim().toLowerCase();
    if (email) {
      if (!EMAIL_RE.test(email)) issues.push("Email không đúng định dạng");
      else if (existingEmails.has(email)) {
        duplicate = true;
        issues.push(`Email "${email}" đã được sử dụng`);
      } else if (seenEmails.has(email)) {
        duplicate = true;
        issues.push(`Email "${email}" trùng dòng ${seenEmails.get(email)} trong file`);
      }
      if (EMAIL_RE.test(email) && !seenEmails.has(email)) seenEmails.set(email, line);
    }

    const phone = String(row.phone || "").trim();
    const pw = phoneWarning(phone);
    if (pw) warnings.push(pw);

    const password = String(row.password || "").trim();
    if (role) {
      try {
        validatePasswordForRole(password || defaultPassword, role);
      } catch (e) {
        issues.push(password ? e.message : `Mật khẩu mặc định không đạt cho vai trò này: ${e.message}`);
      }
    }

    if (name && cls && existingStudentKeys.has(`${foldKey(name)}|${cls.id}`)) {
      warnings.push(`Lớp ${cls.name} đã có học sinh cùng họ tên — kiểm tra có phải nhập trùng không`);
    }

    const status = issues.length ? (duplicate && issues.every((m) => /đã tồn tại|đã được sử dụng|trùng dòng/.test(m)) ? "duplicate" : "error") : "ok";
    return {
      line,
      name,
      fullName: String(row.fullName || name).trim() || name,
      username,
      usernameAuto,
      email,
      phone,
      role: role || "student",
      classId: cls?.id || null,
      className: cls?.name || "",
      gender: normalizeGender(row.gender),
      passwordSet: Boolean(password),
      status,
      issues,
      warnings,
    };
  });
}

export function summarizeImport(classified) {
  const summary = { total: classified.length, ok: 0, duplicate: 0, error: 0, warning: 0 };
  for (const r of classified) {
    summary[r.status] += 1;
    if (r.warnings.length) summary.warning += 1;
  }
  return summary;
}

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getCollection } from "../db.js";
import { incrementExperience, getTotalExperience, XP_LEDGER_GAME_ID } from "./gameProgressService.js";
import { config } from "../config.js";
import { REDEEM_ACHIEVEMENTS, findRedeemAchievement } from "../config/redeemCatalog.js";
import { normalizeAgeCode, normalizeGender } from "../config/ageCodes.js";
import { sanitizeAvatar, sanitizePet, compactOutfit } from "../lib/outfitCatalog.js";
import { getRolePermissionsCached } from "./permissionService.js";

import { uid } from "../utils/id.js";
import { validatePasswordForRole } from "../utils/passwordPolicy.js";
import { validateUsername, normalizeUsername } from "../utils/username.js";
import { adminUserView } from "../lib/userViews.js";

const COLLECTION = "users";

// ── Mã học sinh (studentCode) ─────────────────────────────────────────────
// Mã định danh ổn định của riêng học sinh, dạng "HS" + 6 chữ số (vd
// "HS483920"). KHÁC mã liên kết phụ huynh (parentLinkCode): mã đó là mã bí
// mật để phụ huynh liên kết và bị thay mỗi lần tạo lại, còn studentCode sinh
// một lần lúc tạo tài khoản và không bao giờ đổi. Chỉ học sinh mới có.
export async function generateStudentCode() {
  const col = getCollection(COLLECTION);
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = "HS" + String(crypto.randomInt(100000, 1000000));
    const clash = await col.findOne({ studentCode: code }, { projection: { id: 1 } });
    if (!clash) return code;
  }
  throw new Error("Không tạo được mã học sinh duy nhất, thử lại sau");
}

export async function findByUsername(username) {
  return getCollection(COLLECTION).findOne({ username: username.trim().toLowerCase() });
}

export async function findByEmail(email) {
  if (!email) return null;
  return getCollection(COLLECTION).findOne({ email: email.trim().toLowerCase() });
}

export async function verifyCredentials(identifier, password) {
  // Hỗ trợ đăng nhập bằng username hoặc email
  const user = await findByUsername(identifier) || await findByEmail(identifier);
  if (!user) return null;
  const ok = user.passwordHash && (await bcrypt.compare(password, user.passwordHash));
  return ok ? user : null;
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id, username: user.username, role: user.role, name: user.name,
      type: "access",
      // `jti` làm mỗi lần phát hành là một chuỗi KHÁC NHAU. Không có nó, refresh
      // trong cùng giây với login sẽ trả về token y hệt (payload + exp bằng nhau).
      jti: crypto.randomUUID(),
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function verifyToken(token) {
  const payload = jwt.verify(token, config.jwtSecret);
  // Refresh token (kiểu "refresh") không được phép thế chỗ access token.
  // Token cũ phát hành trước khi có field `type` vẫn hợp lệ → chỉ chặn khi có type khác "access".
  if (payload.type && payload.type !== "access") throw new Error("Loại token không đúng");
  return payload;
}

/**
 * Hình dạng user trả cho client — MỘT cấu trúc duy nhất cho đăng nhập /
 * đăng ký / PUT /auth/me / đổi mật khẩu; GET /auth/me dùng cùng các field
 * này rồi thêm roles/permissions/lớp/stats (xem routes/auth.js).
 * Nguyên chốt 2026-12-10: ngắn gọn, dễ nhìn — đã bỏ `avatarLoadout` +
 * `inventory` (hệ avatar cũ, endpoint /avatar/buy|save|inventory đã gỡ,
 * client không còn đọc), bộ đồ trả bản gọn `compactOutfit`.
 */
export function normalizePhone(value) {
  if (value === undefined) return undefined;
  const raw = String(value || "").trim();
  if (!raw) return null;
  const compact = raw.replace(/[\s.()-]/g, "");
  if (!/^\+?\d{9,15}$/.test(compact)) throw new Error("Số điện thoại không đúng định dạng");
  return compact;
}

export function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    fullName: user.fullName || user.name || null,
    phone: user.phone || null,
    email: user.email || null,
    role: user.role,
    // Mã học sinh — chỉ tài khoản student mới có field này trong response.
    ...(user.role === "student" ? { studentCode: user.studentCode || null } : {}),
    coins: user.coins || 0,
    stars: user.stars || 0,
    xp: user.xp || 0,
    level: levelFromXp(user.xp || 0),
    // Bộ đồ avatar (modal Tùy chỉnh ở Hồ sơ). Qua sanitize để lựa chọn
    // nhân vật 2D luôn ra đúng dạng MÃ SỐ (`c`/`m`) kể cả khi bản ghi
    // trong DB còn dạng chữ đời cũ; `updatedAt` để client gộp với bản
    // localStorage theo bản mới hơn. Thú cưng KHÔNG nằm ở đây nữa
    // (Nguyên chốt 2026-12-10) — diện mạo + trạng thái nuôi pet đọc ở
    // API riêng GET /api/users/me/pet (field `look`).
    avatar: compactOutfit(sanitizeAvatar(user.avatar), user.avatar?.updatedAt),
    /**
     * Hồ sơ của bé. Server không biết tuổi — chỉ giữ `ageCode` (mã opaque như
     * "kid-breeze"), bảng giải mã mã → tuổi nằm ở client `src/lib/ageCodes.js`.
     */
    ageCode: user.ageCode || null,
    gender: user.gender || null,
  };
}

/** Lỗi trùng username/email kèm mã máy đọc được (409) cho client phân biệt. */
export function duplicateError(kind) {
  const err = new Error(kind === "email" ? "Email đã được sử dụng" : "Tên đăng nhập đã tồn tại");
  err.status = 409;
  err.errorCode = kind === "email" ? "EMAIL_TAKEN" : "USERNAME_TAKEN";
  return err;
}

function normalizeRole(role) {
  if (role === "admin" || role === "student" || role === "parent") return role;
  return "teacher";
}

export async function createUser({ username, email, password, name, fullName, phone, role, generatedPassword, ageCode, gender }) {
  // Tên đăng nhập MỚI phải theo luật chuẩn (không dấu/không khoảng
  // trắng — utils/username.js). Tài khoản cũ không qua đường này nên
  // không bị khoá đăng nhập.
  const uname = validateUsername(username);
  const eml = String(email || "").trim().toLowerCase();
  const pwd = String(password || "");
  const displayName = String(name || "").trim();
  if (!uname || !pwd || !displayName) throw new Error("Thiếu tên đăng nhập, mật khẩu hoặc họ tên");
  validatePasswordForRole(pwd, normalizeRole(role));

  const exists = await findByUsername(uname);
  if (exists) throw duplicateError("username");

  if (eml) {
    const emailExists = await findByEmail(eml);
    if (emailExists) throw duplicateError("email");
  }

  const generated = String(generatedPassword || "").trim();

  const user = {
    id: uid("user"),
    username: uname,
    email: eml || null,
    name: displayName,
    fullName: String(fullName || displayName).trim() || displayName,
    phone: normalizePhone(phone) || null,
    role: normalizeRole(role),
    ...(normalizeRole(role) === "student" ? { studentCode: await generateStudentCode() } : {}),
    passwordHash: bcrypt.hashSync(pwd, 10),
    ...(generated && generated === pwd ? { passwordGenerated: true } : {}),
    ageCode: normalizeAgeCode(ageCode),
    gender: normalizeGender(gender),
    createdAt: new Date().toISOString(),
  };
  await getCollection(COLLECTION).insertOne(user);
  return publicUser(user);
}

export async function registerUser({ username, email, password, name, fullName, phone, generatedPassword, ageCode, gender }) {
  const user = await createUser({
    username, email, password, name, fullName, phone, role: "student", generatedPassword, ageCode, gender,
  });
  // Auto-login: trả về token sau khi register
  const fullUser = await findByUsername(username);
  const token = signToken(fullUser);
  return { token, user };
}

export async function listUsers() {
  // Dọn mật khẩu plaintext đời cũ (generatedPassword) khỏi DB — chỉ giữ cờ.
  await getCollection(COLLECTION).updateMany(
    { generatedPassword: { $exists: true } },
    [{ $set: { passwordGenerated: { $cond: [{ $ifNull: ["$generatedPassword", false] }, true, "$passwordGenerated"] } } }, { $unset: "generatedPassword" }],
  ).catch(() => {});
  const docs = await getCollection(COLLECTION).find({}).sort({ createdAt: 1 }).toArray();
  // Backfill mã học sinh cho học sinh cũ (tài khoản tạo trước khi có field
  // này): sinh mã duy nhất rồi ghi lại DB ngay trong lượt liệt kê của admin,
  // để mã ổn định từ lần sau. Chỉ ghi khi field chưa tồn tại — hai lượt liệt
  // kê chạy đồng thời thì lượt ghi trước thắng, lượt sau đọc lại mã đã ghi.
  const takenCodes = new Set(docs.map((d) => d.studentCode).filter(Boolean));
  for (const doc of docs) {
    if (doc.role !== "student" || doc.studentCode) continue;
    let code = null;
    for (let attempt = 0; attempt < 20 && !code; attempt++) {
      const candidate = "HS" + String(crypto.randomInt(100000, 1000000));
      if (!takenCodes.has(candidate)) code = candidate;
    }
    if (!code) continue;
    takenCodes.add(code);
    doc.studentCode = code;
    const written = await getCollection(COLLECTION).updateOne(
      { id: doc.id, studentCode: { $exists: false } },
      { $set: { studentCode: code } }
    );
    if (!written.matchedCount) {
      const fresh = await getCollection(COLLECTION).findOne(
        { id: doc.id },
        { projection: { studentCode: 1 } }
      );
      if (fresh?.studentCode) doc.studentCode = fresh.studentCode;
    }
  }
  const { getCollection: gc } = await import("../db.js");
  const classes = await gc("classes").find({}).toArray();
  const classMap = new Map(classes.map(c => [c.id, c]));
  // XP trong danh sách cũng là XP CHUẨN (tổng experience tiến độ) — ghi đè lên
  // field `xp` thô (users.xp) để trang quản lý người dùng / bảng xếp hạng thấy
  // cùng một con số với Hồ sơ và Thành tựu.
  const xpRows = await gc("userGameProgress")
    .aggregate([{ $group: { _id: "$userId", total: { $sum: "$experience" } } }])
    .toArray()
    .catch(() => []);
  const xpMap = new Map(xpRows.map((r) => [r._id, r.total || 0]));
  return docs.map((doc)=>{const cls=doc.classId?classMap.get(doc.classId):null;return adminUserView(doc,{xp:xpMap.get(doc.id)||0,className:cls?.name||null,classCode:cls?.code||null});});
}

/**
 * Bảng xếp hạng cho trang Leaderboard PHÍA NGƯỜI DÙNG (mọi tài khoản đăng
 * nhập): chỉ học sinh, tối đa `limit` người, sắp theo xu giảm dần. Field trả
 * về TỐI THIỂU (id/username/name/coins/stars/xp/avatarLoadout) — KHÔNG email
 * hay dữ liệu nhạy cảm như listUsers (vốn chỉ dành cho giáo viên/admin). XP
 * là XP CHUẨN (tổng `experience` ở userGameProgress), tính ĐÚNG cơ chế như
 * listUsers/getTotalExperience để mọi trang thấy cùng một con số.
 */
export async function listLeaderboard(limit = 50) {
  const docs = await getCollection(COLLECTION)
    .find({ role: "student" })
    .project({ id: 1, username: 1, name: 1, coins: 1, stars: 1, avatarLoadout: 1, rankPoints: 1, rankWins: 1 })
    .sort({ coins: -1, createdAt: 1 })
    .limit(limit)
    .toArray();
  const ids = docs.map((d) => d.id);
  const xpRows = ids.length
    ? await getCollection("userGameProgress")
        .aggregate([
          { $match: { userId: { $in: ids } } },
          { $group: { _id: "$userId", total: { $sum: "$experience" } } },
        ])
        .toArray()
        .catch(() => [])
    : [];
  const xpMap = new Map(xpRows.map((r) => [r._id, r.total || 0]));
  return docs.map((d) => ({
    id: d.id,
    username: d.username,
    name: d.name,
    coins: d.coins || 0,
    stars: d.stars || 0,
    xp: xpMap.get(d.id) || 0,
    // Điểm rank lớp (PR #341) hiện kèm ở tab Bảng vàng gộp trong Hồ sơ;
    // chưa backfill thì 0 — thứ tự Bảng vàng vẫn theo xu như cũ.
    rankPoints: d.rankPoints || 0,
    rankWins: d.rankWins || 0,
    avatarLoadout: d.avatarLoadout || null,
  }));
}

export async function updateProfile(userId, { name, fullName, phone, email, password, currentPassword, avatar, pet, ageCode, gender }) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");

  const updates = {};
  if (name) updates.name = String(name).trim();
  if (fullName !== undefined) {
    updates.fullName = String(fullName || "").trim();
    if (!updates.fullName) throw new Error("Họ và tên đầy đủ không được để trống");
  } else if (updates.name && (!user.fullName || user.fullName === user.name)) {
    updates.fullName = updates.name;
  }
  if (phone !== undefined) updates.phone = normalizePhone(phone);
  if (email) {
    const eml = String(email).trim().toLowerCase();
    // Validate định dạng TRƯỚC khi tra trùng: trước đây email gõ sai kiểu
    // "abc@" vẫn lưu được, tới lúc cần dùng (khôi phục mật khẩu, thông báo)
    // mới vỡ. Regex đơn giản cùng mức với các form phía client.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(eml)) {
      throw new Error("Email không đúng định dạng");
    }
    if (eml !== (user.email || "")) {
      const emailExists = await findByEmail(eml);
      // Trùng với CHÍNH MÌNH (email lưu khác hoa/thường) thì không tính trùng.
      if (emailExists && emailExists.id !== userId) throw duplicateError("email");
    }
    updates.email = eml;
  }
  if (password) {
    validatePasswordForRole(password, user.role);
    if (!currentPassword) throw new Error("Vui lòng nhập mật khẩu hiện tại");
    const ok = user.passwordHash && (await bcrypt.compare(currentPassword, user.passwordHash));
    if (!ok) throw new Error("Mật khẩu hiện tại không đúng");
    updates.passwordHash = bcrypt.hashSync(password, 10);
    updates.passwordGenerated = false;
  }
  // Bộ đồ avatar / thú cưng: chỉ nhận id hợp lệ, `updatedAt` do server đóng dấu.
  const now = new Date().toISOString();
  const cleanAvatar = avatar === undefined ? undefined : sanitizeAvatar(avatar);
  const cleanPet = pet === undefined ? undefined : sanitizePet(pet);
  if (avatar !== undefined) {
    if (!cleanAvatar) throw new Error("Bộ đồ avatar không hợp lệ");
    // Anos Base/Demon King (mã 146/147) chỉ lưu được khi vai trò có
    // avatar_anos.view — kiểm ở server, không tin client đã ẩn thẻ.
    if (cleanAvatar.c === 146 || cleanAvatar.c === 147) {
      const permissions = await getRolePermissionsCached(user.role).catch(() => []);
      if (!permissions.includes("avatar_anos.view") && !permissions.includes("*")) {
        const err = new Error("Bạn chưa có quyền avatar_anos.view để chọn nhân vật Anos");
        err.status = 403;
        throw err;
      }
    }
    updates.avatar = { ...cleanAvatar, updatedAt: now };
  }
  if (pet !== undefined) {
    if (!cleanPet) throw new Error("Bộ đồ thú cưng không hợp lệ");
    updates.pet = { ...cleanPet, updatedAt: now };
  }

  // Lớp + giới tính của bé: server chỉ nhận MÃ tuổi ("kid-breeze"), không
  // nhận tuổi thật. `null`/rỗng = xoá; mã lạ thì báo 400 cho client thấy lỗi.
  if (ageCode !== undefined) {
    if (ageCode === null || ageCode === "") updates.ageCode = null;
    else {
      const code = normalizeAgeCode(ageCode);
      if (!code) throw new Error("Mã tuổi không hợp lệ");
      updates.ageCode = code;
    }
  }
  if (gender !== undefined) {
    if (gender === null || gender === "") updates.gender = null;
    else {
      const g = normalizeGender(gender);
      if (!g) throw new Error("Giới tính không hợp lệ");
      updates.gender = g;
    }
  }

  if (Object.keys(updates).length === 0) throw new Error("Không có gì để cập nhật");
  await getCollection(COLLECTION).updateOne({ id: userId }, { $set: updates });

  const updated = await getCollection(COLLECTION).findOne({ id: userId });
  return publicUser(updated);
}

/**
 * Dọn dữ liệu LIÊN QUAN của một user sắp bị xóa — dùng CHUNG cho xóa đơn lẻ
 * (removeUser) và xóa hàng loạt (removeUsersBulk) để hai đường không bao giờ
 * lệch hành vi. Mọi lệnh đều idempotent, lỗi ở một collection không chặn
 * phần còn lại (chỉ ghi warn ra log server).
 *
 * Được dọn (tham chiếu trực tiếp tới user, để lại là treo/lỗi phía còn lại):
 * phiên đăng nhập (refresh_tokens), thiết bị push (user_devices), liên kết
 * phụ huynh 2 chiều (parentLinks), kết bạn/lời mời (friendships), chặn
 * (userBlocks), phân công lớp của giáo viên (teacher_classes), thông báo
 * gửi TỚI user (notifications.toUserId) và trạng thái đã đọc chat
 * (chatReadStates).
 *
 * KHÔNG dọn (giữ lại làm dữ liệu lịch sử/thống kê — xóa đơn lẻ trước đây
 * cũng không đụng, và các trang thống kê không vỡ khi thiếu user):
 * results/examResults (lượt chơi + điểm), submissions (bài đã nộp),
 * userGameProgress/lessonProgress/user_badges/gardens/userPets/reminders
 * (tiến độ cá nhân), messages/conversations (nội dung chat — phía bên kia
 * vẫn cần lịch sử), reports (hồ sơ xử lý an toàn), assignments/documents/
 * lessons do giáo viên tạo.
 * CẢNH BÁO: initDatabase() TỰ SEED LẠI các tài khoản trong server/data/
 * users.json (hiện gồm user-001 "teacher" và user-002 "admin") mỗi lần
 * khởi động nếu chúng thiếu passwordHash — xóa các id seed này qua API sẽ
 * KHÔNG bền qua lần restart/deploy tiếp theo.
 */
export async function cleanupUserRelatedData(id) {
  const jobs = [
    ["refresh_tokens", { userId: id }],
    ["user_devices", { userId: id }],
    ["parentLinks", { $or: [{ parentId: id }, { studentId: id }] }],
    ["friendships", { $or: [{ requesterId: id }, { addresseeId: id }] }],
    ["userBlocks", { $or: [{ blockerId: id }, { blockedId: id }] }],
    ["teacher_classes", { teacherId: id }],
    ["notifications", { toUserId: id }],
    ["chatReadStates", { userId: id }],
  ];
  for (const [name, filter] of jobs) {
    try {
      await getCollection(name).deleteMany(filter);
    } catch (e) {
      console.warn(`[users] Dọn ${name} cho ${id} lỗi:`, e.message);
    }
  }
}

/**
 * Khoá/mở tài khoản tạm thời (Nguyên giao 2026-12-20): khoá thì đăng nhập
 * bị chặn 403 và mọi refresh token bị thu hồi ở route; dữ liệu giữ nguyên,
 * mở khoá là dùng lại bình thường. Không khoá tài khoản quản trị mặc định.
 */
export async function setUserSuspended(userId, suspended, reason = "") {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  if (suspended && user.id === "user-001") throw new Error("Không thể khoá tài khoản quản trị mặc định");
  const updates = suspended
    ? { suspendedAt: new Date().toISOString(), suspendedReason: String(reason || "").slice(0, 200) }
    : { suspendedAt: null, suspendedReason: null };
  await getCollection(COLLECTION).updateOne({ id: userId }, { $set: updates });
  return { id: userId, username: user.username, suspended: !!suspended };
}

export async function removeUser(id) {
  if (id === "user-001") throw new Error("Không thể xóa tài khoản quản trị mặc định");
  await cleanupUserRelatedData(id);
  await getCollection(COLLECTION).deleteOne({ id });
  return true;
}

/** Số id tối đa trong MỘT lần gọi xóa hàng loạt. */
export const BULK_DELETE_MAX_IDS = 100;

/**
 * Xóa HÀNG LOẠT tài khoản theo danh sách id (chỉ route admin gọi). Mỗi id
 * xử lý ĐỘC LẬP — một id lỗi không dừng cả batch. Bảo vệ cứng phía server:
 * - id trùng trong danh sách chỉ xử lý một lần;
 * - không xóa CHÍNH tài khoản đang gọi (selfId) → failed "cannot delete self";
 * - không xóa BẤT KỲ tài khoản role "admin" nào → failed "admin accounts are
 *   protected" (gồm cả guard user-001 sẵn có của removeUser);
 * - id không tồn tại → failed "not found".
 * User qua được các cổng trên thì xóa bằng ĐÚNG removeUser() của xóa đơn lẻ
 * (kèm dọn dữ liệu liên quan ở cleanupUserRelatedData).
 * @returns {Promise<{deleted: string[], failed: {id: string, reason: string}[]}>}
 */
export async function removeUsersBulk(ids, { selfId } = {}) {
  const deleted = [];
  const failed = [];
  const seen = new Set();
  for (const raw of ids) {
    const id = String(raw);
    if (seen.has(id)) continue;
    seen.add(id);
    if (selfId && id === selfId) {
      failed.push({ id, reason: "cannot delete self" });
      continue;
    }
    const user = await getCollection(COLLECTION).findOne({ id });
    if (!user) {
      failed.push({ id, reason: "not found" });
      continue;
    }
    if (user.role === "admin") {
      failed.push({ id, reason: "admin accounts are protected" });
      continue;
    }
    try {
      await removeUser(id);
      deleted.push(id);
    } catch (e) {
      failed.push({ id, reason: e.message });
    }
  }
  return { deleted, failed };
}

export async function resetPassword(userId, newPassword) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const pwd = String(newPassword || "").trim();
  if (!pwd) throw new Error("Mật khẩu không được để trống");
  validatePasswordForRole(pwd, user.role);
  await getCollection(COLLECTION).updateOne(
    { id: userId },
    { $set: { passwordHash: bcrypt.hashSync(pwd, 10), passwordGenerated: false }, $unset: { generatedPassword: "" } }
  );
  return true;
}

/**
 * Đặt lại mật khẩu cho TOÀN BỘ học sinh của một lớp (Nguyên yêu cầu
 * 18/12/2026) — đầu năm học / khi cả lớp quên mật khẩu, giáo viên không
 * phải reset từng em. Hai chế độ:
 *   mode "shared": cả lớp dùng chung một mật khẩu giáo viên tự đặt (≥6 ký tự).
 *   mode "random": mỗi em một mật khẩu riêng 6 chữ số tự sinh (dễ gõ cho
 *                  học sinh nhỏ, không trùng trong lớp).
 * chỉ lưu cờ passwordGenerated (không lưu mật khẩu plaintext);
 * không hiện ở bảng Người dùng/API danh sách — giáo viên phát mật khẩu
 * từ bảng kết quả ngay sau khi đặt lại (hiện một lần).
 * Chỉ đụng tài khoản role "student" đang thuộc lớp; trả
 * { count, students: [{ username, name, password }] } sắp theo họ tên.
 */
export async function resetClassStudentPasswords(classId, { mode = "random", password = "" } = {}) {
  const shared = mode === "shared";
  const sharedPwd = String(password || "").trim();
  if (shared && sharedPwd.length < 6) {
    throw new Error("Mật khẩu chung phải có ít nhất 6 ký tự");
  }
  const students = await getCollection(COLLECTION)
    .find({ role: "student", classId })
    .sort({ name: 1 })
    .toArray();
  if (!students.length) throw new Error("Lớp chưa có học sinh nào");

  const used = new Set();
  const nextRandom = () => {
    let pwd;
    do { pwd = String(crypto.randomInt(100000, 1000000)); } while (used.has(pwd));
    used.add(pwd);
    return pwd;
  };
  // Mật khẩu chung: băm một lần dùng cho cả lớp (cùng mật khẩu nên cùng
  // hash không lộ thêm thông tin gì ngoài việc chúng vốn đã giống nhau).
  const sharedHash = shared ? bcrypt.hashSync(sharedPwd, 10) : null;

  const result = [];
  for (const student of students) {
    const pwd = shared ? sharedPwd : nextRandom();
    await getCollection(COLLECTION).updateOne(
      { id: student.id },
      { $set: { passwordHash: shared ? sharedHash : bcrypt.hashSync(pwd, 10), passwordGenerated: true }, $unset: { generatedPassword: "" } },
    );
    result.push({ username: student.username, name: student.name, password: pwd });
  }
  return { count: result.length, students: result };
}

/**
 * Đổi mật khẩu của CHÍNH tài khoản đang đăng nhập — khác resetPassword (admin ép
 * mật khẩu mới không cần mật khẩu cũ). Người dùng phải chứng minh mật khẩu hiện
 * tại, nên đây là chỗ thay cho "Mã PIN" mà trang quản trị cũ chỉ giữ trong
 * localStorage của trình duyệt.
 * Trả về document người dùng sau khi đổi để route cấp lại refresh token.
 */
export async function changePassword(userId, { currentPassword, newPassword } = {}) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const cur = String(currentPassword || "");
  const nw = String(newPassword || "").trim();
  if (!user.passwordHash) throw new Error("Tài khoản này chưa có mật khẩu, hãy dùng Đăng xuất");
  if (!cur) throw new Error("Vui lòng nhập mật khẩu hiện tại");
  if (!nw) throw new Error("Mật khẩu mới không được để trống");
  validatePasswordForRole(nw, user.role);
  const ok = await bcrypt.compare(cur, user.passwordHash);
  if (!ok) throw new Error("Mật khẩu hiện tại không đúng");
  if (cur === nw) throw new Error("Mật khẩu mới trùng với mật khẩu hiện tại");
  await getCollection(COLLECTION).updateOne(
    { id: userId },
    { $set: { passwordHash: bcrypt.hashSync(nw, 10), passwordGenerated: false, updatedAt: new Date().toISOString() }, $unset: { generatedPassword: "" } }
  );
  return getCollection(COLLECTION).findOne({ id: userId });
}

export async function getCoins(userId) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  return user.coins || 0;
}

export async function addCoins(userId, amount) {
  if (typeof amount !== "number") throw new Error("amount must be a number");
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const newCoins = Math.max(0, (user.coins || 0) + amount);
  await getCollection(COLLECTION).updateOne({ id: userId }, { $set: { coins: newCoins } });
  return newCoins;
}

export async function updateUserRole(userId, newRole) {
  const role = normalizeRole(newRole);
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  if (user.id === "user-001") throw new Error("Không thể thay đổi vai trò tài khoản quản trị mặc định");
  const roleSet = { role };
  // Đổi sang học sinh mà chưa có mã thì cấp luôn, để response có studentCode.
  if (role === "student" && !user.studentCode) {
    roleSet.studentCode = await generateStudentCode();
  }
  await getCollection(COLLECTION).updateOne({ id: userId }, { $set: roleSet });
  return publicUser({ ...user, ...roleSet });
}

export async function updateUser(userId, { name, fullName, phone, email, role, username, classId }) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");

  const updates = {};
  if (username !== undefined && normalizeUsername(username) !== normalizeUsername(user.username)) {
    // Chỉ kiểm luật chuẩn khi THẬT SỰ đổi tên đăng nhập: tài khoản cũ
    // tên có dấu/khoảng trắng sửa thông tin khác (hoặc gửi lại đúng tên
    // cũ) không bị chặn. Tên mới phải hợp lệ + chưa ai dùng.
    const uname = validateUsername(username);
    const clash = await findByUsername(uname);
    if (clash && clash.id !== userId) throw duplicateError("username");
    updates.username = uname;
  }
  if (name) updates.name = String(name).trim();
  if (fullName !== undefined) {
    updates.fullName = String(fullName || "").trim();
    if (!updates.fullName) throw new Error("Họ và tên đầy đủ không được để trống");
  } else if (updates.name && (!user.fullName || user.fullName === user.name)) {
    updates.fullName = updates.name;
  }
  if (phone !== undefined) updates.phone = normalizePhone(phone);
  if (email !== undefined) {
    const eml = String(email || "").trim().toLowerCase();
    if (eml && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(eml)) throw new Error("Email không đúng định dạng");
    if (eml && eml !== (user.email || "")) {
      const emailExists = await findByEmail(eml);
      if (emailExists) throw duplicateError("email");
    }
    updates.email = eml || null;
  }
  if (role && user.id !== "user-001") {
    updates.role = normalizeRole(role);
    if (updates.role === "student" && !user.studentCode) {
      updates.studentCode = await generateStudentCode();
    }
  }

  if (classId !== undefined) {
    if (user.role !== "student") throw new Error("Chỉ học sinh mới thuộc lớp học");
    if (!classId) updates.classId = null;
    else {
      const cls = await getCollection("classes").findOne({ id: String(classId), status: { $ne: "ARCHIVED" } });
      if (!cls) throw new Error("Lớp học không tồn tại hoặc đã lưu trữ");
      updates.classId = cls.id;
    }
  }
  if (Object.keys(updates).length === 0) throw new Error("Không có gì để cập nhật");
  await getCollection(COLLECTION).updateOne({ id: userId }, { $set: updates });

  const updated = await getCollection(COLLECTION).findOne({ id: userId });
  return publicUser(updated);
}

/** 1 sao = 20.000 coin (sao là đơn vị lớn hơn coin). */
export const STAR_TO_COIN_RATE = 20000;

// ── XP / Level ────────────────────────────────────────────────────────────
// Hằng số XP/level dùng chung để hồ sơ người dùng không bị lệch giữa các service.
export const XP_PER_LEVEL = 120;

/** Level = floor(xp / XP_PER_LEVEL) + 1 */
export function levelFromXp(xp) {
  return Math.floor(Math.max(0, Number(xp) || 0) / XP_PER_LEVEL) + 1;
}

/** XP cần để lên level tiếp theo (đã trừ phần XP của level hiện tại). */
export function xpIntoLevel(xp) {
  return Math.max(0, (Number(xp) || 0) % XP_PER_LEVEL);
}

export async function getXp(userId) {
  // XP CHUẨN = stats.totalXP — tổng `experience` trong userGameProgress (Nguyên
  // chốt 2026-11-02), KHÔNG phải users.xp. Cấp độ cũng tính từ số chuẩn này để
  // Hồ sơ / Thành tựu / /auth/me/xp luôn khớp nhau.
  const xp = await getTotalExperience(userId);
  return { xp, level: levelFromXp(xp), xpIntoLevel: xpIntoLevel(xp), xpPerLevel: XP_PER_LEVEL };
}

/**
 * Cộng XP cho user và trả về mức tiến độ mới (theo XP CHUẨN).
 * Trả về `awarded: 0` nếu amount không hợp lệ — XP chỉ được cấp ở server.
 *
 * Ghi HAI nơi để mọi luồng cũ/mới đều nhất quán:
 *  (a) `users.xp` — bản ghi phụ như trước (giữ tương thích dữ liệu cũ);
 *  (b) NGUỒN CHUẨN stats.totalXP — cộng vào bản ghi sổ `XP_LEDGER_GAME_ID`
 *      trong userGameProgress qua incrementExperience. Chỉ cộng khi gained > 0
 *      (addXp chỉ dùng để thưởng). Nhờ (b), XP nhiệm vụ / bài tập / ván chơi
 *      do server cấp đều tính vào cùng một tổng với experience tiến độ game.
 */
export async function addXp(userId, amount) {
  const gained = Math.floor(Number(amount));
  if (!Number.isFinite(gained) || gained === 0) {
    return { awarded: 0, ...(await getXp(userId)) };
  }
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");

  const prevXp = await getTotalExperience(userId);
  const prevLevel = levelFromXp(prevXp);

  await getCollection(COLLECTION).updateOne(
    { id: userId },
    { $set: { xp: Math.max(0, (user.xp || 0) + gained) } }
  );
  if (gained > 0) {
    await incrementExperience(userId, XP_LEDGER_GAME_ID, gained);
  }

  const now = await getXp(userId);
  return {
    awarded: gained,
    ...now,
    leveledUp: now.level > prevLevel,
  };
}

/**
 * ── Wallet (coin + sao chung một API) ─────────────────────────────────────
 * Coin và sao trước đây nằm ở hai endpoint riêng (`/me/coins`, `/me/stars`);
 * gộp lại thành một vì mọi giao dịch (đổi sao ↔ coin, đổi thành tựu) đều chạm
 * cả hai loại tiền và cần được ghi trong một lần update.
 */
function walletFrom(user) {
  return { coins: user?.coins || 0, stars: user?.stars || 0 };
}

/**
 * @param {{coins?: number, stars?: number}} delta số cộng thêm (âm = trừ bớt)
 * @returns {Promise<{coins: number, stars: number}>} số dư mới
 */
export async function adjustWallet(userId, delta = {}) {
  const coins = Math.floor(Number(delta?.coins) || 0);
  const stars = Math.floor(Number(delta?.stars) || 0);
  if (coins === 0 && stars === 0) throw new Error("Thay đổi ví không hợp lệ");

  const col = getCollection(COLLECTION);
  const user = await col.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  if (coins < 0 && (user.coins || 0) + coins < 0) throw new Error("Không đủ coin");
  if (stars < 0 && (user.stars || 0) + stars < 0) throw new Error("Không đủ sao");

  const inc = {};
  if (coins) inc.coins = coins;
  if (stars) inc.stars = stars;
  await col.updateOne({ id: userId }, { $inc: inc });
  return walletFrom(await col.findOne({ id: userId }));
}

/** amount bỏ trống = đổi toàn bộ số đang có. */
function clampAmount(raw, max) {
  if (raw === undefined || raw === null || raw === "") return max;
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
}

/**
 * Đổi qua lại giữa coin và sao theo tỷ giá STAR_TO_COIN_RATE.
 *coin → sao làm theo chẵn lần (coin lẻ giữ lại trong ví), sao → coin nhân thẳng.
 *
 * @param {"coinToStar"|"starToCoin"} direction
 * @returns {Promise<{coins:number, stars:number, spent:number, gained:number, kept:number}>}
 */
export async function exchangeWallet(userId, { direction, amount } = {}) {
  const col = getCollection(COLLECTION);
  const user = await col.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");

  const toStar = direction === "coinToStar";
  const fromBalance = toStar ? user.coins || 0 : user.stars || 0;
  const wanted = clampAmount(amount, fromBalance);

  let spent;
  let gained;
  if (toStar) {
    if (wanted <= 0) throw new Error("Bạn không có coin để đổi");
    gained = Math.floor(wanted / STAR_TO_COIN_RATE);
    if (gained <= 0) {
      throw new Error(`Cần ${STAR_TO_COIN_RATE.toLocaleString("vi-VN")} coin để đổi được 1 sao`);
    }
    // Chỉ trừ đúng phần chẵn — coin lẻ vẫn nằm lại trong ví.
    spent = gained * STAR_TO_COIN_RATE;
  } else {
    if (wanted <= 0) throw new Error("Bạn không có sao để đổi");
    spent = wanted;
    gained = wanted * STAR_TO_COIN_RATE;
  }

  // Điều kiện $gte trên chính loại tiền đang trừ → two request song song
  // không thể cùng tiêu một số dư.
  const filter = { id: userId };
  filter[toStar ? "coins" : "stars"] = { $gte: spent };
  const inc = toStar
    ? { coins: -spent, stars: gained }
    : { stars: -spent, coins: gained };

  const res = await col.updateOne(filter, { $inc: inc });
  if (res.modifiedCount === 0) throw new Error("Số dư vừa thay đổi, vui lòng thử lại");

  const after = await col.findOne({ id: userId });
  return { ...walletFrom(after), spent, gained, kept: wanted - spent };
}

/**
 * Đổi sao lấy một thành tựu trong danh mục. Sao bị trừ vĩnh viễn, huy hiệu
 * lưu vào `user.achievements` (id + thời điểm đổi).
 */
export async function redeemAchievement(userId, achievementId) {
  const item = findRedeemAchievement(String(achievementId || ""));
  if (!item) throw new Error("Thành tựu không tồn tại");

  const col = getCollection(COLLECTION);
  const res = await col.updateOne(
    { id: userId, stars: { $gte: item.stars }, achievements: { $not: { $elemMatch: { id: item.id } } } },
    { $inc: { stars: -item.stars }, $push: { achievements: { id: item.id, at: new Date().toISOString() } } }
  );
  if (res.modifiedCount === 0) {
    const user = await col.findOne({ id: userId });
    if (!user) throw new Error("Không tìm thấy người dùng");
    if ((user.achievements || []).some((a) => a.id === item.id)) {
      throw new Error("Bạn đã sở hữu thành tựu này");
    }
    throw new Error(`Cần ${item.stars} sao để đổi "${item.title}"`);
  }

  const after = await col.findOne({ id: userId });
  return { ...walletFrom(after), achievement: item };
}

/** Đọc ví: số dư, tỷ giá, catalog + thành tựu đã đổi, trạng thái quà sao hôm nay. */
export async function getWallet(userId) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const date = todayKey();
  return {
    ...walletFrom(user),
    rate: { starToCoin: STAR_TO_COIN_RATE },
    shop: REDEEM_ACHIEVEMENTS,
    achievements: (user.achievements || []).map((a) => ({ id: a.id, at: a.at })),
    dailyGift: { claimedToday: user.lastStarGiftOn === date, date },
  };
}

/** Quà ngày: ngẫu nhiên trong khoảng này (đổi ở đây nếu muốn cố định). */
export const DAILY_GIFT_MIN = 5;
export const DAILY_GIFT_MAX = 10;

/** Ngày UTC theo chuẩn YYYY-MM-DD — dùng làm mốc "đã nhận quà hôm nay". */
function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Tặng sao mỗi ngày, mỗi người 1 lần.
 *
 * Dùng `updateOne` có điều kiện `lastStarGiftOn != hôm nay` + `$inc` nên an toàn
 * kể cả khi gọi song song nhiều lần (chỉ 1 request nhận được quà).
 *
 * @returns {{claimed: boolean, alreadyClaimed?: boolean, amount?: number, stars: number, date: string}}
 */
export async function claimDailyStarGift(userId) {
  const col = getCollection(COLLECTION);
  const user = await col.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");

  const date = todayKey();
  // Nguyên chốt 08/12: biến `claimed` là công tắc hiện hộp quà ở client —
  // claimed=true nghĩa là KHÔNG hiện hộp quà (admin không nhận quà hằng
  // ngày, hoặc đã nhận hôm nay rồi); claimed=false kèm `amount` là vừa
  // nhận xong, client mới mở modal. Admin: không cộng sao, không ghi
  // lastStarGiftOn.
  if (user.role === "admin") {
    return { claimed: true, reason: "admin", stars: user.stars || 0, date };
  }
  if (user.lastStarGiftOn === date) {
    return { claimed: true, alreadyClaimed: true, stars: user.stars || 0, date };
  }

  const amount = DAILY_GIFT_MIN + Math.floor(Math.random() * (DAILY_GIFT_MAX - DAILY_GIFT_MIN + 1));
  const res = await col.updateOne(
    { id: userId, lastStarGiftOn: { $ne: date } },
    { $inc: { stars: amount }, $set: { lastStarGiftOn: date } }
  );

  if (res.modifiedCount === 0) {
    // Request song song đã " giành" quà trước → coi như đã nhận.
    const after = await col.findOne({ id: userId });
    return { claimed: true, alreadyClaimed: true, stars: after?.stars || 0, date };
  }

  const after = await col.findOne({ id: userId });
  return { claimed: false, amount, stars: after?.stars || 0, date };
}

/**
 * ── Vé (tickets) ──────────────────────────────────────────────────────────
 * Vé là phần thưởng client ĐÃ gọi từ lâu qua `ticketService`
 * (GET/POST /api/auth/me/tickets, POST /api/auth/me/tickets/:id/use):
 * DailyGift quay ra vé, game thắng (accuracy ≥ 80%) tặng 1 vé. Trước đây
 * server không có endpoint nên mọi lần cộng vé đều 404 thầm. Nay lưu thật
 * trên doc user: `tickets: [{ id, source, createdAt, usedAt }]` — vé chưa
 * dùng mới tính là "đang có"; dùng vé = đóng dấu `usedAt`, không xoá bản
 * ghi để còn truy vết.
 */
export const MAX_TICKETS_PER_ADD = 20;

function ticketState(user) {
  const all = Array.isArray(user?.tickets) ? user.tickets : [];
  const available = all
    .filter((t) => t && !t.usedAt)
    .map((t) => ({ id: t.id, source: t.source || "reward", createdAt: t.createdAt }));
  return { tickets: available, count: available.length, usedCount: all.length - available.length };
}

/** Vé hiện có của user: danh sách vé chưa dùng + tổng số. */
export async function getTickets(userId) {
  const user = await getCollection(COLLECTION).findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  return ticketState(user);
}

/** Cộng `amount` vé mới (1..MAX_TICKETS_PER_ADD mỗi lần gọi). */
export async function addTickets(userId, amount) {
  const n = Math.floor(Number(amount) || 0);
  if (n < 1 || n > MAX_TICKETS_PER_ADD) {
    throw new Error(`Số vé mỗi lần cộng phải từ 1 đến ${MAX_TICKETS_PER_ADD}`);
  }
  const col = getCollection(COLLECTION);
  const user = await col.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const now = new Date().toISOString();
  const fresh = Array.from({ length: n }, () => ({
    id: uid("ticket"), source: "reward", createdAt: now, usedAt: null,
  }));
  await col.updateOne({ id: userId }, { $push: { tickets: { $each: fresh } } });
  const after = await col.findOne({ id: userId });
  return ticketState(after);
}

/** Dùng 1 vé: đóng dấu usedAt. Vé không tồn tại → lỗi có `status` 404. */
export async function useTicket(userId, ticketId) {
  const col = getCollection(COLLECTION);
  const user = await col.findOne({ id: userId });
  if (!user) throw new Error("Không tìm thấy người dùng");
  const all = Array.isArray(user.tickets) ? user.tickets : [];
  const ticket = all.find((t) => t && t.id === ticketId);
  if (!ticket) {
    const err = new Error("Không tìm thấy vé");
    err.status = 404;
    throw err;
  }
  if (ticket.usedAt) throw new Error("Vé đã được sử dụng");
  const usedAt = new Date().toISOString();
  await col.updateOne(
    { id: userId, "tickets.id": ticketId },
    { $set: { "tickets.$.usedAt": usedAt } },
  );
  const after = await col.findOne({ id: userId });
  return { ...ticketState(after), used: { id: ticketId, usedAt } };
}
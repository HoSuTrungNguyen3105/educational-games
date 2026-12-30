// services/classAccessService.js
//
// Mục 9: mã QR lớp/phụ huynh CÓ HẠN + chống thử mã + nhập Excel xem trước.
//
// Mã mới lưu ở collection `class_access_codes`, chỉ lưu HASH của mã
// (mã gốc chỉ trả về đúng một lần lúc tạo để hiện QR/in ra). Mỗi mã có
// hạn dùng, giới hạn lượt dùng và thu hồi được ngay. Mã cũ (mã lớp
// `classes.code`, mã phụ huynh 6 số `users.parentLinkCode`) vẫn dùng được
// qua các đường cũ nhưng nay đi qua cùng bộ chống thử mã ở đây.
//
// Phạm vi quyền (chốt ở backend từng request):
//   - admin: mọi lớp/học sinh, nhập mọi vai trò.
//   - teacher: chỉ lớp mình phụ trách (teacher_classes), chỉ nhập học
//     sinh vào lớp của mình, tạo mã phụ huynh cho học sinh lớp mình.
//   - student: tự tạo mã phụ huynh cho chính mình, dùng mã lớp để vào lớp.
//   - parent: dùng mã phụ huynh để liên kết con đã được cấp mã.

import bcrypt from "bcryptjs";
import { getCollection } from "../db.js";
import { config } from "../config.js";
import { uid } from "../utils/id.js";
import { httpError, clientIp } from "../utils/response.js";
import { createUser } from "./authService.js";
import * as classService from "./classService.js";
import {
  AttemptLimiter, accessCodeStatus, classifyImportRows, formatAccessCode,
  decryptAccessCode, encryptAccessCode, generateAccessCode, hashAccessCode, isAccessCodeShape, normalizeAccessCode,
  normalizeCodeOptions, summarizeImport, IMPORT_MAX_ROWS,
} from "./classAccessLogic.js";

const CODES = "class_access_codes";
const LINKS = "parentLinks";
const LINK_HISTORY = "parentLinkHistory";

// ── Chống thử mã ──────────────────────────────────────────────────────────
// Hai lớp: theo IP+tài khoản (8 lần sai/15 phút → khoá 15 phút) và theo IP
// thuần (30 lần sai/15 phút, chặn một máy dò nhiều tài khoản). Đăng ký phụ
// huynh chưa có tài khoản thì khoá theo IP.
const accountLimiter = new AttemptLimiter({ maxFails: 8 });
const ipLimiter = new AttemptLimiter({ maxFails: 30 });

function attemptKeys(req, actorId) {
  const ip = clientIp(req) || "unknown";
  return { ip: `ip:${ip}`, account: `acct:${ip}:${actorId || "anon"}` };
}

/** Ném 429 kèm retryAfterSec nếu đang bị khoá thử mã. */
export function assertCodeAttemptAllowed(req, actorId) {
  const keys = attemptKeys(req, actorId);
  const wait = accountLimiter.retryAfterSec(keys.account) ?? ipLimiter.retryAfterSec(keys.ip);
  if (wait) {
    const err = httpError(`Nhập sai mã quá nhiều lần. Thử lại sau ${Math.ceil(wait / 60)} phút`, 429);
    err.retryAfterSec = wait;
    throw err;
  }
}

export function recordCodeFailure(req, actorId) {
  const keys = attemptKeys(req, actorId);
  accountLimiter.recordFailure(keys.account);
  ipLimiter.recordFailure(keys.ip);
}

export function recordCodeSuccess(req, actorId) {
  const keys = attemptKeys(req, actorId);
  accountLimiter.recordSuccess(keys.account);
  // Không xoá bộ đếm IP: một lần đúng không xoá lịch sử dò từ máy đó.
}

// ── Phạm vi lớp/học sinh theo vai trò ─────────────────────────────────────

async function teacherClassIds(teacherId) {
  const mappings = await getCollection("teacher_classes").find({ teacherId }).toArray();
  return new Set(mappings.map((m) => String(m.classId)));
}

async function assertCanManageClass(actor, classId) {
  const cls = await classService.getClassById(classId);
  if (!cls) throw httpError("Không tìm thấy lớp", 404);
  if (actor.role === "admin") return cls;
  if (actor.role === "teacher" && (await classService.isClassTeacher(actor.sub, classId))) return cls;
  throw httpError("Chỉ giáo viên của lớp mới quản lý mã của lớp này", 403);
}

async function assertCanManageStudent(actor, studentId) {
  const student = await getCollection("users").findOne({ id: studentId });
  if (!student || student.role !== "student") throw httpError("Không tìm thấy học sinh", 404);
  if (actor.role === "admin") return student;
  if (actor.role === "student" && actor.sub === studentId) return student;
  if (actor.role === "teacher" && student.classId
      && (await classService.isClassTeacher(actor.sub, student.classId))) return student;
  throw httpError("Bạn không phụ trách học sinh này", 403);
}

function publicCode(doc, now = Date.now()) {
  if (!doc) return doc;
  const { _id, codeHash, codeCipher, ...rest } = doc;
  // canReveal=false là mã cũ chỉ lưu hash: không khôi phục QR được nữa.
  return { ...rest, canReveal: Boolean(codeCipher), status: accessCodeStatus(doc, now) };
}

// ── Tạo / liệt kê / thu hồi mã ────────────────────────────────────────────

export async function createAccessCode(actor, { kind, classId, studentId, expiresInHours, maxUses, label } = {}) {
  if (!["class", "parent"].includes(kind)) throw httpError("Loại mã không hợp lệ", 400);
  let target = {};
  if (kind === "class") {
    if (!classId) throw httpError("Thiếu lớp để tạo mã", 400);
    const cls = await assertCanManageClass(actor, classId);
    if (cls.status !== "ACTIVE") throw httpError("Lớp đã đóng, không tạo mã vào lớp được", 400);
    target = { classId: cls.id, className: cls.name, classCode: cls.code };
  } else {
    const targetStudentId = studentId || (actor.role === "student" ? actor.sub : null);
    if (!targetStudentId) throw httpError("Thiếu học sinh để tạo mã phụ huynh", 400);
    const student = await assertCanManageStudent(actor, targetStudentId);
    target = { studentId: student.id, studentName: student.name };
  }

  const opts = normalizeCodeOptions(kind, { expiresInHours, maxUses });
  const now = new Date();
  // Sinh mã tới khi hash chưa trùng (xác suất trùng gần như 0, vòng lặp là chốt an toàn).
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generateAccessCode();
    const doc = {
      id: uid("cac"),
      kind,
      ...target,
      codeHash: hashAccessCode(code),
      codeCipher: encryptAccessCode(code, config.jwtSecret),
      codeHint: `••••-${normalizeAccessCode(code).slice(-2)}`,
      label: String(label || "").trim().slice(0, 80),
      maxUses: opts.maxUses,
      usedCount: 0,
      expiresAt: new Date(now.getTime() + opts.expiresInHours * 3600 * 1000).toISOString(),
      revokedAt: null,
      createdBy: actor.sub,
      createdByRole: actor.role,
      createdAt: now.toISOString(),
      lastUsedAt: null,
    };
    try {
      await getCollection(CODES).insertOne(doc);
      // Mã gốc CHỈ xuất hiện ở response này — client hiện QR + nút in/sao chép.
      return { ...publicCode(doc), code: formatAccessCode(code) };
    } catch (e) {
      if (e?.code !== 11000) throw e; // trùng hash → sinh mã khác
    }
  }
  throw httpError("Không tạo được mã, thử lại sau", 500);
}

export async function listAccessCodes(actor, { classId, studentId } = {}) {
  const query = {};
  if (classId) {
    await assertCanManageClass(actor, classId);
    query.classId = classId;
    query.kind = "class";
  } else if (studentId || actor.role === "student") {
    const targetId = studentId || actor.sub;
    await assertCanManageStudent(actor, targetId);
    query.studentId = targetId;
    query.kind = "parent";
  } else if (actor.role === "admin") {
    // Admin xem toàn bộ mã gần đây.
  } else if (actor.role === "teacher") {
    const ids = [...(await teacherClassIds(actor.sub))];
    query.$or = [{ classId: { $in: ids } }, { createdBy: actor.sub }];
  } else {
    throw httpError("Bạn không có quyền xem danh sách mã", 403);
  }
  const docs = await getCollection(CODES).find(query).sort({ createdAt: -1 }).limit(200).toArray();
  return docs.map((d) => publicCode(d));
}

/** Xem lại mã gốc/QR: chỉ người quản lý được mã và chỉ khi mã còn dùng được. */
export async function revealAccessCode(actor, id) {
  const doc = await getCollection(CODES).findOne({ id: String(id || "") });
  if (!doc) throw httpError("Không tìm thấy mã", 404);
  await assertCanRevoke(actor, doc);
  if (accessCodeStatus(doc) !== "active") throw httpError("Mã không còn dùng được", 410);
  const code = decryptAccessCode(doc.codeCipher, config.jwtSecret);
  if (!code) throw httpError("Mã cũ chỉ lưu bản băm nên không hiện lại QR được; hãy tạo mã mới", 410);
  return { ...publicCode(doc), code: formatAccessCode(code) };
}

// Mở lại QR: bắt nhập lại mật khẩu tài khoản hiện tại (admin/giáo viên quản
// lý lớp). Mã có cipher thì hiện đúng mã cũ; mã cũ hash-only không khôi
// phục được nên cấp mã MỚI cùng đối tượng/hạn/lượt còn lại + thu hồi mã cũ.
const reopenLimiter = new AttemptLimiter({ maxFails: 5 });
export function assertReopenAllowed(req, actorId) {
  const { account } = attemptKeys(req, actorId);
  const wait = reopenLimiter.retryAfterSec(`reopen:${account}`);
  if (wait) { const e = httpError(`Nhập sai mật khẩu quá nhiều lần. Thử lại sau ${Math.ceil(wait / 60)} phút`, 429); e.retryAfterSec = wait; throw e; }
}
export function recordReopenFailure(req, actorId) { reopenLimiter.recordFailure(`reopen:${attemptKeys(req, actorId).account}`); }
export function recordReopenSuccess(req, actorId) { reopenLimiter.recordSuccess(`reopen:${attemptKeys(req, actorId).account}`); }

export async function reopenAccessCode(actor, id, password) {
  const doc = await getCollection(CODES).findOne({ id: String(id || "") });
  if (!doc) throw httpError("Không tìm thấy mã", 404);
  await assertCanRevoke(actor, doc);
  if (accessCodeStatus(doc) !== "active") throw httpError("Mã không còn dùng được", 410);
  const user = await getCollection("users").findOne({ id: actor.sub });
  const ok = user?.passwordHash && password && (await bcrypt.compare(String(password), user.passwordHash));
  if (!ok) throw httpError("Mật khẩu không đúng, chưa hiện mã QR", 401);
  const code = decryptAccessCode(doc.codeCipher, config.jwtSecret);
  if (code) return { ...publicCode(doc), code: formatAccessCode(code), replaced: false };
  const remaining = Math.max(1, (doc.maxUses || 1) - (doc.usedCount || 0));
  for (let attempt = 0; attempt < 10; attempt++) {
    const fresh = generateAccessCode();
    const { _id, codeHash, codeCipher, ...rest } = doc;
    const next = { ...rest, id: uid("cac"), codeHash: hashAccessCode(fresh),
      codeCipher: encryptAccessCode(fresh, config.jwtSecret),
      codeHint: `••••-${normalizeAccessCode(fresh).slice(-2)}`,
      maxUses: remaining, usedCount: 0, revokedAt: null, lastUsedAt: null,
      createdBy: actor.sub, createdByRole: actor.role, createdAt: new Date().toISOString(),
      replacedFromId: doc.id };
    try {
      await getCollection(CODES).insertOne(next);
      await getCollection(CODES).updateOne({ id: doc.id },
        { $set: { revokedAt: new Date().toISOString(), revokedBy: actor.sub, replacedById: next.id } });
      return { ...publicCode(next), code: formatAccessCode(fresh), replaced: true,
        message: "Mã cũ chỉ lưu bản băm nên không khôi phục được; đã cấp mã mới cùng hạn và lượt còn lại, mã cũ đã thu hồi." };
    } catch (e) { if (e?.code !== 11000) throw e; }
  }
  throw httpError("Không cấp lại được mã, thử lại sau", 500);
}

async function assertCanRevoke(actor, doc) {
  if (actor.role === "admin" || doc.createdBy === actor.sub) return;
  if (doc.kind === "class") { await assertCanManageClass(actor, doc.classId); return; }
  await assertCanManageStudent(actor, doc.studentId);
}

export async function revokeAccessCodes(actor, ids) {
  const list = [...new Set((Array.isArray(ids) ? ids : [ids]).filter(Boolean).map(String))];
  if (!list.length) throw httpError("Chưa chọn mã nào để thu hồi", 400);
  if (list.length > 200) throw httpError("Tối đa 200 mã mỗi lần thu hồi", 400);
  const docs = await getCollection(CODES).find({ id: { $in: list } }).toArray();
  const revoked = [];
  const failed = [];
  for (const id of list) {
    const doc = docs.find((d) => d.id === id);
    if (!doc) { failed.push({ id, message: "Không tìm thấy mã" }); continue; }
    try {
      await assertCanRevoke(actor, doc);
    } catch (e) {
      failed.push({ id, message: e.message });
      continue;
    }
    if (!doc.revokedAt) {
      await getCollection(CODES).updateOne(
        { id }, { $set: { revokedAt: new Date().toISOString(), revokedBy: actor.sub } },
      );
    }
    revoked.push(id);
  }
  return { revoked, failed };
}

// ── Dùng mã ───────────────────────────────────────────────────────────────

async function findCodeDoc(code) {
  if (!isAccessCodeShape(code)) return null;
  return getCollection(CODES).findOne({ codeHash: hashAccessCode(code) });
}

/** Kiểm mã còn dùng được mà KHÔNG tiêu lượt (trang quét QR xem trước). */
export async function peekAccessCode(code) {
  const doc = await findCodeDoc(code);
  if (!doc) throw httpError("Mã không hợp lệ hoặc đã hết hạn", 404);
  const status = accessCodeStatus(doc);
  if (status !== "active") {
    throw httpError(
      status === "expired" ? "Mã đã hết hạn, xin mã mới từ giáo viên"
        : status === "revoked" ? "Mã đã bị thu hồi, xin mã mới từ giáo viên"
          : "Mã đã hết lượt dùng, xin mã mới từ giáo viên",
      410,
    );
  }
  return {
    kind: doc.kind,
    className: doc.className || null,
    studentName: doc.studentName || null,
    expiresAt: doc.expiresAt,
    remainingUses: Math.max(0, doc.maxUses - doc.usedCount),
  };
}

/** Tiêu một lượt dùng nguyên tử: hết hạn/thu hồi/hết lượt giữa chừng → thua. */
async function claimUse(doc) {
  const now = new Date().toISOString();
  const res = await getCollection(CODES).findOneAndUpdate(
    {
      id: doc.id,
      revokedAt: null,
      expiresAt: { $gt: now },
      $expr: { $lt: ["$usedCount", "$maxUses"] },
    },
    { $inc: { usedCount: 1 }, $set: { lastUsedAt: now } },
    { returnDocument: "after" },
  );
  return res?.value || res || null;
}

async function releaseUse(docId) {
  await getCollection(CODES).updateOne(
    { id: docId, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } },
  ).catch(() => {});
}

/** Học sinh dùng mã lớp có hạn để vào lớp. */
export async function redeemClassCode(studentId, code) {
  const doc = await findCodeDoc(code);
  if (!doc || doc.kind !== "class") throw httpError("Mã lớp không hợp lệ hoặc đã hết hạn", 404);
  const cls = await classService.getClassById(doc.classId);
  if (!cls) throw httpError("Lớp của mã này không còn tồn tại", 404);
  if (cls.status !== "ACTIVE") throw httpError("Lớp đã đóng", 400);
  const claimed = await claimUse(doc);
  if (!claimed) throw httpError("Mã lớp đã hết hạn, bị thu hồi hoặc hết lượt dùng", 410);
  try {
    await classService.setStudentClass(studentId, cls.id);
  } catch (e) {
    await releaseUse(doc.id);
    throw e;
  }
  return { classId: cls.id, className: cls.name, classCode: cls.code };
}

/** Phụ huynh dùng mã có hạn để liên kết với đúng học sinh được cấp mã. */
export async function redeemParentCode(parentId, code) {
  const doc = await findCodeDoc(code);
  if (!doc || doc.kind !== "parent") throw httpError("Mã liên kết không hợp lệ hoặc đã hết hạn", 404);
  const student = await getCollection("users").findOne({ id: doc.studentId });
  if (!student || student.role !== "student") throw httpError("Học sinh của mã này không còn tồn tại", 404);
  const existing = await getCollection(LINKS).findOne({ parentId, studentId: student.id });
  if (existing) throw httpError("Bạn đã liên kết với học sinh này rồi", 409);
  const claimed = await claimUse(doc);
  if (!claimed) throw httpError("Mã liên kết đã hết hạn, bị thu hồi hoặc hết lượt dùng", 410);
  const link = {
    id: uid("plink"),
    parentId,
    studentId: student.id,
    relationship: "guardian",
    status: "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  try {
    await getCollection(LINKS).insertOne(link);
  } catch (e) {
    await releaseUse(doc.id);
    throw e;
  }
  await getCollection(LINK_HISTORY).insertOne({
    id: uid("plinkhist"), action: "link", parentId, studentId: student.id,
    relationship: link.relationship, status: link.status,
    actorId: parentId, actorRole: "parent", via: "class-access-code",
    at: new Date().toISOString(),
  }).catch(() => {});
  return { studentId: student.id, studentName: student.name, linkId: link.id };
}

/**
 * Đường dùng mã thống nhất cho trang quét QR: học sinh → vào lớp,
 * phụ huynh → liên kết con. Mã cũ (mã lớp / 6 số) do route cũ xử lý,
 * ở đây chỉ nhận mã có hạn để không nhân đôi luật.
 */
export async function redeemAccessCode(actor, code) {
  if (actor.role === "student") {
    return { kind: "class", ...(await redeemClassCode(actor.sub, code)) };
  }
  if (actor.role === "parent") {
    return { kind: "parent", ...(await redeemParentCode(actor.sub, code)) };
  }
  throw httpError("Tài khoản giáo viên/quản trị không dùng mã này — mã dành cho học sinh vào lớp hoặc phụ huynh liên kết con", 403);
}

// ── Nhập Excel/CSV: xem trước + nhập thật ─────────────────────────────────

async function importContext(actor, { defaultClassId, defaultPassword } = {}) {
  const [users, classes] = await Promise.all([
    getCollection("users").find({})
      .project({ username: 1, email: 1, name: 1, role: 1, classId: 1 })
      .toArray(),
    getCollection("classes").find({ status: { $ne: "ARCHIVED" } }).toArray(),
  ]);
  const ownClassIds = actor.role === "teacher" ? await teacherClassIds(actor.sub) : null;
  const fold = (v) => String(v || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D").trim().toLowerCase();

  const classesByKey = new Map();
  let defaultClass = null;
  for (const c of classes) {
    const entry = {
      id: c.id, name: c.name, code: c.code,
      allowed: actor.role === "admin" || (ownClassIds?.has(String(c.id)) ?? false),
    };
    if (c.code) classesByKey.set(fold(c.code), entry);
    if (c.name && !classesByKey.has(fold(c.name))) classesByKey.set(fold(c.name), entry);
    if (defaultClassId && String(c.id) === String(defaultClassId)) defaultClass = entry;
  }
  if (defaultClassId && !defaultClass) throw httpError("Lớp mặc định không tồn tại", 404);
  if (defaultClass && !defaultClass.allowed) {
    throw httpError("Lớp mặc định không thuộc phạm vi bạn phụ trách", 403);
  }

  return {
    actorRole: actor.role,
    existingUsernames: new Set(users.map((u) => String(u.username || "").toLowerCase()).filter(Boolean)),
    existingEmails: new Set(users.map((u) => String(u.email || "").toLowerCase()).filter(Boolean)),
    existingStudentKeys: new Set(
      users.filter((u) => u.role === "student" && u.classId)
        .map((u) => `${fold(u.name)}|${u.classId}`),
    ),
    classesByKey,
    defaultClass,
    defaultPassword: String(defaultPassword || "123456"),
  };
}

function assertImportActor(actor, rows) {
  if (!["admin", "teacher"].includes(actor.role)) {
    throw httpError("Chỉ giáo viên/quản trị mới nhập danh sách được", 403);
  }
  if (!Array.isArray(rows) || !rows.length) throw httpError("File không có dòng dữ liệu nào", 400);
  if (rows.length > IMPORT_MAX_ROWS) {
    throw httpError(`Tối đa ${IMPORT_MAX_ROWS} dòng mỗi lần nhập`, 400);
  }
}

/** Xem trước: phân loại ok/trùng/lỗi từng dòng, KHÔNG tạo tài khoản. */
export async function previewImport(actor, rows, options = {}) {
  assertImportActor(actor, rows);
  const ctx = await importContext(actor, options);
  const classified = classifyImportRows(rows, ctx);
  return { rows: classified, summary: summarizeImport(classified) };
}

/**
 * Nhập thật: phân loại lại từ đầu ở server (không tin kết quả preview
 * client gửi lên), chỉ tạo dòng 'ok'; dòng trùng/lỗi trả về để sửa file.
 * Trả kèm mật khẩu đã tạo để giáo viên phát cho học sinh (như nhập CSV cũ).
 */
export async function commitImport(actor, rows, options = {}) {
  assertImportActor(actor, rows);
  const ctx = await importContext(actor, options);
  const classified = classifyImportRows(rows, ctx);
  const created = [];
  const skipped = [];
  const errors = [];

  for (let i = 0; i < classified.length; i++) {
    const item = classified[i];
    if (item.status === "duplicate") {
      skipped.push({ line: item.line, name: item.name, message: item.issues.join("; ") });
      continue;
    }
    if (item.status === "error") {
      errors.push({ line: item.line, name: item.name, message: item.issues.join("; ") });
      continue;
    }
    const password = String(rows[i]?.password || "").trim() || ctx.defaultPassword;
    try {
      const user = await createUser({
        username: item.username,
        email: item.email || undefined,
        password,
        name: item.name,
        fullName: item.fullName,
        phone: item.phone || undefined,
        role: item.role,
        generatedPassword: password,
        gender: item.gender,
      });
      if (item.classId) {
        await getCollection("users").updateOne({ id: user.id }, { $set: { classId: item.classId } });
      }
      created.push({
        line: item.line, name: item.name, username: user.username,
        password, role: item.role, className: item.className,
      });
    } catch (e) {
      // Đua dữ liệu giữa preview và commit (ai đó vừa tạo trùng) → dòng lỗi,
      // không làm hỏng các dòng còn lại.
      errors.push({ line: item.line, name: item.name, message: e.message || "Không tạo được tài khoản" });
    }
  }
  return {
    created, skipped, errors,
    summary: { ...summarizeImport(classified), created: created.length },
  };
}

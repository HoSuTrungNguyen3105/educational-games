import { ObjectId } from "mongodb";
import { getCollection } from "../db.js";
import { createUser, findByUsername, signToken, getXp, resetPassword, setUserSuspended, normalizePhone } from "./authService.js";
import { revokeAllForUser } from "./refreshTokenService.js";
import { getByUser as getProgressByUser, XP_LEDGER_GAME_ID } from "./gameProgressService.js";
import { getUserTaskProgress } from "./taskEngineService.js";
import { getStudentHeatmap } from "./heatmapService.js";
import { getClassById, getTeacherClasses, getClassStudents } from "./classService.js";
import * as friendService from "./friendService.js";
import * as blockService from "./blockService.js";
import * as englishB1ProgressService from "./englishB1ProgressService.js";
import { getAssignmentPreview, getAssignmentResult } from "./assignmentService.js";
import { createNotification } from "./notificationService.js";
import { validateUsername, normalizeUsername } from "../utils/username.js";
import { formatDateTimeVn } from "../lib/dateTimeVn.js";

// ── Phụ huynh ↔ Học sinh ──────────────────────────────────────────────────
// Cơ chế liên kết bằng MÃ 6 SỐ (giống mã lớp / mã bài tập mà hệ thống đã dùng):
//   1. Học sinh (hoặc giáo viên của lớp / admin) tạo mã từ tài khoản của mình
//      — mã lưu ở `users.parentLinkCode` của HỌC SINH, tạo một lần dùng nhiều
//      lần (cả bố và mẹ cùng liên kết được), học sinh xem được ai đã liên kết
//      và gỡ liên kết bất cứ lúc nào.
//   2. Phụ huynh đăng ký tài khoản role `parent` rồi nhập mã → tạo bản ghi
//      trong collection `parentLinks` { parentId, studentId }.
// Quyền xem báo cáo được kiểm tra Ở BACKEND trên từng request: phụ huynh chỉ
// đọc được dữ liệu của studentId có bản ghi liên kết với mình — không có
// đường nào xem học sinh khác, kể cả khi sửa URL ở client.

const LINKS = "parentLinks";
const LINK_HISTORY = "parentLinkHistory";
export const PARENT_RELATIONSHIPS = ["father", "mother", "guardian", "other"];
export const PARENT_LINK_STATUSES = ["active", "paused"];
const USERS = "users";

import { uid } from "../utils/id.js";

function linkCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

import { httpError } from "../utils/response.js";

export function normalizeRelationship(value) {
  const v = String(value || "").trim().toLowerCase();
  return PARENT_RELATIONSHIPS.includes(v) ? v : "guardian";
}
export function normalizeLinkStatus(value) {
  const v = String(value || "").trim().toLowerCase();
  return PARENT_LINK_STATUSES.includes(v) ? v : "active";
}
async function recordLinkHistory(entry) {
  try {
    await getCollection(LINK_HISTORY).insertOne({
      id: uid("plinkhist"),
      ...entry,
      at: new Date().toISOString(),
    });
  } catch { /* lịch sử là phụ trợ, không làm hỏng thao tác chính */ }
}

// ── Mã liên kết ───────────────────────────────────────────────────────────

/** Lấy mã hiện tại của học sinh (chưa có → null, không tự tạo). */
export async function getLinkCode(studentId) {
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  return student.parentLinkCode || null;
}

/** Tạo mã mới cho học sinh (ghi đè mã cũ — mã cũ hết hiệu lực ngay). */
export async function generateLinkCode(studentId) {
  const col = getCollection(USERS);
  const student = await col.findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  if (student.role !== "student") throw httpError("Chỉ tài khoản học sinh mới có mã liên kết phụ huynh", 400);

  let code = linkCode();
  for (let i = 0; i < 10; i++) {
    const clash = await col.findOne({ parentLinkCode: code, id: { $ne: studentId } });
    if (!clash) break;
    code = linkCode();
  }
  await col.updateOne(
    { id: studentId },
    { $set: { parentLinkCode: code, parentLinkCodeAt: new Date().toISOString() } }
  );
  return code;
}

/** Tìm học sinh theo mã liên kết (không lộ thông tin gì thêm). */
async function findStudentByCode(code) {
  const clean = String(code || "").trim();
  if (!/^\d{6}$/.test(clean)) return null;
  const student = await getCollection(USERS).findOne({ parentLinkCode: clean });
  if (!student || student.role !== "student") return null;
  return student;
}

// ── Tài khoản phụ huynh ───────────────────────────────────────────────────

/**
 * Đăng ký tài khoản phụ huynh. Nếu kèm `linkCode` thì mã được kiểm tra TRƯỚC
 * khi tạo tài khoản (mã sai → báo lỗi ngay, không tạo tài khoản mồ côi) và
 * liên kết được tạo ngay sau khi tài khoản sinh ra.
 */
export async function registerParent({ username, email, password, name, fullName, phone, linkCode: code }) {
  let student = null;
  if (code) {
    student = await findStudentByCode(code);
    if (!student) throw httpError("Mã liên kết không hợp lệ", 400);
  }
  const pub = await createUser({ username, email, password, name, fullName: fullName || name, phone, role: "parent" });
  if (student) {
    const link = {
      id: uid("plink"),
      parentId: pub.id,
      studentId: student.id,
      relationship: "guardian",
      status: "active",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await getCollection(LINKS).insertOne(link);
    await recordLinkHistory({ action: "link", parentId: pub.id, studentId: student.id, relationship: link.relationship, status: link.status, actorId: pub.id, actorRole: "parent" });
  }
  const full = await findByUsername(pub.username);
  return { token: signToken(full), user: pub, linkedStudentId: student?.id || null };
}

// ── Liên kết ──────────────────────────────────────────────────────────────

/** Phụ huynh nhập mã để gắn thêm một người con. */
export async function linkByCode(parentId, code) {
  const student = await findStudentByCode(code);
  if (!student) throw httpError("Mã liên kết không hợp lệ", 400);
  const col = getCollection(LINKS);
  const existing = await col.findOne({ parentId, studentId: student.id });
  if (existing) throw httpError("Bạn đã liên kết với học sinh này rồi", 409);
  const doc = {
    id: uid("plink"),
    parentId,
    studentId: student.id,
    relationship: "guardian",
    status: "active",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await col.insertOne(doc);
  await recordLinkHistory({ action: "link", parentId, studentId: student.id, relationship: doc.relationship, status: doc.status, actorId: parentId, actorRole: "parent" });
  return { ...(await studentSummary(student)), linkId: doc.id, relationship: doc.relationship, linkStatus: doc.status };
}

/** Gỡ liên kết — dùng chung cho phụ huynh (bỏ con) và học sinh (bỏ phụ huynh). */
export async function unlink(parentId, studentId, actor = null) {
  const [parentIds, studentIds] = await Promise.all([userIdVariants(parentId), userIdVariants(studentId)]);
  const existing = await getCollection(LINKS).findOne({ parentId: { $in: parentIds }, studentId: { $in: studentIds } });
  if (!existing) throw httpError("Không tìm thấy liên kết", 404);
  const res = await getCollection(LINKS).deleteMany({ parentId: { $in: parentIds }, studentId: { $in: studentIds } });
  if (res.deletedCount === 0) throw httpError("Không tìm thấy liên kết", 404);
  await recordLinkHistory({
    action: "unlink", parentId, studentId,
    relationship: normalizeRelationship(existing.relationship), status: normalizeLinkStatus(existing.status),
    actorId: actor?.sub || actor?.id || null, actorRole: actor?.role || null,
  });
  return { ok: true };
}

/**
 * Gỡ liên kết + dọn cổng duyệt kết bạn: nếu sau khi gỡ, học sinh KHÔNG còn
 * phụ huynh liên kết nào thì tự động TẮT cờ duyệt kết bạn của con và THẢ
 * mọi lời mời đang bị giữ — tránh con bị khoá vĩnh viễn vì không còn ai
 * duyệt. Còn phụ huynh khác liên kết thì giữ nguyên (ai cũng duyệt được).
 * Trả về `released` (kết quả thả cổng) để route gửi thông báo tương ứng.
 */
export async function unlinkAndCleanup(parentId, studentId, actor = null) {
  await unlink(parentId, studentId, actor);
  let released = [];
  const studentIds = await userIdVariants(studentId);
  const remaining = (await getCollection(LINKS).find({ studentId: { $in: studentIds } }).toArray())
    .filter((link) => normalizeLinkStatus(link.status) === "active");
  if (remaining.length === 0) {
    await getCollection(USERS).updateOne(
      { id: studentId },
      { $set: { friendApprovalRequired: false } }
    );
    released = await friendService.releaseHeldForStudent(studentId);
  }
  return { ok: true, released };
}

/**
 * Mọi dạng định danh của cùng một tài khoản: `users.id` (chuỗi user-…) và
 * `_id` ObjectId dạng chuỗi. Bản ghi parentLinks tạo ở các đợt cũ có thể lưu
 * một trong hai dạng, trong khi token luôn mang `users.id` — tra khớp tuyệt
 * đối một dạng khiến phía học sinh thấy phụ huynh đã liên kết còn phía phụ
 * huynh báo "chưa liên kết con". Tra cả hai dạng của cả hai phía.
 */
async function userIdVariants(id) {
  const raw = String(id || "");
  const variants = new Set([raw]);
  try {
    const or = [{ id: raw }];
    if (/^[0-9a-f]{24}$/i.test(raw)) or.push({ _id: new ObjectId(raw) });
    const user = await getCollection(USERS).findOne({ $or: or });
    if (user) {
      if (user.id) variants.add(String(user.id));
      if (user._id) variants.add(String(user._id));
    }
  } catch { /* tra lỗi thì giữ dạng gốc */ }
  return [...variants];
}

export async function isLinked(parentId, studentId) {
  const [parentIds, studentIds] = await Promise.all([
    userIdVariants(parentId),
    userIdVariants(studentId),
  ]);
  const doc = await getCollection(LINKS).findOne({
    parentId: { $in: parentIds },
    studentId: { $in: studentIds },
  });
  return !!doc && normalizeLinkStatus(doc.status) === "active";
}

/**
 * Phụ huynh đặt lại mật khẩu cho CON ĐÃ LIÊN KẾT (con quên mật khẩu thì
 * hiện chỉ có quản trị mới đặt lại được). Điều kiện cứng giống mọi endpoint
 * báo cáo: phải có bản ghi liên kết thật trong `parentLinks` — chưa liên
 * kết → 403, không có ngoại lệ.
 * Mật khẩu mới đi qua `authService.resetPassword` (băm bcrypt, tối thiểu 6
 * ký tự, xóa generatedPassword) — cùng cơ chế quản trị đang dùng.
 * Sau khi đổi, thu hồi MỌI refresh token của con (cơ chế sẵn có
 * `revokeAllForUser`) để các thiết bị đang đăng nhập phải đăng nhập lại
 * bằng mật khẩu mới. Giới hạn còn lại: access token JWT đã cấp là stateless
 * nên vẫn hiệu lực tới khi tự hết hạn — hệ thống chưa có danh sách thu hồi
 * access token.
 */
export async function resetChildPassword(parentId, studentId, newPassword) {
  if (!(await isLinked(parentId, studentId))) {
    throw httpError("Bạn chưa liên kết với học sinh này", 403);
  }
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  if (student.role !== "student") throw httpError("Tài khoản này không phải là học sinh", 400);
  await resetPassword(studentId, newPassword);
  await revokeAllForUser(studentId).catch((e) => {
    console.error("[parents] Thu hồi phiên của học sinh sau đặt lại mật khẩu thất bại:", e.message);
  });
  return { ok: true };
}

// ── Duyệt kết bạn (đợt An toàn cho bé 2) ─────────────────────────────────
// Công tắc `users.friendApprovalRequired` nằm TRÊN HỌC SINH, mặc định TẮT.
// Chỉ phụ huynh ĐÃ LIÊN KẾT mới bật/tắt/duyệt được cho đúng con đó (403
// nếu chưa liên kết); học sinh không có đường nào tự đổi cờ này.
// Cơ chế giữ/thả lời mời nằm ở friendService (trường `gate` của friendships).

export const PARENT_REMINDER_COOLDOWN_MS = 6 * 60 * 60 * 1000;
function reminderKey(kind, refId) { return `${kind}:${refId}`; }
function reminderState(lastAt) {
  if (!lastAt) return { lastRemindedAt: null, nextAvailableAt: null, cooldownHours: 6 };
  const next = new Date(new Date(lastAt).getTime() + PARENT_REMINDER_COOLDOWN_MS);
  return { lastRemindedAt: lastAt, nextAvailableAt: next.getTime() > Date.now() ? next.toISOString() : null, cooldownHours: 6 };
}
async function reminderStates(parentId, studentId, keys) {
  if (!keys.length) return new Map();
  const docs = await getCollection("notifications").find({
    fromUserId: parentId, toUserId: studentId, type: "PARENT_REMINDER",
    "data.reminderKey": { $in: keys },
  }).sort({ createdAt: -1 }).toArray().catch(() => []);
  const out = new Map();
  for (const d of docs) {
    const key = d.data?.reminderKey;
    if (key && !out.has(key)) out.set(key, reminderState(d.createdAt || d.sentAt));
  }
  return out;
}

async function requireLinkedStudent(parentId, studentId) {
  if (!(await isLinked(parentId, studentId))) {
    throw httpError("Bạn chưa liên kết với học sinh này", 403);
  }
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student || student.role !== "student") throw httpError("Không tìm thấy học sinh", 404);
  return student;
}

/**
 * Bật/tắt công tắc duyệt kết bạn cho con.
 * TẮT công tắc → THẢ mọi lời mời đang bị giữ của con về luồng bình thường
 * (trả `released` để route gửi thông báo).
 */
export async function setFriendApproval(parentId, studentId, enabled) {
  await requireLinkedStudent(parentId, studentId);
  const flag = !!enabled;
  await getCollection(USERS).updateOne(
    { id: studentId },
    { $set: { friendApprovalRequired: flag } }
  );
  let released = [];
  if (!flag) released = await friendService.releaseHeldForStudent(studentId);
  return { friendApprovalRequired: flag, released };
}

/** Lời mời kết bạn đang chờ phụ huynh này duyệt cho con (cả 2 chiều). */
export async function listChildFriendRequests(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  return friendService.listParentPending(studentId);
}

/** Duyệt một lời mời đang giữ của con → cho qua cổng (xem friendService). */
export async function approveChildFriendRequest(parentId, studentId, requestId) {
  await requireLinkedStudent(parentId, studentId);
  return friendService.parentApproveRequest(studentId, requestId);
}

/** Từ chối một lời mời đang giữ của con → xoá lặng lẽ. */
export async function rejectChildFriendRequest(parentId, studentId, requestId) {
  await requireLinkedStudent(parentId, studentId);
  return friendService.parentRejectRequest(studentId, requestId);
}

// ── An toàn: phụ huynh xem người con đã chặn (CHỈ ĐỌC) ───────────────────
// Dữ liệu `userBlocks` có từ gói An toàn cho bé (blockService) nhưng trước
// đây chỉ học sinh tự xem được danh sách của mình. Phụ huynh ĐÃ LIÊN KẾT
// được xem con mình đã chặn ai (cùng điều kiện cứng requireLinkedStudent
// như mọi endpoint báo cáo — chưa liên kết → 403). Chỉ CHIẾU TỐI THIỂU
// id/username/name của người bị chặn (như usersDirectory) + thời điểm
// chặn; phụ huynh không bỏ chặn hộ được — bỏ chặn là thao tác của con.

/** Danh sách người mà CON đã chặn: [{ user: { id, username, name }, since }] */
export async function listChildBlockedUsers(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  const blocked = await blockService.listBlocked(studentId);
  return blocked.map((b) => ({
    user: { id: b.user.id, username: b.user.username, name: b.user.name },
    since: b.since,
  }));
}

// ── Tóm tắt hiển thị ──────────────────────────────────────────────────────

async function studentSummary(student) {
  if (!student) return null;
  let className = null;
  if (student.classId) {
    const cls = await getClassById(student.classId).catch(() => null);
    className = cls?.name || null;
  }
  return {
    id: student.id,
    username: student.username,
    name: student.name,
    classId: student.classId || null,
    className,
    // Khối lớp hồ sơ (Lớp 1-5) mã hoá ageCode — khác lớp học cụ thể
    // (classId). Phụ huynh hiện "Lớp 2" khớp hồ sơ học sinh kể cả khi
    // con chưa được xếp vào lớp học nào.
    ageCode: student.ageCode || null,
    friendApprovalRequired: !!student.friendApprovalRequired,
  };
}

function parentSummary(parent) {
  if (!parent) return null;
  return {
    id: parent.id,
    username: parent.username,
    name: parent.name,
    fullName: parent.fullName || parent.name || null,
    phone: parent.phone || null,
    email: parent.email || null,
    suspendedAt: parent.suspendedAt || null,
    status: parent.suspendedAt ? "suspended" : "active",
  };
}

/** Tìm user theo bất kỳ dạng định danh nào đã lưu trong parentLinks. */
async function findUserByAnyId(id) {
  const raw = String(id || "");
  const or = [{ id: raw }];
  if (/^[0-9a-f]{24}$/i.test(raw)) or.push({ _id: new ObjectId(raw) });
  return getCollection(USERS).findOne({ $or: or });
}

/** Danh sách con của một phụ huynh. */
export async function listChildren(parentId) {
  const parentIds = await userIdVariants(parentId);
  const links = await getCollection(LINKS)
    .find({ parentId: { $in: parentIds } })
    .sort({ createdAt: 1 })
    .toArray();
  const out = [];
  const seen = new Set();
  for (const link of links) {
    if (normalizeLinkStatus(link.status) !== "active") continue;
    const student = await findUserByAnyId(link.studentId);
    if (!student || seen.has(student.id)) continue;
    seen.add(student.id);
    out.push({ ...(await studentSummary(student)), linkId: link.id || null, relationship: normalizeRelationship(link.relationship), linkStatus: "active", linkedAt: link.createdAt });
  }
  return out;
}

/** Danh sách phụ huynh đã liên kết với một học sinh (học sinh tự xem/gỡ). */
export async function listParentsOf(studentId) {
  const studentIds = await userIdVariants(studentId);
  const links = await getCollection(LINKS)
    .find({ studentId: { $in: studentIds } })
    .sort({ createdAt: 1 })
    .toArray();
  const out = [];
  const seen = new Set();
  for (const link of links) {
    if (normalizeLinkStatus(link.status) !== "active") continue;
    const parent = await findUserByAnyId(link.parentId);
    if (!parent || seen.has(parent.id)) continue;
    seen.add(parent.id);
    out.push({ ...parentSummary(parent), linkId: link.id || null, relationship: normalizeRelationship(link.relationship), linkStatus: "active", linkedAt: link.createdAt });
  }
  return out;
}


// ── Quản lý phụ huynh phía admin ─────────────────────────────────────────
// Admin xem/quản lý TẤT CẢ phụ huynh + liên kết. Giáo viên không dùng các
// hàm này (route chốt requireRoles("admin")); phụ huynh vẫn chỉ qua các
// endpoint con đã liên kết ở trên.
export async function listParentsAdmin({ q = "", status = "all" } = {}) {
  const [parents, links, classes, history] = await Promise.all([
    getCollection(USERS).find({ role: "parent" }).project({ id:1,username:1,name:1,fullName:1,phone:1,email:1,role:1,classId:1,ageCode:1,studentCode:1,suspendedAt:1,createdAt:1 }).sort({ createdAt: -1 }).toArray(),
    getCollection(LINKS).find({}).sort({ createdAt: 1 }).toArray(),
    getCollection("classes").find({}).project({ id: 1, name: 1, code: 1 }).toArray().catch(() => []),
    getCollection(LINK_HISTORY).find({}).sort({ at: -1 }).limit(300).toArray().catch(() => []),
  ]);
  const classById = new Map(classes.map((c) => [c.id, c]));
  const studentIds = [...new Set(links.map((l) => l.studentId).filter(Boolean))];
  const students = studentIds.length
    ? await getCollection(USERS).find({ role: "student" }).project({ id:1,username:1,name:1,fullName:1,phone:1,email:1,role:1,classId:1,ageCode:1,studentCode:1,suspendedAt:1,createdAt:1 }).toArray()
    : [];
  const studentByAnyId = new Map();
  for (const st of students) {
    studentByAnyId.set(String(st.id), st);
    if (st._id) studentByAnyId.set(String(st._id), st);
  }
  const parentByAnyId = new Map();
  for (const pa of parents) {
    parentByAnyId.set(String(pa.id), pa);
    if (pa._id) parentByAnyId.set(String(pa._id), pa);
  }
  const childrenByParent = new Map(parents.map((pa) => [pa.id, []]));
  for (const link of links) {
    const parent = parentByAnyId.get(String(link.parentId));
    const student = studentByAnyId.get(String(link.studentId));
    if (!parent || !student) continue;
    const cls = student.classId ? classById.get(student.classId) : null;
    childrenByParent.get(parent.id).push({
      linkId: link.id || null,
      id: student.id,
      username: student.username,
      name: student.name,
      fullName: student.fullName || student.name || null,
      classId: student.classId || null,
      className: cls?.name || null,
      classCode: cls?.code || null,
      ageCode: student.ageCode || null,
      relationship: normalizeRelationship(link.relationship),
      linkStatus: normalizeLinkStatus(link.status),
      linkedAt: link.createdAt || null,
      updatedAt: link.updatedAt || null,
    });
  }
  const historyByParent = new Map();
  for (const h of history) {
    const parent = parentByAnyId.get(String(h.parentId));
    if (!parent) continue;
    if (!historyByParent.has(parent.id)) historyByParent.set(parent.id, []);
    if (historyByParent.get(parent.id).length < 10) {
      const student = studentByAnyId.get(String(h.studentId));
      historyByParent.get(parent.id).push({
        id: h.id, action: h.action, at: h.at,
        studentId: student?.id || h.studentId,
        studentName: student?.name || null,
        relationship: normalizeRelationship(h.relationship),
        status: normalizeLinkStatus(h.status),
        actorRole: h.actorRole || null,
      });
    }
  }
  const needle = String(q || "").trim().toLowerCase();
  let rows = parents.map((parent) => {
    const children = childrenByParent.get(parent.id) || [];
    const accountStatus = parent.suspendedAt ? "suspended" : "active";
    return {
      ...parentSummary(parent),
      createdAt: parent.createdAt || null,
      children,
      childrenCount: children.length,
      activeChildrenCount: children.filter((c) => c.linkStatus === "active").length,
      history: historyByParent.get(parent.id) || [],
      status: accountStatus,
    };
  });
  if (status && status !== "all") {
    rows = rows.filter((r) => (
      status === "linked" ? r.childrenCount > 0
        : status === "unlinked" ? r.childrenCount === 0
          : r.status === status
    ));
  }
  if (needle) {
    rows = rows.filter((r) => [r.name, r.fullName, r.username, r.phone, r.email,
      ...r.children.flatMap((c) => [c.name, c.username, c.className, c.classCode])]
      .some((v) => String(v || "").toLowerCase().includes(needle)));
  }
  return {
    items: rows,
    total: rows.length,
    summary: {
      parents: parents.length,
      linkedParents: rows.filter((r) => r.childrenCount > 0).length,
      unlinkedParents: rows.filter((r) => r.childrenCount === 0).length,
      links: links.length,
      activeLinks: links.filter((l) => normalizeLinkStatus(l.status) === "active").length,
      pausedLinks: links.filter((l) => normalizeLinkStatus(l.status) === "paused").length,
    },
  };
}

export async function searchStudentsAdmin({ q = "", limit = 50 } = {}) {
  const needle = String(q || "").trim().toLowerCase();
  const [students, classes] = await Promise.all([
    getCollection(USERS).find({ role: "student" }).project({ id:1,username:1,name:1,fullName:1,phone:1,email:1,role:1,classId:1,ageCode:1,studentCode:1,suspendedAt:1,createdAt:1 }).sort({ name: 1 }).limit(1000).toArray(),
    getCollection("classes").find({}).project({ id: 1, name: 1, code: 1 }).toArray().catch(() => []),
  ]);
  const classById = new Map(classes.map((c) => [c.id, c]));
  return students
    .filter((st) => !needle || [st.name, st.fullName, st.username, st.studentCode]
      .some((v) => String(v || "").toLowerCase().includes(needle)))
    .slice(0, Math.min(100, Math.max(1, Number(limit) || 50)))
    .map((st) => ({
      id: st.id, username: st.username, name: st.name,
      fullName: st.fullName || st.name || null,
      classId: st.classId || null,
      className: st.classId ? classById.get(st.classId)?.name || null : null,
      classCode: st.classId ? classById.get(st.classId)?.code || null : null,
      ageCode: st.ageCode || null,
    }));
}

export async function linkParentChildAdmin(actor, parentId, studentId, relationship = "guardian") {
  const [parent, student] = await Promise.all([
    getCollection(USERS).findOne({ id: parentId, role: "parent" }),
    getCollection(USERS).findOne({ id: studentId, role: "student" }),
  ]);
  if (!parent) throw httpError("Không tìm thấy tài khoản phụ huynh", 404);
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  const [parentIds, studentIds] = await Promise.all([userIdVariants(parentId), userIdVariants(studentId)]);
  const existing = await getCollection(LINKS).findOne({ parentId: { $in: parentIds }, studentId: { $in: studentIds } });
  const rel = normalizeRelationship(relationship);
  const now = new Date().toISOString();
  if (existing) {
    await getCollection(LINKS).updateOne(
      { id: existing.id },
      { $set: { parentId, studentId, relationship: rel, status: "active", updatedAt: now } },
    );
    await recordLinkHistory({ action: "update", parentId, studentId, relationship: rel, status: "active", actorId: actor?.sub || actor?.id || null, actorRole: actor?.role || "admin" });
    return { linkId: existing.id, parentId, studentId, relationship: rel, linkStatus: "active", existed: true };
  }
  const doc = { id: uid("plink"), parentId, studentId, relationship: rel, status: "active", createdAt: now, updatedAt: now };
  await getCollection(LINKS).insertOne(doc);
  await recordLinkHistory({ action: "link", parentId, studentId, relationship: rel, status: "active", actorId: actor?.sub || actor?.id || null, actorRole: actor?.role || "admin" });
  return { linkId: doc.id, parentId, studentId, relationship: rel, linkStatus: "active", existed: false };
}

export async function updateParentLinkAdmin(actor, parentId, studentId, { relationship, status } = {}) {
  const [parentIds, studentIds] = await Promise.all([userIdVariants(parentId), userIdVariants(studentId)]);
  const existing = await getCollection(LINKS).findOne({ parentId: { $in: parentIds }, studentId: { $in: studentIds } });
  if (!existing) throw httpError("Không tìm thấy liên kết phụ huynh - học sinh", 404);
  const rel = relationship === undefined ? normalizeRelationship(existing.relationship) : normalizeRelationship(relationship);
  const st = status === undefined ? normalizeLinkStatus(existing.status) : normalizeLinkStatus(status);
  const now = new Date().toISOString();
  await getCollection(LINKS).updateOne(
    { id: existing.id },
    { $set: { parentId, studentId, relationship: rel, status: st, updatedAt: now } },
  );
  await recordLinkHistory({ action: "update", parentId, studentId, relationship: rel, status: st, actorId: actor?.sub || actor?.id || null, actorRole: actor?.role || "admin" });
  return { linkId: existing.id, parentId, studentId, relationship: rel, linkStatus: st };
}

export async function updateParentAdmin(parentId, { name, fullName, phone, email, status, username } = {}) {
  const parent = await getCollection(USERS).findOne({ id: parentId, role: "parent" });
  if (!parent) throw httpError("Không tìm thấy tài khoản phụ huynh", 404);
  const updates = {};
  if (username !== undefined && normalizeUsername(username) !== normalizeUsername(parent.username)) {
    // Đổi tên đăng nhập: luật chuẩn + chưa ai dùng; giữ nguyên tên cũ
    // (kể cả tên cũ có dấu) thì không kiểm — không khoá tài khoản cũ.
    const uname = validateUsername(username);
    const clash = await getCollection(USERS).findOne({ username: uname });
    if (clash && clash.id !== parentId) throw Object.assign(httpError("Tên đăng nhập đã tồn tại", 409), { errorCode: "USERNAME_TAKEN" });
    updates.username = uname;
  }
  if (name !== undefined) {
    updates.name = String(name || "").trim();
    if (!updates.name) throw httpError("Tên hiển thị không được trống", 400);
  }
  if (fullName !== undefined) updates.fullName = String(fullName || "").trim() || updates.name || parent.name;
  if (phone !== undefined) updates.phone = normalizePhone(phone);
  if (email !== undefined) {
    updates.email = String(email || "").trim().toLowerCase() || null;
    if (updates.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(updates.email)) {
      throw httpError("Email không đúng định dạng", 400);
    }
    if (updates.email && updates.email !== (parent.email || "")) {
      const clash = await getCollection(USERS).findOne({ email: updates.email });
      if (clash && clash.id !== parentId) throw Object.assign(httpError("Email đã được sử dụng", 409), { errorCode: "EMAIL_TAKEN" });
    }
  }
  if (Object.keys(updates).length) {
    updates.updatedAt = new Date().toISOString();
    await getCollection(USERS).updateOne({ id: parentId }, { $set: updates });
  }
  if (status === "suspended" || status === "active") {
    await setUserSuspended(parentId, status === "suspended", status === "suspended" ? "Admin khoá từ trang Quản lý phụ huynh" : "");
  }
  const fresh = await getCollection(USERS).findOne({ id: parentId, role: "parent" });
  return parentSummary(fresh);
}

/**
 * Giáo viên có được tạo mã liên kết cho học sinh này không?
 * (giáo viên phải dạy lớp mà học sinh đang học; admin thì luôn được)
 */
export async function teacherCanManageStudent(teacher, studentId) {
  if (teacher.role === "admin") return true;
  if (teacher.role !== "teacher") return false;
  const classes = await getTeacherClasses(teacher.sub).catch(() => []);
  for (const cls of classes || []) {
    const students = await getClassStudents(cls.id).catch(() => []);
    if ((students || []).some((s) => s.id === studentId)) return true;
  }
  return false;
}

// ── Báo cáo học tập ───────────────────────────────────────────────────────

/**
 * Báo cáo của MỘT học sinh cho phụ huynh — CHỈ khi đã liên kết.
 * Gom từ đúng các nguồn mà các trang khác đang dùng (users.xp chuẩn, ví,
 * tiến độ game, kết quả đã chấm ở server, bài nộp, nhiệm vụ).
 */
export async function getChildReport(parentId, studentId) {
  if (!(await isLinked(parentId, studentId))) {
    throw httpError("Bạn chưa liên kết với học sinh này", 403);
  }
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);

  const [summary, xpInfo, progress, dailyTasks, recentResults, resultCounts] = await Promise.all([
    studentSummary(student),
    getXp(studentId).catch(() => ({ xp: 0, level: 1, xpIntoLevel: 0, xpPerLevel: 120 })),
    getProgressByUser(studentId).catch(() => []),
    // Nhiệm vụ ở Tổng quan = ĐÚNG tập nhiệm vụ ngày (cùng nguồn với mục
    // "Nhiệm vụ ngày" / getChildDailyTasks) — trước đây đếm mọi scope
    // DAILY+WEEKLY+TOTAL nên hiện 2/14 trong khi Nhiệm vụ ngày là 2/10.
    getUserTaskProgress(studentId, "DAILY").catch(() => []),
    getCollection("results")
      .find({ userId: studentId })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray()
      .catch(() => []),
    // Lượt chơi theo game từ `results` — CÙNG nguồn báo cáo tuần đang đếm.
    // Ván online được server chấm chỉ ghi `results`, không tăng
    // userGameProgress.gamesPlayed, nên đếm riêng progress cho ra
    // "Lượt chơi 0 / Game đã chơi 0" dù có hoạt động + báo cáo tuần có ván.
    getCollection("results")
      .aggregate([
        { $match: { userId: studentId, gameId: { $ne: null } } },
        { $group: { _id: "$gameId", plays: { $sum: 1 }, lastPlayedAt: { $max: "$createdAt" } } },
      ])
      .toArray()
      .catch(() => []),
  ]);

  // Gộp hai nguồn theo gameId, lấy MAX mỗi game (không cộng dồn — một ván
  // có thể vừa có result vừa tăng progress, cộng sẽ đếm đôi; game offline
  // chỉ có progress, game online chấm ở server chỉ có results).
  const playsByGame = new Map();
  for (const p of progress) {
    if (!p.gameId || p.gameId === XP_LEDGER_GAME_ID) continue;
    playsByGame.set(String(p.gameId), {
      gameId: p.gameId,
      gamesPlayed: p.gamesPlayed || 0,
      experience: p.experience || 0,
      questsCompleted: p.questsCompleted || 0,
      lastPlayedAt: p.lastPlayedAt || null,
      storedName: p.gameName || null,
    });
  }
  for (const r of resultCounts) {
    if (!r._id) continue;
    const key = String(r._id);
    const entry = playsByGame.get(key) || {
      gameId: r._id, gamesPlayed: 0, experience: 0, questsCompleted: 0,
      lastPlayedAt: null, storedName: null,
    };
    entry.gamesPlayed = Math.max(entry.gamesPlayed, r.plays || 0);
    if (r.lastPlayedAt && (!entry.lastPlayedAt || r.lastPlayedAt > entry.lastPlayedAt)) {
      entry.lastPlayedAt = r.lastPlayedAt;
    }
    playsByGame.set(key, entry);
  }
  const playedGames = [...playsByGame.values()].filter((g) => g.gamesPlayed > 0);

  // Tên game: game online nằm ở `games._id` (ObjectId) — trước đây tra
  // `{ id: { $in } }` nên không bao giờ khớp và rơi xuống gameId thô
  // (chuỗi hash "6b1c0d…" ở Hoạt động gần đây); gameId trong recentResults
  // cũng chưa từng được đưa vào danh sách tra. Tra cả _id/id/code cho mọi
  // gameId xuất hiện (progress + results + hoạt động gần đây), cùng cách
  // GET /users/me/games đang làm.
  const gameIds = [...new Set([
    ...playsByGame.keys(),
    ...recentResults.map((r) => (r.gameId ? String(r.gameId) : null)).filter(Boolean),
  ])];
  const oids = gameIds
    .filter((id) => /^[0-9a-f]{24}$/i.test(id))
    .map((id) => new ObjectId(id));
  const games = gameIds.length
    ? await getCollection("games")
        .find({ $or: [{ _id: { $in: oids } }, { id: { $in: gameIds } }, { code: { $in: gameIds } }] })
        .toArray()
        .catch(() => [])
    : [];
  const gameName = new Map();
  for (const g of games) {
    const name = g.name || g.title;
    if (!name) continue;
    if (g._id) gameName.set(String(g._id).toLowerCase(), name);
    if (g.id) gameName.set(String(g.id), name);
    if (g.code) gameName.set(String(g.code), name);
  }
  // Không bao giờ in gameId thô dạng hash ra màn hình phụ huynh.
  const displayGameName = (gameId, storedName) =>
    gameName.get(String(gameId || "").toLowerCase()) ||
    gameName.get(String(gameId || "")) ||
    storedName ||
    (/^[0-9a-f]{24}$/i.test(String(gameId || "")) ? "Trò chơi đã gỡ" : gameId || "Hoạt động học tập");

  const perGame = [...playedGames]
    .sort((a, b) => b.gamesPlayed - a.gamesPlayed)
    .slice(0, 5)
    .map((p) => ({
      gameId: p.gameId,
      gameName: displayGameName(p.gameId, p.storedName),
      gamesPlayed: p.gamesPlayed,
      experience: p.experience,
      lastPlayedAt: p.lastPlayedAt,
    }));

  const recentSubs = await getCollection("submissions")
    .find({ studentId, status: "SUBMITTED" })
    .sort({ submittedAt: -1 })
    .limit(10)
    .toArray();
  const asgnIds = [...new Set(recentSubs.map((s) => s.assignmentId).filter(Boolean))];
  const asgns = asgnIds.length
    ? await getCollection("assignments").find({ id: { $in: asgnIds } }).toArray()
    : [];
  const asgnTitle = new Map(asgns.map((a) => [a.id, a.title]));

  // `dailyTasks` ở trên là đúng tập DAILY của mục Nhiệm vụ ngày.
  const tasks = Array.isArray(dailyTasks) ? dailyTasks : [];

  return {
    student: {
      ...summary,
      coins: student.coins || 0,
      stars: student.stars || 0,
      xp: xpInfo.xp,
      level: xpInfo.level,
      xpIntoLevel: xpInfo.xpIntoLevel,
      xpPerLevel: xpInfo.xpPerLevel,
    },
    overview: {
      totalPlays: playedGames.reduce((s, g) => s + g.gamesPlayed, 0),
      gamesPlayed: playedGames.length,
      questsCompleted: [...playsByGame.values()].reduce((s, g) => s + (g.questsCompleted || 0), 0),
      tasksTotal: tasks.length,
      tasksCompleted: tasks.filter((t) => t.completed).length,
      tasksClaimed: tasks.filter((t) => t.claimed).length,
    },
    perGame,
    recentResults: recentResults.map((r) => ({
      id: r.id,
      gameId: r.gameId,
      gameName: displayGameName(r.gameId, r.gameName),
      score: r.score ?? null,
      correctAnswers: r.correctAnswers ?? null,
      totalQuestions: r.totalQuestions ?? null,
      accuracy: r.accuracy ?? null,
      xpGained: r.xpGained || 0,
      createdAt: r.createdAt,
    })),
    recentSubmissions: recentSubs.map((s) => ({
      id: s.id,
      assignmentId: s.assignmentId,
      assignmentTitle: asgnTitle.get(s.assignmentId) || "Bài tập",
      score: s.score,
      correctCount: s.correctCount || 0,
      totalQuestions: s.totalQuestions || 0,
      submittedAt: s.submittedAt,
    })),
  };
}

// ── Trang phụ huynh style admin (Nguyên giao 2026-12-11) ─────────────────
// Bốn mục đọc dữ liệu CỦA CON đã liên kết: bản đồ nhiệt, lịch học tuần của
// lớp con, bài tập cô giáo đã giao, nhiệm vụ ngày. Mọi hàm đều qua
// requireLinkedStudent trước — chưa liên kết là 403, không lộ học sinh khác.

/** Bản đồ nhiệt điểm mù của riêng con (không gồm bạn cùng lớp). */
export async function getChildHeatmap(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  return getStudentHeatmap(studentId);
}

/** Lịch học tuần của lớp con đang học (chỉ đọc). Chưa vào lớp → entries rỗng. */
export async function getChildSchedule(parentId, studentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const classId = student.classId || null;
  if (!classId) return { class: null, entries: [] };
  const cls = await getClassById(classId).catch(() => null);
  const docs = await getCollection("scheduleEntries")
    .find({ scope: "class", classId })
    .toArray();
  const reminders = await reminderStates(parentId, studentId, docs.map((d) => reminderKey("schedule", d.id)));
  const entries = docs
    .map((d) => ({
      id: d.id,
      title: d.title,
      subject: d.subject || null,
      weekday: d.weekday,
      startTime: d.startTime,
      endTime: d.endTime,
      note: d.note || null,
      reminder: reminders.get(reminderKey("schedule", d.id)) || reminderState(null),
    }))
    .sort((a, b) => a.weekday - b.weekday || String(a.startTime).localeCompare(String(b.startTime)));
  return {
    class: cls ? { id: cls.id, name: cls.name, code: cls.code || "" } : { id: classId, name: null, code: "" },
    entries,
  };
}

/**
 * Bài tập cô giáo đã giao cho lớp của con (kể cả bài đích danh giao riêng
 * cho con), kèm trạng thái nộp + điểm của con. Bài đích danh giao cho học
 * sinh khác không hiện — cùng luật với danh sách bài tập phía học sinh.
 */
export async function getChildAssignments(parentId, studentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const classId = student.classId || null;
  const cls = classId ? await getClassById(classId).catch(() => null) : null;
  // Bài đích danh giao riêng cho con vẫn hiện kể cả khi con chưa xếp lớp.
  const docs = await getCollection("assignments")
    .find(classId ? { $or: [{ classId }, { targetStudentIds: studentId }] } : { targetStudentIds: studentId })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  const visible = docs.filter(
    (a) => !a.targetStudentIds?.length || a.targetStudentIds.includes(studentId)
  );
  const ids = visible.map((a) => a.id);
  const subs = ids.length
    ? await getCollection("submissions")
        .find({ assignmentId: { $in: ids }, studentId })
        .sort({ submittedAt: -1 })
        .toArray()
    : [];
  const subByAssignment = new Map();
  for (const sub of subs) {
    const cur = subByAssignment.get(sub.assignmentId) || { attempts: 0, latest: null };
    cur.attempts += 1;
    if (!cur.latest && sub.status === "SUBMITTED") cur.latest = sub;
    subByAssignment.set(sub.assignmentId, cur);
  }
  const now = Date.now();
  const reminders = await reminderStates(parentId, studentId, visible.map((a) => reminderKey("assignment", a.id)));
  const assignments = visible.map((a) => {
    const sub = subByAssignment.get(a.id);
    const latest = sub?.latest || null;
    return {
      id: a.id,
      title: a.title,
      description: a.description || "",
      subject: a.subject || null,
      status: a.status || "ACTIVE",
      isExam: !!a.isExam,
      deadline: a.deadline || null,
      overdue: !latest && a.deadline ? new Date(a.deadline).getTime() < now : false,
      questionCount: (a.questionIds || []).length,
      createdAt: a.createdAt || null,
      reminder: reminders.get(reminderKey("assignment", a.id)) || reminderState(null),
      submission: latest
        ? {
            status: latest.status,
            score: latest.score ?? null,
            correctCount: latest.correctCount || 0,
            totalQuestions: latest.totalQuestions || 0,
            submittedAt: latest.submittedAt || null,
            attempts: sub.attempts,
          }
        : null,
    };
  });
  return {
    class: cls ? { id: cls.id, name: cls.name, code: cls.code || "" } : { id: classId, name: null, code: "" },
    assignments,
  };
}

/**
 * Chi tiết bài làm của con cho phụ huynh: từng câu hỏi, đáp án của con,
 * đáp án đúng, đúng/sai. Chỉ con ĐÃ LIÊN KẾT (requireLinkedStudent) và
 * chỉ bài thuộc lớp con / giao đích danh cho con; chưa nộp → 404, không
 * lộ đáp án đúng của bài chưa làm.
 */
export async function getChildAssignmentDetail(parentId, studentId, assignmentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const assignment = await getCollection("assignments").findOne({ id: assignmentId });
  const visible = assignment && (
    (student.classId && assignment.classId === student.classId)
    || (assignment.targetStudentIds || []).includes(studentId)
  );
  if (!visible) throw httpError("Không tìm thấy bài tập của con", 404);
  const result = await getAssignmentResult(assignmentId, studentId, { showCorrectAnswer: true });
  const assignmentInfo = {
    id: assignment.id,
    title: assignment.title,
    description: assignment.description || "",
    subject: assignment.subject || null,
    deadline: assignment.deadline || null,
    status: assignment.status || "ACTIVE",
    isExam: !!assignment.isExam,
  };
  if (!result) {
    const preview = await getAssignmentPreview(assignmentId, { includeCorrectAnswer: false });
    return {
      assignment: assignmentInfo,
      readOnly: true,
      submitted: false,
      submission: null,
      submissions: [],
      detail: (preview?.questions || []).map((q) => ({
        questionId: q.id, question: q.content, type: q.type, options: q.options || [],
        userAnswer: null, isCorrect: null,
      })),
      submittedCount: 0,
      maxAttempts: assignment.maxAttempts ?? 1,
    };
  }
  return {
    assignment: assignmentInfo,
    readOnly: true,
    submitted: true,
    submission: result.submission,
    submissions: result.submissions,
    detail: result.detail,
    submittedCount: result.submittedCount,
    maxAttempts: result.maxAttempts,
  };
}

/**
 * Phụ huynh nhắc con đã liên kết: bài tập / nhiệm vụ ngày / lịch học / mục tiêu.
 * Backend tự kiểm tra đối tượng thuộc con, chống spam 6 giờ cho cùng một mục.
 */
export async function remindChild(parent, studentId, { kind, refId } = {}) {
  const parentId = parent?.sub || parent?.id;
  const student = await requireLinkedStudent(parentId, studentId);
  const type = String(kind || "");
  const id = String(refId || "");
  if (!["assignment", "task", "schedule", "goal"].includes(type) || !id) {
    throw httpError("Loại nhắc nhở không hợp lệ", 400);
  }
  let title = "Bố/mẹ nhắc con";
  let message = "";
  let link = "#/";
  if (type === "assignment") {
    const a = await getCollection("assignments").findOne({ id });
    const visible = a && ((student.classId && a.classId === student.classId)
      || (a.targetStudentIds || []).includes(studentId));
    if (!visible) throw httpError("Không tìm thấy bài tập của con", 404);
    const submitted = await getCollection("submissions").findOne({ assignmentId: id, studentId, status: "SUBMITTED" });
    if (submitted) throw httpError("Con đã nộp bài này rồi", 400);
    title = "Bố/mẹ nhắc làm bài tập";
    message = `Con nhớ làm bài “${a.title}”${a.deadline ? ` trước ${formatDateTimeVn(a.deadline)}` : ""} nhé!`;
    link = `#/assignment/${encodeURIComponent(id)}`;
  } else if (type === "task") {
    const tasks = await getUserTaskProgress(studentId, "DAILY");
    const task = tasks.find((t) => String(t.id) === id);
    if (!task) throw httpError("Không tìm thấy nhiệm vụ của con", 404);
    if (task.completed || task.claimed) throw httpError("Con đã hoàn thành nhiệm vụ này", 400);
    title = "Bố/mẹ nhắc nhiệm vụ hôm nay";
    message = `Con còn nhiệm vụ “${task.name}” (${task.progress}/${task.target}), cố gắng hoàn thành nhé!`;
    link = "#/daily-tasks";
  } else if (type === "schedule") {
    const entry = await getCollection("scheduleEntries").findOne({ id, scope: "class", classId: student.classId || "" });
    if (!entry) throw httpError("Không tìm thấy buổi học của con", 404);
    title = "Bố/mẹ nhắc lịch học";
    message = `Con nhớ buổi học “${entry.title}” lúc ${entry.startTime}–${entry.endTime} nhé!`;
    link = "#/schedule";
  } else {
    const goal = await getCollection("parent_goals").findOne({ id, studentId });
    if (!goal) throw httpError("Không tìm thấy mục tiêu của con", 404);
    if (goal.status !== "active") throw httpError("Mục tiêu này không còn đang thực hiện", 400);
    title = "Bố/mẹ nhắc mục tiêu tuần";
    message = `Con cố gắng hoàn thành mục tiêu tuần này để nhận ${goal.rewardCoins || 0} xu thưởng nhé!`;
    link = "#/daily-tasks";
  }
  const key = reminderKey(type, id);
  const states = await reminderStates(parentId, studentId, [key]);
  const state = states.get(key);
  if (state?.nextAvailableAt) {
    const err = httpError("Vừa nhắc con rồi, hãy chờ thêm trước khi nhắc lại", 429);
    err.reminder = state;
    throw err;
  }
  const parentDoc = await getCollection(USERS).findOne({ id: parentId }).catch(() => null);
  const notification = await createNotification({
    fromUserId: parentId,
    fromUsername: parent?.username || parentDoc?.username || "",
    fromName: parent?.name || parentDoc?.name || "Bố/mẹ",
    toUserId: studentId,
    type: "PARENT_REMINDER",
    title,
    message,
    link,
    data: { reminderKey: key, kind: type, refId: id, link },
  });
  if (!notification) throw httpError("Thông báo đang bị tắt trong cấu hình hệ thống", 503);
  return { ok: true, notificationId: notification.id, reminder: reminderState(notification.createdAt) };
}

/** Nhiệm vụ ngày của con — cùng tập + hình dạng học sinh thấy ở /tasks/me. */
export async function getChildDailyTasks(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  const rawTasks = await getUserTaskProgress(studentId, "DAILY");
  const reminders = await reminderStates(parentId, studentId, rawTasks.map((t) => reminderKey("task", t.id)));
  const tasks = rawTasks.map((t) => ({ ...t, reminder: reminders.get(reminderKey("task", t.id)) || reminderState(null) }));
  return {
    scope: "DAILY",
    tasks,
    completedCount: tasks.filter((t) => t.completed).length,
    totalCount: tasks.length,
  };
}

/**
 * Báo cáo tuần của con (Nguyên giao 2026-12-11): 7 ngày gần nhất so với
 * 7 ngày trước đó — ván game, độ chính xác, thời gian chơi, bài tập nộp,
 * nhiệm vụ đã nhận thưởng, hoạt động từng ngày, chủ đề mạnh/yếu nhất.
 * Toàn bộ từ dữ liệu thật (results/submissions/assignments/task progress).
 */
export async function getChildWeeklyReport(parentId, studentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const now = Date.now();
  const DAY = 24 * 3600 * 1000;
  const thisStart = new Date(now - 7 * DAY).toISOString();
  const prevStart = new Date(now - 14 * DAY).toISOString();

  const [results, subs, heatmap, playEvents] = await Promise.all([
    getCollection("results").find({ userId: studentId, createdAt: { $gte: prevStart } }).toArray(),
    getCollection("submissions").find({ studentId, status: "SUBMITTED", submittedAt: { $gte: prevStart } }).toArray(),
    getStudentHeatmap(studentId).catch(() => null),
    // Lượt coop/offline ghi task_events GAME_PLAYED nhưng ván dở không có
    // results — gộp vào báo cáo để "hôm nay chơi 3 game" không còn 0.
    getCollection("task_events").find({ userId: studentId, type: "GAME_PLAYED", createdAt: { $gte: prevStart } }).toArray().catch(() => []),
  ]);
  const taskProgress = await getCollection("user_task_progress")
    .find({ userId: studentId, claimedAt: { $gte: prevStart } })
    .toArray()
    .catch(() => []);

  const summarize = (fromIso, toIso) => {
    const inWindow = (iso) => iso && iso >= fromIso && (!toIso || iso < toIso);
    const rs = results.filter((r) => inWindow(r.createdAt));
    const ss = subs.filter((s) => inWindow(s.submittedAt));
    const correct = rs.reduce((sum, r) => sum + (Number(r.correctAnswers) || 0), 0);
    const total = rs.reduce((sum, r) => sum + (Number(r.totalQuestions) || 0), 0);
    return {
      plays: Math.max(rs.length, playEvents.filter((e) => inWindow(e.createdAt)).length),
      accuracy: total > 0 ? Math.round((correct / total) * 100) : null,
      playMinutes: Math.round(rs.reduce((sum, r) => sum + (Number(r.completionTime) || 0), 0) / 60),
      xpGained: rs.reduce((sum, r) => sum + (Number(r.xpGained) || 0), 0),
      assignmentsSubmitted: ss.length,
      avgScore: ss.length
        ? Math.round(ss.reduce((sum, s) => sum + (Number(s.score) || 0), 0) / ss.length)
        : null,
      tasksClaimed: taskProgress.filter((t) => inWindow(t.claimedAt)).length,
    };
  };

  // Bài tập tới hạn trong tuần này (lớp của con) + đã nộp hay chưa.
  let assignmentsDue = 0;
  let assignmentsDone = 0;
  if (student.classId) {
    const due = await getCollection("assignments")
      .find({ classId: student.classId, deadline: { $gte: thisStart, $lte: new Date(now).toISOString() } })
      .toArray();
    const visible = due.filter(
      (a) => !a.targetStudentIds?.length || a.targetStudentIds.includes(studentId)
    );
    assignmentsDue = visible.length;
    if (visible.length) {
      const doneSubs = await getCollection("submissions")
        .find({ studentId, status: "SUBMITTED", assignmentId: { $in: visible.map((a) => a.id) } })
        .toArray();
      assignmentsDone = new Set(doneSubs.map((s) => s.assignmentId)).size;
    }
  }

  // Hoạt động từng ngày trong 7 ngày gần nhất (ngày theo giờ Việt Nam).
  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const vn = new Date(now - i * DAY + 7 * 3600 * 1000);
    const dayKey = vn.toISOString().slice(0, 10);
    const dayResults = results.filter((r) => {
      if (!r.createdAt) return false;
      const rvn = new Date(new Date(r.createdAt).getTime() + 7 * 3600 * 1000);
      return rvn.toISOString().slice(0, 10) === dayKey;
    });
    daily.push({
      date: dayKey,
      plays: Math.max(dayResults.length, playEvents.filter((e) => e.createdAt && new Date(new Date(e.createdAt).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10) === dayKey).length),
      playMinutes: Math.round(dayResults.reduce((sum, r) => sum + (Number(r.completionTime) || 0), 0) / 60),
    });
  }

  const cells = (heatmap?.cells || []).filter((c) => c.studentId === studentId && c.answered > 0);
  const topicLabel = new Map((heatmap?.topics || []).map((t) => [t.key, t.label]));
  const byAccuracy = [...cells].sort((a, b) => a.accuracy - b.accuracy);
  const weakest = byAccuracy.slice(0, 3).map((c) => ({
    label: topicLabel.get(c.topicKey) || c.topicKey,
    accuracy: c.accuracy,
    answered: c.answered,
    level: c.level,
  }));
  const strongest = byAccuracy.slice(-3).reverse().map((c) => ({
    label: topicLabel.get(c.topicKey) || c.topicKey,
    accuracy: c.accuracy,
    answered: c.answered,
    level: c.level,
  }));

  return {
    student: await studentSummary(student),
    range: { from: thisStart, to: new Date(now).toISOString() },
    thisWeek: { ...summarize(thisStart, null), assignmentsDue, assignmentsDone },
    prevWeek: summarize(prevStart, thisStart),
    daily,
    weakest,
    strongest,
  };
}

/**
 * Tiến độ English B1 con đã đồng bộ lên tài khoản — chỉ khi đã liên kết.
 * Bản ghi cloud không chứa bản ghi âm; `hasData` cho UI phân biệt "chưa
 * đồng bộ" với "đã đồng bộ nhưng chưa học".
 */
export async function getChildEnglishB1(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  return englishB1ProgressService.getForParent(studentId);
}


/**
 * Xem trước khu phụ huynh cho admin (chỉ đọc): đúng dữ liệu phụ huynh đó
 * nhìn thấy với con ĐÃ LIÊN KẾT active — bài tập + nhiệm vụ ngày. Không
 * giả lập phiên phụ huynh, không thao tác thay (nhắc/nộp/sửa đều không có
 * ở đây); route chốt requireRoles("admin").
 */
export async function previewParentAdmin(parentId) {
  const parent = await findUserByAnyId(parentId);
  if (!parent || parent.role !== "parent") {
    const e = new Error("Không tìm thấy phụ huynh");
    e.status = 404;
    throw e;
  }
  const children = await listChildren(parent.id);
  const previews = [];
  for (const child of children) {
    const [assignments, daily] = await Promise.all([
      getChildAssignments(parent.id, child.id).catch(() => ({ assignments: [] })),
      getChildDailyTasks(parent.id, child.id).catch(() => ({ tasks: [], completedCount: 0, totalCount: 0 })),
    ]);
    previews.push({
      child,
      assignments: assignments.assignments || [],
      dailyTasks: daily.tasks || [],
      completedCount: daily.completedCount || 0,
      totalCount: daily.totalCount || 0,
    });
  }
  return {
    readOnly: true,
    parent: { id: parent.id, name: parent.fullName || parent.name, username: parent.username },
    children: previews,
  };
}

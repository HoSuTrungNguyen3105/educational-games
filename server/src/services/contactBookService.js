// services/contactBookService.js
//
// Sổ liên lạc điện tử (Nguyên giao 2026-12-20): đơn xin nghỉ học, nhận xét
// của giáo viên và tin nhắn phụ huynh ↔ giáo viên chủ nhiệm. Mọi thao tác
// đều kiểm tra quan hệ ở backend: phụ huynh phải đã liên kết với học sinh,
// giáo viên phải phụ trách lớp của học sinh (admin xem tất cả).

import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/response.js";
import * as attendanceService from "./attendanceService.js";
import * as notificationService from "./notificationService.js";
import { isLinked } from "./parentService.js";

const clean = (doc) => {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
};

/** Tên hiển thị khớp tài khoản hiện tại: họ tên đầy đủ trước, tên ngắn sau. */
export function displayNameOf(user, fallback = "") {
  return user?.fullName || user?.name || fallback || "";
}

async function usersById(ids) {
  const unique = [...new Set((ids || []).filter(Boolean))];
  if (!unique.length) return new Map();
  const docs = await getCollection("users").find({ id: { $in: unique } }).toArray().catch(() => []);
  return new Map(docs.map((u) => [u.id, u]));
}

async function classNamesById(ids) {
  const unique = [...new Set((ids || []).filter(Boolean))];
  if (!unique.length) return new Map();
  const docs = await getCollection("classes").find({ id: { $in: unique } }).toArray().catch(() => []);
  return new Map(docs.map((c) => [c.id, c.name || ""]));
}

/** Giáo viên phụ trách từng lớp (để giao việc xử lý luồng tin nhắn). */
async function classTeachersByClassId(classIds) {
  const unique = [...new Set((classIds || []).filter(Boolean))];
  const out = new Map(unique.map((id) => [id, []]));
  if (!unique.length) return out;
  const mappings = await getCollection("teacher_classes")
    .find({ classId: { $in: unique } }).toArray().catch(() => []);
  const teachers = await usersById(mappings.map((m) => m.teacherId));
  for (const m of mappings) {
    const t = teachers.get(m.teacherId);
    if (t) out.get(m.classId)?.push({ id: t.id, name: displayNameOf(t, t.username || "") });
  }
  return out;
}

async function requireLinkedParent(parentId, studentId) {
  if (!(await isLinked(parentId, studentId))) throw httpError("Bạn chưa liên kết với học sinh này", 403);
}

async function studentOr404(studentId) {
  const student = await getCollection("users").findOne({ id: studentId, role: "student" });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  return student;
}

/** Giáo viên có phụ trách lớp của học sinh không (admin luôn được). */
async function requireClassTeacher(user, student) {
  if (user.role === "admin") return;
  if (!student.classId) throw httpError("Học sinh chưa thuộc lớp nào", 403);
  const mapping = await getCollection("teacher_classes").findOne({
    teacherId: user.sub,
    classId: student.classId,
  });
  if (!mapping) throw httpError("Bạn không phụ trách lớp của học sinh này", 403);
}

async function notify(toUserId, fromUser, title, message, link = "#/parent") {
  try {
    const senderDoc = fromUser?.sub
      ? await getCollection("users").findOne({ id: fromUser.sub }).catch(() => null)
      : null;
    await notificationService.createNotification({
      toUserId,
      fromUserId: fromUser?.sub || fromUser?.id || "",
      fromUsername: fromUser?.username || "",
      fromName: displayNameOf(senderDoc, fromUser?.fullName || fromUser?.name || ""),
      type: "SYSTEM",
      title,
      message,
      link,
    });
  } catch (e) {
    console.error("[contactBook] Gửi thông báo thất bại:", e.message);
  }
}

// ── Điểm danh của con (phụ huynh xem) ────────────────────────────────────
export async function getChildAttendance(parentId, studentId, { month } = {}) {
  await requireLinkedParent(parentId, studentId);
  const records = await attendanceService.listByUser(studentId, { month });
  const stats = { present: 0, absent: 0, late: 0 };
  for (const r of records) if (stats[r.status] !== undefined) stats[r.status] += 1;
  return { records, stats };
}

// ── Đơn xin nghỉ học ─────────────────────────────────────────────────────
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function eachDate(from, to) {
  const dates = [];
  const cur = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cur <= end && dates.length <= 31) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

export async function createLeaveRequest(parent, studentId, { dateFrom, dateTo, reason } = {}) {
  await requireLinkedParent(parent.sub, studentId);
  const student = await studentOr404(studentId);
  const from = String(dateFrom || "").trim();
  const to = String(dateTo || dateFrom || "").trim();
  if (!DATE_RE.test(from) || !DATE_RE.test(to) || to < from) {
    throw httpError("Ngày xin nghỉ không hợp lệ", 400);
  }
  if (eachDate(from, to).length > 31) throw httpError("Đơn xin nghỉ tối đa 31 ngày", 400);
  if (!String(reason || "").trim()) throw httpError("Vui lòng ghi lý do xin nghỉ", 400);
  const parentDoc = await getCollection("users").findOne({ id: parent.sub }).catch(() => null);
  const doc = {
    id: uid("leave"),
    parentId: parent.sub,
    parentName: displayNameOf(parentDoc, parent.fullName || parent.name || ""),
    studentId,
    studentName: student.name,
    classId: student.classId || null,
    dateFrom: from,
    dateTo: to,
    reason: String(reason).trim().slice(0, 500),
    status: "pending",
    decidedBy: null,
    decidedByName: null,
    decidedAt: null,
    createdAt: new Date().toISOString(),
  };
  await getCollection("leave_requests").insertOne(doc);
  // Báo giáo viên của lớp.
  if (student.classId) {
    const mappings = await getCollection("teacher_classes").find({ classId: student.classId }).toArray();
    for (const m of mappings) {
      await notify(m.teacherId, parent, "Đơn xin nghỉ học mới",
        `${student.name} xin nghỉ từ ${from} đến ${to}: ${doc.reason}`, "#/dashboard/attendance");
    }
  }
  return clean(doc);
}

export async function listLeaveRequests(user) {
  let query;
  if (user.role === "parent") {
    query = { parentId: user.sub };
  } else if (user.role === "admin") {
    query = {};
  } else {
    const mappings = await getCollection("teacher_classes").find({ teacherId: user.sub }).toArray();
    query = { classId: { $in: mappings.map((m) => m.classId) } };
  }
  const docs = await getCollection("leave_requests")
    .find(query).sort({ createdAt: -1 }).limit(200).toArray();
  const [parents, classNames] = await Promise.all([
    usersById(docs.map((d) => d.parentId)),
    classNamesById(docs.map((d) => d.classId)),
  ]);
  return docs.map((d) => ({
    ...clean(d),
    // Tên phụ huynh lấy theo tài khoản hiện tại (khớp người gửi thật),
    // bản lưu lúc gửi chỉ là dự phòng khi tài khoản đã bị xoá.
    parentName: displayNameOf(parents.get(d.parentId), d.parentName || ""),
    className: d.classId ? classNames.get(d.classId) || "" : "",
  }));
}

export async function decideLeaveRequest(teacher, id, approve) {
  const doc = await getCollection("leave_requests").findOne({ id });
  if (!doc) throw httpError("Không tìm thấy đơn xin nghỉ", 404);
  if (doc.status !== "pending") throw httpError("Đơn này đã được xử lý", 400);
  const student = await studentOr404(doc.studentId);
  await requireClassTeacher(teacher, student);
  const status = approve ? "approved" : "rejected";
  await getCollection("leave_requests").updateOne(
    { id },
    { $set: { status, decidedBy: teacher.sub, decidedByName: teacher.fullName || teacher.name || "", decidedAt: new Date().toISOString() } },
  );
  if (approve) {
    // Ghi vắng có phép vào điểm danh từng ngày của đơn.
    for (const date of eachDate(doc.dateFrom, doc.dateTo)) {
      await attendanceService.saveRecord({
        userId: doc.studentId,
        date,
        status: "absent",
        notes: `Nghỉ có phép: ${doc.reason}`,
        source: "leave",
        updatedBy: teacher.sub,
      }).catch(() => {});
    }
  }
  await notify(doc.parentId, teacher,
    approve ? "Đơn xin nghỉ đã được duyệt" : "Đơn xin nghỉ bị từ chối",
    `${doc.studentName} xin nghỉ từ ${doc.dateFrom} đến ${doc.dateTo} — ${approve ? "đã duyệt, ghi vắng có phép" : "giáo viên chưa đồng ý, vui lòng liên hệ thêm"}.`);
  return clean({ ...doc, status });
}

// ── Nhận xét của giáo viên ───────────────────────────────────────────────
export async function createTeacherComment(teacher, studentId, { content } = {}) {
  const student = await studentOr404(studentId);
  await requireClassTeacher(teacher, student);
  const text = String(content || "").trim();
  if (!text) throw httpError("Nội dung nhận xét không được trống", 400);
  const teacherDoc = await getCollection("users").findOne({ id: teacher.sub }).catch(() => null);
  const doc = {
    id: uid("cmt"),
    studentId,
    studentName: student.name,
    classId: student.classId || null,
    teacherId: teacher.sub,
    teacherName: displayNameOf(teacherDoc, teacher.fullName || teacher.name || ""),
    content: text.slice(0, 1000),
    createdAt: new Date().toISOString(),
  };
  await getCollection("teacher_comments").insertOne(doc);
  const links = await getCollection("parentLinks").find({ studentId }).toArray();
  for (const link of links) {
    await notify(link.parentId, teacher, "Nhận xét mới của giáo viên",
      `${student.name}: ${doc.content.slice(0, 120)}`);
  }
  return clean(doc);
}

export async function listTeacherComments(user, studentId) {
  if (user.role === "parent") {
    await requireLinkedParent(user.sub, studentId);
  } else {
    const student = await studentOr404(studentId);
    await requireClassTeacher(user, student);
  }
  const docs = await getCollection("teacher_comments")
    .find({ studentId }).sort({ createdAt: -1 }).limit(100).toArray();
  return docs.map(clean);
}

// ── Tin nhắn phụ huynh ↔ giáo viên chủ nhiệm ────────────────────────────
// Một luồng theo (phụ huynh, học sinh): phụ huynh nhắn, giáo viên của lớp
// trả lời trong cùng luồng của đúng phụ huynh đó (học sinh có thể có nhiều
// phụ huynh liên kết — không trộn luồng). Không dùng hệ DM mã hoá.
// Chưa đọc thật: mỗi tin có readBy[]; mở luồng là đánh dấu tin phía bên
// kia đã đọc bởi chính tài khoản đang xem. Đã xử lý/giao việc lưu ở
// contact_thread_states theo (studentId, parentId); phụ huynh nhắn mới
// thì luồng tự mở lại (handled=false).
const THREAD_STATES = "contact_thread_states";
const threadKey = (studentId, parentId) => `${studentId}::${parentId}`;

async function upsertThreadState(student, parentId, patch) {
  const id = threadKey(student.id, parentId);
  const now = new Date().toISOString();
  const existing = await getCollection(THREAD_STATES).findOne({ id }).catch(() => null);
  const doc = {
    ...(existing || { id, studentId: student.id, parentId, handled: false, handledBy: null, handledByName: null, handledAt: null, assigneeId: null, assigneeName: null, createdAt: now }),
    classId: student.classId || null,
    ...patch,
    updatedAt: now,
  };
  const { _id, ...rest } = doc;
  await getCollection(THREAD_STATES).updateOne({ id }, { $set: rest }, { upsert: true });
  return rest;
}

export async function sendContactMessage(user, studentId, { content, parentId: wantedParentId } = {}) {
  const student = await studentOr404(studentId);
  const text = String(content || "").trim();
  if (!text) throw httpError("Nội dung tin nhắn không được trống", 400);
  let parentId;
  if (user.role === "parent") {
    await requireLinkedParent(user.sub, studentId);
    parentId = user.sub;
  } else {
    await requireClassTeacher(user, student);
    if (wantedParentId) {
      // Nhắn riêng đúng phụ huynh đã chọn — phải là phụ huynh đã liên kết.
      if (!(await isLinked(wantedParentId, studentId))) {
        throw httpError("Phụ huynh này chưa liên kết với học sinh", 403);
      }
      parentId = wantedParentId;
    } else {
      const last = await getCollection("contact_messages")
        .find({ studentId }).sort({ createdAt: -1 }).limit(1).toArray();
      if (last[0]?.parentId) {
        parentId = last[0].parentId;
      } else {
        const link = await getCollection("parentLinks").findOne({ studentId });
        if (!link) throw httpError("Học sinh chưa có phụ huynh liên kết để nhắn", 400);
        parentId = link.parentId;
      }
    }
  }
  const senderDoc = await getCollection("users").findOne({ id: user.sub }).catch(() => null);
  const doc = {
    id: uid("cmsg"),
    studentId,
    studentName: student.name,
    classId: student.classId || null,
    parentId,
    fromRole: user.role === "parent" ? "parent" : "teacher",
    fromId: user.sub,
    fromName: displayNameOf(senderDoc, user.fullName || user.name || ""),
    content: text.slice(0, 1000),
    readBy: [user.sub],
    createdAt: new Date().toISOString(),
  };
  await getCollection("contact_messages").insertOne(doc);
  if (user.role === "parent") {
    // Tin mới từ phụ huynh → luồng cần xử lý lại.
    await upsertThreadState(student, parentId, { handled: false }).catch(() => {});
    if (student.classId) {
      const mappings = await getCollection("teacher_classes").find({ classId: student.classId }).toArray();
      for (const m of mappings) {
        await notify(m.teacherId, user, "Tin nhắn từ phụ huynh",
          `${doc.fromName || "Phụ huynh"} (phụ huynh của ${student.name}): ${doc.content.slice(0, 120)}`, "#/dashboard/communication?tab=parents");
      }
    }
  } else {
    await notify(parentId, user, "Giáo viên đã trả lời",
      `${student.name}: ${doc.content.slice(0, 120)}`);
  }
  return clean(doc);
}

export async function listContactMessages(user, studentId, { parentId } = {}) {
  let query;
  if (user.role === "parent") {
    await requireLinkedParent(user.sub, studentId);
    query = { studentId, parentId: user.sub };
  } else {
    const student = await studentOr404(studentId);
    await requireClassTeacher(user, student);
    query = { studentId };
    if (parentId) {
      if (!(await isLinked(parentId, studentId))) {
        throw httpError("Phụ huynh này chưa liên kết với học sinh", 403);
      }
      query.parentId = parentId;
    }
  }
  const docs = await getCollection("contact_messages")
    .find(query).sort({ createdAt: 1 }).limit(300).toArray();
  // Mở luồng = đã đọc tin của phía bên kia (chỉ tài khoản đang xem).
  const unreadIds = docs
    .filter((d) => d.fromId !== user.sub && !(d.readBy || []).includes(user.sub))
    .map((d) => d.id);
  if (unreadIds.length) {
    await getCollection("contact_messages").updateMany(
      { id: { $in: unreadIds } },
      { $addToSet: { readBy: user.sub } },
    ).catch(() => {});
    for (const d of docs) {
      if (unreadIds.includes(d.id)) d.readBy = [...(d.readBy || []), user.sub];
    }
  }
  const senders = await usersById(docs.map((d) => d.fromId));
  return docs.map((d) => ({
    ...clean(d),
    fromName: displayNameOf(senders.get(d.fromId), d.fromName || ""),
  }));
}

/** Đánh dấu đã xử lý / giao việc cho một luồng (giáo viên lớp hoặc admin). */
export async function updateThreadState(user, studentId, { parentId, handled, assigneeId } = {}) {
  const student = await studentOr404(studentId);
  await requireClassTeacher(user, student);
  if (!parentId || !(await isLinked(parentId, studentId))) {
    throw httpError("Phụ huynh này chưa liên kết với học sinh", 403);
  }
  const patch = {};
  if (typeof handled === "boolean") {
    patch.handled = handled;
    patch.handledBy = handled ? user.sub : null;
    const me = await getCollection("users").findOne({ id: user.sub }).catch(() => null);
    patch.handledByName = handled ? displayNameOf(me, user.fullName || user.name || "") : null;
    patch.handledAt = handled ? new Date().toISOString() : null;
  }
  if (assigneeId !== undefined) {
    if (!assigneeId) {
      patch.assigneeId = null;
      patch.assigneeName = null;
    } else {
      // Chỉ giao cho giáo viên phụ trách lớp của học sinh hoặc admin.
      const assignee = await getCollection("users").findOne({ id: assigneeId }).catch(() => null);
      if (!assignee) throw httpError("Không tìm thấy người được giao việc", 404);
      if (assignee.role !== "admin") {
        const mapping = student.classId
          ? await getCollection("teacher_classes").findOne({ teacherId: assigneeId, classId: student.classId })
          : null;
        if (!mapping) throw httpError("Chỉ giao việc cho giáo viên phụ trách lớp của học sinh hoặc quản trị viên", 403);
      }
      patch.assigneeId = assignee.id;
      patch.assigneeName = displayNameOf(assignee, assignee.username || "");
    }
  }
  if (!Object.keys(patch).length) throw httpError("Không có thay đổi nào để lưu", 400);
  const state = await upsertThreadState(student, parentId, patch);
  if (patch.assigneeId && patch.assigneeId !== user.sub) {
    await notify(patch.assigneeId, user, "Được giao xử lý tin nhắn phụ huynh",
      `Luồng tin nhắn của phụ huynh học sinh ${student.name} được giao cho bạn xử lý.`,
      "#/dashboard/communication?tab=parents");
  }
  return clean(state);
}

/**
 * Hộp thư giáo viên/admin: một dòng cho mỗi luồng (học sinh × phụ huynh)
 * kèm tên phụ huynh hiện tại, lớp, số tin chưa đọc thật, trạng thái đã
 * xử lý và người được giao. Admin thấy tất cả, giáo viên chỉ lớp mình.
 */
export async function teacherInbox(teacher) {
  let classIds = null;
  if (teacher.role !== "admin") {
    const mappings = await getCollection("teacher_classes").find({ teacherId: teacher.sub }).toArray();
    classIds = mappings.map((m) => m.classId);
  }
  const msgQuery = classIds ? { classId: { $in: classIds } } : {};
  const messages = await getCollection("contact_messages")
    .find(msgQuery).sort({ createdAt: -1 }).limit(1000).toArray();
  const byThread = new Map();
  for (const m of messages) {
    const key = threadKey(m.studentId, m.parentId || "");
    if (!byThread.has(key)) {
      byThread.set(key, {
        studentId: m.studentId,
        studentName: m.studentName,
        parentId: m.parentId || null,
        classId: m.classId,
        lastMessage: m.content,
        lastFromRole: m.fromRole,
        lastFromName: m.fromName || "",
        lastAt: m.createdAt,
        count: 0,
        unreadCount: 0,
      });
    }
    const thread = byThread.get(key);
    thread.count += 1;
    if (m.fromRole === "parent" && !(m.readBy || []).includes(teacher.sub)) {
      thread.unreadCount += 1;
    }
  }
  const threads = [...byThread.values()];
  const [parents, classNames, teachersByClass, states] = await Promise.all([
    usersById(threads.map((t) => t.parentId)),
    classNamesById(threads.map((t) => t.classId)),
    classTeachersByClassId(threads.map((t) => t.classId)),
    threads.length
      ? getCollection(THREAD_STATES)
          .find({ id: { $in: threads.map((t) => threadKey(t.studentId, t.parentId || "")) } })
          .toArray().catch(() => [])
      : [],
  ]);
  const stateByKey = new Map(states.map((st) => [st.id, st]));
  return threads.map((t) => {
    const state = stateByKey.get(threadKey(t.studentId, t.parentId || ""));
    return {
      ...t,
      parentName: displayNameOf(parents.get(t.parentId), t.lastFromRole === "parent" ? t.lastFromName : ""),
      className: t.classId ? classNames.get(t.classId) || "" : "",
      handled: Boolean(state?.handled),
      handledByName: state?.handledByName || null,
      handledAt: state?.handledAt || null,
      assigneeId: state?.assigneeId || null,
      assigneeName: state?.assigneeName || null,
      assignees: t.classId ? teachersByClass.get(t.classId) || [] : [],
    };
  });
}

/**
 * Danh bạ học sinh trong phạm vi để nhắn riêng phụ huynh từng em (kể cả
 * chưa từng nhắn): admin tất cả, giáo viên chỉ lớp mình phụ trách.
 * Kèm phụ huynh đã liên kết (tên hiện tại) + giáo viên của lớp.
 */
export async function listContactStudents(user, { q = "", classId = "" } = {}) {
  let classIds = null;
  if (user.role !== "admin") {
    const mappings = await getCollection("teacher_classes").find({ teacherId: user.sub }).toArray();
    classIds = mappings.map((m) => m.classId);
    if (classId && !classIds.includes(classId)) {
      throw httpError("Bạn không phụ trách lớp này", 403);
    }
  }
  const query = { role: "student" };
  if (classId) query.classId = classId;
  else if (classIds) query.classId = { $in: classIds };
  const needle = String(q || "").trim().toLowerCase();
  let students = await getCollection("users").find(query).sort({ name: 1 }).limit(500).toArray();
  if (needle) {
    students = students.filter((st) =>
      [st.name, st.fullName, st.username].some((v) => String(v || "").toLowerCase().includes(needle)));
  }
  students = students.slice(0, 200);
  const links = students.length
    ? await getCollection("parentLinks")
        .find({ studentId: { $in: students.map((st) => st.id) } }).toArray().catch(() => [])
    : [];
  const [parents, classNames, teachersByClass] = await Promise.all([
    usersById(links.map((l) => l.parentId)),
    classNamesById(students.map((st) => st.classId)),
    classTeachersByClassId(students.map((st) => st.classId)),
  ]);
  const parentsByStudent = new Map();
  for (const link of links) {
    if (link.status && String(link.status).toLowerCase() !== "active") continue;
    const parent = parents.get(link.parentId);
    if (!parent) continue;
    if (!parentsByStudent.has(link.studentId)) parentsByStudent.set(link.studentId, []);
    parentsByStudent.get(link.studentId).push({
      id: parent.id,
      name: displayNameOf(parent, parent.username || ""),
      username: parent.username || "",
    });
  }
  return students.map((st) => ({
    studentId: st.id,
    studentName: displayNameOf(st, st.username || ""),
    username: st.username || "",
    classId: st.classId || null,
    className: st.classId ? classNames.get(st.classId) || "" : "",
    parents: parentsByStudent.get(st.id) || [],
    assignees: st.classId ? teachersByClass.get(st.classId) || [] : [],
  }));
}

// ── Mục tiêu học tập + thưởng xu (phụ huynh đặt cho con) ─────────────────
// Mục tiêu theo TUẦN hiện tại (thứ 2 → chủ nhật, giờ Việt Nam): làm xong
// X bài tập hoặc chơi X ván game thì con được thưởng xu tự động. Đánh giá
// mỗi lần phụ huynh/con mở danh sách mục tiêu; đạt là cộng xu một lần duy
// nhất (chuyển trạng thái achieved trước khi cộng để không cộng trùng).
function vietnamWeekStart(now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  const day = vn.getUTCDay(); // 0 = chủ nhật
  const diffToMonday = (day + 6) % 7;
  const mondayUtc = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - diffToMonday);
  return new Date(mondayUtc - 7 * 3600 * 1000);
}

const GOAL_METRICS = ["assignments", "games", "subject_assignments", "subject_avg"];
const SUBJECT_AVG_MIN_SUBMISSIONS = 3;

function normalizeGoalInput({ metric, target, rewardCoins, subject, subjectId } = {}) {
  const m = GOAL_METRICS.includes(metric) ? metric : "assignments";
  const t = Math.round(Number(target) || 0);
  const reward = Math.round(Number(rewardCoins) || 0);
  const subj = String(subject || "").trim().slice(0, 80) || null;
  const subjId = String(subjectId || "").trim().slice(0, 80) || null;
  if (m.startsWith("subject_") && !subj && !subjId) {
    throw httpError("Mục tiêu theo môn cần chọn môn học", 400);
  }
  if (m === "subject_avg") {
    if (t < 1 || t > 100) throw httpError("Điểm trung bình mục tiêu phải từ 1 đến 100", 400);
  } else if (t < 1 || t > 200) {
    throw httpError("Mục tiêu phải từ 1 đến 200", 400);
  }
  if (reward < 0 || reward > 5000) throw httpError("Thưởng xu mục tiêu phải từ 0 đến 5.000", 400);
  return {
    metric: m, target: t, rewardCoins: reward,
    subject: m.startsWith("subject_") ? subj : null,
    subjectId: m.startsWith("subject_") ? subjId : null,
  };
}

function goalLabel(g) {
  if (g.metric === "subject_assignments") return `Nộp ${g.target} bài môn ${g.subject || ""} tuần này`;
  if (g.metric === "subject_avg") return `Điểm TB môn ${g.subject || ""} đạt ${g.target} (ít nhất ${SUBJECT_AVG_MIN_SUBMISSIONS} bài)`;
  if (g.metric === "games") return `Chơi ${g.target} ván game tuần này`;
  return `Làm xong ${g.target} bài tập tuần này`;
}

/** Bài nộp trong tuần thuộc môn của mục tiêu (nối qua assignments.subject/subjectId). */
async function subjectSubmissions(goal) {
  const subs = await getCollection("submissions").find({
    studentId: goal.studentId,
    status: "SUBMITTED",
    submittedAt: { $gte: goal.weekStart },
  }).toArray().catch(() => []);
  if (!subs.length) return [];
  const ids = [...new Set(subs.map((s) => s.assignmentId).filter(Boolean))];
  const assignments = await getCollection("assignments")
    .find({ id: { $in: ids } }).toArray().catch(() => []);
  const byId = new Map(assignments.map((a) => [a.id, a]));
  return subs.filter((s) => {
    const a = byId.get(s.assignmentId);
    if (!a) return false;
    if (goal.subjectId && a.subjectId) return String(a.subjectId) === String(goal.subjectId);
    return String(a.subject || "").trim().toLowerCase()
      === String(goal.subject || "").trim().toLowerCase();
  });
}

async function goalProgress(goal) {
  const since = goal.weekStart;
  if (goal.metric === "subject_assignments") {
    return (await subjectSubmissions(goal)).length;
  }
  if (goal.metric === "subject_avg") {
    const subs = (await subjectSubmissions(goal))
      .filter((s) => typeof s.score === "number");
    if (subs.length < SUBJECT_AVG_MIN_SUBMISSIONS) {
      // Chưa đủ bài: tiến độ hiện điểm TB hiện tại nhưng chưa tính đạt
      // (listParentGoals kiểm tra thêm số bài qua goalProgressDetail).
      return subs.length
        ? Math.round(subs.reduce((sum, s) => sum + s.score, 0) / subs.length)
        : 0;
    }
    return Math.round(subs.reduce((sum, s) => sum + s.score, 0) / subs.length);
  }
  if (goal.metric === "assignments") {
    return getCollection("submissions").countDocuments({
      studentId: goal.studentId,
      status: "SUBMITTED",
      submittedAt: { $gte: since },
    }).catch(() => 0);
  }
  return getCollection("results").countDocuments({
    userId: goal.studentId,
    createdAt: { $gte: since },
  }).catch(() => 0);
}

async function goalAchieved(goal, progress) {
  if (progress < goal.target) return false;
  if (goal.metric === "subject_avg") {
    const subs = (await subjectSubmissions(goal))
      .filter((s) => typeof s.score === "number");
    return subs.length >= SUBJECT_AVG_MIN_SUBMISSIONS;
  }
  return true;
}

export async function createParentGoal(parent, studentId, input = {}) {
  await requireLinkedParent(parent.sub, studentId);
  const student = await studentOr404(studentId);
  const fields = normalizeGoalInput(input);
  const weekStart = vietnamWeekStart();
  const doc = {
    id: uid("goal"),
    parentId: parent.sub,
    studentId,
    studentName: student.name,
    ...fields,
    weekStart: weekStart.toISOString(),
    weekEnd: new Date(weekStart.getTime() + 7 * 24 * 3600 * 1000).toISOString(),
    status: "active",
    achievedAt: null,
    createdAt: new Date().toISOString(),
  };
  await getCollection("parent_goals").insertOne(doc);
  await notify(studentId, parent, "Mục tiêu tuần mới từ bố/mẹ",
    `${goalLabel(doc)} để nhận ${doc.rewardCoins} xu thưởng nhé!`, "#/daily-tasks");
  return { ...clean(doc), progress: await goalProgress(doc) };
}

export async function updateParentGoal(parent, goalId, input = {}) {
  const doc = await getCollection("parent_goals").findOne({ id: goalId });
  if (!doc) throw httpError("Không tìm thấy mục tiêu", 404);
  await requireLinkedParent(parent.sub, doc.studentId);
  if (doc.status !== "active") {
    throw httpError("Chỉ sửa được mục tiêu đang thực hiện", 400);
  }
  const fields = normalizeGoalInput({ ...doc, ...input });
  const next = { ...doc, ...fields, updatedAt: new Date().toISOString() };
  await getCollection("parent_goals").updateOne(
    { id: goalId },
    { $set: { ...fields, updatedAt: next.updatedAt } },
  );
  return { ...clean(next), progress: await goalProgress(next) };
}

export async function listParentGoals(parent, studentId) {
  await requireLinkedParent(parent.sub, studentId);
  const docs = await getCollection("parent_goals")
    .find({ studentId }).sort({ createdAt: -1 }).limit(50).toArray();
  const reminderDocs = docs.length ? await getCollection("notifications").find({
    fromUserId: parent.sub, toUserId: studentId, type: "PARENT_REMINDER",
    "data.reminderKey": { $in: docs.map((d) => `goal:${d.id}`) },
  }).sort({ createdAt: -1 }).toArray().catch(() => []) : [];
  const reminderByGoal = new Map();
  for (const n of reminderDocs) {
    const key = n.data?.reminderKey;
    if (key && !reminderByGoal.has(key)) {
      const next = new Date(new Date(n.createdAt).getTime() + 6 * 60 * 60 * 1000);
      reminderByGoal.set(key, { lastRemindedAt: n.createdAt, nextAvailableAt: next.getTime() > Date.now() ? next.toISOString() : null, cooldownHours: 6 });
    }
  }
  const out = [];
  for (const doc of docs) {
    let current = doc;
    const progress = await goalProgress(doc);
    if (doc.status === "active" && await goalAchieved(doc, progress)) {
      const claimed = await getCollection("parent_goals").updateOne(
        { id: doc.id, status: "active" },
        { $set: { status: "achieved", achievedAt: new Date().toISOString() } },
      );
      if (claimed.matchedCount) {
        const payout = Math.min(5000, Math.max(0, Number(doc.rewardCoins) || 0));
        if (payout > 0) {
          await getCollection("users").updateOne(
            { id: studentId },
            { $inc: { coins: payout } },
          );
        }
        await notify(studentId, parent, "Đạt mục tiêu tuần!",
          `Con đã đạt mục tiêu (${goalLabel(doc)}) và nhận ${doc.rewardCoins} xu thưởng từ bố/mẹ. Giỏi lắm!`, "#/daily-tasks");
        current = { ...doc, status: "achieved", achievedAt: new Date().toISOString() };
      }
    } else if (doc.status === "active" && new Date(doc.weekEnd).getTime() < Date.now()) {
      await getCollection("parent_goals").updateOne(
        { id: doc.id, status: "active" },
        { $set: { status: "expired" } },
      );
      current = { ...doc, status: "expired" };
    }
    out.push({ ...clean(current), progress, reminder: reminderByGoal.get(`goal:${doc.id}`) || { lastRemindedAt: null, nextAvailableAt: null, cooldownHours: 6 } });
  }
  return out;
}

export async function deleteParentGoal(parent, goalId) {
  const doc = await getCollection("parent_goals").findOne({ id: goalId });
  if (!doc) throw httpError("Không tìm thấy mục tiêu", 404);
  await requireLinkedParent(parent.sub, doc.studentId);
  await getCollection("parent_goals").deleteOne({ id: goalId });
  return { ok: true };
}

// ── Lịch sử đăng nhập của con ────────────────────────────────────────────
export async function getChildLoginHistory(parentId, studentId) {
  await requireLinkedParent(parentId, studentId);
  const docs = await getCollection("login_history")
    .find({ userId: studentId }).sort({ at: -1 }).limit(50).toArray();
  return docs.map(clean);
}

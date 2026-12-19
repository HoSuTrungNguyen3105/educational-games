// services/contactBookService.js
//
// Sổ liên lạc điện tử (Nguyên giao 2026-12-20): đơn xin nghỉ học, nhận xét
// của giáo viên và tin nhắn phụ huynh ↔ giáo viên chủ nhiệm. Mọi thao tác
// đều kiểm tra quan hệ ở backend: phụ huynh phải đã liên kết với học sinh,
// giáo viên phải phụ trách lớp của học sinh (admin xem tất cả).

import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/httpError.js";
import * as attendanceService from "./attendanceService.js";
import * as notificationService from "./notificationService.js";

const clean = (doc) => {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
};

async function requireLinkedParent(parentId, studentId) {
  const link = await getCollection("parentLinks").findOne({ parentId, studentId });
  if (!link) throw httpError("Bạn chưa liên kết với học sinh này", 403);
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
    await notificationService.createNotification({
      toUserId,
      fromUserId: fromUser?.sub || fromUser?.id || "",
      fromUsername: fromUser?.username || "",
      fromName: fromUser?.name || "",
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
  const doc = {
    id: uid("leave"),
    parentId: parent.sub,
    parentName: parent.name || "",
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
    .find(query).sort({ createdAt: -1 }).limit(100).toArray();
  return docs.map(clean);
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
    { $set: { status, decidedBy: teacher.sub, decidedByName: teacher.name || "", decidedAt: new Date().toISOString() } },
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
  const doc = {
    id: uid("cmt"),
    studentId,
    studentName: student.name,
    classId: student.classId || null,
    teacherId: teacher.sub,
    teacherName: teacher.name || "",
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
// trả lời trong cùng luồng. Không dùng hệ DM mã hoá của học sinh.
export async function sendContactMessage(user, studentId, { content } = {}) {
  const student = await studentOr404(studentId);
  const text = String(content || "").trim();
  if (!text) throw httpError("Nội dung tin nhắn không được trống", 400);
  let parentId;
  if (user.role === "parent") {
    await requireLinkedParent(user.sub, studentId);
    parentId = user.sub;
  } else {
    await requireClassTeacher(user, student);
    // Giáo viên trả lời luồng của phụ huynh đã liên kết (chọn phụ huynh
    // nhắn gần nhất; chưa có thì phụ huynh đầu tiên đã liên kết).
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
  const doc = {
    id: uid("cmsg"),
    studentId,
    studentName: student.name,
    classId: student.classId || null,
    parentId,
    fromRole: user.role === "parent" ? "parent" : "teacher",
    fromId: user.sub,
    fromName: user.name || "",
    content: text.slice(0, 1000),
    createdAt: new Date().toISOString(),
  };
  await getCollection("contact_messages").insertOne(doc);
  if (user.role === "parent") {
    if (student.classId) {
      const mappings = await getCollection("teacher_classes").find({ classId: student.classId }).toArray();
      for (const m of mappings) {
        await notify(m.teacherId, user, "Tin nhắn từ phụ huynh",
          `Phụ huynh của ${student.name}: ${doc.content.slice(0, 120)}`, "#/dashboard/contact-book");
      }
    }
  } else {
    await notify(parentId, user, "Giáo viên đã trả lời",
      `${student.name}: ${doc.content.slice(0, 120)}`);
  }
  return clean(doc);
}

export async function listContactMessages(user, studentId) {
  if (user.role === "parent") {
    await requireLinkedParent(user.sub, studentId);
    const docs = await getCollection("contact_messages")
      .find({ studentId, parentId: user.sub }).sort({ createdAt: 1 }).limit(200).toArray();
    return docs.map(clean);
  }
  const student = await studentOr404(studentId);
  await requireClassTeacher(user, student);
  const docs = await getCollection("contact_messages")
    .find({ studentId }).sort({ createdAt: 1 }).limit(200).toArray();
  return docs.map(clean);
}

/** Hộp thư giáo viên: các học sinh lớp mình có tin nhắn/đơn chờ. */
export async function teacherInbox(teacher) {
  let classIds = null;
  if (teacher.role !== "admin") {
    const mappings = await getCollection("teacher_classes").find({ teacherId: teacher.sub }).toArray();
    classIds = mappings.map((m) => m.classId);
  }
  const msgQuery = classIds ? { classId: { $in: classIds } } : {};
  const messages = await getCollection("contact_messages")
    .find(msgQuery).sort({ createdAt: -1 }).limit(300).toArray();
  const byStudent = new Map();
  for (const m of messages) {
    if (!byStudent.has(m.studentId)) {
      byStudent.set(m.studentId, {
        studentId: m.studentId,
        studentName: m.studentName,
        classId: m.classId,
        lastMessage: m.content,
        lastFromRole: m.fromRole,
        lastAt: m.createdAt,
        count: 0,
      });
    }
    byStudent.get(m.studentId).count += 1;
  }
  return [...byStudent.values()];
}

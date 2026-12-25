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
    out.push({ ...clean(current), progress });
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

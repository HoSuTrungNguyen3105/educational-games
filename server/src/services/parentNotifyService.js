import { getCollection } from "../db.js";
import { createNotification } from "./notificationService.js";

// ── Thông báo chủ động cho phụ huynh (Nguyên giao 2026-12-11) ────────────
// Ba sự kiện tự gửi tới phụ huynh ĐÃ LIÊN KẾT với học sinh:
//   1. Cô giáo giao bài tập mới cho lớp của con (hook ở routes/assignments).
//   2. Bài tập sắp hết hạn (trong 24 giờ) mà con chưa nộp — processor nền
//      quét mỗi 10 phút (app.js), chống gửi trùng bằng dedupeKey.
//   3. Con hoàn thành TOÀN BỘ nhiệm vụ ngày (hook ở taskEngineService).
// Mọi thông báo đi qua createNotification dùng chung: lưu DB, đẩy realtime
// socket + push FCM, tôn trọng công tắc cấu hình hệ thống.

const LINKS = "parentLinks";

export async function getParentIdsOfStudent(studentId) {
  const links = await getCollection(LINKS).find({ studentId }).toArray();
  return links.map((l) => l.parentId).filter(Boolean);
}

/**
 * Gửi thông báo tới mọi phụ huynh đã liên kết với học sinh.
 * dedupeKey: nếu đã có thông báo cùng dedupeKey cho phụ huynh đó thì bỏ qua
 * (processor quét lặp không spam). Trả số thông báo đã tạo.
 */
export async function notifyParentsOfStudent(studentId, { type, title, message, link, dedupeKey } = {}) {
  const parentIds = await getParentIdsOfStudent(studentId);
  if (!parentIds.length) return 0;
  let sent = 0;
  for (const parentId of parentIds) {
    if (dedupeKey) {
      const exists = await getCollection("notifications").findOne({
        toUserId: parentId,
        "data.dedupeKey": dedupeKey,
      });
      if (exists) continue;
    }
    const doc = await createNotification({
      toUserId: parentId,
      type: type || "PARENT_ALERT",
      title,
      message,
      link: link || "#/parent",
      data: { studentId, ...(dedupeKey ? { dedupeKey } : {}) },
    });
    if (doc) sent += 1;
  }
  return sent;
}

function fmtDeadline(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  // Giờ Việt Nam (UTC+7) — server chạy UTC nên cộng lệch thủ công.
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)} lúc ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

/** 1) Bài tập mới: gọi từ routes/assignments sau khi đã báo học sinh. */
export async function notifyParentsNewAssignment({ assignment, students, teacherName }) {
  const targets = assignment.targetStudentIds?.length
    ? students.filter((s) => assignment.targetStudentIds.includes(s.id))
    : students;
  let sent = 0;
  for (const student of targets) {
    sent += await notifyParentsOfStudent(student.id, {
      type: "PARENT_ASSIGNMENT",
      title: "📝 Con có bài tập mới",
      message: `${student.name || "Con"} vừa được giao bài "${assignment.title}"${teacherName ? ` từ ${teacherName}` : ""}${assignment.deadline ? `, hạn nộp ${fmtDeadline(assignment.deadline)}` : ""}.`,
      link: "#/parent/assignments",
      dedupeKey: `parent-assignment:${assignment.id}:${student.id}`,
    });
  }
  return sent;
}

/**
 * 2) Sắp hết hạn chưa nộp: quét bài ACTIVE có deadline trong 24 giờ tới,
 * học sinh trong lớp chưa có bài nộp SUBMITTED → báo phụ huynh (1 lần/bài/con).
 */
export async function processParentDeadlineReminders() {
  const now = Date.now();
  const horizon = new Date(now + 24 * 3600 * 1000).toISOString();
  const assignments = await getCollection("assignments")
    .find({ status: "ACTIVE", deadline: { $gt: new Date(now).toISOString(), $lte: horizon } })
    .limit(200)
    .toArray();
  let sent = 0;
  for (const a of assignments) {
    const students = await getCollection("users")
      .find({ role: "student", classId: a.classId })
      .toArray();
    const targets = a.targetStudentIds?.length
      ? students.filter((s) => a.targetStudentIds.includes(s.id))
      : students;
    if (!targets.length) continue;
    const subs = await getCollection("submissions")
      .find({ assignmentId: a.id, status: "SUBMITTED", studentId: { $in: targets.map((s) => s.id) } })
      .toArray();
    const submittedIds = new Set(subs.map((s) => s.studentId));
    for (const student of targets) {
      if (submittedIds.has(student.id)) continue;
      sent += await notifyParentsOfStudent(student.id, {
        type: "PARENT_DEADLINE",
        title: "⏰ Bài tập của con sắp hết hạn",
        message: `${student.name || "Con"} chưa nộp bài "${a.title}", hạn nộp ${fmtDeadline(a.deadline)}. Bố/mẹ nhắc con làm bài nhé!`,
        link: "#/parent/assignments",
        dedupeKey: `parent-deadline:${a.id}:${student.id}`,
      });
    }
  }
  return sent;
}

/** 3) Con xong toàn bộ nhiệm vụ ngày (taskEngineService kiểm tra đủ rồi gọi). */
export async function notifyParentsDailyTasksDone(studentId) {
  const student = await getCollection("users").findOne({ id: studentId });
  const vn = new Date(Date.now() + 7 * 3600 * 1000);
  const dayKey = vn.toISOString().slice(0, 10);
  return notifyParentsOfStudent(studentId, {
    type: "PARENT_TASKS_DONE",
    title: "🎉 Con đã hoàn thành nhiệm vụ ngày",
    message: `${student?.name || "Con"} đã làm xong toàn bộ nhiệm vụ ngày hôm nay. Bố/mẹ khen con một câu nhé!`,
    link: "#/parent/daily-tasks",
    dedupeKey: `parent-tasks-done:${studentId}:${dayKey}`,
  });
}

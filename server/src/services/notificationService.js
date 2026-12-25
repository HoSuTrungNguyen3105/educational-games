import { getCollection } from "../db.js";
import { sendPushToUser } from "./fcmService.js";
import * as classService from "./classService.js";
import { isOn } from "./systemConfigService.js";

const COLLECTION = "notifications";
import { uid } from "../utils/id.js";

const EVENTS = { NOTIFICATION_NEW: "notification:new" };

// Injected from server.js after initSocket — emit realtime to recipient
let ioRef = null;
export function setNotificationIO(io) { ioRef = io; }

/**
 * Loại thông báo nào bị tắt bởi công tắc nào ở trang Cài đặt (system_config).
 * Chỉ những loại THẬT SỰ tồn tại trong hệ thống mới có ở đây — không có cờ giả.
 */
const TYPE_GATE = {
  ASSIGNMENT: "notifications.assignments",
  TEACHER_ASSIGNMENT: "notifications.assignments",
  DEADLINE_REMINDER: "notifications.deadlineReminders",
};

export async function createNotification({ fromUserId, fromUsername, fromName, toUserId, gameId, gameName, gameCode, type = "SYSTEM", title, message, data, skipPush = false, ...rest }) {
  // Cấu hình thông báo ở trang Cài đặt — tắt là KHÔNG tạo bản ghi, KHÔNG đẩy đi.
  const gate = TYPE_GATE[type];
  if (gate && !(await isOn(gate))) {
    console.log(`[notif] Bỏ qua ${type}: "${gate}" đang tắt trong Cấu hình hệ thống`);
    return null;
  }
  // Chống trùng lời mời coop: cùng người mời + người nhận + game, còn
  // chưa đọc trong 10 phút → cập nhật bản cũ thay vì tạo thêm (bấm mời
  // nhiều lần / HTTP + socket cùng gửi từng sinh nhiều thông báo trùng).
  if ((type === "game_invite" || type === "COOP_INVITATION") && toUserId && fromUserId) {
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const existing = await getCollection(COLLECTION).findOne({
      toUserId, fromUserId, type, read: false,
      gameId: gameId || null, createdAt: { $gte: since },
    }).catch(() => null);
    if (existing) {
      const nowIso = new Date().toISOString();
      await getCollection(COLLECTION).updateOne(
        { id: existing.id },
        { $set: { message: message || existing.message, data: data || existing.data, gameCode: gameCode || existing.gameCode, sentAt: nowIso, updatedAt: nowIso } }
      ).catch(() => {});
      return { ...existing, message: message || existing.message, data: data || existing.data, deduped: true };
    }
  }
  const now = new Date().toISOString();
  const doc = {
    id: uid("notif"),
    fromUserId,
    fromUsername,
    fromName,
    toUserId,
    gameId,
    gameName,
    gameCode,
    type,
    title: title || getDefaultTitle(type),
    message: message || "",
    data: data || {},
    read: false,
    sentAt: now,
    createdAt: now,
    ...rest,
  };
  await getCollection(COLLECTION).insertOne(doc);

  // Send push notification in background (don't block).
  // skipPush: bản xem trước cho chính người gửi broadcast — chỉ hiện
  // banner ở home, không đẩy push về máy người gửi.
  if (!skipPush && (await isOn("notifications.push"))) {
    sendPushToUser(toUserId, { title: doc.title, body: doc.message, type, data })
      .then((r) => {
        if (!r?.sent) console.log(`[notif] push not delivered (to=${toUserId}):`, JSON.stringify(r));
      })
      .catch((e) => console.error("[notif] push error:", e));
  }

  // Realtime emit so frontend can refresh dropdown without polling
  const realtime = await isOn("notifications.realtime");
  if (ioRef && toUserId && realtime) {
    try {
      ioRef.to(`user:${toUserId}`).emit(EVENTS.NOTIFICATION_NEW, doc);
      // Fallback: direct socket only if user room has no members (no JWT on connect)
      const room = ioRef.sockets.adapter.rooms.get(`user:${toUserId}`);
      if (!room || room.size === 0) {
        for (const [, s] of ioRef.sockets.sockets) {
          if (s.data?.user?.sub === toUserId || s.data?.playerId === toUserId) {
            s.emit(EVENTS.NOTIFICATION_NEW, doc);
            break;
          }
        }
      }
    } catch { /* ignore */ }
  }

  return doc;
}

function getDefaultTitle(type) {
  const titles = {
    GAME_MISSION: "🎮 Nhiệm vụ mới",
    GAME_REWARD: "🎁 Phần thưởng",
    DAILY_MISSION: "📋 Nhiệm vụ hàng ngày",
    NEW_LESSON: "📚 Bài học mới",
    TEACHER_ASSIGNMENT: "📝 Bài tập mới",
    MESSAGE: "💬 Tin nhắn",
    LEVEL_UP: "🏆 Lên cấp!",
    ITEM_REWARD: "🎁 Nhận vật phẩm",
    COOP_INVITATION: "👥 Lời mời chơi",
    DEADLINE_REMINDER: "⏰ Bài tập sắp hết hạn",
    SYSTEM: "🔔 Thông báo",
  };
  return titles[type] || "🔔 Thông báo";
}

// Banner trên cùng home/phụ huynh CHỈ lấy thông báo admin/giáo viên gửi từ
// Trung tâm (#/dashboard/notifications): toàn web / lớp / cá nhân. Kết bạn,
// mời chơi, tin nhắn, bài tập... vẫn ở chuông/trang riêng, không lên banner
// (Nguyên làm rõ 2026-12-16). Bản mới gắn source="admin-broadcast"; bản cũ
// nhận diện qua type BROADCAST, data.audience/selfPreview, hoặc khớp bản ghi
// lịch sử `broadcasts` (tiêu đề + nội dung + người gửi) để không mất tin cũ
// như "mai nghỉ" / thông báo riêng đã gửi trước khi có dấu nguồn.
export const BROADCAST_AUDIENCE_SET = new Set([
  "class-students", "class-parents", "all-students", "all-parents",
  "all-teachers", "everyone", "user",
]);
export function isAdminBroadcastNotification(n, broadcastKeys = null) {
  if (!n) return false;
  if (n.source === "admin-broadcast" || n.data?.source === "admin-broadcast") return true;
  if (n.type === "BROADCAST") return true;
  if (BROADCAST_AUDIENCE_SET.has(n.data?.audience)) return true;
  if (n.data?.selfPreview) return true;
  if (broadcastKeys) {
    const key = [n.fromUserId || "", n.title || "", n.message || ""].join("\u0000");
    if (broadcastKeys.has(key)) return true;
  }
  return false;
}

export async function listBannerByUser(userId, { limit = 50 } = {}) {
  const [items, broadcasts] = await Promise.all([
    getCollection(COLLECTION).find({ toUserId: userId }).sort({ createdAt: -1 }).limit(300).toArray(),
    getCollection("broadcasts").find({}).sort({ createdAt: -1 }).limit(300).toArray().catch(() => []),
  ]);
  const keys = new Set(broadcasts.map((b) => [b.fromUserId || "", b.title || "", b.message || ""].join("\u0000")));
  return items
    .filter((n) => isAdminBroadcastNotification(n, keys))
    .slice(0, limit)
    .map((n) => ({ ...n, source: "admin-broadcast", data: { ...(n.data || {}), source: "admin-broadcast" } }));
}

export async function listByUser(userId, { unreadOnly = false, limit = 50 } = {}) {
  const query = { toUserId: userId };
  if (unreadOnly) query.read = false;
  return getCollection(COLLECTION)
    .find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
}

export async function markRead(notificationId, userId) {
  await getCollection(COLLECTION).updateOne(
    { id: notificationId, toUserId: userId },
    { $set: { read: true } }
  );
  return true;
}

export async function markAllRead(userId, { bannerOnly = false } = {}) {
  if (bannerOnly) {
    // Nút "Đã đọc tất cả" trên banner chỉ đánh dấu thông báo Trung tâm,
    // không nuốt trạng thái chưa đọc của kết bạn/mời chơi/tin nhắn.
    const banner = await listBannerByUser(userId, { limit: 300 });
    const ids = banner.filter((n) => !n.read).map((n) => n.id);
    if (ids.length) {
      await getCollection(COLLECTION).updateMany(
        { toUserId: userId, id: { $in: ids } },
        { $set: { read: true } }
      );
    }
    return true;
  }
  await getCollection(COLLECTION).updateMany(
    { toUserId: userId, read: false },
    { $set: { read: true } }
  );
  return true;
}

export async function getUnreadCount(userId) {
  return getCollection(COLLECTION).countDocuments({ toUserId: userId, read: false });
}

// ── Deadline Reminder ──

export async function checkDeadlineReminders() {
  const now = new Date();
  const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // Find ACTIVE assignments with deadline within next 24 hours
  const expiringAssignments = await getCollection("assignments").find({
    status: "ACTIVE",
    deadline: { $ne: null, $ne: "" },
    $expr: {
      $and: [
        { $gte: [{ $toDate: "$deadline" }, now] },
        { $lte: [{ $toDate: "$deadline" }, oneDayLater] },
      ],
    },
  }).toArray();

  for (const assignment of expiringAssignments) {
    const deadlineDate = new Date(assignment.deadline);
    const hoursLeft = Math.round((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60));

    // Get students in the class
    let students = [];
    try {
      students = await classService.getClassStudents(assignment.classId);
    } catch {
      continue;
    }

    for (const student of students) {
      // Check if reminder already sent for this assignment+student
      const alreadyNotified = await getCollection(COLLECTION).findOne({
        toUserId: student.id,
        type: "DEADLINE_REMINDER",
        "data.assignmentId": assignment.id,
      });
      if (alreadyNotified) continue;

      // Check if student already submitted
      const submitted = await getCollection("submissions").findOne({
        assignmentId: assignment.id,
        studentId: student.id,
        status: "SUBMITTED",
      });
      if (submitted) continue;

      const timeText = hoursLeft <= 1 ? "1 giờ" : `${hoursLeft} giờ`;

      // Create notification + push
      await createNotification({
        toUserId: student.id,
        type: "DEADLINE_REMINDER",
        title: "⏰ Bài tập sắp hết hạn",
        message: `Bài tập "${assignment.title}" sẽ hết hạn trong ${timeText}. Nhanh tay nộp bài nhé!`,
        data: { assignmentId: assignment.id },
        link: `#/assignment/${assignment.code}`,
      });
    }
  }
}

// ── Gộp từ parentNotifyService.js (refactor giảm số file, giữ nguyên logic) ──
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

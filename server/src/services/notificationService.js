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

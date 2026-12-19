// services/scheduledBroadcastService.js
//
// Hẹn giờ gửi thông báo (Nguyên giao 2026-12-20): lưu lượt gửi vào
// `scheduled_broadcasts`, scheduler trong app.js quét mỗi 30 giây, tới giờ
// thì gọi sendBroadcast với đúng người gửi đã lưu (quyền được kiểm tra lại
// tại thời điểm gửi). Lặp hằng tuần: sau khi gửi, dời sendAt thêm 7 ngày
// thay vì đóng lượt.

import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/httpError.js";
import { sendBroadcast, BROADCAST_AUDIENCES } from "./broadcastService.js";

const COLLECTION = "scheduled_broadcasts";

function publicItem(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

export async function scheduleBroadcast(sender, { sendAt, repeat, ...payload } = {}) {
  const when = new Date(sendAt || "");
  if (Number.isNaN(when.getTime())) throw httpError("Thời gian hẹn gửi không hợp lệ", 400);
  if (when.getTime() < Date.now() - 60_000) throw httpError("Thời gian hẹn gửi đã qua", 400);
  if (!BROADCAST_AUDIENCES.includes(payload.audience)) throw httpError("Nhóm người nhận không hợp lệ", 400);
  if (!String(payload.title || "").trim() || !String(payload.message || "").trim()) {
    throw httpError("Tiêu đề và nội dung là bắt buộc", 400);
  }
  // Kiểm tra quyền ngay lúc hẹn (gửi toàn trường chỉ admin, giáo viên chỉ
  // lớp mình) bằng cùng luật sendBroadcast sẽ áp lúc gửi thật.
  if (payload.audience !== "user" && !String(payload.audience).startsWith("class-") && sender.role !== "admin") {
    throw httpError("Gửi toàn trường là quyền của quản trị viên", 403);
  }
  const doc = {
    id: uid("schb"),
    sender: { sub: sender.sub, username: sender.username, name: sender.name, role: sender.role },
    payload: {
      audience: payload.audience,
      classId: payload.classId || null,
      recipientUserIds: Array.isArray(payload.recipientUserIds) ? payload.recipientUserIds : null,
      title: String(payload.title).trim(),
      message: String(payload.message).trim(),
      link: payload.link || null,
    },
    sendAt: when.toISOString(),
    repeat: repeat === "weekly" ? "weekly" : "none",
    status: "pending",
    createdAt: new Date().toISOString(),
    lastSentAt: null,
    lastError: null,
  };
  await getCollection(COLLECTION).insertOne(doc);
  return publicItem(doc);
}

export async function listScheduledBroadcasts(requester) {
  const query = requester.role === "admin" ? {} : { "sender.sub": requester.sub };
  const docs = await getCollection(COLLECTION)
    .find({ ...query, status: "pending" })
    .sort({ sendAt: 1 })
    .limit(100)
    .toArray();
  return docs.map(publicItem);
}

export async function cancelScheduledBroadcast(requester, id) {
  const doc = await getCollection(COLLECTION).findOne({ id });
  if (!doc) throw httpError("Không tìm thấy lịch gửi", 404);
  if (requester.role !== "admin" && doc.sender?.sub !== requester.sub) {
    throw httpError("Bạn chỉ huỷ được lịch gửi của mình", 403);
  }
  await getCollection(COLLECTION).deleteOne({ id });
  return { ok: true };
}

/** Scheduler gọi mỗi 30 giây: gửi các lượt đã tới giờ. */
export async function processDueScheduledBroadcasts(now = new Date()) {
  const due = await getCollection(COLLECTION)
    .find({ status: "pending", sendAt: { $lte: now.toISOString() } })
    .sort({ sendAt: 1 })
    .limit(20)
    .toArray();
  let sent = 0;
  for (const doc of due) {
    // Chiếm lượt trước khi gửi để hai vòng quét không gửi trùng.
    const claimed = await getCollection(COLLECTION).updateOne(
      { id: doc.id, status: "pending" },
      { $set: { status: "sending" } },
    );
    if (!claimed.matchedCount) continue;
    try {
      await sendBroadcast(doc.sender, doc.payload);
      sent += 1;
      if (doc.repeat === "weekly") {
        const next = new Date(doc.sendAt);
        do { next.setDate(next.getDate() + 7); } while (next.getTime() <= now.getTime());
        await getCollection(COLLECTION).updateOne(
          { id: doc.id },
          { $set: { status: "pending", sendAt: next.toISOString(), lastSentAt: now.toISOString(), lastError: null } },
        );
      } else {
        await getCollection(COLLECTION).updateOne(
          { id: doc.id },
          { $set: { status: "sent", lastSentAt: now.toISOString(), lastError: null } },
        );
      }
    } catch (e) {
      await getCollection(COLLECTION).updateOne(
        { id: doc.id },
        { $set: { status: "failed", lastError: String(e.message || e).slice(0, 300) } },
      );
      console.error(`[ScheduledBroadcast] Gửi thất bại ${doc.id}:`, e.message);
    }
  }
  return sent;
}

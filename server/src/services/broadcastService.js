import { getCollection } from "../db.js";
import { createNotification } from "./notificationService.js";
import { isClassTeacher } from "./classService.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/response.js";

// ── Trung tâm gửi thông báo của admin/giáo viên (Nguyên giao 2026-12-11) ──
// Gửi một thông báo tới một nhóm người nhận, đi qua createNotification dùng
// chung (lưu hộp thư + realtime + push). Mỗi lượt gửi ghi một bản ghi vào
// collection `broadcasts` để xem lại lịch sử.
// Nhóm người nhận (audience):
//   class-students  học sinh của một lớp        (giáo viên: lớp mình phụ trách)
//   class-parents   phụ huynh đã liên kết với học sinh của một lớp
//   all-students / all-parents / all-teachers   toàn trường (chỉ admin)
//   everyone        học sinh + phụ huynh + giáo viên (chỉ admin)
//   user            từng người cụ thể, chọn theo tên (admin mọi người;
//                   giáo viên chỉ HS lớp mình + phụ huynh đã liên kết của HS đó)

const COLLECTION = "broadcasts";
const MAX_RECIPIENTS = 2000;

export const BROADCAST_AUDIENCES = [
  "class-students",
  "class-parents",
  "all-students",
  "all-parents",
  "all-teachers",
  "everyone",
  "user",
];

async function resolveRecipients({ audience, classId, recipientUserIds }) {
  const users = getCollection("users");
  if (audience === "user") {
    const ids = [...new Set((recipientUserIds || []).map((x) => String(x || "").trim()).filter(Boolean))].slice(0, 50);
    if (!ids.length) return [];
    const found = await users.find({ id: { $in: ids } }).toArray();
    const byId = new Map(found.map((u) => [u.id, u]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }
  if (audience === "class-students") {
    return users.find({ role: "student", classId }).toArray();
  }
  if (audience === "class-parents") {
    const students = await users.find({ role: "student", classId }).toArray();
    if (!students.length) return [];
    const links = await getCollection("parentLinks")
      .find({ studentId: { $in: students.map((s) => s.id) } })
      .toArray();
    const parentIds = [...new Set(links.map((l) => l.parentId))];
    return users.find({ id: { $in: parentIds }, role: "parent" }).toArray();
  }
  if (audience === "all-students") return users.find({ role: "student" }).toArray();
  if (audience === "all-parents") return users.find({ role: "parent" }).toArray();
  if (audience === "all-teachers") return users.find({ role: "teacher" }).toArray();
  // everyone
  return users.find({ role: { $in: ["student", "parent", "teacher"] } }).toArray();
}

export async function sendBroadcast(sender, { audience, classId, recipientUserIds, title, message, link } = {}) {
  const cleanTitle = String(title || "").trim();
  const cleanMessage = String(message || "").trim();
  if (!cleanTitle) throw httpError("Tiêu đề thông báo là bắt buộc", 400);
  if (!cleanMessage) throw httpError("Nội dung thông báo là bắt buộc", 400);
  if (!BROADCAST_AUDIENCES.includes(audience)) throw httpError("Nhóm người nhận không hợp lệ", 400);

  const isClassAudience = audience.startsWith("class-");
  let className = null;
  if (isClassAudience) {
    if (!classId) throw httpError("Hãy chọn lớp để gửi thông báo", 400);
    const cls = await getCollection("classes").findOne({ id: classId });
    if (!cls) throw httpError("Không tìm thấy lớp học", 404);
    className = cls.name || null;
    if (sender.role !== "admin" && !(await isClassTeacher(sender.sub, classId))) {
      throw httpError("Bạn không phụ trách lớp này", 403);
    }
  } else if (audience !== "user" && sender.role !== "admin") {
    throw httpError("Chỉ quản trị viên mới gửi thông báo toàn trường được", 403);
  }
  if (audience === "user") {
    const ids = [...new Set((recipientUserIds || []).map((x) => String(x || "").trim()).filter(Boolean))];
    if (!ids.length) throw httpError("Hãy tìm và chọn ít nhất một người nhận", 400);
    if (ids.length > 50) throw httpError("Mỗi lượt gửi cá nhân tối đa 50 người", 400);
  }

  const senderDoc = await getCollection("users").findOne({ id: sender.sub });
  // Người gửi thuộc nhóm nhận (vd giáo viên gửi "everyone"/"all-teachers")
  // thì nhận như mọi người, không loại ra. Người gửi NGOÀI nhóm nhận
  // (vd admin gửi "everyone" = HS + phụ huynh + GV, không gồm admin)
  // nhận một bản xem trước ở home để tự kiểm tra banner — bản này không
  // tính vào recipientCount/sentCount và không đẩy push. Trước đây admin
  // gửi xong về home không thấy banner nào (Nguyên báo 2026-12-14).
  const recipients = (await resolveRecipients({ audience, classId, recipientUserIds }))
    .slice(0, MAX_RECIPIENTS);
  if (audience === "user") {
    const wanted = new Set((recipientUserIds || []).map((x) => String(x || "").trim()).filter(Boolean));
    if (recipients.length !== wanted.size) throw httpError("Có người nhận không còn tồn tại, hãy chọn lại", 404);
    if (sender.role !== "admin") {
      // Giáo viên gửi cá nhân chỉ trong phạm vi lớp mình phụ trách:
      // học sinh của lớp đó, hoặc phụ huynh đã liên kết với học sinh đó.
      const mappings = await getCollection("teacher_classes").find({ teacherId: sender.sub }).toArray();
      const myClassIds = new Set(mappings.map((m) => m.classId));
      const students = await getCollection("users")
        .find({ role: "student", classId: { $in: [...myClassIds] } }).toArray();
      const studentIds = new Set(students.map((s) => s.id));
      const links = studentIds.size
        ? await getCollection("parentLinks").find({ studentId: { $in: [...studentIds] } }).toArray()
        : [];
      const allowed = new Set([...studentIds, ...links.map((l) => l.parentId), sender.sub]);
      if (recipients.some((u) => !allowed.has(u.id))) {
        throw httpError("Giáo viên chỉ gửi cá nhân cho học sinh lớp mình và phụ huynh của các em", 403);
      }
    }
  }
  const senderInAudience = recipients.some((u) => u.id === sender.sub);
  const broadcastId = uid("bcast");

  let sent = 0;
  for (const user of recipients) {
    const doc = await createNotification({
      toUserId: user.id,
      fromUserId: sender.sub,
      fromUsername: senderDoc?.username || "",
      fromName: senderDoc?.name || "",
      type: "BROADCAST",
      title: cleanTitle,
      message: cleanMessage,
      link: String(link || "").trim() || undefined,
      source: "admin-broadcast",
      data: { source: "admin-broadcast", broadcastId, audience, ...(classId ? { classId } : {}) },
    });
    if (doc) sent += 1;
  }
  if (!senderInAudience) {
    await createNotification({
      toUserId: sender.sub,
      fromUserId: sender.sub,
      fromUsername: senderDoc?.username || "",
      fromName: senderDoc?.name || "",
      type: "BROADCAST",
      title: cleanTitle,
      message: cleanMessage,
      link: String(link || "").trim() || undefined,
      source: "admin-broadcast",
      data: { source: "admin-broadcast", broadcastId, audience, ...(classId ? { classId } : {}), selfPreview: true },
      skipPush: true,
    });
  }

  const record = {
    id: broadcastId,
    fromUserId: sender.sub,
    fromName: senderDoc?.name || "",
    audience,
    classId: isClassAudience ? classId : null,
    className,
    recipientUserIds: audience === "user" ? recipients.map((u) => u.id) : null,
    recipientLabel: audience === "user"
      ? recipients.map((u) => u.name || u.username || u.id).join(", ")
      : null,
    title: cleanTitle,
    message: cleanMessage,
    link: String(link || "").trim() || null,
    recipientCount: recipients.length,
    sentCount: sent,
    createdAt: new Date().toISOString(),
  };
  await getCollection(COLLECTION).insertOne(record);
  return record;
}

export async function listBroadcasts(requester, { limit = 50 } = {}) {
  const query = requester.role === "admin" ? {} : { fromUserId: requester.sub };
  return getCollection(COLLECTION)
    .find(query)
    .sort({ createdAt: -1 })
    .limit(Math.min(Math.max(Number(limit) || 50, 1), 200))
    .toArray();
}

/**
 * Xoá các lượt gửi thông báo khỏi lịch sử + bản người nhận tương ứng
 * (Nguyên yêu cầu 2026-12-16: xoá từng thông báo / chọn nhiều để xoá).
 * Quyền: admin xoá mọi lượt; giáo viên chỉ xoá lượt của chính mình.
 * Bản người nhận nhận diện bằng data.broadcastId (lượt mới); lượt cũ
 * chưa có broadcastId thì khớp type/from/title/message/audience trong
 * cửa sổ thời gian quanh lúc gửi — nhưng nếu có lượt khác trùng hệt
 * trong cửa sổ mà không nằm trong danh sách xoá thì bỏ qua khớp cũ để
 * không xoá nhầm lượt kia.
 */
export async function deleteBroadcasts(requester, ids) {
  const cleanIds = [...new Set((Array.isArray(ids) ? ids : []).map((x) => String(x || "").trim()).filter(Boolean))].slice(0, 5000);
  if (!cleanIds.length) throw httpError("Hãy chọn ít nhất một thông báo để xoá", 400);
  const records = await getCollection(COLLECTION).find({ id: { $in: cleanIds } }).toArray();
  const allowed = records.filter((r) => requester.role === "admin" || r.fromUserId === requester.sub);
  if (!allowed.length) throw httpError("Không có thông báo nào bạn được quyền xoá", 403);
  const allowedIds = allowed.map((r) => r.id);
  const or = [{ "data.broadcastId": { $in: allowedIds } }];
  for (const r of allowed) {
    const at = new Date(r.createdAt).getTime();
    if (!Number.isFinite(at)) continue;
    const from = new Date(at - 30 * 60 * 1000).toISOString();
    const to = new Date(at + 60 * 1000).toISOString();
    const twin = await getCollection(COLLECTION).findOne({
      id: { $nin: allowedIds }, fromUserId: r.fromUserId, title: r.title,
      message: r.message, audience: r.audience,
      createdAt: { $gte: from, $lte: to },
    });
    if (twin) continue;
    or.push({
      type: "BROADCAST", fromUserId: r.fromUserId, title: r.title, message: r.message,
      "data.audience": r.audience, createdAt: { $gte: from, $lte: to },
    });
  }
  const notifResult = await getCollection("notifications").deleteMany({ $or: or });
  const recordResult = await getCollection(COLLECTION).deleteMany({ id: { $in: allowedIds } });
  return {
    deletedBroadcasts: recordResult.deletedCount,
    deletedNotifications: notifResult.deletedCount,
    skipped: cleanIds.length - allowed.length,
  };
}

// ── Gộp từ scheduledBroadcastService.js (refactor giảm số file, giữ nguyên logic) ──
// services/broadcastService.js
//
// Hẹn giờ gửi thông báo (Nguyên giao 2026-12-20): lưu lượt gửi vào
// `scheduled_broadcasts`, scheduler trong app.js quét mỗi 30 giây, tới giờ
// thì gọi sendBroadcast với đúng người gửi đã lưu (quyền được kiểm tra lại
// tại thời điểm gửi). Lặp hằng tuần: sau khi gửi, dời sendAt thêm 7 ngày
// thay vì đóng lượt.


const SCHEDULED_COLLECTION = "scheduled_broadcasts";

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
  await getCollection(SCHEDULED_COLLECTION).insertOne(doc);
  return publicItem(doc);
}

export async function listScheduledBroadcasts(requester) {
  const query = requester.role === "admin" ? {} : { "sender.sub": requester.sub };
  const docs = await getCollection(SCHEDULED_COLLECTION)
    .find({ ...query, status: "pending" })
    .sort({ sendAt: 1 })
    .limit(100)
    .toArray();
  return docs.map(publicItem);
}

export async function cancelScheduledBroadcast(requester, id) {
  const doc = await getCollection(SCHEDULED_COLLECTION).findOne({ id });
  if (!doc) throw httpError("Không tìm thấy lịch gửi", 404);
  if (requester.role !== "admin" && doc.sender?.sub !== requester.sub) {
    throw httpError("Bạn chỉ huỷ được lịch gửi của mình", 403);
  }
  await getCollection(SCHEDULED_COLLECTION).deleteOne({ id });
  return { ok: true };
}

/** Scheduler gọi mỗi 30 giây: gửi các lượt đã tới giờ. */
export async function processDueScheduledBroadcasts(now = new Date()) {
  const due = await getCollection(SCHEDULED_COLLECTION)
    .find({ status: "pending", sendAt: { $lte: now.toISOString() } })
    .sort({ sendAt: 1 })
    .limit(20)
    .toArray();
  let sent = 0;
  for (const doc of due) {
    // Chiếm lượt trước khi gửi để hai vòng quét không gửi trùng.
    const claimed = await getCollection(SCHEDULED_COLLECTION).updateOne(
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
        await getCollection(SCHEDULED_COLLECTION).updateOne(
          { id: doc.id },
          { $set: { status: "pending", sendAt: next.toISOString(), lastSentAt: now.toISOString(), lastError: null } },
        );
      } else {
        await getCollection(SCHEDULED_COLLECTION).updateOne(
          { id: doc.id },
          { $set: { status: "sent", lastSentAt: now.toISOString(), lastError: null } },
        );
      }
    } catch (e) {
      await getCollection(SCHEDULED_COLLECTION).updateOne(
        { id: doc.id },
        { $set: { status: "failed", lastError: String(e.message || e).slice(0, 300) } },
      );
      console.error(`[ScheduledBroadcast] Gửi thất bại ${doc.id}:`, e.message);
    }
  }
  return sent;
}

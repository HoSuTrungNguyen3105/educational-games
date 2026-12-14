import { getCollection } from "../db.js";
import { createNotification } from "./notificationService.js";
import { isClassTeacher } from "./classService.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/httpError.js";

// ── Trung tâm gửi thông báo của admin/giáo viên (Nguyên giao 2026-12-11) ──
// Gửi một thông báo tới một nhóm người nhận, đi qua createNotification dùng
// chung (lưu hộp thư + realtime + push). Mỗi lượt gửi ghi một bản ghi vào
// collection `broadcasts` để xem lại lịch sử.
// Nhóm người nhận (audience):
//   class-students  học sinh của một lớp        (giáo viên: lớp mình phụ trách)
//   class-parents   phụ huynh đã liên kết với học sinh của một lớp
//   all-students / all-parents / all-teachers   toàn trường (chỉ admin)
//   everyone        học sinh + phụ huynh + giáo viên (chỉ admin)

const COLLECTION = "broadcasts";
const MAX_RECIPIENTS = 2000;

export const BROADCAST_AUDIENCES = [
  "class-students",
  "class-parents",
  "all-students",
  "all-parents",
  "all-teachers",
  "everyone",
];

async function resolveRecipients({ audience, classId }) {
  const users = getCollection("users");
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

export async function sendBroadcast(sender, { audience, classId, title, message, link } = {}) {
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
  } else if (sender.role !== "admin") {
    throw httpError("Chỉ quản trị viên mới gửi thông báo toàn trường được", 403);
  }

  const senderDoc = await getCollection("users").findOne({ id: sender.sub });
  // Người gửi thuộc nhóm nhận (vd giáo viên gửi "everyone"/"all-teachers")
  // thì nhận như mọi người, không loại ra. Người gửi NGOÀI nhóm nhận
  // (vd admin gửi "everyone" = HS + phụ huynh + GV, không gồm admin)
  // nhận một bản xem trước ở home để tự kiểm tra banner — bản này không
  // tính vào recipientCount/sentCount và không đẩy push. Trước đây admin
  // gửi xong về home không thấy banner nào (Nguyên báo 2026-12-14).
  const recipients = (await resolveRecipients({ audience, classId }))
    .slice(0, MAX_RECIPIENTS);
  const senderInAudience = recipients.some((u) => u.id === sender.sub);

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
      data: { audience, ...(classId ? { classId } : {}) },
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
      data: { audience, ...(classId ? { classId } : {}), selfPreview: true },
      skipPush: true,
    });
  }

  const record = {
    id: uid("bcast"),
    fromUserId: sender.sub,
    fromName: senderDoc?.name || "",
    audience,
    classId: isClassAudience ? classId : null,
    className,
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

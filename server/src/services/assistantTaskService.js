// services/assistantTaskService.js
// Giao việc cho AI trợ lí (Sao Nhỏ): cô nhập lệnh tiếng Việt, AI (Groq,
// model chọn ở Cài đặt/Quản lý AI — purpose "assistant") phân tích thành
// task có lịch; tới giờ server tự thực thi: gửi thông báo thật cho học
// sinh/phụ huynh/lớp. AI lỗi/chưa có key → parser quy tắc dự phòng vẫn
// lên lịch đúng giờ (không giả lập: ghi rõ nguồn parse trong log task).
// Toàn quyền TRONG PHẠM VI của người giao: chỉ học sinh/lớp cô phụ trách
// (admin tất cả) — validate lại lúc tạo và lúc chạy.
import crypto from "crypto";
import { getCollection } from "../db.js";
import { config } from "../config.js";
import { createNotification } from "./notificationService.js";
import { groqComplete, groqCompleteJson } from "./aiGroqGateway.js";
import { getEffectiveGroqModelFor, getGroqModelOptions, isGroqModelAllowed } from "./aiModelConfig.js";
import * as classService from "./classService.js";

const col = () => getCollection("assistant_tasks");
const clean = (v, n = 1000) => String(v ?? "").trim().slice(0, n);
export const ASSISTANT_ACTIONS = ["remind_student", "remind_parent", "remind_class", "remind_student_parent"];

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
function vnParts(date = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(date);
  const g = (t) => p.find((x) => x.type === t)?.value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, hour: Number(g("hour")) % 24, minute: Number(g("minute")) };
}
// Giờ VN (UTC+7 cố định) → ISO UTC.
export function vnToIso(dateStr, timeStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh - 7, mm)).toISOString();
}
function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Parser quy tắc dự phòng (cũng là nền validate kết quả AI). */
export function parseCommandFallback(command, { students = [], classes = [], now = new Date() } = {}) {
  const text = clean(command, 500); const t = norm(text);
  const today = vnParts(now);
  let date = today.date;
  if (/ngay mai|\bmai\b/.test(t)) date = addDays(date, 1);
  const dm = t.match(/(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?/);
  if (dm) date = `${dm[3] || today.date.slice(0, 4)}-${dm[2].padStart(2, "0")}-${dm[1].padStart(2, "0")}`;
  let hour = null, minute = 0;
  const hm = t.match(/(\d{1,2})\s*(?:h|:|gio)\s*(\d{1,2})?/);
  if (hm) { hour = Number(hm[1]); minute = Number(hm[2] || 0); }
  if (hour != null && hour <= 12 && /(chieu|toi|dem)/.test(t)) hour += 12;
  if (hour == null) hour = /sang/.test(t) ? 7 : /trua/.test(t) ? 12 : 19; // chiều/tối mặc định 19:00
  const time = `${String(hour % 24).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
  if (date === today.date && vnToIso(date, time) <= now.toISOString()) date = addDays(date, 1);
  // Học sinh: khớp tên đầy đủ hoặc tên gọi (từ cuối) trong lệnh.
  let student = null;
  for (const s of students) {
    const name = norm(s.name); const last = name.split(" ").pop();
    if (name && (t.includes(name) || (last.length >= 2 && new RegExp(`\\b${last}\\b`).test(t)))) { student = s; break; }
  }
  const cls = classes.find((c) => c.code && t.includes(norm(c.code))) || (student ? classes.find((c) => c.id === student.classId) : null);
  const toParent = /phu huynh|ba me|cha me|gia dinh/.test(t);
  const action = !student && cls ? "remind_class" : toParent && student ? "remind_student_parent" : "remind_student";
  const topic = /hoc phi|dong tien|nop tien/.test(t) ? "học phí" : /bai tap|lam bai/.test(t) ? "bài tập" : "học bài";
  return { action, studentId: student?.id || null, studentName: student?.name || "",
    classId: cls?.id || student?.classId || null, classCode: cls?.code || student?.classCode || "",
    date, time, title: `Nhắc ${topic}${student ? ` — ${student.name}` : cls ? ` — lớp ${cls.code}` : ""}`,
    message: student ? `Đến giờ ${topic} rồi ${student.name} ơi! Cô nhắc con ${topic === "học bài" ? "học bài và làm bài tập" : topic} nhé.`
      : `Cô nhắc cả lớp ${topic} nhé!` };
}

async function rosterFor(user) {
  const classes = user.role === "admin" ? await classService.listClasses() : await classService.getTeacherClasses(user.sub);
  const students = [];
  for (const c of classes.slice(0, 100))
    for (const st of await classService.getClassStudents(c.id))
      students.push({ id: st.id, name: st.fullName || st.name || st.username, classId: c.id, classCode: c.code });
  return { classes: classes.map((c) => ({ id: c.id, name: c.name, code: c.code, schoolYear: c.schoolYear || "", status: c.status || "", studentCount: c.studentCount ?? null, teacherName: c.teacherName || null })), students };
}

/** AI parse lệnh (Groq, model purpose assistant); lỗi → fallback, ghi nguồn. */
export async function parseAssistantCommand(user, command) {
  const { classes, students } = await rosterFor(user);
  const fallback = parseCommandFallback(command, { students, classes });
  const model = await getEffectiveGroqModelFor("assistant").catch(() => "");
  if (!config.groq.apiKey) return { ...fallback, source: "rules", model, note: "Chưa có GROQ_API_KEY, dùng parser quy tắc." };
  try {
    const today = vnParts();
    const raw = await groqCompleteJson(
      "Bạn là trợ lí giáo viên Việt Nam. Phân tích lệnh giao việc, CHỈ trả JSON: " +
      '{"action":"remind_student|remind_parent|remind_class|remind_student_parent","studentName":"","classCode":"","date":"YYYY-MM-DD","time":"HH:MM","title":"","message":""}. ' +
      `Hôm nay ${today.date} giờ VN. "chiều/tối" không giờ cụ thể = 19:00. message là lời nhắc thân thiện gửi học sinh/phụ huynh.`,
      [{ role: "user", content: `Lệnh: ${clean(command, 500)}\nHọc sinh: ${students.slice(0, 120).map((s) => `${s.name} (${s.classCode})`).join(", ")}\nLớp: ${classes.map((c) => c.code).join(", ")}` }],
      { purpose: "assistant" });
    const j = JSON.parse(String(raw).replace(/^```json?|```$/g, "").trim());
    const student = students.find((s) => norm(s.name) === norm(j.studentName)) ||
      students.find((s) => j.studentName && norm(s.name).includes(norm(j.studentName)));
    const cls = classes.find((c) => norm(c.code) === norm(j.classCode)) || (student ? classes.find((c) => c.id === student.classId) : null);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(j.date || "") ? j.date : fallback.date;
    const time = /^\d{2}:\d{2}$/.test(j.time || "") ? j.time : fallback.time;
    return { action: ASSISTANT_ACTIONS.includes(j.action) ? j.action : fallback.action,
      studentId: student?.id || fallback.studentId, studentName: student?.name || fallback.studentName,
      classId: cls?.id || fallback.classId, classCode: cls?.code || fallback.classCode,
      date, time, title: clean(j.title, 200) || fallback.title,
      message: clean(j.message, 500) || fallback.message, source: "ai", model };
  } catch (e) {
    return { ...fallback, source: "rules", model, note: `AI lỗi (${e.message}), dùng parser quy tắc.` };
  }
}

export async function createAssistantTask(user, command, override = {}) {
  const parsed = await parseAssistantCommand(user, command);
  const task = { ...parsed,
    studentId: override.studentId || parsed.studentId,
    classId: override.classId || parsed.classId,
    date: /^\d{4}-\d{2}-\d{2}$/.test(override.date || "") ? override.date : parsed.date,
    time: /^\d{2}:\d{2}$/.test(override.time || "") ? override.time : parsed.time,
    message: clean(override.message, 500) || parsed.message,
    action: ASSISTANT_ACTIONS.includes(override.action) ? override.action : parsed.action };
  if (!task.studentId && !task.classId)
    throw Object.assign(new Error("Chưa nhận diện được học sinh/lớp trong lệnh. Ghi rõ tên em hoặc mã lớp, ví dụ: '19h tối nay nhắc em An học bài'."), { status: 400 });
  if (task.action === "remind_class" && !task.classId) task.action = "remind_student";
  // Phạm vi: giáo viên chỉ giao cho lớp mình phụ trách.
  if (user.role === "teacher" && task.classId && !(await classService.isClassTeacher(user.sub, task.classId)))
    throw Object.assign(new Error("Không phụ trách lớp này"), { status: 403 });
  const now = new Date().toISOString();
  const doc = { id: `atask-${crypto.randomUUID()}`, ownerId: user.sub, command: clean(command, 500),
    action: task.action, studentId: task.studentId || null, studentName: task.studentName || "",
    classId: task.classId || null, classCode: task.classCode || "",
    title: task.title, message: task.message, runAt: vnToIso(task.date, task.time),
    date: task.date, time: task.time, status: "scheduled", source: task.source, model: task.model || "",
    log: [{ at: now, text: `Đã nhận việc (${task.source === "ai" ? `AI ${task.model}` : "parser quy tắc"}): ${task.title} lúc ${task.time} ${task.date}${task.note ? `. ${task.note}` : ""}` }],
    createdAt: now, updatedAt: now };
  await col().insertOne(doc);
  const { _id, ...out } = doc; return out;
}

export async function listAssistantTasks(user) {
  const q = user.role === "admin" ? {} : { ownerId: user.sub };
  const items = await col().find(q).sort({ runAt: 1 }).limit(100).toArray();
  return items.map(({ _id, ...x }) => x);
}
export async function cancelAssistantTask(user, id) {
  const q = user.role === "admin" ? { id } : { id, ownerId: user.sub };
  const out = await col().updateOne({ ...q, status: "scheduled" },
    { $set: { status: "cancelled", updatedAt: new Date().toISOString() },
      $push: { log: { at: new Date().toISOString(), text: "Đã huỷ việc." } } });
  if (!out.matchedCount) throw Object.assign(new Error("Không tìm thấy việc đang chờ"), { status: 404 });
  return { id, status: "cancelled" };
}
export async function assistantModelSettings() {
  return { options: getGroqModelOptions(), effective: await getEffectiveGroqModelFor("assistant").catch(() => ""),
    hasKey: !!config.groq.apiKey };
}
export { isGroqModelAllowed };

/** Chạy các việc tới hạn: chiếm việc trước (chống gửi trùng), gửi thông báo thật. */
export async function processDueAssistantTasks(now = new Date()) {
  let done = 0, failed = 0;
  for (let i = 0; i < 20; i++) {
    const task = await col().findOneAndUpdate(
      { status: "scheduled", runAt: { $lte: now.toISOString() } },
      { $set: { status: "running", updatedAt: now.toISOString() } },
      { sort: { runAt: 1 }, returnDocument: "after" }).catch(() => null);
    const doc = task?.value || task;
    if (!doc?.id) break;
    try {
      const recipients = new Set();
      if (doc.action === "remind_class" && doc.classId) {
        for (const st of await classService.getClassStudents(doc.classId)) recipients.add(String(st.id));
      } else if (doc.studentId) {
        if (doc.action !== "remind_parent") recipients.add(String(doc.studentId));
        if (doc.action === "remind_parent" || doc.action === "remind_student_parent") {
          const links = await getCollection("parentLinks").find({ studentId: doc.studentId }).project({ parentId: 1 }).toArray();
          for (const l of links) recipients.add(String(l.parentId));
        }
      }
      let sent = 0;
      for (const toUserId of recipients) {
        const n = await createNotification({ fromUserId: doc.ownerId, toUserId, type: "ASSISTANT_REMINDER",
          title: doc.title, message: doc.message, data: { assistantTaskId: doc.id, studentId: doc.studentId } }).catch(() => null);
        if (n) sent++;
      }
      await col().updateOne({ id: doc.id }, { $set: { status: "done", sentCount: sent, updatedAt: new Date().toISOString() },
        $push: { log: { at: new Date().toISOString(), text: `Đã thực thi: gửi ${sent}/${recipients.size} thông báo.` } } });
      done++;
    } catch (e) {
      await col().updateOne({ id: doc.id }, { $set: { status: "failed", updatedAt: new Date().toISOString() },
        $push: { log: { at: new Date().toISOString(), text: `Lỗi thực thi: ${e.message}` } } }).catch(() => {});
      failed++;
    }
  }
  return { done, failed };
}

// ── Chat với trợ lí như nhắn tin ──────────────────────────────────────────
// Lịch sử lưu theo tài khoản (assistant_chat_messages). Trả lời bằng Groq
// model purpose "assistant" (model đã chọn ở Cài đặt/trang Trợ lí sáng) dựa
// trên dữ liệu lớp thật; nhắn giao việc nhắc hẹn thì tạo task thật luôn.
// Chưa có key/AI lỗi → trả lời từ số liệu thật + ghi rõ nguồn, không giả lập.
const chatCol = () => getCollection("assistant_chat_messages");
export function isAssistantTaskCommand(text) {
  const t = norm(text);
  return /(nhac|hen|giao viec)/.test(t) &&
    /(\d{1,2}\s*(h|:|gio)|sang|trua|chieu|toi|dem|ngay mai|\bmai\b|hom nay)/.test(t);
}
async function classContext(user) {
  const q = user.role === "admin" ? {} : { ownerId: user.sub };
  const items = await getCollection("class_ops").find(q).sort({ createdAt: -1 }).limit(2000).toArray().catch(() => []);
  const ops = items.filter((i) => i.kind !== "assistant-profile");
  const today = vnParts().date;
  const fees = ops.filter((i) => i.kind === "fee"); const unpaid = fees.filter((i) => i.status !== "paid");
  const sessions = ops.filter((i) => i.kind === "tutoring-session" && String(i.data?.date || "") >= today)
    .sort((a, b) => `${a.data?.date}${a.data?.time || ""}`.localeCompare(`${b.data?.date}${b.data?.time || ""}`)).slice(0, 10);
  const { classes, students } = await rosterFor(user).catch(() => ({ classes: [], students: [] }));
  const tasks = await listAssistantTasks(user).catch(() => []);
  const learnedFacts = await listAssistantFacts(user).catch(() => []);
  return {
    today, classes, classCodes: classes.map((c) => c.code), studentCount: students.length, learnedFacts,
    students: students.slice(0, 80).map((s) => `${s.name} (${s.classCode})`),
    unpaidCount: unpaid.length, unpaidAmount: unpaid.reduce((s, i) => s + Number(i.data?.amount || 0), 0),
    overdueCount: unpaid.filter((i) => i.data?.date && String(i.data.date) < today).length,
    openMeetings: ops.filter((i) => i.kind === "meeting" && i.status !== "done").length,
    healthAlerts: ops.filter((i) => i.kind === "health-log" && i.status !== "done").length,
    openMakeup: ops.filter((i) => i.kind === "makeup" && i.status !== "done").length,
    todayItems: ops.filter((i) => String(i.data?.date || "") === today && i.status !== "done")
      .map((i) => `${i.title}${i.data?.time ? ` ${i.data.time}` : ""}`),
    upcomingSessions: sessions.map((i) => `${i.data.date} ${i.data.time || ""} ${i.title}`),
    scheduledTasks: tasks.filter((t) => t.status === "scheduled").map((t) => `${t.time} ${t.date}: ${t.title}`),
  };
}

const factCol = () => getCollection("assistant_memory_facts");
export async function listAssistantFacts(user) {
  const items = await factCol().find({ ownerId: user.sub }).sort({ createdAt: -1 }).limit(50).toArray();
  return items.reverse().map((x) => x.fact).filter(Boolean);
}
export function extractAssistantFact(text) {
  const m = clean(text, 500).match(/^(?:em\s+)?(?:hãy\s+)?(?:ghi\s+nhớ|nhớ\s+rằng|nhớ\s+là|nhớ)\s*[:,-]?\s+(.+)$/i);
  return m ? clean(m[1], 500) : "";
}
export function isMetaAssistantReply(text) {
  return /đào tạo|training|system message|mô hình ngôn ngữ|không thể.*(?:học|nhớ).*lâu dài|phiên.*(?:mới|hiện tại)|cung cấp ngữ cảnh|dữ liệu.*file|database/i.test(String(text || ""));
}
/** Trả lời trực tiếp từ dữ liệu hệ thống cho câu hỏi có đáp án xác định,
 *  không để model nói không biết/meta khi API đã có dữ liệu. */
export function directAssistantReply(text, ctx) {
  const t = norm(text);
  if (/teachername|giao vien|chu nhiem|co nao|thay nao|ai day|ai phu trach/.test(t)) {
    const cls = (ctx.classes || []).find((c) => c.code && t.includes(norm(c.code))) ||
      ((ctx.classes || []).length === 1 ? ctx.classes[0] : null);
    if (cls) return cls.teacherName
      ? `Giáo viên phụ trách lớp ${cls.code} là ${cls.teacherName} ạ.`
      : `Lớp ${cls.code} hiện chưa được phân giáo viên phụ trách trong hệ thống ạ.`;
    const known = (ctx.classes || []).filter((c) => c.teacherName);
    if (known.length) return `Giáo viên phụ trách theo lớp ạ:\n${known.map((c) => `• Lớp ${c.code}: ${c.teacherName}`).join("\n")}`;
    return "Các lớp hiện chưa được phân giáo viên phụ trách trong hệ thống ạ.";
  }
  if (/si so|bao nhieu hoc sinh|tong so hoc sinh/.test(t)) {
    const cls = (ctx.classes || []).find((c) => c.code && t.includes(norm(c.code)));
    if (cls) return `Lớp ${cls.code} có ${cls.studentCount ?? "?"} học sinh${cls.teacherName ? `, giáo viên phụ trách là ${cls.teacherName}` : ""} ạ.`;
  }
  return "";
}
function fallbackReply(text, ctx, assistantName) {
  const direct = directAssistantReply(text, ctx); if (direct) return direct;
  const t = norm(text); const money = (n) => `${Number(n || 0).toLocaleString("vi-VN")}đ`;
  if (/hoc phi|chua thu|qua han|tien/.test(t))
    return `Hiện có ${ctx.unpaidCount} khoản chưa thu, tổng ${money(ctx.unpaidAmount)}, trong đó ${ctx.overdueCount} khoản quá hạn ạ. Cô mở tab Quỹ & học phí để xem từng em, hoặc nhắn em "nhắc phụ huynh em ... đóng học phí" kèm giờ để em tự nhắc.`;
  if (/lich|hoc them|buoi/.test(t))
    return ctx.upcomingSessions.length ? `Buổi học thêm sắp tới:\n${ctx.upcomingSessions.map((s) => `• ${s}`).join("\n")}` : "Chưa có buổi học thêm nào sắp tới ạ. Cô thêm ở tab Lịch học thêm nhé.";
  if (/hom nay|viec|tong quan|bao cao/.test(t))
    return `Hôm nay (${ctx.today}) có ${ctx.todayItems.length} việc: ${ctx.todayItems.join("; ") || "chưa có việc ghi ngày hôm nay"}. Chưa thu ${ctx.unpaidCount} khoản (${money(ctx.unpaidAmount)}), ${ctx.openMeetings} hẹn gặp đang mở, ${ctx.healthAlerts} ghi bán trú chưa xong, ${ctx.openMakeup} bài bù đang mở ạ.`;
  if (/^(chao|hi|hello|alo)\b/.test(t))
    return `Chào cô ạ, em là ${assistantName}. Cô cứ nhắn như bình thường: hỏi việc hôm nay, học phí, lịch học thêm, hoặc giao việc kiểu "19h tối nay nhắc em An học bài" là em lên lịch nhắc đúng giờ luôn ạ.`;
  return `Em nghe rồi ạ. Hiện lớp có ${ctx.studentCount} học sinh (${ctx.classCodes.join(", ") || "chưa có lớp"}), ${ctx.unpaidCount} khoản chưa thu, ${ctx.openMeetings} hẹn gặp đang mở. Cô hỏi cụ thể hơn về học phí/lịch/việc hôm nay, hoặc giao việc nhắc hẹn kèm giờ để em làm ngay nhé. (AI chưa sẵn sàng nên em trả lời từ số liệu thật trong hệ thống.)`;
}
export async function listAssistantChat(user, limit = 100) {
  // Lấy N tin MỚI NHẤT rồi đảo lại thứ tự thời gian: bộ nhớ dài hạn không
  // bị kẹt ở 100 tin đầu khi trò chuyện nhiều (độc lập model đang dùng).
  const items = await chatCol().find({ ownerId: user.sub }).sort({ createdAt: -1 }).limit(limit).toArray();
  return items.reverse().map(({ _id, ...x }) => x);
}
/** Bộ nhớ trợ lí lưu ở DB hệ thống, ĐỘC LẬP model: đổi model chỉ đổi
 *  "bộ não" trả lời, lịch sử chat/việc đã giao/tên/dữ liệu lớp giữ nguyên
 *  và được nạp lại mỗi lượt. Hàm này chỉ đếm, không sửa/xoá gì. */
export async function assistantMemoryStatus(user) {
  const taskQ = user.role === "admin" ? {} : { ownerId: user.sub };
  const [chatCount, taskCount, scheduledCount, profile] = await Promise.all([
    chatCol().countDocuments({ ownerId: user.sub }).catch(() => 0),
    col().countDocuments(taskQ).catch(() => 0),
    col().countDocuments({ ...taskQ, status: "scheduled" }).catch(() => 0),
    getCollection("class_ops").findOne({ kind: "assistant-profile", ownerId: user.sub }).catch(() => null),
  ]);
  return { independentOfModel: true, chatCount, taskCount, scheduledCount,
    assistantName: profile?.title || "Sao Nhỏ",
    note: "Bộ nhớ lưu trong hệ thống, đổi model không mất lịch sử chat, việc đã giao hay tên trợ lí." };
}
export async function clearAssistantChat(user) {
  const out = await chatCol().deleteMany({ ownerId: user.sub });
  return { deleted: out.deletedCount || 0 };
}
export async function sendAssistantChat(user, text, assistantName = "Sao Nhỏ") {
  const content = clean(text, 1000);
  if (!content) throw Object.assign(new Error("Nhập tin nhắn trước đã"), { status: 400 });
  const now = new Date().toISOString();
  const userMsg = { id: `achat-${crypto.randomUUID()}`, ownerId: user.sub, role: "user", content, createdAt: now };
  await chatCol().insertOne(userMsg);
  let reply, source = "rules", model = "", task = null;
  if (isAssistantTaskCommand(content)) {
    try {
      task = await createAssistantTask(user, content);
      reply = `Dạ em nhận việc rồi ạ ✅ Em sẽ ${task.title.toLowerCase()} lúc ${task.time} ngày ${task.date} và gửi thông báo đúng giờ. Cô xem/huỷ việc ở danh sách Giao việc ngay bên dưới nhé.`;
      source = task.source === "ai" ? "ai-task" : "rules-task"; model = task.model || "";
    } catch (e) {
      reply = `Em chưa giao được việc này ạ: ${e.message}`;
    }
  } else {
    const fact = extractAssistantFact(content);
    if (fact) {
      await factCol().insertOne({ id: `afact-${crypto.randomUUID()}`, ownerId: user.sub, fact, createdAt: now });
      reply = `Dạ em đã ghi nhớ lâu dài trong hệ thống rồi ạ: ${fact}`;
      source = "memory-db";
    }
    const ctx = await classContext(user);
    const direct = directAssistantReply(content, ctx);
    if (!reply && direct) { reply = direct; source = "system-data"; }
    model = await getEffectiveGroqModelFor("assistant").catch(() => "");
    if (!reply && config.groq.apiKey) {
      try {
        const history = (await listAssistantChat(user, 40)).slice(-20)
          .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
        reply = clean(await groqComplete(
          `Bạn là ${assistantName}, trợ lí AI của cô giáo quản lí lớp trường + lớp học thêm trên EduPlay. ` +
          `Trò chuyện thân thiện, ngắn gọn, tiếng Việt như nhắn tin, xưng "em" gọi "cô". ` +
          `Chỉ dựa vào dữ liệu thật sau, không bịa số liệu; dữ liệu classes có teacherName/studentCount/schoolYear, hỏi giáo viên/sĩ số phải trả lời trực tiếp tên/số trong đó. ` +
          `TUYỆT ĐỐI không nói về đào tạo/training, system message, giới hạn mô hình, phiên chat hay bảo cô tự cung cấp/lưu dữ liệu; bộ nhớ lâu dài đã lưu DB hệ thống (lịch sử chat, việc đã giao, learnedFacts) và nạp lại mỗi lượt, đổi model không mất. ` +
          `Bộ nhớ của em (lịch sử chat, việc đã giao, tên ${assistantName}) lưu trong hệ thống và được nạp lại mỗi lượt, đổi model không mất dữ liệu đang làm. ` +
          `Nếu cô muốn giao việc nhắc hẹn, hướng dẫn nhắn kèm giờ + tên em/lớp để hệ thống tự lên lịch. ` +
          `Dữ liệu thật: ${JSON.stringify(ctx)}`,
          history, { purpose: "assistant" }), 2000);
        if (!reply) throw new Error("AI trả lời rỗng");
        if (isMetaAssistantReply(reply)) { reply = fallbackReply(content, ctx, assistantName); source = "system-data"; }
        else source = "ai";
      } catch (e) {
        reply = `${fallbackReply(content, ctx, assistantName)}\n(AI đang lỗi: ${e.message})`;
      }
    } else if (!reply) {
      reply = fallbackReply(content, ctx, assistantName);
    }
  }
  const assistantMsg = { id: `achat-${crypto.randomUUID()}`, ownerId: user.sub, role: "assistant",
    content: reply, source, model, taskId: task?.id || null, createdAt: new Date().toISOString() };
  await chatCol().insertOne(assistantMsg);
  const strip = ({ _id, ...x }) => x;
  return { userMessage: strip(userMsg), assistantMessage: strip(assistantMsg), task, memory: await assistantMemoryStatus(user) };
}

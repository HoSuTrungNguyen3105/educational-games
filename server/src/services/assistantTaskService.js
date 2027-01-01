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
import { groqCompleteJson } from "./aiGroqGateway.js";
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
  return { classes: classes.map((c) => ({ id: c.id, name: c.name, code: c.code })), students };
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

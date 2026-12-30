import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { getCollection } from "../db.js";
import * as parentService from "../services/parentService.js";
import * as notificationService from "../services/notificationService.js";
import { isMailConfigured, sendMail } from "../services/mailService.js";
import { normalizeParentPrefs, isQuietHour, buildTonightPlan, buildIcs, googleCalendarUrl } from "../services/parentTeacherHubLogic.js";
import { getZaloStatus, sendCsMessage, sendZnsMessage } from "../services/zaloOaService.js";

// GV3/PH1/PH3/PH5/PH6/PH7/PH8 — hub việc hôm nay giáo viên + phụ huynh.
const router = Router();
const fail = (res, e) => sendError(res, e.message || "Thao tác thất bại", e.status || 400);
const uidOf = (req) => req.user.sub || req.user.id;
const PREFS = "parent_preferences";
const LOG = "parent_delivery_log";

async function getPrefs(parentId) {
  const doc = await getCollection(PREFS).findOne({ parentId }).catch(() => null);
  return normalizeParentPrefs(doc || {});
}
async function savePrefs(parentId, raw, actorId) {
  const prefs = normalizeParentPrefs({ ...(await getPrefs(parentId)), ...raw, channels: { ...(await getPrefs(parentId)).channels, ...(raw.channels || {}) } });
  await getCollection(PREFS).updateOne({ parentId }, { $set: { parentId, ...prefs, updatedBy: actorId, updatedAt: new Date().toISOString() } }, { upsert: true });
  return prefs;
}
async function channelStatus(prefs, parent) {
  const zalo = await getZaloStatus().catch(() => ({ configured: false }));
  return {
    email: { enabled: prefs.channels.email, configured: isMailConfigured() && Boolean(parent?.email), note: !isMailConfigured() ? "Chưa gắn EMAIL_USER/EMAIL_PASS trên server" : !parent?.email ? "Tài khoản chưa có email" : "Sẵn sàng" },
    push: { enabled: prefs.channels.push, configured: true, note: "Thông báo đẩy qua app/thiết bị đã đăng ký" },
    zalo: { enabled: prefs.channels.zalo, configured: zalo.configured && Boolean(parent?.zaloUserId || (zalo.templateId && parent?.phone)), note: !zalo.configured ? "Chưa cấu hình Zalo OA — admin vào Cài Zalo OA cấp quyền" : parent?.zaloUserId ? "Sẵn sàng (tin tư vấn)" : zalo.templateId && parent?.phone ? "Sẵn sàng (ZNS theo SĐT)" : "Cần phụ huynh quan tâm OA (user_id) hoặc cấu hình ZNS + SĐT" },
  };
}

// ── GV3: Việc hôm nay của cô ──
router.get("/teacher/today", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const me = uidOf(req);
    const classIds = req.user.role === "admin"
      ? (await getCollection("classes").find({}).project({ id: 1 }).toArray()).map((c) => c.id)
      : (await getCollection("teacher_classes").find({ teacherId: me }).toArray()).map((m) => m.classId);
    const students = classIds.length ? await getCollection("users").find({ role: "student", classId: { $in: classIds } }).project({ id: 1, name: 1, classId: 1 }).toArray() : [];
    const studentIds = students.map((s) => s.id);
    const now = Date.now();
    const assignments = classIds.length ? await getCollection("assignments").find({ classId: { $in: classIds }, status: { $ne: "CLOSED" } }).sort({ deadline: 1 }).limit(100).toArray() : [];
    const subs = assignments.length ? await getCollection("submissions").find({ assignmentId: { $in: assignments.map((a) => a.id) }, status: "SUBMITTED" }).project({ assignmentId: 1, studentId: 1 }).toArray() : [];
    const subSet = new Set(subs.map((s) => `${s.assignmentId}|${s.studentId}`));
    const classSize = new Map(); students.forEach((s) => classSize.set(s.classId, (classSize.get(s.classId) || 0) + 1));
    const overdue = [], dueSoon = [];
    for (const a of assignments) {
      if (!a.deadline) continue;
      const missing = students.filter((s) => s.classId === a.classId && !subSet.has(`${a.id}|${s.id}`)).length;
      if (!missing) continue;
      const item = { id: a.id, title: a.title, deadline: a.deadline, missing, total: classSize.get(a.classId) || 0, link: `/dashboard/assignments/${a.id}` };
      if (new Date(a.deadline).getTime() < now) overdue.push(item);
      else if (new Date(a.deadline).getTime() < now + 48 * 3600000) dueSoon.push(item);
    }
    const leave = classIds.length ? await getCollection("leave_requests").find({ classId: { $in: classIds }, status: "pending" }).sort({ createdAt: -1 }).limit(20).toArray() : [];
    const unread = await getCollection("notifications").countDocuments({ toUserId: me, read: false }).catch(() => 0);
    const wrong = studentIds.length ? await getCollection("wrong_answers").find({ studentId: { $in: studentIds } }).limit(500).toArray().catch(() => []) : [];
    const weakBy = new Map(); wrong.forEach((w) => weakBy.set(w.studentId, (weakBy.get(w.studentId) || 0) + 1));
    const weakStudents = [...weakBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([id, count]) => ({ id, name: students.find((s) => s.id === id)?.name || id, wrongCount: count, link: "/dashboard/heatmap" }));
    const unacked = await getCollection("notifications").countDocuments({ fromUserId: me, ackAt: null, toUserId: { $ne: me } }).catch(() => 0);
    return sendSuccess(res, { overdue: overdue.slice(0, 10), dueSoon: dueSoon.slice(0, 10),
      leavePending: leave.map((l) => ({ id: l.id, studentId: l.studentId, reason: l.reason || "", createdAt: l.createdAt, link: "/dashboard/contact-book" })),
      unreadNotifications: unread, weakStudents, unackedNotifications: unacked,
      counts: { overdue: overdue.length, dueSoon: dueSoon.length, leavePending: leave.length, unread, weak: weakStudents.length, unacked } });
  } catch (e) { return fail(res, e); }
});

// ── PH6: xác nhận đã đọc + giáo viên xem ai chưa xác nhận, nhắc đúng người ──
router.post("/notifications/:id/ack", authenticate, async (req, res) => {
  try {
    const me = uidOf(req);
    const r = await getCollection("notifications").updateOne({ id: req.params.id, toUserId: me },
      { $set: { ackAt: new Date().toISOString(), ackBy: me, read: true } });
    if (!r.matchedCount) return sendError(res, "Không tìm thấy thông báo của bạn", 404);
    return sendSuccess(res, { acked: true });
  } catch (e) { return fail(res, e); }
});
router.get("/teacher/unacked", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const me = uidOf(req);
    const query = req.user.role === "admin" ? { ackAt: null } : { fromUserId: me, ackAt: null };
    const docs = await getCollection("notifications").find(query).sort({ createdAt: -1 }).limit(100).toArray();
    const users = await getCollection("users").find({ id: { $in: [...new Set(docs.map((d) => d.toUserId))] } }).project({ id: 1, name: 1, role: 1 }).toArray();
    const nameOf = new Map(users.map((u) => [u.id, u]));
    return sendSuccess(res, docs.map((d) => ({ id: d.id, title: d.title, message: d.message, createdAt: d.createdAt,
      toUserId: d.toUserId, toName: nameOf.get(d.toUserId)?.name || d.toUserId, toRole: nameOf.get(d.toUserId)?.role || "" })));
  } catch (e) { return fail(res, e); }
});
router.post("/teacher/unacked/remind", authenticate, requireRoles("teacher", "admin"), async (req, res) => {
  try {
    const me = uidOf(req);
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.slice(0, 100) : [];
    if (!ids.length) return sendError(res, "Chưa chọn thông báo cần nhắc", 400);
    const query = req.user.role === "admin" ? { id: { $in: ids }, ackAt: null } : { id: { $in: ids }, fromUserId: me, ackAt: null };
    const docs = await getCollection("notifications").find(query).toArray();
    let reminded = 0;
    for (const d of docs) {
      const recent = await getCollection(LOG).findOne({ kind: "ack-remind", refId: d.id, at: { $gte: new Date(Date.now() - 6 * 3600000).toISOString() } }).catch(() => null);
      if (recent) continue;
      await notificationService.createNotification({ fromUserId: me, fromName: req.user.name || "", toUserId: d.toUserId,
        type: "ACK_REMINDER", title: "Nhắc xác nhận thông báo", message: `Bố/mẹ xác nhận giúp cô thông báo: ${d.title || d.message || ""}`, link: "#/parent/notifications" });
      await getCollection(LOG).insertOne({ kind: "ack-remind", refId: d.id, toUserId: d.toUserId, at: new Date().toISOString() });
      reminded += 1;
    }
    return sendSuccess(res, { reminded, skippedCooldown: docs.length - reminded });
  } catch (e) { return fail(res, e); }
});

// ── PH7 + PH1 prefs: phụ huynh tự chỉnh, admin chỉnh riêng từng phụ huynh ──
router.get("/parent/prefs", authenticate, requireRoles("parent"), async (req, res) => {
  try { const me = await getCollection("users").findOne({ id: uidOf(req) }); const prefs = await getPrefs(uidOf(req));
    return sendSuccess(res, { prefs, channels: await channelStatus(prefs, me) }); } catch (e) { return fail(res, e); }
});
router.put("/parent/prefs", authenticate, requireRoles("parent"), async (req, res) => {
  try { return sendSuccess(res, { prefs: await savePrefs(uidOf(req), req.body || {}, uidOf(req)) }); } catch (e) { return fail(res, e); }
});
router.get("/admin/parents/:parentId/prefs", authenticate, requireRoles("admin"), async (req, res) => {
  try { return sendSuccess(res, { prefs: await getPrefs(req.params.parentId) }); } catch (e) { return fail(res, e); }
});
router.put("/admin/parents/:parentId/prefs", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const parent = await getCollection("users").findOne({ id: req.params.parentId, role: "parent" });
    if (!parent) return sendError(res, "Không tìm thấy phụ huynh", 404);
    return sendSuccess(res, { prefs: await savePrefs(req.params.parentId, req.body || {}, uidOf(req)) });
  } catch (e) { return fail(res, e); }
});

// ── PH5 + PH3 + PH8: tổng quan tất cả con, kèm 10 phút, lịch ──
async function parentHub(parentId) {
  const children = await parentService.listChildren(parentId);
  const out = [], events = [];
  for (const child of children) {
    const [assign, schedule, heat] = await Promise.all([
      parentService.getChildAssignments(parentId, child.id).catch(() => ({ assignments: [] })),
      parentService.getChildSchedule(parentId, child.id).catch(() => ({ entries: [] })),
      parentService.getChildHeatmap(parentId, child.id).catch(() => null),
    ]);
    const now = Date.now();
    const open = (assign.assignments || []).filter((a) => !a.submission && a.status !== "CLOSED");
    const overdue = open.filter((a) => a.deadline && new Date(a.deadline).getTime() < now);
    const dueSoon = open.filter((a) => a.deadline && new Date(a.deadline).getTime() >= now && new Date(a.deadline).getTime() < now + 3 * 86400000);
    const weakTopics = (heat?.topics || heat?.weakTopics || []).slice(0, 3).map((t) => ({ label: t.label || t.topic || t.name }));
    out.push({ child, overdue: overdue.slice(0, 5), dueSoon: dueSoon.slice(0, 5), weakTopics,
      tonight: buildTonightPlan({ childName: child.name, weakTopics, overdue, dueSoon }) });
    for (const a of open) if (a.deadline) events.push({ id: `assignment-${a.id}`, title: `Hạn bài ${child.name}: ${a.title}`, start: a.deadline, detail: "Bài tập EduPlay sắp hạn" });
    const today = new Date(); const dow = (today.getDay() + 6) % 7; // Mon=0
    for (const e of schedule.entries || []) {
      const delta = ((e.weekday - dow) + 7) % 7;
      const d = new Date(today); d.setDate(today.getDate() + delta);
      const [h, m] = String(e.startTime || "07:00").split(":").map(Number);
      d.setHours(h || 7, m || 0, 0, 0);
      const end = new Date(d); const [eh, em] = String(e.endTime || "").split(":").map(Number);
      if (eh) end.setHours(eh, em || 0, 0, 0); else end.setTime(d.getTime() + 3600000);
      events.push({ id: `schedule-${child.id}-${e.id}-${d.toISOString().slice(0, 10)}`, title: `${child.name} học ${e.subject || e.title}`, start: d.toISOString(), end: end.toISOString(), detail: e.note || "Lịch học EduPlay" });
    }
  }
  events.sort((a, b) => new Date(a.start) - new Date(b.start));
  return { children: out, events: events.slice(0, 60).map((e) => ({ ...e, googleUrl: googleCalendarUrl(e) })) };
}
router.get("/parent/today", authenticate, requireRoles("parent"), async (req, res) => {
  try { return sendSuccess(res, await parentHub(uidOf(req))); } catch (e) { return fail(res, e); }
});
router.get("/parent/calendar.ics", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const { events } = await parentHub(uidOf(req));
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="eduplay-lich-cua-con.ics"');
    return res.send(buildIcs(events));
  } catch (e) { return fail(res, e); }
});

// ── PH1: gửi tóm tắt qua kênh đã cấu hình, chống spam 1 lần/ngày/kênh, giờ yên lặng ──
router.post("/parent/digest/send", authenticate, requireRoles("parent"), async (req, res) => {
  try {
    const me = uidOf(req);
    const parent = await getCollection("users").findOne({ id: me });
    const prefs = await getPrefs(me);
    const status = await channelStatus(prefs, parent);
    const hub = await parentHub(me);
    const lines = hub.children.map((c) => `${c.child.name}: ${c.overdue.length} bài quá hạn, ${c.dueSoon.length} bài sắp hạn. Tối nay: ${c.tonight.steps[0]?.title || "đọc cùng con"}`);
    const text = lines.length ? lines.join("\n") : "Chưa liên kết con nào.";
    const day = new Date().toISOString().slice(0, 10);
    const results = {};
    for (const channel of ["email", "push", "zalo"]) {
      if (!prefs.channels[channel]) { results[channel] = "disabled"; continue; }
      if (!status[channel].configured) { results[channel] = "not_configured"; continue; }
      if (isQuietHour(prefs) && !req.body?.force) { results[channel] = "quiet_hours"; continue; }
      const dup = await getCollection(LOG).findOne({ kind: "digest", parentId: me, channel, day }).catch(() => null);
      if (dup && !req.body?.force) { results[channel] = "already_sent_today"; continue; }
      try {
        if (channel === "email") await sendMail({ to: parent.email, subject: "EduPlay — Tóm tắt hôm nay của con", text, fromName: "EduPlay" });
        else if (channel === "push") await notificationService.createNotification({ fromUserId: "system", toUserId: me, type: "PARENT_DIGEST", title: "Tóm tắt hôm nay của con", message: text, link: "#/parent/today" });
        else if (parent.zaloUserId) await sendCsMessage(parent.zaloUserId, `EduPlay — Tóm tắt hôm nay của con\n${text}`);
        else await sendZnsMessage(parent.phone, { customer_name: parent.name || "Phụ huynh", name: parent.name || "Phụ huynh", content: text });
        await getCollection(LOG).insertOne({ kind: "digest", parentId: me, channel, day, at: new Date().toISOString() });
        results[channel] = "sent";
      } catch (err) { results[channel] = `error: ${err.message}`; }
    }
    return sendSuccess(res, { results, channels: status, quietNow: isQuietHour(prefs) });
  } catch (e) { return fail(res, e); }
});

export default router;

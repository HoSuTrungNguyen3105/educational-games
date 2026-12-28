// services/automationService.js
//
// Tự động hoá đợt 1 — một điểm vào duy nhất thay hai scheduler cũ
// (nhắc phụ huynh sắp hạn trong app.js + báo cáo tuần mỗi giờ, và nhắc
// học sinh sắp hạn mỗi giờ trong server.js):
//
//   kind "deadline"      bài ACTIVE sắp tới hạn (trong dueSoonHours) mà
//                        học sinh chưa nộp → nhắc học sinh + phụ huynh
//                        liên kết đang active.
//   kind "overdue"       bài ACTIVE đã qua hạn (trong 30 ngày gần nhất)
//                        chưa nộp → báo học sinh + phụ huynh + giáo viên
//                        giao bài (teacherId, gộp 1 thông báo/bài).
//   kind "weekly-report" báo cáo tuần cho phụ huynh (weeklyReportDigest
//                        Service, mốc day/hour cấu hình, mặc định Chủ
//                        nhật 19:00 giờ VN) + tóm tắt lớp cho giáo viên.
//
// Chống spam: mỗi lượt gửi có dedupeKey ổn định (automationLogic) và một
// bản ghi ở `automation_deliveries` — claim nguyên tử trước khi gửi, chỉ
// gửi lại cùng khoá sau cooldownHours (báo cáo tuần: 1 lần/tuần). Restart
// hay quét lặp không gửi trùng; thông báo nhắc hạn kiểu cũ (trước đợt
// này) cũng được tính là lần gửi trước để không nhắc lại ngay khi deploy.
//
// Lịch sử: mỗi lượt chạy ghi `automation_runs` { kind, startedAt,
// finishedAt, sent, skipped, errors, trigger, actor, force, details,
// webhook } — giữ 10.000 lượt gần nhất.
//
// Webhook n8n tuỳ chọn: POST tóm tắt lượt chạy (không dữ liệu cá nhân),
// timeout 5s, thử lại 1 lần, ký HMAC-SHA256 bằng env
// AUTOMATION_WEBHOOK_SECRET (header x-eduplay-signature: sha256=…). Lỗi
// webhook chỉ ghi vào kết quả lượt chạy, không làm hỏng gửi nội bộ.
import { ObjectId } from "mongodb";
import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { getConfig } from "./systemConfigService.js";
import { createNotification } from "./notificationService.js";
import { processWeeklyReportDigests } from "./weeklyReportDigestService.js";
import { isEnrolledStudent } from "./metricsDefinitions.js";
import {
  normalizeAutomationKind,
  normalizeAutomationConfig,
  isAutomationKindEnabled,
  pendingStudents,
  isActiveParentLink,
  automationDedupeKey,
  cooldownDecision,
  weeklyReportSlot,
  formatDeadlineVn,
  signWebhookBody,
  sanitizeAutomationUrl,
} from "./automationLogic.js";

const RUNS = "automation_runs";
const DELIVERIES = "automation_deliveries";
/** Bài quá hạn lâu hơn mốc này không nhắc nữa (tránh bài cũ treo ACTIVE nhắc mãi). */
const OVERDUE_LOOKBACK_DAYS = 30;
const MAX_ASSIGNMENTS_PER_RUN = 500;
const MAX_RUNS_KEPT = 10000;
const WEBHOOK_TIMEOUT_MS = 5000;

// Chống hai lượt cùng kind chồng nhau trong một tiến trình (quét lâu hơn
// chu kỳ scheduler / admin bấm tay đúng lúc scheduler chạy). Nhiều tiến
// trình thì claim ở automation_deliveries vẫn chặn gửi trùng.
const runningKinds = new Set();

let indexesReady = null;
function ensureAutomationIndexes() {
  if (!indexesReady) {
    indexesReady = Promise.all([
      getCollection(DELIVERIES).createIndex({ dedupeKey: 1 }, { unique: true }),
      getCollection(DELIVERIES).createIndex({ recipientId: 1, lastSentAt: -1 }),
      getCollection(RUNS).createIndex({ startedAt: -1 }),
      getCollection(RUNS).createIndex({ kind: 1, startedAt: -1 }),
    ]).catch((e) => {
      // Index unique là chốt chống trùng khi nhiều tiến trình cùng quét;
      // tạo lỗi (vd dữ liệu trùng có sẵn) thì vẫn chạy bằng kiểm tra
      // findOne + CAS bên dưới, chỉ log rõ để admin xử lý.
      console.error("[Automation] Không tạo được index:", e.message);
      indexesReady = null;
    });
  }
  return indexesReady;
}

function actorView(actor) {
  if (!actor) return null;
  return {
    id: actor.sub || actor.id || null,
    role: actor.role || null,
    name: actor.name || actor.username || null,
  };
}

async function loadAutomationConfig() {
  const full = await getConfig();
  return {
    cfg: normalizeAutomationConfig(full?.automation),
    n8nUrl: sanitizeAutomationUrl(full?.automation?.n8nUrl),
    // Công tắc cũ ở Cài đặt thông báo: tắt nhắc hạn thì automation
    // "deadline" cũng không gửi (giữ ý admin đã đặt từ trước đợt này).
    legacyDeadlineReminders: full?.notifications?.deadlineReminders !== false,
  };
}

/** Cấu hình automation cho GET /api/automation/config (admin) — không lộ secret. */
export async function getAutomationConfigView() {
  const { cfg, n8nUrl } = await loadAutomationConfig();
  return {
    ...cfg,
    n8nUrl,
    webhookSecretConfigured: !!process.env.AUTOMATION_WEBHOOK_SECRET,
  };
}

// ── Claim chống trùng ───────────────────────────────────────────────────────

/**
 * Chiếm quyền gửi cho một dedupeKey. Trả { claimed, reason, rollback }.
 * - Chưa từng gửi: insert bản ghi delivery (unique dedupeKey chặn đua).
 * - Đã gửi: chỉ claim lại khi qua cooldown, bằng CAS trên lastSentAt cũ
 *   (hai lượt quét cùng lúc chỉ một lượt thắng).
 * - legacyLastSentAt: thông báo kiểu cũ đã gửi trước đợt automation —
 *   gieo thành delivery để cooldown tính từ lần gửi đó.
 * rollback() hoàn claim khi gửi thật thất bại/bị công tắc thông báo chặn,
 * để lượt quét sau còn cơ hội gửi.
 */
async function claimDelivery({
  dedupeKey, kind, recipientId, recipientRole, studentId = null,
  assignmentId = null, classId = null, weekKey = null,
  now, cooldownHours, force = false, legacyLastSentAt = null, runId = null,
}) {
  const col = getCollection(DELIVERIES);
  const nowIso = now.toISOString();
  let existing = await col.findOne({ dedupeKey });

  if (!existing && legacyLastSentAt) {
    const seed = {
      id: uid("autodel"),
      dedupeKey, kind, recipientId, recipientRole, studentId, assignmentId, classId, weekKey,
      firstSentAt: legacyLastSentAt, lastSentAt: legacyLastSentAt, sentCount: 1,
      source: "legacy-notification", createdAt: nowIso, updatedAt: nowIso,
    };
    try {
      await col.insertOne(seed);
      existing = seed;
    } catch {
      existing = await col.findOne({ dedupeKey });
    }
  }

  const decision = cooldownDecision({
    lastSentAt: existing?.lastSentAt || null, now, cooldownHours, force,
  });
  if (!decision.send) return { claimed: false, reason: decision.reason, rollback: async () => {} };

  if (!existing) {
    const doc = {
      id: uid("autodel"),
      dedupeKey, kind, recipientId, recipientRole, studentId, assignmentId, classId, weekKey,
      firstSentAt: nowIso, lastSentAt: nowIso, sentCount: 1, lastRunId: runId,
      source: "automation", createdAt: nowIso, updatedAt: nowIso,
    };
    try {
      await col.insertOne(doc);
      return {
        claimed: true, reason: decision.reason,
        rollback: async () => { await col.deleteOne({ dedupeKey, lastSentAt: nowIso }).catch(() => {}); },
      };
    } catch (e) {
      if (e?.code !== 11000) throw e;
      // Tiến trình khác vừa claim trước — đánh giá lại theo bản ghi của họ.
      existing = await col.findOne({ dedupeKey });
      const again = cooldownDecision({
        lastSentAt: existing?.lastSentAt || null, now, cooldownHours, force,
      });
      if (!again.send || !existing) {
        return { claimed: false, reason: "race", rollback: async () => {} };
      }
    }
  }

  const prevLastSentAt = existing.lastSentAt || null;
  const updated = await col.findOneAndUpdate(
    { dedupeKey, lastSentAt: prevLastSentAt },
    {
      $set: { lastSentAt: nowIso, updatedAt: nowIso, lastRunId: runId, recipientRole },
      $inc: { sentCount: 1 },
    },
    { returnDocument: "before" },
  );
  if (!updated) return { claimed: false, reason: "race", rollback: async () => {} };
  return {
    claimed: true, reason: decision.reason,
    rollback: async () => {
      await col.updateOne(
        { dedupeKey, lastSentAt: nowIso },
        { $set: { lastSentAt: prevLastSentAt, updatedAt: new Date().toISOString() }, $inc: { sentCount: -1 } },
      ).catch(() => {});
    },
  };
}

/**
 * Gửi một thông báo có chống trùng. Cập nhật ctx.counters
 * { sent, skipped, errors, byRole } — lỗi từng người nhận không dừng cả lượt.
 */
async function deliver(ctx, {
  dedupeKey, recipientId, recipientRole, studentId, assignmentId, classId, weekKey,
  cooldownHours, legacyLastSentAt, notification,
}) {
  let claim;
  try {
    claim = await claimDelivery({
      dedupeKey, kind: ctx.kind, recipientId, recipientRole, studentId,
      assignmentId, classId, weekKey, now: ctx.now,
      cooldownHours: cooldownHours ?? ctx.cfg.cooldownHours,
      force: ctx.force, legacyLastSentAt, runId: ctx.runId,
    });
  } catch (e) {
    ctx.counters.errors += 1;
    console.error(`[Automation] Claim ${dedupeKey}:`, e.message);
    return false;
  }
  if (!claim.claimed) {
    ctx.counters.skipped += 1;
    return false;
  }
  try {
    const doc = await createNotification({
      fromUserId: "", fromUsername: "", fromName: "EduPlay",
      toUserId: recipientId,
      data: { dedupeKey, automationKind: ctx.kind, ...(assignmentId ? { assignmentId } : {}), ...(studentId ? { studentId } : {}), ...(weekKey ? { weekKey } : {}) },
      ...notification,
    });
    if (!doc) {
      // Bị công tắc thông báo ở Cài đặt chặn (vd notifications.*) — hoàn
      // claim để bật lại là lượt sau gửi được, tính là bỏ qua chứ không lỗi.
      await claim.rollback();
      ctx.counters.skipped += 1;
      return false;
    }
    ctx.counters.sent += 1;
    ctx.counters.byRole[recipientRole] = (ctx.counters.byRole[recipientRole] || 0) + 1;
    return true;
  } catch (e) {
    await claim.rollback();
    ctx.counters.errors += 1;
    console.error(`[Automation] Gửi ${dedupeKey}:`, e.message);
    return false;
  }
}

// ── Nạp dữ liệu bài tập ─────────────────────────────────────────────────────

function deadlineExpr(from, to, { fromInclusive = false, toInclusive = true } = {}) {
  const converted = { $convert: { input: "$deadline", to: "date", onError: null, onNull: null } };
  const conds = [{ $ne: [converted, null] }];
  conds.push(fromInclusive ? { $gte: [converted, from] } : { $gt: [converted, from] });
  conds.push(toInclusive ? { $lte: [converted, to] } : { $lt: [converted, to] });
  return { $expr: { $and: conds } };
}

/** User theo mọi dạng id đã lưu (users.id hoặc _id dạng chuỗi ở bản ghi cũ). */
async function usersByAnyId(rawIds) {
  const ids = [...new Set((rawIds || []).filter(Boolean).map(String))];
  if (!ids.length) return new Map();
  const objectIds = ids.filter((id) => /^[0-9a-f]{24}$/i.test(id)).map((id) => new ObjectId(id));
  const users = await getCollection("users")
    .find({ $or: [{ id: { $in: ids } }, ...(objectIds.length ? [{ _id: { $in: objectIds } }] : [])] })
    .project({ passwordHash: 0 })
    .toArray();
  const map = new Map();
  for (const u of users) {
    if (u.id) map.set(String(u.id), u);
    if (u._id) map.set(String(u._id), u);
  }
  return map;
}

const isUsableRecipient = (u) =>
  !!u && !u.deletedAt && !u.isDeleted && !u.suspendedAt
  && String(u.status || "").trim().toLowerCase() !== "deleted";

/**
 * Nạp bài ACTIVE trong cửa sổ hạn + học sinh chưa nộp + phụ huynh active
 * của từng em + giáo viên giao bài. Mọi truy vấn theo lô (không N+1).
 */
async function loadAssignmentContext(kind, cfg, now) {
  const nowMs = now.getTime();
  const range = kind === "deadline"
    ? deadlineExpr(now, new Date(nowMs + cfg.dueSoonHours * 3600 * 1000))
    : deadlineExpr(new Date(nowMs - OVERDUE_LOOKBACK_DAYS * 24 * 3600 * 1000), now, { fromInclusive: true, toInclusive: true });
  const assignments = await getCollection("assignments")
    .find({ status: "ACTIVE", deadline: { $nin: [null, ""] }, ...range })
    .sort({ deadline: 1 })
    .limit(MAX_ASSIGNMENTS_PER_RUN)
    .toArray();
  if (!assignments.length) return { assignments, pendingByAssignment: new Map(), parentsByStudent: new Map(), teachersById: new Map(), legacyByKey: new Map() };

  const classIds = [...new Set(assignments.map((a) => a.classId).filter(Boolean))];
  const targetIds = [...new Set(assignments.flatMap((a) => a.targetStudentIds || []))];
  const [studentDocs, submissions] = await Promise.all([
    getCollection("users")
      .find({
        role: "student",
        $or: [
          ...(classIds.length ? [{ classId: { $in: classIds } }] : []),
          ...(targetIds.length ? [{ id: { $in: targetIds } }] : []),
        ],
      })
      .project({ passwordHash: 0 })
      .toArray(),
    getCollection("submissions")
      .find({ assignmentId: { $in: assignments.map((a) => a.id) }, status: "SUBMITTED" })
      .project({ assignmentId: 1, studentId: 1 })
      .toArray(),
  ]);
  const students = studentDocs.filter(isEnrolledStudent);
  const submittedByAssignment = new Map();
  for (const s of submissions) {
    if (!submittedByAssignment.has(s.assignmentId)) submittedByAssignment.set(s.assignmentId, new Set());
    submittedByAssignment.get(s.assignmentId).add(s.studentId);
  }
  const pendingByAssignment = new Map();
  const pendingStudentIds = new Set();
  for (const a of assignments) {
    const pending = pendingStudents(a, students, submittedByAssignment.get(a.id) || new Set());
    pendingByAssignment.set(a.id, pending);
    for (const s of pending) pendingStudentIds.add(s.id);
  }

  // Phụ huynh liên kết active (bỏ paused) của các em chưa nộp; id trong
  // parentLinks có thể là users.id hoặc _id chuỗi ở bản ghi cũ — chuẩn
  // hoá về users.id trước khi gửi để thông báo tới đúng tài khoản.
  const studentVariantToId = new Map();
  for (const s of students) {
    if (!pendingStudentIds.has(s.id)) continue;
    studentVariantToId.set(String(s.id), s.id);
    if (s._id) studentVariantToId.set(String(s._id), s.id);
  }
  const links = pendingStudentIds.size
    ? await getCollection("parentLinks")
      .find({ studentId: { $in: [...studentVariantToId.keys()] } })
      .toArray()
    : [];
  const activeLinks = links.filter((l) => isActiveParentLink(l));
  const parentUsers = await usersByAnyId(activeLinks.map((l) => l.parentId));
  const parentsByStudent = new Map();
  for (const link of activeLinks) {
    const studentId = studentVariantToId.get(String(link.studentId));
    const parent = parentUsers.get(String(link.parentId));
    if (!studentId || !isUsableRecipient(parent)) continue;
    if (!parentsByStudent.has(studentId)) parentsByStudent.set(studentId, new Map());
    parentsByStudent.get(studentId).set(parent.id, parent);
  }
  for (const [studentId, byId] of parentsByStudent) {
    parentsByStudent.set(studentId, [...byId.values()]);
  }

  const teachersById = kind === "overdue"
    ? await usersByAnyId(assignments.map((a) => a.teacherId))
    : new Map();

  // Thông báo nhắc hạn kiểu cũ (chỉ kind deadline): học sinh nhận
  // DEADLINE_REMINDER theo data.assignmentId, phụ huynh nhận
  // PARENT_DEADLINE theo data.dedupeKey "parent-deadline:<bài>:<em>".
  const legacyByKey = new Map();
  if (kind === "deadline" && pendingStudentIds.size) {
    const parentLegacyKeys = assignments.flatMap((a) =>
      (pendingByAssignment.get(a.id) || []).map((s) => `parent-deadline:${a.id}:${s.id}`));
    const legacy = await getCollection("notifications")
      .find({
        $or: [
          { type: "DEADLINE_REMINDER", "data.assignmentId": { $in: assignments.map((a) => a.id) } },
          ...(parentLegacyKeys.length ? [{ "data.dedupeKey": { $in: parentLegacyKeys } }] : []),
        ],
      })
      .project({ toUserId: 1, type: 1, createdAt: 1, "data.assignmentId": 1, "data.dedupeKey": 1 })
      .toArray()
      .catch(() => []);
    for (const n of legacy) {
      const key = n.type === "DEADLINE_REMINDER"
        ? `student:${n.toUserId}:${n.data?.assignmentId}`
        : `parent:${n.toUserId}:${n.data?.dedupeKey}`;
      const prev = legacyByKey.get(key);
      if (!prev || String(n.createdAt) > String(prev)) legacyByKey.set(key, n.createdAt);
    }
  }

  return { assignments, pendingByAssignment, parentsByStudent, teachersById, legacyByKey };
}

// ── Kind deadline / overdue ─────────────────────────────────────────────────

async function runDeadlineOrOverdue(ctx) {
  const { assignments, pendingByAssignment, parentsByStudent, teachersById, legacyByKey } =
    await loadAssignmentContext(ctx.kind, ctx.cfg, ctx.now);
  let pendingPairs = 0;

  for (const a of assignments) {
    const pending = pendingByAssignment.get(a.id) || [];
    pendingPairs += pending.length;
    const deadlineText = formatDeadlineVn(a.deadline);
    const hoursLeft = Math.max(1, Math.ceil((new Date(a.deadline).getTime() - ctx.now.getTime()) / 3600000));

    for (const student of pending) {
      const studentName = student.name || "Con";
      if (ctx.kind === "deadline") {
        await deliver(ctx, {
          dedupeKey: automationDedupeKey({ kind: "deadline", assignmentId: a.id, studentId: student.id, recipientId: student.id }),
          recipientId: student.id, recipientRole: "student",
          studentId: student.id, assignmentId: a.id, classId: a.classId,
          legacyLastSentAt: legacyByKey.get(`student:${student.id}:${a.id}`) || null,
          notification: {
            type: "DEADLINE_REMINDER",
            title: "⏰ Bài tập sắp hết hạn",
            message: `Bài tập "${a.title}" sẽ hết hạn trong ${hoursLeft} giờ (hạn nộp ${deadlineText}). Nhanh tay nộp bài nhé!`,
            link: `#/assignment/${a.code || a.id}`,
          },
        });
      } else {
        await deliver(ctx, {
          dedupeKey: automationDedupeKey({ kind: "overdue", assignmentId: a.id, studentId: student.id, recipientId: student.id }),
          recipientId: student.id, recipientRole: "student",
          studentId: student.id, assignmentId: a.id, classId: a.classId,
          notification: {
            type: "ASSIGNMENT_OVERDUE",
            title: "⚠️ Bài tập đã quá hạn",
            message: `Bài tập "${a.title}" đã quá hạn nộp (${deadlineText}) mà em chưa nộp. Em nộp bổ sung sớm nhé!`,
            link: `#/assignment/${a.code || a.id}`,
          },
        });
      }

      for (const parent of parentsByStudent.get(student.id) || []) {
        if (ctx.kind === "deadline") {
          await deliver(ctx, {
            dedupeKey: automationDedupeKey({ kind: "deadline", assignmentId: a.id, studentId: student.id, recipientId: parent.id }),
            recipientId: parent.id, recipientRole: "parent",
            studentId: student.id, assignmentId: a.id, classId: a.classId,
            legacyLastSentAt: legacyByKey.get(`parent:${parent.id}:parent-deadline:${a.id}:${student.id}`) || null,
            notification: {
              type: "PARENT_DEADLINE",
              title: "⏰ Bài tập của con sắp hết hạn",
              message: `${studentName} chưa nộp bài "${a.title}", hạn nộp ${deadlineText}. Bố/mẹ nhắc con làm bài nhé!`,
              link: "#/parent/assignments",
            },
          });
        } else {
          await deliver(ctx, {
            dedupeKey: automationDedupeKey({ kind: "overdue", assignmentId: a.id, studentId: student.id, recipientId: parent.id }),
            recipientId: parent.id, recipientRole: "parent",
            studentId: student.id, assignmentId: a.id, classId: a.classId,
            notification: {
              type: "PARENT_OVERDUE",
              title: "⚠️ Bài tập của con đã quá hạn",
              message: `${studentName} chưa nộp bài "${a.title}" (hạn nộp ${deadlineText}). Bố/mẹ nhắc con nộp bổ sung nhé!`,
              link: "#/parent/assignments",
            },
          });
        }
      }
    }

    // Giáo viên giao bài: MỘT thông báo gộp cho cả bài (không gửi từng em).
    if (ctx.kind === "overdue" && pending.length) {
      const teacher = a.teacherId ? teachersById.get(String(a.teacherId)) : null;
      if (!isUsableRecipient(teacher)) {
        ctx.counters.skipped += 1;
      } else {
        const names = pending.slice(0, 10).map((s) => s.name || s.id).join(", ");
        const more = pending.length > 10 ? ` và ${pending.length - 10} em nữa` : "";
        await deliver(ctx, {
          dedupeKey: automationDedupeKey({ kind: "overdue", assignmentId: a.id, recipientId: teacher.id }),
          recipientId: teacher.id, recipientRole: "teacher",
          assignmentId: a.id, classId: a.classId,
          notification: {
            type: "TEACHER_ASSIGNMENT_OVERDUE",
            title: "⚠️ Học sinh chưa nộp bài quá hạn",
            message: `Bài "${a.title}" (hạn nộp ${deadlineText}) còn ${pending.length} học sinh chưa nộp: ${names}${more}.`,
            link: `#/dashboard/assignments/${a.id}`,
          },
        });
      }
    }
  }

  return {
    assignmentsScanned: assignments.length,
    pendingStudents: pendingPairs,
    truncated: assignments.length >= MAX_ASSIGNMENTS_PER_RUN,
  };
}

// ── Kind weekly-report ──────────────────────────────────────────────────────

/** Tóm tắt tuần cho giáo viên theo lớp mình phụ trách (teacher_classes). */
async function runTeacherWeeklySummaries(ctx, weekKey) {
  const mappings = await getCollection("teacher_classes").find({}).toArray();
  const classIdsByTeacher = new Map();
  for (const m of mappings) {
    if (!m.teacherId || !m.classId) continue;
    if (!classIdsByTeacher.has(m.teacherId)) classIdsByTeacher.set(m.teacherId, new Set());
    classIdsByTeacher.get(m.teacherId).add(m.classId);
  }
  if (!classIdsByTeacher.size) return { teachers: 0 };

  const classIds = [...new Set([...classIdsByTeacher.values()].flatMap((s) => [...s]))];
  const weekAgoIso = new Date(ctx.now.getTime() - 7 * 24 * 3600 * 1000).toISOString();
  const [classes, studentDocs, assignments] = await Promise.all([
    getCollection("classes").find({ id: { $in: classIds }, status: { $ne: "ARCHIVED" } }).toArray(),
    getCollection("users").find({ role: "student", classId: { $in: classIds } }).project({ passwordHash: 0 }).toArray(),
    // Deadline lưu lẫn dạng ISO và datetime-local không múi giờ — so
    // sánh bằng $convert sang date như đường deadline/overdue, không so
    // chuỗi (lệch định dạng là lệch kết quả).
    getCollection("assignments")
      .find({
        classId: { $in: classIds },
        deadline: { $nin: [null, ""] },
        $expr: {
          $and: [
            { $ne: [{ $convert: { input: "$deadline", to: "date", onError: null, onNull: null } }, null] },
            { $lte: [{ $convert: { input: "$deadline", to: "date", onError: null, onNull: null } }, ctx.now] },
            {
              $or: [
                { $gte: [{ $convert: { input: "$deadline", to: "date", onError: null, onNull: null } }, new Date(weekAgoIso)] },
                { $eq: ["$status", "ACTIVE"] },
              ],
            },
          ],
        },
      })
      .toArray(),
  ]);
  const classById = new Map(classes.map((c) => [c.id, c]));
  const students = studentDocs.filter(isEnrolledStudent);
  const submissions = assignments.length
    ? await getCollection("submissions")
      .find({ assignmentId: { $in: assignments.map((a) => a.id) }, status: "SUBMITTED" })
      .project({ assignmentId: 1, studentId: 1 })
      .toArray()
    : [];
  const submittedByAssignment = new Map();
  for (const s of submissions) {
    if (!submittedByAssignment.has(s.assignmentId)) submittedByAssignment.set(s.assignmentId, new Set());
    submittedByAssignment.get(s.assignmentId).add(s.studentId);
  }
  const teacherUsers = await usersByAnyId([...classIdsByTeacher.keys()]);

  let teachers = 0;
  for (const [teacherId, ownClassIds] of classIdsByTeacher) {
    const teacher = teacherUsers.get(String(teacherId));
    if (!isUsableRecipient(teacher)) continue;
    const lines = [];
    for (const classId of ownClassIds) {
      const cls = classById.get(classId);
      if (!cls) continue;
      const roster = students.filter((s) => s.classId === classId);
      const classAssignments = assignments.filter((a) => a.classId === classId);
      let duePairs = 0;
      let donePairs = 0;
      let overduePending = 0;
      for (const a of classAssignments) {
        const submitted = submittedByAssignment.get(a.id) || new Set();
        const targets = a.targetStudentIds?.length
          ? roster.filter((s) => a.targetStudentIds.includes(s.id))
          : roster;
        const deadlineMs = new Date(a.deadline).getTime();
        if (deadlineMs >= ctx.now.getTime() - 7 * 24 * 3600 * 1000 && deadlineMs <= ctx.now.getTime()) {
          duePairs += targets.length;
          donePairs += targets.filter((s) => submitted.has(s.id)).length;
        }
        if (a.status === "ACTIVE" && deadlineMs < ctx.now.getTime()) {
          overduePending += targets.filter((s) => !submitted.has(s.id)).length;
        }
      }
      lines.push(
        `• Lớp ${cls.name || classId} (${roster.length} học sinh): `
        + (duePairs ? `bài tới hạn tuần này đã nộp ${donePairs}/${duePairs} lượt` : "tuần này chưa có bài tới hạn")
        + (overduePending ? ` · còn ${overduePending} lượt bài quá hạn chưa nộp` : " · không còn bài quá hạn chưa nộp")
        + ".",
      );
    }
    if (!lines.length) continue;
    teachers += 1;
    await deliver(ctx, {
      dedupeKey: automationDedupeKey({ kind: "weekly-report", weekKey, recipientId: teacher.id }),
      recipientId: teacher.id, recipientRole: "teacher", weekKey,
      // Một lần/tuần bất kể cooldown cấu hình (khoá đã chứa weekKey).
      cooldownHours: Number.POSITIVE_INFINITY,
      notification: {
        type: "WEEKLY_REPORT",
        title: "📊 Báo cáo tuần lớp của bạn",
        message: lines.join("\n"),
        link: "#/dashboard/assignments",
      },
    });
  }
  return { teachers };
}

async function runWeeklyReport(ctx) {
  const { weeklyReportDay: day, weeklyReportHour: hour } = ctx.cfg;
  const slot = weeklyReportSlot(ctx.now, day, hour);
  const digest = await processWeeklyReportDigests({
    force: ctx.force,
    // Chạy tay (admin bấm) gửi ngay kể cả chưa tới mốc, vẫn chống trùng
    // theo tuần; scheduler chỉ vào đây khi đã tới mốc (runDueAutomations).
    ignoreSchedule: ctx.trigger !== "scheduler",
    day, hour, now: ctx.now,
  });
  ctx.counters.sent += digest.sent;
  ctx.counters.skipped += digest.skipped;
  ctx.counters.errors += digest.errors || 0;
  if (digest.sent) ctx.counters.byRole.parent = (ctx.counters.byRole.parent || 0) + digest.sent;

  let teachers = 0;
  try {
    ({ teachers } = await runTeacherWeeklySummaries(ctx, digest.week || slot.weekKey));
  } catch (e) {
    ctx.counters.errors += 1;
    console.error("[Automation] Báo cáo tuần giáo viên:", e.message);
  }
  return {
    weekKey: digest.week || slot.weekKey,
    slotAt: slot.slotAt,
    parents: digest.parents,
    emails: digest.emails,
    teachers,
  };
}

// ── Webhook n8n ─────────────────────────────────────────────────────────────

/**
 * POST một sự kiện automation tới webhook n8n. Timeout 5s/lần, thử lại
 * đúng 1 lần khi lỗi mạng/5xx/429. Không bao giờ ném lỗi — trả
 * { attempted, ok, status, attempts, error } để ghi vào lịch sử lượt chạy.
 */
export async function sendAutomationWebhook(payload, {
  cfg, fetchImpl = globalThis.fetch, timeoutMs = WEBHOOK_TIMEOUT_MS,
  retryDelayMs = 500, secret = process.env.AUTOMATION_WEBHOOK_SECRET,
} = {}) {
  const url = sanitizeAutomationUrl(cfg?.webhookUrl);
  if (!url) return { attempted: false, ok: false, status: null, attempts: 0, error: "missing-url" };
  const body = JSON.stringify(payload);
  const headers = {
    "content-type": "application/json",
    "x-eduplay-event": String(payload?.event || "automation"),
    "x-eduplay-timestamp": String(Math.floor(Date.now() / 1000)),
  };
  if (secret) headers["x-eduplay-signature"] = `sha256=${signWebhookBody(body, secret)}`;

  let last = { status: null, error: null };
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let res;
      try {
        res = await fetchImpl(url, { method: "POST", headers, body, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      await res.text().catch(() => {});
      if (res.status >= 200 && res.status < 300) {
        return { attempted: true, ok: true, status: res.status, attempts: attempt, error: null };
      }
      last = { status: res.status, error: `HTTP ${res.status}` };
      if (!(res.status >= 500 || res.status === 429)) break;
    } catch (e) {
      last = { status: null, error: e?.name === "AbortError" ? `timeout ${timeoutMs}ms` : String(e?.message || e).slice(0, 200) };
    }
    if (attempt === 1 && retryDelayMs > 0) {
      await new Promise((r) => setTimeout(r, retryDelayMs));
    }
  }
  return { attempted: true, ok: false, status: last.status, attempts: 2, error: last.error };
}

/** Gửi webhook thử (admin) — gửi kể cả khi webhookEnabled đang tắt. */
export async function testAutomationWebhook(actor = null) {
  const { cfg } = await loadAutomationConfig();
  if (!cfg.webhookUrl) {
    const err = new Error("Chưa cấu hình automation.webhookUrl — lưu địa chỉ webhook trong Cài đặt trước khi thử.");
    err.status = 400;
    throw err;
  }
  const result = await sendAutomationWebhook(
    {
      event: "automation.webhook.test",
      at: new Date().toISOString(),
      actor: actorView(actor),
      message: "EduPlay automation webhook test",
    },
    { cfg },
  );
  return { enabled: cfg.webhookEnabled, ...result };
}

// ── Điểm vào chính ──────────────────────────────────────────────────────────

async function pruneRuns() {
  try {
    const stale = await getCollection(RUNS)
      .find({}).sort({ startedAt: -1 }).skip(MAX_RUNS_KEPT).limit(500)
      .project({ id: 1 }).toArray();
    if (stale.length) {
      await getCollection(RUNS).deleteMany({ id: { $in: stale.map((r) => r.id) } });
    }
  } catch (e) {
    console.warn("[Automation] Tỉa lịch sử lượt chạy thất bại:", e.message);
  }
}

/**
 * Chạy một loại automation.
 * @param {string} kindInput deadline | overdue | weekly-report (alias: due-soon, weekly)
 * @param {object|null} actor người bấm chạy tay (null = scheduler)
 * @param {object} [opts] { force, trigger, now, config, legacyDeadlineReminders }
 *   force: bỏ qua cooldown/chống trùng tuần (admin chủ động gửi lại).
 *   Công tắc tắt trong cấu hình vẫn chặn cả chạy tay — muốn gửi phải bật.
 * Trả bản ghi lượt chạy { id, kind, trigger, startedAt, finishedAt, sent,
 * skipped, errors, byRole, details, webhook, skippedReason? }.
 * Ném lỗi chỉ khi kind không hợp lệ (400) hoặc kind đang chạy dở (409);
 * lỗi nghiệp vụ từng phần được đếm vào errors, không ném.
 */
export async function runAutomation(kindInput, actor = null, opts = {}) {
  const kind = normalizeAutomationKind(kindInput);
  if (!kind) {
    const err = new Error(`Loại automation không hợp lệ: ${kindInput}. Hợp lệ: deadline, overdue, weekly-report.`);
    err.status = 400;
    throw err;
  }
  if (runningKinds.has(kind)) {
    const err = new Error(`Automation "${kind}" đang chạy, chờ lượt hiện tại xong rồi thử lại.`);
    err.status = 409;
    throw err;
  }
  runningKinds.add(kind);
  const startedAt = opts.now ? new Date(opts.now) : new Date();
  const trigger = opts.trigger || (actor ? "manual" : "scheduler");
  const run = {
    id: uid("autorun"),
    kind,
    trigger,
    actor: actorView(actor),
    force: opts.force === true,
    startedAt: startedAt.toISOString(),
    finishedAt: null,
    sent: 0, skipped: 0, errors: 0,
    byRole: {},
    details: {},
    webhook: null,
  };
  try {
    await ensureAutomationIndexes();
    const loaded = opts.config
      ? { cfg: normalizeAutomationConfig(opts.config), legacyDeadlineReminders: opts.legacyDeadlineReminders !== false }
      : await loadAutomationConfig();
    const { cfg } = loaded;

    if (kind === "weekly-report" && trigger === "scheduler"
        && !weeklyReportSlot(startedAt, cfg.weeklyReportDay, cfg.weeklyReportHour).due) {
      // Scheduler gọi ngoài mốc giờ: không ghi lịch sử, không webhook.
      return { ...run, finishedAt: new Date().toISOString(), skippedReason: "not-due" };
    }

    const ctx = {
      kind, cfg, now: startedAt, force: run.force, trigger, runId: run.id,
      counters: { sent: 0, skipped: 0, errors: 0, byRole: {} },
    };
    if (!isAutomationKindEnabled(kind, cfg)) {
      run.skippedReason = "disabled";
    } else if (kind === "deadline" && !loaded.legacyDeadlineReminders) {
      run.skippedReason = "deadline-reminders-off";
    } else if (kind === "weekly-report") {
      run.details = await runWeeklyReport(ctx);
    } else {
      run.details = await runDeadlineOrOverdue(ctx);
    }
    run.sent = ctx.counters.sent;
    run.skipped = ctx.counters.skipped;
    run.errors = ctx.counters.errors;
    run.byRole = ctx.counters.byRole;
    run.finishedAt = new Date().toISOString();

    // Webhook chỉ khi có gì đáng báo (đã gửi/có lỗi) hoặc admin chạy tay —
    // quét scheduler trống mỗi 10 phút không dội vào n8n. Lỗi webhook
    // không tính vào errors nội bộ, chỉ ghi ở run.webhook.
    if (cfg.webhookEnabled && cfg.webhookUrl
        && (run.sent > 0 || run.errors > 0 || trigger === "manual")) {
      run.webhook = await sendAutomationWebhook(
        {
          event: "automation.run",
          runId: run.id, kind, trigger, force: run.force,
          startedAt: run.startedAt, finishedAt: run.finishedAt,
          sent: run.sent, skipped: run.skipped, errors: run.errors,
          byRole: run.byRole,
          ...(run.details?.weekKey ? { weekKey: run.details.weekKey } : {}),
          ...(run.skippedReason ? { skippedReason: run.skippedReason } : {}),
        },
        { cfg },
      );
      if (!run.webhook.ok) {
        console.error(`[Automation] Webhook ${kind} thất bại:`, run.webhook.error);
      }
    }
  } catch (e) {
    run.errors += 1;
    run.error = String(e?.message || e).slice(0, 300);
    run.finishedAt = new Date().toISOString();
    console.error(`[Automation] Lượt ${kind} lỗi:`, e.message);
  } finally {
    runningKinds.delete(kind);
  }

  try {
    await getCollection(RUNS).insertOne({ ...run });
    pruneRuns();
  } catch (e) {
    console.error("[Automation] Không ghi được lịch sử lượt chạy:", e.message);
    run.persisted = false;
  }
  return run;
}

/**
 * Lượt quét định kỳ của scheduler (app.js, mỗi 10 phút): deadline +
 * overdue khi bật, weekly-report khi bật VÀ tới mốc giờ cấu hình.
 * Mỗi kind một bản ghi lịch sử riêng; kind tắt/chưa tới mốc không ghi.
 */
export async function runDueAutomations(actor = null, opts = {}) {
  const now = opts.now ? new Date(opts.now) : new Date();
  const { cfg, legacyDeadlineReminders } = await loadAutomationConfig();
  const results = [];
  for (const kind of ["deadline", "overdue"]) {
    if (!isAutomationKindEnabled(kind, cfg)) continue;
    results.push(await runAutomation(kind, actor, {
      ...opts, now, trigger: "scheduler", config: cfg, legacyDeadlineReminders,
    }));
  }
  if (cfg.weeklyReportEnabled
      && weeklyReportSlot(now, cfg.weeklyReportDay, cfg.weeklyReportHour).due) {
    results.push(await runAutomation("weekly-report", actor, {
      ...opts, now, trigger: "scheduler", config: cfg, legacyDeadlineReminders,
    }));
  }
  return { at: now.toISOString(), results };
}

/** Lịch sử lượt chạy mới nhất trước (admin xem ở GET /api/automation/runs). */
export async function listAutomationRuns({ kind, limit = 50, page = 1 } = {}) {
  await ensureAutomationIndexes();
  const query = {};
  const normalized = kind ? normalizeAutomationKind(kind) : null;
  if (kind && !normalized) {
    const err = new Error(`Loại automation không hợp lệ: ${kind}. Hợp lệ: deadline, overdue, weekly-report.`);
    err.status = 400;
    throw err;
  }
  if (normalized) query.kind = normalized;
  const capped = Math.min(200, Math.max(1, Math.round(Number(limit) || 50)));
  const pageNum = Math.max(1, Math.round(Number(page) || 1));
  const [items, total] = await Promise.all([
    getCollection(RUNS).find(query).sort({ startedAt: -1 })
      .skip((pageNum - 1) * capped).limit(capped).toArray(),
    getCollection(RUNS).countDocuments(query),
  ]);
  return { items: items.map(({ _id, ...rest }) => rest), total };
}

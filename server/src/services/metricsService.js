import { getCollection } from "../db.js";
import {
  METRIC_DEFINITIONS, TICKET_OPEN_STATUSES, countAccounts, countClassSizes,
  isEnrolledStudent, isUsableClass, validParentLinks,
  summarizeResults, countSubmissionsInWindow, summarizeAttendance,
  summarizeCoinProgress,
  vnDayKey, vnDayStart, vnDayKeyOffset, userKeys,
} from "./metricsDefinitions.js";

export * from "./metricsDefinitions.js";

/**
 * metricsService — truy vấn số liệu theo phạm vi tài khoản trên nền định
 * nghĩa thuần ở metricsDefinitions.js: admin toàn hệ thống; giáo viên
 * tổng hợp hệ thống ở Tổng quan nhưng đơn/ticket theo lớp mình/ticket
 * được gán; phụ huynh CHỈ con đã liên kết active.
 */

async function teacherClassIds(actor) {
  if (actor?.role !== "teacher") return null;
  const maps = await getCollection("teacher_classes")
    .find({ teacherId: actor.sub }).project({ classId: 1 }).toArray().catch(() => []);
  return [...new Set(maps.map((m) => m.classId).filter(Boolean))];
}

/** Con đã liên kết active của phụ huynh (chuẩn hoá id, khử trùng). */
export async function linkedStudentIds(parentId) {
  const [users, links] = await Promise.all([
    getCollection("users").find({}).project({ id: 1, role: 1 }).toArray().catch(() => []),
    getCollection("parentLinks").find({}).project({ parentId: 1, studentId: 1, status: 1 }).toArray().catch(() => []),
  ]);
  const me = users.find((u) => userKeys(u).includes(String(parentId)));
  if (!me) return [];
  return validParentLinks(users, links)
    .filter((l) => l.parentId === String(me.id))
    .map((l) => l.studentId);
}

/**
 * Số việc cần làm cho badge menu — đúng phạm vi từng vai trò:
 * admin mọi đơn/ticket; giáo viên đơn của lớp mình + ticket được gán;
 * phụ huynh đơn của mình + ticket của mình. Thông báo chưa đọc luôn là
 * của chính tài khoản. Không có dữ liệu đọc được (collection thiếu) → 0
 * kèm cờ partial, không bịa số.
 */
export async function getTodoCounts(actor) {
  const role = actor?.role;
  const sub = actor?.sub;
  const classIds = await teacherClassIds(actor);
  const leaveQuery = role === "admin"
    ? { status: "pending" }
    : role === "parent"
      ? { status: "pending", parentId: sub }
      : { status: "pending", classId: { $in: classIds || [] } };
  const supportQuery = role === "admin"
    ? { status: { $in: TICKET_OPEN_STATUSES } }
    : role === "parent"
      ? { status: { $in: TICKET_OPEN_STATUSES }, userId: sub }
      : { status: { $in: TICKET_OPEN_STATUSES }, assigneeId: sub };

  const count = (name, query) => getCollection(name).countDocuments(query)
    .then((n) => ({ n, ok: true }))
    .catch(() => ({ n: 0, ok: false }));
  const [leave, support, unread] = await Promise.all([
    count("leave_requests", leaveQuery),
    count("support_tickets", supportQuery),
    count("notifications", { toUserId: sub, read: false }),
  ]);
  return {
    leavePending: leave.n,
    supportOpen: support.n,
    notificationsUnread: unread.n,
    total: leave.n + support.n + unread.n,
    scope: role === "admin" ? "all" : role === "parent" ? "own-children" : "own-classes",
    partial: !(leave.ok && support.ok && unread.ok),
    definitions: {
      leavePending: METRIC_DEFINITIONS.leavePending,
      supportOpen: METRIC_DEFINITIONS.supportOpen,
      notificationsUnread: METRIC_DEFINITIONS.notificationsUnread,
    },
    generatedAt: new Date().toISOString(),
  };
}

/** Tổng quan cho phụ huynh: chỉ con đã liên kết, không tổng hệ thống. */
async function getParentOverview(actor) {
  const studentIds = await linkedStudentIds(actor.sub);
  const today = vnDayKeyOffset(0);
  const fromMs = vnDayStart(0).getTime();
  const toMs = vnDayStart(1).getTime();
  const [attendance, submissions, results, todo] = await Promise.all([
    studentIds.length
      ? getCollection("attendance").find({ userId: { $in: studentIds }, date: today }).toArray().catch(() => [])
      : [],
    studentIds.length
      ? getCollection("submissions").find({ studentId: { $in: studentIds }, status: "SUBMITTED" }).project({ status: 1, submittedAt: 1 }).toArray().catch(() => [])
      : [],
    studentIds.length
      ? getCollection("results").find({ userId: { $in: studentIds } }).project({ userId: 1, playerId: 1, verified: 1, accuracy: 1, score: 1 }).toArray().catch(() => [])
      : [],
    getTodoCounts(actor),
  ]);
  const summary = summarizeResults(results);
  return {
    scope: "own-children",
    generatedAt: new Date().toISOString(),
    children: { linked: studentIds.length },
    today: {
      date: today,
      attendance: summarizeAttendance(attendance, today),
      submissions: countSubmissionsInWindow(submissions, fromMs, toMs),
    },
    plays: { verified: summary.verifiedPlays, definition: METRIC_DEFINITIONS.verifiedPlays },
    todo,
    definitions: METRIC_DEFINITIONS,
  };
}

/**
 * Tổng quan hệ thống (admin/giáo viên) + nhánh phụ huynh theo phạm vi.
 * Giữ shape cũ của /api/stats/overview để UI hiện tại không vỡ, bổ sung
 * trường đã chuẩn hoá (lessonsPublished, attendance, otherRoles…) và
 * `definitions` để UI ghi rõ định nghĩa/cửa sổ thời gian.
 */
export async function getOverview(actor = null) {
  if (actor?.role === "parent") return getParentOverview(actor);

  const today = vnDayKeyOffset(0);
  const fromMs = vnDayStart(0).getTime();
  const toMs = vnDayStart(1).getTime();
  const [users, classes, lessons, lessonsPublished, links, attendance, submissions, todo] = await Promise.all([
    getCollection("users").find({})
      .project({ id: 1, role: 1, classId: 1, createdAt: 1, dailyCheckin: 1, suspendedAt: 1, deletedAt: 1, isDeleted: 1, status: 1 })
      .toArray().catch(() => []),
    getCollection("classes").find({}).project({ id: 1, name: 1, code: 1, status: 1 }).toArray().catch(() => []),
    getCollection("lessons").countDocuments({}).catch(() => 0),
    getCollection("lessons").countDocuments({ status: "published" }).catch(() => 0),
    getCollection("parentLinks").find({}).project({ parentId: 1, studentId: 1, status: 1 }).toArray().catch(() => []),
    getCollection("attendance").find({ date: today }).project({ userId: 1, date: 1, status: 1 }).toArray().catch(() => []),
    getCollection("submissions").find({ status: "SUBMITTED" }).project({ status: 1, submittedAt: 1 }).toArray().catch(() => []),
    actor ? getTodoCounts(actor) : Promise.resolve(null),
  ]);

  const accounts = countAccounts(users);
  const validLinks = validParentLinks(users, links);
  // Một nguồn sĩ số dùng chung với Quản lý lớp (classService.enrichClasses):
  // countClassSizes ở metricsDefinitions — không tự đếm lại ở đây.
  const { sizeByClass, studentsWithoutClass } = countClassSizes(users, classes);
  let appCheckinsToday = 0;
  const newByRole = { student: 0, teacher: 0, parent: 0, admin: 0, other: 0 };
  let newLast7Days = 0;
  let newLast30Days = 0;
  const signupByDay = new Map();
  for (const u of users) {
    if (isEnrolledStudent(u) && u.dailyCheckin?.lastDate === today) appCheckinsToday += 1;
    const created = vnDayKey(u.createdAt);
    if (!created) continue;
    const ageDays = Math.round((vnDayStart(0).getTime() - vnDayStart(0, new Date(`${created}T00:00:00+07:00`)).getTime()) / 86400_000);
    if (ageDays < 0) continue; // mốc tương lai không tính vào cửa sổ đã qua
    if (ageDays < 7) {
      newLast7Days += 1;
      if (Object.prototype.hasOwnProperty.call(newByRole, u.role)) newByRole[u.role] += 1;
      else newByRole.other += 1;
    }
    if (ageDays < 30) newLast30Days += 1;
    if (ageDays < 14) signupByDay.set(created, (signupByDay.get(created) || 0) + 1);
  }

  const signups14d = [];
  for (let i = 13; i >= 0; i--) {
    const key = vnDayKeyOffset(-i);
    const [, m, d] = key.split("-");
    signups14d.push({ date: key, label: `${d}/${m}`, count: signupByDay.get(key) || 0 });
  }

  const classSizes = classes
    .filter(isUsableClass)
    .map((c) => ({ name: c.name, code: c.code, status: c.status || "ACTIVE", studentCount: sizeByClass.get(String(c.id)) || 0 }))
    .sort((a, b) => b.studentCount - a.studentCount);
  const attendanceToday = summarizeAttendance(attendance, today);
  const submissionsToday = countSubmissionsInWindow(submissions, fromMs, toMs);
  // Badge/overview dùng cùng một số ticket chờ xử lý theo phạm vi tài khoản;
  // không có actor (gọi nội bộ cũ) thì đếm toàn hệ thống.
  const openSupportTickets = todo
    ? todo.supportOpen
    : await getCollection("support_tickets")
      .countDocuments({ status: { $in: TICKET_OPEN_STATUSES } }).catch(() => 0);

  return {
    scope: actor?.role === "admin" ? "all" : "system-aggregate",
    generatedAt: new Date().toISOString(),
    users: {
      total: accounts.total,
      byRole: accounts.byRole,
      otherRoles: accounts.otherRoles,
      newLast7Days,
      newLast30Days,
      newByRoleLast7Days: newByRole,
    },
    classes: {
      total: classes.length,
      active: classes.filter((c) => (c.status || "ACTIVE") === "ACTIVE").length,
      archived: classes.filter((c) => c.status === "ARCHIVED").length,
      topBySize: classSizes.slice(0, 6),
      studentsWithoutClass,
    },
    content: { lessons, lessonsPublished, lessonsDraft: Math.max(0, lessons - lessonsPublished) },
    today: {
      date: today,
      // `checkins` giữ tên cũ cho UI chưa cập nhật nhưng nay là điểm danh
      // LỚP thật (có mặt + đi muộn); điểm danh app nằm ở appCheckins.
      checkins: attendanceToday.attended,
      attendance: attendanceToday,
      appCheckins: appCheckinsToday,
      submissions: submissionsToday,
    },
    attention: { openSupportTickets, studentsWithoutClass },
    parentLinks: validLinks.length,
    parentLinksRaw: links.length,
    signups14d,
    definitions: METRIC_DEFINITIONS,
  };
}

/**
 * Tổng Xu & Tiến trình một nguồn (summarizeCoinProgress): admin/giáo viên
 * toàn hệ thống như trang CoinManagement hiện tại; phụ huynh CHỈ con đã
 * liên kết active. Đọc users.xp THÔ tại đây (không qua listUsers đã ghi đè
 * xp = tổng progress) để XP chuẩn khớp GET /auth/me.
 */
export async function getCoinProgressSummary(actor = null) {
  const [users, progress] = await Promise.all([
    getCollection("users").find({})
      .project({ id: 1, role: 1, coins: 1, stars: 1, xp: 1 })
      .toArray().catch(() => []),
    getCollection("userGameProgress").find({})
      .project({ userId: 1, gameId: 1, experience: 1, gamesPlayed: 1, questsCompleted: 1 })
      .toArray().catch(() => []),
  ]);
  if (actor?.role !== "parent") {
    return {
      scope: actor?.role === "admin" ? "all" : "system-aggregate",
      generatedAt: new Date().toISOString(),
      ...summarizeCoinProgress(users, progress),
    };
  }
  const childIds = new Set(await linkedStudentIds(actor.sub));
  const scopedUsers = users.filter((u) => childIds.has(String(u.id)));
  const scopedProgress = progress.filter((p) => childIds.has(String(p.userId)));
  return {
    scope: "own-children",
    generatedAt: new Date().toISOString(),
    ...summarizeCoinProgress(scopedUsers, scopedProgress),
  };
}

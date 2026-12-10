import { getCollection } from "../db.js";
import { createUser, findByUsername, signToken, getXp, resetPassword } from "./authService.js";
import { revokeAllForUser } from "./refreshTokenService.js";
import { getByUser as getProgressByUser } from "./gameProgressService.js";
import { getUserAllTaskStatus, getUserTaskProgress, STUDENT_TASK_SCOPES } from "./taskEngineService.js";
import { getStudentHeatmap } from "./heatmapService.js";
import { getClassById, getTeacherClasses, getClassStudents } from "./classService.js";
import * as friendService from "./friendService.js";
import * as blockService from "./blockService.js";

// ── Phụ huynh ↔ Học sinh ──────────────────────────────────────────────────
// Cơ chế liên kết bằng MÃ 6 SỐ (giống mã lớp / mã bài tập mà hệ thống đã dùng):
//   1. Học sinh (hoặc giáo viên của lớp / admin) tạo mã từ tài khoản của mình
//      — mã lưu ở `users.parentLinkCode` của HỌC SINH, tạo một lần dùng nhiều
//      lần (cả bố và mẹ cùng liên kết được), học sinh xem được ai đã liên kết
//      và gỡ liên kết bất cứ lúc nào.
//   2. Phụ huynh đăng ký tài khoản role `parent` rồi nhập mã → tạo bản ghi
//      trong collection `parentLinks` { parentId, studentId }.
// Quyền xem báo cáo được kiểm tra Ở BACKEND trên từng request: phụ huynh chỉ
// đọc được dữ liệu của studentId có bản ghi liên kết với mình — không có
// đường nào xem học sinh khác, kể cả khi sửa URL ở client.

const LINKS = "parentLinks";
const USERS = "users";

import { uid } from "../utils/id.js";

function linkCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

import { httpError } from "../utils/httpError.js";

// ── Mã liên kết ───────────────────────────────────────────────────────────

/** Lấy mã hiện tại của học sinh (chưa có → null, không tự tạo). */
export async function getLinkCode(studentId) {
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  return student.parentLinkCode || null;
}

/** Tạo mã mới cho học sinh (ghi đè mã cũ — mã cũ hết hiệu lực ngay). */
export async function generateLinkCode(studentId) {
  const col = getCollection(USERS);
  const student = await col.findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  if (student.role !== "student") throw httpError("Chỉ tài khoản học sinh mới có mã liên kết phụ huynh", 400);

  let code = linkCode();
  for (let i = 0; i < 10; i++) {
    const clash = await col.findOne({ parentLinkCode: code, id: { $ne: studentId } });
    if (!clash) break;
    code = linkCode();
  }
  await col.updateOne(
    { id: studentId },
    { $set: { parentLinkCode: code, parentLinkCodeAt: new Date().toISOString() } }
  );
  return code;
}

/** Tìm học sinh theo mã liên kết (không lộ thông tin gì thêm). */
async function findStudentByCode(code) {
  const clean = String(code || "").trim();
  if (!/^\d{6}$/.test(clean)) return null;
  const student = await getCollection(USERS).findOne({ parentLinkCode: clean });
  if (!student || student.role !== "student") return null;
  return student;
}

// ── Tài khoản phụ huynh ───────────────────────────────────────────────────

/**
 * Đăng ký tài khoản phụ huynh. Nếu kèm `linkCode` thì mã được kiểm tra TRƯỚC
 * khi tạo tài khoản (mã sai → báo lỗi ngay, không tạo tài khoản mồ côi) và
 * liên kết được tạo ngay sau khi tài khoản sinh ra.
 */
export async function registerParent({ username, email, password, name, linkCode: code }) {
  let student = null;
  if (code) {
    student = await findStudentByCode(code);
    if (!student) throw httpError("Mã liên kết không hợp lệ", 400);
  }
  const pub = await createUser({ username, email, password, name, role: "parent" });
  if (student) {
    await getCollection(LINKS).insertOne({
      id: uid("plink"),
      parentId: pub.id,
      studentId: student.id,
      createdAt: new Date().toISOString(),
    });
  }
  const full = await findByUsername(pub.username);
  return { token: signToken(full), user: pub, linkedStudentId: student?.id || null };
}

// ── Liên kết ──────────────────────────────────────────────────────────────

/** Phụ huynh nhập mã để gắn thêm một người con. */
export async function linkByCode(parentId, code) {
  const student = await findStudentByCode(code);
  if (!student) throw httpError("Mã liên kết không hợp lệ", 400);
  const col = getCollection(LINKS);
  const existing = await col.findOne({ parentId, studentId: student.id });
  if (existing) throw httpError("Bạn đã liên kết với học sinh này rồi", 409);
  const doc = {
    id: uid("plink"),
    parentId,
    studentId: student.id,
    createdAt: new Date().toISOString(),
  };
  await col.insertOne(doc);
  return studentSummary(student);
}

/** Gỡ liên kết — dùng chung cho phụ huynh (bỏ con) và học sinh (bỏ phụ huynh). */
export async function unlink(parentId, studentId) {
  const res = await getCollection(LINKS).deleteOne({ parentId, studentId });
  if (res.deletedCount === 0) throw httpError("Không tìm thấy liên kết", 404);
  return { ok: true };
}

/**
 * Gỡ liên kết + dọn cổng duyệt kết bạn: nếu sau khi gỡ, học sinh KHÔNG còn
 * phụ huynh liên kết nào thì tự động TẮT cờ duyệt kết bạn của con và THẢ
 * mọi lời mời đang bị giữ — tránh con bị khoá vĩnh viễn vì không còn ai
 * duyệt. Còn phụ huynh khác liên kết thì giữ nguyên (ai cũng duyệt được).
 * Trả về `released` (kết quả thả cổng) để route gửi thông báo tương ứng.
 */
export async function unlinkAndCleanup(parentId, studentId) {
  await unlink(parentId, studentId);
  let released = [];
  const remaining = await getCollection(LINKS).find({ studentId }).toArray();
  if (remaining.length === 0) {
    await getCollection(USERS).updateOne(
      { id: studentId },
      { $set: { friendApprovalRequired: false } }
    );
    released = await friendService.releaseHeldForStudent(studentId);
  }
  return { ok: true, released };
}

export async function isLinked(parentId, studentId) {
  const doc = await getCollection(LINKS).findOne({ parentId, studentId });
  return !!doc;
}

/**
 * Phụ huynh đặt lại mật khẩu cho CON ĐÃ LIÊN KẾT (con quên mật khẩu thì
 * hiện chỉ có quản trị mới đặt lại được). Điều kiện cứng giống mọi endpoint
 * báo cáo: phải có bản ghi liên kết thật trong `parentLinks` — chưa liên
 * kết → 403, không có ngoại lệ.
 * Mật khẩu mới đi qua `authService.resetPassword` (băm bcrypt, tối thiểu 6
 * ký tự, xóa generatedPassword) — cùng cơ chế quản trị đang dùng.
 * Sau khi đổi, thu hồi MỌI refresh token của con (cơ chế sẵn có
 * `revokeAllForUser`) để các thiết bị đang đăng nhập phải đăng nhập lại
 * bằng mật khẩu mới. Giới hạn còn lại: access token JWT đã cấp là stateless
 * nên vẫn hiệu lực tới khi tự hết hạn — hệ thống chưa có danh sách thu hồi
 * access token.
 */
export async function resetChildPassword(parentId, studentId, newPassword) {
  if (!(await isLinked(parentId, studentId))) {
    throw httpError("Bạn chưa liên kết với học sinh này", 403);
  }
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);
  if (student.role !== "student") throw httpError("Tài khoản này không phải là học sinh", 400);
  await resetPassword(studentId, newPassword);
  await revokeAllForUser(studentId).catch((e) => {
    console.error("[parents] Thu hồi phiên của học sinh sau đặt lại mật khẩu thất bại:", e.message);
  });
  return { ok: true };
}

// ── Duyệt kết bạn (đợt An toàn cho bé 2) ─────────────────────────────────
// Công tắc `users.friendApprovalRequired` nằm TRÊN HỌC SINH, mặc định TẮT.
// Chỉ phụ huynh ĐÃ LIÊN KẾT mới bật/tắt/duyệt được cho đúng con đó (403
// nếu chưa liên kết); học sinh không có đường nào tự đổi cờ này.
// Cơ chế giữ/thả lời mời nằm ở friendService (trường `gate` của friendships).

async function requireLinkedStudent(parentId, studentId) {
  if (!(await isLinked(parentId, studentId))) {
    throw httpError("Bạn chưa liên kết với học sinh này", 403);
  }
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student || student.role !== "student") throw httpError("Không tìm thấy học sinh", 404);
  return student;
}

/**
 * Bật/tắt công tắc duyệt kết bạn cho con.
 * TẮT công tắc → THẢ mọi lời mời đang bị giữ của con về luồng bình thường
 * (trả `released` để route gửi thông báo).
 */
export async function setFriendApproval(parentId, studentId, enabled) {
  await requireLinkedStudent(parentId, studentId);
  const flag = !!enabled;
  await getCollection(USERS).updateOne(
    { id: studentId },
    { $set: { friendApprovalRequired: flag } }
  );
  let released = [];
  if (!flag) released = await friendService.releaseHeldForStudent(studentId);
  return { friendApprovalRequired: flag, released };
}

/** Lời mời kết bạn đang chờ phụ huynh này duyệt cho con (cả 2 chiều). */
export async function listChildFriendRequests(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  return friendService.listParentPending(studentId);
}

/** Duyệt một lời mời đang giữ của con → cho qua cổng (xem friendService). */
export async function approveChildFriendRequest(parentId, studentId, requestId) {
  await requireLinkedStudent(parentId, studentId);
  return friendService.parentApproveRequest(studentId, requestId);
}

/** Từ chối một lời mời đang giữ của con → xoá lặng lẽ. */
export async function rejectChildFriendRequest(parentId, studentId, requestId) {
  await requireLinkedStudent(parentId, studentId);
  return friendService.parentRejectRequest(studentId, requestId);
}

// ── An toàn: phụ huynh xem người con đã chặn (CHỈ ĐỌC) ───────────────────
// Dữ liệu `userBlocks` có từ gói An toàn cho bé (blockService) nhưng trước
// đây chỉ học sinh tự xem được danh sách của mình. Phụ huynh ĐÃ LIÊN KẾT
// được xem con mình đã chặn ai (cùng điều kiện cứng requireLinkedStudent
// như mọi endpoint báo cáo — chưa liên kết → 403). Chỉ CHIẾU TỐI THIỂU
// id/username/name của người bị chặn (như usersDirectory) + thời điểm
// chặn; phụ huynh không bỏ chặn hộ được — bỏ chặn là thao tác của con.

/** Danh sách người mà CON đã chặn: [{ user: { id, username, name }, since }] */
export async function listChildBlockedUsers(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  const blocked = await blockService.listBlocked(studentId);
  return blocked.map((b) => ({
    user: { id: b.user.id, username: b.user.username, name: b.user.name },
    since: b.since,
  }));
}

// ── Tóm tắt hiển thị ──────────────────────────────────────────────────────

async function studentSummary(student) {
  if (!student) return null;
  let className = null;
  if (student.classId) {
    const cls = await getClassById(student.classId).catch(() => null);
    className = cls?.name || null;
  }
  return {
    id: student.id,
    username: student.username,
    name: student.name,
    classId: student.classId || null,
    className,
    friendApprovalRequired: !!student.friendApprovalRequired,
  };
}

function parentSummary(parent) {
  if (!parent) return null;
  return { id: parent.id, username: parent.username, name: parent.name };
}

/** Danh sách con của một phụ huynh. */
export async function listChildren(parentId) {
  const links = await getCollection(LINKS).find({ parentId }).sort({ createdAt: 1 }).toArray();
  const out = [];
  for (const link of links) {
    const student = await getCollection(USERS).findOne({ id: link.studentId });
    if (!student) continue;
    out.push({ ...(await studentSummary(student)), linkedAt: link.createdAt });
  }
  return out;
}

/** Danh sách phụ huynh đã liên kết với một học sinh (học sinh tự xem/gỡ). */
export async function listParentsOf(studentId) {
  const links = await getCollection(LINKS).find({ studentId }).sort({ createdAt: 1 }).toArray();
  const out = [];
  for (const link of links) {
    const parent = await getCollection(USERS).findOne({ id: link.parentId });
    if (!parent) continue;
    out.push({ ...parentSummary(parent), linkedAt: link.createdAt });
  }
  return out;
}

/**
 * Giáo viên có được tạo mã liên kết cho học sinh này không?
 * (giáo viên phải dạy lớp mà học sinh đang học; admin thì luôn được)
 */
export async function teacherCanManageStudent(teacher, studentId) {
  if (teacher.role === "admin") return true;
  if (teacher.role !== "teacher") return false;
  const classes = await getTeacherClasses(teacher.sub).catch(() => []);
  for (const cls of classes || []) {
    const students = await getClassStudents(cls.id).catch(() => []);
    if ((students || []).some((s) => s.id === studentId)) return true;
  }
  return false;
}

// ── Báo cáo học tập ───────────────────────────────────────────────────────

/**
 * Báo cáo của MỘT học sinh cho phụ huynh — CHỈ khi đã liên kết.
 * Gom từ đúng các nguồn mà các trang khác đang dùng (users.xp chuẩn, ví,
 * tiến độ game, kết quả đã chấm ở server, bài nộp, nhiệm vụ).
 */
export async function getChildReport(parentId, studentId) {
  if (!(await isLinked(parentId, studentId))) {
    throw httpError("Bạn chưa liên kết với học sinh này", 403);
  }
  const student = await getCollection(USERS).findOne({ id: studentId });
  if (!student) throw httpError("Không tìm thấy học sinh", 404);

  const [summary, xpInfo, progress, taskStatus] = await Promise.all([
    studentSummary(student),
    getXp(studentId).catch(() => ({ xp: 0, level: 1, xpIntoLevel: 0, xpPerLevel: 120 })),
    getProgressByUser(studentId).catch(() => []),
    getUserAllTaskStatus(studentId).catch(() => []),
  ]);

  // Tên game để báo cáo dễ đọc (bỏ qua game đã bị xóa).
  const gameIds = [...new Set(progress.map((p) => p.gameId).filter(Boolean))];
  const games = gameIds.length
    ? await getCollection("games").find({ id: { $in: gameIds } }).toArray()
    : [];
  const gameName = new Map(games.map((g) => [g.id, g.name || g.title || g.id]));

  const perGame = [...progress]
    .sort((a, b) => (b.gamesPlayed || 0) - (a.gamesPlayed || 0))
    .slice(0, 5)
    .map((p) => ({
      gameId: p.gameId,
      gameName: gameName.get(p.gameId) || p.gameId,
      gamesPlayed: p.gamesPlayed || 0,
      experience: p.experience || 0,
      lastPlayedAt: p.lastPlayedAt || null,
    }));

  const recentResults = await getCollection("results")
    .find({ userId: studentId })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();

  const recentSubs = await getCollection("submissions")
    .find({ studentId, status: "SUBMITTED" })
    .sort({ submittedAt: -1 })
    .limit(10)
    .toArray();
  const asgnIds = [...new Set(recentSubs.map((s) => s.assignmentId).filter(Boolean))];
  const asgns = asgnIds.length
    ? await getCollection("assignments").find({ id: { $in: asgnIds } }).toArray()
    : [];
  const asgnTitle = new Map(asgns.map((a) => [a.id, a.title]));

  // Đếm CÙNG tập nhiệm vụ học sinh nhìn thấy trên trang Nhiệm vụ
  // (STUDENT_TASK_SCOPES — 3 tab Hàng ngày/Hàng tuần/Tổng cộng).
  // getUserAllTaskStatus trả MỌI nhiệm vụ đang bật, gồm cả scope EVENT
  // không hề xuất hiện trên trang Nhiệm vụ → trước đây tổng số phía phụ
  // huynh (14 trên production) luôn lớn hơn tập học sinh thấy (tab mặc
  // định Hàng ngày là 10) dù tiến độ không sai. tasksCompleted/tasksClaimed
  // ở dưới lọc trên cùng tập `tasks` này nên tự khớp theo.
  const tasks = (Array.isArray(taskStatus) ? taskStatus : [])
    .filter((t) => STUDENT_TASK_SCOPES.includes(t.scope));

  return {
    student: {
      ...summary,
      coins: student.coins || 0,
      stars: student.stars || 0,
      xp: xpInfo.xp,
      level: xpInfo.level,
      xpIntoLevel: xpInfo.xpIntoLevel,
      xpPerLevel: xpInfo.xpPerLevel,
    },
    overview: {
      totalPlays: progress.reduce((s, p) => s + (p.gamesPlayed || 0), 0),
      gamesPlayed: progress.length,
      questsCompleted: progress.reduce((s, p) => s + (p.questsCompleted || 0), 0),
      tasksTotal: tasks.length,
      tasksCompleted: tasks.filter((t) => t.completed).length,
      tasksClaimed: tasks.filter((t) => t.claimed).length,
    },
    perGame,
    recentResults: recentResults.map((r) => ({
      id: r.id,
      gameId: r.gameId,
      gameName: gameName.get(r.gameId) || r.gameName || r.gameId,
      score: r.score ?? null,
      correctAnswers: r.correctAnswers ?? null,
      totalQuestions: r.totalQuestions ?? null,
      accuracy: r.accuracy ?? null,
      xpGained: r.xpGained || 0,
      createdAt: r.createdAt,
    })),
    recentSubmissions: recentSubs.map((s) => ({
      id: s.id,
      assignmentId: s.assignmentId,
      assignmentTitle: asgnTitle.get(s.assignmentId) || "Bài tập",
      score: s.score,
      correctCount: s.correctCount || 0,
      totalQuestions: s.totalQuestions || 0,
      submittedAt: s.submittedAt,
    })),
  };
}

// ── Trang phụ huynh style admin (Nguyên giao 2026-12-11) ─────────────────
// Bốn mục đọc dữ liệu CỦA CON đã liên kết: bản đồ nhiệt, lịch học tuần của
// lớp con, bài tập cô giáo đã giao, nhiệm vụ ngày. Mọi hàm đều qua
// requireLinkedStudent trước — chưa liên kết là 403, không lộ học sinh khác.

/** Bản đồ nhiệt điểm mù của riêng con (không gồm bạn cùng lớp). */
export async function getChildHeatmap(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  return getStudentHeatmap(studentId);
}

/** Lịch học tuần của lớp con đang học (chỉ đọc). Chưa vào lớp → entries rỗng. */
export async function getChildSchedule(parentId, studentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const classId = student.classId || null;
  if (!classId) return { class: null, entries: [] };
  const cls = await getClassById(classId).catch(() => null);
  const docs = await getCollection("scheduleEntries")
    .find({ scope: "class", classId })
    .toArray();
  const entries = docs
    .map((d) => ({
      id: d.id,
      title: d.title,
      subject: d.subject || null,
      weekday: d.weekday,
      startTime: d.startTime,
      endTime: d.endTime,
      note: d.note || null,
    }))
    .sort((a, b) => a.weekday - b.weekday || String(a.startTime).localeCompare(String(b.startTime)));
  return {
    class: cls ? { id: cls.id, name: cls.name, code: cls.code || "" } : { id: classId, name: null, code: "" },
    entries,
  };
}

/**
 * Bài tập cô giáo đã giao cho lớp của con (kể cả bài đích danh giao riêng
 * cho con), kèm trạng thái nộp + điểm của con. Bài đích danh giao cho học
 * sinh khác không hiện — cùng luật với danh sách bài tập phía học sinh.
 */
export async function getChildAssignments(parentId, studentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const classId = student.classId || null;
  if (!classId) return { class: null, assignments: [] };
  const cls = await getClassById(classId).catch(() => null);
  const docs = await getCollection("assignments")
    .find({ classId })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
  const visible = docs.filter(
    (a) => !a.targetStudentIds?.length || a.targetStudentIds.includes(studentId)
  );
  const ids = visible.map((a) => a.id);
  const subs = ids.length
    ? await getCollection("submissions")
        .find({ assignmentId: { $in: ids }, studentId })
        .sort({ submittedAt: -1 })
        .toArray()
    : [];
  const subByAssignment = new Map();
  for (const sub of subs) {
    const cur = subByAssignment.get(sub.assignmentId) || { attempts: 0, latest: null };
    cur.attempts += 1;
    if (!cur.latest && sub.status === "SUBMITTED") cur.latest = sub;
    subByAssignment.set(sub.assignmentId, cur);
  }
  const now = Date.now();
  const assignments = visible.map((a) => {
    const sub = subByAssignment.get(a.id);
    const latest = sub?.latest || null;
    return {
      id: a.id,
      title: a.title,
      description: a.description || "",
      subject: a.subject || null,
      status: a.status || "ACTIVE",
      isExam: !!a.isExam,
      deadline: a.deadline || null,
      overdue: !latest && a.deadline ? new Date(a.deadline).getTime() < now : false,
      questionCount: (a.questionIds || []).length,
      createdAt: a.createdAt || null,
      submission: latest
        ? {
            status: latest.status,
            score: latest.score ?? null,
            correctCount: latest.correctCount || 0,
            totalQuestions: latest.totalQuestions || 0,
            submittedAt: latest.submittedAt || null,
            attempts: sub.attempts,
          }
        : null,
    };
  });
  return {
    class: cls ? { id: cls.id, name: cls.name, code: cls.code || "" } : { id: classId, name: null, code: "" },
    assignments,
  };
}

/** Nhiệm vụ ngày của con — cùng tập + hình dạng học sinh thấy ở /tasks/me. */
export async function getChildDailyTasks(parentId, studentId) {
  await requireLinkedStudent(parentId, studentId);
  const tasks = await getUserTaskProgress(studentId, "DAILY");
  return {
    scope: "DAILY",
    tasks,
    completedCount: tasks.filter((t) => t.completed).length,
    totalCount: tasks.length,
  };
}

/**
 * Báo cáo tuần của con (Nguyên giao 2026-12-11): 7 ngày gần nhất so với
 * 7 ngày trước đó — ván game, độ chính xác, thời gian chơi, bài tập nộp,
 * nhiệm vụ đã nhận thưởng, hoạt động từng ngày, chủ đề mạnh/yếu nhất.
 * Toàn bộ từ dữ liệu thật (results/submissions/assignments/task progress).
 */
export async function getChildWeeklyReport(parentId, studentId) {
  const student = await requireLinkedStudent(parentId, studentId);
  const now = Date.now();
  const DAY = 24 * 3600 * 1000;
  const thisStart = new Date(now - 7 * DAY).toISOString();
  const prevStart = new Date(now - 14 * DAY).toISOString();

  const [results, subs, heatmap] = await Promise.all([
    getCollection("results").find({ userId: studentId, createdAt: { $gte: prevStart } }).toArray(),
    getCollection("submissions").find({ studentId, status: "SUBMITTED", submittedAt: { $gte: prevStart } }).toArray(),
    getStudentHeatmap(studentId).catch(() => null),
  ]);
  const taskProgress = await getCollection("user_task_progress")
    .find({ userId: studentId, claimedAt: { $gte: prevStart } })
    .toArray()
    .catch(() => []);

  const summarize = (fromIso, toIso) => {
    const inWindow = (iso) => iso && iso >= fromIso && (!toIso || iso < toIso);
    const rs = results.filter((r) => inWindow(r.createdAt));
    const ss = subs.filter((s) => inWindow(s.submittedAt));
    const correct = rs.reduce((sum, r) => sum + (Number(r.correctAnswers) || 0), 0);
    const total = rs.reduce((sum, r) => sum + (Number(r.totalQuestions) || 0), 0);
    return {
      plays: rs.length,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : null,
      playMinutes: Math.round(rs.reduce((sum, r) => sum + (Number(r.completionTime) || 0), 0) / 60),
      xpGained: rs.reduce((sum, r) => sum + (Number(r.xpGained) || 0), 0),
      assignmentsSubmitted: ss.length,
      avgScore: ss.length
        ? Math.round(ss.reduce((sum, s) => sum + (Number(s.score) || 0), 0) / ss.length)
        : null,
      tasksClaimed: taskProgress.filter((t) => inWindow(t.claimedAt)).length,
    };
  };

  // Bài tập tới hạn trong tuần này (lớp của con) + đã nộp hay chưa.
  let assignmentsDue = 0;
  let assignmentsDone = 0;
  if (student.classId) {
    const due = await getCollection("assignments")
      .find({ classId: student.classId, deadline: { $gte: thisStart, $lte: new Date(now).toISOString() } })
      .toArray();
    const visible = due.filter(
      (a) => !a.targetStudentIds?.length || a.targetStudentIds.includes(studentId)
    );
    assignmentsDue = visible.length;
    if (visible.length) {
      const doneSubs = await getCollection("submissions")
        .find({ studentId, status: "SUBMITTED", assignmentId: { $in: visible.map((a) => a.id) } })
        .toArray();
      assignmentsDone = new Set(doneSubs.map((s) => s.assignmentId)).size;
    }
  }

  // Hoạt động từng ngày trong 7 ngày gần nhất (ngày theo giờ Việt Nam).
  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const vn = new Date(now - i * DAY + 7 * 3600 * 1000);
    const dayKey = vn.toISOString().slice(0, 10);
    const dayResults = results.filter((r) => {
      if (!r.createdAt) return false;
      const rvn = new Date(new Date(r.createdAt).getTime() + 7 * 3600 * 1000);
      return rvn.toISOString().slice(0, 10) === dayKey;
    });
    daily.push({
      date: dayKey,
      plays: dayResults.length,
      playMinutes: Math.round(dayResults.reduce((sum, r) => sum + (Number(r.completionTime) || 0), 0) / 60),
    });
  }

  const cells = (heatmap?.cells || []).filter((c) => c.studentId === studentId && c.answered > 0);
  const topicLabel = new Map((heatmap?.topics || []).map((t) => [t.key, t.label]));
  const byAccuracy = [...cells].sort((a, b) => a.accuracy - b.accuracy);
  const weakest = byAccuracy.slice(0, 3).map((c) => ({
    label: topicLabel.get(c.topicKey) || c.topicKey,
    accuracy: c.accuracy,
    answered: c.answered,
    level: c.level,
  }));
  const strongest = byAccuracy.slice(-3).reverse().map((c) => ({
    label: topicLabel.get(c.topicKey) || c.topicKey,
    accuracy: c.accuracy,
    answered: c.answered,
    level: c.level,
  }));

  return {
    student: await studentSummary(student),
    range: { from: thisStart, to: new Date(now).toISOString() },
    thisWeek: { ...summarize(thisStart, null), assignmentsDue, assignmentsDone },
    prevWeek: summarize(prevStart, thisStart),
    daily,
    weakest,
    strongest,
  };
}

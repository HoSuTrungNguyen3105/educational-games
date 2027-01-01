import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";

/**
 * rankService — điểm rank theo lớp (Nguyên giao 20/12/2026).
 *
 * Công thức:
 *   - Game học tập (server chấm thật, có câu hỏi): điểm = độ chính xác
 *     0–100; thắng (chính xác ≥ 50%) cộng thêm 20 và tính 1 trận thắng.
 *     Trần 200 điểm rank từ game mỗi ngày (giờ Việt Nam) chống farm.
 *     Game thư giãn/offline không câu hỏi hoặc ván không được server chấm:
 *     0 điểm rank (không tin điểm client tự khai).
 *   - Bài giao: điểm rank = điểm bài (0–100); bài kiểm tra (isExam) nhân 2.
 *     Nộp lại chỉ cộng phần chênh lệch cao hơn lần tốt nhất trước đó của
 *     cùng bài — không farm bằng cách nộp đi nộp lại.
 *
 * Lưu trữ: sổ cái `rank_point_ledger` từng lần cộng (chống trùng theo
 * source+refId) + tổng denormalized trên `users`
 * (rankPoints/rankGamePoints/rankExamPoints/rankWins).
 * Dữ liệu cũ: backfill lười một lần từ `results` + `submissions` theo đúng
 * công thức trên (cờ rankBackfilledAt trên user, chạy lại không cộng trùng).
 */

export const RANK_GAME_DAILY_CAP = 200;
export const RANK_WIN_BONUS = 20;
export const RANK_WIN_ACCURACY = 50;

export function calcGameRank({ verified, accuracy = 0, totalQuestions = 0 } = {}) {
  if (!verified || !totalQuestions) return { points: 0, win: false };
  const acc = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  const win = acc >= RANK_WIN_ACCURACY;
  return { points: acc + (win ? RANK_WIN_BONUS : 0), win };
}

export function calcExamRank({ score = 0, isExam = false } = {}) {
  const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  return s * (isExam ? 2 : 1);
}

/** Ngày theo giờ Việt Nam (YYYY-MM-DD) để tính trần ngày. */
export function vietnamDayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

const ledger = () => getCollection("rank_point_ledger");
const users = () => getCollection("users");

async function applyTotals(userId, { source, points, win }) {
  const inc = { rankPoints: points };
  if (source === "game") inc.rankGamePoints = points;
  if (source === "exam") inc.rankExamPoints = points;
  if (win) inc.rankWins = 1;
  await users().updateOne({ id: userId }, { $inc: inc });
}

/**
 * Cộng điểm rank một lần. Trả { awarded, win, capped }.
 * refId là khoá chống trùng (result id / submission id).
 */
export async function awardRank({ userId, classId = null, source, refId, points, win = false, score = null }) {
  const wanted = Math.max(0, Math.round(Number(points) || 0));
  if (!userId || !refId || (wanted <= 0 && !win)) return { awarded: 0, win: false, capped: false };
  const existing = await ledger().findOne({ source, refId });
  if (existing) return { awarded: 0, win: false, capped: false, replayed: true };

  let awarded = wanted;
  let capped = false;
  const dayKey = vietnamDayKey();
  if (source === "game" && awarded > 0) {
    const todayRows = await ledger()
      .find({ userId, source: "game", dayKey })
      .project({ points: 1 })
      .toArray();
    const usedToday = todayRows.reduce((sum, r) => sum + (r.points || 0), 0);
    awarded = Math.min(awarded, Math.max(0, RANK_GAME_DAILY_CAP - usedToday));
    capped = awarded < wanted;
  }

  await ledger().insertOne({
    id: uid("rank"),
    userId,
    classId: classId || null,
    source,
    refId,
    points: awarded,
    score,
    win: !!win,
    dayKey,
    createdAt: new Date().toISOString(),
  });
  await applyTotals(userId, { source, points: awarded, win });
  return { awarded, win: !!win, capped };
}

/** Điểm rank bài giao: chỉ cộng chênh lệch so với lần tốt nhất trước. */
export async function awardExamRank({ userId, classId = null, assignmentId, submissionId, score, isExam }) {
  const full = calcExamRank({ score, isExam });
  if (full <= 0) return { awarded: 0, capped: false };
  const prevRows = await ledger()
    .find({ userId, source: "exam", assignmentId })
    .project({ points: 1 })
    .toArray();
  const prevBest = prevRows.reduce((sum, r) => sum + (r.points || 0), 0);
  const delta = full - prevBest;
  if (delta <= 0) return { awarded: 0, capped: false };
  const res = await awardRank({
    userId, classId, source: "exam", refId: submissionId, points: delta, score,
  });
  if (res.awarded > 0) {
    await ledger().updateOne({ source: "exam", refId: submissionId }, { $set: { assignmentId } });
  }
  return res;
}

/**
 * Backfill điểm khởi tạo từ lịch sử chơi/nộp bài cũ, đúng 1 lần/user.
 * Ván game cũ tính theo ngày của ván (trần 200/ngày), bài giao lấy điểm
 * tốt nhất mỗi bài. Ledger refId trùng với đường cộng trực tiếp nên
 * không cộng đôi.
 */
export async function ensureRankBackfill(user) {
  if (!user?.id || user.rankBackfilledAt) return user;
  const claimed = await users().updateOne(
    { id: user.id, rankBackfilledAt: { $exists: false } },
    { $set: { rankBackfilledAt: new Date().toISOString() } },
  );
  if (!claimed.matchedCount) return users().findOne({ id: user.id });

  const [results, submissions] = await Promise.all([
    getCollection("results")
      .find({ userId: user.id, verified: true, source: { $ne: "assignment" } })
      .sort({ createdAt: 1 })
      .toArray()
      .catch(() => []),
    getCollection("submissions")
      .find({ studentId: user.id, status: "SUBMITTED" })
      .toArray()
      .catch(() => []),
  ]);

  const entries = [];
  const usedByDay = new Map();
  for (const r of results) {
    const { points, win } = calcGameRank({
      verified: true, accuracy: r.accuracy, totalQuestions: r.totalQuestions,
    });
    if (points <= 0 && !win) continue;
    const dayKey = vietnamDayKey(new Date(r.createdAt || Date.now()));
    const used = usedByDay.get(dayKey) || 0;
    const awarded = Math.min(points, Math.max(0, RANK_GAME_DAILY_CAP - used));
    usedByDay.set(dayKey, used + awarded);
    entries.push({
      id: uid("rank"), userId: user.id, classId: user.classId || null,
      source: "game", refId: r.id, points: awarded, score: r.accuracy ?? null,
      win, dayKey, backfilled: true, createdAt: r.createdAt || new Date().toISOString(),
    });
  }

  const bestByAssignment = new Map();
  for (const s of submissions) {
    const prev = bestByAssignment.get(s.assignmentId);
    if (!prev || (s.score || 0) > (prev.score || 0)) bestByAssignment.set(s.assignmentId, s);
  }
  const assignmentIds = [...bestByAssignment.keys()];
  const assignments = assignmentIds.length
    ? await getCollection("assignments").find({ id: { $in: assignmentIds } }).toArray().catch(() => [])
    : [];
  const examById = new Map(assignments.map((a) => [a.id, !!a.isExam]));
  for (const [assignmentId, s] of bestByAssignment) {
    const points = calcExamRank({ score: s.score, isExam: examById.get(assignmentId) });
    if (points <= 0) continue;
    entries.push({
      id: uid("rank"), userId: user.id, classId: user.classId || null,
      source: "exam", refId: s.id, assignmentId, points, score: s.score ?? null,
      win: false, dayKey: vietnamDayKey(new Date(s.submittedAt || Date.now())),
      backfilled: true, createdAt: s.submittedAt || new Date().toISOString(),
    });
  }

  // Chỉ chèn entry chưa có trong ledger (phòng khi đã cộng trực tiếp).
  const existingRefs = new Set(
    (await ledger().find({ userId: user.id }).project({ source: 1, refId: 1 }).toArray())
      .map((r) => `${r.source}:${r.refId}`),
  );
  const fresh = entries.filter((e) => !existingRefs.has(`${e.source}:${e.refId}`));
  if (fresh.length) await ledger().insertMany(fresh);

  // Tổng = toàn bộ ledger của user (kể cả phần đã cộng trực tiếp trước đó).
  const all = await ledger().find({ userId: user.id }).toArray();
  const totals = { rankPoints: 0, rankGamePoints: 0, rankExamPoints: 0, rankWins: 0 };
  for (const r of all) {
    totals.rankPoints += r.points || 0;
    if (r.source === "game") totals.rankGamePoints += r.points || 0;
    if (r.source === "exam") totals.rankExamPoints += r.points || 0;
    if (r.win) totals.rankWins += 1;
  }
  await users().updateOne({ id: user.id }, { $set: totals });
  return { ...user, ...totals, rankBackfilledAt: new Date().toISOString() };
}

function publicRankRow(u, rank) {
  return {
    rank,
    id: u.id,
    name: u.name || u.username || "Học sinh",
    username: u.username || "",
    avatarLoadout: u.avatarLoadout || null,
    rankPoints: u.rankPoints || 0,
    rankGamePoints: u.rankGamePoints || 0,
    rankExamPoints: u.rankExamPoints || 0,
    rankWins: u.rankWins || 0,
  };
}

async function classStudents(classId) {
  const docs = await users()
    .find({ classId, role: "student" })
    .project({
      id: 1, name: 1, username: 1, classId: 1, avatarLoadout: 1,
      rankPoints: 1, rankGamePoints: 1, rankExamPoints: 1, rankWins: 1, rankBackfilledAt: 1,
    })
    .toArray();
  const filled = [];
  for (const doc of docs) filled.push(await ensureRankBackfill(doc));
  filled.sort((a, b) =>
    (b.rankPoints || 0) - (a.rankPoints || 0)
    || (b.rankWins || 0) - (a.rankWins || 0)
    || String(a.name || "").localeCompare(String(b.name || ""), "vi"));
  return filled;
}

/** Hạng hiện tại của 1 học sinh trong lớp mình (null nếu chưa có lớp). */
export async function getClassRankOf(userId) {
  const user = await users().findOne({ id: userId });
  if (!user?.classId) return null;
  const students = await classStudents(user.classId);
  const idx = students.findIndex((s) => s.id === userId);
  if (idx < 0) return null;
  return {
    classRank: idx + 1,
    classSize: students.length,
    rankTotal: students[idx].rankPoints || 0,
  };
}

/**
 * Bảng xếp hạng lớp. Học sinh: lớp của mình. Giáo viên: lớp mình phụ
 * trách (?classId=). Admin: bất kỳ lớp. Chưa có lớp → classId null, rỗng.
 */
export async function getClassLeaderboard(requester, classIdParam) {
  const me = await users().findOne({ id: requester.sub });
  if (!me) throw Object.assign(new Error("Không tìm thấy người dùng"), { status: 404 });

  let classId = classIdParam || me.classId || null;
  if (me.role === "student") {
    classId = me.classId || null;
  } else if (me.role === "teacher") {
    if (!classId) throw Object.assign(new Error("Thiếu classId"), { status: 400 });
    const mapping = await getCollection("teacher_classes")
      .findOne({ teacherId: me.id, classId });
    if (!mapping) throw Object.assign(new Error("Bạn không phụ trách lớp này"), { status: 403 });
  } else if (me.role !== "admin") {
    throw Object.assign(new Error("Không có quyền xem xếp hạng lớp"), { status: 403 });
  }

  if (!classId) return { classId: null, className: null, students: [], me: null };
  const cls = await getCollection("classes").findOne({ id: classId });
  const students = await classStudents(classId);
  const rows = students.map((u, i) => publicRankRow(u, i + 1));
  const myRow = rows.find((r) => r.id === me.id) || null;
  return { classId, className: cls?.name || null, students: rows, me: myRow };
}

/** Tuần VN (thứ Hai–Chủ nhật) chứa date: { weekKey, startDay, endDay }. */
export function vietnamWeekRange(date = new Date()) {
  const dayKey = vietnamDayKey(date);
  const d = new Date(`${dayKey}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7;
  const mon = new Date(d.getTime() - dow * 86400000);
  const sun = new Date(mon.getTime() + 6 * 86400000);
  const fmt = (x) => x.toISOString().slice(0, 10);
  return { weekKey: fmt(mon), startDay: fmt(mon), endDay: fmt(sun) };
}

/** Xếp hạng theo tuần từ sổ cái rank (tự reset mỗi thứ Hai, giờ VN). */
export async function getWeeklyLeaderboard(limit = 50) {
  const { weekKey, startDay, endDay } = vietnamWeekRange();
  const rows = await ledger()
    .find({ dayKey: { $gte: startDay, $lte: endDay } })
    .project({ userId: 1, points: 1, win: 1, source: 1 })
    .toArray();
  const byUser = new Map();
  for (const r of rows) {
    const cur = byUser.get(r.userId) || { weeklyPoints: 0, weeklyWins: 0, gamePoints: 0, examPoints: 0 };
    cur.weeklyPoints += r.points || 0;
    if (r.win) cur.weeklyWins += 1;
    if (r.source === "game") cur.gamePoints += r.points || 0;
    if (r.source === "exam") cur.examPoints += r.points || 0;
    byUser.set(r.userId, cur);
  }
  const ids = [...byUser.keys()];
  const docs = ids.length
    ? await users().find({ id: { $in: ids }, role: "student" })
      .project({ id: 1, name: 1, username: 1, avatarLoadout: 1, coins: 1 }).toArray()
    : [];
  const students = docs
    .map((u) => ({ ...u, ...byUser.get(u.id) }))
    .sort((a, b) => b.weeklyPoints - a.weeklyPoints || b.weeklyWins - a.weeklyWins
      || String(a.name || "").localeCompare(String(b.name || ""), "vi"))
    .slice(0, Math.max(1, Math.min(100, limit)))
    .map((u, i) => ({
      rank: i + 1, id: u.id, name: u.name || u.username || "Học sinh",
      username: u.username || "", avatarLoadout: u.avatarLoadout || null,
      coins: u.coins || 0, weeklyPoints: u.weeklyPoints, weeklyWins: u.weeklyWins,
      gamePoints: u.gamePoints, examPoints: u.examPoints,
    }));
  return { weekKey, startDay, endDay, students };
}

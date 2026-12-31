import { getCollection } from "../db.js";
import {
  METRIC_DEFINITIONS, countGames, summarizeResults, getOverview as getMetricsOverview,
} from "./metricsService.js";

/**
 * statsService — số liệu cho Dashboard giáo viên.
 *
 * Nguồn số liệu được chọn theo "cái nào có mốc thời gian thật":
 *   · task_events        → có createdAt (GAME_PLAYED, ANSWER_CORRECT, ...) → chuỗi NGÀY
 *   · dailyTaskProgress  → có date (YYYY-MM-DD)  → học sinh hoạt động trong ngày
 *   · submissions        → có startedAt/submittedAt → tiến độ giao đề
 *   · results            → điểm/số câu đúng/độ chính xác, nhưng các bản dữ liệu cũ
 *                          KHÔNG có createdAt → chỉ dùng cho số liệu toàn thời gian,
 *                          không dựng biểu đồ ngày từ bảng này
 *
 * Định nghĩa đếm dùng chung nằm ở metricsService: totals/top/môn/tuần chỉ
 * tính ván ĐÃ CHẤM (results.verified) như Phân tích AI; chuỗi ngày là sự
 * kiện GAME_PLAYED (gồm coop/offline) nên nhãn riêng "sự kiện chơi".
 * `meta.definitions` + `meta.warnings` nói rõ nguồn/cửa sổ để UI hiển thị.
 */

const DEFAULT_DAYS = 14;
const MIN_DAYS = 7;
const MAX_DAYS = 180;
const LEGACY_DAYS = 7;

/** Lớp học ở Việt Nam: một "ngày" phải tính theo UTC+7 dù server chạy UTC. */
const TZ_OFFSET_MS = 7 * 60 * 60 * 1000;

const pad = (n) => String(n).padStart(2, "0");

/** "2026-10-22" cho một mốc thời gian (Date | ISO string | null) theo ngày VN. */
function dayKey(value) {
  if (!value) return null;
  const t = new Date(value instanceof Date ? value.getTime() : new Date(String(value)).getTime() + TZ_OFFSET_MS);
  if (Number.isNaN(t.getTime())) return null;
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Mốc "nửa đêm hôm nay theo ngày VN" rồi dịch thêm `offset` ngày. */
function localDay(offset = 0) {
  const now = new Date(Date.now() + TZ_OFFSET_MS);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset));
}

/** Dãy ngày liên tiếp: [{date:'2026-10-09', label:'9/10', weekday:4, day:1, month:10}] */
function buildDays(startOffset, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = localDay(startOffset + i);
    const weekday = t.getUTCDay();
    out.push({
      date: t.toISOString().slice(0, 10),
      label: `${t.getUTCDate()}/${t.getUTCMonth() + 1}`,
      weekday,
      weekLabel: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][weekday],
      monthLabel: `${t.getUTCMonth() + 1}/${t.getUTCFullYear()}`,
    });
  }
  return out;
}

const indexByDate = (days) => new Map(days.map((d, i) => [d.date, i]));
const zeros = (n) => Array.from({ length: n }, () => 0);

/** Tỷ lệ thay đổi so với kỳ trước; kỳ trước = 0 → không bịa % tăng trưởng. */
function delta(cur, prev) {
  const diff = cur - prev;
  if (prev === 0) return { diff, pct: null, trend: cur > 0 ? "new" : "flat" };
  const pct = Math.round((diff / prev) * 1000) / 10;
  return { diff, pct, trend: pct > 0 ? "up" : pct < 0 ? "down" : "flat" };
}

const round1 = (n) => Math.round(n * 10) / 10;
const avg = (list) => (list.length ? list.reduce((s, n) => s + n, 0) / list.length : null);

/** Nhãn tiếng Việt của từng loại sự kiện — API dịch sẵn để UI không tự chế. */
const EVENT_LABELS = {
  GAME_PLAYED: "Chơi game",
  QUESTION_ANSWERED: "Trả lời câu hỏi",
  ANSWER_CORRECT: "Trả lời đúng",
  GAME_WON: "Thắng ván",
  XP_EARNED: "Nhận XP",
  LOGIN: "Đăng nhập",
  SPIN: "Quay bánh xe",
  SPIN_WHEEL: "Quay bánh xe",
  REMINDER_CREATED: "Tạo nhắc nhở",
  ASSIGNMENT: "Giao đề",
  DEADLINE_REMINDER: "Nhắc hạn nộp",
};
const eventLabel = (type) => EVENT_LABELS[type]
  || String(type).toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/**
 * tra thông tin trò chơi theo nhiều kiểu id (_id ObjectId, id "game-001", code).
 *
 * `gameSessions`/`userGameProgress` được dùng làm nguồn tên bổ sung vì trò chơi
 * bị gỡ vẫn còn dấu vết trong hai bảng này — nếu không, biểu đồ "top trò chơi"
 * sẽ in ra một chuỗi ObjectId đen đặc mà giáo viên không đọc được gì.
 */
function gameResolver(games, sessions, progress) {
  const by = new Map();
  const put = (keys, info) => {
    for (const k of keys.filter(Boolean)) {
      const key = String(k);
      if (!by.has(key)) by.set(key, info);
    }
  };
  // orphan = phiếu kết quả còn đó nhưng game không còn trong kho quản trị:
  // tên lấy từ session/progress chỉ để đọc được, UI phải gắn nhãn "đã gỡ"
  // và không mở Kết quả/Phát cho id không còn tồn tại.
  for (const g of games) put([g._id?.toString(), g.id, g.code], { id: String(g._id?.toString() || g.id), name: g.name, code: g.code || null, status: g.status || null, subject: g.subject || null, orphan: false });
  for (const s of sessions) if (s.gameName) put([s.gameId], { id: String(s.gameId), name: s.gameName, code: s.gameCode || null, status: null, subject: null, orphan: true });
  for (const p of progress) if (p.gameName) put([p.gameId], { id: String(p.gameId), name: p.gameName, code: null, status: null, subject: null, orphan: true });
  return (gameId) => {
    if (gameId == null) return null;
    return by.get(String(gameId)) || { id: String(gameId), name: `Trò chơi đã gỡ · ${String(gameId).slice(0, 8)}`, code: null, status: null, subject: null, orphan: true };
  };
}

export const STATS_SCOPES = {
  library: ["meta.days","meta.window","meta.generatedAt","meta.warnings","totals.games","totals.published","totals.drafts","totals.archived","totals.plays","totals.playsAllResults","totals.unverifiedResults","totals.players","totals.avgScore","totals.avgAccuracy","totals.avgTime","activity","topGames","subjects","attention"],
};
export function pickStatsFields(data, fields, scope) {
  const wanted = fields ? String(fields).split(",").map(x=>x.trim()).filter(Boolean) : STATS_SCOPES[scope];
  if (!wanted?.length) return data;
  const out = {};
  for (const path of wanted) {
    const parts = path.split("."); let src=data, dst=out, ok=true;
    for (let i=0;i<parts.length;i++) {
      if (src==null || !(parts[i] in Object(src))) { ok=false; break; }
      if (i===parts.length-1) dst[parts[i]]=src[parts[i]];
      else { dst[parts[i]] ??= {}; dst=dst[parts[i]]; src=src[parts[i]]; }
    }
    if (!ok) continue;
  }
  return out;
}
export async function getStats({ days = DEFAULT_DAYS, fields, scope } = {}) {
  const span = Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(Number(days)) || DEFAULT_DAYS));

  const cur = buildDays(-(span - 1), span);
  const prev = buildDays(-(span * 2 - 1), span);
  const curIdx = indexByDate(cur);
  const prevIdx = indexByDate(prev);
  const since = prev[0].date;
  /** Mốc chặn phía dưới truy vấn sự kiện (trừ thừa 1 ngày để không rơi mất dữ liệu lệch múi giờ). */
  const sinceIso = localDay(-(span * 2)).toISOString();

  const [games, results, students, events, dailies, assignments, submissions, sessions, progress] = await Promise.all([
    getCollection("games").find({}).toArray(),
    getCollection("results").find({}).toArray(),
    getCollection("users").find({ role: "student" }).toArray(),
    getCollection("task_events").aggregate([
      // createdAt đang lưu dạng ISO string; so sánh $gte với string cũng ăn cả bản
      // lưu kiểu Date (Mongo xếp Date sau String), nên cửa sổ ngày lọc lại bằng JS.
      { $match: { createdAt: { $gte: sinceIso } } },
      { $project: { _id: 0, type: 1, userId: 1, gameId: 1, createdAt: 1 } },
      { $sort: { createdAt: 1 } },
      { $limit: 20000 },
    ]).toArray(),
    getCollection("dailyTaskProgress").aggregate([
      { $match: { date: { $gte: since } } },
      { $project: { _id: 0, date: 1, userId: 1 } },
    ]).toArray(),
    getCollection("assignments").find({}).toArray(),
    getCollection("submissions").find({}).toArray(),
    getCollection("gameSessions").aggregate([
      { $match: { gameName: { $exists: true, $ne: null } } },
      { $project: { _id: 0, gameId: 1, gameName: 1, gameCode: 1 } },
      { $limit: 500 },
    ]).toArray(),
    getCollection("userGameProgress").aggregate([
      { $match: { gameName: { $exists: true, $ne: null } } },
      { $project: { _id: 0, gameId: 1, gameName: 1 } },
      { $limit: 500 },
    ]).toArray(),
  ]);

  const resolveGame = gameResolver(games, sessions, progress);
  const eventsIn = events.filter((e) => dayKey(e.createdAt) !== null);

  // ── totals theo định nghĩa dùng chung (metricsService) ──
  const gameCounts = countGames(games);
  const resultSummary = summarizeResults(results);
  const verifiedResults = resultSummary.verified;
  const totals = {
    games: gameCounts.total,
    published: gameCounts.published,
    drafts: gameCounts.drafts,
    archived: gameCounts.other,
    // `plays` = ván đã chấm toàn thời gian (khớp Phân tích AI/Kho trò chơi);
    // tổng phiếu thô giữ ở playsAllResults để không mất dấu dữ liệu cũ.
    plays: resultSummary.verifiedPlays,
    playsAllResults: resultSummary.allResults,
    unverifiedResults: resultSummary.unverifiedResults,
    // Sự kiện chơi trong HAI cửa sổ đang so sánh (không phải toàn thời gian).
    playEvents: eventsIn.filter((e) => e.type === "GAME_PLAYED").length,
    students: students.length,
    players: resultSummary.players,
    avgScore: resultSummary.avgScore,
    avgAccuracy: resultSummary.avgAccuracy,
    avgTime: verifiedResults.some((r) => r.completionTime) ? Math.round(avg(verifiedResults.filter((r) => r.completionTime).map((r) => r.completionTime))) : 0,
    assignments: assignments.length,
  };

  // activity: ván ĐÃ CHẤM 7 ngày lịch gần nhất gồm hôm nay (Kho trò chơi
  // cộng chuỗi này thành "ván đã chấm / 7 ngày"); phiếu thiếu ngày bị loại.
  const legacyDays = buildDays(-(LEGACY_DAYS - 1), LEGACY_DAYS);
  const legacyIdx = indexByDate(legacyDays);
  const legacyCounts = zeros(LEGACY_DAYS);
  verifiedResults.forEach((r) => {
    const k = dayKey(r.createdAt);
    if (k && legacyIdx.has(k)) legacyCounts[legacyIdx.get(k)] += 1;
  });
  const activity = legacyDays.map((d, i) => ({ date: d.date, count: legacyCounts[i] }));

  // ── chuỗi theo ngày (nguồn có createdAt/date) ──
  const plays = zeros(span);
  const prevPlays = zeros(span);
  const byType = new Map();
  const perDayUsers = cur.map(() => new Set());
  const curUsers = new Set();
  const prevUsers = new Set();

  const typeBuckets = (type) => {
    if (!byType.has(type)) byType.set(type, { cur: zeros(span), prev: zeros(span) });
    return byType.get(type);
  };

  for (const e of eventsIn) {
    const k = dayKey(e.createdAt);
    if (!k || k < since) continue;
    const t = typeBuckets(e.type);
    if (curIdx.has(k)) {
      const i = curIdx.get(k);
      t.cur[i] += 1;
      if (e.type === "GAME_PLAYED") plays[i] += 1;
      if (e.userId) { perDayUsers[i].add(e.userId); curUsers.add(e.userId); }
    } else if (prevIdx.has(k)) {
      t.prev[prevIdx.get(k)] += 1;
      if (e.type === "GAME_PLAYED") prevPlays[prevIdx.get(k)] += 1;
      if (e.userId) prevUsers.add(e.userId);
    }
  }
  for (const d of dailies) {
    // Tiến độ nhiệm vụ ngày cũng là dấu vết "hôm đó em có vào lớp": tính vào
    // Học sinh hoạt động của cả hai cửa sổ, nếu không KPI và biểu đồ ngày sẽ
    // lệch nhau (KPI đếm riêng sự kiện, biểu đồ đếm cả nhiệm vụ).
    if (curIdx.has(d.date) && d.userId) {
      const i = curIdx.get(d.date);
      perDayUsers[i].add(d.userId);
      curUsers.add(d.userId);
    } else if (prevIdx.has(d.date) && d.userId) {
      prevUsers.add(d.userId);
    }
  }
  const activeStudents = perDayUsers.map((s) => s.size);

  const eventTypes = [...byType.entries()]
    .map(([type, v]) => ({ type, total: v.cur.reduce((s, n) => s + n, 0), cur: v.cur, prev: v.prev }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // ── giao đề: nộp / chấm trong cửa sổ ──
  const subWindow = submissions.filter((s) => {
    if (s.status !== "SUBMITTED") return false;
    const k = dayKey(s.submittedAt);
    return k && curIdx.has(k);
  });
  const recentAssignments = assignments
    .slice()
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .slice(0, 6);
  const assignmentSeries = recentAssignments.map((a) => {
    const subs = submissions.filter((s) => String(s.assignmentId) === String(a.id || a._id));
    const submitted = subs.filter((s) => s.status === "SUBMITTED");
    // Bài giao được máy chủ chấm ngay khi nộp: đã nộp + có điểm số = đã chấm
    // (kể cả điểm 0); IN_PROGRESS chưa phải bài đã nộp.
    const graded = submitted.filter((s) => typeof s.score === "number");
    return {
      id: a.id || a._id,
      title: a.title || a.name || "Giao đề",
      submitted: submitted.length,
      graded: graded.length,
      avgScore: graded.length ? Math.round(avg(graded.map((s) => s.score || 0))) : 0,
    };
  });

  // ── theo môn (số trò chơi + lượt chơi + độ chính xác TB) ──
  const keyOf = (g) => String(g._id?.toString() || g.id);
  // Ván đã chấm theo trò (toàn thời gian) — cùng định nghĩa với thẻ game
  // ở Kho trò chơi (playersCount đếm lại từ results.verified) và Phân
  // tích AI. Sự kiện GAME_PLAYED không trộn vào đây nữa: nó chỉ là tín
  // hiệu hoạt động theo ngày, trộn max hai nguồn làm số không giải thích được.
  const playsByGame = new Map();
  const gameInfoByKey = new Map();
  for (const r of verifiedResults) {
    // Phiếu giao đề/bài kiểm tra không có gameId vẫn là ván đã chấm:
    // gom vào một nhóm đọc được thay vì biến mất khỏi top/môn trong khi
    // totals/topPlayers vẫn đếm (gốc mâu thuẫn dashboard).
    const g = resolveGame(r.gameId) || {
      id: "__assignment__", name: "Bài kiểm tra / giao đề", code: null,
      status: null, subject: r.subject || null, orphan: true,
    };
    gameInfoByKey.set(g.id, g);
    playsByGame.set(g.id, (playsByGame.get(g.id) || 0) + 1);
  }

  const subjectAgg = new Map();
  for (const g of games) {
    const name = g.subject || "Chưa phân môn";
    const s = subjectAgg.get(name) || { name, games: 0, published: 0, plays: 0, acc: [], score: [] };
    s.games += 1;
    if (g.status === "published") s.published += 1;
    s.plays += playsByGame.get(keyOf(g)) || 0;
    subjectAgg.set(name, s);
  }
  // Phiếu kết quả của trò chơi đã gỡ → không biết thuộc môn nào, nên để trống
  // thay vì gán nhầm vào một môn; histogram độ chính xác vẫn tính đủ mọi phiếu.
  let unmatchedResults = 0;
  for (const r of verifiedResults) {
    // Result của bài kiểm tra theo template không có gameId → không gán môn nào.
    const g = resolveGame(r.gameId);
    const subjectName = (g && g.subject) || r.subject || "Chưa phân môn";
    let s = subjectAgg.get(subjectName);
    if (!s) {
      s = { name: subjectName, games: 0, published: 0, plays: 0, acc: [], score: [] };
      subjectAgg.set(subjectName, s);
    }
    if (!g || g.orphan) { unmatchedResults += 1; s.plays += 1; }
    if (typeof r.accuracy === "number") s.acc.push(r.accuracy);
    if (typeof r.score === "number") s.score.push(r.score);
  }
  const subjects = [...subjectAgg.values()]
    .map((s) => ({
      name: s.name,
      count: s.games,
      published: s.published,
      plays: s.plays,
      avgAccuracy: s.acc.length ? Math.round(avg(s.acc)) : null,
      avgScore: s.score.length ? Math.round(avg(s.score)) : null,
    }))
    .sort((a, b) => b.count - a.count || b.plays - a.plays);

  // ── phân bố độ chính xác ──
  const BANDS = [
    { label: "< 50%", test: (a) => a < 50 },
    { label: "50–69%", test: (a) => a >= 50 && a < 70 },
    { label: "70–84%", test: (a) => a >= 70 && a < 85 },
    { label: "85–99%", test: (a) => a >= 85 && a < 100 },
    { label: "100%", test: (a) => a >= 100 },
  ];
  const accuracyBands = BANDS.map((b) => ({ label: b.label, count: verifiedResults.filter((r) => typeof r.accuracy === "number" && b.test(r.accuracy)).length }));

  // ── top trò chơi được chơi nhiều ──
  const topGames = [...playsByGame.entries()]
    .map(([key, count]) => ({ ...(gameInfoByKey.get(key) || resolveGame(key)), playedCount: count }))
    .filter((g) => g.playedCount > 0)
    .sort((a, b) => b.playedCount - a.playedCount);

  // ── nhịp trong tuần: ngày nào lớp cũng chơi, ngày nào im ắng ──
  const weekdayTotals = zeros(7);
  const weekdayDays = zeros(7);
  cur.forEach((d, i) => { weekdayDays[d.weekday] += 1; weekdayTotals[d.weekday] += plays[i]; });
  const weekday = [1, 2, 3, 4, 5, 6, 0].map((w) => ({
    weekday: w,
    label: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][w],
    avg: weekdayDays[w] ? round1(weekdayTotals[w] / weekdayDays[w]) : 0,
  }));

  const nameById = new Map();
  students.forEach((u) => {
    const name = u.name || u.fullName || u.username || u.displayName || null;
    for (const id of [u.id, u._id]) if (id) nameById.set(String(id), name);
  });
  const byPlayer = new Map();
  verifiedResults.forEach((r) => {
    const key = String(r.userId || r.playerId || r.playerName || "Ẩn danh");
    const realName = nameById.get(String(r.userId || r.playerId)) || r.playerName || r.userName || "Ẩn danh";
    const p = byPlayer.get(key) || { name: realName, games: 0, score: 0, correct: 0, total: 0 };
    p.games += 1;
    p.score += r.score || 0;
    p.correct += r.correctAnswers || 0;
    p.total += r.totalQuestions || 0;
    if (realName && p.name === "Ẩn danh") p.name = realName;
    byPlayer.set(key, p);
  });
  const topPlayers = [...byPlayer.values()]
    .map((p) => ({ ...p, accuracy: p.total ? Math.round((p.correct / p.total) * 100) : 0 }))
    .sort((a, b) => b.score - a.score || b.games - a.games)
    .slice(0, 5)
    .map(({ name, games, score, accuracy }) => ({ name, games, score, accuracy }));

  const neverPlayed = games
    .filter((g) => g.status === "published" && !playsByGame.has(keyOf(g)))
    .map((g) => ({ id: g._id?.toString(), name: g.name, code: g.code }))
    .slice(0, 5);
  const drafts = games.filter((g) => g.status === "draft").map((g) => ({ id: g._id?.toString(), name: g.name })).slice(0, 5);

  const curPlaysTotal = plays.reduce((s, n) => s + n, 0);
  const prevPlaysTotal = prevPlays.reduce((s, n) => s + n, 0);
  const subPrev = submissions.filter((s) => { if (s.status !== "SUBMITTED") return false; const k = dayKey(s.submittedAt); return k && prevIdx.has(k); });

  /**
   * So sánh chỉ theo cửa sổ ngày. Kết quả cũ thiếu createdAt → không so được,
   * thà trả `trend:'none'` (UI ẩn mũi tên) còn hơn vẽ % tăng trưởng bịa.
   */
  const accWindow = (idx) => {
    const list = verifiedResults.filter((r) => { const k = dayKey(r.createdAt); return k && idx.has(k); });
    return { n: list.length, value: list.length ? Math.round(avg(list.map((r) => r.accuracy || 0))) : null };
  };
  const accCur = accWindow(curIdx);
  const accPrev = accWindow(prevIdx);
  const noChange = { diff: 0, pct: null, trend: "none" };

  const kpis = [
    { key: "plays", label: "Sự kiện chơi", value: curPlaysTotal, unit: "", change: delta(curPlaysTotal, prevPlaysTotal), hint: `${span} ngày · GAME_PLAYED, gồm coop/offline` },
    { key: "activeStudents", label: "Học sinh hoạt động", value: curUsers.size, unit: "", change: delta(curUsers.size, prevUsers.size), hint: `nhiều nhất 1 ngày: ${Math.max(0, ...activeStudents)} bạn` },
    {
      key: "avgAccuracy",
      label: "Độ chính xác TB",
      value: accCur.n ? accCur.value : totals.avgAccuracy,
      unit: "%",
      change: accCur.n && accPrev.n ? delta(accCur.value, accPrev.value) : noChange,
      hint: accCur.n ? `TB từng ván · ${accCur.n} ván đã chấm có ngày` : "toàn thời gian · ván đã chấm",
    },
    { key: "published", label: "Trò chơi đã xuất bản", value: totals.published, unit: "", change: noChange, hint: `${totals.games} trò chơi trong kho quản trị` },
    { key: "submissions", label: "Bài đã nộp", value: subWindow.length, unit: "", change: delta(subWindow.length, subPrev.length), hint: `${span} ngày · chỉ bài SUBMITTED` },
    { key: "avgTime", label: "Thời gian hoàn thành TB", value: totals.avgTime, unit: "s", change: noChange, hint: "toàn thời gian · ván đã chấm" },
  ];

  const resultsUndated = verifiedResults.filter((r) => !dayKey(r.createdAt)).length;
  const warnings = [];
  if (resultsUndated > 0) {
    warnings.push(`${resultsUndated}/${verifiedResults.length} ván đã chấm chưa có mốc thời gian nên chỉ tính vào số toàn thời gian, không lên biểu đồ ngày.`);
  }
  if (unmatchedResults > 0) {
    warnings.push(`${unmatchedResults} ván đã chấm gắn với trò chơi không còn trong kho nên chưa phân được môn.`);
  }
  if (curPlaysTotal === 0) warnings.push("Chưa có sự kiện chơi game nào trong cửa sổ ngày đang xem.");
  if (events.length >= 20000) warnings.push("Sự kiện hoạt động chạm trần 20.000 bản ghi trong hai cửa sổ so sánh — biểu đồ ngày có thể thiếu phần cũ nhất.");

  const full = {
    meta: {
      days: span,
      window: { from: cur[0].date, to: cur[cur.length - 1].date },
      previousWindow: { from: prev[0].date, to: prev[prev.length - 1].date },
      generatedAt: new Date().toISOString(),
      definitions: METRIC_DEFINITIONS,
      sources: {
        games: games.length,
        results: verifiedResults.length,
        resultsAll: results.length,
        resultsUndated,
        resultsUnmatched: unmatchedResults,
        taskEvents: eventsIn.length,
        dailyTaskProgress: dailies.length,
        submissions: submissions.filter((x) => x.status === "SUBMITTED").length,
        assignments: assignments.length,
      },
      warnings,
    },
    totals,
    kpis,
    activity,
    series: {
      days: cur.map((d) => ({ date: d.date, label: d.label, weekLabel: d.weekLabel })),
      plays,
      activeStudents,
      events: eventTypes.map((t) => ({ type: t.type, label: eventLabel(t.type), total: t.total, values: t.cur, previous: t.prev })),
      weekday,
      subjects: {
        labels: subjects.map((s) => s.name),
        counts: subjects.map((s) => s.count),
        published: subjects.map((s) => s.published),
        plays: subjects.map((s) => s.plays),
        // null = môn này chưa có phiếu kết quả nào — biểu đồ bỏ trống cột chứ không vẽ cột 0%
        accuracies: subjects.map((s) => s.avgAccuracy),
      },
      status: {
        labels: ["Đã xuất bản", "Bản nháp", "Khác"],
        values: [totals.published, totals.drafts, totals.archived],
      },
      accuracyBands,
      topGames: {
        labels: topGames.slice(0, 8).map((g) => (g.orphan && !/đã gỡ/i.test(g.name) ? `${g.name} (đã gỡ)` : g.name)),
        values: topGames.slice(0, 8).map((g) => g.playedCount),
        ids: topGames.slice(0, 8).map((g) => g.id),
        orphans: topGames.slice(0, 8).map((g) => Boolean(g.orphan)),
      },
      assignments: {
        labels: assignmentSeries.map((a) => a.title),
        submitted: assignmentSeries.map((a) => a.submitted),
        graded: assignmentSeries.map((a) => a.graded),
        avgScores: assignmentSeries.map((a) => a.avgScore),
      },
    },
    topPlayers,
    topGames: topGames.slice(0, 5).map(({ id, name, code, status, playedCount, orphan }) => ({ id, name, code, status, playedCount, orphan: Boolean(orphan) })),
    subjects: subjects.map(({ name, count }) => ({ name, count })),
    attention: { drafts, neverPlayed },
  };
  return pickStatsFields(full, fields, scope);
}

/**
 * Thống kê tổng quan theo phạm vi tài khoản — uỷ quyền metricsService
 * (một nguồn định nghĩa với badge menu/Sổ liên lạc; phụ huynh chỉ nhận
 * số liệu của con đã liên kết, không nhận tổng hệ thống).
 */
export async function getOverview(actor = null) {
  return getMetricsOverview(actor);
}

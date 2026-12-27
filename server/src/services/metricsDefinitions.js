
/**
 * metricsDefinitions — MỘT nguồn định nghĩa số liệu (thuần, không DB;
 * metricsService lo phần truy vấn theo phạm vi tài khoản) cho Tổng quan, Kho trò
 * chơi, Phân tích AI, Sổ liên lạc và badge việc cần làm ở menu quản trị.
 *
 * Quy ước chốt ở đây (UI chỉ hiển thị lại, không tự chế định nghĩa):
 *  · "Trò chơi" = document trong collection `games` (kho quản trị), KHÔNG
 *    gồm game offline có sẵn trong manifest của client.
 *  · "Đã xuất bản" = status === "published" (games/lessons như nhau).
 *  · "Ván đã chấm" (lượt chơi chuẩn để so giữa các trang) = phiếu
 *    `results` có verified === true, toàn thời gian trừ khi ghi cửa sổ.
 *    Sự kiện task_events GAME_PLAYED là tín hiệu hoạt động (gồm coop/
 *    offline/ván chưa chấm) — chỉ dùng cho biểu đồ nhịp ngày, nhãn riêng.
 *  · "Bài đã nộp" = submissions status === "SUBMITTED".
 *  · "Điểm danh lớp" = collection `attendance` (present/late/absent);
 *    dailyCheckin là điểm danh trong app, đếm riêng, không gọi lẫn.
 *  · "Liên kết phụ huynh" = cặp (phụ huynh, học sinh) duy nhất, status
 *    active (thiếu status = active như dữ liệu cũ), hai đầu còn tồn tại
 *    đúng vai trò; bản paused/trùng/mồ côi không tính.
 *  · "Ticket chờ xử lý" = status open/processing/pending (chưa done/closed).
 *  · Mọi "hôm nay / 7 ngày / 14 ngày" tính theo ngày lịch Asia/Ho_Chi_Minh,
 *    gồm hôm nay, không tính mốc tương lai.
 *
 * Phạm vi: admin = toàn hệ thống; giáo viên = số liệu hệ thống dạng tổng
 * hợp ở Tổng quan/Phân tích AI (như trước) nhưng đơn/ticket ở badge chỉ
 * lớp mình phụ trách / ticket được gán; phụ huynh = CHỈ con đã liên kết
 * active, không bao giờ nhận tổng số hệ thống.
 */

export const METRIC_DEFINITIONS = {
  games: "Trò chơi trong kho quản trị (collection games), không gồm game offline có sẵn.",
  published: "status = published.",
  verifiedPlays: "Ván đã được máy chủ chấm (results.verified = true), toàn thời gian nếu không ghi cửa sổ.",
  playEvents: "Sự kiện GAME_PLAYED trong cửa sổ ngày (gồm coop/offline/ván chưa chấm) — tín hiệu hoạt động, có thể lệch số ván đã chấm.",
  weeklyVerifiedPlays: "Ván đã chấm trong 7 ngày lịch gần nhất gồm hôm nay (giờ Việt Nam); phiếu cũ thiếu ngày không tính.",
  accounts: "Tài khoản trong collection users; tổng gồm cả vai trò tuỳ chỉnh/không rõ vai trò.",
  classSize: "Sĩ số lớp = học sinh ghi danh (role student, chưa bị xoá) có classId trỏ tới lớp đó; học sinh bị khoá tạm (suspendedAt) vẫn tính vì vẫn thuộc lớp và còn hiện trong danh sách lớp để giáo viên quản lý/mở khoá.",
  studentsWithoutClass: "Học sinh ghi danh chưa có lớp dùng được: classId trống, trỏ tới lớp không còn tồn tại, hoặc trỏ tới lớp đã lưu trữ (ARCHIVED).",
  parentLinks: "Cặp phụ huynh–học sinh duy nhất đang active và còn tồn tại đúng vai trò.",
  lessons: "Bài học trong collection lessons; tổng gồm cả bản nháp.",
  attendanceToday: "Học sinh có mặt/đi muộn trong sổ điểm danh lớp hôm nay (giờ Việt Nam).",
  appCheckinsToday: "Học sinh bấm điểm danh trong app hôm nay (dailyCheckin) — khác sổ điểm danh lớp.",
  submissionsToday: "Bài giao đã nộp (SUBMITTED) trong hôm nay (giờ Việt Nam).",
  leavePending: "Đơn xin nghỉ đang chờ duyệt trong phạm vi của tài khoản.",
  supportOpen: "Ticket hỗ trợ chưa xong (open/processing/pending) trong phạm vi của tài khoản.",
  notificationsUnread: "Thông báo chưa đọc của chính tài khoản đang đăng nhập.",
  aiAccuracy: "Tỷ lệ câu đúng chung = tổng câu đúng / tổng câu đã ra, từ ván đã chấm toàn thời gian.",
  dashboardAccuracy: "Trung bình độ chính xác của từng ván đã chấm trong cửa sổ ngày đang xem.",
  walletCoins: "Số dư xu trong ví tài khoản (users.coins) — cùng nguồn GET /auth/me/wallet; không cộng xu ghi trong save từng game.",
  walletStars: "Số dư sao trong ví tài khoản (users.stars) — cùng nguồn GET /auth/me/wallet.",
  totalXp: "XP chuẩn của một tài khoản = max(tổng experience mọi bản ghi userGameProgress gồm sổ XP server thưởng, users.xp cũ) như GET /auth/me; cấp = floor(XP/120)+1.",
  progressRecords: "Bản ghi tiến trình game thật trong userGameProgress, không tính bản ghi sổ XP __xp_ledger__.",
  progressPlays: "Tổng gamesPlayed trên bản ghi tiến trình game thật (không tính sổ XP); khác ván đã chấm results.verified ở Dashboard.",
};

export const XP_LEDGER_GAME_ID = "__xp_ledger__";
export const XP_PER_LEVEL = 120;
export const levelFromXp = (xp) => Math.floor(Math.max(0, Number(xp) || 0) / XP_PER_LEVEL) + 1;

const TZ_OFFSET_MS = 7 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, "0");

/** Ngày lịch VN (YYYY-MM-DD) của một mốc thời gian; sai/thiếu → null. */
export function vnDayKey(value) {
  if (value == null || value === "") return null;
  const ms = value instanceof Date ? value.getTime() : new Date(String(value)).getTime();
  if (!Number.isFinite(ms)) return null;
  const t = new Date(ms + TZ_OFFSET_MS);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Mốc nửa đêm VN của ngày chứa `now`, dịch thêm `offset` ngày (trả Date UTC). */
export function vnDayStart(offset = 0, now = new Date()) {
  const vn = new Date(now.getTime() + TZ_OFFSET_MS);
  return new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() + offset) - TZ_OFFSET_MS);
}

export function vnDayKeyOffset(offset = 0, now = new Date()) {
  return vnDayKey(vnDayStart(offset, now));
}

/** Đếm games theo trạng thái chuẩn. */
export function countGames(games = []) {
  const published = games.filter((g) => g?.status === "published").length;
  const drafts = games.filter((g) => g?.status === "draft").length;
  return { total: games.length, published, drafts, other: games.length - published - drafts };
}

/** Đếm tài khoản theo vai trò gốc + phần còn lại để tổng luôn khớp. */
export function countAccounts(users = []) {
  const byRole = { student: 0, teacher: 0, parent: 0, admin: 0 };
  let otherRoles = 0;
  for (const u of users) {
    if (Object.prototype.hasOwnProperty.call(byRole, u?.role)) byRole[u.role] += 1;
    else otherRoles += 1;
  }
  return { total: users.length, byRole, otherRoles };
}

export const userKeys = (u) => [u?.id, u?._id].filter((v) => v != null && String(v) !== "").map(String);

/**
 * MỘT định nghĩa "học sinh ghi danh" cho mọi sĩ số (Quản lý lớp, Học sinh
 * của lớp, Tổng quan, Điểm danh chưa xếp lớp, Công cụ lớp học):
 * role === "student" và chưa bị xoá. Collection users hiện KHÔNG có field
 * status/deleted (xoá tài khoản là xoá cứng, thùng rác nằm ở collection
 * riêng) nên các cờ deletedAt/isDeleted/status="deleted" chỉ là phòng thủ
 * cho dữ liệu cũ nếu sau này có xoá mềm. `suspendedAt` (khoá tạm) KHÔNG
 * loại khỏi sĩ số: em đó vẫn thuộc lớp, vẫn hiện trong roster để giáo
 * viên điểm danh/đổi lớp/mở khoá — loại khỏi số đếm mà roster vẫn hiện
 * sẽ làm sĩ số lệch danh sách, đúng lỗi cần tránh.
 */
export function isEnrolledStudent(u) {
  if (u?.role !== "student") return false;
  if (u.deletedAt || u.isDeleted) return false;
  if (String(u.status || "").trim().toLowerCase() === "deleted") return false;
  return true;
}

/** Lớp dùng được để xếp học sinh/đếm sĩ số hệ thống: chưa lưu trữ. */
export function isUsableClass(c) {
  return (c?.status || "ACTIVE") !== "ARCHIVED";
}

/**
 * Đếm sĩ số theo lớp + học sinh chưa có lớp dùng được, từ cùng một tập
 * users/classes. `sizeByClass` đếm roster thật của TỪNG lớp kể cả lớp
 * ARCHIVED (trang chi tiết lớp lưu trữ vẫn hiện đúng danh sách của nó),
 * còn `studentsWithoutClass` chỉ xét lớp dùng được — nên tổng sĩ số các
 * lớp chưa lưu trữ + studentsWithoutClass = tổng học sinh ghi danh.
 */
export function countClassSizes(users = [], classes = []) {
  const usableClassIds = new Set(classes.filter(isUsableClass).map((c) => String(c.id)));
  const sizeByClass = new Map();
  let studentsWithoutClass = 0;
  let enrolledStudents = 0;
  for (const u of users) {
    if (!isEnrolledStudent(u)) continue;
    enrolledStudents += 1;
    if (u.classId) sizeByClass.set(String(u.classId), (sizeByClass.get(String(u.classId)) || 0) + 1);
    if (!u.classId || !usableClassIds.has(String(u.classId))) studentsWithoutClass += 1;
  }
  return { sizeByClass, studentsWithoutClass, enrolledStudents };
}

/**
 * Liên kết phụ huynh–học sinh HỢP LỆ: active (thiếu status = active),
 * khử trùng theo cặp tài khoản thật (id/_id là một), bỏ bản mồ côi và
 * bản nối sai vai trò. Trả danh sách cặp {parentId, studentId} đã chuẩn hoá
 * về users.id để nơi gọi lọc tiếp theo phạm vi.
 */
export function validParentLinks(users = [], links = []) {
  const byKey = new Map();
  for (const u of users) for (const k of userKeys(u)) byKey.set(k, u);
  const seen = new Set();
  const out = [];
  for (const link of links) {
    const status = String(link?.status || "active").trim().toLowerCase();
    if (status !== "active") continue;
    const parent = byKey.get(String(link?.parentId ?? ""));
    const student = byKey.get(String(link?.studentId ?? ""));
    if (!parent || parent.role !== "parent" || !student || student.role !== "student") continue;
    const key = `${parent.id}:${student.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ parentId: String(parent.id), studentId: String(student.id) });
  }
  return out;
}

/** Tóm tắt phiếu kết quả theo định nghĩa ván đã chấm dùng chung. */
export function summarizeResults(results = []) {
  const verified = results.filter((r) => r?.verified === true);
  const players = new Set(
    verified.map((r) => r.userId ?? r.playerId).filter((v) => v != null && String(v) !== "").map(String),
  );
  const acc = verified.filter((r) => typeof r.accuracy === "number");
  const scores = verified.filter((r) => typeof r.score === "number");
  return {
    verified,
    verifiedPlays: verified.length,
    allResults: results.length,
    unverifiedResults: results.length - verified.length,
    players: players.size,
    avgAccuracy: acc.length ? Math.round(acc.reduce((s, r) => s + r.accuracy, 0) / acc.length) : 0,
    avgScore: scores.length ? Math.round(scores.reduce((s, r) => s + r.score, 0) / scores.length) : 0,
  };
}

/** Bài đã nộp thật (SUBMITTED) trong [fromMs, toMs) theo submittedAt. */
export function countSubmissionsInWindow(submissions = [], fromMs, toMs) {
  return submissions.filter((s) => {
    if (s?.status !== "SUBMITTED") return false;
    const t = new Date(s.submittedAt || "").getTime();
    return Number.isFinite(t) && t >= fromMs && t < toMs;
  }).length;
}

/** Điểm danh lớp của một ngày: đếm học sinh duy nhất theo trạng thái. */
export function summarizeAttendance(records = [], date) {
  const byStatus = { present: new Set(), late: new Set(), absent: new Set() };
  for (const r of records) {
    if (r?.date !== date || !byStatus[r.status] || r.userId == null) continue;
    byStatus[r.status].add(String(r.userId));
  }
  const present = byStatus.present.size;
  const late = byStatus.late.size;
  const absent = byStatus.absent.size;
  return { date, present, late, absent, attended: present + late, recorded: present + late + absent };
}

/** Ticket còn chờ xử lý (chưa done/closed) — supportService dùng lại. */
export const TICKET_OPEN_STATUSES = ["open", "processing", "pending"];

const nonNegative = (v) => Math.max(0, Number(v) || 0);

/**
 * MỘT nguồn số Xu & Tiến trình cho CoinManagement/metrics/ví:
 *  · xu/sao CHỈ từ ví tài khoản users.coins/users.stars (GET /auth/me/wallet),
 *    không cộng xu nằm trong save/gameState từng game;
 *  · XP chuẩn = max(tổng experience userGameProgress GỒM sổ XP, users.xp cũ)
 *    đúng GET /auth/me — danh sách người dùng trước đây chỉ cộng progress nên
 *    tài khoản còn XP cũ hiện thấp hơn Hồ sơ;
 *  · bản ghi/lượt chơi/nhiệm vụ chỉ tính game thật, loại sổ __xp_ledger__;
 *  · progress của userId không còn tài khoản đếm riêng orphan* để UI gắn
 *    nhãn "đã xoá" thay vì in id thô, và không cộng XP của họ vào tổng XP
 *    tài khoản hiện còn (vẫn đếm bản ghi/lượt chơi thật của hệ thống).
 * `byUser` khoá theo users.id để UI tra XP/cấp/xu/sao của từng dòng.
 */
export function summarizeCoinProgress(users = [], progress = []) {
  const userByKey = new Map();
  for (const u of users) for (const k of userKeys(u)) userByKey.set(k, u);

  const xpProgressByUser = new Map();
  let progressRecords = 0;
  let totalGamesPlayed = 0;
  let totalQuestsCompleted = 0;
  let ledgerRecords = 0;
  let ledgerXp = 0;
  let orphanProgressRecords = 0;
  const orphanUserIds = new Set();

  for (const p of progress) {
    const owner = userByKey.get(String(p?.userId ?? ""));
    const xp = nonNegative(p?.experience);
    if (owner) {
      const key = String(owner.id);
      xpProgressByUser.set(key, (xpProgressByUser.get(key) || 0) + xp);
    }
    if (p?.gameId === XP_LEDGER_GAME_ID) {
      ledgerRecords += 1;
      ledgerXp += xp;
      continue;
    }
    progressRecords += 1;
    totalGamesPlayed += nonNegative(p?.gamesPlayed);
    totalQuestsCompleted += nonNegative(p?.questsCompleted);
    if (!owner) {
      orphanProgressRecords += 1;
      if (p?.userId != null && String(p.userId) !== "") orphanUserIds.add(String(p.userId));
    }
  }

  const byUser = {};
  let totalCoins = 0;
  let totalStars = 0;
  let totalXp = 0;
  for (const u of users) {
    const coins = nonNegative(u?.coins);
    const stars = nonNegative(u?.stars);
    const xp = Math.max(xpProgressByUser.get(String(u.id)) || 0, nonNegative(u?.xp));
    totalCoins += coins;
    totalStars += stars;
    totalXp += xp;
    byUser[String(u.id)] = { coins, stars, xp, level: levelFromXp(xp) };
  }

  return {
    users: users.length,
    totalCoins,
    totalStars,
    totalXp,
    progressRecords,
    totalGamesPlayed,
    totalQuestsCompleted,
    ledgerRecords,
    ledgerXp,
    orphanProgressRecords,
    orphanUsers: orphanUserIds.size,
    byUser,
    definitions: {
      walletCoins: METRIC_DEFINITIONS.walletCoins,
      walletStars: METRIC_DEFINITIONS.walletStars,
      totalXp: METRIC_DEFINITIONS.totalXp,
      progressRecords: METRIC_DEFINITIONS.progressRecords,
      progressPlays: METRIC_DEFINITIONS.progressPlays,
    },
  };
}

/**
 * Tiến độ nộp của MỘT bài giao — một định nghĩa dùng cho danh sách +
 * trang chi tiết: mẫu số là học sinh ghi danh hiện còn trong lớp, bài
 * đích danh chỉ tính targetStudentIds còn trong lớp; tử số là SỐ HỌC SINH
 * có ít nhất một bài SUBMITTED (làm nhiều lượt không nhân %); IN_PROGRESS
 * chưa tính. Lớp không còn tồn tại → classMissing, mẫu số 0, % = null
 * (UI hiện "—" thay vì bịa 0%).
 */
export function assignmentProgress(assignment, { students = [], submissions = [], classes = [], now = Date.now() } = {}) {
  const cls = classes.find((c) => String(c.id) === String(assignment?.classId));
  const roster = students.filter(
    (u) => isEnrolledStudent(u) && String(u.classId) === String(assignment?.classId),
  );
  const targets = assignment?.targetStudentIds?.length
    ? roster.filter((u) => assignment.targetStudentIds.includes(u.id))
    : roster;
  const targetIds = new Set(targets.map((u) => String(u.id)));
  const submitted = submissions.filter(
    (sub) => String(sub.assignmentId) === String(assignment?.id) && sub.status === "SUBMITTED",
  );
  const submittedStudentIds = new Set(
    submitted.map((sub) => String(sub.studentId)).filter((id) => targetIds.has(id)),
  );
  const deadlineMs = assignment?.deadline ? new Date(assignment.deadline).getTime() : NaN;
  const dueState = !Number.isFinite(deadlineMs)
    ? "no-deadline"
    : assignment?.status !== "ACTIVE"
      ? "closed"
      : deadlineMs < now
        ? "overdue"
        : deadlineMs - now <= 48 * 3600 * 1000
          ? "due-soon"
          : "open";
  return {
    className: cls?.name || null,
    classMissing: !cls,
    targetCount: targets.length,
    submittedStudents: submittedStudentIds.size,
    submittedPercent: targets.length
      ? Math.round((submittedStudentIds.size / targets.length) * 100)
      : null,
    submissionCount: submitted.length,
    dueState,
  };
}

export const STUDENT_ALERT_DEFAULTS = {
  inactiveDays: 7,
  overdueMin: 2,
  dropPoints: 20,
  minAnswered: 10,
};

/**
 * Ngưỡng cảnh báo giáo viên chỉnh được qua query, luôn kẹp về khoảng an
 * toàn; giá trị rác/thiếu → mặc định. Trả kèm trong response để UI ghi
 * đúng tiêu chí đang áp thay vì chữ cứng lệch số thật.
 */
export function normalizeStudentAlertThresholds(input = {}) {
  const pick = (key, min, max) => {
    const n = Math.round(Number(input?.[key]));
    return Number.isFinite(n) && n > 0
      ? Math.min(max, Math.max(min, n))
      : STUDENT_ALERT_DEFAULTS[key];
  };
  return {
    inactiveDays: pick("inactiveDays", 1, 90),
    overdueMin: pick("overdueMin", 1, 20),
    dropPoints: pick("dropPoints", 1, 100),
    minAnswered: pick("minAnswered", 1, 200),
  };
}

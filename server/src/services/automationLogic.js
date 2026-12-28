// services/automationLogic.js
//
// Logic THUẦN của tự động hoá đợt 1 (nhắc sắp hạn / báo quá hạn / báo cáo
// tuần / webhook n8n): mặc định + khoảng kẹp cấu hình, phân loại hạn bài,
// khoá chống trùng (dedupeKey), quyết định cooldown, mốc giờ báo cáo tuần
// (giờ Việt Nam) và ký HMAC cho webhook.
//
// Cố ý KHÔNG import DB/config (chỉ node:crypto cho HMAC) để:
//   - systemConfigService dùng chung mặc định/khoảng kẹp khi whitelist
//     cấu hình `automation.*` mà không tạo vòng import;
//   - harness scripts/check-automation.mjs kiểm chứng độc lập, không cần DB.
import { createHmac } from "node:crypto";

/** Các loại automation chạy được qua runAutomation / POST /run/:kind. */
export const AUTOMATION_KINDS = ["deadline", "overdue", "weekly-report"];

/** Tên gọi tắt admin/cron có thể gửi — chuẩn hoá về kind chính thức. */
const KIND_ALIASES = {
  deadline: "deadline",
  "due-soon": "deadline",
  duesoon: "deadline",
  overdue: "overdue",
  weekly: "weekly-report",
  "weekly-report": "weekly-report",
  weeklyreport: "weekly-report",
};

export function normalizeAutomationKind(value) {
  return KIND_ALIASES[String(value || "").trim().toLowerCase()] || null;
}

/**
 * Mặc định nhánh `automation` trong system_config (ngoài n8nUrl có từ trước).
 * Ba công tắc nghiệp vụ mặc định BẬT để giữ nguyên hành vi cũ (nhắc phụ
 * huynh sắp hạn + báo cáo tuần vốn đang chạy; nhắc học sinh sắp hạn cũng
 * vậy) — admin tắt ở Cài đặt là scheduler ngừng gửi loại đó.
 * weeklyReportDay: 0 = Chủ nhật … 6 = Thứ Bảy (giờ Việt Nam).
 */
export const AUTOMATION_DEFAULTS = {
  deadlineEnabled: true,
  overdueEnabled: true,
  weeklyReportEnabled: true,
  weeklyReportDay: 0,
  weeklyReportHour: 19,
  dueSoonHours: 24,
  cooldownHours: 24,
  webhookEnabled: false,
  webhookUrl: "",
};

/** Khoảng kẹp [min, max] cho từng lá số khi admin lưu cấu hình. */
export const AUTOMATION_RANGES = {
  weeklyReportDay: [0, 6],
  weeklyReportHour: [0, 23],
  dueSoonHours: [1, 168],
  cooldownHours: [0, 720],
};

const BOOL_KEYS = ["deadlineEnabled", "overdueEnabled", "weeklyReportEnabled", "webhookEnabled"];

/** Boolean từ cấu hình: nhận true/"true"/1, còn lại theo mặc định nếu hỏng. */
function toBool(value, fallback) {
  if (value === true || value === "true" || value === 1) return true;
  if (value === false || value === "false" || value === 0) return false;
  return fallback;
}

/** URL webhook/n8n: chỉ http(s) không khoảng trắng, bỏ "/" cuối, lạ → "". */
export function sanitizeAutomationUrl(value) {
  const s = value == null ? "" : String(value).trim().replace(/\/+$/, "").slice(0, 500);
  return /^https?:\/\/[^\s]+$/.test(s) ? s : "";
}

/** Ép kiểu MỘT lá `automation.<key>` — dùng chung cho coerce() ở systemConfig. */
export function clampAutomationValue(key, value) {
  if (BOOL_KEYS.includes(key)) return toBool(value, AUTOMATION_DEFAULTS[key]);
  if (key === "webhookUrl") return sanitizeAutomationUrl(value);
  const range = AUTOMATION_RANGES[key];
  if (range) {
    const n = Number(value);
    if (!Number.isFinite(n)) return AUTOMATION_DEFAULTS[key];
    return Math.min(range[1], Math.max(range[0], Math.round(n)));
  }
  return value;
}

/**
 * Chuẩn hoá nhánh automation đọc từ cấu hình: thiếu/hỏng → mặc định, số bị
 * kẹp trong khoảng an toàn. Luôn trả đủ mọi lá để tầng trên không kiểm null.
 * (n8nUrl không thuộc đợt này — giữ nguyên ở systemConfig, không trả ở đây.)
 */
export function normalizeAutomationConfig(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const key of Object.keys(AUTOMATION_DEFAULTS)) {
    out[key] = clampAutomationValue(key, src[key] === undefined ? AUTOMATION_DEFAULTS[key] : src[key]);
  }
  return out;
}

/** Công tắc bật/tắt theo kind — một nguồn sự thật cho scheduler + chạy tay. */
export function isAutomationKindEnabled(kind, cfg) {
  if (kind === "deadline") return cfg.deadlineEnabled === true;
  if (kind === "overdue") return cfg.overdueEnabled === true;
  if (kind === "weekly-report") return cfg.weeklyReportEnabled === true;
  return false;
}

// ── Hạn bài tập ─────────────────────────────────────────────────────────────

/**
 * Phân loại một bài theo deadline tại thời điểm `now`:
 *   "overdue"  deadline <= now (đã tới/qua hạn)
 *   "due-soon" now < deadline <= now + dueSoonHours
 *   "future"   còn xa hơn cửa sổ sắp hạn
 *   "none"     không có deadline · "invalid" deadline không đọc được
 */
export function classifyAssignmentDue(deadline, now = new Date(), dueSoonHours = 24) {
  if (deadline == null || deadline === "") return "none";
  const t = new Date(deadline).getTime();
  if (!Number.isFinite(t)) return "invalid";
  const nowMs = new Date(now).getTime();
  if (t <= nowMs) return "overdue";
  if (t <= nowMs + Math.max(0, Number(dueSoonHours) || 0) * 3600 * 1000) return "due-soon";
  return "future";
}

/**
 * Học sinh còn phải nộp một bài: đích danh (targetStudentIds) thắng sĩ số
 * lớp; ai đã có bài nộp SUBMITTED (submittedIds) thì loại. Thuần — tầng
 * service chỉ việc nạp students/submissions rồi gọi hàm này.
 */
export function pendingStudents(assignment, students, submittedIds) {
  const submitted = submittedIds instanceof Set ? submittedIds : new Set(submittedIds || []);
  const list = Array.isArray(students) ? students : [];
  const targets = Array.isArray(assignment?.targetStudentIds) && assignment.targetStudentIds.length
    ? list.filter((s) => assignment.targetStudentIds.includes(s.id))
    : list.filter((s) => s.classId === assignment?.classId);
  return targets.filter((s) => s?.id && !submitted.has(s.id));
}

/** Liên kết phụ huynh còn hiệu lực: chỉ "paused" mới bị chặn, bản ghi cũ thiếu status = active. */
export function isActiveParentLink(linkOrStatus) {
  const status = typeof linkOrStatus === "string" ? linkOrStatus : linkOrStatus?.status;
  return String(status || "").trim().toLowerCase() !== "paused";
}

// ── Chống trùng + cooldown ──────────────────────────────────────────────────

/**
 * Khoá chống trùng của MỘT lượt gửi tới MỘT người nhận cho MỘT sự kiện.
 * Ổn định theo (kind, bài, học sinh, người nhận) — restart/quét lặp sinh
 * cùng khoá nên collection automation_deliveries chặn được spam; báo cáo
 * tuần thay bài/học sinh bằng weekKey (thứ Hai của tuần, giờ VN).
 */
export function automationDedupeKey({ kind, assignmentId = "", studentId = "", recipientId = "", weekKey = "" } = {}) {
  if (kind === "weekly-report") return `weekly-report:${weekKey}:${recipientId}`;
  return `${kind}:${assignmentId}:${studentId}:${recipientId}`;
}

/**
 * Có được gửi lại cho cùng dedupeKey chưa?
 * Chưa từng gửi → gửi. Đã gửi → chỉ gửi lại khi đã qua cooldownHours kể từ
 * lần gửi trước (cooldown 0 = không chờ). force (admin bấm chạy tay kèm
 * force) bỏ qua cooldown nhưng vẫn ghi lại lần gửi để lần quét sau tính từ đó.
 */
export function cooldownDecision({ lastSentAt = null, now = new Date(), cooldownHours = 24, force = false } = {}) {
  if (force) return { send: true, reason: "force", nextEligibleAt: null };
  const lastMs = lastSentAt ? new Date(lastSentAt).getTime() : NaN;
  if (!Number.isFinite(lastMs)) return { send: true, reason: "first", nextEligibleAt: null };
  const waitMs = Math.max(0, Number(cooldownHours) || 0) * 3600 * 1000;
  const nextMs = lastMs + waitMs;
  const nowMs = new Date(now).getTime();
  if (nowMs >= nextMs) return { send: true, reason: "cooldown-elapsed", nextEligibleAt: null };
  // cooldownHours = Infinity (báo cáo tuần: một lần/tuần bất kể cooldown
  // cấu hình) → không có mốc đủ điều kiện trong cùng dedupeKey.
  return {
    send: false,
    reason: "cooldown",
    nextEligibleAt: Number.isFinite(nextMs) ? new Date(nextMs).toISOString() : null,
  };
}

// ── Báo cáo tuần (giờ Việt Nam) ─────────────────────────────────────────────

const VN_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;
/** Ân hạn gửi bù sau mốc giờ cấu hình (server tắt đúng lúc tới hạn). */
export const WEEKLY_REPORT_GRACE_MS = 48 * 3600 * 1000;

/** Ngày thứ Hai (YYYY-MM-DD, giờ VN) của tuần chứa `date` — khoá chống trùng theo tuần. */
export function weekKeyVn(date = new Date()) {
  const vn = new Date(new Date(date).getTime() + VN_OFFSET_MS);
  const dow = vn.getUTCDay(); // 0=CN … 6=T7 (đã dịch sang giờ VN)
  const monday = new Date(vn.getTime() - ((dow + 6) % 7) * DAY_MS);
  return monday.toISOString().slice(0, 10);
}

/**
 * Mốc gửi báo cáo tuần quanh thời điểm `now` với (day, hour) giờ VN.
 * Trả { due, weekKey, slotAt }:
 *   - due=true khi now nằm trong [mốc, mốc + 48h ân hạn] của tuần này hoặc
 *     tuần trước (vd mốc Chủ nhật 19:00, sáng thứ Hai vẫn gửi bù cho tuần
 *     vừa kết thúc, weekKey = thứ Hai của tuần đó).
 *   - Ngoài cửa sổ due=false; weekKey là tuần hiện tại (để admin chạy tay
 *     sớm vẫn đánh dấu đúng tuần, tới mốc thật không gửi lại).
 */
export function weeklyReportSlot(now = new Date(), day = 0, hour = 19) {
  const cfg = normalizeAutomationConfig({ weeklyReportDay: day, weeklyReportHour: hour });
  const nowMs = new Date(now).getTime();
  const vn = new Date(nowMs + VN_OFFSET_MS);
  const dow = vn.getUTCDay();
  const mondayVnMs = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate())
    - ((dow + 6) % 7) * DAY_MS;
  // Mốc trong tuần này, quy về epoch thật (trừ lệch VN).
  const slotMs = mondayVnMs + ((cfg.weeklyReportDay + 6) % 7) * DAY_MS
    + cfg.weeklyReportHour * 3600 * 1000 - VN_OFFSET_MS;
  const mondayKey = new Date(mondayVnMs).toISOString().slice(0, 10);
  if (nowMs >= slotMs) {
    return {
      due: nowMs < slotMs + WEEKLY_REPORT_GRACE_MS,
      weekKey: mondayKey,
      slotAt: new Date(slotMs).toISOString(),
    };
  }
  const prevSlotMs = slotMs - 7 * DAY_MS;
  if (nowMs < prevSlotMs + WEEKLY_REPORT_GRACE_MS) {
    return {
      due: true,
      weekKey: new Date(mondayVnMs - 7 * DAY_MS).toISOString().slice(0, 10),
      slotAt: new Date(prevSlotMs).toISOString(),
    };
  }
  return { due: false, weekKey: mondayKey, slotAt: new Date(slotMs).toISOString() };
}

// ── Hiển thị + webhook ──────────────────────────────────────────────────────

/** "dd/MM lúc HH:mm" theo giờ Việt Nam — dùng trong nội dung thông báo. */
export function formatDeadlineVn(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const vn = new Date(d.getTime() + VN_OFFSET_MS);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)} lúc ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

/** Chữ ký HMAC-SHA256 (hex) của body webhook — header `x-eduplay-signature: sha256=…`. */
export function signWebhookBody(body, secret) {
  return createHmac("sha256", String(secret || "")).update(String(body ?? "")).digest("hex");
}

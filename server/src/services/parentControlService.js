import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { httpError } from "../utils/httpError.js";

// ── Giới hạn giờ chơi do phụ huynh đặt (Nguyên giao 2026-12-11) ─────────
// Mỗi học sinh có tối đa MỘT bản ghi `parentControls` (bố/mẹ nào đã liên kết
// cũng sửa được, lần sửa cuối thắng):
//   { id, studentId, parentId, curfewEnabled, curfewStart "HH:MM",
//     curfewEnd "HH:MM", dailyLimitMinutes (0 = không giới hạn), updatedAt }
// - Giờ giới nghiêm: trong khung giờ này con không vào được GAME (bài tập
//   cô giáo giao vẫn làm bình thường — cổng chặn chỉ gắn ở màn chơi game).
//   Khung qua nửa đêm (21:00–06:00) được hỗ trợ.
// - Giới hạn phút/ngày: cộng completionTime (giây) của các ván game hôm nay
//   (ngày theo giờ Việt Nam UTC+7); đủ hạn mức thì chặn vào ván mới.
// Cổng chặn kiểm tra ở client trước khi mở game qua GET /parents/my-controls
// (học sinh tự hỏi). Ván đang chơi dở không bị cắt giữa chừng.

const COLLECTION = "parentControls";
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_CONTROLS = {
  curfewEnabled: false,
  curfewStart: "21:00",
  curfewEnd: "06:00",
  dailyLimitMinutes: 0,
  blockedSubjects: [],
};

async function requireLinked(parentId, studentId) {
  const link = await getCollection("parentLinks").findOne({ parentId, studentId });
  if (!link) throw httpError("Bạn chưa liên kết với học sinh này", 403);
}

function publicControls(doc) {
  if (!doc) return { ...DEFAULT_CONTROLS, updatedAt: null };
  return {
    curfewEnabled: !!doc.curfewEnabled,
    curfewStart: doc.curfewStart || DEFAULT_CONTROLS.curfewStart,
    curfewEnd: doc.curfewEnd || DEFAULT_CONTROLS.curfewEnd,
    dailyLimitMinutes: Number(doc.dailyLimitMinutes) || 0,
    blockedSubjects: Array.isArray(doc.blockedSubjects) ? doc.blockedSubjects : [],
    updatedAt: doc.updatedAt || null,
  };
}

export async function getChildControls(parentId, studentId) {
  await requireLinked(parentId, studentId);
  const doc = await getCollection(COLLECTION).findOne({ studentId });
  return publicControls(doc);
}

export async function setChildControls(parentId, studentId, data = {}) {
  await requireLinked(parentId, studentId);
  const curfewEnabled = !!data.curfewEnabled;
  const curfewStart = String(data.curfewStart || DEFAULT_CONTROLS.curfewStart).trim();
  const curfewEnd = String(data.curfewEnd || DEFAULT_CONTROLS.curfewEnd).trim();
  if (!TIME_RE.test(curfewStart) || !TIME_RE.test(curfewEnd)) {
    throw httpError("Giờ giới nghiêm phải có dạng HH:MM", 400);
  }
  if (curfewEnabled && curfewStart === curfewEnd) {
    throw httpError("Giờ bắt đầu và giờ kết thúc giới nghiêm không được trùng nhau", 400);
  }
  let dailyLimitMinutes = Math.round(Number(data.dailyLimitMinutes) || 0);
  if (dailyLimitMinutes < 0) dailyLimitMinutes = 0;
  if (dailyLimitMinutes > 24 * 60) dailyLimitMinutes = 24 * 60;

  const blockedSubjects = Array.isArray(data.blockedSubjects)
    ? [...new Set(data.blockedSubjects.map((x) => String(x || "").trim()).filter(Boolean))].slice(0, 50)
    : [];
  const now = new Date().toISOString();
  const existing = await getCollection(COLLECTION).findOne({ studentId });
  const doc = {
    id: existing?.id || uid("pctl"),
    studentId,
    parentId,
    curfewEnabled,
    curfewStart,
    curfewEnd,
    dailyLimitMinutes,
    blockedSubjects,
    updatedAt: now,
  };
  await getCollection(COLLECTION).updateOne(
    { studentId },
    { $set: doc, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  return publicControls(doc);
}

/** Giờ hiện tại theo Việt Nam (UTC+7) dạng phút từ 0h + mốc đầu ngày VN (ISO UTC). */
function vietnamNow() {
  const vn = new Date(Date.now() + 7 * 3600 * 1000);
  const minutes = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  const dayStartUtc = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - 7 * 3600 * 1000;
  return { minutes, dayStartIso: new Date(dayStartUtc).toISOString() };
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
}

export function inCurfew(controls, nowMinutes) {
  if (!controls.curfewEnabled) return false;
  const start = toMinutes(controls.curfewStart);
  const end = toMinutes(controls.curfewEnd);
  if (start === end) return false;
  if (start < end) return nowMinutes >= start && nowMinutes < end;
  // Khung qua nửa đêm, vd 21:00–06:00.
  return nowMinutes >= start || nowMinutes < end;
}

/**
 * Cổng chơi game của chính học sinh: client hỏi trước khi mở game.
 * Trả { blocked, reason: "curfew"|"daily-limit"|null, message, controls,
 * playedMinutesToday, remainingMinutes }.
 */
export async function getPlayGate(studentId) {
  const doc = await getCollection(COLLECTION).findOne({ studentId });
  const controls = publicControls(doc);
  const { minutes, dayStartIso } = vietnamNow();

  let playedMinutesToday = 0;
  if (controls.dailyLimitMinutes > 0) {
    const results = await getCollection("results")
      .find({ userId: studentId, createdAt: { $gte: dayStartIso } })
      .toArray();
    const seconds = results.reduce((sum, r) => sum + (Number(r.completionTime) || 0), 0);
    playedMinutesToday = Math.round(seconds / 60);
  }
  const remainingMinutes = controls.dailyLimitMinutes > 0
    ? Math.max(0, controls.dailyLimitMinutes - playedMinutesToday)
    : null;

  if (inCurfew(controls, minutes)) {
    // Câu "mai chơi tiếp" chỉ đúng khi khung qua nửa đêm và đang buổi tối;
    // khung kết thúc trong ngày (vd 14:00–14:35) phải nói giờ mở lại hôm nay.
    const start = toMinutes(controls.curfewStart);
    const end = toMinutes(controls.curfewEnd);
    const reopen = start > end && minutes >= start
      ? `sáng mai ${controls.curfewEnd} mình chơi tiếp nhé`
      : `đến ${controls.curfewEnd} mình chơi tiếp nhé`;
    return {
      blocked: true,
      reason: "curfew",
      message: `Bố/mẹ đã đặt giờ giới nghiêm ${controls.curfewStart}–${controls.curfewEnd}. Giờ này mình nghỉ ngơi nhé, ${reopen}! Bài tập cô giáo giao vẫn làm được bình thường.`,
      controls,
      playedMinutesToday,
      remainingMinutes,
    };
  }
  if (controls.dailyLimitMinutes > 0 && playedMinutesToday >= controls.dailyLimitMinutes) {
    return {
      blocked: true,
      reason: "daily-limit",
      message: `Hôm nay em đã chơi đủ ${controls.dailyLimitMinutes} phút theo giới hạn bố/mẹ đặt. Nghỉ ngơi, đọc sách hoặc làm bài tập nhé!`,
      controls,
      playedMinutesToday,
      remainingMinutes,
    };
  }
  return { blocked: false, reason: null, message: "", controls, playedMinutesToday, remainingMinutes };
}

/** Danh mục môn học phụ huynh đã chặn cho học sinh (lọc danh sách game). */
export async function getBlockedSubjects(studentId) {
  const doc = await getCollection(COLLECTION).findOne({ studentId });
  return Array.isArray(doc?.blockedSubjects) ? doc.blockedSubjects : [];
}

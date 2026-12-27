import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import * as classService from "./classService.js";
import { createNotification } from "./notificationService.js";

/**
 * classOrganizationService — chia nhóm + sơ đồ chỗ ngồi THEO LỚP THẬT.
 *
 * Trước đây hai dữ liệu này chỉ nằm trong localStorage máy giáo viên
 * (useClassGroups/useClassSeating) nên học sinh không nhận được. Nay lưu
 * một document/lớp ở collection `class_organizations`:
 *   { id, classId, groups, seating, updatedBy, createdAt, updatedAt }
 * groups/seating giữ đúng shape frontend đang dùng, nhưng studentId là
 * id tài khoản THẬT (users.id) — frontend ánh xạ id local
 * `api-<classId>-<studentId>` ↔ id thật khi đồng bộ.
 *
 * Mọi lần ghi đều chuẩn hoá theo roster thật của lớp: học sinh không
 * thuộc lớp bị loại, mỗi học sinh tối đa một nhóm/một chỗ, mỗi nhóm tối
 * đa một người cho mỗi vai trò, ô khoá không có người ngồi.
 */

export const GROUP_ROLE_IDS = ["leader", "secretary", "reporter", "timer", "logistics", "critic"];
const ROLE_SET = new Set(GROUP_ROLE_IDS);
const COLOR_MODES = new Set(["multi", "mono", "bw"]);
const SWAP_SECONDS = new Set([0, 3, 5, 10, 30]);

const clampInt = (value, min, max, fallback) => {
  const v = Math.floor(Number(value));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
};

export function normalizeGroups(raw, studentIds) {
  const groupCount = clampInt(raw?.groupCount ?? 4, 2, 10, 4);
  const ids = new Set(studentIds);
  const isIndex = (v) => Number.isInteger(v) && v >= 0 && v < groupCount;
  const pick = (obj, valid) => {
    const out = {};
    for (const [id, v] of Object.entries(obj && typeof obj === "object" ? obj : {})) {
      if (ids.has(id) && valid(v)) out[id] = v;
    }
    return out;
  };
  const assignments = pick(raw?.assignments, isIndex);
  const pinned = pick(raw?.pinned, isIndex);
  const excluded = pick(raw?.excluded, (v) => v === true);
  for (const id of Object.keys(excluded)) {
    delete assignments[id];
    delete pinned[id];
  }
  const roles = {};
  const usedGroupRole = new Set();
  for (const id of studentIds) {
    const roleId = raw?.roles?.[id];
    const gi = assignments[id];
    if (!ROLE_SET.has(roleId) || gi === undefined) continue;
    const key = `${gi}|${roleId}`;
    if (usedGroupRole.has(key)) continue;
    usedGroupRole.add(key);
    roles[id] = roleId;
  }
  return { groupCount, assignments, roles, pinned, excluded };
}

export function normalizeSeating(raw, studentIds) {
  const c = raw?.config && typeof raw.config === "object" ? raw.config : {};
  const config = {
    cols: clampInt(c.cols, 1, 6, 3),
    rows: clampInt(c.rows, 1, 8, 6),
    perDesk: clampInt(c.perDesk, 1, 4, 3),
    numberFrom: c.numberFrom === "front" ? "front" : "back",
    showDate: c.showDate !== false,
    teacher: String(c.teacher ?? "").slice(0, 120),
    note: String(c.note ?? "").slice(0, 500),
    colorMode: COLOR_MODES.has(c.colorMode) ? c.colorMode : "multi",
    swapSeconds: SWAP_SECONDS.has(Number(c.swapSeconds)) ? Number(c.swapSeconds) : 5,
  };
  const validSeats = new Set();
  for (let col = 0; col < config.cols; col += 1)
    for (let row = 0; row < config.rows; row += 1)
      for (let slot = 0; slot < config.perDesk; slot += 1)
        validSeats.add(`c${col}r${row}s${slot}`);
  const ids = new Set(studentIds);
  const locked = [];
  for (const id of Array.isArray(raw?.locked) ? raw.locked : []) {
    if (validSeats.has(id) && !locked.includes(id)) locked.push(id);
  }
  const lockedSet = new Set(locked);
  const seats = {};
  const placed = new Set();
  for (const [seat, studentId] of Object.entries(raw?.seats && typeof raw.seats === "object" ? raw.seats : {})) {
    if (!validSeats.has(seat) || lockedSet.has(seat)) continue;
    if (!ids.has(studentId) || placed.has(studentId)) continue;
    seats[seat] = studentId;
    placed.add(studentId);
  }
  const pinned = {};
  for (const [studentId, seat] of Object.entries(raw?.pinned && typeof raw.pinned === "object" ? raw.pinned : {})) {
    if (ids.has(studentId) && seats[seat] === studentId) pinned[studentId] = seat;
  }
  return { config, seats, locked, pinned };
}

function publicOrganization(doc, classId, studentIds) {
  return {
    classId,
    groups: normalizeGroups(doc?.groups, studentIds),
    seating: normalizeSeating(doc?.seating, studentIds),
    updatedBy: doc?.updatedBy || null,
    updatedAt: doc?.updatedAt || null,
  };
}

async function rosterIds(classId) {
  const students = await classService.getClassStudents(classId);
  return students.map((s) => String(s.id));
}

export async function getOrganization(classId) {
  const [doc, ids] = await Promise.all([
    getCollection("class_organizations").findOne({ classId }),
    rosterIds(classId),
  ]);
  return publicOrganization(doc, classId, ids);
}

function seatLabel(seating, seatId) {
  const m = /^c(\d+)r(\d+)s(\d+)$/.exec(seatId || "");
  if (!m) return null;
  const { config } = seating;
  const desk = config.numberFrom === "back" ? config.rows - Number(m[1 + 1]) : Number(m[2]) + 1;
  return `dãy ${Number(m[1]) + 1}, bàn ${desk}, chỗ ${Number(m[3]) + 1}`;
}

/**
 * Lưu tổ chức lớp (groups và/hoặc seating — phần không gửi giữ nguyên).
 * Học sinh có nhóm/chỗ THAY ĐỔI so với bản trước nhận một thông báo
 * realtime + chuông (không push) để mở Trang bé → Lớp học xem ngay;
 * lưu lại nguyên trạng không sinh thông báo trùng.
 */
export async function saveOrganization(classId, payload, actor) {
  const ids = await rosterIds(classId);
  const coll = getCollection("class_organizations");
  const prev = await coll.findOne({ classId });
  const prevPublic = publicOrganization(prev, classId, ids);
  const groups = payload?.groups !== undefined
    ? normalizeGroups(payload.groups, ids)
    : prevPublic.groups;
  const seating = payload?.seating !== undefined
    ? normalizeSeating(payload.seating, ids)
    : prevPublic.seating;
  const now = new Date().toISOString();
  const doc = {
    id: prev?.id || uid("org"),
    classId,
    groups,
    seating,
    updatedBy: actor?.sub || null,
    createdAt: prev?.createdAt || now,
    updatedAt: now,
  };
  await coll.updateOne({ classId }, { $set: doc }, { upsert: true });

  const prevSeatOf = Object.fromEntries(Object.entries(prevPublic.seating.seats).map(([seat, id]) => [id, seat]));
  const nextSeatOf = Object.fromEntries(Object.entries(seating.seats).map(([seat, id]) => [id, seat]));
  const changed = ids.filter((id) =>
    prevPublic.groups.assignments[id] !== groups.assignments[id]
    || prevPublic.groups.roles[id] !== groups.roles[id]
    || prevSeatOf[id] !== nextSeatOf[id]);
  await Promise.all(changed.map((studentId) => {
    const gi = groups.assignments[studentId];
    const parts = [];
    if (gi !== undefined) parts.push(`Nhóm ${gi + 1}`);
    const seat = seatLabel(seating, nextSeatOf[studentId]);
    if (seat) parts.push(`chỗ ngồi: ${seat}`);
    return createNotification({
      fromUserId: actor?.sub || null,
      fromName: actor?.name || "Giáo viên",
      toUserId: studentId,
      type: "CLASS_ORGANIZATION",
      title: "👥 Nhóm & chỗ ngồi của lớp",
      message: parts.length
        ? `Cô/thầy đã xếp em vào ${parts.join(" · ")}. Mở Trang của bé → Lớp học để xem bạn cùng nhóm và sơ đồ chỗ ngồi.`
        : "Cô/thầy đã cập nhật chia nhóm / chỗ ngồi của lớp. Mở Trang của bé → Lớp học để xem.",
      data: { classId, groupIndex: gi ?? null, seatId: nextSeatOf[studentId] || null, path: "/profile/sec-class" },
      skipPush: true,
    }).catch(() => null);
  }));

  return { ...publicOrganization(doc, classId, ids), notified: changed.length };
}

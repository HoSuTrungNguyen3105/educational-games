/**
 * classOrganizationLogic — logic thuần chia nhóm + chỗ ngồi (không DB),
 * tách khỏi classOrganizationService để harness kiểm chứng trực tiếp.
 * Chuẩn hoá khi đọc; validateSeatingPayload chặn ghi sai với lỗi rõ
 * thay vì âm thầm bỏ dữ liệu.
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


/**
 * Kiểm tra payload seating TRƯỚC khi lưu: học sinh phải thuộc đúng lớp,
 * một học sinh một chỗ, chỗ phải tồn tại trong lưới và không khoá.
 * Sai → ném lỗi 400 nêu rõ nguyên nhân để giao diện báo đúng.
 */
export function validateSeatingPayload(raw, studentIds) {
  if (!raw || typeof raw !== "object") return;
  const { config, locked } = normalizeSeating(raw, studentIds);
  const validSeats = new Set();
  for (let col = 0; col < config.cols; col += 1)
    for (let row = 0; row < config.rows; row += 1)
      for (let slot = 0; slot < config.perDesk; slot += 1)
        validSeats.add(`c${col}r${row}s${slot}`);
  const ids = new Set(studentIds.map(String));
  const lockedSet = new Set(locked);
  const placed = new Map();
  const fail = (message) => { const e = new Error(message); e.statusCode = 400; throw e; };
  for (const [seat, studentId] of Object.entries(raw.seats && typeof raw.seats === "object" ? raw.seats : {})) {
    if (!validSeats.has(seat)) fail(`Chỗ ngồi "${seat}" không tồn tại trong sơ đồ lớp`);
    if (!ids.has(String(studentId))) fail("Học sinh được xếp chỗ không thuộc lớp này");
    if (lockedSet.has(seat)) fail("Không xếp học sinh vào ô đang khoá");
    if (placed.has(String(studentId))) fail("Một học sinh không thể ngồi hai chỗ cùng lúc");
    placed.set(String(studentId), seat);
  }
}

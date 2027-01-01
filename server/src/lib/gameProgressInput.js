/**
 * gameProgressInput.js — chuẩn hoá số liệu tiến độ client gửi lên.
 * Trước đây PUT /users/me/games nhận thẳng level/experience/progress/
 * gamesPlayed/questsCompleted: học sinh tự bơm XP/tiến độ tuỳ ý.
 * Nay: số phải là number hữu hạn, làm tròn nguyên, clamp trần hợp lí;
 * progress chuẩn hệ thống là tỉ lệ 0–1.
 */
export const GAME_PROGRESS_CAPS = {
  level: { min: 1, max: 1000 },
  experience: { min: 0, max: 1_000_000 },
  gamesPlayed: { min: 0, max: 100_000 },
  questsCompleted: { min: 0, max: 100_000 },
};

function clampInt(value, { min, max }) {
  return Math.min(max, Math.max(min, Math.floor(value)));
}

/** Trả { data } đã clamp hoặc { error } khi field số không hợp lệ. */
export function sanitizeGameProgressInput(body = {}) {
  const data = {};
  for (const [field, cap] of Object.entries(GAME_PROGRESS_CAPS)) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "number" || !Number.isFinite(body[field])) {
      return { error: `${field} phải là số` };
    }
    data[field] = clampInt(body[field], cap);
  }
  if (body.progress !== undefined) {
    if (typeof body.progress !== "number" || !Number.isFinite(body.progress)) {
      return { error: "progress phải là số" };
    }
    data.progress = Math.min(1, Math.max(0, body.progress));
  }
  return { data };
}

/** Trần cộng XP một lần gọi POST .../experience. */
export function sanitizeExperienceAmount(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return null;
  return Math.min(1000, Math.max(-1000, Math.floor(amount)));
}

export function sanitizeInventoryQuantity(quantity) {
  const n = Number(quantity);
  if (!Number.isFinite(n)) return 1;
  return Math.min(100, Math.max(1, Math.floor(n)));
}

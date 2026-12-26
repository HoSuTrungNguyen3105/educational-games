/**
 * contentAgePolicy.js — nội dung kinh dị/trinh thám dành cho lứa tuổi
 * lớn hơn (minAge 13 trong manifest offline phía client).
 *
 * Học sinh tiểu học (lớp 1–5), khách chưa đăng nhập và phụ huynh không
 * được backend phục vụ/ghi nhận các game này; giáo viên/admin giữ quyền
 * xem trước để quản lý nội dung. Danh sách phải khớp các mục minAge >= 13
 * trong src/games/offline/games-src/manifest.js.
 */
export const AGE_RESTRICTED_MIN_AGE = 13;

export const AGE_RESTRICTED_GAME_IDS = new Set([
  "dem-tim-manh-ghep",
  "tin-nhan-2359",
  "mua-pho-co",
  "mua-pho-co-2",
  "vu-an-trang-vien-kuroda",
  "night-strike",
]);

export const AGE_RESTRICTED_CONFIG_KEYS = new Set(["kuroda-stories"]);

export function isAgeRestrictedGameId(id) {
  return AGE_RESTRICTED_GAME_IDS.has(String(id || "").trim().toLowerCase());
}

export function canAccessAgeRestrictedContent(role) {
  return role === "teacher" || role === "admin";
}

export function ageRestrictedBlocked(role, id) {
  return isAgeRestrictedGameId(id) && !canAccessAgeRestrictedContent(role);
}

export const AGE_RESTRICTED_MESSAGE =
  "Nội dung này dành cho lứa tuổi lớn hơn và không mở cho học sinh tiểu học";

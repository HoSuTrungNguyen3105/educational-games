// Luật tên đăng nhập chuẩn (mục 17) — bản client, PHẢI khớp
// server/src/utils/username.js: không dấu, không khoảng trắng, chỉ
// a-z, số và . _ - ; 3–30 ký tự, bắt đầu bằng chữ/số. Chỉ kiểm khi
// tạo mới / đổi tên; tài khoản cũ giữ nguyên tên vẫn đăng nhập được.
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export const USERNAME_HINT =
  "3–30 ký tự, chỉ chữ không dấu (a-z), số và dấu . _ -, không khoảng trắng";

export const USERNAME_ERROR =
  "Tên đăng nhập phải dài 3–30 ký tự, chỉ gồm chữ không dấu (a-z), số và dấu . _ -, không có khoảng trắng, bắt đầu bằng chữ hoặc số";

export function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

export function isValidUsername(value) {
  return USERNAME_PATTERN.test(normalizeUsername(value));
}

/** null nếu hợp lệ, ngược lại là câu lỗi tiếng Việt để hiện ở form. */
export function usernameError(value) {
  return isValidUsername(value) ? null : USERNAME_ERROR;
}

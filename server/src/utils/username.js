// Luật tên đăng nhập chuẩn (mục 17): không dấu, không khoảng trắng,
// chỉ chữ thường a-z, số và . _ - ; 3–30 ký tự, bắt đầu bằng chữ/số.
// Chỉ áp khi TẠO MỚI hoặc ĐỔI tên đăng nhập — tài khoản cũ (kể cả tên
// có dấu/có khoảng trắng tạo trước đây) vẫn đăng nhập bình thường,
// không bị khoá; sửa thông tin khác mà giữ nguyên tên cũ cũng không
// bị chặn (xem updateUser/updateParentAdmin: chỉ kiểm khi tên thay đổi).
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export const USERNAME_HINT =
  "Tên đăng nhập phải dài 3–30 ký tự, chỉ gồm chữ không dấu (a-z), số và dấu . _ -, không có khoảng trắng, bắt đầu bằng chữ hoặc số";

export function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

/** Kiểm tra tên đăng nhập đã chuẩn hoá có đúng luật tạo mới hay không. */
export function isValidUsername(value) {
  return USERNAME_PATTERN.test(normalizeUsername(value));
}

/** Trả tên đăng nhập đã chuẩn hoá (trim + chữ thường) hoặc ném lỗi 400. */
export function validateUsername(value) {
  const uname = normalizeUsername(value);
  if (!isValidUsername(uname)) {
    throw Object.assign(new Error(USERNAME_HINT), { status: 400, statusCode: 400 });
  }
  return uname;
}

// Chính sách mật khẩu theo vai trò.
// Học sinh nhỏ vẫn dùng mật khẩu ngắn do giáo viên/phụ huynh cấp; tài khoản
// người lớn (admin/giáo viên/phụ huynh) phải dài hơn và có cả chữ + số.
// Mật khẩu cũ không bị khoá đăng nhập — chính sách chỉ áp khi tạo/đổi/reset.
export function passwordPolicyForRole(role) {
  return role === "student"
    ? { minLength: 6, requireLetter: false, requireDigit: false }
    : { minLength: 10, requireLetter: true, requireDigit: true };
}

export function validatePasswordForRole(password, role) {
  const pwd = String(password || "");
  const policy = passwordPolicyForRole(role);
  const label = role === "student" ? "Mật khẩu học sinh" : "Mật khẩu tài khoản người lớn";
  if (pwd.length < policy.minLength) {
    throw Object.assign(new Error(`${label} phải có ít nhất ${policy.minLength} ký tự`), { status: 400, statusCode: 400 });
  }
  if (policy.requireLetter && !/[A-Za-zÀ-ỹ]/.test(pwd)) {
    throw Object.assign(new Error(`${label} phải có ít nhất một chữ cái`), { status: 400, statusCode: 400 });
  }
  if (policy.requireDigit && !/\d/.test(pwd)) {
    throw Object.assign(new Error(`${label} phải có ít nhất một chữ số`), { status: 400, statusCode: 400 });
  }
  return pwd;
}

/* Sinh tài khoản tự động cho onboarding: tên đăng nhập suy từ tên bé +
 * hậu tố ngẫu nhiên, mật khẩu ngẫu nhiên dễ đọc (bỏ ký tự dễ nhầm). */

const USERNAME_SAFE = "abcdefghijklmnopqrstuvwxyz0123456789";
const PASSWORD_SAFE = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

export function randomString(length, alphabet) {
  const out = [];
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) out.push(alphabet[buf[i] % alphabet.length]);
    return out.join("");
  }
  for (let i = 0; i < length; i++) out.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
  return out.join("");
}

export function usernameFromName(name) {
  const base = String(name || "")
    .toLowerCase()
    // "đ" không tách dấu khi normalize NFD nên phải đổi tay thành "d",
    // nếu không "Đạt" sẽ thành "at".
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 14) || "hocsinh";
  return `${base}_${randomString(6, USERNAME_SAFE)}`;
}

export function randomPassword() {
  return randomString(10, PASSWORD_SAFE);
}

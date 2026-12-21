/**
 * authRateLimit.js — chống dò mật khẩu/spam đăng kí.
 * Đếm theo IP + định danh trong bộ nhớ: đăng nhập sai 10 lần/15 phút
 * → tạm khoá; đăng kí/quên mật khẩu giới hạn theo IP mỗi giờ.
 * Đăng nhập đúng thì xoá bộ đếm của định danh đó.
 */
const buckets = new Map();
function hit(key, limit, windowMs) {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  return { limited: b.count > limit, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
}
const ipOf = (req) => String(req.ip || req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
const loginKey = (req, id) => `login:${ipOf(req)}:${String(id || "").trim().toLowerCase()}`;

export function loginAttemptGate(req, identifier) {
  const b = buckets.get(loginKey(req, identifier));
  if (b && b.resetAt > Date.now() && b.count >= 10) {
    return Math.ceil((b.resetAt - Date.now()) / 1000);
  }
  return null;
}
export function recordLoginFailure(req, identifier) {
  hit(loginKey(req, identifier), 10, 15 * 60 * 1000);
}
export function clearLoginFailures(req, identifier) {
  buckets.delete(loginKey(req, identifier));
}
export function ipRateGate(req, action, limit, windowMs) {
  const r = hit(`${action}:${ipOf(req)}`, limit, windowMs);
  return r.limited ? r.retryAfterSec : null;
}

// Logic thuần Zalo OA: mã hoá token, hạn refresh, URL OAuth, chuẩn hoá SĐT.
import crypto from "node:crypto";

export function encryptToken(value, secret) {
  const key = crypto.createHash("sha256").update(`${secret}:eduplay-zalo-oa-v1`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  return { iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
}
export function decryptToken(payload, secret) {
  if (!payload?.iv || !payload?.tag || !payload?.data) return null;
  try {
    const key = crypto.createHash("sha256").update(`${secret}:eduplay-zalo-oa-v1`).digest();
    const d = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(payload.iv, "base64"));
    d.setAuthTag(Buffer.from(payload.tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(payload.data, "base64")), d.final()]).toString("utf8");
  } catch { return null; }
}
/** Refresh sớm 10 phút trước hết hạn; chưa biết hạn thì refresh để chắc chắn. */
export function needsRefresh(expiresAt, now = Date.now(), skewMs = 10 * 60000) {
  const t = expiresAt ? new Date(expiresAt).getTime() : NaN;
  return !Number.isFinite(t) || t - skewMs <= now;
}
export function oauthAuthorizeUrl(appId, redirectUri, state) {
  const q = new URLSearchParams({ app_id: appId, redirect_uri: redirectUri, state });
  return `https://oauth.zaloapp.com/v4/oa/permission?${q}`;
}
export function tokenExpiry(expiresInSec, now = Date.now()) {
  const sec = Number(expiresInSec);
  return new Date(now + (Number.isFinite(sec) && sec > 0 ? sec : 25 * 3600) * 1000).toISOString();
}
export function normalizeVnPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length >= 11) return digits;
  if (digits.startsWith("0") && digits.length >= 10) return `84${digits.slice(1)}`;
  return digits;
}
export function hashState(state) {
  return crypto.createHash("sha256").update(`zalo-oauth:${state}`).digest("hex");
}

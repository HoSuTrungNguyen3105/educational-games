// Zalo OA: token mã hoá trong DB (zalo_oa_config), env làm hạt giống ban đầu,
// tự refresh trước hết hạn có khoá chống đua (lease trong DB + promise trong tiến trình).
import crypto from "node:crypto";
import { getCollection } from "../db.js";
import { config } from "../config.js";
import { encryptToken, decryptToken, needsRefresh, tokenExpiry, normalizeVnPhone, hashState } from "./zaloOaLogic.js";

const COL = "zalo_oa_config";
const DOC_ID = "default";
let refreshPromise = null;

const env = () => ({
  appId: process.env.ZALO_APP_ID || "",
  appSecret: process.env.ZALO_APP_SECRET || "",
  accessToken: process.env.ZALO_OA_ACCESS_TOKEN || "",
  refreshToken: process.env.ZALO_OA_REFRESH_TOKEN || "",
  templateId: process.env.ZALO_ZNS_TEMPLATE_ID || "",
  redirectUri: process.env.ZALO_OAUTH_REDIRECT_URI || "",
});
async function loadDoc() { return getCollection(COL).findOne({ id: DOC_ID }).catch(() => null); }

export async function getZaloStatus(req) {
  const e = env(); const doc = await loadDoc();
  const hasDbToken = Boolean(doc?.accessCipher && doc?.refreshCipher);
  const hasToken = hasDbToken || Boolean(e.accessToken && e.refreshToken);
  const origin = req ? `${req.protocol}://${req.get("host")}` : "";
  return {
    configured: Boolean(e.appId && e.appSecret && hasToken),
    env: { ZALO_APP_ID: Boolean(e.appId), ZALO_APP_SECRET: Boolean(e.appSecret),
      ZALO_OA_ACCESS_TOKEN: Boolean(e.accessToken), ZALO_OA_REFRESH_TOKEN: Boolean(e.refreshToken),
      ZALO_ZNS_TEMPLATE_ID: Boolean(e.templateId) },
    tokenSource: hasDbToken ? "db" : hasToken ? "env" : "none",
    expiresAt: doc?.expiresAt || null,
    lastRefreshAt: doc?.lastRefreshAt || null,
    lastError: doc?.lastError || null,
    templateId: doc?.templateId || e.templateId || "",
    callbackUrl: e.redirectUri || (origin ? `${origin}/educational-games/api/zalo/oauth/callback` : ""),
  };
}

async function saveTokens({ access_token, refresh_token, expires_in }, extra = {}) {
  const now = new Date().toISOString();
  await getCollection(COL).updateOne({ id: DOC_ID }, { $set: {
    id: DOC_ID,
    accessCipher: encryptToken(access_token, config.jwtSecret),
    refreshCipher: encryptToken(refresh_token, config.jwtSecret),
    expiresAt: tokenExpiry(expires_in), lastRefreshAt: now, lastError: null,
    refreshLeaseUntil: null, updatedAt: now, ...extra,
  } }, { upsert: true });
}

async function tokenRequest(body) {
  const e = env();
  if (!e.appId || !e.appSecret) throw Object.assign(new Error("Chưa gắn ZALO_APP_ID/ZALO_APP_SECRET trên server"), { status: 400 });
  const res = await fetch("https://oauth.zaloapp.com/v4/oa/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", secret_key: e.appSecret },
    body: new URLSearchParams({ app_id: e.appId, ...body }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token || !data.refresh_token) {
    throw Object.assign(new Error(`Zalo từ chối cấp token: ${data.error_name || data.message || data.error || res.status}`), { status: 502 });
  }
  return data;
}

export async function exchangeCode(code) {
  const data = await tokenRequest({ code, grant_type: "authorization_code" });
  await saveTokens(data);
  return { expiresAt: tokenExpiry(data.expires_in) };
}

export async function createOAuthState() {
  const state = crypto.randomBytes(24).toString("base64url");
  await getCollection(COL).updateOne({ id: DOC_ID }, { $set: {
    id: DOC_ID, oauthStateHash: hashState(state),
    oauthStateExpiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
  } }, { upsert: true });
  return state;
}
export async function verifyOAuthState(state) {
  const doc = await loadDoc();
  if (!doc?.oauthStateHash || !state) return false;
  if (new Date(doc.oauthStateExpiresAt || 0).getTime() < Date.now()) return false;
  const ok = crypto.timingSafeEqual(Buffer.from(doc.oauthStateHash), Buffer.from(hashState(state)));
  if (ok) await getCollection(COL).updateOne({ id: DOC_ID }, { $set: { oauthStateHash: null } });
  return ok;
}

async function currentTokens() {
  const doc = await loadDoc(); const e = env();
  if (doc?.accessCipher) return { access: decryptToken(doc.accessCipher, config.jwtSecret),
    refresh: decryptToken(doc.refreshCipher, config.jwtSecret), expiresAt: doc.expiresAt, source: "db" };
  if (e.accessToken) return { access: e.accessToken, refresh: e.refreshToken, expiresAt: null, source: "env" };
  return { access: null, refresh: null, expiresAt: null, source: "none" };
}

/** Lấy access token còn hạn; hết hạn thì refresh một lần duy nhất kể cả nhiều request/tiến trình. */
export async function getAccessToken() {
  const cur = await currentTokens();
  if (!cur.access) throw Object.assign(new Error("Chưa cấu hình Zalo OA — admin vào trang Cài Zalo OA cấp quyền trước"), { status: 400 });
  if (cur.source === "db" && !needsRefresh(cur.expiresAt)) return cur.access;
  if (!cur.refresh) return cur.access; // chỉ có access env, dùng tới khi Zalo từ chối
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    // Lease DB: chỉ một tiến trình refresh, tiến trình khác chờ rồi đọc token mới.
    const leaseUntil = new Date(Date.now() + 60000).toISOString();
    const claim = await getCollection(COL).updateOne(
      { id: DOC_ID, $or: [{ refreshLeaseUntil: null }, { refreshLeaseUntil: { $lt: new Date().toISOString() } }, { refreshLeaseUntil: { $exists: false } }] },
      { $set: { id: DOC_ID, refreshLeaseUntil: leaseUntil } }, { upsert: true }).catch(() => null);
    if (!claim?.modifiedCount && !claim?.upsertedCount) {
      for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 500));
        const again = await currentTokens();
        if (again.source === "db" && !needsRefresh(again.expiresAt)) return again.access; }
      throw Object.assign(new Error("Đang có tiến trình khác refresh token Zalo, thử lại sau ít giây"), { status: 503 });
    }
    try {
      const latest = await currentTokens();
      if (latest.source === "db" && !needsRefresh(latest.expiresAt)) return latest.access;
      const data = await tokenRequest({ refresh_token: latest.refresh, grant_type: "refresh_token" });
      await saveTokens(data);
      return data.access_token;
    } catch (err) {
      await getCollection(COL).updateOne({ id: DOC_ID },
        { $set: { lastError: String(err.message).slice(0, 300), refreshLeaseUntil: null } }).catch(() => {});
      throw err;
    }
  })().finally(() => { refreshPromise = null; });
  return refreshPromise;
}

async function zaloPost(url, body) {
  const token = await getAccessToken();
  const res = await fetch(url, { method: "POST",
    headers: { "Content-Type": "application/json", access_token: token }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.error !== undefined && data.error !== 0)) {
    throw Object.assign(new Error(`Zalo gửi thất bại: ${data.message || data.error_name || data.error || res.status}`), { status: 502 });
  }
  return data;
}
/** Tin tư vấn: người nhận phải quan tâm/nhắn OA trước (user_id của OA). */
export async function sendCsMessage(zaloUserId, text) {
  if (!zaloUserId) throw Object.assign(new Error("Thiếu user_id Zalo của người nhận (phải quan tâm OA trước)"), { status: 400 });
  return zaloPost("https://openapi.zalo.me/v3.0/oa/message/cs",
    { recipient: { user_id: String(zaloUserId) }, message: { text: String(text).slice(0, 2000) } });
}
/** ZNS/ZBS template: gửi theo SĐT, mẫu phải được Zalo duyệt, có phí. */
export async function sendZnsMessage(phone, templateData = {}) {
  const doc = await loadDoc();
  const templateId = doc?.templateId || env().templateId;
  if (!templateId) throw Object.assign(new Error("Chưa cấu hình template_id ZNS"), { status: 400 });
  const normalized = normalizeVnPhone(phone);
  if (normalized.length < 11) throw Object.assign(new Error("Số điện thoại không hợp lệ để gửi ZNS"), { status: 400 });
  return zaloPost("https://business.openapi.zalo.me/message/template",
    { phone: normalized, template_id: templateId, template_data: templateData });
}
export async function saveTemplateId(templateId) {
  await getCollection(COL).updateOne({ id: DOC_ID },
    { $set: { id: DOC_ID, templateId: String(templateId || "").trim().slice(0, 80), updatedAt: new Date().toISOString() } },
    { upsert: true });
}

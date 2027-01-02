import { encodeSelection } from "../lib/pixelCharacters.js";

// ĐỊA CHỈ BFF (Backend for Frontend) — cùng origin với frontend
//   1. window.BFF_BASE_URL (override lúc runtime)
//   2. VITE_BFF_BASE (đặt trong .env nếu cần trỏ thẳng tới một BFF khác)
//   3. Mặc định: cùng origin với base path (relative path) — khi dev, Vite
//      proxy /educational-games/bff về API server local (BFF đã nhúng
//      trong API server, xem vite.config.js); khi deploy Pages, .env.production
//      trỏ thẳng về BFF trên Render.
export const BFF_BASE =
  (typeof window !== "undefined" && window.BFF_BASE_URL) ||
  import.meta.env.VITE_BFF_BASE ||
  "/educational-games/bff";

// Backward compatibility: old code uses API_BASE
export const API_BASE = BFF_BASE;

// Gốc cho MỌI lời gọi API (không có đuôi /bff) — suy ra từ BFF_BASE:
// - Dev (Vite proxy) / deploy sau reverse proxy cùng origin: "/educational-games"
// - Production GitHub Pages: VITE_BFF_BASE trỏ thẳng tới BFF trên Render nên
//   APP_BASE = "https://<bff>.onrender.com/educational-games".
// Để cứng cùng origin "/educational-games" là gốc lỗi 404 toàn bộ API trên
// Pages (bản deploy sau commit BFF 2026-11-23): Pages là hosting tĩnh,
// không có BFF/proxy nào chạy cùng origin để nhận các request này.
export const APP_BASE = BFF_BASE.replace(/\/bff\/?$/, "");

export const uid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

// ── Session-token fallback (iOS Safari / PWA) ────────────────────────────────
// Phiên BFF nằm trong HttpOnly cookie, nhưng cookie đó thuộc domain của BFF
// (onrender.com) trong khi app chạy ở github.io → là cookie bên-thứ-ba.
// Android Chrome giữ cookie SameSite=None bình thường, còn WebKit (iOS
// Safari + PWA cài ra màn hình chính) chặn cookie bên-thứ-ba: đóng app mở
// lại là cookie mất → /auth/me trả 401 → bị đăng xuất dù phiên trên server
// vẫn còn hạn 30 ngày. Vì vậy login/register còn trả `sessionToken` (chính
// là session id phía server, thu hồi được, KHÔNG phải access token): SPA
// lưu vào localStorage — bộ nhớ first-party của origin app, iOS giữ qua
// các lần mở app — và gửi kèm header x-bff-session trong mọi request;
// BFF nhận phiên từ header khi không thấy cookie (xem resolveSessionId
// trong server/bff/routes/auth.js).
const SESSION_TOKEN_KEY = "edu_bff_session";

export function getStoredSessionToken() {
  try {
    return window.localStorage.getItem(SESSION_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

function storeSessionToken(token) {
  try {
    if (token) window.localStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch { /* storage không khả dụng — vẫn còn đường cookie */ }
}

function clearStoredSessionToken() {
  try {
    window.localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch { /* ignore */ }
}

// ── Auth State ───────────────────────────────────────────────────────────────
// Với BFF, authentication state được quản lý bởi HttpOnly cookies.
// Frontend chỉ cần biết: có đăng nhập hay không (qua /bff/auth/me).
// Không lưu access token, refresh token ở frontend.

let currentUser = null;
let authListeners = new Set();
let authCheckPromise = null;

// Backward compatibility: old code uses loadAuth/saveAuth/clearAuth
// These now delegate to the new auth system

export function loadAuth() {
  const user = getCurrentUser();
  return user ? { token: "bff-managed", user, refreshToken: "bff-managed" } : null;
}

export function saveAuth(auth) {
  if (auth?.user) setCurrentUser(auth.user);
  return auth;
}

export function clearAuth() {
  clearCurrentUser();
}

function emitAuthChange() {
  for (const cb of authListeners) {
    try { cb(currentUser); } catch { /* ignore */ }
  }
}

export function getCurrentUser() {
  return currentUser;
}

export function setCurrentUser(user) {
  currentUser = user;
  emitAuthChange();
}

export function clearCurrentUser() {
  currentUser = null;
  emitAuthChange();
}

export function subscribeAuth(cb) {
  authListeners.add(cb);
  return () => authListeners.delete(cb);
}

// ── Fetch Helpers ────────────────────────────────────────────────────────────

// Chỉ retry request IDEMPOTENT (GET/HEAD/OPTIONS/PUT/DELETE — gọi lại cho
// cùng kết quả) khi server trả 502/503/504 (proxy/Render đang khởi động
// lại) hoặc lỗi mạng. Mutation không idempotent (POST/PATCH: tạo bài, gửi
// tin, xuất bản…) KHÔNG BAO GIỜ tự gửi lại — request đầu có thể đã tới
// server và xử lý xong, gửi lại là nhân bản dữ liệu; lỗi trả thẳng cho
// caller để người dùng tự quyết định thử lại.
const IDEMPOTENT_METHODS = new Set(["GET", "HEAD", "OPTIONS", "PUT", "DELETE"]);
const RETRYABLE_STATUSES = new Set([502, 503, 504]);

async function fetchWithRetry(url, init, attempts = 3, method = init?.method || "GET") {
  const idempotent = IDEMPOTENT_METHODS.has(String(method || "GET").toUpperCase());
  const total = idempotent ? Math.max(1, Number(attempts) || 1) : 1;
  let res;
  for (let i = 0; i < total; i++) {
    try {
      res = await fetch(url, init);
      if (!RETRYABLE_STATUSES.has(res.status) || i === total - 1) return res;
      // Huỷ body của response sắp bỏ để giải phóng kết nối trước khi thử lại.
      try { await res.body?.cancel(); } catch { /* body đã đóng */ }
    } catch (e) {
      // Huỷ chủ động (timeout / caller abort) không phải lỗi mạng — không retry.
      if (i === total - 1 || e?.name === "AbortError" || init?.signal?.aborted) throw e;
    }
    await new Promise((r) => setTimeout(r, Math.min(800 * 2 ** i, 5000)));
  }
  return res;
}

function buildSignal(options) {
  const external = options.signal;
  const timeoutMs = options.timeoutMs;

  if (!timeoutMs) {
    return { signal: external, timer: null };
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  if (!external) {
    return { signal: ctrl.signal, timer };
  }

  if (typeof AbortSignal.any === "function") {
    return { signal: AbortSignal.any([external, ctrl.signal]), timer };
  }
  const onAbort = () => ctrl.abort();
  if (external.aborted) ctrl.abort();
  else external.addEventListener("abort", onAbort, { once: true });
  return { signal: ctrl.signal, timer, detach: () => external.removeEventListener("abort", onAbort) };
}

// ── Core API Fetch ───────────────────────────────────────────────────────────
// Tất cả request đi qua BFF với credentials: "include" để gửi HttpOnly cookies

async function apiFetchRaw(path, options = {}) {
  // Auto-prefix with /api/ if not already prefixed
  if (!path.startsWith("/api/") && !path.startsWith("/auth/")) {
    path = `/api${path.startsWith("/") ? "" : "/"}${path}`;
  }
  // Auth calls go through BFF; API calls go through /api (no "bff" in URL)
  const base = path.startsWith("/auth/") ? BFF_BASE : APP_BASE;
  const url = `${base}${path}`;
  const method = (options.method || "GET").toUpperCase();
  
  const { signal, timer, detach } = buildSignal(options);
  
  // FormData (vd gửi CV ở trang Tuyển dụng) phải để trình duyệt tự đặt
  // Content-Type multipart kèm boundary — ép application/json là hỏng file.
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  // Session fallback cho trình duyệt không giữ được cookie (iOS) — BFF
  // vẫn ưu tiên cookie khi có cả hai.
  const sessionToken = getStoredSessionToken();
  if (sessionToken && !headers["x-bff-session"]) {
    headers["x-bff-session"] = sessionToken;
  }

  // CSRF token for mutating requests
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers["x-csrf-token"] = csrfToken;
    }
  }
  
  const init = {
    method,
    headers,
    credentials: "include", // Sempre gửi cookies HttpOnly
    signal,
    body: options.body ? (isFormData ? options.body : JSON.stringify(options.body)) : undefined,
  };
  
  delete init._retries;
  delete init.timeoutMs;
  
  const retries = Math.max(0, Number(options._retries ?? 2) || 0);
  let res;
  
  try {
    res = await fetchWithRetry(url, init, retries + 1, method);
  } finally {
    if (timer) clearTimeout(timer);
    detach?.();
  }
  
  // Handle 401 - try to refresh via BFF
  if (res.status === 401 && !path.startsWith("/auth/")) {
    if (!options._retried401) {
      const refreshed = await refreshAuth();
      if (refreshed) {
        return apiFetchRaw(path, { ...options, _retried401: true });
      }
    }
    // Refresh thất bại vì phiên thật sự hết hạn (refreshAuth đã xoá user
    // khi 401/403) mới dọn token + báo hết phiên; lỗi tạm thời thì giữ
    // nguyên, request này lỗi nhưng phiên không mất.
    if (!getCurrentUser()) {
      clearStoredSessionToken();
      window.dispatchEvent(new Event("edu-auth-expired"));
    }
  }
  
  if (res.status === 204) return true;
  
  if (!res.ok) {
    let payload = null;
    try {
      payload = await res.json();
    } catch { /* body not JSON / empty */ }
    
    if (res.status === 404 && method === "GET") return null;
    
    const message = payload?.msg || payload?.message || `Lỗi ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.data = payload;
    err.requires2fa = !!payload?.requires2fa;
    err.errorCode = payload?.errorCode || null;
    throw err;
  }
  
  const json = await res.json();
  if (json && typeof json === "object" && "data" in json) {
    if (options._withPagination && json.pagination) {
      return { data: json.data, pagination: json.pagination };
    }
    return json.data;
  }
  return json;
}


// ── Cache GET ngắn hạn + dedupe + stale-while-revalidate ────────────────────
// Chuyển mục admin trước đây mount lại trang -> fetch lại từ đầu -> nháy
// "Đang tải dữ liệu..." vài giây dù vừa xem xong. Nay GET (trừ /auth/) được
// cache trong bộ nhớ: còn tươi (<15s) trả ngay; cũ hơn nhưng <60s trả bản cũ
// ngay + tải ngầm cập nhật cho lần sau; request trùng đang bay dùng chung
// một promise. Mọi mutation (POST/PUT/PATCH/DELETE) xoá cache để không đọc
// dữ liệu cũ sau khi sửa. Cần dữ liệu tươi tuyệt đối: truyền { _noCache: true }.
const GET_CACHE = new Map(); // key -> { at, value }
const GET_INFLIGHT = new Map(); // key -> Promise
const GET_FRESH_MS = 15_000;
const GET_STALE_MS = 60_000;

export function invalidateApiCache() {
  GET_CACHE.clear();
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET") {
    const result = await apiFetchRaw(path, options);
    invalidateApiCache();
    return result;
  }
  if (options._noCache || options.signal || path.startsWith("/auth/")) {
    return apiFetchRaw(path, options);
  }
  const key = `${path}|${options._withPagination ? "pg" : ""}`;
  const hit = GET_CACHE.get(key);
  const age = hit ? Date.now() - hit.at : Infinity;
  if (hit && age < GET_FRESH_MS) return hit.value;
  let inflight = GET_INFLIGHT.get(key);
  if (!inflight) {
    inflight = apiFetchRaw(path, options)
      .then((value) => {
        GET_CACHE.set(key, { at: Date.now(), value });
        return value;
      })
      .finally(() => GET_INFLIGHT.delete(key));
    GET_INFLIGHT.set(key, inflight);
  }
  // Stale-while-revalidate: có bản cũ thì trả ngay, bản mới về cập nhật cache.
  if (hit && age < GET_STALE_MS) {
    inflight.catch(() => {});
    return hit.value;
  }
  return inflight;
}

/**
 * Gửi request thô cho trang Dev API Explorer: dùng đúng phiên đăng nhập
 * hiện tại (cookie BFF + x-bff-session + CSRF như apiFetch) nhưng KHÔNG
 * bóc `data`, không ném lỗi theo status — trả status/thời gian/body thô
 * để admin xem như Postman. Token không bao giờ lộ ra giao diện.
 */
export async function apiRawRequest(path, { method = "GET", body } = {}) {
  const m = String(method).toUpperCase();
  const headers = { "Content-Type": "application/json" };
  const sessionToken = getStoredSessionToken();
  if (sessionToken) headers["x-bff-session"] = sessionToken;
  if (["POST", "PUT", "PATCH", "DELETE"].includes(m)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) headers["x-csrf-token"] = csrfToken;
  }
  const started = performance.now();
  const res = await fetch(`${APP_BASE}${path}`, {
    method: m,
    headers,
    credentials: "include",
    body: body === undefined || m === "GET" ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (m !== "GET") invalidateApiCache();
  return { status: res.status, ok: res.ok, ms: Math.round(performance.now() - started), text };
}

// Prefetch một GET vào cache (hover/idle sidebar) — lỗi thì bỏ qua lặng.
export function prefetchApi(path) {
  return apiFetch(path).catch(() => null);
}

// ── CSRF Token Management ────────────────────────────────────────────────────

function getCsrfToken() {
  // Read from cookie (double-submit cookie pattern)
  const cookies = document.cookie.split("; ");
  for (const cookie of cookies) {
    const [name, value] = cookie.split("=");
    if (name === "bff_csrf") return decodeURIComponent(value);
  }
  return null;
}

// ── Auth Functions ───────────────────────────────────────────────────────────

/**
 * Check current auth status with BFF
 */
export async function checkAuth() {
  if (authCheckPromise) return authCheckPromise;
  
  authCheckPromise = (async () => {
    try {
      const res = await apiFetch("/auth/me", { _retries: 0 });
      if (res?.user) {
        setCurrentUser(res.user);
        return res.user;
      }
    } catch (e) {
      // Chỉ 401/403 mới là chưa đăng nhập; lỗi mạng/5xx giữ user hiện tại
      // thay vì đá về khách giữa chừng.
      if (e?.status === 401 || e?.status === 403) clearCurrentUser();
      return getCurrentUser();
    }
    clearCurrentUser();
    return null;
  })();
  
  try {
    return await authCheckPromise;
  } finally {
    authCheckPromise = null;
  }
}

/**
 * Login via BFF
 */
export async function login(username, password, portal, totpCode) {
  const res = await apiFetch("/auth/login", {
    method: "POST",
    // `portal`: cổng đăng nhập theo vai trò (student/parent/admin) —
    // backend chặn tài khoản đăng nhập sai cổng. `totpCode` chỉ gửi khi
    // admin đã bật 2FA và LoginScreen hiện ô mã.
    body: { username, password, ...(portal ? { portal } : {}), ...(totpCode ? { totpCode } : {}) },
    _retries: 0,
  });
  if (res?.user) {
    setCurrentUser(res.user);
    // Lưu session id cho đường header fallback (iOS không giữ cookie)
    if (res.sessionToken) storeSessionToken(res.sessionToken);
    // Store CSRF token from response
    if (res.csrfToken) {
      // CSRF token is set via HttpOnly cookie by BFF, but we also get it in response
      // for immediate use in subsequent requests
      document.cookie = `bff_csrf=${res.csrfToken}; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    }
  }
  return res;
}

/**
 * Register via BFF
 */
export async function register(data) {
  const res = await apiFetch("/auth/register", {
    method: "POST",
    body: data,
    _retries: 0,
  });
  if (res?.user) {
    setCurrentUser(res.user);
    if (res.sessionToken) storeSessionToken(res.sessionToken);
    if (res.csrfToken) {
      document.cookie = `bff_csrf=${res.csrfToken}; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    }
  }
  return res;
}

/**
 * Logout via BFF
 */
export async function logout() {
  try {
    await apiFetch("/auth/logout", { method: "POST", _retries: 0, timeoutMs: 8000 });
  } catch { /* ignore network errors */ }
  clearStoredSessionToken();
  clearCurrentUser();
  // Clear CSRF cookie
  document.cookie = "bff_csrf=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  window.dispatchEvent(new Event("edu-auth-expired"));
}

/**
 * Refresh auth via BFF
 */
let refreshPromise = null;
export async function refreshAuth() {
  // Gộp mọi lượt refresh đồng thời thành MỘT: nhiều request 401 cùng lúc
  // (thoát game → trang chủ gọi loạt API) trước đây refresh song song,
  // lượt sau dùng refresh token đã bị lượt trước xoay → 401 → xoá phiên,
  // học sinh thành khách 0/0, tải lại nhảy sang tài khoản khác còn cookie
  // (test live 12/12). Chỉ xoá user khi server khẳng định 401/403; lỗi
  // mạng/5xx là tạm thời, giữ nguyên phiên.
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await apiFetch("/auth/refresh", { method: "POST", _retries: 0 });
      if (res?.user) {
        setCurrentUser(res.user);
        return true;
      }
      return false;
    } catch (e) {
      if (e?.status === 401 || e?.status === 403) clearCurrentUser();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

/**
 * Get user sessions via BFF
 */
export async function getSessions() {
  return apiFetch("/auth/sessions");
}

/**
 * Revoke sessions via BFF
 */
export async function revokeSessions(others = true) {
  return apiFetch(`/auth/sessions?others=${others ? "true" : "false"}`, {
    method: "DELETE",
  });
}

/**
 * Change password via BFF
 */
export async function changePassword(currentPassword, newPassword) {
  return apiFetch("/auth/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
  });
}

export const twoFactorService = {
  status: () => apiFetch("/api/auth/2fa/status", { _noCache: true }),
  setup: (currentPassword) => apiFetch("/api/auth/2fa/setup", { method: "POST", body: { currentPassword } }),
  enable: (code) => apiFetch("/api/auth/2fa/enable", { method: "POST", body: { code } }),
  disable: (currentPassword, code) => apiFetch("/api/auth/2fa/disable", { method: "POST", body: { currentPassword, code } }),
};

/**
 * Get short-lived access token for game iframes
 */
export async function getGameToken() {
  return apiFetch("/auth/game-token", { method: "POST", _retries: 0 });
}

// ── Auth Service (compat) ────────────────────────────────────────────────────

export const authService = {
  async login(username, password, portal, totpCode) {
    return login(username, password, portal, totpCode);
  },
  async register(data) {
    return register(data);
  },
  async me() {
    return checkAuth();
  },
  async changePassword(currentPassword, newPassword) {
    return changePassword(currentPassword, newPassword);
  },
  async sessions() {
    return getSessions();
  },
  async revokeSessions(others = true) {
    return revokeSessions(others);
  },
  async refresh() {
    return refreshAuth();
  },
  async logout() {
    return logout();
  },
  async getGameToken() {
    return getGameToken();
  },
};

// ── Range Pagination Helpers ─────────────────────────────────────────────────

export function hasRange(range) {
  return range != null && range.from != null && range.to != null;
}

export function normalizeRangeResult(res) {
  if (res && !Array.isArray(res) && Array.isArray(res.data)) {
    return {
      items: res.data,
      total: typeof res.pagination?.total === "number" ? res.pagination.total : res.data.length,
      pagination: res.pagination || null,
    };
  }
  const items = Array.isArray(res) ? res : [];
  return { items, total: items.length, pagination: null };
}

export async function fetchRangedList(path, range) {
  const sep = path.includes("?") ? "&" : "?";
  const res = await apiFetch(`${path}${sep}from=${range.from}&to=${range.to}`, { _withPagination: true });
  return normalizeRangeResult(res);
}

// ── Service Exports ──────────────────────────────────────────────────────────

export const gameService = {
  async list(filters = {}) {
    const params = new URLSearchParams();
    if (filters.query) params.set("query", filters.query);
    if (filters.status && filters.status !== "all") params.set("status", filters.status);
    if (filters.subject && filters.subject !== "all") params.set("subject", filters.subject);
    if (filters.category && filters.category !== "all") params.set("category", filters.category);
    if (filters.type && filters.type !== "all") params.set("type", filters.type);
    if (filters.playMode && filters.playMode !== "all") params.set("playMode", filters.playMode);
    if (filters.deliveryMode && filters.deliveryMode !== "all") params.set("deliveryMode", filters.deliveryMode);
    if (filters.templateId && filters.templateId !== "all") params.set("templateId", filters.templateId);
    const hasPaging = filters.from || filters.to;
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    const qs = params.toString();
    if (hasPaging) {
      const res = await apiFetch(`/api/games${qs ? `?${qs}` : ""}`, { _withPagination: true });
      return { items: res?.data || [], pagination: res?.pagination || null };
    }
    return (await apiFetch(`/api/games${qs ? `?${qs}` : ""}`)) || [];
  },
  async get(id) { return apiFetch(`/api/games/${id}`); },
  async getByCode(code) { return apiFetch(`/api/games/code/${encodeURIComponent(code.trim())}`); },
  async create(data) { return apiFetch("/api/games", { method: "POST", body: data }); },
  async update(id, data) { return apiFetch(`/api/games/${id}`, { method: "PUT", body: data }); },
  async setConfig(id, config) { return apiFetch(`/api/games/${id}/config`, { method: "PUT", body: { config } }); },
  async getConfig(id) { return apiFetch(`/api/games/${id}/config`); },
  async getConfigByKey(key, gameId) {
    const qs = gameId ? `?gameId=${encodeURIComponent(gameId)}` : "";
    return apiFetch(`/api/game-configs/${encodeURIComponent(key)}${qs}`);
  },
  async remove(id) { return apiFetch(`/api/games/${id}`, { method: "DELETE" }); },
  async bulkRemove(ids) { return apiFetch("/api/games/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdate(ids, patch) { return apiFetch("/api/games/bulk", { method: "PATCH", body: { ids, patch } }); },
  async removeAll() { return apiFetch("/api/games", { method: "DELETE" }); },
  async duplicate(id) { return apiFetch(`/api/games/${id}/duplicate`, { method: "POST" }); },
  async publish(id) { return apiFetch(`/api/games/${id}/publish`, { method: "POST" }); },
  async listVersions(id) { return apiFetch(`/api/games/${id}/versions`) || []; },
  async getVersionSnapshot(id, version) { return apiFetch(`/api/games/${id}/versions/${version}`); },
  async restoreVersion(id, version) { return apiFetch(`/api/games/${id}/versions/${version}/restore`, { method: "POST" }); },
  async answer(questionId, answerId) { return apiFetch("/api/games/answer", { method: "POST", body: { questionId, answerId } }); },
};

export const gameConfigStore = {
  async get(key) { return apiFetch(`/api/game-configs/${encodeURIComponent(key)}`); },
  async set(key, values) { return apiFetch(`/api/game-configs/${encodeURIComponent(key)}`, { method: "PUT", body: { values } }); },
  async list() { return apiFetch("/api/game-configs") || []; },
};

export const questionService = {
  async listAll(range) { if (hasRange(range)) return fetchRangedList("/api/questions", range); return apiFetch("/api/questions") || []; },
  async listByGame(gameId, { inputMode, from, to } = {}) {
    const params = new URLSearchParams();
    if (inputMode) params.set("inputMode", inputMode);
    const qs = params.toString();
    const path = `/api/questions/game/${gameId}${qs ? `?${qs}` : ""}`;
    if (from != null && to != null) return fetchRangedList(path, { from, to });
    return apiFetch(path) || [];
  },
  async save(gameId, questions) { return apiFetch(`/api/questions/game/${gameId}`, { method: "PUT", body: questions }); },
  async updateOne(gameId, questionId, data) { return apiFetch(`/api/questions/game/${gameId}/${questionId}`, { method: "PATCH", body: data }); },
  async removeOne(gameId, questionId) { return apiFetch(`/api/questions/game/${gameId}/${questionId}`, { method: "DELETE" }); },
  async bulkRemove(items) { const ids = (items || []).map((it) => typeof it === "string" ? it : `${it.gameId}::${it.questionId}`); return apiFetch("/api/questions/bulk", { method: "DELETE", body: { ids } }); },
  async removeAll() { return apiFetch("/api/questions", { method: "DELETE" }); },
};

export const questionBankService = {
  async list(params = {}) { const qs = new URLSearchParams(params).toString(); return apiFetch(`/api/question-banks${qs ? `?${qs}` : ""}`) || []; },
  async listPaged(params = {}) {
    const { from, to, ...filters } = params || {};
    const qs = new URLSearchParams(filters).toString();
    return fetchRangedList(`/api/question-banks${qs ? `?${qs}` : ""}`, { from, to });
  },
  async get(id) { return apiFetch(`/api/question-banks/${encodeURIComponent(id)}`); },
  async stats() { return apiFetch("/api/question-banks/stats"); },
  async create(data) { return apiFetch("/api/question-banks", { method: "POST", body: data }); },
  async createMany(questions, mode = "merge") { return apiFetch("/api/question-banks/bulk", { method: "POST", body: { questions, mode } }); },
  async update(id, data) { return apiFetch(`/api/question-banks/${encodeURIComponent(id)}`, { method: "PUT", body: data }); },
  async remove(id) { return apiFetch(`/api/question-banks/${encodeURIComponent(id)}`, { method: "DELETE" }); },
  async removeAll() { return apiFetch("/api/question-banks", { method: "DELETE" }); },
  async listSets(params = {}) { const qs = new URLSearchParams(params).toString(); return apiFetch(`/api/question-banks/sets${qs ? `?${qs}` : ""}`) || []; },
  async listSetsPaged(params = {}) {
    const { from, to, ...filters } = params || {};
    const qs = new URLSearchParams(filters).toString();
    return fetchRangedList(`/api/question-banks/sets${qs ? `?${qs}` : ""}`, { from, to });
  },
  async getSet(id) { return apiFetch(`/api/question-banks/sets/${encodeURIComponent(id)}`); },
  async createSet(data) { return apiFetch("/api/question-banks/sets", { method: "POST", body: data }); },
  async updateSet(id, data) { return apiFetch(`/api/question-banks/sets/${encodeURIComponent(id)}`, { method: "PUT", body: data }); },
  async removeSet(id) { return apiFetch(`/api/question-banks/sets/${encodeURIComponent(id)}`, { method: "DELETE" }); },
  async bulkRemoveSets(ids) { return apiFetch("/api/question-banks/sets/bulk", { method: "DELETE", body: { ids } }); },
  async checkSetAnswer(setId, questionId, answer) { return apiFetch(`/api/question-banks/sets/${encodeURIComponent(setId)}/check`, { method: "POST", body: { questionId, answer } }); },
  async linkToGame(bankId, gameId) { return apiFetch(`/api/question-banks/${encodeURIComponent(bankId)}/link/${encodeURIComponent(gameId)}`, { method: "POST" }); },
  async bulkLink(bankIds, gameId) { return apiFetch("/api/question-banks/bulk-link", { method: "POST", body: { bankIds, gameId } }); },
  async sync(id) { return apiFetch(`/api/question-banks/${encodeURIComponent(id)}/sync`, { method: "POST" }); },
  async bulkRemove(ids) { return apiFetch("/api/question-banks/bulk", { method: "DELETE", body: { ids } }); },
};

export const resultService = {
  async listByGame(gameId, range) { if (hasRange(range)) return fetchRangedList(`/api/results/game/${gameId}`, range); return apiFetch(`/api/results/game/${gameId}`) || []; },
  async submit(result) { return apiFetch("/api/results", { method: "POST", body: result }); },
  async deleteOrphans() { return apiFetch("/api/results/orphans", { method: "DELETE" }); },
};

export const gamePlayService = {
  async complete(payload) { return apiFetch("/api/game-plays/complete", { method: "POST", body: payload }); },
  async recordAssignment(payload) { return apiFetch("/api/game-plays/assignment", { method: "POST", body: payload }); },
  async rewardCoins(amount) { return apiFetch("/api/game-plays/reward-coins", { method: "POST", body: { amount } }); },
};

export const xpService = {
  async get() { return apiFetch("/api/auth/me/xp"); },
};

export const userService = {
  async list(range, filters = {}) {
    if (hasRange(range)) {
      const p = new URLSearchParams();
      if (filters.q) p.set("q", filters.q);
      if (filters.role && filters.role !== "all") p.set("role", filters.role);
      const qs = p.toString();
      return fetchRangedList(`/api/users${qs ? `?${qs}` : ""}`, range);
    }
    return apiFetch("/api/users") || [];
  },
  async create(data) { return apiFetch("/api/users", { method: "POST", body: data }); },
  /** Seed 25 học sinh mẫu từ file seed trong code vào DB (chỉ admin).
   *  Trả { created, skipped, total, classesCreated, errors }. */
  /** Xóa 5 lớp mẫu + 25 học sinh mẫu của bản seed đầu (chỉ admin, không
   *  đụng user cũ). Trả { deletedStudents, deletedClasses, unassigned, kept }. */
  async remove(id) { return apiFetch(`/api/users/${encodeURIComponent(id)}`, { method: "DELETE" }); },
  async bulkRemove(ids) { return apiFetch("/api/users/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdate(ids, patch) { return apiFetch("/api/users/bulk", { method: "PATCH", body: { ids, patch } }); },
  async getById(id, opts) { return apiFetch(`/api/users/${encodeURIComponent(id)}`, typeof opts === "string" ? {} : (opts || {})); },
  async search(query, opts) { return apiFetch(`/api/users/search?q=${encodeURIComponent(query)}`, typeof opts === "string" ? {} : (opts || {})) || []; },
  async searchDirectory(query, opts) { return apiFetch(`/api/users/directory?q=${encodeURIComponent(query)}`, typeof opts === "string" ? {} : (opts || {})) || []; },
  // Hồ sơ THẬT từ API backend. KHÁC authService.me(): cái đó là phiên BFF
  // (chỉ id/username/name/role/email, KHÔNG có avatar/coins/gender) — dùng
  // nó cho trang Hồ sơ là gốc vụ avatar rơi về SVG mặc định + Xu 0
  // (kiểm chứng production 2026-12-11).
  async getProfile(opts = {}) { return apiFetch("/api/auth/me", opts); },
  async updateProfile(data) {
    // Lựa chọn nhân vật 2D trong avatar/pet đi lên API bằng MÃ SỐ
    // (`c`/`m`) thay cho field chữ — xem lib/pixelCharacters.js.
    const body = { ...data };
    if (body.avatar) body.avatar = encodeSelection(body.avatar);
    if (body.pet) body.pet = encodeSelection(body.pet);
    return apiFetch("/api/auth/me", { method: "PUT", body });
  },
  async resetPassword(id, newPassword) { return apiFetch(`/api/users/${encodeURIComponent(id)}/reset-password`, { method: "PATCH", body: { newPassword } }); },
  async updateRole(id, role) { return apiFetch(`/api/users/${encodeURIComponent(id)}/role`, { method: "PATCH", body: { role } }); },
  async update(id, data) { return apiFetch(`/api/users/${encodeURIComponent(id)}`, { method: "PATCH", body: data }); },
  /** Nhập hàng loạt từ CSV (chỉ admin): rows đã đọc ở client. */
  async importUsers(rows, defaultPassword) { return apiFetch("/api/users/import", { method: "POST", body: { rows, defaultPassword } }); },
  /** Khoá/mở tài khoản tạm thời. */
  async setSuspended(id, suspended, reason) { return apiFetch(`/api/users/${encodeURIComponent(id)}/suspend`, { method: "PATCH", body: { suspended, reason } }); },
};

export const leaderboardService = {
  async list() { return apiFetch("/api/leaderboard") || []; },
  async classRank() { return apiFetch("/api/leaderboard/class"); },
  async weekly() { return apiFetch("/api/leaderboard/weekly"); },
};

export const statsService = {
  async get(daysOrOptions) { const o = typeof daysOrOptions === "object" && daysOrOptions ? daysOrOptions : { days: daysOrOptions }; const p = new URLSearchParams(); if (o.days) p.set("days", o.days); if (o.fields) p.set("fields", Array.isArray(o.fields) ? o.fields.join(",") : o.fields); if (o.scope) p.set("scope", o.scope); const q = p.toString(); return apiFetch(`/api/stats${q ? `?${q}` : ""}`); },
  /** Thống kê tổng quan theo phạm vi tài khoản cho đầu Dashboard. */
  async overview() { return apiFetch("/api/stats/overview"); },
  /** Badge việc cần làm ở menu: đơn chờ + ticket chưa xong + thông báo chưa đọc. */
  async todoCounts() { return apiFetch("/api/stats/todo-counts"); },
  /** Tổng Xu & Tiến trình một nguồn (ví + XP chuẩn + progress) cho CoinManagement. */
  async coinProgress() { return apiFetch("/api/stats/coin-progress"); },
};

export const templateService = {
  async list(range, filters = {}) {
    if (hasRange(range)) {
      const p = new URLSearchParams();
      if (filters.q) p.set("q", filters.q);
      if (filters.status && filters.status !== "all") p.set("status", filters.status);
      if (filters.sort) p.set("sort", filters.sort);
      const qs = p.toString();
      return fetchRangedList(`/api/templates${qs ? `?${qs}` : ""}`, range);
    }
    return apiFetch("/api/templates") || [];
  },
  async get(id) { return apiFetch(`/api/templates/${encodeURIComponent(id)}`); },
  async getBySlug(slug) { return apiFetch(`/api/templates/slug/${encodeURIComponent(slug)}`); },
  async create(data) { return apiFetch("/api/templates", { method: "POST", body: data }); },
  async update(id, data) { return apiFetch(`/api/templates/${encodeURIComponent(id)}`, { method: "PUT", body: data }); },
  async remove(id) { return apiFetch(`/api/templates/${encodeURIComponent(id)}`, { method: "DELETE" }); },
  async bulkRemove(ids) { return apiFetch("/api/templates/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdate(ids, patch) { return apiFetch("/api/templates/bulk", { method: "PATCH", body: { ids, patch } }); },
  async removeAll() { return apiFetch("/api/templates", { method: "DELETE" }); },
  async cleanupDuplicates() { return apiFetch("/api/templates/cleanup-duplicates", { method: "POST" }); },
};

export const seedService = {
};

export async function downloadApiFile(path, fallbackName = "eduplay-backup.json", method = "POST") {
  const headers = {};
  const sessionToken = getStoredSessionToken();
  if (sessionToken) headers["x-bff-session"] = sessionToken;
  const res = await fetch(`${APP_BASE}${path}`, { method, credentials: "include", headers });
  if (!res.ok) {
    let payload = null;
    try { payload = await res.json(); } catch { /* body không phải JSON */ }
    throw new Error(payload?.msg || payload?.message || `Lỗi ${res.status}`);
  }
  const blob = await res.blob();
  const name = res.headers.get("content-disposition")?.match(/filename="?([^";]+)"?/i)?.[1] || fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { name, size: blob.size };
}

export const systemService = {
  async status(refresh = false) { return apiFetch(`/api/system/status${refresh ? "?refresh=1" : ""}`, { _retries: 0, timeoutMs: 25000 }); },
  async storage() { return apiFetch("/api/system/storage", { _retries: 0, timeoutMs: 25000 }); },
  async scan({ page = 1, perPage = 50, force = false } = {}) { return apiFetch("/api/system/scan", { method: "POST", body: { page, perPage, force }, _retries: 0, timeoutMs: 180000 }); },
  async getConfig() { return apiFetch("/api/system/config"); },
  async saveConfig(patch) { return apiFetch("/api/system/config", { method: "PUT", body: patch }); },
  async logs(q = {}) { const p = new URLSearchParams(); for (const [k, v] of Object.entries(q)) if (v !== "" && v != null && v !== "all") p.set(k, v); return apiFetch(`/api/system/logs?${p}`, { _withPagination: true }); },
  async dataQuality() { return apiFetch("/api/system/data-quality", { _retries: 0, timeoutMs: 60000 }); },
  async backup() { return downloadApiFile("/api/system/backup"); },
  async deleteData(scope, confirm) { return apiFetch("/api/system/danger/delete", { method: "POST", body: { scope, confirm }, _retries: 0, timeoutMs: 180000 }); },
  async listBackups() { return apiFetch("/api/system/backups", { _retries: 0 }); },
  async createBackup() { return apiFetch("/api/system/backups", { method: "POST", body: {}, _retries: 0, timeoutMs: 180000 }); },
  async downloadBackupSnapshot(id) { return downloadApiFile(`/api/system/backups/${encodeURIComponent(id)}/download`, "eduplay-backup.json", "GET"); },
  async restoreBackup(id, confirm) { return apiFetch(`/api/system/backups/${encodeURIComponent(id)}/restore`, { method: "POST", body: { confirm }, _retries: 0, timeoutMs: 180000 }); },
  async listTrash() { return apiFetch("/api/system/trash", { _retries: 0 }); },
  async restoreTrash(batchId) { return apiFetch(`/api/system/trash/${encodeURIComponent(batchId)}/restore`, { method: "POST", body: {}, _retries: 0, timeoutMs: 180000 }); },
  async purgeTrash(batchId, confirm) { return apiFetch(`/api/system/trash/${encodeURIComponent(batchId)}/purge`, { method: "POST", body: { confirm }, _retries: 0, timeoutMs: 60000 }); },
  async publicConfig({ fresh = false } = {}) { return apiFetch("/api/public-config", fresh ? { _noCache: true } : {}); },
};

export const gameProgressService = {
  async listGames() { return apiFetch("/api/users/me/games") || []; },
  async getGame(gameId) { return apiFetch(`/api/users/me/games/${encodeURIComponent(gameId)}`); },
  async upsertGame(gameId, data) { return apiFetch(`/api/users/me/games/${encodeURIComponent(gameId)}`, { method: "PUT", body: data }); },
  async addExperience(gameId, amount) { return apiFetch(`/api/users/me/games/${encodeURIComponent(gameId)}/experience`, { method: "POST", body: { amount } }); },
  async incrementPlay(gameId) { return apiFetch(`/api/users/me/games/${encodeURIComponent(gameId)}/play`, { method: "POST" }); },
  async addInventoryItem(gameId, itemId, quantity = 1) { return apiFetch(`/api/users/me/games/${encodeURIComponent(gameId)}/inventory`, { method: "POST", body: { itemId, quantity } }); },
  async removeInventoryItem(gameId, itemId, quantity = 1) { return apiFetch(`/api/users/me/games/${encodeURIComponent(gameId)}/inventory/${encodeURIComponent(itemId)}?quantity=${quantity}`, { method: "DELETE" }); },
};

export const adminGameProgressService = {
  async listAll(range) { if (hasRange(range)) return fetchRangedList("/api/users/game-progress", range); return apiFetch("/api/users/game-progress") || []; },
  async updateProgress(id, data) { return apiFetch(`/api/users/game-progress/${encodeURIComponent(id)}`, { method: "PUT", body: data }); },
  async updateSaveState(id, gameState) { return apiFetch(`/api/users/game-progress/${encodeURIComponent(id)}/state`, { method: "PUT", body: { gameState } }); },
  async removeProgress(id) { return apiFetch(`/api/users/game-progress/${encodeURIComponent(id)}`, { method: "DELETE" }); },
};

export const examResultService = {
  async create(data) { return apiFetch("/api/users/me/exam-results", { method: "POST", body: data }); },
  async mine() { return apiFetch("/api/users/me/exam-results") || []; },
};

/** Trang chủ: /api/home chỉ trả updatedAt/checkedAt + versions từng
 *  nhóm, không notifications/chi tiết. Nhóm nào version lệch bản
 *  localStorage mới gọi API GET riêng của nhóm đó — xem
 *  lib/homeCatalogCache.js. catalog(group) chỉ cho games/templates/
 *  plantTypes; điểm danh/quà ngày API riêng, chỉ học sinh. */
export const homeService = {
  async get() { return apiFetch("/api/home"); },
  async catalog(group) { return apiFetch(`/api/home/catalog/${encodeURIComponent(group)}`); },
};

export const spinWheelService = {
  async status() { return apiFetch("/api/spin-wheel/status", { _noCache: true }); },
  async spin() { return apiFetch("/api/spin-wheel", { method: "POST" }); },
  async getConfig() { return apiFetch("/api/spin-wheel/config", { _noCache: true }); },
  async saveConfig(values) { return apiFetch("/api/spin-wheel/config", { method: "PUT", body: { values } }); },
};
export const walletService = {
  async get() { return apiFetch("/api/auth/me/wallet"); },
  async addCoins(amount) { return apiFetch("/api/auth/me/wallet", { method: "POST", body: { coins: amount } }); },
  async addStars(amount) { return apiFetch("/api/auth/me/wallet", { method: "POST", body: { stars: amount } }); },
  async exchange(direction, amount) { return apiFetch("/api/auth/me/wallet/exchange", { method: "POST", body: { direction, amount } }); },
  async claimDailyGift() { return apiFetch("/api/auth/me/wallet/daily-gift", { method: "POST" }); },
  async redeem(achievementId) { return apiFetch("/api/auth/me/wallet/redeem", { method: "POST", body: { achievementId } }); },
};

export const ticketService = {
  async get() { return apiFetch("/api/auth/me/tickets"); },
  async add(amount) { return apiFetch("/api/auth/me/tickets", { method: "POST", body: { amount } }); },
  async use(ticketId) { return apiFetch(`/api/auth/me/tickets/${encodeURIComponent(ticketId)}/use`, { method: "POST" }); },
};

// Thú cưng đọc ở API riêng (Nguyên chốt 2026-12-10: /auth/me không còn
// kèm `pet`). Response gồm trạng thái nuôi + `look` = bộ đồ DressUp.
export const myPetService = {
  async get() { return apiFetch("/api/users/me/pet"); },
};

export const imageService = {
  async upload(file, folder = "edu-game") {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);
    const res = await fetch(`${APP_BASE}/api/images/upload`, {
      method: "POST",
      credentials: "include",
      headers: { ...(getStoredSessionToken() ? { "x-bff-session": getStoredSessionToken() } : {}) },
      body: form,
    });
    const json = await res.json();
    if (!res.ok || !json.status) throw new Error(json.msg || "Lỗi upload");
    return json.data;
  },
  async uploadMultiple(files, folder = "edu-game") {
    const form = new FormData();
    files.forEach(f => form.append("files", f));
    form.append("folder", folder);
    const res = await fetch(`${APP_BASE}/api/images/upload-multiple`, {
      method: "POST",
      credentials: "include",
      headers: { ...(getStoredSessionToken() ? { "x-bff-session": getStoredSessionToken() } : {}) },
      body: form,
    });
    const json = await res.json();
    if (!res.ok || !json.status) throw new Error(json.msg || "Lỗi upload");
    return json.data;
  },
  async list({ folder, from, to } = {}) {
    const params = new URLSearchParams();
    if (folder) params.set("folder", folder);
    if (from != null && to != null) {
      params.set("from", from);
      params.set("to", to);
      const res = await apiFetch(`/api/images?${params.toString()}`, { _withPagination: true });
      const { items, total, pagination } = normalizeRangeResult(res);
      return { images: items, total, pagination };
    }
    const qs = params.toString();
    return apiFetch(`/api/images${qs ? `?${qs}` : ""}`);
  },
  async search(q) { return apiFetch(`/api/images/search?q=${encodeURIComponent(q)}`); },
  async remove(publicId) { return apiFetch(`/api/images/${encodeURIComponent(publicId)}`, { method: "DELETE" }); },
  async removeMany(ids) { return apiFetch("/api/images", { method: "DELETE", body: { ids } }); },
  async claimUnowned(folder = "edu-game") { return apiFetch("/api/images/claim-unowned", { method: "POST", body: { folder } }); },
};

export const gameEventService = {
  async send(eventData) { return apiFetch("/api/game-events", { method: "POST", body: eventData }); },
};

export const dailyTaskService = {
  async list() { return apiFetch("/api/daily-tasks") || []; },
};

export const notificationService = {
  async list(unreadOnly = false) { return apiFetch(`/api/notifications${unreadOnly ? "?unread=true" : ""}`) || []; },
  // Banner trên cùng: CHỈ thông báo Trung tâm admin/giáo viên gửi
  // (toàn web/lớp/cá nhân), không gồm kết bạn/mời chơi/tin nhắn.
  async listBanner() { return apiFetch("/api/notifications?source=broadcast") || []; },
  async unreadCount() { return apiFetch("/api/notifications/unread-count"); },
  async markRead(id) { return apiFetch(`/api/notifications/${id}/read`, { method: "POST" }); },
  async ack(id) { return apiFetch(`/api/hub/notifications/${id}/ack`, { method: "POST" }); },
  async markAllRead() { return apiFetch("/api/notifications/read-all", { method: "POST" }); },
  async markAllBannerRead() { return apiFetch("/api/notifications/read-all?source=broadcast", { method: "POST" }); },
  async registerDevice(token, deviceType = "WEB") { return apiFetch("/api/notifications/device-token", { method: "POST", body: { token, deviceType } }); },
  async removeDevice(token) { return apiFetch("/api/notifications/device-token", { method: "DELETE", body: { token } }); },
  async testPush() { return apiFetch("/api/notifications/test-push", { method: "POST" }); },
  async deleteAll() { return apiFetch("/api/notifications/all", { method: "DELETE" }); },
  async deleteBulk(ids) { return apiFetch("/api/notifications/bulk", { method: "DELETE", body: { ids } }); },
  async resetDevices() { return apiFetch("/api/notifications/devices/reset", { method: "DELETE" }); },
};

export const hubService = {
  async teacherToday() { return apiFetch("/api/hub/teacher/today"); },
  async unacked() { return apiFetch("/api/hub/teacher/unacked") || []; },
  async remindUnacked(ids) { return apiFetch("/api/hub/teacher/unacked/remind", { method: "POST", body: { ids } }); },
  async parentToday() { return apiFetch("/api/hub/parent/today"); },
  async parentPrefs() { return apiFetch("/api/hub/parent/prefs"); },
  async saveParentPrefs(prefs) { return apiFetch("/api/hub/parent/prefs", { method: "PUT", body: prefs }); },
  async adminParentPrefs(parentId) { return apiFetch(`/api/hub/admin/parents/${parentId}/prefs`); },
  async saveAdminParentPrefs(parentId, prefs) { return apiFetch(`/api/hub/admin/parents/${parentId}/prefs`, { method: "PUT", body: prefs }); },
  async sendDigest() { return apiFetch("/api/hub/parent/digest/send", { method: "POST", body: {} }); },
  async zaloStatus() { return apiFetch("/api/zalo/admin/status"); },
  async zaloOauthUrl() { return apiFetch("/api/zalo/admin/oauth-url"); },
  async zaloRefresh() { return apiFetch("/api/zalo/admin/refresh", { method: "POST", body: {} }); },
  async zaloSaveTemplate(templateId) { return apiFetch("/api/zalo/admin/template", { method: "PUT", body: { templateId } }); },
  async zaloTest(payload) { return apiFetch("/api/zalo/admin/test", { method: "POST", body: payload }); },
  async calendarIcs() {
    const res = await apiFetchRaw("/api/hub/parent/calendar.ics");
    if (!res.ok) throw new Error("Không tải được lịch");
    return res.blob();
  },
};

export const classService = {
  async list(range, filters = {}) {
    if (hasRange(range)) {
      const q = filters.q ? `?q=${encodeURIComponent(filters.q)}` : "";
      return fetchRangedList(`/api/classes${q}`, range);
    }
    return apiFetch("/api/classes") || [];
  },
  async get(id) { return apiFetch(`/api/classes/${id}`); },
  async create(data) { return apiFetch("/api/classes", { method: "POST", body: data }); },
  async update(id, data) { return apiFetch(`/api/classes/${id}`, { method: "PUT", body: data }); },
  async delete_(id) { return apiFetch(`/api/classes/${id}`, { method: "DELETE" }); },
  async bulkRemove(ids) { return apiFetch("/api/classes/bulk", { method: "DELETE", body: { ids } }); },
  async join(code) { return apiFetch("/api/classes/join", { method: "POST", body: { code } }); },
  async getStudents(id, range, filters = {}) {
    if (hasRange(range)) {
      const q = filters.q ? `?q=${encodeURIComponent(filters.q)}` : "";
      return fetchRangedList(`/api/classes/${id}/students${q}`, range);
    }
    return apiFetch(`/api/classes/${id}/students`) || [];
  },
  async removeStudent(classId, studentId) { return apiFetch(`/api/classes/${classId}/students/${studentId}`, { method: "DELETE" }); },
  async bulkRemoveStudents(classId, ids) { return apiFetch(`/api/classes/${classId}/students/bulk`, { method: "DELETE", body: { ids } }); },
  /** Học sinh chưa có lớp dùng được (định nghĩa chung phía server, khớp
   *  studentsWithoutClass ở Tổng quan) — Điểm danh dùng làm nhóm ảo. */
  async getUnassignedStudents() { return apiFetch("/api/classes/unassigned-students") || []; },
  /** Đặt lại mật khẩu toàn bộ học sinh của lớp. payload { mode: "shared"|"random", password? }.
   *  Trả { count, students: [{ username, name, password }] }. */
  async resetStudentPasswords(id, payload) { return apiFetch(`/api/classes/${id}/reset-student-passwords`, { method: "POST", body: payload }); },
  /** Chuyển năm học: tạo lớp mới + chuyển toàn bộ học sinh + lưu trữ lớp cũ. */
  async promote(id, payload) { return apiFetch(`/api/classes/${id}/promote`, { method: "POST", body: payload }); },
  /** Báo cáo tổng hợp lớp (điểm bài tập + điểm danh) để xuất Excel. */
  async report(id) { return apiFetch(`/api/classes/${id}/report`); },
  /** Chia nhóm + chỗ ngồi theo lớp thật: giáo viên/admin ghi, học sinh lớp mình đọc. */
  async getOrganization(id) { return apiFetch(`/api/classes/${id}/organization`); },
  async saveOrganization(id, payload) { return apiFetch(`/api/classes/${id}/organization`, { method: "PUT", body: payload }); },
};

export const heatmapService = {
  async getClassHeatmap(classId) { return apiFetch(`/api/heatmap/class/${classId}`); },
};

export const remediationService = {
  async preview(classId, topic) { return apiFetch(`/api/remediation/preview?classId=${encodeURIComponent(classId)}&topic=${encodeURIComponent(topic)}`); },
  async createPack({ classId, topic, studentIds, lessonId }) { return apiFetch("/api/remediation/packs", { method: "POST", body: { classId, topic, studentIds, ...(lessonId ? { lessonId } : {}) } }); },
};

export const eventService = {
  async listAdmin(range) { if (hasRange(range)) return fetchRangedList("/api/events/admin", range); return apiFetch("/api/events/admin") || []; },
  async topics() { return apiFetch("/api/events/admin/topics") || []; },
  async create(data) { return apiFetch("/api/events/admin", { method: "POST", body: data }); },
  async update(id, data) { return apiFetch(`/api/events/admin/${id}`, { method: "PUT", body: data }); },
  async setEnabled(id, enabled) { return apiFetch(`/api/events/admin/${id}/enabled`, { method: "PATCH", body: { enabled } }); },
  async remove(id) { return apiFetch(`/api/events/admin/${id}`, { method: "DELETE" }); },
  async bulkRemove(ids) { return apiFetch("/api/events/admin/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdate(ids, patch) { return apiFetch("/api/events/admin/bulk", { method: "PATCH", body: { ids, patch } }); },
  async leaderboard(id) { return apiFetch(`/api/events/admin/${id}/leaderboard`); },
  async finalize(id) { return apiFetch(`/api/events/admin/${id}/finalize`, { method: "POST", body: {} }); },
  async active() { return apiFetch("/api/events/active") || []; },
  async detail(id) { return apiFetch(`/api/events/${id}`); },
};

export const assignmentService = {
  async list(classId, range) { const path = classId ? `/api/assignments?classId=${classId}` : "/api/assignments"; if (hasRange(range)) return fetchRangedList(path, range); return apiFetch(path) || []; },
  async get(id) { return apiFetch(`/api/assignments/${id}`); },
  async create(data) { return apiFetch("/api/assignments", { method: "POST", body: data }); },
  async join(code) { return apiFetch("/api/assignments/join", { method: "POST", body: { code } }); },
  async resolve(codeOrId) { return apiFetch(`/api/assignments/resolve/${encodeURIComponent(codeOrId)}`); },
  async preview(id) { return apiFetch(`/api/assignments/${encodeURIComponent(id)}/preview`); },
  async start(id, { guestName } = {}) { return apiFetch(`/api/assignments/${id}/start`, { method: "POST", body: { guestName } }); },
  async getMySubmission(id, { guestName } = {}) { const qs = guestName ? `?guestName=${encodeURIComponent(guestName)}` : ""; return apiFetch(`/api/assignments/${id}/my-submission${qs}`); },
  async submit(id, submissionId, answers, { guestName } = {}) { return apiFetch(`/api/assignments/${id}/submit`, { method: "POST", body: { submissionId, answers, guestName } }); },
  async getResult(id, { guestName, showCorrectAnswer } = {}) { const params = new URLSearchParams(); if (guestName) params.set("guestName", guestName); if (showCorrectAnswer) { params.set("final", "true"); params.set("correctShow", "true"); } const qs = params.toString() ? `?${params.toString()}` : ""; return apiFetch(`/api/assignments/${id}/result${qs}`); },
  async getStats(id) { return apiFetch(`/api/assignments/${id}/stats`); },
  async getSubmissions(id, range) { if (hasRange(range)) return fetchRangedList(`/api/assignments/${id}/submissions`, range); return apiFetch(`/api/assignments/${id}/submissions`) || []; },
  async getMyCompleted() { return apiFetch("/api/assignments/my-completed") || []; },
  async close(id) { return apiFetch(`/api/assignments/${id}/close`, { method: "PUT" }); },
  async update(id, data) { return apiFetch(`/api/assignments/${id}`, { method: "PUT", body: data }); },
  async delete_(id) { return apiFetch(`/api/assignments/${id}`, { method: "DELETE" }); },
  async bulkRemove(ids) { return apiFetch("/api/assignments/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdate(ids, patch) { return apiFetch("/api/assignments/bulk", { method: "PATCH", body: { ids, patch } }); },
  async duplicate(id, classIds, deadline) { return apiFetch(`/api/assignments/${id}/duplicate`, { method: "POST", body: { classIds, ...(deadline !== undefined ? { deadline } : {}) } }); },
};

export const gardenService = {
  async get() { return apiFetch("/api/garden"); },
  async getPlantTypes() { return apiFetch("/api/plant-types"); },
  async bulkRemovePlantTypes(ids) { return apiFetch("/api/plant-types/bulk", { method: "DELETE", body: { ids } }); },
  async spinPlant(slotIndex, requestId) { return apiFetch("/api/garden/spin-plant", { method: "POST", body: { slotIndex, requestId } }); },
  async updateSpinChances(chances) { return apiFetch("/api/plant-types/spin-chances", { method: "PUT", body: { chances } }); },
  async harvest(slotIndex) { return apiFetch("/api/garden/harvest", { method: "POST", body: { slotIndex } }); },
  async water(slotIndex) { return apiFetch("/api/garden/water", { method: "POST", body: { slotIndex } }); },
  async remove(slotIndex) { return apiFetch("/api/garden/remove", { method: "POST", body: { slotIndex } }); },
  async getInventory() { return apiFetch("/api/garden/inventory"); },
  async buyItem(itemId) { return apiFetch("/api/garden/buy-item", { method: "POST", body: { itemId } }); },
  async useItem(itemId, slotIndex) { return apiFetch("/api/garden/use-item", { method: "POST", body: { itemId, ...(slotIndex!==undefined&&slotIndex!==null?{slotIndex}:{}) } }); },
  async getCatalog() { return apiFetch("/api/garden/catalog"); },
  async updateCatalogItem(itemId, patch) { return apiFetch(`/api/garden/catalog/${encodeURIComponent(itemId)}`, { method: "PUT", body: patch }); },
  async createCatalogItem(item) { return apiFetch("/api/garden/catalog", { method: "POST", body: item }); },
  async deleteCatalogItem(itemId) { return apiFetch(`/api/garden/catalog/${encodeURIComponent(itemId)}`, { method: "DELETE" }); },
  async consumeBonusSpin() { return apiFetch("/api/garden/consume-bonus-spin", { method: "POST" }); },
  async getWater() { return apiFetch("/api/garden/water"); },
  async syncWater(waterDrops) { return apiFetch("/api/garden/water/sync", { method: "POST", body: { waterDrops } }); },
};

export const reminderService = {
  async list(params) {
    if (hasRange(params)) {
      const qs = new URLSearchParams();
      if (params.triggered != null) qs.set("triggered", String(params.triggered));
      if (params.q) qs.set("q", params.q);
      const s = qs.toString();
      return fetchRangedList(`/api/reminders${s ? `?${s}` : ""}`, params);
    }
    return apiFetch("/api/reminders") || [];
  },
  async getDue() { return apiFetch("/api/reminders/due") || []; },
  async getUpcoming(minutes) { return apiFetch(`/api/reminders/upcoming?minutes=${minutes || 60}`) || []; },
  async bulkRemove(ids) { return apiFetch("/api/reminders/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdate(ids, patch) { return apiFetch("/api/reminders/bulk", { method: "PATCH", body: { ids, patch } }); },
};

export const supportService = {
  async create(data) { return apiFetch("/api/support/tickets", { method: "POST", body: data }); },
  async mine() { return apiFetch("/api/support/tickets/mine") || []; },
  async assigned(range) {
    if (hasRange(range)) return fetchRangedList("/api/support/tickets/assigned", range);
    return apiFetch("/api/support/tickets/assigned") || [];
  },
  async updateAssigned(id, data) { return apiFetch(`/api/support/tickets/assigned/${encodeURIComponent(id)}`, { method: "PATCH", body: data }); },
  async list(range) {
    if (hasRange(range)) return fetchRangedList("/api/support/admin/tickets", range);
    return apiFetch("/api/support/admin/tickets") || [];
  },
  async update(id, data) { return apiFetch(`/api/support/admin/tickets/${encodeURIComponent(id)}`, { method: "PATCH", body: data }); },
  async remove(id) { return apiFetch(`/api/support/admin/tickets/${encodeURIComponent(id)}`, { method: "DELETE" }); },
  async bulkRemoveTickets(ids) { return apiFetch("/api/support/admin/tickets/bulk", { method: "DELETE", body: { ids } }); },
  async bulkUpdateTickets(ids, patch) { return apiFetch("/api/support/admin/tickets/bulk", { method: "PATCH", body: { ids, patch } }); },
  async createReport(data) { return apiFetch("/api/support/reports", { method: "POST", body: data }); },
  async listReports(range) {
    if (hasRange(range)) return fetchRangedList("/api/support/admin/reports", range);
    return apiFetch("/api/support/admin/reports") || [];
  },
  async updateReport(id, data) { return apiFetch(`/api/support/admin/reports/${encodeURIComponent(id)}`, { method: "PATCH", body: data }); },
};

export const permissionService = {
  async catalog(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/api/permissions/catalog${qs ? `?${qs}` : ""}`, { _withPagination: true });
  },
  async catalogAll() {
    const res = await this.catalog({ from: 1, to: 1000 });
    return res?.data || [];
  },
  async listRolePermissions(roleRef, params = {}) {
    const qs = new URLSearchParams({ role_id: roleRef, per_page: 500, ...params }).toString();
    const res = await apiFetch(`/api/rolePermissions?${qs}`, { _withPagination: true });
    return res?.data || [];
  },
  async grantRolePermissions(roleRef, permissionIds) {
    return apiFetch("/api/rolePermissions", { method: "POST", body: { role_id: roleRef, ids: permissionIds } });
  },
  async syncRolePermissions(roleRef, permissionIds) {
    return apiFetch(`/api/rolePermissions/${encodeURIComponent(roleRef)}`, { method: "PUT", body: { permission_ids: permissionIds } });
  },
  async revokeRolePermissions(roleRef, permissionIds) {
    return apiFetch("/api/rolePermissions", { method: "DELETE", body: { role_id: roleRef, permission_ids: permissionIds } });
  },
  async listRoles(range) {
    if (hasRange(range)) {
      const { items } = await fetchRangedList("/api/permissions/roles", range);
      return items;
    }
    return apiFetch("/api/permissions/roles") || [];
  },
  async getRole(key) { return apiFetch(`/api/permissions/roles/${encodeURIComponent(key)}`); },
  async createRole(data) { return apiFetch("/api/permissions/roles", { method: "POST", body: data }); },
  async updateRole(key, data) { return apiFetch(`/api/permissions/roles/${encodeURIComponent(key)}`, { method: "PUT", body: data }); },
  async deleteRole(key) { return apiFetch(`/api/permissions/roles/${encodeURIComponent(key)}`, { method: "DELETE" }); },
  async bulkDeleteRoles(keys) { return apiFetch("/api/permissions/roles/bulk", { method: "DELETE", body: { ids: keys } }); },
  async rolesPaged(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/api/roles${qs ? `?${qs}` : ""}`, { _withPagination: true });
  },
  async permissionsPaged(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/api/permissions/catalog${qs ? `?${qs}` : ""}`, { _withPagination: true });
  },
  async createAllPermissions() {
    return apiFetch("/api/permissions/all", { method: "POST" });
  },
  async createPermission(data) {
    return apiFetch("/api/permissions", { method: "POST", body: data });
  },
  async updatePermission(id, data) {
    return apiFetch(`/api/permissions/${encodeURIComponent(id)}`, { method: "PUT", body: data });
  },
};

export const learningPathService = {
  async map() { return apiFetch("/api/learning-path/map", { _noCache: true }); },
  async placement(subject) { return apiFetch(`/api/learning-path/placement${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`, { _noCache: true }); },
  async submitPlacement(subject, answers) { return apiFetch("/api/learning-path/placement/submit", { method: "POST", body: { subject, answers } }); },
  async practice(skill, mode = "practice") { return apiFetch(`/api/learning-path/practice?skill=${encodeURIComponent(skill)}&mode=${mode}`, { _noCache: true }); },
  async submitPractice(answers, mode = "practice") { return apiFetch("/api/learning-path/practice/submit", { method: "POST", body: { answers, mode } }); },
  async dueReviews() { return apiFetch("/api/learning-path/review/due", { _noCache: true }); },
  async answerReview(id, payload) { return apiFetch(`/api/learning-path/review/${encodeURIComponent(id)}/answer`, { method: "POST", body: payload }); },
};

export const wrongAnswersService = {
  async list() { return apiFetch("/api/wrong-answers", { _noCache: true }); },
  async create(payload) { return apiFetch("/api/wrong-answers", { method: "POST", body: payload }); },
  async bulkRemove(ids) { return apiFetch("/api/wrong-answers/bulk", { method: "DELETE", body: { ids } }); },
  async mastered(id) { return apiFetch(`/api/wrong-answers/${encodeURIComponent(id)}/mastered`, { method: "POST" }); },
};

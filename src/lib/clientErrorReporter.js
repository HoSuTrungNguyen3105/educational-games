/**
 * clientErrorReporter.js — bắt lỗi JS phía client và gửi về backend
 * (POST /api/client-errors) để admin xem ở trang "Lỗi hệ thống".
 * Giới hạn: tối đa 5 lỗi/phút, lỗi trùng message trong 1 phút chỉ gửi
 * 1 lần; lỗi khi gửi thì bỏ qua im lặng, không bao giờ làm vỡ app.
 */
import { APP_BASE } from "../services/api.js";

const MAX_PER_MINUTE = 5;
let sentAt = [];
const seen = new Map(); // message -> timestamp lần gửi gần nhất
let installed = false;

function csrfToken() {
  const row = document.cookie.split("; ").find((c) => c.startsWith("csrf_token="));
  return row ? decodeURIComponent(row.slice("csrf_token=".length)) : "";
}

function report(message, stack, source) {
  try {
    const msg = String(message || "").slice(0, 500).trim();
    if (!msg) return;
    const now = Date.now();
    sentAt = sentAt.filter((t) => now - t < 60_000);
    if (sentAt.length >= MAX_PER_MINUTE) return;
    if (now - (seen.get(msg) || 0) < 60_000) return;
    seen.set(msg, now);
    sentAt.push(now);
    fetch(`${APP_BASE}/api/client-errors`, {
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        ...(csrfToken() ? { "x-csrf-token": csrfToken() } : {}),
      },
      body: JSON.stringify({
        message: msg,
        stack: String(stack || "").slice(0, 4000),
        url: window.location.href.slice(0, 500),
        userAgent: navigator.userAgent.slice(0, 300),
        source,
      }),
    }).catch(() => {});
  } catch { /* báo lỗi không được phép gây lỗi */ }
}

export function installClientErrorReporter() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (e) => {
    report(e.message || e.error?.message, e.error?.stack, "window.onerror");
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    report(r?.message || String(r || "Unhandled rejection"), r?.stack, "unhandledrejection");
  });
}

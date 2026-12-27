// services/n8nService.js
//
// Kết nối n8n tự host (máy nhà của admin, công khai qua Tailscale Funnel)
// cho trang Quản lý AI & Tự động hoá:
//   - URL n8n: system_config `automation.n8nUrl` (admin sửa được ở trang
//     Quản lý AI; không hard-code địa chỉ nội bộ trong source).
//   - API key: CHỈ ở biến môi trường N8N_API_KEY (secret, không lưu DB,
//     không trả ra frontend). Tạo key trong n8n: Settings → n8n API.
//   - Mọi lệnh gọi đi qua REST API v1 của n8n (/api/v1/...) với header
//     X-N8N-API-KEY. Lỗi kết nối (máy nhà tắt, Funnel dừng) được dịch
//     thành thông điệp thân thiện — trạng thái "không kết nối được" là
//     BÌNH THƯỜNG khi máy nhà đang tắt, không phải lỗi của web.

import { config } from "../config.js";
import { get as getConfigValue } from "./systemConfigService.js";

const TIMEOUT_MS = 12_000;

export async function getN8nBaseUrl() {
  try {
    const v = String((await getConfigValue("automation.n8nUrl", { fresh: true })) || "").trim();
    if (/^https?:\/\/[^\s]+$/.test(v)) return v.replace(/\/+$/, "");
  } catch {
    // đọc cấu hình lỗi → chưa cấu hình
  }
  return "";
}

export function n8nConfigured() {
  return !!(config.n8n?.apiKey && String(config.n8n.apiKey).trim());
}

async function n8nFetch(path, { method = "GET", body } = {}) {
  const base = await getN8nBaseUrl();
  if (!base) throw new Error("Chưa cấu hình địa chỉ n8n — admin nhập ở trang Quản lý AI.");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${base}/api/v1${path}`, {
      method,
      headers: {
        "X-N8N-API-KEY": String(config.n8n.apiKey).trim(),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body == null ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) {
      const msg = data?.message || `n8n trả lỗi HTTP ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (e) {
    if (e?.status) throw e;
    const err = new Error(
      "Không kết nối được n8n — máy nhà đang tắt hoặc Tailscale Funnel chưa chạy. Bật máy nhà + Funnel rồi thử lại."
    );
    err.status = 502;
    err.unreachable = true;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Trạng thái kết nối cho trang Quản lý AI — không bao giờ ném lỗi. */
export async function getN8nStatus() {
  const url = await getN8nBaseUrl();
  const configured = n8nConfigured();
  if (!configured) {
    return {
      url, configured: false, reachable: false, workflowCount: null,
      detail: "Chưa cấu hình N8N_API_KEY trên server (Render → Environment). Tạo API key trong n8n: Settings → n8n API, rồi đặt biến này và deploy lại backend.",
    };
  }
  try {
    await n8nFetch("/workflows?limit=1");
    return {
      url, configured: true, reachable: true, workflowCount: null,
      detail: "Đã kết nối được n8n.",
    };
  } catch (e) {
    return {
      url, configured: true, reachable: false, workflowCount: null,
      detail: e?.unreachable
        ? "Không kết nối được n8n — máy nhà đang tắt hoặc Funnel chưa chạy."
        : `n8n phản hồi lỗi: ${e?.message || e}`,
    };
  }
}

/** Danh sách workflow trong n8n (id, tên, đang bật?, cập nhật lúc). */
export async function listN8nWorkflows() {
  const data = await n8nFetch("/workflows?limit=100");
  const rows = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  return rows.map((w) => ({
    id: String(w.id),
    name: String(w.name || "(không tên)"),
    active: w.active === true,
    updatedAt: w.updatedAt || null,
    createdAt: w.createdAt || null,
  }));
}

/** Bật/tắt một workflow (n8n API: POST /workflows/:id/activate|deactivate). */
export async function setN8nWorkflowActive(id, active) {
  const safeId = encodeURIComponent(String(id || ""));
  if (!safeId) throw new Error("Thiếu id workflow.");
  await n8nFetch(`/workflows/${safeId}/${active ? "activate" : "deactivate"}`, { method: "POST" });
  return { id: String(id), active: !!active };
}

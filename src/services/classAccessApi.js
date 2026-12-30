import { apiFetch } from "./api.js";

// Client cho /api/class-access (mục 9): mã QR lớp/phụ huynh có hạn +
// nhập Excel xem trước. Mã gốc chỉ trả khi tạo hoặc reveal cho người quản lý.
export const classAccessApi = {
  /** { kind: 'class'|'parent', classId?, studentId?, expiresInHours?, maxUses?, label? } */
  async createCode(data) {
    return apiFetch("/class-access/codes", { method: "POST", body: data });
  },
  async listCodes({ classId, studentId } = {}) {
    const params = new URLSearchParams();
    if (classId) params.set("classId", classId);
    if (studentId) params.set("studentId", studentId);
    const qs = params.toString();
    return apiFetch(`/class-access/codes${qs ? `?${qs}` : ""}`, { _noCache: true }) || [];
  },
  async revealCode(id) {
    return apiFetch(`/class-access/codes/${encodeURIComponent(id)}/reveal`, { _noCache: true });
  },
  async reopenCode(id, password) {
    return apiFetch(`/class-access/codes/${encodeURIComponent(id)}/reopen`, { method: "POST", body: { password } });
  },
  async revokeCodes(ids) {
    return apiFetch("/class-access/codes/bulk-revoke", { method: "POST", body: { ids } });
  },
  async peek(code) {
    return apiFetch("/class-access/peek", { method: "POST", body: { code } });
  },
  async redeem(code) {
    return apiFetch("/class-access/redeem", { method: "POST", body: { code } });
  },
  async importPreview(rows, { defaultClassId, defaultPassword } = {}) {
    return apiFetch("/class-access/import/preview", {
      method: "POST", body: { rows, defaultClassId, defaultPassword },
    });
  },
  async importCommit(rows, { defaultClassId, defaultPassword } = {}) {
    return apiFetch("/class-access/import/commit", {
      method: "POST", body: { rows, defaultClassId, defaultPassword },
    });
  },
};

/** Link QR mở ra: trang dùng mã tự nhận diện vai trò sau đăng nhập. */
export function joinCodeUrl(code) {
  const clean = String(code || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (typeof window === "undefined") return `#/join-code/${clean}`;
  return `${window.location.origin}${window.location.pathname}#/join-code/${clean}`;
}

/** Mã quét QR đang chờ dùng (giữ qua bước đăng nhập/đăng ký). */
export const PENDING_JOIN_CODE_KEY = "edu_pending_join_code";

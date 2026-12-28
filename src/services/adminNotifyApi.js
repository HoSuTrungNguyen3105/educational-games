import { apiFetch } from "./api.js";

// API phía quản trị cho đợt 2026-12-11: trung tâm gửi thông báo +
// cảnh báo học sinh cần chú ý. Backend: routes/notifications.js (broadcast)
// và routes/stats.js (student-alerts), đều chặn teacher/admin.
export const adminNotifyApi = {
  async sendBroadcast(data) {
    return apiFetch("/notifications/broadcast", { method: "POST", body: data });
  },
  async listBroadcasts() {
    return apiFetch("/notifications/broadcasts") || [];
  },
  async deleteBroadcasts(ids) {
    return apiFetch("/notifications/broadcasts", { method: "DELETE", body: { ids } });
  },
  async scheduleBroadcast(data) {
    return apiFetch("/notifications/scheduled", { method: "POST", body: data });
  },
  async listScheduled() {
    return apiFetch("/notifications/scheduled") || [];
  },
  async cancelScheduled(id) {
    return apiFetch(`/notifications/scheduled/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async bulkCancelScheduled(ids) {
    return apiFetch("/notifications/scheduled/bulk", { method: "DELETE", body: { ids } });
  },
  async previewBroadcast(data) {
    return apiFetch("/notifications/broadcast/preview", { method: "POST", body: data });
  },
  async listDrafts() {
    return apiFetch("/notifications/broadcast-drafts") || [];
  },
  async saveDraft(data) {
    return apiFetch("/notifications/broadcast-drafts", { method: "POST", body: data });
  },
  async deleteDraft(id) {
    return apiFetch(`/notifications/broadcast-drafts/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
  async bulkDeleteDrafts(ids) {
    return apiFetch("/notifications/broadcast-drafts/bulk", { method: "DELETE", body: { ids } });
  },
  async studentAlerts(thresholds = {}) {
    const p = new URLSearchParams();
    for (const key of ["inactiveDays", "overdueMin", "dropPoints", "minAnswered"]) {
      if (thresholds[key] != null && thresholds[key] !== "") p.set(key, thresholds[key]);
    }
    const qs = p.toString();
    return apiFetch(`/stats/student-alerts${qs ? `?${qs}` : ""}`);
  },
};

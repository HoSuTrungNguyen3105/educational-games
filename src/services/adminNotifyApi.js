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
  async studentAlerts() {
    return apiFetch("/stats/student-alerts");
  },
};

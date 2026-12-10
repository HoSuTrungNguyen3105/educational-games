import { apiFetch } from "./api.js";

// Client cho API phụ huynh (/api/parents) — đợt 3.
// Liên kết bằng mã 6 số của học sinh; báo cáo chỉ đọc được khi đã liên kết
// (backend kiểm tra bản ghi parentLinks ở từng request).
export const parentApi = {
  /** Đăng ký tài khoản phụ huynh; linkCode không bắt buộc. */
  async register(data) {
    return apiFetch("/parents/register", { method: "POST", body: data });
  },

  // ── Phía học sinh ──
  async myLinkCode() {
    return apiFetch("/parents/link-code");
  },
  async generateLinkCode() {
    return apiFetch("/parents/link-code", { method: "POST", body: {} });
  },
  async myParents() {
    return apiFetch("/parents/my-parents") || [];
  },
  async unlinkParent(parentId) {
    return apiFetch(`/parents/my-parents/${parentId}`, { method: "DELETE" });
  },

  // ── Phía phụ huynh ──
  async link(code) {
    return apiFetch("/parents/link", { method: "POST", body: { code } });
  },
  async children() {
    return apiFetch("/parents/children") || [];
  },
  async unlinkChild(studentId) {
    return apiFetch(`/parents/children/${studentId}`, { method: "DELETE" });
  },
  async report(studentId) {
    return apiFetch(`/parents/children/${studentId}/report`);
  },
  /** [{ user: { id, username, name }, since }] — người con đã chặn (chỉ đọc). */
  async childBlockedUsers(studentId) {
    return apiFetch(`/parents/children/${studentId}/blocked-users`) || [];
  },
  // ── Trang phụ huynh style admin: dữ liệu của con đã liên kết ──
  /** Bản đồ nhiệt điểm mù của riêng con { class, students, topics, cells, alerts, questionStats, hasData }. */
  async childHeatmap(studentId) {
    return apiFetch(`/parents/children/${studentId}/heatmap`);
  },
  /** Lịch học tuần của lớp con { class, entries } (chỉ đọc). */
  async childSchedule(studentId) {
    return apiFetch(`/parents/children/${studentId}/schedule`);
  },
  /** Bài tập cô giáo đã giao + trạng thái nộp của con { class, assignments }. */
  async childAssignments(studentId) {
    return apiFetch(`/parents/children/${studentId}/assignments`);
  },
  /** Nhiệm vụ ngày của con { scope, tasks, completedCount, totalCount }. */
  async childDailyTasks(studentId) {
    return apiFetch(`/parents/children/${studentId}/daily-tasks`);
  },
  /** Báo cáo tuần của con: 7 ngày gần nhất so với 7 ngày trước. */
  async childWeeklyReport(studentId) {
    return apiFetch(`/parents/children/${studentId}/weekly-report`);
  },
  /** Giới hạn giờ chơi phụ huynh đã đặt cho con. */
  async childControls(studentId) {
    return apiFetch(`/parents/children/${studentId}/controls`);
  },
  async setChildControls(studentId, data) {
    return apiFetch(`/parents/children/${studentId}/controls`, { method: "PUT", body: data });
  },
  /** Học sinh tự hỏi cổng chơi game (giới nghiêm/giới hạn phút) của mình. */
  async myPlayGate() {
    return apiFetch("/parents/my-controls");
  },
  /** Đặt lại mật khẩu cho con đã liên kết (backend kiểm tra liên kết → 403 nếu chưa). */
  async resetChildPassword(studentId, password) {
    return apiFetch(`/parents/children/${studentId}/reset-password`, { method: "POST", body: { password } });
  },

  // ── Duyệt kết bạn (đợt An toàn cho bé 2) ──
  // Công tắc theo từng con (mặc định tắt) nằm ở `friendApprovalRequired`
  // trong danh sách children(). Bật thì lời mời của con bị giữ chờ duyệt.
  async setFriendApproval(studentId, enabled) {
    return apiFetch(`/parents/children/${studentId}/friend-approval`, {
      method: "PUT",
      body: { enabled },
    });
  },
  /** [{ id, direction: "outgoing"|"incoming", user, createdAt }] */
  async pendingFriendRequests(studentId) {
    return apiFetch(`/parents/children/${studentId}/friend-requests`) || [];
  },
  async approveFriendRequest(studentId, requestId) {
    return apiFetch(`/parents/children/${studentId}/friend-requests/${requestId}/approve`, { method: "POST" });
  },
  async rejectFriendRequest(studentId, requestId) {
    return apiFetch(`/parents/children/${studentId}/friend-requests/${requestId}/reject`, { method: "POST" });
  },
};

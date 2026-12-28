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
  /** Chi tiết từng câu bài con đã nộp của một bài tập (đáp án con + đáp án đúng). */
  async childAssignmentDetail(studentId, assignmentId) {
    return apiFetch(`/parents/children/${studentId}/assignments/${assignmentId}/detail`);
  },
  /** Nhiệm vụ ngày của con { scope, tasks, completedCount, totalCount }. */
  async remindChild(studentId, kind, refId) {
    return apiFetch(`/parents/children/${studentId}/reminders`, { method: "POST", body: { kind, refId } });
  },
  async childDailyTasks(studentId) {
    return apiFetch(`/parents/children/${studentId}/daily-tasks`);
  },
  /** Báo cáo tuần của con: 7 ngày gần nhất so với 7 ngày trước. */
  async childWeeklyReport(studentId) {
    return apiFetch(`/parents/children/${studentId}/weekly-report`);
  },
  /** Tiến độ English B1 con đã đồng bộ (không gồm bản ghi âm). */
  async childEnglishB1(studentId) {
    return apiFetch(`/parents/children/${studentId}/english-b1`);
  },
  /** Công tắc nhận báo cáo tuần tự động { enabled, email, lastWeekSent }. */
  async weeklyReportPreference() {
    return apiFetch("/parents/weekly-report/preference");
  },
  async setWeeklyReportPreference(enabled) {
    return apiFetch("/parents/weekly-report/preference", {
      method: "PUT",
      body: { enabled },
    });
  },
  /** Admin chạy gửi báo cáo tuần ngay; force=true gửi lại cả tuần đã gửi. */
  async runWeeklyReport({ force = false } = {}) {
    return apiFetch("/parents/weekly-report/run", { method: "POST", body: { force: force === true } });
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
  // ── Sổ liên lạc điện tử (đợt 20/12/2026) ──
  async childAttendance(studentId, month) {
    const q = month ? `?month=${encodeURIComponent(month)}` : "";
    return apiFetch(`/contact-book/children/${studentId}/attendance${q}`);
  },
  async createLeaveRequest(studentId, data) {
    return apiFetch(`/contact-book/children/${studentId}/leave-requests`, { method: "POST", body: data });
  },
  async myLeaveRequests() {
    return apiFetch("/contact-book/leave-requests") || [];
  },
  async childComments(studentId) {
    return apiFetch(`/contact-book/children/${studentId}/comments`) || [];
  },
  async childMessages(studentId) {
    return apiFetch(`/contact-book/children/${studentId}/messages`) || [];
  },
  async childGoals(studentId) {
    return apiFetch(`/contact-book/children/${studentId}/goals`) || [];
  },
  async createGoal(studentId, data) {
    return apiFetch(`/contact-book/children/${studentId}/goals`, { method: "POST", body: data });
  },
  async updateGoal(goalId, data) {
    return apiFetch(`/contact-book/goals/${encodeURIComponent(goalId)}`, { method: "PUT", body: data });
  },
  async deleteGoal(goalId) {
    return apiFetch(`/contact-book/goals/${encodeURIComponent(goalId)}`, { method: "DELETE" });
  },
  async deleteGoals(ids) {
    return apiFetch("/contact-book/goals/bulk", { method: "DELETE", body: { ids } });
  },
  async childLoginHistory(studentId) {
    return apiFetch(`/contact-book/children/${studentId}/login-history`) || [];
  },
  async revokeChildSessions(studentId) {
    return apiFetch(`/contact-book/children/${studentId}/revoke-sessions`, { method: "POST", body: {} });
  },
  async sendChildMessage(studentId, content) {
    return apiFetch(`/contact-book/children/${studentId}/messages`, { method: "POST", body: { content } });
  },
  async rejectFriendRequest(studentId, requestId) {
    return apiFetch(`/parents/children/${studentId}/friend-requests/${requestId}/reject`, { method: "POST" });
  },

  // ── Admin quản lý phụ huynh (backend chốt requireRoles admin) ──
  async adminParents({ q = "", status = "all" } = {}) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status && status !== "all") params.set("status", status);
    const qs = params.toString();
    return apiFetch(`/parents/admin/parents${qs ? `?${qs}` : ""}`, { _noCache: true });
  },
  async adminSearchStudents(q = "", limit = 50) {
    const params = new URLSearchParams({ q, limit: String(limit) });
    return apiFetch(`/parents/admin/students?${params}`, { _noCache: true }) || [];
  },
  async adminLinkChild(parentId, studentId, relationship) {
    return apiFetch(`/parents/admin/parents/${encodeURIComponent(parentId)}/children`, {
      method: "POST", body: { studentId, relationship },
    });
  },
  async adminUpdateLink(parentId, studentId, data) {
    return apiFetch(`/parents/admin/parents/${encodeURIComponent(parentId)}/children/${encodeURIComponent(studentId)}`, {
      method: "PATCH", body: data,
    });
  },
  async adminUnlinkChild(parentId, studentId) {
    return apiFetch(`/parents/admin/parents/${encodeURIComponent(parentId)}/children/${encodeURIComponent(studentId)}`, { method: "DELETE" });
  },
  async adminPreviewParent(parentId) {
    return apiFetch(`/parents/admin/parents/${encodeURIComponent(parentId)}/preview`, { _noCache: true });
  },
  async adminUpdateParent(parentId, data) {
    return apiFetch(`/parents/admin/parents/${encodeURIComponent(parentId)}`, { method: "PATCH", body: data });
  },
};

// Phía giáo viên/admin của sổ liên lạc.
export const contactBookApi = {
  async leaveRequests() { return apiFetch("/contact-book/leave-requests") || []; },
  async decideLeave(id, approve) {
    return apiFetch(`/contact-book/leave-requests/${encodeURIComponent(id)}/decide`, { method: "PATCH", body: { approve } });
  },
  async inbox() { return apiFetch("/contact-book/inbox") || []; },
  async students({ q = "", classId = "" } = {}) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (classId) params.set("classId", classId);
    const qs = params.toString();
    return apiFetch(`/contact-book/students${qs ? `?${qs}` : ""}`) || [];
  },
  async studentMessages(studentId, parentId) {
    const qs = parentId ? `?parentId=${encodeURIComponent(parentId)}` : "";
    return apiFetch(`/contact-book/students/${studentId}/messages${qs}`) || [];
  },
  async sendStudentMessage(studentId, content, parentId) {
    return apiFetch(`/contact-book/students/${studentId}/messages`, {
      method: "POST", body: { content, ...(parentId ? { parentId } : {}) },
    });
  },
  async updateThread(studentId, data) {
    return apiFetch(`/contact-book/students/${studentId}/thread`, { method: "PATCH", body: data });
  },
  async studentComments(studentId) { return apiFetch(`/contact-book/students/${studentId}/comments`) || []; },
  async createComment(studentId, content) {
    return apiFetch(`/contact-book/students/${studentId}/comments`, { method: "POST", body: { content } });
  },
};

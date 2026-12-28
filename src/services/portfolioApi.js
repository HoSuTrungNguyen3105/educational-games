import { apiFetch } from "./api.js";

// Client cho API portfolio của bé (/api/portfolio) — mục 8.
// Quyền xem/comment chốt ở Backend: bé xem của mình, phụ huynh xem con
// đã liên kết, giáo viên xem học sinh lớp mình dạy, admin xem tất cả.
export const portfolioApi = {
  /** Portfolio của chính học sinh đang đăng nhập. */
  mine() {
    return apiFetch("/portfolio/me");
  },
  /** Portfolio của một học sinh (phụ huynh/giáo viên/admin theo quyền). */
  ofStudent(studentId) {
    return apiFetch(`/portfolio/students/${encodeURIComponent(studentId)}`);
  },
  /** Bé tự thêm mục { title, description, kind, linkUrl, imageUrl }. */
  addEntry(data) {
    return apiFetch("/portfolio/me/entries", { method: "POST", body: data });
  },
  /** Xoá mục tự thêm — một request { ids: [...] } kể cả khi xoá một mục. */
  deleteEntries(ids) {
    return apiFetch("/portfolio/me/entries/bulk", { method: "DELETE", body: { ids } });
  },
  /** Lưu ghim/ẩn { pinnedKeys, hiddenKeys }. */
  saveState(pinnedKeys, hiddenKeys) {
    return apiFetch("/portfolio/me/state", {
      method: "PUT", body: { pinnedKeys, hiddenKeys },
    });
  },
  /** Nhận xét { body, entryKey? } vào portfolio của học sinh. */
  comment(studentId, body, entryKey = null) {
    return apiFetch(`/portfolio/students/${encodeURIComponent(studentId)}/comments`, {
      method: "POST", body: { body, entryKey },
    });
  },
  /** Xoá nhận xét của mình — một request { ids: [...] }. */
  deleteComments(ids) {
    return apiFetch("/portfolio/comments/bulk", { method: "DELETE", body: { ids } });
  },
};

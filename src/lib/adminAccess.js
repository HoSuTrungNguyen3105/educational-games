import { SECTIONS } from "./sidebarMenu.js";
import { hasPermission } from "../config/roles.js";

/**
 * Nguồn sự thật duy nhất cho "ai thấy/vào được mục quản trị nào":
 * sidebar dùng để ẩn menu, TeacherApp dùng để chặn mở thẳng URL.
 * Trước đây hai nơi không dùng chung nên giáo viên thiếu quyền vẫn mở
 * được trang bằng link trực tiếp rồi mới thấy API báo lỗi bên trong.
 */
export function canSeeMenuItem(user, item) {
  if (!item) return true;
  const role = user?.role;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : null;
  const features = Array.isArray(user?.features) ? user.features : null;
  // Anime Theme: chỉ admin + anime_theme.view — không cho đường tắt
  // `features` bỏ qua quyền (API /anime-theme/access chốt lại ở server).
  // Quản lý phụ huynh chứa SĐT/email + liên kết con: chỉ admin, khớp API.
  if (item.id === "admin-parents") return role === "admin";
  if (item.permission === "anime_theme.view") {
    return role === "admin" &&
      (permissions ? permissions.includes("*") || permissions.includes(item.permission) : hasPermission(role, item.permission));
  }
  return Boolean(features?.includes(item.id)) ||
    !item.permission ||
    (permissions ? permissions.includes("*") || permissions.includes(item.permission) : hasPermission(role, item.permission));
}

const MENU_BY_ID = new Map(
  SECTIONS.flatMap((section) => section.items).map((item) => [item.id, item]),
);

/* Trang con (sửa / chi tiết / editor) không có mục menu riêng: xét quyền
 * theo trang cha tương ứng trong sidebar. */
const CHILD_PARENT = {
  "admin-edit": "admin-library",
  "admin-results": "admin-library",
  "admin-template-new": "admin-templates",
  "admin-template-edit": "admin-templates",
  "admin-lesson-creator-generate": "admin-lesson-creator",
  "admin-lesson-creator-edit": "admin-lesson-creator",
  "admin-studio": "admin-ai-studio",
  "admin-studio-edit": "admin-lesson-creator",
  "admin-document-edit": "admin-documents",
  "admin-pdf-editor-edit": "admin-pdf-editor",
  "admin-all-questions": "admin-question-bank",
  "admin-class-students": "admin-classes",
  "admin-assignment-new": "admin-assignments",
  "admin-assignment-edit": "admin-assignments",
  "admin-assignment-detail": "admin-assignments",
  // Route cũ của Trung tâm liên lạc: xét quyền theo mục gộp; từng tab
  // bên trong tự ẩn theo vai trò và API vẫn chặn ở máy chủ.
  "admin-chat": "admin-communication",
  "admin-notifications": "admin-communication",
  "admin-support": "admin-communication",
  "admin-teacher-support": "admin-communication",
  "admin-avatar-template": "admin-avatar-items",
  "admin-body-custom": "admin-avatar-items",
  // Trang Giám sát hệ thống: id menu không có tiền tố admin- nên phải ánh xạ
  // tay, nếu không guard không tìm thấy mục menu và cho qua mọi vai trò
  // (API /api/system/* vẫn chốt settings.view ở server).
  "admin-system-status": "system-status",
};

/** Mục menu (kèm quyền cần) của một trang admin, null nếu trang không gắn quyền menu. */
export function adminPageGuard(page) {
  return MENU_BY_ID.get(CHILD_PARENT[page] || page) || null;
}

export function canAccessAdminPage(user, page) {
  return canSeeMenuItem(user, adminPageGuard(page));
}

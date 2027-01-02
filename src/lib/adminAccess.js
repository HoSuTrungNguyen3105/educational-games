import { SECTIONS } from "./sidebarMenu.js";
import { hasPermission } from "../config/roles.js";

/**
 * Nguồn sự thật duy nhất cho "ai thấy/vào được mục quản trị nào":
 * sidebar dùng để ẩn menu, TeacherApp dùng để chặn mở thẳng URL.
 * Trước đây hai nơi không dùng chung nên giáo viên thiếu quyền vẫn mở
 * được trang bằng link trực tiếp rồi mới thấy API báo lỗi bên trong.
 */
/* Quyền dự phòng cho mục menu chưa khai `permission` trong sidebarMenu
 * (route mới thêm sau): thu hồi quyền tương ứng thì menu + URL trực tiếp
 * cùng bị chặn, không còn mặc định cho qua mọi vai trò vào được dashboard.
 * Giá trị là danh sách quyền thay thế — có MỘT là đủ (quyền route mới
 * kiểu lessons.view, hoặc quyền cũ tương đương để không khoá giáo viên
 * trước khi catalog mới được seed). */
const FALLBACK_PERMISSIONS = {
  "admin-classes": ["classes.view"],
  "admin-class-access": ["classes.view"],
  "admin-class-tools": ["class_tools.view", "classes.view"],
  "admin-schedule": ["classes.view"],
  "admin-attendance": ["attendance.view"],
  "admin-assignments": ["assignments.view"],
  "admin-contact-book": ["attendance.view", "reports.view"],
  "admin-morning-assistant": ["attendance.view", "reports.view"],
  "admin-class-ops": ["attendance.view", "reports.view"],
  "admin-reminders": ["reminders.view"],
  "admin-lesson-creator": ["lessons.view", "questions.view"],
  "admin-documents": ["documents.view", "templates.view"],
  "admin-document-templates": ["documents.view", "templates.view"],
  "admin-pdf-editor": ["documents.view", "templates.view"],
  "admin-images": ["images.view"],
  "admin-avatar-items": ["avatar_items.view"],
  "admin-pet-catalog": ["pet_catalog.view"],
  "admin-plant-types": ["plant_types.view"],
  "admin-upload-items": ["upload_items.view"],
  "admin-ai-studio": ["reports.view"],
  "admin-curriculum": ["curriculum.view", "games.manage"],
  "admin-gradebook": ["gradebook.view", "games.manage"],
  "admin-settings": ["settings.view"],
  "admin-audit-logs": ["audit_logs.view"],
  "admin-client-errors": ["client_errors.view", "games.manage"],
  "admin-system-status": ["settings.view"],
  "admin-dev-api": ["settings.view"],
};

/* Trang chỉ admin, kể cả khi vai trò khác được cấp quyền menu tương ứng
 * (API phía server cũng chốt requireRoles("admin") cho các trang này). */
const ADMIN_ONLY_PAGES = new Set([
  "admin-parents",
  "admin-audit-logs",
  "admin-dev-api",
  "admin-ai-manage",
  "admin-zalo-oa",
  "admin-ai-history",
  "admin-novel-reader",
  "admin-branching-novel",
]);

export function canSeeMenuItem(user, item) {
  if (!item) return false;
  const role = user?.role;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : null;
  const features = Array.isArray(user?.features) ? user.features : null;
  // Anime Theme: chỉ admin + anime_theme.view — không cho đường tắt
  // `features` bỏ qua quyền (API /anime-theme/access chốt lại ở server).
  // Quản lý phụ huynh chứa SĐT/email + liên kết con: chỉ admin, khớp API.
  if (ADMIN_ONLY_PAGES.has(item.id)) {
    if (role !== "admin") return false;
    if (item.id === "admin-parents") return true;
  }
  if (item.permission === "anime_theme.view") {
    return role === "admin" &&
      (permissions ? permissions.includes("*") || permissions.includes(item.permission) : hasPermission(role, item.permission));
  }
  if (features?.includes(item.id)) return true;
  const required = item.permission
    ? [item.permission, ...(FALLBACK_PERMISSIONS[item.id] || [])]
    : (FALLBACK_PERMISSIONS[item.id] || []);
  // Mục không khai quyền và không có dự phòng (Tổng quan): mọi vai trò
  // vào được dashboard đều thấy — TeacherApp đã chặn vai trò ngoài.
  if (!required.length) return role === "admin" || role === "teacher";
  if (permissions) {
    return permissions.includes("*") || required.some((perm) => permissions.includes(perm));
  }
  return required.some((perm) => hasPermission(role, perm));
}

const MENU_BY_ID = new Map(
  SECTIONS.flatMap((section) => section.items).map((item) => [item.id, item]),
);

/* Trang con (sửa / chi tiết / editor) không có mục menu riêng: xét quyền
 * theo trang cha tương ứng trong sidebar. */
const CHILD_PARENT = {
  "admin-edit": "admin-library",
  "admin-results": "admin-library",
  "admin-template-storage": "admin-templates",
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
  // id menu thật là admin-system-status (factory m() tự thêm tiền tố) —
  // ánh xạ cũ tới "system-status" không khớp mục nào nên guard cho qua.
  "admin-template-form": "admin-templates",
  "admin-lesson-generate": "admin-lesson-creator",
  "admin-lesson-edit": "admin-lesson-creator",
  "admin-profile": "admin-dashboard",
};

/** Id mục menu cha của một trang (trang con/detail/tab con -> mục sidebar). */
export function resolveAdminMenuId(page) {
  return CHILD_PARENT[page] || page;
}

/** Mục menu (kèm quyền cần) của một trang admin, null nếu trang không gắn quyền menu. */
export function adminPageGuard(page) {
  return MENU_BY_ID.get(CHILD_PARENT[page] || page) || null;
}

export function canAccessAdminPage(user, page) {
  // Route admin mới chưa gắn menu/quyền: mặc định CHẶN (fail-closed)
  // thay vì cho qua — thêm route phải khai menu hoặc CHILD_PARENT.
  const guard = adminPageGuard(page);
  if (!guard) return false;
  return canSeeMenuItem(user, guard);
}

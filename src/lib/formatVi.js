// Định dạng ngày/số tiếng Việt dùng chung (mục 17) — một chuẩn duy nhất
// cho khu quản trị + Góc phụ huynh, thay các chỗ gọi toLocaleString /
// toLocaleDateString rời rạc (thiếu locale → theo máy người dùng, hoặc
// ngày không đủ 2 chữ số):
//   ngày      dd/MM/yyyy        (vd 05/01/2027)
//   ngày giờ  dd/MM/yyyy HH:mm  (vd 05/01/2027 14:30)
//   giờ       HH:mm
//   số        vi-VN             (vd 1.234.567; thập phân 1,5)
// Giá trị rỗng/không hợp lệ → "—" (truyền fallback khác nếu cần).

const pad2 = (n) => String(n).padStart(2, "0");

function toDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateVN(value, fallback = "—") {
  const d = toDate(value);
  if (!d) return fallback;
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatTimeVN(value, fallback = "—") {
  const d = toDate(value);
  if (!d) return fallback;
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateTimeVN(value, fallback = "—") {
  const d = toDate(value);
  if (!d) return fallback;
  return `${formatDateVN(d)} ${formatTimeVN(d)}`;
}

const numberFmt = new Intl.NumberFormat("vi-VN");

export function formatNumberVN(value, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? numberFmt.format(n) : fallback;
}

/* ── Nhãn tiếng Việt cho enum ────────────────────────────────────────
   Một nguồn duy nhất: bề mặt nào hiện enum cũng tra ở đây, giá trị lạ
   hiện "Chưa rõ" thay vì mã tiếng Anh thô (giữ mã gốc ở title nếu cần
   truy vết). */
export const ROLE_LABEL = {
  admin: "Quản trị viên", teacher: "Giáo viên",
  parent: "Phụ huynh", student: "Học sinh",
};
export const PUBLISH_STATUS_LABEL = {
  published: "Đã xuất bản", draft: "Bản nháp", archived: "Đã lưu trữ",
  active: "Đang hoạt động", inactive: "Đã tắt",
};
export const TASK_SCOPE_LABEL = {
  DAILY: "Hàng ngày", WEEKLY: "Hàng tuần", TOTAL: "Tổng cộng",
};
export const RARITY_LABEL_VI = {
  common: "Thường", rare: "Hiếm", epic: "Sử thi", legendary: "Huyền thoại",
};
export const AUDIT_ACTION_LABEL = {
  "auth.login": "Đăng nhập",
  "auth.login_fail": "Đăng nhập thất bại",
  "auth.logout": "Đăng xuất",
  "auth.register": "Đăng ký tài khoản",
  "auth.password_change": "Đổi mật khẩu",
  "auth.password_reset_request": "Yêu cầu đặt lại mật khẩu",
  "auth.sessions_revoke": "Thu hồi phiên đăng nhập",
  "template.create": "Tạo mẫu",
  "template.update": "Sửa mẫu",
  "template.delete": "Xoá mẫu",
  "template.delete_all": "Xoá toàn bộ mẫu",
  "template.bulk_delete": "Xoá nhiều mẫu",
  "page.update": "Sửa trang",
  "game.create": "Tạo trò chơi",
  "game.update": "Sửa trò chơi",
  "game.delete": "Xoá trò chơi",
  "game.bulk_delete": "Xoá nhiều trò chơi",
  "user.create": "Tạo tài khoản",
  "user.update": "Sửa tài khoản",
  "user.role": "Đổi vai trò",
  "user.delete": "Xoá tài khoản",
  "user.bulk_delete": "Xoá nhiều tài khoản",
  "user.reset_password": "Đặt lại mật khẩu",
  "role.create": "Tạo vai trò",
  "role.update": "Sửa vai trò / quyền",
  "role.delete": "Xoá vai trò",
  "role.all_permissions": "Đồng bộ quyền toàn truy cập",
  "permission.create": "Tạo quyền",
  "permission.update": "Sửa quyền",
  "role.permissions.grant": "Cấp quyền cho vai trò",
  "role.permissions.sync": "Đồng bộ quyền vai trò",
  "role.permissions.revoke": "Thu hồi quyền vai trò",
  "config.update": "Sửa cấu hình hệ thống",
  "class.organization_update": "Cập nhật tổ chức lớp",
  "ai.admin_query": "Tra cứu quản trị qua AI",
  "ai.chat_logs_delete": "Xoá lịch sử hỏi AI",
  "data.seed": "Chạy seed dữ liệu",
  "support.update": "Cập nhật phiếu hỗ trợ",
  "game_config.write": "Lưu cấu hình game",
  "game_config.delete": "Xoá cấu hình game",
  "system.scan": "Quét hệ thống",
  "data.backup": "Sao lưu dữ liệu",
  "data.delete_scope": "Xoá dữ liệu theo phạm vi",
  "data.restore_snapshot": "Khôi phục bản sao lưu",
  "data.trash_restore": "Khôi phục từ thùng rác",
  "data.trash_purge": "Xoá vĩnh viễn khỏi thùng rác",
  "audit_log.bulk_delete": "Xoá nhiều bản ghi nhật ký",
  "parent.link": "Liên kết phụ huynh - học sinh",
  "parent.unlink": "Gỡ liên kết phụ huynh - học sinh",
  "parent.update": "Cập nhật phụ huynh / liên kết",
  "inventory_catalog.create": "Thêm vật phẩm Kho đồ",
  "inventory_catalog.update": "Sửa vật phẩm Kho đồ",
  "inventory_catalog.delete": "Xoá vật phẩm Kho đồ",
  "inventory_catalog.restore": "Khôi phục vật phẩm Kho đồ",
};

/** Nhãn enum tiếng Việt; giá trị lạ → fallback (mặc định "Chưa rõ"). */
export function enumLabel(map, value, fallback = "Chưa rõ") {
  if (value === null || value === undefined || value === "") return fallback;
  return map?.[value] || fallback;
}

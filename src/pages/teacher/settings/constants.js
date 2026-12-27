
export const label = "constants__label admin-muted-text"
export const box = "constants__field admin-bg-surface"

/** Nhãn tiếng Việt cho hành động trong nhật ký — nguồn chung formatVi. */
export { AUDIT_ACTION_LABEL as ACTION_LABELS } from "../../../lib/formatVi.js";
export const DANGER_SCOPES = [
  { id: 'games', title: 'Xóa tất cả trò chơi', phrase: 'XOA TRO CHOI',
    desc: 'Trò chơi, câu hỏi trong game, kết quả chơi và lịch sử phiên bản game.' },
  { id: 'templates', title: 'Xóa tất cả template', phrase: 'XOA TEMPLATE',
    desc: 'Toàn bộ template game, kèm file HTML và ảnh bìa trên kho lưu trữ.' },
  { id: 'learning', title: 'Xóa dữ liệu học tập', phrase: 'XOA DU LIEU HOC TAP',
    desc: 'Bài học, môn/danh mục, ngân hàng câu hỏi, bài tập, bài nộp, điểm/kết quả, điểm danh và tiến độ đọc.' },
  { id: 'all', title: 'Xóa toàn bộ dữ liệu', phrase: 'XOA TOAN BO DU LIEU',
    desc: 'Mọi dữ liệu vận hành: người dùng, lớp, game, template, học tập, thông báo, pet/vườn, lịch trình… Chỉ giữ tài khoản admin hiện tại, vai trò/quyền, cấu hình hệ thống, nhật ký, cờ seed, bản sao lưu tự động và thùng rác.' },
]

/** Đổi thành true để hiện lại nhánh "Nhật ký hoạt động" (đang tắt như bản cũ). */
export const SHOW_LOGS = false

/** Cây điều hướng: nhóm → nhánh. need: 'view' | 'anime' | (bỏ trống = ai cũng thấy). */
export const NAV = [
  { group: 'Cá nhân', items: [
    { id: 'account', label: 'Tài khoản & mật khẩu' },
    { id: 'security', label: 'Phiên đăng nhập' },
  ] },
  { group: 'Theo dõi hệ thống', items: [
    { id: 'status', label: 'Tình trạng hệ thống', need: 'view' },
    { id: 'storage', label: 'Lưu trữ game', need: 'view' },
    { id: 'scan', label: 'Kiểm tra dữ liệu game', need: 'view' },
    { id: 'logs', label: 'Nhật ký hoạt động', need: 'view', hidden: !SHOW_LOGS },
  ] },
  { group: 'Cấu hình', items: [
    { id: 'general', label: 'Thông tin chung', need: 'view' },
    { id: 'banner', label: 'Banner & ảnh nền', need: 'view' },
    { id: 'notify', label: 'Thông báo', need: 'view' },
    { id: 'ai', label: 'Trợ lý AI', need: 'view' },
  ] },
  { group: 'Giao diện', items: [
    { id: 'appearance', label: 'Màu sắc', need: 'view' },
    { id: 'anime', label: 'Anime Theme', need: 'anime' },
  ] },
  { group: 'Dữ liệu', items: [
    { id: 'local', label: 'Dữ liệu trên máy này' },
    { id: 'danger', label: 'Sao lưu & xóa', need: 'view' },
  ] },
]

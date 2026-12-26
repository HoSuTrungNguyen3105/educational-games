
export const label = "edu-text-11px edu-font-mono edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1"
export const box = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-bg-white edu-text-sm edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-60 edu-transition"

/** Nhãn tiếng Việt cho hành động trong nhật ký. */
export const ACTION_LABELS = {
  'auth.login': 'Đăng nhập',
  'auth.login_fail': 'Đăng nhập thất bại',
  'auth.logout': 'Đăng xuất',
  'auth.register': 'Tạo tài khoản (đăng ký)',
  'auth.password_change': 'Đổi mật khẩu',
  'auth.sessions_revoke': 'Thu hồi phiên đăng nhập',
  'template.create': 'Tạo game',
  'template.update': 'Sửa game',
  'template.delete': 'Xóa game',
  'template.delete_all': 'Xóa toàn bộ game',
  'game.create': 'Tạo trò chơi',
  'game.update': 'Sửa trò chơi',
  'game.delete': 'Xóa trò chơi',
  'user.create': 'Tạo người dùng',
  'user.update': 'Sửa người dùng',
  'user.role': 'Đổi vai trò người dùng',
  'user.delete': 'Xóa người dùng',
  'user.reset_password': 'Đặt lại mật khẩu người dùng',
  'role.create': 'Tạo vai trò',
  'role.update': 'Sửa vai trò / quyền',
  'role.delete': 'Xóa vai trò',
  'role.all_permissions': 'Đồng bộ quyền toàn truy cập',
  'config.update': 'Đổi cấu hình hệ thống',
  'data.seed': 'Chạy seed dữ liệu',
  'game_config.write': 'Lưu cấu hình game',
  'game_config.delete': 'Xóa cấu hình game',
  'support.update': 'Cập phiếu hỗ trợ',
  'system.scan': 'Quét dữ liệu game',
  'data.backup': 'Sao lưu dữ liệu',
  'data.delete_scope': 'Xoá dữ liệu theo phạm vi',
  'data.restore_snapshot': 'Khôi phục bản sao lưu',
  'data.trash_restore': 'Khôi phục từ thùng rác',
  'data.trash_purge': 'Xoá vĩnh viễn khỏi thùng rác',
}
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

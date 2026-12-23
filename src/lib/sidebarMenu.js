import {
  LayoutDashboard, Library, Coins, ClipboardList, Palette, Tag, Bot, BookOpen, BookText, Database,
  House, MessageCircle, GraduationCap, Dices, Flame, CalendarRange, CalendarDays, Shirt, Scissors,
  Leaf, Image, Lock, PenLine, Sparkles, BrainCircuit, GitBranch, History, Cake, PawPrint, Sprout,
  Settings2, LifeBuoy, FileText, FilePenLine, LayoutTemplate, KeyRound, BellRing, TriangleAlert,
  CalendarCheck, NotebookPen, Activity,
} from 'lucide-react'
import { IconAdd, IconBell, IconFile, IconSettings, IconUsers } from '../components/ui/index.js'

/**
 * Factory rút gọn: m(id, label, icon, permission?, route?)
 *  - id    → "admin-<id>"
 *  - route → mặc định "/dashboard/<id>", "" = "/dashboard", bắt đầu bằng "/" = đường dẫn tuyệt đối
 */
const m = (id, label, icon, permission = null, route = id) => ({
  id: `admin-${id}`,
  label,
  icon,
  permission,
  route: route.startsWith('/') ? route : `/dashboard${route && `/${route}`}`,
})

/* Nhóm đầu không có tiêu đề, các nhóm sau có tiêu đề nhỏ. */
export const SECTIONS = [
  {
    id: 'main',
    label: null,
    items: [
      m('dashboard', 'Dashboard', LayoutDashboard, null, ''),
      m('library', 'Trò chơi', Library, 'games.manage'),
      m('create', 'Tạo trò chơi', IconAdd, 'games.manage'),
      m('settings', 'Cài đặt', Settings2),
      m('images', 'Thư viện ảnh', Image),
      m('support', 'Quản lý hỗ trợ', LifeBuoy, 'support_all'),
    ],
  },
  {
    id: 'manage',
    label: 'Quản lý',
    items: [
      m('users', 'Người dùng', IconUsers, 'users.view'),
      m('roles', 'Vai trò', Lock, 'users.view'),
      m('permissions', 'Quyền hạn', KeyRound, 'users.view'),
      m('classes', 'Lớp học', GraduationCap),
      m('class-tools', 'Công cụ lớp học', Dices),
      m('heatmap', 'Bản đồ nhiệt điểm mù', Flame, 'reports.view'),
      m('schedule', 'Lịch học tuần', CalendarDays),
      m('events', 'Sự kiện theo mùa', CalendarRange, 'events.view'),
      m('assignments', 'Bài tập', IconFile),
      m('coins', 'Coin & Progress', Coins, 'coins.manage'),
      m('daily-tasks', 'Nhiệm vụ ngày', ClipboardList, 'daily-tasks.manage'),
      m('reminders', 'Nhắc nhở', IconBell),
      m('notifications', 'Gửi thông báo', BellRing),
      m('student-alerts', 'Học sinh cần chú ý', TriangleAlert, 'reports.view'),
      m('attendance', 'Điểm danh lớp', CalendarCheck),
      m('contact-book', 'Sổ liên lạc', NotebookPen),
      m('chat', 'Tin nhắn', MessageCircle, 'chat'),
      m('teacher-support', 'Hỗ trợ lớp', LifeBuoy, 'support.view', '/teacher-support'),
    ],
  },
  {
    id: 'ai',
    label: 'AI',
    items: [
      m('ai-studio', 'AI Studio', Sparkles),
      m('ai-manage', 'Quản lý AI', Bot, 'reports.delete'),
      m('novel-reader', 'Đọc truyện AI', BookText, 'reports.delete'),
      m('branching-novel', 'Tiểu thuyết phân nhánh AI', GitBranch, 'reports.view', 'novel-reader/branching'),
      m('ai-analysis', 'Phân tích AI', BrainCircuit, 'reports.view'),
      // Chỉ ADMIN xem được (API chốt requireRoles admin). `reports.delete` giáo viên không có.
      m('ai-history', 'Lịch sử hỏi AI', History, 'reports.delete'),
    ],
  },
  {
    id: 'content',
    label: 'Nội dung',
    items: [
      m('question-bank', 'Ngân hàng câu hỏi', Database, 'questions.manage'),
      m('subjects', 'Môn học', BookOpen, 'subjects.manage'),
      m('categories', 'Danh mục', Tag, 'categories.manage'),
      m('templates', 'Mẫu trò chơi', Palette, 'templates.manage'),
      m('template-storage', 'Kho mẫu trò chơi', Database, 'templates.manage'),
      m('birthday', 'Trang sinh nhật', Cake, 'templates.edit'),
      m('lesson-creator', 'Tạo bài học', PenLine, null, 'ai-lesson-creator'),
      m('documents', 'Soạn tài liệu', FileText),
      m('pdf-editor', 'Chỉnh sửa PDF', FilePenLine),
      m('document-templates', 'Thư viện mẫu', LayoutTemplate, null, 'documents/templates'),
    ],
  },
  {
    id: 'avatar',
    label: 'Avatar & Pet',
    items: [
      m('avatar-items', 'Avatar', Shirt),
      m('pet-catalog', 'Danh mục Pet', PawPrint),
      m('plant-types', 'Loại cây', Leaf),
      m('game-config', 'Cấu hình game', IconSettings, 'games.manage'),
      m('vth-config', 'Cấu hình Vườn Thủ Hộ', Sprout, 'games.manage'),
      m('kuroda-stories', 'Cốt truyện Kuroda', BookOpen, 'games.manage'),
      m('curriculum', 'Chương trình theo lớp', GraduationCap, 'games.manage'),
      m('gradebook', 'Sổ điểm', NotebookPen, 'games.manage'),
      m('client-errors', 'Lỗi hệ thống', TriangleAlert, 'games.manage'),
      m('audit-logs', 'Nhật ký thao tác', History, 'games.manage'),
      m('system-status', 'Trạng thái hệ thống', Activity, 'games.manage'),
      // Chỉ admin + anime_theme.view (API chốt lại ở /anime-theme/access).
      m('anime-theme', 'Anime Theme', Palette, 'anime_theme.view'),
      m('upload-items', 'Trích xuất vật phẩm', Scissors),
    ],
  },
]

/* Thanh dưới mobile: 2 mục chính · nút "+" · Trang chủ · Hồ sơ. */
export const MOBILE_MAIN = [
  SECTIONS[0].items[0],
  SECTIONS[0].items[1],
  { id: 'home', label: 'Trang chủ', icon: House, route: '/', permission: null },
]
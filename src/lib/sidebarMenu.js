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
      // MOBILE_MAIN lấy 2 mục đầu tiên, không đổi thứ tự.
      m('dashboard', 'Tổng quan', LayoutDashboard, null, ''),
      m('library', 'Kho trò chơi', Library, 'games.manage'),
      m('create', 'Tạo trò chơi', IconAdd, 'games.manage'),
    ],
  },
  {
    id: 'classroom',
    label: 'Lớp học',
    items: [
      m('classes', 'Quản lý lớp', GraduationCap),
      m('schedule', 'Lịch học tuần', CalendarDays),
      m('attendance', 'Điểm danh lớp', CalendarCheck),
      m('assignments', 'Giao bài tập', IconFile),
      m('curriculum', 'Chương trình học', GraduationCap, 'games.manage'),
      m('class-tools', 'Công cụ lớp học', Dices),
    ],
  },
  {
    id: 'results',
    label: 'Kết quả học tập',
    items: [
      m('gradebook', 'Sổ điểm lớp', NotebookPen, 'games.manage'),
      m('heatmap', 'Điểm mù kiến thức', Flame, 'reports.view'),
      m('student-alerts', 'Học sinh cần chú ý', TriangleAlert, 'reports.view'),
    ],
  },
  {
    id: 'communication',
    label: 'Liên lạc & Hỗ trợ',
    items: [
      m('chat', 'Hộp tin nhắn', MessageCircle, 'chat'),
      m('contact-book', 'Sổ liên lạc', NotebookPen),
      m('notifications', 'Gửi thông báo', BellRing),
      m('reminders', 'Lịch nhắc nhở', IconBell),
      m('teacher-support', 'Hỗ trợ lớp học', LifeBuoy, 'support.view', '/teacher-support'),
      m('support', 'Quản lý hỗ trợ', LifeBuoy, 'support_all'),
    ],
  },
  {
    id: 'content',
    label: 'Học liệu',
    items: [
      m('subjects', 'Quản lý môn học', BookOpen, 'subjects.manage'),
      m('categories', 'Quản lý danh mục', Tag, 'categories.manage'),
      m('question-bank', 'Ngân hàng câu hỏi', Database, 'questions.manage'),
      m('lesson-creator', 'Soạn bài học', PenLine, null, 'ai-lesson-creator'),
      m('documents', 'Soạn tài liệu', FileText),
      m('document-templates', 'Mẫu tài liệu', LayoutTemplate, null, 'documents/templates'),
      m('pdf-editor', 'Chỉnh sửa PDF', FilePenLine),
      m('images', 'Thư viện ảnh', Image),
    ],
  },
  {
    id: 'games',
    label: 'Trò chơi',
    items: [
      m('templates', 'Mẫu trò chơi', Palette, 'templates.manage'),
      m('template-storage', 'Kho mẫu trò chơi', Database, 'templates.manage'),
      m('game-config', 'Cấu hình game', IconSettings, 'games.manage'),
      m('vth-config', 'Vườn Thủ Hộ', Sprout, 'games.manage'),
      m('kuroda-stories', 'Cốt truyện Kuroda', BookOpen, 'games.manage'),
    ],
  },
  {
    id: 'rewards',
    label: 'Phần thưởng & Pet',
    items: [
      m('coins', 'Xu và tiến độ', Coins, 'coins.manage'),
      m('daily-tasks', 'Nhiệm vụ ngày', ClipboardList, 'daily-tasks.manage'),
      m('avatar-items', 'Vật phẩm Avatar', Shirt),
      m('pet-catalog', 'Danh mục Pet', PawPrint),
      m('plant-types', 'Danh mục cây', Leaf),
      m('upload-items', 'Tách vật phẩm', Scissors),
    ],
  },
  {
    id: 'appearance',
    label: 'Giao diện & Sự kiện',
    items: [
      m('events', 'Sự kiện theo mùa', CalendarRange, 'events.view'),
      m('birthday', 'Trang sinh nhật', Cake, 'templates.edit'),
      // Chỉ admin + anime_theme.view (API chốt lại ở /anime-theme/access).
      m('anime-theme', 'Giao diện Anime', Palette, 'anime_theme.view'),
    ],
  },
  {
    id: 'ai',
    label: 'AI',
    items: [
      m('ai-studio', 'Xưởng sáng tạo AI', Sparkles),
      m('ai-manage', 'Quản lý AI', Bot, 'reports.delete'),
      m('ai-analysis', 'Phân tích AI', BrainCircuit, 'reports.view'),
      // Chỉ ADMIN xem được (API chốt requireRoles admin). `reports.delete` giáo viên không có.
      m('ai-history', 'Lịch sử hỏi AI', History, 'reports.delete'),
      m('novel-reader', 'Đọc truyện AI', BookText, 'reports.delete'),
      m('branching-novel', 'Truyện rẽ nhánh AI', GitBranch, 'reports.view', 'novel-reader/branching'),
    ],
  },
  {
    id: 'accounts',
    label: 'Tài khoản',
    items: [
      m('users', 'Người dùng', IconUsers, 'users.view'),
      m('parents', 'Phụ huynh', IconUsers, 'users.manage'),
      m('roles', 'Nhóm vai trò', Lock, 'users.view'),
      m('permissions', 'Quyền truy cập', KeyRound, 'users.view'),
    ],
  },
  {
    id: 'system',
    label: 'Hệ thống',
    items: [
      m('settings', 'Cài đặt chung', Settings2),
      m('system-status', 'Giám sát hệ thống', Activity, 'games.manage'),
      m('client-errors', 'Lỗi hệ thống', TriangleAlert, 'games.manage'),
      m('audit-logs', 'Nhật ký thao tác', History, 'games.manage'),
    ],
  },
]

/* Thanh dưới mobile: 2 mục chính · nút "+" · Trang chủ · Hồ sơ. */
export const MOBILE_MAIN = [
  SECTIONS[0].items[0],
  SECTIONS[0].items[1],
  { id: 'home', label: 'Trang chủ', icon: House, route: '/', permission: null },
]
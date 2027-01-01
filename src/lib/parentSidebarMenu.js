import {
  LayoutDashboard, Users, Flame, CalendarDays,
  ClipboardList, ListChecks, Bell, Gamepad2, Settings, BarChart3, MoonStar,
  CalendarCheck, FileText, NotebookPen, MessageCircle, Target, History,
  BookOpen,
} from 'lucide-react'

/**
 * JSON menu Góc phụ huynh — cùng cấu trúc với `sidebarMenu.js` của khu quản
 * trị (SECTIONS / MOBILE_MAIN) để truyền thẳng vào DashboardSidebar, nhưng
 * mọi route đều nằm dưới `/parent/`:
 *   - `route` rỗng → `/parent` (Tổng quan)
 *   - còn lại     → `/parent/<id>`
 */
const p = (id, label, icon, route = id, freshness = null) => ({
  id,
  label,
  icon,
  freshness,
  route: route ? `/parent/${route}` : '/parent',
})

/* Nhóm đầu không có tiêu đề (giống menu quản trị); các nhóm sau có tiêu đề
 * nhỏ, bấm tiêu đề để thu gọn / mở rộng (MenuSection của DashboardSidebar). */
export const PARENT_SECTIONS = [
  {
    id: 'main',
    label: null,
    items: [
      // PARENT_MOBILE_MAIN lấy 4 mục đầu tiên, không đổi thứ tự.
      p('overview', 'Tổng quan của con', LayoutDashboard, ''),
      p('today', 'Hôm nay của các con', CalendarCheck),
      p('weekly-report', 'Báo cáo tuần', BarChart3),
      p('children', 'Quản lí con', Users),
      p('heatmap', 'Bản đồ nhiệt điểm mù', Flame),
    ],
  },
  {
    id: 'learning',
    label: 'Học tập của con',
    items: [
      p('schedule', 'Lịch học tuần', CalendarDays),
      p('assignments', 'Bài tập đã giao', ClipboardList),
      p('daily-tasks', 'Nhiệm vụ ngày', ListChecks),
      p('english-b1', 'English B1 của con', BookOpen),
      p('attendance', 'Điểm danh của con', CalendarCheck),
      p('goals', 'Mục tiêu & thưởng', Target),
      p('class-ops', 'Lớp học & gia đình', Target, 'class-ops', 'update:2027-01-01-tro-li-sang-rieng'),
      p('controls', 'Giới hạn giờ chơi', MoonStar),
    ],
  },
  {
    id: 'communication',
    label: 'Trao đổi & thông báo',
    items: [
      p('comments', 'Nhận xét giáo viên', NotebookPen),
      p('messages', 'Nhắn giáo viên', MessageCircle),
      p('leave', 'Xin nghỉ học', FileText),
      p('notifications', 'Thông báo', Bell),
    ],
  },
  {
    id: 'utilities',
    label: 'Tiện ích & cài đặt',
    items: [
      p('play', 'Chơi cùng con', Gamepad2, 'play', 'update:2027-01-02-coop-cuoi-tuan-xep-hang-tuan'),
      p('login-history', 'Lịch sử đăng nhập', History),
      p('settings', 'Cài đặt tài khoản', Settings),
    ],
  },
]

/* Thanh dưới mobile: 2 mục chính · nút "+" · 2 mục tiếp theo. */
export const PARENT_MOBILE_MAIN = PARENT_SECTIONS[0].items

import {
  LayoutDashboard, Library, Coins, ClipboardList, Palette, Tag, Bot, BookOpen, BookText, Database,
  House, MessageCircle, GraduationCap, Dices, Flame, CalendarRange, CalendarDays, Shirt, Scissors,
  Leaf, Image, Lock, PenLine, Sparkles, BrainCircuit, GitBranch, History, Cake, PawPrint, Sprout,
  Settings2, FileText, FilePenLine, LayoutTemplate, KeyRound, TriangleAlert,
  CalendarCheck, NotebookPen, Activity, ShipWheel, QrCode, Braces,
} from 'lucide-react'
import { IconAdd, IconBell, IconFile, IconSettings, IconUsers } from '../components/ui/index.js'

/**
 * Factory rút gọn: m(id, label, icon, permission?, route?)
 *  - id    → "admin-<id>"
 *  - route → mặc định "/dashboard/<id>", "" = "/dashboard", bắt đầu bằng "/" = đường dẫn tuyệt đối
 */
const m = (id, label, icon, permission = null, route = id, keywords = '', freshness = null) => ({
  id: `admin-${id}`,
  label,
  icon,
  permission,
  keywords,
  freshness,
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
      m('library', 'Kho trò chơi', Library, 'games.manage', 'library', 'game hoc tap coop choi cung ban', 'update:2027-01-01-game-api-security'),
      m('templates', 'Kho mẫu & lưu trữ', Palette, 'templates.manage', 'templates', 'mau tro choi template kho luu tru can don ban trung'),
      m('create', 'Tạo trò chơi', IconAdd, 'games.manage'),
    ],
  },
  {
    id: 'classroom',
    label: 'Lớp học',
    items: [
      m('classes', 'Quản lý lớp', GraduationCap),
      m('class-access', 'Mã QR & nhập Excel', QrCode, null, 'class-access', 'qr ma vao lop phu huynh nhap excel danh sach'),
      m('schedule', 'Lịch học tuần', CalendarDays),
      m('attendance', 'Điểm danh lớp', CalendarCheck),
      m('assignments', 'Giao bài tập', IconFile, null, 'assignments', 'giao bai tap chon cau hoi theo mon lop', 'update:2027-01-02-chon-cau-theo-mon'),
      m('curriculum', 'Chương trình học', GraduationCap, 'games.manage'),
      m('class-tools', 'Công cụ lớp học', Dices, null, 'class-tools', 'cong cu lop hoc chia nhom ghim nhom', 'update:2027-01-02-select-nhom-ghim'),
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
      // Một lối vào duy nhất: Tin nhắn / Tin nhắn phụ huynh / Gửi thông
      // báo / Hỗ trợ là các tab trong Trung tâm liên lạc. Route cũ vẫn
      // chuyển hướng về đúng tab (TeacherApp).
      m('communication', 'Trung tâm liên lạc', MessageCircle, 'chat'),
      m('contact-book', 'Sổ liên lạc', NotebookPen),
      m('morning-assistant', 'Trợ lí', Sparkles, null, 'morning-assistant', 'tro li sao nho second brain viec hom nay lich hoc them canh bao', 'update:2027-01-02-tro-li-mobile'),
      m('class-ops', 'Lớp trường + học thêm', NotebookPen, null, 'class-ops', 'giao an bao giang quy hoc phi ban tru y te ban giao bai bu hen gap dang anh muc tieu gia dinh kho bai day so tay 360 ban do diem yeu', 'update:2027-01-01-tro-li-sang-rieng'),
      m('reminders', 'Lịch nhắc nhở', IconBell),
    ],
  },
  {
    id: 'content',
    label: 'Học liệu',
    items: [
      m('subjects', 'Quản lý môn học', BookOpen, 'subjects.manage'),
      m('categories', 'Quản lý danh mục', Tag, 'categories.manage'),
      m('question-bank', 'Ngân hàng câu hỏi', Database, 'questions.manage', 'question-bank', 'cau hoi game hoc tap coop', 'update:2027-01-01-game-questions'),
      m('lesson-creator', 'Soạn bài học', PenLine, null, 'ai-lesson-creator'),
      m('documents', 'Soạn tài liệu', FileText, null, 'documents', 'soan tai lieu ai document studio', 'update:2027-01-02-document-ai-that'),
      m('document-templates', 'Mẫu tài liệu', LayoutTemplate, null, 'documents/templates'),
      m('pdf-editor', 'Chỉnh sửa PDF', FilePenLine),
      m('images', 'Thư viện ảnh', Image),
    ],
  },
  {
    id: 'games',
    label: 'Trò chơi',
    items: [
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
      m('daily-tasks', 'Nhiệm vụ ngày', ClipboardList, 'daily-tasks.manage', 'daily-tasks', 'nhiem vu ngay', 'update:2027-01-02-daily-tasks-no-icon'),
      m('spin-wheel', 'Vòng quay may mắn', ShipWheel, 'daily-tasks.manage', 'spin-wheel', 'vong quay hiem PLAY_23 phan thuong anh o thuong', 'update:2027-01-02-spin-wheel-config-api'),
      m('avatar-items', 'Vật phẩm Avatar', Shirt),
      m('pet-catalog', 'Danh mục Pet', PawPrint, null, 'pet-catalog', 'thu cung pet thuc an cho an', 'update:2027-01-02-pet-catalog-art-food'),
      m('plant-types', 'Danh mục cây', Leaf),
      m('inventory-catalog', 'Catalog Kho đồ', Database, 'coins.manage', 'inventory-catalog', 'kho do phu kien catalog'),
      m('upload-items', 'Tách vật phẩm', Scissors),
    ],
  },
  {
    id: 'appearance',
    label: 'Giao diện & Sự kiện',
    items: [
      m('events', 'Sự kiện theo mùa', CalendarRange, 'events.view', 'events', 'su kien theo mua banner sao vang', 'update:2027-01-02-banner-su-kien-sao-vang'),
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
      m('zalo-oa', 'Cài Zalo OA', MessageCircle, 'reports.delete', 'zalo-oa', 'zalo oa thong bao phu huynh token'),
      m('ai-analysis', 'Phân tích AI', BrainCircuit, 'reports.view'),
      // Chỉ ADMIN xem được (API chốt requireRoles admin). `reports.delete` giáo viên không có.
      m('ai-history', 'Lịch sử hỏi AI', History, 'reports.delete'),
      m('novel-reader', 'Đọc truyện AI', BookText, 'reports.delete'),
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
    // Mục cá nhân/dev (mục 17): không thuộc vận hành trường học nên gom
    // xuống cuối và THU GỌN mặc định — route + quyền giữ nguyên như cũ
    // (mở thẳng URL vẫn xét quyền qua adminAccess), bấm tiêu đề để mở.
    // Maou Gakuin không có trong menu admin (lối vào ở trang chủ theo
    // quyền maou_gakuin_home.view) nên không gom ở đây. Giao diện Anime
    // vẫn ở nhóm Giao diện & Sự kiện, không chuyển vào nhóm này.
    id: 'personal',
    label: 'Công cụ cá nhân',
    collapsedByDefault: true,
    items: [
      m('birthday', 'Trang sinh nhật', Cake, 'templates.edit'),
      m('branching-novel', 'Truyện rẽ nhánh AI', GitBranch, 'reports.view', 'novel-reader/branching'),
    ],
  },
  {
    id: 'system',
    label: 'Hệ thống',
    items: [
      m('settings', 'Cài đặt chung', Settings2, null, 'settings', 'thùng rác sao lưu dữ liệu backup trash khôi phục xoá dữ liệu vùng nguy hiểm nền mùa pet huy hiệu', 'update-2027-01-02-seasonal-pet-icons'),
      // Khớp quyền API /api/system/* (settings.view đọc, settings.edit sửa ngưỡng).
      m('system-status', 'Giám sát hệ thống', Activity, 'settings.view'),
      m('client-errors', 'Lỗi hệ thống', TriangleAlert, 'games.manage'),
      m('audit-logs', 'Nhật ký thao tác', History, 'games.manage'),
      // Dev API Explorer: chỉ admin (adminAccess ADMIN_ONLY + API requireRoles admin).
      m('dev-api', 'Dev · API Explorer', Braces, 'settings.view', 'dev-api', 'dev api explorer postman payload endpoint test token', 'update:2027-01-02-dev-api-redesign'),
    ],
  },
]

/* Thanh dưới mobile: 2 mục chính · nút "+" · Trang chủ · Hồ sơ. */
export const MOBILE_MAIN = [
  SECTIONS[0].items[0],
  SECTIONS[0].items[1],
  { id: 'home', label: 'Trang chủ', icon: House, route: '/', permission: null },
]
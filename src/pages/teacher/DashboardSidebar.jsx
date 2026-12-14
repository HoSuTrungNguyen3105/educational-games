import { useEffect, useRef, useState } from 'react'
import { navigate } from '../../lib/router.js'
import { prefetchAdminPage } from './adminPages.js'
import { hasPermission, getRoleLabel } from '../../config/roles.js'
import {
  LayoutDashboard,
  Library,
  Coins,
  ClipboardList,
  Palette,
  Tag,
  Bot,
  BookOpen,
  Database,
  House,
  MessageCircle,
  GraduationCap,
  Dices,
  Flame,
  CalendarRange,
  CalendarDays,
  Shirt,
  Scissors,
  Move,
  Image,
  Lock,
  PenLine,
  Sparkles,
  History,
  Cake,
  PawPrint,
  Sprout,
  Settings2,
  LifeBuoy,
  FileText,
  FilePenLine,
  LayoutTemplate,
  KeyRound,
  BellRing,
  TriangleAlert,
  CalendarCheck,
} from 'lucide-react'
import {
  IconAdd, IconBell, IconClose, IconFile, IconLogout, IconSettings, IconUser, IconUsers,
} from '../../components/ui/index.js'

/* Menu chia nhóm theo layout mới: nhóm đầu không header, các nhóm sau có tiêu đề nhỏ. */
const SECTIONS = [
  {
    id: "main",
    label: null,
    items: [
      { id: "admin-dashboard", label: "Dashboard", icon: LayoutDashboard, route: "/dashboard", permission: null },
      { id: "admin-library", label: "Trò chơi", icon: Library, route: "/dashboard/library", permission: "games.manage" },
      { id: "admin-create", label: "Tạo trò chơi", icon: IconAdd, route: "/dashboard/create", permission: "games.manage" },
      { id: "admin-settings", label: "Cài đặt", icon: Settings2, route: "/dashboard/settings", permission: null },
      { id: "admin-images", label: "Thư viện ảnh", icon: Image, route: "/dashboard/images", permission: null },
    ],
  },
  {
    id: "manage",
    label: "Quản lý",
    items: [
      { id: "admin-users", label: "Người dùng", icon: IconUsers, route: "/dashboard/users", permission: "users.view" },
      { id: "admin-roles", label: "Vai trò", icon: Lock, route: "/dashboard/roles", permission: "users.view" },
      { id: "admin-permissions", label: "Quyền hạn", icon: KeyRound, route: "/dashboard/permissions", permission: "users.view" },
      { id: "admin-classes", label: "Lớp học", icon: GraduationCap, route: "/dashboard/classes", permission: null },
      { id: "admin-class-tools", label: "Công cụ lớp học", icon: Dices, route: "/dashboard/class-tools", permission: null },
      { id: "admin-heatmap", label: "Bản đồ nhiệt điểm mù", icon: Flame, route: "/dashboard/heatmap", permission: "reports.view" },
      { id: "admin-schedule", label: "Lịch học tuần", icon: CalendarDays, route: "/dashboard/schedule", permission: null },
      { id: "admin-events", label: "Sự kiện theo mùa", icon: CalendarRange, route: "/dashboard/events", permission: "events.view" },
      { id: "admin-assignments", label: "Bài tập", icon: IconFile, route: "/dashboard/assignments", permission: null },
      { id: "admin-coins", label: "Coin & Progress", icon: Coins, route: "/dashboard/coins", permission: "coins.manage" },
      { id: "admin-daily-tasks", label: "Nhiệm vụ ngày", icon: ClipboardList, route: "/dashboard/daily-tasks", permission: "daily-tasks.manage" },
      { id: "admin-reminders", label: "Nhắc nhở", icon: IconBell, route: "/dashboard/reminders", permission: null },
      { id: "admin-notifications", label: "Gửi thông báo", icon: BellRing, route: "/dashboard/notifications", permission: null },
      { id: "admin-student-alerts", label: "Học sinh cần chú ý", icon: TriangleAlert, route: "/dashboard/student-alerts", permission: "reports.view" },
      { id: "admin-attendance", label: "Điểm danh lớp", icon: CalendarCheck, route: "/dashboard/attendance", permission: null },
      { id: "admin-chat", label: "Tin nhắn", icon: MessageCircle, route: "/dashboard/chat", permission: "chat" },
      { id: "admin-teacher-support", label: "Hỗ trợ lớp", icon: LifeBuoy, route: "/teacher-support", permission: "support.view" },
      { id: "admin-support", label: "Quản lý hỗ trợ", icon: LifeBuoy, route: "/dashboard/support", permission: "support_all" },
    ],
  },
  {
    id:"AI",
    label: "AI",
    items : [
            { id: "admin-ai-studio", label: "AI Studio", icon: Sparkles, route: "/dashboard/ai-studio", permission: null },
            { id: "admin-ai-manage", label: "Quản lý AI", icon: Bot, route: "/dashboard/ai-manage", permission: "reports.delete" },
            { id: "admin-novel-reader", label: "Đọc truyện AI", icon: BookOpen, route: "/dashboard/novel-reader", permission: "reports.delete" },
            { id: "admin-branching-novel", label: "Tiểu thuyết phân nhánh AI", icon: BookOpen, route: "/dashboard/novel-reader/branching", permission: "reports.view" },
            { id: "admin-ai-analysis", label: "Phân tích AI", icon: Sparkles, route: "/dashboard/ai-analysis", permission: "reports.view" },
            // Lịch sử hỏi AI chỉ ADMIN xem (API chốt requireRoles admin).
            // reports.delete là quyền giáo viên KHÔNG có trong bảng tĩnh —
            // admin (toàn quyền) thấy mục này, giáo viên thì không.
            { id: "admin-ai-history", label: "Lịch sử hỏi AI", icon: History, route: "/dashboard/ai-history", permission: "reports.delete" },
    ]
  },
  {
    id: "content",
    label: "Nội dung",
    items: [
      { id: "admin-question-bank", label: "Ngân hàng câu hỏi", icon: Database, route: "/dashboard/question-bank", permission: "questions.manage" },
      { id: "admin-subjects", label: "Môn học", icon: BookOpen, route: "/dashboard/subjects", permission: "subjects.manage" },
      { id: "admin-categories", label: "Categories", icon: Tag, route: "/dashboard/categories", permission: "categories.manage" },
      { id: "admin-templates", label: "Templates", icon: Palette, route: "/dashboard/templates", permission: "templates.manage" },
      { id: "admin-template-storage", label: "Kho template", icon: Database, route: "/dashboard/template-storage", permission: "templates.manage" },
      { id: "admin-birthday", label: "Trang sinh nhật", icon: Cake, route: "/dashboard/birthday", permission: "templates.edit" },
      { id: "admin-lesson-creator", label: "Tạo bài học", icon: PenLine, route: "/dashboard/ai-lesson-creator", permission: null },
      { id: "admin-documents", label: "Soạn tài liệu", icon: FileText, route: "/dashboard/documents", permission: null },
      { id: "admin-pdf-editor", label: "Chỉnh sửa PDF", icon: FilePenLine, route: "/dashboard/pdf-editor", permission: null },
      { id: "admin-document-templates", label: "Thư viện mẫu", icon: LayoutTemplate, route: "/dashboard/documents/templates", permission: null },
    ],
  },
  {
    id: "avatar",
    label: "Avatar & Pet",
    items: [
      { id: "admin-avatar-items", label: "Avatar", icon: Shirt, route: "/dashboard/avatar-items", permission: null },
      { id: "admin-pet-catalog", label: "Danh mục Pet", icon: PawPrint, route: "/dashboard/pet-catalog", permission: null },
      { id: "admin-plant-types", label: "Loại cây (Garden)", icon: Move, route: "/dashboard/plant-types", permission: null },
      { id: "admin-game-config", label: "Cấu hình game", icon: IconSettings, route: "/dashboard/game-config", permission: "games.manage" },
      { id: "admin-vth-config", label: "Cấu hình Vườn Thủ Hộ", icon: Sprout, route: "/dashboard/vth-config", permission: "games.manage" },
      { id: "admin-upload-items", label: "Trích xuất Items", icon: Scissors, route: "/dashboard/upload-items", permission: null },
    ],
  },
];

/* Thanh điều hướng dưới trên mobile: 2 mục chính + nút "+" + Trang chủ + Hồ sơ. */
const MOBILE_MAIN = [
  { id: "admin-dashboard", label: "Dashboard", icon: LayoutDashboard, route: "/dashboard", permission: null },
  { id: "admin-library", label: "Trò chơi", icon: Library, route: "/dashboard/library", permission: "games.manage" },
  { id: "home", label: "Trang chủ", icon: House, route: "/", permission: null },
];

function initialsOf(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function DashboardSidebar({ screen, user, onLogout }) {
  const [moreOpen, setMoreOpen] = useState(false);

  const role = user?.role;
  const permissions = Array.isArray(user?.permissions) ? user.permissions : null;
  const features = Array.isArray(user?.features) ? user.features : null;
  const canSee = (item) => {
    if (features && features.includes(item.id)) return true;
    if (!item.permission) return true;
    if (permissions) return permissions.includes('*') || permissions.includes(item.permission);
    return hasPermission(role, item.permission);
  };

  const visibleSections = SECTIONS
    .map(s => ({ ...s, items: s.items.filter(canSee) }))
    .filter(s => s.items.length > 0);
  const visibleMobileMain = MOBILE_MAIN.filter(canSee);
  const visibleCount = visibleSections.reduce((n, s) => n + s.items.length, 0);

  const allVisible = visibleSections.flatMap(s => s.items);
  const activeId = allVisible.some(i => i.id === screen) ? screen : null;

  const navRef = useRef(null);

  useEffect(() => {
    if (!activeId || !navRef.current) return;
    const activeEl = navRef.current.querySelector(`[data-menu-id="${activeId}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [activeId]);

  const userCard = user ? (
    <div className="edu-side-user">
      <div className="edu-side-avatar">{initialsOf(user.name)}</div>
      <div className="min-w-0 flex-1">
        <p className="edu-side-name truncate">{user.name}</p>
        <p className="edu-side-role truncate">{getRoleLabel(role)}</p>
      </div>
    </div>
  ) : null;

  const renderNav = () => (
    <div className="flex flex-col h-full min-h-0">
      <nav className="edu-menu flex-1 min-h-0 overflow-y-auto" ref={navRef}>
        {visibleSections.map(s => (
          <div key={s.id} className="edu-menu-section">
            {s.label && <p className="edu-menu-label">{s.label}</p>}
            {s.items.map(t => {
              const Icon = t.icon;
              const active = activeId === t.id;
              return (
                <button key={t.id} onClick={() => navigate(t.route)} onMouseEnter={() => prefetchAdminPage(t.id)} onFocus={() => prefetchAdminPage(t.id)}
                  className={`edu-menu-item ${active ? "is-active" : ""}`}
                  data-menu-id={t.id}>
                  <Icon />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      {userCard}
    </div>
  );

  const leftMobile = visibleMobileMain.slice(0, 2);
  const rightMobile = visibleMobileMain.slice(2);

  return (
    <>
      <aside className="edu-admin-sidebar">
        {renderNav()}
      </aside>

      <nav className="sm:hidden edu-mobile-nav">
        <div className="flex items-center justify-around h-16 px-2">
          {leftMobile.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => navigate(t.route)}
                className={`edu-mobile-nav-btn ${activeId === t.id ? "is-active" : ""}`}>
                <Icon />
                <span className="leading-tight">{t.label}</span>
              </button>
            );
          })}
          <div className="relative flex items-center justify-center">
            <button onClick={() => setMoreOpen(v => !v)} aria-label="Mở bảng quản lý"
              className={`edu-mobile-plus ${moreOpen ? "is-open" : ""}`}>
              <IconAdd />
            </button>
          </div>
          {rightMobile.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => navigate(t.route)}
                className={`edu-mobile-nav-btn ${activeId === t.id ? "is-active" : ""}`}>
                <Icon />
                <span className="leading-tight">{t.label}</span>
              </button>
            );
          })}
          {user && (
            <button onClick={() => navigate("/dashboard/profile")}
              className={`edu-mobile-nav-btn ${screen === "admin-profile" ? "is-active" : ""}`}>
              <IconUser />
              <span className="leading-tight">Hồ sơ</span>
            </button>
          )}
        </div>
      </nav>

      {/* Panel "+" mở full màn hình: các mục chia theo nhóm như sidebar desktop. */}
      {moreOpen && (
        <div
          className="sm:hidden fixed inset-0 z-[60] edu-more-panel flex flex-col anim-pop"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <header className="shrink-0 flex items-center gap-3 px-3 h-12 edu-more-head">
            <button onClick={() => setMoreOpen(false)} aria-label="Đóng"
              className="w-8 h-8 rounded grid place-items-center bg-white/10 hover:bg-white/20 transition">
              <IconClose className="w-4 h-4" />
            </button>
            <div className="flex-1 min-w-0">
              <p className="edu-more-title">Quản lý</p>
              <p className="edu-more-sub">{visibleCount} mục</p>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-4">
            {visibleSections.map(s => (
              <section key={s.id}>
                {s.label && <h4 className="edu-more-label">{s.label}</h4>}
                <div className="grid grid-cols-3 gap-2">
                  {s.items.map(m => {
                    const Icon = m.icon;
                    return (
                      <button key={m.id} onClick={() => { navigate(m.route); setMoreOpen(false); }} onTouchStart={() => prefetchAdminPage(m.id)}
                        className={`edu-more-tile ${activeId === m.id ? "is-active" : ""}`}>
                        <Icon />
                        <span className="leading-tight line-clamp-2">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            <section>
              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => { navigate("/"); setMoreOpen(false); }} className="edu-more-tile">
                  <House />
                  <span className="leading-tight">Về trang chủ</span>
                </button>
                {user && (
                  <button onClick={() => { onLogout?.(); setMoreOpen(false); }}
                    className="edu-more-tile" style={{ color: "#d63638" }}>
                    <IconLogout />
                    <span className="leading-tight">Đăng xuất</span>
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}

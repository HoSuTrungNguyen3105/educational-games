import { useEffect, useMemo, useState } from 'react'
import { IconBack, IconUser as UIIconUser, IconLogout as UILogout, ThemeToggle } from '../../components/ui/index.js'
import { ArrowRight, House } from 'lucide-react'
import DashboardSidebar, { SidebarHeaderToggle, useSidebarMini } from './DashboardSidebar.jsx'
import { SECTIONS as ADMIN_SECTIONS, MOBILE_MAIN as ADMIN_MOBILE_MAIN } from '../../lib/sidebarMenu.js'
import { navigate } from '../../lib/router.js'
import { useAdminAppearance } from '../../lib/hooks.js'
import { statsService } from '../../services/api.js'

const PROFILE = { id: 'admin-profile', label: 'Hồ sơ', icon: UIIconUser, route: '/dashboard/profile' }
const HOME_ITEM = { id: 'home', label: 'Về trang chủ', route: '/' }

/**
 * TeacherLayout — khung quản trị kiểu WordPress:
 *   ┌──────────────────────────────────────────────────────────┐
 *   │  Admin bar tối, trải hết chiều ngang (không logo)        │
 *   ├────────────┬─────────────────────────────────────────────┤
 *   │  Sidebar   │  Nội dung nền xám, panel trắng              │
 *   │  tối       │                                             │
 *   └────────────┴─────────────────────────────────────────────┘
 * Mobile giữ thanh điều hướng dưới của DashboardSidebar.
 */
export default function TeacherLayout({ screen, user, onLogout, children }) {
  // Màu header/sidebar/body do admin đặt ở Cài đặt → Giao diện (system_config
  // nhóm appearance, áp cho mọi tài khoản). Chỉ gắn biến nào CÓ giá trị —
  // biến trống giữ màu mặc định của admin.css / chế độ Sáng–Tối hiện tại.
  const [mini, toggleMini] = useSidebarMini()
  const appearance = useAdminAppearance()
  const appearanceStyle = {}
  if (appearance.headerColor) appearanceStyle['--edu-bar-bg'] = appearance.headerColor
  if (appearance.sidebarColor) appearanceStyle['--edu-sidebar'] = appearance.sidebarColor
  if (appearance.bodyColor) appearanceStyle['--edu-bg'] = appearance.bodyColor

  // Badge việc cần làm ở menu (số thật từ /api/stats/todo-counts, đúng
  // phạm vi: admin mọi đơn/ticket, giáo viên lớp mình/ticket được gán).
  // Nạp lại mỗi lần đổi màn để duyệt đơn/xử lý ticket xong badge tự giảm;
  // lỗi mạng thì không hiện badge chứ không bịa số.
  const [todo, setTodo] = useState(null)
  useEffect(() => {
    let alive = true
    statsService.todoCounts()
      .then((d) => { if (alive) setTodo(d || null) })
      .catch(() => { if (alive) setTodo(null) })
    return () => { alive = false }
  }, [screen, user?.id])
  const sections = useMemo(() => ADMIN_SECTIONS.map((group) => ({
    ...group,
    items: group.items.map((item) => {
      if (!todo) return item
      if (item.id === 'admin-contact-book') return { ...item, badge: todo.leavePending, badgeLabel: 'đơn xin nghỉ chờ duyệt' }
      // Trung tâm liên lạc là lối vào duy nhất cho tin nhắn/thông báo/hỗ
      // trợ: badge menu = ticket chưa xong + thông báo chưa đọc của bạn
      // (badge từng tab tin nhắn nằm trong trang).
      if (item.id === 'admin-communication') return { ...item, badge: (todo.supportOpen || 0) + (todo.notificationsUnread || 0), badgeLabel: 'ticket hỗ trợ chưa xong và thông báo chưa đọc' }
      return item
    }),
  })), [todo])

  return (
    <div className="teacher-layout__layout admin-flex-row edu-admin" style={appearanceStyle}>
      <header className="edu-admin-bar">
        <div className="teacher-layout__layout--2 admin-flex-row admin-min-width-zero">
          <span className="teacher-layout__text">EduPlay</span>
          <span className="teacher-layout__text--2">Quản trị</span>
          <SidebarHeaderToggle mini={mini} onToggle={toggleMini} />
        </div>

        <div className="teacher-layout__layout--3 admin-flex-row admin-min-width-zero">
          <button onClick={() => history.back()} title="Quay lại" className="teacher-layout__button edu-bar-btn">
            <IconBack />
          </button>
          <button onClick={() => history.forward()} title="Tiến" className="teacher-layout__button edu-bar-btn">
            <ArrowRight />
          </button>
          <button onClick={() => navigate('/')} title="Về trang chủ" className="edu-bar-btn">
            <House />
            <span className="teacher-layout__text--3">Về trang chủ</span>
          </button>
          <button onClick={() => navigate('/dashboard/profile')} title="Hồ sơ" className="edu-bar-btn">
            <UIIconUser />
            <span className="teacher-layout__text--3">Hồ sơ</span>
          </button>
          <span className="teacher-layout__text--4">|</span>
          <span className="teacher-layout__text--5 edu-bar-user">
            Xin chào, <b>{user?.name || 'bạn'}</b>
          </span>
          <ThemeToggle className="edu-bar-btn" />
          <button onClick={onLogout} title="Đăng xuất" className="edu-bar-btn">
            <UILogout />
            <span className="teacher-layout__text--3">Đăng xuất</span>
          </button>
        </div>
      </header>

      <div className="edu-admin-body">
        <DashboardSidebar
          screen={screen}
          user={user}
          onLogout={onLogout}
          sections={sections}
          mobileMain={ADMIN_MOBILE_MAIN}
          profile={PROFILE}
          title="Quản lý"
          searchPlaceholder="Tìm mục quản lý…"
          homeItem={HOME_ITEM}
          mini={mini}
        />
        <main className="edu-admin-content">{children}</main>
      </div>
    </div>
  )
}

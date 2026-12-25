import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, House, Search } from 'lucide-react'
import { navigate } from '../../lib/router.js'
import { prefetchAdminPage } from './adminPages.js'
import { hasPermission, getRoleLabel } from '../../config/roles.js'
import { IconAdd, IconClose, IconLogout } from '../../components/ui/index.js'

/* ---------- helpers ---------- */
const initialsOf = (name) => {
  const p = String(name || '?').trim().split(/\s+/)
  return ((p[0]?.[0] || '') + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase()
}
// Bỏ dấu tiếng Việt để tìm kiếm "ban do" ra "Bản đồ".
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
const cx = (...c) => c.filter(Boolean).join(' ')

/* ---------- components dùng lại ---------- */

/** Mục menu desktop. */
const MenuItem = ({ item: { id, label, icon: Icon, route, badge }, active }) => (
  <button
    data-menu-id={id}
    onClick={() => navigate(route)}
    onMouseEnter={() => prefetchAdminPage(id)}
    onFocus={() => prefetchAdminPage(id)}
    className={cx('edu-menu-item', active && 'is-active')}
  >
    <Icon />
    <span>{label}</span>
    {Number(badge) > 0 && (
      <span className="ml-auto px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
        {Number(badge) > 99 ? '99+' : badge}
      </span>
    )}
  </button>
)

/** Nhóm menu desktop, bấm tiêu đề để thu gọn / mở rộng. */
const MenuSection = ({ section, activeId, collapsed, onToggle }) => (
  <div className="edu-menu-section">
    {section.label && (
      <button
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="edu-menu-label flex w-full items-center justify-between hover:opacity-80 transition"
      >
        {section.label}
        <ChevronDown className={cx('w-3.5 h-3.5 transition-transform', collapsed && '-rotate-90')} />
      </button>
    )}
    {!collapsed && section.items.map((item) => <MenuItem key={item.id} item={item} active={activeId === item.id} />)}
  </div>
)

/** Ô vuông dùng cho panel "+" (mục menu, Về trang chủ, Đăng xuất). */
const Tile = ({ icon: Icon, label, active, onClick, onTouchStart, style }) => (
  <button onClick={onClick} onTouchStart={onTouchStart} style={style} className={cx('edu-more-tile', active && 'is-active')}>
    <Icon />
    <span className="leading-tight line-clamp-2">{label}</span>
  </button>
)

const TileGrid = ({ children }) => <div className="grid grid-cols-3 gap-2">{children}</div>

/** Nút trên thanh điều hướng dưới (mobile). */
const MobileTab = ({ item: { label, icon: Icon, route }, active }) => (
  <button onClick={() => navigate(route)} className={cx('edu-mobile-nav-btn', active && 'is-active')}>
    <Icon />
    <span className="leading-tight">{label}</span>
  </button>
)

const UserCard = ({ user, role }) => (
  <div className="edu-side-user">
    <div className="edu-side-avatar">{initialsOf(user.name)}</div>
    <div className="min-w-0 flex-1">
      <p className="edu-side-name truncate">{user.name}</p>
      <p className="edu-side-role truncate">{getRoleLabel(role)}</p>
    </div>
  </div>
)

/** Panel "+" toàn màn hình (mobile) có ô tìm kiếm. */
function MorePanel({ sections, count, activeId, user, onClose, onLogout, title, searchPlaceholder, homeItem }) {
  const [q, setQ] = useState('')
  const go = (route) => { navigate(route); onClose() }

  const shown = useMemo(() => {
    const k = fold(q.trim())
    return k
      ? sections.map((s) => ({ ...s, items: s.items.filter((i) => fold(i.label).includes(k)) })).filter((s) => s.items.length)
      : sections
  }, [sections, q])

  return (
    <div
      className="sm:hidden fixed inset-0 z-[60] edu-more-panel flex flex-col anim-pop"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <header className="shrink-0 flex items-center gap-3 px-3 h-12 edu-more-head">
        <button onClick={onClose} aria-label="Đóng" className="w-8 h-8 rounded grid place-items-center bg-white/10 hover:bg-white/20 transition">
          <IconClose className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="edu-more-title">{title}</p>
          <p className="edu-more-sub">{count} mục</p>
        </div>
      </header>

      <div className="shrink-0 px-3 pt-3">
        <label className="flex items-center gap-2 h-10 px-3 rounded-lg bg-black/5 focus-within:ring-2 ring-current/30 transition">
          <Search className="w-4 h-4 opacity-60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="flex-1 bg-transparent outline-none text-sm"
          />
          {q && <button onClick={() => setQ('')} aria-label="Xoá"><IconClose className="w-3.5 h-3.5 opacity-60" /></button>}
        </label>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-4">
        {shown.length === 0 && <p className="text-center text-sm opacity-60 pt-8">Không tìm thấy mục nào</p>}
        {shown.map((s) => (
          <section key={s.id}>
            {s.label && <h4 className="edu-more-label">{s.label}</h4>}
            <TileGrid>
              {s.items.map((i) => (
                <Tile key={i.id} icon={i.icon} label={i.label} active={activeId === i.id}
                  onClick={() => go(i.route)} onTouchStart={() => prefetchAdminPage(i.id)} />
              ))}
            </TileGrid>
          </section>
        ))}
        {!q && (
          <TileGrid>
            {homeItem && <Tile icon={House} label={homeItem.label} onClick={() => go(homeItem.route)} />}
            {user && <Tile icon={IconLogout} label="Đăng xuất" style={{ color: '#d63638' }} onClick={() => { onLogout?.(); onClose() }} />}
          </TileGrid>
        )}
      </div>
    </div>
  )
}

/* ---------- main ---------- */
// Component sidebar dùng chung, thuần dữ liệu: JSON menu (sections /
// mobileMain / profile / homeItem …) do trang truyền vào — khu quản trị
// truyền sidebarMenu.js, Góc phụ huynh truyền parentSidebarMenu.js (/parent/…).
export default function DashboardSidebar({
  screen, user, onLogout,
  sections: sectionsConfig = [],
  mobileMain: mobileMainConfig = [],
  profile = null,
  title = 'Quản lý',
  searchPlaceholder = 'Tìm mục quản lý…',
  homeItem = null,
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => new Set())
  const navRef = useRef(null)

  const role = user?.role
  const permissions = Array.isArray(user?.permissions) ? user.permissions : null
  const features = Array.isArray(user?.features) ? user.features : null

  const canSee = (item) => {
    // Anime Theme: chỉ admin + anime_theme.view — không cho đường tắt
    // `features` bỏ qua quyền (API /anime-theme/access chốt lại ở server).
    if (item.permission === 'anime_theme.view') {
      return role === 'admin' &&
        (permissions ? permissions.includes('*') || permissions.includes(item.permission) : hasPermission(role, item.permission))
    }
    return features?.includes(item.id) ||
      !item.permission ||
      (permissions ? permissions.includes('*') || permissions.includes(item.permission) : hasPermission(role, item.permission))
  }

  const sections = useMemo(
    () => sectionsConfig.map((s) => ({ ...s, items: s.items.filter(canSee) })).filter((s) => s.items.length),
    [sectionsConfig, role, permissions, features], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const mobileMain = mobileMainConfig.filter(canSee)
  const count = sections.reduce((n, s) => n + s.items.length, 0)
  const activeId = sections.some((s) => s.items.some((i) => i.id === screen)) ? screen : null

  const toggle = (id) => setCollapsed((prev) => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  // Cuộn tới mục đang chọn (và tự mở nhóm chứa nó nếu đang thu gọn).
  useEffect(() => {
    if (!activeId) return
    const group = sections.find((s) => s.items.some((i) => i.id === activeId))
    if (group && collapsed.has(group.id)) return toggle(group.id)
    navRef.current?.querySelector(`[data-menu-id="${activeId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [activeId]) // eslint-disable-line react-hooks/exhaustive-deps

  const plusButton = (
    <div key="plus" className="relative flex items-center justify-center">
      <button onClick={() => setMoreOpen((v) => !v)} aria-label="Mở bảng quản lý" className={cx('edu-mobile-plus', moreOpen && 'is-open')}>
        <IconAdd />
      </button>
    </div>
  )

  // [mục 1, mục 2, "+", Trang chủ, Hồ sơ]
  const mobileTabs = [
    ...mobileMain.slice(0, 2).map((t) => <MobileTab key={t.id} item={t} active={screen === t.id} />),
    plusButton,
    ...mobileMain.slice(2).map((t) => <MobileTab key={t.id} item={t} active={screen === t.id} />),
    profile && user && <MobileTab key={profile.id} item={profile} active={screen === profile.id} />,
  ]

  return (
    <>
      <aside className="edu-admin-sidebar">
        <div className="flex flex-col h-full min-h-0">
          <nav className="edu-menu flex-1 min-h-0 overflow-y-auto" ref={navRef}>
            {sections.map((s) => (
              <MenuSection key={s.id} section={s} activeId={activeId} collapsed={collapsed.has(s.id)} onToggle={() => toggle(s.id)} />
            ))}
          </nav>
          {user && <UserCard user={user} role={role} />}
        </div>
      </aside>

      <nav className="sm:hidden edu-mobile-nav">
        <div className="flex items-center justify-around h-16 px-2">{mobileTabs}</div>
      </nav>

      {moreOpen && (
        <MorePanel sections={sections} count={count} activeId={activeId} user={user}
          title={title} searchPlaceholder={searchPlaceholder} homeItem={homeItem}
          onClose={() => setMoreOpen(false)} onLogout={onLogout} />
      )}
    </>
  )
}
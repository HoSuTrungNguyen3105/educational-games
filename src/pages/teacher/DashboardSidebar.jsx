import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, House, Search } from 'lucide-react'
import { navigate } from '../../lib/router.js'
import { prefetchAdminPage } from './adminPages.js'
import { getRoleLabel } from '../../config/roles.js'
import { canSeeMenuItem } from '../../lib/adminAccess.js'
import { IconAdd, IconClose, IconLogout, IconUser } from '../../components/ui/index.js'
import { foldText } from '../../lib/searchText.js'

/* ---------- helpers ---------- */
const initialsOf = (name) => {
  const p = String(name || '?').trim().split(/\s+/)
  return ((p[0]?.[0] || '') + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase()
}
// Dùng chung foldText: thường hoá TRƯỚC khi đổi đ→d nên "điểm danh",
// "Điểm danh" và "diem danh" đều khớp mục "Điểm danh".
const fold = foldText
const itemMatches = (item, section, key) => fold(item.label).includes(key)
  || fold(item.keywords || '').includes(key)
  || fold(section.label || '').includes(key)
const cx = (...c) => c.filter(Boolean).join(' ')

/* ---------- components dùng lại ---------- */

/** Huy hiệu số việc cần làm (đơn chờ/ticket/thông báo chưa đọc). */
const Badge = ({ value, label, className = '' }) => (
  Number(value) > 0 ? (
    <span className={cx('edu-menu-badge', className)} title={label || undefined} aria-label={label || undefined}>
      {Number(value) > 99 ? '99+' : value}
    </span>
  ) : null
)

/** Mục menu desktop. */
const MenuItem = ({ item: { id, label, icon: Icon, route, badge, badgeLabel }, active }) => (
  <button
    data-menu-id={id}
    onClick={() => navigate(route)}
    onMouseEnter={() => prefetchAdminPage(id)}
    onFocus={() => prefetchAdminPage(id)}
    className={cx('edu-menu-item', active && 'is-active')}
    title={label}
    aria-label={Number(badge) > 0 && badgeLabel ? `${label} — ${badge} ${badgeLabel}` : undefined}
  >
    <Icon />
    <span className="flex-1">{label}</span>
    <Badge value={badge} label={badgeLabel} />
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
const Tile = ({ icon: Icon, label, active, onClick, onTouchStart, style, badge, badgeLabel }) => (
  <button onClick={onClick} onTouchStart={onTouchStart} style={style} className={cx('edu-more-tile', active && 'is-active')}
    aria-label={Number(badge) > 0 && badgeLabel ? `${label} — ${badge} ${badgeLabel}` : undefined}>
    <Badge value={badge} label={badgeLabel} className="edu-tile-badge" />
    <Icon />
    <span className="leading-tight line-clamp-2">{label}</span>
  </button>
)

const TileGrid = ({ children }) => <div className="grid grid-cols-3 gap-2">{children}</div>

/** Nút trên thanh điều hướng dưới (mobile). */
const MobileTab = ({ item: { label, icon: Icon, route, badge, badgeLabel }, active }) => (
  <button onClick={() => navigate(route)} className={cx('edu-mobile-nav-btn', active && 'is-active')}
    aria-label={Number(badge) > 0 && badgeLabel ? `${label} — ${badge} ${badgeLabel}` : undefined}>
    <span className="relative inline-flex">
      <Icon />
      <Badge value={badge} label={badgeLabel} className="edu-mobile-badge" />
    </span>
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
    // Mobile không có thu gọn theo nhóm: nhóm collapsedByDefault (Công
    // cụ cá nhân) ẩn khỏi panel mặc định, tìm kiếm thì vẫn ra.
    return k
      ? sections.map((s) => ({ ...s, items: s.items.filter((i) => itemMatches(i, s, k)) })).filter((s) => s.items.length)
      : sections.filter((s) => !s.collapsedByDefault || s.items.some((i) => i.id === activeId))
  }, [sections, q, activeId])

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
                  badge={i.badge} badgeLabel={i.badgeLabel}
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
  const [menuQuery, setMenuQuery] = useState('')
  // Nhóm đánh dấu collapsedByDefault (vd Công cụ cá nhân) thu gọn ngay
  // từ đầu; đang ở trang thuộc nhóm đó thì effect bên dưới tự mở nhóm.
  const [collapsed, setCollapsed] = useState(
    () => new Set(sectionsConfig.filter((s) => s.collapsedByDefault).map((s) => s.id)),
  )
  const navRef = useRef(null)

    const [mini, setMini] = useState(() => {
    try { return localStorage.getItem('edu-side-mini') === '1' } catch { return false }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('edu-side-mini', mini)
    try { localStorage.setItem('edu-side-mini', mini ? '1' : '0') } catch { /* bỏ qua */ }
    return () => document.documentElement.classList.remove('edu-side-mini')
  }, [mini])

  const role = user?.role
  const permissions = Array.isArray(user?.permissions) ? user.permissions : null
  const features = Array.isArray(user?.features) ? user.features : null

  // Dùng chung với guard route ở TeacherApp (lib/adminAccess.js) để
  // menu ẩn mục nào thì mở thẳng URL mục đó cũng bị chặn như vậy.
  const canSee = (item) => canSeeMenuItem(user, item)

  const sections = useMemo(
    () => sectionsConfig.map((s) => ({ ...s, items: s.items.filter(canSee) })).filter((s) => s.items.length),
    [sectionsConfig, role, permissions, features], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const mobileMain = mobileMainConfig.filter(canSee)
  const count = sections.reduce((n, s) => n + s.items.length, 0)
  const todoTotal = sections.reduce(
    (n, s) => n + s.items.reduce((m, i) => m + (Number(i.badge) > 0 ? Number(i.badge) : 0), 0), 0,
  )
  // Tìm kiếm menu desktop: không dấu, khớp tên mục hoặc tên nhóm; đang
  // tìm thì mở hết nhóm để kết quả không bị giấu trong nhóm đã thu gọn.
  const menuKey = fold(menuQuery.trim())
  const shownSections = useMemo(() => {
    if (!menuKey) return sections
    return sections
      .map((s) => ({
        ...s,
        items: s.items.filter((i) => itemMatches(i, s, menuKey)),
      }))
      .filter((s) => s.items.length)
  }, [sections, menuKey])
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
      <button onClick={() => setMoreOpen((v) => !v)}
        aria-label={todoTotal > 0 ? `Mở bảng quản lý — ${todoTotal} việc cần làm` : 'Mở bảng quản lý'}
        className={cx('edu-mobile-plus', moreOpen && 'is-open')}>
        <IconAdd />
        <Badge value={todoTotal} label="việc cần làm" className="edu-plus-badge" />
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
       <aside className={cx('edu-admin-sidebar', mini && 'is-mini')}>
        <div className="flex flex-col h-full min-h-0">
          <button
            type="button"
            className="edu-side-toggle"
            onClick={() => { setMini((v) => !v); setMenuQuery('') }}
            aria-expanded={!mini}
            aria-label={mini ? 'Mở rộng menu' : 'Thu gọn menu'}
            title={mini ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {mini ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <div className="edu-menu-search">
            <Search className="edu-menu-search__icon" aria-hidden="true" />
            <input
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setMenuQuery('') }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="edu-menu-search__input"
            />
            {menuQuery && (
              <button type="button" onClick={() => setMenuQuery('')} aria-label="Xoá tìm kiếm menu" className="edu-menu-search__clear">
                <IconClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <nav className="edu-menu flex-1 min-h-0 overflow-y-auto" ref={navRef}>
            {shownSections.length === 0 && (
              <p className="px-3 py-4 text-[12px] opacity-60">Không tìm thấy mục nào khớp “{menuQuery.trim()}”.</p>
            )}
            {shownSections.map((s) => (
              <MenuSection key={s.id} section={s} activeId={activeId}
                collapsed={!mini && !menuKey && collapsed.has(s.id)} onToggle={() => toggle(s.id)} />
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
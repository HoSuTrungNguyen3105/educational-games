import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Input, IconAdd, IconClose, IconLogout, IconUser } from "../../components/ui";
import { ChevronDown, ChevronLeft, ChevronRight, House, Search } from 'lucide-react'
import { navigate } from '../../lib/router.js'
import { prefetchAdminPage } from './adminPages.js'
import { getRoleLabel } from '../../config/roles.js'
import { canSeeMenuItem, resolveAdminMenuId } from '../../lib/adminAccess.js'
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
// Badge New/Update: mục mới/cập nhật hiện pill, bấm xem thì tắt (localStorage theo id).
const SEEN_KEY = 'edu-menu-seen-v1'
const seenIds = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')) } catch { return new Set() } }
const freshKey = (item) => item?.freshness ? `${item.id}@${item.freshness}` : item?.id
const markSeen = (id, freshness) => { try { const s = seenIds(); s.add(freshness ? `${id}@${freshness}` : id); localStorage.setItem(SEEN_KEY, JSON.stringify([...s])) } catch {} }
const FreshBadge = ({ item }) => (!item.freshness || seenIds().has(freshKey(item))) ? null : (
  <span className={cx('edu-menu-new-badge', String(item.freshness).startsWith('update') && 'is-update')}>
    {String(item.freshness).startsWith('update') ? 'Update' : 'New'}
  </span>
)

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
const MenuItem = ({ item, active }) => { const { id, label, icon: Icon, route, badge, badgeLabel } = item; return (
  <Button
    data-menu-id={id}
    onClick={() => { markSeen(id, item.freshness); navigate(route) }}
    onMouseEnter={() => prefetchAdminPage(id)}
    onFocus={() => prefetchAdminPage(id)}
    className={cx('edu-menu-item', active && 'is-active')}
    aria-current={active ? 'page' : undefined}
    title={label}
    aria-label={Number(badge) > 0 && badgeLabel ? `${label} — ${badge} ${badgeLabel}` : undefined}
  >
    <Icon />
    <span className="dashboard-sidebar__text admin-flex-grow">{label}</span>
    <FreshBadge item={item} />
    <Badge value={badge} label={badgeLabel} />
  </Button>
) }

/** Nhóm menu desktop, bấm tiêu đề để thu gọn / mở rộng. */
const MenuSection = ({ section, activeId, collapsed, onToggle }) => (
  <div className="edu-menu-section">
    {section.label && (
      <Button
        onClick={onToggle}
        aria-expanded={!collapsed}
        className="dashboard-sidebar__button admin-flex-row edu-menu-label"
      >
        {section.label}
        <ChevronDown className={cx("dashboard-sidebar__chevron-down", collapsed && "dashboard-sidebar__chevron-down--2")} />
      </Button>
    )}
    {!collapsed && section.items.map((item) => <MenuItem key={item.id} item={item} active={activeId === item.id} />)}
  </div>
)

/** Ô vuông dùng cho panel "+" (mục menu, Về trang chủ, Đăng xuất). */
const Tile = ({ icon: Icon, label, active, onClick, onTouchStart, style, badge, badgeLabel, freshness, id }) => (
  <Button onClick={onClick} onTouchStart={onTouchStart} style={style} className={cx('edu-more-tile', active && 'is-active')} aria-current={active ? 'page' : undefined}
    aria-label={Number(badge) > 0 && badgeLabel ? `${label} — ${badge} ${badgeLabel}` : undefined}>
    <Badge value={badge} label={badgeLabel} className="edu-tile-badge" />
    <Icon />
    <span className="dashboard-sidebar__text--2">{label}</span>
    <FreshBadge item={{ id, freshness }} />
  </Button>
)

const TileGrid = ({ children }) => <div className="dashboard-sidebar__grid">{children}</div>

/** Nút trên thanh điều hướng dưới (mobile). */
const MobileTab = ({ item: { label, icon: Icon, route, badge, badgeLabel }, active }) => (
  <Button onClick={() => navigate(route)} className={cx('edu-mobile-nav-btn', active && 'is-active')} aria-current={active ? 'page' : undefined}
    aria-label={Number(badge) > 0 && badgeLabel ? `${label} — ${badge} ${badgeLabel}` : undefined}>
    <span className="dashboard-sidebar__text--3 admin-relative">
      <Icon />
      <Badge value={badge} label={badgeLabel} className="edu-mobile-badge" />
    </span>
    <span className="dashboard-sidebar__text--4">{label}</span>
  </Button>
)

const UserCard = ({ user, role }) => (
  <div className="edu-side-user">
    <div className="edu-side-avatar">{initialsOf(user.name)}</div>
    <div className="dashboard-sidebar__block admin-flex-grow admin-min-width-zero">
      <p className="dashboard-sidebar__text--5 edu-side-name">{user.name}</p>
      <p className="dashboard-sidebar__text--5 edu-side-role">{getRoleLabel(role)}</p>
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
      className="dashboard-sidebar__layout admin-flex-row edu-more-panel anim-pop"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <header className="dashboard-sidebar__header admin-flex-row edu-more-head">
        <Button onClick={onClose} aria-label="Đóng" className="dashboard-sidebar__button--2 admin-bg-surface">
          <IconClose className="dashboard-sidebar__icon-close" />
        </Button>
        <div className="dashboard-sidebar__block--2 admin-flex-grow admin-min-width-zero">
          <p className="edu-more-title">{title}</p>
          <p className="edu-more-sub">{count} mục</p>
        </div>
      </header>

      <div className="dashboard-sidebar__block--3">
        <label className="dashboard-sidebar__label admin-flex-row admin-bg-surface admin-accent-surface">
          <Search className="dashboard-sidebar__search" />
          <Input variant="plain" eventChange
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="dashboard-sidebar__field admin-flex-grow admin-bg-surface"
          />
          {q && <Button onClick={() => setQ('')} aria-label="Xoá"><IconClose className="dashboard-sidebar__icon-close--2" /></Button>}
        </label>
      </div>

      <div className="dashboard-sidebar__block--4 admin-flex-grow">
        {shown.length === 0 && <p className="dashboard-sidebar__text--6">Không tìm thấy mục nào</p>}
        {shown.map((s) => (
          <section key={s.id}>
            {s.label && <h4 className="edu-more-label">{s.label}</h4>}
            <TileGrid>
              {s.items.map((i) => (
                <Tile key={i.id} icon={i.icon} label={i.label} active={activeId === i.id}
                  badge={i.badge} badgeLabel={i.badgeLabel} freshness={i.freshness} id={i.id}
                  onClick={() => { markSeen(i.id, i.freshness); go(i.route) }} onTouchStart={() => prefetchAdminPage(i.id)} />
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
// Trạng thái thu gọn sidebar dùng chung header + sidebar (admin/phụ huynh):
// nút mũi tên nằm trên header cùng hàng title, sidebar chỉ nhận mini.
export function useSidebarMini() {
  const [mini, setMini] = useState(() => {
    try { return localStorage.getItem('edu-side-mini') === '1' } catch { return false }
  })
  useEffect(() => {
    document.documentElement.classList.toggle('edu-side-mini', mini)
    try { localStorage.setItem('edu-side-mini', mini ? '1' : '0') } catch { /* bỏ qua */ }
    return () => document.documentElement.classList.remove('edu-side-mini')
  }, [mini])
  return [mini, () => setMini((v) => !v)]
}

export function SidebarHeaderToggle({ mini, onToggle }) {
  return (
    <Button
      type="button"
      className="sidebar-header-toggle"
      onClick={onToggle}
      aria-expanded={!mini}
      aria-label={mini ? 'Mở rộng menu' : 'Thu gọn menu'}
      title={mini ? 'Mở rộng menu' : 'Thu gọn menu'}
    >
      {mini ? <ChevronRight className="dashboard-sidebar__chevron-right" /> : <ChevronLeft className="dashboard-sidebar__chevron-left" />}
    </Button>
  )
}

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
  mini = false,
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const [menuQuery, setMenuQuery] = useState('')
  // Nhóm đánh dấu collapsedByDefault (vd Công cụ cá nhân) thu gọn ngay
  // từ đầu; đang ở trang thuộc nhóm đó thì effect bên dưới tự mở nhóm.
  const [collapsed, setCollapsed] = useState(
    () => new Set(sectionsConfig.filter((s) => s.collapsedByDefault).map((s) => s.id)),
  )
  const navRef = useRef(null)

  // Thu gọn đổi từ nút mũi tên trên header; mini bật thì xoá tìm kiếm menu
  // để không giữ lọc ẩn khi ô tìm kiếm bị ẩn.
  useEffect(() => { if (mini) setMenuQuery('') }, [mini])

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
  // Trang con/detail (vd chi tiết bài tập) active theo mục cha; phụ huynh
  // section con dạng "assignments/..." cũng khớp mục đầu. Khớp dài nhất
  // trước để không active nhầm sibling có tiền tố giống nhau.
  const activeId = (() => {
    const ids = sections.flatMap((s) => s.items.map((i) => i.id))
    const resolved = resolveAdminMenuId(screen)
    if (ids.includes(resolved)) return resolved
    const prefix = ids.filter((id) => String(screen || '').startsWith(`${id}-`) || String(screen || '').startsWith(`${id}/`))
      .sort((a, b) => b.length - a.length)[0]
    return prefix || null
  })()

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
    <div key="plus" className="dashboard-sidebar__layout--2 admin-flex-row admin-relative">
      <Button onClick={() => setMoreOpen((v) => !v)}
        aria-label={todoTotal > 0 ? `Mở bảng quản lý — ${todoTotal} việc cần làm` : 'Mở bảng quản lý'}
        className={cx('edu-mobile-plus', moreOpen && 'is-open')}>
        <IconAdd />
        <Badge value={todoTotal} label="việc cần làm" className="edu-plus-badge" />
      </Button>
    </div>
  )

  // [mục 1, mục 2, "+", Trang chủ, Hồ sơ]
  const mobileTabs = [
    ...mobileMain.slice(0, 2).map((t) => <MobileTab key={t.id} item={t} active={activeId === t.id} />),
    plusButton,
    ...mobileMain.slice(2).map((t) => <MobileTab key={t.id} item={t} active={activeId === t.id} />),
    profile && user && <MobileTab key={profile.id} item={profile} active={screen === profile.id} />,
  ]

  return (
    <>
       <aside className={cx('edu-admin-sidebar', mini && 'is-mini')}>
        <div className="dashboard-sidebar__layout--3 admin-flex-row">
          <div className="edu-menu-search">
            <Search className="edu-menu-search__icon" aria-hidden="true" />
            <Input variant="plain" eventChange
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') setMenuQuery('') }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="edu-menu-search__input"
            />
            {menuQuery && (
              <Button type="button" onClick={() => setMenuQuery('')} aria-label="Xoá tìm kiếm menu" className="edu-menu-search__clear">
                <IconClose className="dashboard-sidebar__icon-close--3" />
              </Button>
            )}
          </div>
          <nav className="dashboard-sidebar__nav admin-flex-grow edu-menu" ref={navRef}>
            {shownSections.length === 0 && (
              <p className="dashboard-sidebar__text--7">Không tìm thấy mục nào khớp “{menuQuery.trim()}”.</p>
            )}
            {shownSections.map((s) => (
              <MenuSection key={s.id} section={s} activeId={activeId}
                collapsed={!mini && !menuKey && collapsed.has(s.id)} onToggle={() => toggle(s.id)} />
            ))}
          </nav>
          {user && <UserCard user={user} role={role} />}
        </div>
      </aside>

      <nav className="dashboard-sidebar__nav--2 edu-mobile-nav">
        <div className="dashboard-sidebar__layout--4 admin-flex-row">{mobileTabs}</div>
      </nav>

      {moreOpen && (
        <MorePanel sections={sections} count={count} activeId={activeId} user={user}
          title={title} searchPlaceholder={searchPlaceholder} homeItem={homeItem}
          onClose={() => setMoreOpen(false)} onLogout={onLogout} />
      )}
    </>
  )
}
import {
  ChevronDown, Coins, House, LayoutDashboard,
  Settings, Star, Users,
} from "lucide-react";
import { IconUser, ThemeToggle } from "../ui";
import { logoSrc, shortCount } from "../../lib/homeUtils.js";
import { canAccessDashboard } from "../../config/roles.js";
import HomeNotificationBell from "./HomeNotificationBell.jsx";

function WalletButton({ kind, icon, value, loaded, onClick, ariaLabel, title }) {
  const inner = (
    <>
      <span className={`gq-wallet__ico gq-wallet__ico--${kind}`} aria-hidden="true">{icon}</span>
      <span className="gq-wallet__val">{!loaded ? "…" : shortCount(value)}</span>
    </>
  );
  if (!onClick) {
    return (
      <span className="gq-wallet gq-wallet--static" title={title} aria-label={ariaLabel}>
        {inner}
      </span>
    );
  }
  return (
    <button type="button" className="gq-wallet" onClick={onClick} aria-label={ariaLabel} title={title}>
      {inner}
    </button>
  );
}

export default function HomeHeader({
  userAuth, wallet, heroName, goTo,
  unreadCount, notifOpen, onToggleNotifs, menuOpen, openMenu, openMenuHover, scheduleMenuClose,
}) {
  /* Nav pill giữa header: Trang chủ / (Phụ huynh nếu role=parent) /
   * (Dashboard nếu có quyền vào khu quản trị) / Cài đặt (mở modal Menu).
   * Trước 23/12 có tab Học tập/Bạn bè, chức năng vẫn ở Menu. Tìm kiếm
   * chuyển xuống thanh riêng dưới khung cảnh (vẫn đủ chức năng). */
  const role = userAuth?.user?.role;
  const nav = [
    { key: "home", icon: House, label: "Trang chủ", active: true, onClick: () => window.scrollTo({ top: 0, behavior: "smooth" }) },
    // Mục "Phụ huynh" chuyển từ modal Menu ra thanh tab (chỉ tài khoản Phụ huynh).
    ...(role === "parent"
      ? [{ key: "parent", icon: Users, label: "Phụ huynh", onClick: () => goTo("/parent") }]
      : []),
    // Dashboard chỉ hiện cho tài khoản được vào khu quản trị (admin/giáo viên).
    ...(canAccessDashboard(role)
      ? [{ key: "dashboard", icon: LayoutDashboard, label: "Dashboard", onClick: () => goTo("/dashboard") }]
      : []),
    { key: "settings", icon: Settings, label: "Cài đặt", onClick: openMenu },
  ];
  return (
    <header className="gq-top">
      <div className="gq-top__row">
        <div className="gq-top__left">
          <div className="gq-logo">
            <img
              className="gq-logo__img"
              src={logoSrc()}
              fetchPriority="high"
              decoding="async"
              alt="EduPlay"
            />
          </div>
        </div>

        <nav className="gq-topnav" aria-label="Điều hướng chính">
          {nav.map(({ key, icon: Icon, label, active, onClick }) => (
            <button
              key={key}
              type="button"
              className={`gq-topnav__item${active ? " is-active" : ""}${key === "settings" ? " gq-menu-root" : ""}`}
              aria-current={active ? "page" : undefined}
              aria-expanded={key === "settings" ? menuOpen : undefined}
              onClick={onClick}
              onMouseEnter={key === "settings" ? openMenuHover : undefined}
              onMouseLeave={key === "settings" ? scheduleMenuClose : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Header: Xu bấm mở Cửa hàng; hồ sơ mở trang Bé (/kid-dashboard).
            Nút Thú cưng đã bỏ vì đã có thẻ "Nuôi Thú Cưng" bên dưới. */}
        <div className="gq-actions">
          {userAuth?.user && (<>
            <WalletButton kind="coin" icon={<Coins className="w-4 h-4" />} value={wallet.coins} loaded={wallet.loaded}
              onClick={() => goTo("/store")} ariaLabel={`Xu: ${wallet.coins} — mở cửa hàng`} title="Xu của bé — mở cửa hàng" />
            <WalletButton kind="star" icon={<Star className="w-4 h-4" fill="currentColor" />} value={wallet.stars} loaded={wallet.loaded}
              ariaLabel={`Sao: ${wallet.stars}`} title="Sao của bé" />
            <button type="button" className="gq-kidchip" onClick={() => goTo("/kid-dashboard")} aria-label={`Hồ sơ của ${heroName}`} title={`Hồ sơ của ${heroName}`}>
              <span className="gq-kidchip__ava" aria-hidden="true"><IconUser className="w-4 h-4" /></span>
              <span className="gq-kidchip__name">{heroName}</span>
              <ChevronDown className="w-3.5 h-3.5 gq-kidchip__chev" aria-hidden="true" />
            </button>
          </>)}
          {/* Nút âm thanh tạm ẩn — chưa cần (Nguyên 22/12). Bỏ comment
              này + import Volume2/VolumeX là hiện lại.
          <button className="gq-iconbtn" onClick={toggleSound} aria-label="Âm thanh">
            {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button> */}
          {/* Chuyển Sáng/Tối — lưu trên máy này (useTheme), áp cho cả
              trang chủ lẫn khu quản trị. */}
          {userAuth?.user && (
            <HomeNotificationBell className="gq-iconbtn" unreadCount={unreadCount} open={notifOpen} onToggle={onToggleNotifs} />
          )}
          <ThemeToggle className="gq-iconbtn" />
          {/* Không còn nút bánh răng riêng bên phải: tab Cài đặt ở nav
              giữa đã mở đúng modal Menu này (Nguyên 23/12). */}
        </div>
      </div>

    </header>
  );
}

import { ChevronDown, Coins, LayoutDashboard, Settings, Star } from "lucide-react";
import { IconUser, ThemeToggle } from "../ui";
import { canAccessDashboard } from "../../config/roles.js";
import { moodLabel } from "../../pet/petApi.js";
import { shortCount } from "../../lib/homeUtils.js";
import { PetAvatar } from "../PetAvatar.jsx";
import GameSearchInput from "./GameSearchInput.jsx";

function WalletButton({ kind, icon, value, loaded, onClick, ariaLabel, title }) {
  return (
    <button className="gq-wallet" onClick={onClick} aria-label={ariaLabel} title={title}>
      <span className={`gq-wallet__ico gq-wallet__ico--${kind}`} aria-hidden="true">{icon}</span>
      <span className="gq-wallet__val">{!loaded ? "…" : shortCount(value)}</span>
    </button>
  );
}

export default function HomeHeader({
  userAuth, query, onQueryChange, wallet, pet, petName, heroName, goTo,
  unreadCount, menuOpen, openMenu, openMenuHover, scheduleMenuClose,
}) {
  return (
    <header className="gq-top">
      <div className="gq-top__row">
        {/* Trái: logo + search. Phải: cụm Admin/Xu/Sao/pet/profile/
            sáng tối/Menu — hai phía cân đối hai mép header. */}
        <div className="gq-top__left">
        <div className="gq-logo">
          <img
            className="gq-logo__img"
            src={`${import.meta.env.BASE_URL}eduplay-logo.svg`}
            fetchPriority="high"
            decoding="async"
            alt="EduPlay"
          />
        </div>

        {/* Tìm kiếm đưa lên header (Nguyên 22/12) — bản dưới hero chỉ
            còn hiện ở mobile, nơi header desktop bị ẩn. */}
        <div className="gq-searchbar gq-searchbar--head">
          <GameSearchInput value={query} onChange={onQueryChange} />
        </div>
        </div>

        {/* Header (Nguyên 22/12 sửa lại): Admin/Xu/Sao/pet/profile trả
            lên header; 3 nút Bài học/Nhập mã/Chơi ngay chuyển xuống
            dưới ô chào trắng, giữa Sao Vàng và nhân vật avatar. */}
        <div className="gq-actions">
          {canAccessDashboard(userAuth?.user?.role) && (
            <button className="gq-adminbtn" onClick={() => goTo("/dashboard")} aria-label="Admin Dashboard" title="Admin Dashboard">
              <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </button>
          )}
          {userAuth?.user && (<>
            <WalletButton kind="coin" icon={<Coins className="w-4 h-4" />} value={wallet.coins} loaded={wallet.loaded}
              onClick={() => goTo("/my-coins")} ariaLabel={`Xu: ${wallet.coins}`} title="Xu của bé" />
            <WalletButton kind="star" icon={<Star className="w-4 h-4" fill="currentColor" />} value={wallet.stars} loaded={wallet.loaded}
              onClick={() => goTo("/store")} ariaLabel={`Sao: ${wallet.stars} — mở cửa hàng sao`} title="Cửa hàng sao — đổi coin ⇄ sao" />
            <button className="gq-petchip" onClick={() => goTo("/pet")} title={`${petName} · cấp ${pet.level}`}>
              <PetAvatar size={30} ring={false} />
              <span className="gq-petchip__txt">
                <span className="gq-petchip__name">{petName}</span>
                <span className="gq-petchip__sub">Cấp {pet.level} · {moodLabel(pet.mood)}</span>
              </span>
              <ChevronDown className="w-4 h-4 gq-petchip__chev" aria-hidden="true" />
            </button>
            <button className="gq-kidchip" onClick={() => goTo("/profile")} aria-label={`Hồ sơ của ${heroName}`} title="Hồ sơ của bé">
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
          <ThemeToggle className="gq-iconbtn" />
          <button
            className="gq-iconbtn gq-menu-root"
            onClick={openMenu}
            onMouseEnter={openMenuHover}
            onMouseLeave={scheduleMenuClose}
            aria-label="Menu"
            aria-expanded={menuOpen}
          >
            <Settings className="w-5 h-5" />
            {unreadCount > 0 && <span className="gq-iconbtn__n">{unreadCount}</span>}
          </button>
        </div>
      </div>

    </header>
  );
}

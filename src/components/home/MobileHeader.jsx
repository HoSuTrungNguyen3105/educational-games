import { Coins, Grip, Settings, Star } from "lucide-react";
import { ThemeToggle } from "../ui";
import { logoSrc, shortCount } from "../../lib/homeUtils.js";
import GameSearchInput from "./GameSearchInput.jsx";
import HomeNotificationBell from "./HomeNotificationBell.jsx";

export default function MobileHeader({
  userAuth, homeBgUrl, unreadCount, notifOpen, onToggleNotifs, menuOpen, openMenu, query, onQueryChange,
  heroName, wallet, gameCount, petName, pet, goTo, onUserLogin, onRandomPlay: handleRandomPlay,
}) {
  return (
    <>
      {/* Header mobile kiểu app điện thoại (22/12, theo ảnh mẫu Nguyên
          gửi): search, chào bé, thẻ thông tin trắng — nội dung EduPlay
          thật. Nền header KHÔNG ép Giáng sinh: dùng đúng ảnh nền admin
          đã chọn ở Cài đặt hệ thống (homeBgUrl, đồng bộ desktop/mobile);
          admin chọn preset "Giáng sinh" mới hiện tranh Giáng sinh. */}
      <div className="gq-mxmas" style={{ "--gq-mxmas-bg": homeBgUrl ? `url(${homeBgUrl})` : "none" }}>
        {/* Lớp nền riêng: Anime Theme chỉ lọc tranh nền, không đổi màu
            nút/chữ/Sao Vàng ở header mobile. */}
        <div className="gq-mxmas__bg" aria-hidden="true" />
        <div className="gq-mxmas__top">
          <button className="gq-mxmas__iconbtn gq-menu-root" onClick={openMenu} aria-label="Menu" aria-expanded={menuOpen}>
            <Grip className="w-5 h-5" />
          </button>
          <span className="gq-mxmas__logo">
            <img src={logoSrc()} alt="EduPlay" fetchPriority="high" decoding="async" />
          </span>
          <GameSearchInput
            value={query}
            onChange={onQueryChange}
            className="gq-mxmas__search"
            iconClass="w-4 h-4"
            type="text"
            clearClass={null}
            placeholder="Tìm trò chơi, bài học…"
          />
          {userAuth?.user && (
            <HomeNotificationBell className="gq-mxmas__iconbtn" unreadCount={unreadCount} open={notifOpen} onToggle={onToggleNotifs} />
          )}
          <button type="button" className="gq-mxmas__iconbtn gq-menu-root" onClick={openMenu} aria-label="Cài đặt" title="Cài đặt" aria-expanded={menuOpen}>
            <Settings className="w-5 h-5" aria-hidden="true" />
          </button>
          <ThemeToggle className="gq-mxmas__iconbtn" />
        </div>

        {/* Mobile chỉ một nhân vật Sao Vàng bên trái + lời thoại bên
            phải (Nguyên 23/12). Thông tin học tập chuyển xuống lưới
            Tiện ích của bé, thay ô Danh mục. */}
        <div className="gq-mxmas__talk">
          <img
            className="gq-mxmas__mascot"
            src={`${import.meta.env.BASE_URL}hero-mascot.svg`}
            alt="Sao Vàng"
            decoding="async"
          />
          <div className="gq-mxmas__hello gq-manga-bubble gq-manga-bubble--mobile">
            <div className="gq-mxmas__hellotxt">
              <span>Xin chào,</span>
              <b>{userAuth?.user ? heroName : "bạn nhỏ"}!</b>
              <small>{userAuth?.user ? `${petName} đang chờ bé đó. Cùng học và chơi nhé!` : "Cùng khám phá EduPlay nhé!"}</small>
            </div>
          </div>
        </div>

        <div className="gq-mxmas__balance">
          {userAuth?.user ? (
            <>
              <span className="gq-mxmas__bal-lbl">Xu của bé</span>
              <span className="gq-mxmas__bal-val"><Coins className="w-4 h-4" aria-hidden="true" /> {!wallet.loaded ? "…" : shortCount(wallet.coins)}</span>
              <span className="gq-mxmas__bal-star"><Star className="w-4 h-4" fill="currentColor" aria-hidden="true" /> {!wallet.loaded ? "…" : shortCount(wallet.stars)} sao</span>
            </>
          ) : (
            <>
              <span className="gq-mxmas__bal-lbl">Trò chơi đang chờ bé</span>
              <span className="gq-mxmas__bal-val">{gameCount} trò chơi</span>
            </>
          )}
        </div>

        <div className="gq-mxmas__card">
          <div className="gq-mxmas__cardtxt">
            <span>{userAuth?.user ? `${petName} · cấp ${pet.level}` : "Học mà chơi, chơi mà học"}</span>
            <b>{userAuth?.user ? heroName : "EduPlay"}</b>
          </div>
          <div className="gq-mxmas__cardbtns">
            {userAuth?.user ? (
              <button className="gq-mxmas__btn gq-mxmas__btn--light" onClick={() => goTo("/lessons")}>Bài học</button>
            ) : (
              <button className="gq-mxmas__btn gq-mxmas__btn--light" onClick={onUserLogin}>Đăng nhập</button>
            )}
            <button className="gq-mxmas__btn gq-mxmas__btn--solid" onClick={handleRandomPlay}>Chơi ngay</button>
          </div>
        </div>
      </div>
    </>
  );
}

import { BookOpen, LogIn, Play, Ticket } from "lucide-react";
import HomeCharacter from "./HomeCharacter.jsx";
import PlayButton from "./PlayButton.jsx";

/* Mascot Sao Vàng ở hero trang chủ: Nguyên chốt 2026-12-09 dùng lại
 * ảnh tĩnh cũ (mặt trời vàng), không dùng sprite/pixel nữa. */
function HeroSpriteMascot() {
  return (
    <span className="gq-hero__mascot" style={{ display: "inline-block" }}>
      <img
        src={`${import.meta.env.BASE_URL}hero-mascot.svg`}
        fetchPriority="high"
        decoding="async"
        alt=""
        style={{ width: "100%" }}
      />
    </span>
  );
}

export default function HomeHero({
  userAuth, loading, heroName, gameCount, petName, charCelebrate,
  goTo, onUserLogin, onEnterCode, onRandomPlay,
}) {
  return (
    <section className="gq-hero" aria-label="Lời chào của Đô">
      <div className="gq-hero__art" aria-hidden="true">
        <HeroSpriteMascot />
        <span className="gq-spark gq-spark--1">★</span>
        <span className="gq-spark gq-spark--2">★</span>
        <span className="gq-spark gq-spark--3">★</span>
      </div>
      <div className="gq-hero__bubble">
        <p className="gq-hero__hi">{userAuth?.user ? `Chào ${heroName}! 👋` : "Chào bạn! 👋"}</p>
        <p className="gq-hero__ask">
          {loading
            ? "Đô đang mời trò chơi ra đây rồi…"
            : userAuth?.user
              ? <>Hôm nay có <b className="gq-hero__count">{gameCount}</b> trò chơi đang chờ bé đó!</>
              : <><b className="gq-hero__count">{gameCount} trò chơi</b> vừa học vừa chơi đang chờ bạn khám phá!</>}
        </p>
        {/* Dải ruy-băng vàng dưới lời chào: đã đăng nhập thì gọi tên thú
            cưng (bạn đồng hành của bé, tên đổi theo hồ sơ thú cưng);
            khách thì là lời mời khám phá chung. */}
        <div className="gq-hero__row">
          {userAuth?.user ? (
            <p className="gq-hero__ribbon">
              <span aria-hidden="true">🐾</span>{" "}
              <span><b>{petName}</b> đang chờ bé cùng học đó!</span>
            </p>
          ) : (
            <p className="gq-hero__ribbon">
              <span aria-hidden="true">🎓</span>{" "}
              <span>Chơi thử ngay không cần đăng nhập — đăng nhập để lưu xu, sao và cúp nhé!</span>
            </p>
          )}
          {/* Chưa đăng nhập thì không chào ai cả — tên bé trong kidSettings là của
              máy này, có thể là của tài khoản khác dùng chung thiết bị. */}
          {!userAuth?.user && (
            <button className="gq-hero__login" onClick={onUserLogin}>Hãy đăng nhập</button>
          )}
        </div>
      </div>
      {/* 3 nút chính ngay dưới ô trắng, căn giữa hai nhân vật. */}
      <div className="gq-playbar gq-hero__playbar">
        {userAuth?.user ? (
          <PlayButton variant="learn" icon={<BookOpen className="w-6 h-6" />} label="Bài học" onClick={() => goTo("/lessons")} />
        ) : (
          <PlayButton variant="learn" icon={<LogIn className="w-6 h-6" />} label="Đăng nhập" onClick={onUserLogin} />
        )}
        <PlayButton variant="code" icon={<Ticket className="w-6 h-6" />} label="Nhập mã" onClick={onEnterCode} />
        <PlayButton variant="go" icon={<Play className="w-6 h-6" fill="currentColor" />} label="Chơi ngay" chevron={false} onClick={onRandomPlay} />
      </div>
      {/* Nhân vật của chính bé (body theo bộ đồ đã lưu) đứng cạnh
          bong bóng chào — chỉ hiện khi đã đăng nhập. */}
      <HomeCharacter userAuth={userAuth} celebrateKey={charCelebrate} />
    </section>
  );
}

import {
  Award, Backpack, BookOpen, Bot, ChevronRight, Flame, Gift, Layers,
  Lightbulb, LogIn, Play, Sparkles, Star, Target, Ticket, Trophy, Zap,
} from "lucide-react";
import HomeCharacter from "./HomeCharacter.jsx";
import PlayButton from "./PlayButton.jsx";
import CheckinCard from "./CheckinCard.jsx";
import HomeAcademyCategories from "./HomeAcademyCategories.jsx";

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

/* Khung cảnh đầu trang theo ảnh mẫu học viện 23/12: cột trái chào +
 * nhiệm vụ hôm nay + chuỗi ngày học, giữa Sao Vàng + nhân vật của bé,
 * phải sự kiện + rail Quà tặng/Bảng xếp hạng/Túi đồ, chân là 6 thẻ màu.
 * Số nhiệm vụ/chuỗi/sự kiện đều lấy dữ liệu thật từ /api/home; khách
 * chưa đăng nhập thấy lời mời đăng nhập thay số liệu của người khác. */
export default function HomeHero({
  userAuth, loading, heroName, gameCount, petName, charCelebrate,
  dailyTasks, checkinState, onCheckedIn, events,
  goTo, scrollTo, onUserLogin, onEnterCode, onRandomPlay, onOpenAi,
}) {
  const user = userAuth?.user;
  const tasks = Array.isArray(dailyTasks) ? dailyTasks : [];
  const task = tasks.find((t) => !t.completed && !t.claimed) || tasks[0] || null;
  const doneTasks = tasks.filter((t) => t.completed || t.claimed).length;
  const event = Array.isArray(events) ? events[0] : null;
  const requireLogin = (path) => () => (user ? goTo(path) : onUserLogin());

  return (
    <section className="gq-hero gq-academy" aria-label="Học viện EduPlay">
      <div className="gq-academy__grid">
        <div className="gq-academy__left">
          <div className="gq-academy-card gq-academy-hello gq-manga-bubble">
            <span className="gq-academy-hello__ava" aria-hidden="true"><Sparkles /></span>
            <div className="gq-academy-hello__txt">
              <p className="gq-hero__hi">{user ? `Chào ${heroName}! 👋` : "Chào bạn! 👋"}</p>
              <p className="gq-academy-hello__sub">
                {loading
                  ? "Đô đang mời trò chơi ra đây rồi…"
                  : user
                    ? <>Cùng khám phá thế giới EduPlay nhé! <b>{petName}</b> đang chờ bé đó.</>
                    : <><b>{gameCount} trò chơi</b> vừa học vừa chơi đang chờ bạn khám phá!</>}
              </p>
            </div>
            {!user && (
              <button type="button" className="gq-hero__login" onClick={onUserLogin}>Đăng nhập</button>
            )}
          </div>

          <div className="gq-academy-card gq-academy-task">
            <div className="gq-academy-task__head">
              <span><Star fill="currentColor" aria-hidden="true" /> Nhiệm vụ hôm nay</span>
              <button type="button" onClick={requireLogin("/daily-tasks")}>
                Xem tất cả <ChevronRight aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="gq-academy-task__row" onClick={requireLogin("/daily-tasks")}>
              <span className="gq-academy-task__target" aria-hidden="true"><Target /></span>
              <span className="gq-academy-task__name">
                {user && task ? task.name : user ? "Chưa có nhiệm vụ hôm nay" : "Đăng nhập để nhận nhiệm vụ mỗi ngày"}
              </span>
              {user && task && <b>{Math.min(task.progress || 0, task.target || 0)}/{task.target || 0}</b>}
              <Gift aria-hidden="true" />
            </button>
            {user && tasks.length > 0 && (
              <div className="gq-academy-task__bar" aria-hidden="true">
                <span style={{ width: `${Math.round((doneTasks / tasks.length) * 100)}%` }} />
              </div>
            )}
          </div>

          {user?.role === "student" && checkinState?.status ? (
            <CheckinCard state={checkinState} onCheckedIn={onCheckedIn} className="gq-checkin--academy" />
          ) : (
            <button type="button" className="gq-academy-card gq-academy-streak" onClick={requireLogin("/lessons")}>
              <Flame fill="currentColor" aria-hidden="true" />
              <span>
                <b>{user ? "Bài học hôm nay" : "Chuỗi ngày học"}</b>
                <small>{user ? "Vào học để giữ chuỗi mỗi ngày nhé!" : "Đăng nhập để bắt đầu chuỗi ngày học"}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          )}

          <nav className="gq-academy-quick" aria-label="Khám phá nhanh">
            {[
              [Lightbulb, "Kiến thức mỗi ngày", "sky", () => goTo("/lessons")],
              [Zap, "Thử thách nhanh", "amber", () => goTo("/events")],
              [Layers, "Bộ sưu tập", "violet", requireLogin("/store")],
              [Award, "Thành tích học tập", "pink", requireLogin("/my-coins")],
            ].map(([Icon, label, tint, onClick]) => (
              <button key={label} type="button" className={`gq-academy-quick__item gq-academy-quick__item--${tint}`} onClick={onClick}>
                <span aria-hidden="true"><Icon /></span>
                <b>{label}</b>
              </button>
            ))}
          </nav>
        </div>

        <div className="gq-academy__center">
          <div className="gq-hero__art" aria-hidden="true">
            <HeroSpriteMascot />
            <span className="gq-spark gq-spark--1">★</span>
            <span className="gq-spark gq-spark--2">★</span>
            <span className="gq-spark gq-spark--3">★</span>
          </div>
          <HomeCharacter userAuth={userAuth} celebrateKey={charCelebrate} />
          <div className="gq-playbar gq-hero__playbar">
            {user ? (
              <PlayButton variant="learn" icon={<BookOpen className="w-6 h-6" />} label="Bài học" onClick={() => goTo("/lessons")} />
            ) : (
              <PlayButton variant="learn" icon={<LogIn className="w-6 h-6" />} label="Đăng nhập" onClick={onUserLogin} />
            )}
            <PlayButton variant="code" icon={<Ticket className="w-6 h-6" />} label="Nhập mã" onClick={onEnterCode} />
            <PlayButton variant="go" icon={<Play className="w-6 h-6" fill="currentColor" />} label="Chơi ngay" chevron={false} onClick={onRandomPlay} />
          </div>
        </div>

        <div className="gq-academy__right">
          <button
            type="button"
            className="gq-academy-event"
            onClick={() => goTo(event ? `/events/${event.id}` : "/events")}
          >
            <span className="gq-academy-event__tag">{event ? "Sự kiện đặc biệt" : "Sự kiện & thử thách"}</span>
            <span className="gq-academy-event__title">
              {event ? event.name : <>Khám phá<br />Học viện Tri Thức</>}
            </span>
            <span className="gq-academy-event__cta">Tham gia ngay <ChevronRight aria-hidden="true" /></span>
            <BookOpen className="gq-academy-event__book" aria-hidden="true" />
          </button>
          <div className="gq-academy-rail" aria-label="Lối tắt">
            <button type="button" onClick={requireLogin("/daily-tasks")}>
              <Gift aria-hidden="true" /><span>Quà tặng</span>
            </button>
            <button type="button" onClick={() => goTo("/leaderboard")}>
              <Trophy aria-hidden="true" /><span>Bảng xếp hạng</span>
            </button>
            <button type="button" onClick={requireLogin("/store")}>
              <Backpack aria-hidden="true" /><span>Túi đồ</span>
            </button>
          </div>
        </div>
      </div>

      <HomeAcademyCategories goTo={goTo} scrollTo={scrollTo} />

      <div className="gq-academy__foot">
        <button type="button" className="gq-academy-ai" onClick={onOpenAi}>
          <span aria-hidden="true"><Bot /></span>
          <span><b>AI Gia Sư</b><small>Học thông minh hơn!</small></span>
          <ChevronRight aria-hidden="true" />
        </button>
        <p className="gq-academy-slogan">
          <Star fill="currentColor" aria-hidden="true" />
          <span>Cùng EduPlay<br />vươn tới ước mơ nhé!</span>
        </p>
      </div>
    </section>
  );
}

import { useState } from "react";
import {
  Backpack, BookOpen, Bot, Check, CheckCircle2, ChevronRight, Coins, Flame, Gift, GraduationCap,
  LogIn, Play, ShipWheel, Sparkles, Star, Target, Ticket, Trophy,
} from "lucide-react";
import { taskService } from "../../services/taskService.js";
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
 * nhiệm vụ hôm nay + chuỗi ngày học, giữa Sao Vàng + nhân vật của bé +
 * 3 nút Bài học/Nhập mã/Chơi ngay + rail Vòng quay/Bảng xếp hạng/Túi
 * đồ/AI Gia Sư ngay dưới 3 nút (Nguyên chốt 26/12), phải sự kiện +
 * Học tiếp, chân là 6 thẻ màu. Số nhiệm vụ/chuỗi/sự kiện đều lấy dữ
 * liệu thật từ /api/home; khách chưa đăng nhập thấy lời mời đăng nhập
 * thay số liệu của người khác. */
/* Panel "Học tiếp" ở cột phải dưới thẻ sự kiện (ảnh 26/12): bài đang
 * học dở/bài tiếp theo + tiến độ thật từ /api/home
 * (continueLesson, chỉ học sinh). Khách thấy lời mời đăng nhập, vai
 * khác thấy lối vào danh sách bài học — không bịa tiến độ. */
function ContinueLessonPanel({ user, data, loading, goTo, onUserLogin }) {
  const lesson = data?.lesson || null;
  const total = Number(data?.totalCount) || 0;
  const done = Number(data?.completedCount) || 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const isStudent = user?.role === "student";

  let body;
  if (!user) {
    body = (
      <>
        <p className="gq-continue__title">Học tiếp mỗi ngày</p>
        <p className="gq-continue__sub">Đăng nhập để lưu bài đang học và gợi ý bài tiếp theo.</p>
        <button type="button" className="gq-continue__cta" onClick={onUserLogin}>
          <LogIn aria-hidden="true" /> Đăng nhập để học
        </button>
      </>
    );
  } else if (!isStudent) {
    body = (
      <>
        <p className="gq-continue__title">Bài học EduPlay</p>
        <p className="gq-continue__sub">Danh sách bài học đã xuất bản cho học sinh.</p>
        <button type="button" className="gq-continue__cta" onClick={() => goTo("/lessons")}>
          <BookOpen aria-hidden="true" /> Xem bài học
        </button>
      </>
    );
  } else if (loading) {
    body = (
      <div className="gq-continue__loading" role="status" aria-label="Đang tải bài học">
        <span className="gq-continue__skeleton gq-continue__skeleton--title" />
        <span className="gq-continue__skeleton" />
        <span className="gq-continue__skeleton gq-continue__skeleton--bar" />
        <small>Đang tải bài học của bé…</small>
      </div>
    );
  } else if (lesson) {
    const meta = [lesson.subject, lesson.grade ? `Lớp ${lesson.grade}` : ""].filter(Boolean).join(" · ");
    body = (
      <>
        <p className="gq-continue__title">{lesson.title}</p>
        <p className="gq-continue__sub">
          {meta}
          {lesson.status === "doing" && lesson.totalQuestions > 0
            ? `${meta ? " · " : ""}Đúng ${lesson.correctCount}/${lesson.totalQuestions} câu`
            : ""}
        </p>
        <div className="gq-continue__bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
        <p className="gq-continue__progress">Hoàn thành {done}/{total} bài học</p>
        <div className="gq-continue__actions">
          <button type="button" className="gq-continue__cta" onClick={() => goTo(`/lessons/${lesson.id}`)}>
            <Play aria-hidden="true" fill="currentColor" /> {lesson.status === "doing" ? "Học tiếp" : "Học ngay"}
          </button>
          <button type="button" className="gq-continue__all" onClick={() => goTo("/lessons")} title="Xem tất cả bài học">Tất cả</button>
        </div>
      </>
    );
  } else if (total > 0) {
    body = (
      <>
        <p className="gq-continue__title"><CheckCircle2 aria-hidden="true" /> Bé học giỏi quá!</p>
        <p className="gq-continue__sub">Đã xong tất cả {total} bài học. Học lại bài yêu thích nhé!</p>
        <div className="gq-continue__bar" aria-hidden="true"><span style={{ width: "100%" }} /></div>
        <button type="button" className="gq-continue__cta" onClick={() => goTo("/lessons")}>
          <BookOpen aria-hidden="true" /> Xem lại bài học
        </button>
      </>
    );
  } else {
    body = (
      <>
        <p className="gq-continue__title">Chưa có bài học nào</p>
        <p className="gq-continue__sub">Bài học mới sẽ hiện khi thầy cô xuất bản.</p>
        <button type="button" className="gq-continue__cta" onClick={() => goTo("/lessons")}>
          <BookOpen aria-hidden="true" /> Xem bài học
        </button>
      </>
    );
  }

  return (
    <div className="gq-academy-card gq-continue">
      <div className="gq-continue__head">
        <span><GraduationCap aria-hidden="true" /> Học tiếp</span>
        {isStudent && lesson && (
          <b>{lesson.status === "doing" ? "Đang học" : "Bài mới"}</b>
        )}
      </div>
      {body}
    </div>
  );
}

export default function HomeHero({
  userAuth, loading, heroName, gameCount, petName, charCelebrate,
  dailyTasks, checkinState, onCheckedIn, events, continueLesson, continueLoading,
  goTo, scrollTo, onUserLogin, onEnterCode, onRandomPlay, onOpenAi,
  onTasksChanged, onCoinsChanged,
}) {
  const user = userAuth?.user;
  const tasks = Array.isArray(dailyTasks) ? dailyTasks : [];
  const doneTasks = tasks.filter((t) => t.completed || t.claimed).length;
  /* Thẻ Nhiệm vụ hôm nay hiện tối đa 3 nhiệm vụ thật để lấp khoảng
   * trống cột trái (Nguyên chốt 26/12): ưu tiên nhận thưởng được →
   * chưa hoàn thành → đã nhận, giữ thứ tự gốc trong từng nhóm. */
  const taskRank = (t) => (t.completed && !t.claimed ? 0 : t.claimed ? 2 : 1);
  const shownTasks = [...tasks].sort((a, b) => taskRank(a) - taskRank(b)).slice(0, 3);
  const [claimingId, setClaimingId] = useState(null);
  const [claimError, setClaimError] = useState("");
  const claimTask = async (taskId) => {
    if (claimingId) return;
    setClaimingId(taskId);
    setClaimError("");
    try {
      const res = await taskService.claimReward(taskId);
      if (typeof res?.newCoins === "number") onCoinsChanged?.(res.newCoins);
      await onTasksChanged?.();
    } catch (e) {
      setClaimError(e?.message || "Không thể nhận thưởng, bé thử lại nhé!");
    } finally {
      setClaimingId(null);
    }
  };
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
                  ? "Đang mở kho trò chơi cho bé…"
                  : user
                    ? <>Khám phá EduPlay cùng <b>{petName}</b> nhé!</>
                    : <><b>{gameCount} trò chơi</b> vừa học vừa chơi đang chờ bạn!</>}
              </p>
            </div>
            {!user && (
              <button type="button" className="gq-hero__login" onClick={onUserLogin}>Đăng nhập</button>
            )}
          </div>

          <div className="gq-academy-card gq-academy-task">
            <div className="gq-academy-task__head">
              <span><Star fill="currentColor" aria-hidden="true" /> Nhiệm vụ hôm nay</span>
              {user && tasks.length > 0 && (
                <button
                  type="button"
                  onClick={() => goTo("/daily-tasks")}
                  title="Xem tất cả nhiệm vụ"
                  aria-label={`Xem tất cả nhiệm vụ (${doneTasks}/${tasks.length} đã xong)`}
                >
                  {doneTasks}/{tasks.length} <ChevronRight aria-hidden="true" />
                </button>
              )}
            </div>
            {user && shownTasks.length > 0 ? (
              <div className="gq-academy-task__list">
                {shownTasks.map((t) => {
                  const claimable = t.completed && !t.claimed;
                  const target = t.target || 0;
                  const progress = Math.min(t.progress || 0, target);
                  return (
                    <div
                      key={t.id}
                      className={`gq-academy-task__item${t.claimed ? " is-claimed" : ""}`}
                      onClick={() => goTo("/daily-tasks")}
                    >
                      <span className="gq-academy-task__target" aria-hidden="true">
                        {t.claimed ? <Check /> : <Target />}
                      </span>
                      <span className="gq-academy-task__main">
                        <span className="gq-academy-task__name">{t.name}</span>
                        <small className="gq-academy-task__reward">
                          {t.rewardCoin > 0 && <><Coins aria-hidden="true" /> +{t.rewardCoin} xu</>}
                          {t.rewardXp > 0 && <>{t.rewardCoin > 0 ? " · " : ""}+{t.rewardXp} XP</>}
                        </small>
                        <span className="gq-academy-task__minibar" aria-hidden="true">
                          <span style={{ width: `${target > 0 ? Math.round((progress / target) * 100) : 0}%` }} />
                        </span>
                      </span>
                      {claimable ? (
                        <button
                          type="button"
                          className="gq-academy-task__claim"
                          disabled={claimingId !== null}
                          onClick={(e) => { e.stopPropagation(); claimTask(t.id); }}
                        >
                          <Gift aria-hidden="true" /> {claimingId === t.id ? "Đang nhận…" : "Nhận"}
                        </button>
                      ) : (
                        <b className="gq-academy-task__count">{t.claimed ? "Đã nhận" : `${progress}/${target}`}</b>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <button type="button" className="gq-academy-task__row" onClick={requireLogin("/daily-tasks")}>
                <span className="gq-academy-task__target" aria-hidden="true"><Target /></span>
                <span className="gq-academy-task__name">
                  {user ? "Chưa có nhiệm vụ hôm nay" : "Đăng nhập nhận nhiệm vụ ngay!"}
                </span>
                <Gift aria-hidden="true" />
              </button>
            )}
            {claimError && <p className="gq-academy-task__error" role="alert">{claimError}</p>}
            {user && tasks.length > 0 && (
              <div className="gq-academy-task__bar" aria-hidden="true">
                <span style={{ width: `${Math.round((doneTasks / tasks.length) * 100)}%` }} />
              </div>
            )}
          </div>

          {user?.role === "student" && checkinState?.status ? (
            <CheckinCard state={checkinState} onCheckedIn={onCheckedIn} className="gq-checkin--academy" compact />
          ) : (
            <button type="button" className="gq-academy-card gq-academy-streak" onClick={requireLogin("/schedule")}>
              <Flame fill="currentColor" aria-hidden="true" />
              <span>
                <b>{user ? "Lịch học hôm nay" : "Chuỗi ngày học"}</b>
                <small>{user ? "Xếp lịch học để giữ chuỗi mỗi ngày!" : "Đăng nhập để giữ chuỗi ngày học"}</small>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          )}

        </div>

        <div className="gq-academy__center">
          <div className="gq-academy__artrow">
            <div className="gq-hero__art" aria-hidden="true">
              <HeroSpriteMascot />
              <span className="gq-spark gq-spark--1">★</span>
              <span className="gq-spark gq-spark--2">★</span>
              <span className="gq-spark gq-spark--3">★</span>
            </div>
            <HomeCharacter userAuth={userAuth} celebrateKey={charCelebrate} />
          </div>
          <div className="gq-playbar gq-hero__playbar">
            {user ? (
              <PlayButton variant="learn" icon={<BookOpen className="w-6 h-6" />} label="Bài học" onClick={() => goTo("/lessons")} />
            ) : (
              <PlayButton variant="learn" icon={<LogIn className="w-6 h-6" />} label="Đăng nhập" onClick={onUserLogin} />
            )}
            <PlayButton variant="code" icon={<Ticket className="w-6 h-6" />} label="Nhập mã" onClick={onEnterCode} />
            <PlayButton variant="go" icon={<Play className="w-6 h-6" fill="currentColor" />} label="Chơi ngay" chevron={false} onClick={onRandomPlay} />
          </div>
          {user && (
            <div className="gq-academy-rail" aria-label="Lối tắt">
              <button type="button" onClick={requireLogin("/spin-wheel")}>
                <ShipWheel aria-hidden="true" /><span>Vòng quay</span>
              </button>
              <button type="button" onClick={() => goTo("/leaderboard")}>
                <Trophy aria-hidden="true" /><span>Bảng xếp hạng</span>
              </button>
              <button type="button" onClick={requireLogin("/inventory")}>
                <Backpack aria-hidden="true" /><span>Túi đồ</span>
              </button>
              <button type="button" onClick={onOpenAi} title="AI Gia Sư — Học thông minh hơn!">
                <Bot aria-hidden="true" /><span>AI Gia Sư</span>
              </button>
            </div>
          )}
        </div>

        <div className="gq-academy__right">
          <button
            type="button"
            className="gq-academy-event"
            onClick={() => goTo("/events")}
          >
            <span className="gq-academy-event__tag">{event ? "Sự kiện nổi bật" : "Sự kiện & thử thách"}</span>
            <span className="gq-academy-event__title">
              {event ? event.name : <>Khám phá<br />Học viện Tri Thức</>}
            </span>
            <span className="gq-academy-event__cta">Tham gia ngay <ChevronRight aria-hidden="true" /></span>
            <BookOpen className="gq-academy-event__book" aria-hidden="true" />
          </button>
          <ContinueLessonPanel
            user={user}
            data={continueLesson}
            loading={continueLoading}
            goTo={goTo}
            onUserLogin={onUserLogin}
          />
        </div>
      </div>

      <HomeAcademyCategories goTo={goTo} scrollTo={scrollTo} />
    </section>
  );
}

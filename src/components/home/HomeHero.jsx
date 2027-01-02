import { useState } from "react";
import {
  Backpack, BookOpen, Bot, CalendarDays, Check, CheckCircle2, ChevronRight, Coins, Flame, Gift, GraduationCap,
  ClipboardList, Clock3, LogIn, Play, ShipWheel, Sparkles, Star, Target, Ticket, Trophy,
} from "lucide-react";
import { taskService } from "../../services/taskService.js";
import HomeCharacter from "./HomeCharacter.jsx";
import PlayButton from "./PlayButton.jsx";
import CheckinCard from "./CheckinCard.jsx";
import HomeAcademyCategories from "./HomeAcademyCategories.jsx";
import { formatDateVN, formatTimeVN, parseDateVN } from "../../lib/formatVi.js";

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
 * đồ/AI Gia Sư/Sự kiện ngay dưới 3 nút (Sự kiện chuyển vào rail
 * 28/12), phải Học tiếp + Bài tập sắp hạn, chân là 6 thẻ màu. Số nhiệm vụ/chuỗi/sự kiện đều lấy dữ
 * liệu thật từ /api/home; khách chưa đăng nhập thấy lời mời đăng nhập
 * thay số liệu của người khác. */
/* Panel "Học tiếp" ở cột phải (ảnh 26/12, Sự kiện đã vào rail 28/12): bài đang
 * học dở/bài tiếp theo + tiến độ thật từ /api/home
 * (continueLesson, chỉ học sinh). Khách thấy lời mời đăng nhập, vai
 * khác thấy lối vào danh sách bài học — không bịa tiến độ. */
export function ContinueLessonPanel({ user, data, loading, goTo, onUserLogin, className = "" }) {
  // Chỉ hiện bài đang học (không có thì bài đề xuất chưa học); bài đã
  // học xong không hiện ở Học tiếp nữa (Nguyên chốt 30/12), kể cả khi
  // cache cũ còn sót.
  const lessons = (Array.isArray(data?.lessons) && data.lessons.length ? data.lessons : (data?.lesson ? [data.lesson] : []))
    .filter((item) => item && item.status !== "done")
    .slice(0, 1);
  const lesson = lessons[0] || null;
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
  } else if (loading && !data) {
    body = (
      <div className="gq-continue__loading" role="status" aria-label="Đang tải bài học">
        <span className="gq-continue__skeleton gq-continue__skeleton--title" />
        <span className="gq-continue__skeleton" />
        <span className="gq-continue__skeleton gq-continue__skeleton--bar" />
        <small>Đang tải bài học của bé…</small>
      </div>
    );
  } else if (lesson) {
    body = (
      <>
        <div className="gq-continue__list">
          {lessons.map((item) => {
            const meta = [item.subject, item.grade ? `Lớp ${item.grade}` : ""].filter(Boolean).join(" · ");
            const label = item.status === "doing" ? "Đang học" : "Đề xuất";
            return (
              <button key={item.id} type="button" className="gq-continue__item" onClick={() => goTo(`/lessons/${item.id}`)}>
                <span className="gq-continue__item-main">
                  <span className="gq-continue__item-title">{item.title}</span>
                  <small>{meta}{item.status === "doing" && item.totalQuestions > 0 ? `${meta ? " · " : ""}Đúng ${item.correctCount}/${item.totalQuestions} câu` : ""}</small>
                </span>
                <b>{label}</b>
                <ChevronRight aria-hidden="true" />
              </button>
            );
          })}
        </div>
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
    <div className={`gq-academy-card gq-continue ${className}`.trim()}>
      <div className="gq-continue__head">
        <span><GraduationCap aria-hidden="true" /> Học tiếp</span>
        {lesson && (
          <b>{lesson.status === "doing" ? "Đang học" : "Đề xuất"}</b>
        )}
      </div>
      {body}
    </div>
  );
}


/* Section dưới Học tiếp (Nguyên yêu cầu 28/12): Bài tập sắp hạn — dữ
 * liệu thật từ nhóm upcomingAssignments của /api/home (cache localStorage,
 * API riêng /assignments). Học sinh thấy bài chưa nộp gần hạn nhất;
 * giáo viên/admin thấy bài mình giao gần hạn + % đã nộp; phụ huynh/khách
 * thấy lối vào đúng khu của mình, không bịa số. Không trùng Nhiệm vụ
 * hôm nay (cột trái), Lịch học hay Sự kiện. */
export function UpcomingAssignmentsPanel({ user, data, loading, goTo, onUserLogin, className = "" }) {
  const assignments = Array.isArray(data?.assignments) ? data.assignments : [];
  const completedIds = new Set((data?.completedIds || []).map(String));
  const now = Date.now();
  const deadlineMs = (a) => {
    const ms = a?.deadline ? (parseDateVN(a.deadline)?.getTime() ?? NaN) : NaN;
    return Number.isFinite(ms) ? ms : null;
  };
  const active = assignments.filter((a) => a?.status === "ACTIVE");
  const pending = user?.role === "student"
    ? active.filter((a) => !completedIds.has(String(a.id)))
    : active;
  const sorted = [...pending].sort((a, b) => {
    const da = deadlineMs(a); const db = deadlineMs(b);
    if (da == null && db == null) return 0;
    if (da == null) return 1;
    if (db == null) return -1;
    // Quá hạn lên trước (gần nhất), rồi bài sắp hạn tăng dần.
    const rank = (ms) => (ms < now ? 0 : 1);
    return rank(da) - rank(db) || (rank(da) === 0 ? db - da : da - db);
  });
  const next = sorted[0] || null;
  const overdue = next && deadlineMs(next) != null && deadlineMs(next) < now;
  const dueSoon = next && !overdue && deadlineMs(next) != null
    && deadlineMs(next) - now <= 48 * 3600 * 1000;
  const dueText = next?.deadline
    ? `Hạn ${formatTimeVN(next.deadline)} ${formatDateVN(next.deadline).slice(0, 5)}`
    : "Không hạn nộp";
  const questionCount = next ? (next.questionIds?.length ?? next.questionCount ?? 0) : 0;
  const isStaff = user?.role === "teacher" || user?.role === "admin";

  let body;
  if (!user) {
    body = (<>
      <p className="gq-continue__title">Bài tập của bé</p>
      <p className="gq-continue__sub">Đăng nhập để xem bài thầy cô giao và hạn nộp gần nhất.</p>
      <button type="button" className="gq-continue__cta" onClick={onUserLogin}>
        <LogIn aria-hidden="true" /> Đăng nhập để xem
      </button>
    </>);
  } else if (user.role === "parent") {
    body = (<>
      <p className="gq-continue__title">Bài tập của con</p>
      <p className="gq-continue__sub">Xem bài đã giao, hạn nộp và trạng thái nộp của con.</p>
      <button type="button" className="gq-continue__cta" onClick={() => goTo("/parent/assignments")}>
        <ClipboardList aria-hidden="true" /> Xem bài tập của con
      </button>
    </>);
  } else if (loading && !data) {
    body = (
      <div className="gq-continue__loading" role="status" aria-label="Đang tải bài tập">
        <span className="gq-continue__skeleton gq-continue__skeleton--title" />
        <span className="gq-continue__skeleton" />
        <span className="gq-continue__skeleton gq-continue__skeleton--bar" />
        <small>Đang tải bài tập…</small>
      </div>
    );
  } else if (next) {
    body = (<>
      <p className="gq-continue__title">{next.title || "Bài tập"}</p>
      <p className="gq-continue__sub">
        <Clock3 aria-hidden="true" /> {dueText}
        {questionCount > 0 ? ` · ${questionCount} câu` : ""}
        {next.isExam ? " · Bài kiểm tra" : ""}
        {isStaff && next.className ? ` · Lớp ${next.className}` : ""}
      </p>
      {isStaff && next.targetCount != null ? (<>
        <div className="gq-continue__bar" aria-hidden="true">
          <span style={{ width: `${next.submittedPercent ?? 0}%` }} />
        </div>
        <p className="gq-continue__progress">
          Đã nộp {next.submittedStudents ?? 0}/{next.targetCount}
          {next.submittedPercent == null ? "" : ` (${next.submittedPercent}%)`}
        </p>
      </>) : (
        <p className="gq-continue__progress">
          {pending.length > 1
            ? `Còn ${pending.length} bài chưa nộp`
            : "Bài chưa nộp gần nhất của bé"}
        </p>
      )}
      <div className="gq-continue__actions">
        <button
          type="button"
          className="gq-continue__cta"
          onClick={() => goTo(isStaff ? `/dashboard/assignments/${next.id}` : `/assignment/${next.code || next.id}`)}
        >
          <ClipboardList aria-hidden="true" /> {isStaff ? "Xem tiến độ" : "Làm bài"}
        </button>
        <button
          type="button"
          className="gq-continue__all"
          onClick={() => goTo(isStaff ? "/dashboard/assignments" : "/assignment")}
          title="Xem tất cả bài tập"
        >
          Tất cả
        </button>
      </div>
    </>);
  } else {
    body = (<>
      <p className="gq-continue__title"><CheckCircle2 aria-hidden="true" /> Không còn bài sắp hạn</p>
      <p className="gq-continue__sub">
        {isStaff
          ? "Chưa có bài đang mở nào cần theo dõi hạn nộp."
          : active.length > 0
            ? "Bé đã nộp hết bài được giao. Giỏi lắm!"
            : "Thầy cô giao bài mới sẽ hiện ở đây kèm hạn nộp."}
      </p>
      <button
        type="button"
        className="gq-continue__cta"
        onClick={() => goTo(isStaff ? "/dashboard/assignments" : "/assignment")}
      >
        <ClipboardList aria-hidden="true" /> {isStaff ? "Quản lý bài tập" : "Xem bài tập"}
      </button>
    </>);
  }

  return (
    <div className={`gq-academy-card gq-continue gq-upcoming ${className}`.trim()}>
      <div className="gq-continue__head">
        <span><ClipboardList aria-hidden="true" /> Bài tập sắp hạn</span>
        {next && (overdue || dueSoon) && <b>{overdue ? "Làm ngay nhé" : "Sắp đến hạn"}</b>}
        {next && !overdue && !dueSoon && pending.length > 0 && <b>{pending.length} bài</b>}
      </div>
      {body}
    </div>
  );
}

export default function HomeHero({
  userAuth, loading, heroName, gameCount, petName, charCelebrate,
  dailyTasks, checkinState, onCheckedIn, events, continueLesson, continueLoading,
  upcomingAssignments, upcomingLoading,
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
  const eventList = Array.isArray(events) ? events : [];
  const event = eventList.find((e) => e?.status === "running") || eventList[0] || null;
  const hasRunningEvent = eventList.some((e) => e?.status === "running");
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
              <button
                type="button"
                onClick={() => goTo("/events")}
                title={event ? `Sự kiện nổi bật: ${event.name}` : "Sự kiện & thử thách"}
              >
                <CalendarDays aria-hidden="true" /><span>Sự kiện</span>
                {hasRunningEvent && <b className="gq-academy-rail__badge" aria-label="Có sự kiện nổi bật" />}
              </button>
          </div>
        </div>

        <div className="gq-academy__right">
          <ContinueLessonPanel
            user={user}
            data={continueLesson}
            loading={continueLoading}
            goTo={goTo}
            onUserLogin={onUserLogin}
          />
          <UpcomingAssignmentsPanel
            user={user}
            data={upcomingAssignments}
            loading={upcomingLoading}
            goTo={goTo}
            onUserLogin={onUserLogin}
          />
        </div>
      </div>

      <HomeAcademyCategories goTo={goTo} scrollTo={scrollTo} />
    </section>
  );
}

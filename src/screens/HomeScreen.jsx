import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import {
  Backpack, BookOpen, Bot, Calculator, CalendarDays, Gamepad2, Gift, Heart, History,
  KeyRound, LayoutDashboard, LogIn, NotebookPen, Play, School, Search, ShipWheel, Sparkles, Star, Ticket,
} from "lucide-react";
import "../styles/pages/home-gq.css";
import BottomNav, { takeHomeScrollIntent } from "../components/BottomNav.jsx";
import useChatUnread from "../hooks/useChatUnread.js";
import useHomeData from "../hooks/useHomeData.js";
import useHomeNotifications from "../hooks/useHomeNotifications.js";
import useHomeGameCards from "../hooks/useHomeGameCards.js";
import useHomeScrollMemory from "../hooks/useHomeScrollMemory.js";
import useHoverMenu from "../hooks/useHoverMenu.js";
import usePushSettings from "../hooks/usePushSettings.js";
import useReminderAlert from "../hooks/useReminderAlert.js";
import { useCheckin } from "../hooks/useCheckin.js";
import { canAccessAgeRestrictedContent } from "../games/offline/games-src/manifest.js";
import { useSiteConfig } from "../hooks/useSiteConfig.js";
import { homeBackgroundAssetPath, normalizeHomeBackground } from "../lib/homeBackgrounds.js";
import { useKidSettings } from "../lib/kidSettings.js";
import { navigate } from "../lib/router.js";
import { canAccessDashboard } from "../config/roles.js";
import { gameThumbnail } from "../lib/gameThumbnail.js";
import { tintFor } from "../lib/subjectMeta.js";
import { fmtNotifTime, openNotifTarget } from "../lib/homeUtils.js";
import { usePet, petDisplayName } from "../pet/petApi.js";
import { EmptyState, Modal, PrimaryButton } from "../components/ui";
import { StoryCollectionPicker, STORY_GAMES } from "../components/StoryCollectionPicker.jsx";
import SubjectIcon from "../components/SubjectIcon.jsx";
import HomeNotificationStrip from "../components/HomeNotificationStrip.jsx";
import SiteBanner from "../components/SiteBanner.jsx";
import DailyGiftModal from "../components/home/DailyGiftModal.jsx";
import CheckinCard from "../components/home/CheckinCard.jsx";
import SeasonalEventBlock from "../components/home/SeasonalEventBlock.jsx";
import Confetti from "../components/home/Confetti.jsx";
import ExpandToggle from "../components/home/ExpandToggle.jsx";
import GameSearchInput from "../components/home/GameSearchInput.jsx";
import GamesState from "../components/home/GamesState.jsx";
import HeroBanner from "../components/home/HeroBanner.jsx";
import HomeGameCard, { HomeGameCards } from "../components/home/HomeGameCard.jsx";
import HomeHeader from "../components/home/HomeHeader.jsx";
import HomeHero, { ContinueLessonPanel, UpcomingAssignmentsPanel } from "../components/home/HomeHero.jsx";
import HomeAcademyCategories from "../components/home/HomeAcademyCategories.jsx";
import HomeMenuSheet from "../components/home/HomeMenuSheet.jsx";
import MenuNotifications from "../components/home/MenuNotifications.jsx";
import HomeRail from "../components/home/HomeRail.jsx";
import HomeSectionHead from "../components/home/HomeSectionHead.jsx";
import MobileHeader from "../components/home/MobileHeader.jsx";
import ReminderToast from "../components/home/ReminderToast.jsx";
import ScrollTopButton from "../components/home/ScrollTopButton.jsx";
import { FEATURED_GAME, OFFLINE_GAMES, PREVIEW_GAMES, SCHOOL_RPG_GAME, SHOW_MATH_ADVENTURE } from "../components/home/homeConstants.js";
// Widget/modal không cần cho lần vẽ đầu: tách chunk riêng, tải sau khi
// home hiện (AiChat kéo theo AiMarkdown ~167KB khỏi bundle đầu trang).
const EnterCodeModal = lazy(() => import('../components/EnterCodeModal.jsx').then((m) => ({ default: m.EnterCodeModal })))
const AiChatWidget = lazy(() => import('../components/ai/AiChatWidget.jsx'))
const SupportRequestWidget = lazy(() => import('../components/support/SupportRequestWidget.jsx'))
const DonateModal = lazy(() => import("../components/profile/DonateModal.jsx"));

export default function HomeScreen({ onSelectGame, userAuth, onUserLogin, onUserRegister, onUserLogout }) {
  const { site } = useSiteConfig();
  const kidSettings = useKidSettings();
  const notif = useHomeNotifications(userAuth);
  const {
    games, error, loadGames, templates, homeData, homeSeed, loadTasks, dailyTasks, recentProgress,
    userCoins, userStars, walletLoaded, updateCoins, gift, setGift,
  } = useHomeData(userAuth);
  const { dueReminder, handleDismissDue } = useReminderAlert(
    userAuth?.user?.id || null,
    userAuth?.user ? homeSeed(homeData?.dueReminders) : undefined
  );
  const push = usePushSettings();
  useHomeScrollMemory();

  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showDonate, setShowDonate] = useState(false);
  const [storyPickerOpen, setStoryPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showAllGames, setShowAllGames] = useState(false);
  // Game thư giãn: xem trước gọn như game học tập, bấm Xem tất cả mới
  // liệt kê đủ (59 game dựng hết làm home dài/nặng — test đêm 16/12).
  const [showAllOffline, setShowAllOffline] = useState(false);
  // Môn đang lọc ở khu Game học tập — đặt khi bấm vào thẻ môn ở bảng Môn học.
  const [subjectFilter, setSubjectFilter] = useState(null);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const pet = usePet();
  // Tên hiển thị theo catalog diện mạo (c=206 → "Cáo"), khớp Hồ sơ —
  // không dùng pet.name mặc định "Cún của tôi" khi đã đổi loài.
  const petName = petDisplayName(pet);

  // Điểm danh mỗi ngày: API riêng /users/me/check-in, CHỈ học sinh mới
  // gọi (không còn seed từ /api/home — Nguyên chốt 28/12/2026). Lỗi tải
  // thì hook giữ status=null và CheckinCard tự ẩn.
  const checkinState = useCheckin(userAuth?.user?.role === "student");
  // Điểm danh xong server trả số xu MỚI → cập nhật luôn pill ví trên header.
  const handleCheckedIn = useCallback((result) => {
    if (typeof result?.coins === "number") updateCoins(result.coins);
  }, [updateCoins]);

  // Nhân vật của bé đứng ở hero: điểm danh xong là nhận thưởng NGAY trên
  // trang (không chuyển trang như nút Chơi ngay/Bài học) → nhảy ăn mừng
  // một nhịp. Các nút chơi điều hướng đi ngay nên không gắn ăn mừng ở đó.
  const [charCelebrate, setCharCelebrate] = useState(0);
  const handleCheckedInCheer = useCallback((result) => {
    handleCheckedIn(result);
    setCharCelebrate((k) => k + 1);
  }, [handleCheckedIn]);

  const {
    visibleGames, subjectCards, onlineGameCards, todayGames, mathGames,
    offlineDisplayCards, parkourCard, schoolRpgCard, searchPool, searching, searchResults, continueCards,
  } = useHomeGameCards({ games, templates, onSelectGame, recentProgress, userAuth, query });

  // Đang lọc theo môn thì hiện hết game của môn đó, không cắt ở PREVIEW_GAMES.
  const learningGames = subjectFilter
    ? onlineGameCards.filter((c) => c.subject === subjectFilter)
    : showAllGames ? onlineGameCards : onlineGameCards.slice(0, PREVIEW_GAMES);

  // Huy hiệu tin nhắn chưa đọc ở mục "Tin nhắn" (thanh điều hướng + sheet
  // menu): logic nạp/socket đã tách sang hook dùng chung useChatUnread —
  // trang Danh mục dùng cùng hook này cho thanh điều hướng của nó.
  // Mở mục Tin nhắn thì huy hiệu về 0 (resetChatUnread trong handleNavClick).
  const { chatUnread, resetChatUnread } = useChatUnread(
    userAuth,
    userAuth?.user ? homeSeed(homeData?.chatUnread ?? 0) : undefined
  );

  const {
    menuOpen, setMenuOpen,
    openMenu, openMenuHover, cancelMenuClose, scheduleMenuClose,
  } = useHoverMenu(() => {
    if (!userAuth?.user) return;
    notif.loadNotifications();
    loadTasks();
  });

  const goTo = (path) => {
    navigate(path);
    setMenuOpen(false);
    setNotifOpen(false);
  };

  // Chuông ở header: bấm mở/đóng panel thông báo ngay dưới header,
  // đóng modal Menu để không chồng hai panel.
  const toggleNotifs = () => {
    setMenuOpen(false);
    setNotifOpen((v) => {
      if (!v) notif.loadNotifications();
      return !v;
    });
  };
  const openMenuOnly = () => { setNotifOpen(false); openMenu(); };
  const openMenuHoverOnly = () => { setNotifOpen(false); openMenuHover(); };

  // Đóng panel thông báo bằng ESC / bấm ra ngoài chuông + panel.
  useEffect(() => {
    if (!notifOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setNotifOpen(false); };
    const onDown = (e) => {
      if (!e.target.closest(".gq-notif-bell, .gq-notif-popover")) setNotifOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [notifOpen]);

  // Bấm một thông báo ở góc Menu: đánh dấu đã đọc ngay rồi đi tới đích nếu có.
  const openMenuNotif = (n) => {
    notif.markRead(n);
    const opened = openNotifTarget(n, {
      onPath: (dest) => { goTo(dest); },
      onExternal: () => { setNotifOpen(false); setMenuOpen(false); },
    });
    // Thông báo không có trang đích (broadcast "mai nghỉ"...) thì mở
    // chi tiết ngay — bấm vào phải thấy nội dung, không đứng yên.
    if (!opened) { setNotifOpen(false); setMenuOpen(false); setSelectedNotif(n); }
  };

  // Cuộn tới section trên trang chủ.
  // Dùng window.scrollTo với vị trí tuyệt đối thay vì scrollIntoView để tránh
  // silent-fail khi target render có điều kiện hoặc khi <html> bị height:100%.
  // Nếu không tìm thấy target, fallback về section Game đề xuất rồi về đầu trang.
  const scrollTo = (id) => {
    setMenuOpen(false);
    setTimeout(() => {
      let el = document.getElementById(id);
      if (!el && id === "subjects-section") el = document.getElementById("games-section");
      if (!el) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const top = el.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }, 60);
  };

  /* Ý định cuộn ghi bởi BottomNav ở trang khác (mục dạng "scroll", vd
   * bấm "Game" ở trang Danh mục → về trang chủ rồi cuộn tới section
   * game). Section game chỉ xuất hiện sau khi danh sách game tải xong
   * nên thử lại vài lần; quá số lần thì scrollTo tự lùi về đầu trang. */
  useEffect(() => {
    const target = takeHomeScrollIntent();
    if (!target) return;
    let tries = 0;
    let timer = 0;
    const attempt = () => {
      tries += 1;
      if (document.getElementById(target) || tries >= 12) {
        scrollTo(target);
        return;
      }
      timer = window.setTimeout(attempt, 250);
    };
    timer = window.setTimeout(attempt, 120);
    return () => window.clearTimeout(timer);
    // Chỉ chạy một lần khi trang chủ dựng lên — scrollTo là hàm nội bộ ổn định theo mục đích này.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNavClick = (item) => {
    if (item.type === "login") return onUserLogin();
    if (item.type === "scroll") return scrollTo(item.target);
    // Mở mục Tin nhắn → huy hiệu về 0 ngay (danh sách hội thoại tự đánh
    // dấu đã đọc khi mở từng cuộc trò chuyện).
    if (item.key === "chat") resetChatUnread();
    if (item.href) { setMenuOpen(false); window.location.assign(item.href); return; }
    if (item.path) return goTo(item.path);
  };

  // Bấm thẻ môn ở bảng Môn học: lọc khu Game học tập theo môn rồi cuộn xuống.
  const pickSubject = (name) => {
    setSubjectFilter(name);
    scrollTo("games-section");
  };

  // Ảnh nền trang chủ do admin chọn ở Cài đặt; vào home là tải lại cấu hình.
  const homeBgUrl = homeBackgroundAssetPath(normalizeHomeBackground(site.homeBackground), import.meta.env.BASE_URL);
  // Preload đúng nền đang dùng (kể cả nền mùa tự động); nền khác chỉ lazy ở Cài đặt.
  useEffect(() => {
    if (!homeBgUrl || typeof document === "undefined") return;
    const link = document.createElement("link");
    link.rel = "preload"; link.as = "image"; link.href = homeBgUrl; link.fetchPriority = "high";
    document.head.appendChild(link);
    return () => link.remove();
  }, [homeBgUrl]);
  // Site config đã nạp một lần ở App; home không gọi lại (tối ưu API thừa).

  // Tổng số trò chơi đang chờ bé (học tập + thư giãn + nhập vai) cho câu chào.
  const canSeeAgeRestricted = canAccessAgeRestrictedContent(userAuth?.user);
  const visibleOfflineGames = OFFLINE_GAMES.filter((g) => canSeeAgeRestricted || !(Number(g.minAge) >= 13));
  const gameCount = visibleGames.length + visibleOfflineGames.length + 1;

  /* Tên để gọi ở lời chào + chip hồ sơ: tên ĐẦY ĐỦ của tài khoản đang đăng
   * nhập. kidSettings.name nằm trong localStorage của MÁY, không đổi theo tài
   * khoản, nên chỉ dùng làm dự phòng — nếu không thì đăng nhập tài khoản B mà
   * trang chủ vẫn gọi "Chào A". Chưa đăng nhập thì để trống, hero hiện lời mời
   * đăng nhập chứ không chào một em bé không có thật.
   * Không viết tắt: trước đây qua kidShortName() nên "Quản trị hệ thống" thành
   * "h. thống" (lỗi audit 2026-11-02). Chip header tự cắt bằng CSS (ellipsis)
   * nên tên dài không tràn; bong bóng chào cho phép xuống dòng. */
  const heroName = userAuth?.user
    ? String(userAuth.user.name || userAuth.user.username || kidSettings.name || "").trim()
    : "";

  /* Nút "Chơi ngẫu nhiên" — bốc trong 3 dạng: học tập + thư giãn + nhập vai. */
  const handleRandomPlay = () => {
    const pool = [
      ...(games || []).map((g) => ({ label: g.name, run: () => onSelectGame(g) })),
      ...visibleOfflineGames.map((g) => ({ label: g.name, run: () => navigate(g.path) })),
      { label: SCHOOL_RPG_GAME.name, run: () => navigate(SCHOOL_RPG_GAME.path) },
    ];
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    pick.run();
  };

  /* Lưới chức năng của layout MOBILE riêng (khối .gq-mhome, chỉ hiện ở
     ≤820px — xem home-gq.css). Mỗi ô dẫn một đích khác nhau, không lặp
     route với MobileHeader/BottomNav/HomeAcademyCategories. Mọi onPress
     đều là handler có sẵn của trang — không thêm logic mới. */
  const quick = (rows) => rows.map(([key, icon, label, tint, onPress]) => ({ key, icon, label, tint, onPress }));
  const mobileQuickItems = quick(userAuth?.user ? [
    ["schedule", CalendarDays, "Lịch học", "sky", () => goTo("/schedule")],
    ["assignment", NotebookPen, "Bài tập", "violet", () => goTo("/assignment")],
    ["code", Ticket, "Nhập mã", "pink", () => setShowCodeModal(true)],
    ["spin", ShipWheel, "Vòng quay", "orange", () => goTo("/spin-wheel")],
    ["inventory", Backpack, "Túi đồ", "green", () => goTo("/inventory")],
    ["store", Star, "Cửa hàng", "amber", () => goTo("/store")],
    ["ai", Bot, "AI Gia Sư", "teal", () => goTo("/ai-tutor")],
    // Ô thứ 8 lấp chỗ trống lưới 4 cột — chỉ vai vào được dashboard
    // quản trị (admin/giáo viên) mới thấy, học sinh/phụ huynh không.
    ...(canAccessDashboard(userAuth?.user?.role)
      ? [["dashboard", LayoutDashboard, "Dashboard", "slate", () => goTo("/dashboard")]]
      : []),
  ] : [
    ["login", LogIn, "Đăng nhập", "sky", onUserLogin],
    ["play", Play, "Chơi ngay", "orange", handleRandomPlay],
    ["code", Ticket, "Nhập mã", "pink", () => setShowCodeModal(true)],
    ["notes", NotebookPen, "Ghi chú", "teal", () => goTo("/ghi-chu")],
    ["store", Star, "Cửa hàng", "amber", () => goTo("/store")],
    ["events", Sparkles, "Sự kiện", "violet", () => goTo("/events")],
    ["subjects", BookOpen, "Môn học", "green", () => scrollTo("subjects-section")],
  ]);
  const wallet = { coins: userCoins, stars: userStars, loaded: walletLoaded };
  const isStudent = userAuth?.user?.role === "student";
  const seasonalSeeds = { seedViews: homeSeed(homeData?.events), seedPlantTypes: homeSeed(homeData?.plantTypes) };
  const headerProps = {
    userAuth, query, onQueryChange: setQuery, wallet, pet, petName, heroName, goTo,
    unreadCount: notif.unreadCount, notifOpen, onToggleNotifs: toggleNotifs, menuOpen, openMenu: openMenuOnly,
  };

  return (
    <div className="gq-home" style={homeBgUrl ? {
      "--gq-home-bg": `url(${homeBgUrl})`,
      backgroundImage: `url(${homeBgUrl})`,
      backgroundSize: "cover", backgroundPosition: "center top", backgroundAttachment: "fixed", backgroundRepeat: "no-repeat",
    } : undefined}>
      {/* Banner thông báo ngang trên cùng kiểu GitHub (trên header):
          vào home có thông báo là hiện luôn, đã đọc vẫn hiện không mất. */}
      {userAuth?.user && (
        <HomeNotificationStrip
          notifications={notif.bannerNotifications}
          onOpen={(n) => { if (!n.read) notif.handleMarkAsRead(n.id); if (!openNotifTarget(n, { onPath: goTo })) setSelectedNotif(n); }}
          onMarkAll={notif.markAllBannerRead}
        />
      )}
      <Confetti />
      <ReminderToast reminder={dueReminder} onDismiss={handleDismissDue} />

      <div className="gq-page">
        {/* Giao diện mobile riêng (≤820px); ẩn ở desktop bằng CSS. */}
        <div className="gq-mhome">
          <MobileHeader
            {...headerProps}
            homeBgUrl={homeBgUrl}
            gameCount={gameCount}
            onUserLogin={onUserLogin}
            onRandomPlay={handleRandomPlay}
          />

          {/* Mobile ưu tiên Học tiếp ngay dưới Chơi ngay ở header,
              trước tiện ích/bài tập — bé vào là thấy việc chính. */}
          <ContinueLessonPanel
            user={userAuth?.user}
            data={homeData && homeData !== false ? homeData.continueLesson : null}
            loading={homeData === null}
            goTo={goTo}
            onUserLogin={onUserLogin}
            className="gq-upcoming--mobile gq-continue--mobile"
          />

          {isStudent && (
            <CheckinCard state={checkinState} onCheckedIn={handleCheckedInCheer} className="gq-checkin--mobile gq-checkin--top" />
          )}

          <div className="gq-msecthead">
            <h2>Tiện ích của bé</h2>
          </div>
          <div className="gq-mquick">
            {mobileQuickItems.map((item, i) => (
              <button key={item.key} className="gq-mquick__item" onClick={item.onPress}>
                <span className={`gq-mquick__ico gq-mquick__ico--${item.tint}`} aria-hidden="true">
                  <item.icon className="w-6 h-6" />
                  {i < 2 && <span className="gq-mquick__hot">HOT</span>}
                </span>
                <span className="gq-mquick__lbl">{item.label}</span>
              </button>
            ))}
          </div>

          <UpcomingAssignmentsPanel
            user={userAuth?.user}
            data={homeData && homeData !== false ? homeData.upcomingAssignments : null}
            loading={homeData === null}
            goTo={goTo}
            onUserLogin={onUserLogin}
            className="gq-upcoming--mobile"
          />
          <HomeAcademyCategories goTo={goTo} scrollTo={scrollTo} className="gq-academy-cats--mobile" />
          <SeasonalEventBlock userAuth={userAuth} {...seasonalSeeds} />
        </div>

        {/* Khung cảnh: header + hero trên nền tranh (desktop). */}
        <div className="gq-scene">
          {/* Lớp nền riêng để Anime Theme chỉ đổi màu tranh nền hero,
              không lọc nút/chữ/nhân vật/asset nằm phía trên. */}
          <div className="gq-scene__bg" aria-hidden="true" />
          <HomeHeader {...headerProps} onUserLogin={onUserLogin} openMenuHover={openMenuHoverOnly} scheduleMenuClose={scheduleMenuClose} />
          <HomeHero
            userAuth={userAuth}
            loading={games === null}
            heroName={heroName}
            gameCount={gameCount}
            petName={petName}
            charCelebrate={charCelebrate}
            dailyTasks={dailyTasks}
            onTasksChanged={loadTasks}
            onCoinsChanged={updateCoins}
            checkinState={checkinState}
            onCheckedIn={handleCheckedInCheer}
            events={homeData?.events}
            continueLesson={homeData && homeData !== false ? homeData.continueLesson : null}
            continueLoading={homeData === null}
            upcomingAssignments={homeData && homeData !== false ? homeData.upcomingAssignments : null}
            upcomingLoading={homeData === null}
            goTo={goTo}
            scrollTo={scrollTo}
            onOpenAi={() => (userAuth?.user ? goTo("/ai-tutor") : onUserLogin())}
            onUserLogin={onUserLogin}
            onEnterCode={() => setShowCodeModal(true)}
            onRandomPlay={handleRandomPlay}
          />
          {push.pushMessage && (
            <p className="text-xs text-center bg-white rounded-2xl py-2 px-3 shadow mb-3">{push.pushMessage}</p>
          )}
        </div>

        {/* Banner trang chủ do admin tự đổi ở trang Cài đặt. */}
        <SiteBanner className="mb-4" />

        <div className="gq-searchbar gq-searchbar--below">
          <GameSearchInput value={query} onChange={setQuery} />
        </div>

        {searching && (
          <section className="gq-sect" aria-label="Kết quả tìm kiếm">
            <HomeSectionHead
              icon={<Search className="w-5 h-5" />}
              title="Kết quả tìm kiếm"
              count={searchResults.length}
              sub={<>Đang tìm “{query.trim()}” trong {searchPool.length} trò chơi của trang chủ</>}
            />
            {searchResults.length === 0 ? (
              <EmptyState icon={<Search className="w-10 h-10 text-gray-400" />} title="Không tìm thấy trò chơi nào" subtitle="Bé thử từ ngắn hơn nhé — ví dụ “toán”, “xếp” hoặc “mê cung”." />
            ) : (
              <div className="gq-grid gq-board"><HomeGameCards cards={searchResults} /></div>
            )}
          </section>
        )}

        {subjectCards.length > 0 && (
          <section className="gq-sect" id="subjects-section">
            <HomeSectionHead icon={<BookOpen className="w-5 h-5 text-violet-600" />} title="Môn học" count={subjectCards.length} sub="Chọn một môn để xem các trò chơi của môn đó" onSeeAll={() => goTo("/categories?tab=subjects")} />
            <div className="gq-grid gq-board">
              {subjectCards.map(({ name, count }) => (
                <HomeGameCard
                  key={name}
                  name={name}
                  icon={<SubjectIcon subject={name} />}
                  tint={tintFor(name)}
                  age={`${count} trò chơi`}
                  ariaLabel={`Xem trò chơi môn ${name}`}
                  play={() => pickSubject(name)}
                />
              ))}
            </div>
          </section>
        )}

        {continueCards.length > 0 && (
          <section className="gq-sect">
            <HomeSectionHead icon={<History className="w-5 h-5" />} title="Chơi tiếp" sub="Những trò bé vừa chơi — bấm vào để chơi tiếp ngay" />
            <HomeRail dataRail="continue"><HomeGameCards cards={continueCards} /></HomeRail>
          </section>
        )}

        <SeasonalEventBlock userAuth={userAuth} className="gq-event--desktop" {...seasonalSeeds} />

        <section className="gq-sect">
          <HomeSectionHead icon={<Star className="w-5 h-5" fill="currentColor" />} title="Hôm nay của bé" sub="Học xen chơi · đổi mới ngày" />
          <GamesState error={error} loading={games === null} empty={todayGames.length === 0} onRetry={loadGames}>
            <HomeRail dataRail="today">
              {SHOW_MATH_ADVENTURE && (
                <HomeGameCard
                  name={FEATURED_GAME.name}
                  icon={FEATURED_GAME.icon}
                  thumb={gameThumbnail(FEATURED_GAME.key, FEATURED_GAME.name)}
                  tint="#ffd45e"
                  badge="Mới"
                  age="2–8 tuổi"
                  play={() => navigate(FEATURED_GAME.path)}
                />
              )}
              <HomeGameCards cards={todayGames.slice(2)} />
            </HomeRail>
          </GamesState>
        </section>

        {mathGames.length > 0 && (
          <section className="gq-sect gq-sect--green" id="math-section">
            <HomeSectionHead icon={<Calculator className="w-5 h-5 text-emerald-600" />} title="Số & toán" count={mathGames.length} sub="Học số · tập đếm · so sánh · chia đều · đồng hồ · công trừ" />
            <HomeRail dataRail="math"><HomeGameCards cards={mathGames} /></HomeRail>
          </section>
        )}

        <section className="gq-sect" id="rpg-section">
          <HomeSectionHead icon={<School className="w-5 h-5 text-emerald-600" />} title="Game nhập vai trường học" sub="Khám phá trường · học từng lớp · làm bài thi" />
          <HeroBanner
            thumb={schoolRpgCard.thumb}
            badge="🏫 Nhập vai · Khám phá trường học"
            title="Trường Vui Vẻ"
            sub="Vào vai học sinh, dạo quanh sân trường, lên cầu thang vào từng lớp, học bài và làm bài thi cùng bạn bè!"
            cta="Vào trường ngay →"
            ariaLabel="Vào chơi game nhập vai Trường Vui Vẻ"
            onClick={schoolRpgCard.play}
          />
        </section>

        {canSeeAgeRestricted && (
        <section className="gq-sect" id="story-section">
          <HomeSectionHead icon={<BookOpen className="w-5 h-5 text-purple-600" />} title="Truyện tương tác" count={STORY_GAMES.length} sub="Đọc truyện · lựa chọn của bé quyết định kết thúc" />
          <HeroBanner
            style={{ background: "linear-gradient(120deg,#4c1d95,#7c3aed 55%,#a855f7)" }}
            ctaStyle={{ color: "#4c1d95" }}
            badge="📖 5 truyện · chọn truyện để đọc"
            title="Truyện Tương Tác"
            sub="Tin nhắn 23:59 · Mưa Phố Cổ · Mưa Phố Cổ 2 · Vụ Án Trang Viên Kuroda — mỗi lựa chọn mở ra một kết thúc khác!"
            cta="Chọn truyện →"
            ariaLabel="Mở hộp chọn truyện tương tác"
            onClick={() => setStoryPickerOpen(true)}
          />
        </section>
        )}

{parkourCard && (
        <section className="gq-sect" id="parkour-section">
          <HomeSectionHead icon={<Gamepad2 className="w-5 h-5 text-pink-500" />} title="Công Viên Parkour" sub="Parkour 3D · leo tháp giữa công viên bánh kẹo" />
          <HeroBanner
            thumb={parkourCard.thumb}
            style={{ background: "linear-gradient(120deg,#9d174d,#ec4899 55%,#f59e0b)" }}
            ctaStyle={{ color: "#9d174d" }}
            badge="🏃 Parkour 3D · Thường tầng 10 · Khó tầng 20"
            title="Công Viên Parkour"
            sub="Chạy, nhảy 2 lần, leo lưới, trượt cáp và gom sao để lên đỉnh tháp giữa công viên!"
            cta="Vào parkour ngay →"
            ariaLabel="Vào chơi Công Viên Parkour"
            onClick={parkourCard.play}
          />
        </section>
        )}

        <section className="gq-sect" id="offline-section">
          <HomeSectionHead icon={<Gamepad2 className="w-5 h-5 text-violet-500" />} title="Game thư giãn" count={offlineDisplayCards.length} sub={showAllOffline ? "Chơi không cần mạng · tiến độ lưu trên máy" : `Xem trước ${PREVIEW_GAMES} game · chơi không cần mạng`} onSeeAll={() => goTo("/categories?tab=relax")} />
          <HomeRail dataRail="offline">
            <HomeGameCards cards={showAllOffline ? offlineDisplayCards : offlineDisplayCards.slice(0, PREVIEW_GAMES)} />
          </HomeRail>
          {offlineDisplayCards.length > PREVIEW_GAMES && (
            <ExpandToggle expanded={showAllOffline} onToggle={() => setShowAllOffline((v) => !v)} label={`Xem tất cả ${offlineDisplayCards.length} game thư giãn`} />
          )}
        </section>

        <StoryCollectionPicker open={storyPickerOpen} onClose={() => setStoryPickerOpen(false)} userAuth={userAuth} />

        <section className="gq-sect" id="games-section">
          <HomeSectionHead
            icon={<BookOpen className="w-5 h-5 text-sky-600" />}
            title="Game học tập"
            count={subjectFilter ? learningGames.length : visibleGames.length}
            sub={subjectFilter
              ? <>Đang xem môn <b>{subjectFilter}</b> · <button onClick={() => setSubjectFilter(null)} className="underline font-bold">Bỏ lọc</button></>
              : showAllGames ? "Đồng bộ điểm & tiến trình khi có mạng" : `Xem trước ${PREVIEW_GAMES} game · lưu kết quả lên máy chủ`}
          />
          <GamesState error={error} loading={games === null} empty={visibleGames.length === 0 && !subjectFilter} onRetry={loadGames}>
            <div className="gq-grid gq-board"><HomeGameCards cards={learningGames} /></div>
          </GamesState>
          {subjectFilter && learningGames.length === 0 && (
            <p className="text-sm text-slate-500 px-1 py-3">Chưa có trò chơi nào thuộc môn này.</p>
          )}
          {!subjectFilter && visibleGames.length > PREVIEW_GAMES && (
            <ExpandToggle expanded={showAllGames} onToggle={() => setShowAllGames((v) => !v)} label={`Xem tất cả ${visibleGames.length} game`} />
          )}
        </section>

        {/* ─────────── NHẮC ĐĂNG NHẬP ─────────── */}
        {!userAuth?.user && (
          <div className="gq-login">
            <span className="gq-login__face" aria-hidden="true"><Gift className="w-7 h-7 text-white" /></span>
            <p>Đăng nhập để lưu điểm, sao và nhận quà mỗi ngày nhé!</p>
            <button onClick={onUserLogin}
              className="rounded-full bg-[#2f7fd6] text-white text-xs font-extrabold px-4 py-2 shadow hover:opacity-90 transition inline-flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> Đăng nhập
            </button>
            <button onClick={onUserRegister}
              className="rounded-full bg-[#ffd45e] text-[#6b4a00] text-xs font-extrabold px-4 py-2 shadow hover:opacity-90 transition inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Đăng ký miễn phí
            </button>
          </div>
        )}
      </div>

      <BottomNav userAuth={userAuth} activeKey="home" chatUnread={chatUnread} onItemClick={handleNavClick} />

      <Suspense fallback={null}><EnterCodeModal open={showCodeModal} onClose={() => setShowCodeModal(false)} onFound={onSelectGame} /></Suspense>
      {showDonate && <Suspense fallback={null}><DonateModal onClose={() => setShowDonate(false)} /></Suspense>}
      {/* Ủng hộ cho web: nút tròn nổi phía trên cụm Hỗ trợ/AI bên phải
          (AI bottom-24/lg:bottom-6, Hỗ trợ bottom-[150px]/lg:bottom-[84px],
          mỗi nút cao 48px) — thay khối footer cũ đã bỏ 21/12. */}
      <button
        type="button"
        onClick={() => setShowDonate(true)}
        aria-label="Ủng hộ cho web"
        title="Ủng hộ cho web"
        className="fixed bottom-[204px] right-4 lg:bottom-[138px] lg:right-6 z-40 w-12 h-12 rounded-full bg-gradient-to-b from-[#ffe082] to-[#ffd45e] text-[#6b4a00] shadow-[0_10px_24px_rgba(245,180,0,.45)] ring-2 ring-white/70 flex items-center justify-center transition-all duration-300 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffe9a8]"
      >
        <Heart className="w-5 h-5" fill="currentColor" aria-hidden="true" />
      </button>
      <ScrollTopButton />
      <Suspense fallback={null}><SupportRequestWidget userAuth={userAuth} onRequireLogin={onUserLogin} /></Suspense>
      <Suspense fallback={null}><AiChatWidget title="AI Bạn Học" /></Suspense>

      {notifOpen && userAuth?.user && (
        <div className="gq-notif-popover" role="dialog" aria-label="Thông báo">
          <MenuNotifications notifications={notif.notifications} unreadCount={notif.unreadCount} onOpen={openMenuNotif} onMarkAll={notif.markAllRead} />
        </div>
      )}

      {menuOpen && (
        <HomeMenuSheet
          userAuth={userAuth}
          coins={userCoins}
          stars={userStars}
          walletLoaded={walletLoaded}
          chatUnread={chatUnread}
          pendingTaskCount={(dailyTasks || []).filter((t) => !t.claimed).length}
          onNavClick={handleNavClick}
          onClose={() => setMenuOpen(false)}
          onUserLogin={onUserLogin}
          onUserRegister={onUserRegister}
          onUserLogout={onUserLogout}
          cancelMenuClose={cancelMenuClose}
          scheduleMenuClose={scheduleMenuClose}
          push={push}
        />
      )}

      {selectedNotif && (
        <Modal onClose={() => setSelectedNotif(null)}>
          <div className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Thông báo{fmtNotifTime(selectedNotif) ? ` · ${fmtNotifTime(selectedNotif)}` : ""}
            </p>
            <h3 className="mt-1 font-display text-lg font-extrabold text-ink">{selectedNotif.title || "Thông báo"}</h3>
            {(selectedNotif.message || selectedNotif.body) && (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {selectedNotif.message || selectedNotif.body}
              </p>
            )}
            {selectedNotif.fromName && (
              <p className="mt-3 text-xs font-semibold text-slate-400">Từ: {selectedNotif.fromName}</p>
            )}
            <PrimaryButton className="mt-4 w-full" onClick={() => setSelectedNotif(null)}>Đã hiểu</PrimaryButton>
          </div>
        </Modal>
      )}

      {/* ─────────── HỘP QUÀ ─────────── */}
      {gift && (
        <DailyGiftModal
          type={gift.type}
          amount={gift.amount}
          totalStars={gift.total}
          onClose={() => setGift(null)}
        />
      )}
    </div>
  );
}

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gameService, walletService, notificationService, ticketService, gameProgressService, homeService } from '../services/api.js'
import { taskService } from '../services/taskService.js'
import { socket } from '../socket/socket.js'
import { SOCKET_EVENTS } from '../socket/socket.events.js'
import { getLevelProgress } from '../lib/utils.js'
import { matchesQuery } from '../lib/searchText.js'
import { hashString, metaForSubject, subjectLabel, tintFor } from '../lib/subjectMeta.js'
import BottomNav, { peekHomeScrollIntent, takeHomeScrollIntent } from '../components/BottomNav.jsx'
import useChatUnread from '../hooks/useChatUnread.js'
import { useTemplates, seedTemplates, fetchTemplates } from '../lib/hooks.js'
import { gamePlayMode, GAME_MODE_LABEL } from '../lib/gameMode.js'
import { navigate } from '../lib/router.js'
import { canAccessDashboard, hasUserPermission } from '../config/roles.js'
import './home-gq.css'
import { EmptyState, ErrorState, IconFile, IconLogout, IconTrash, IconUser, Loader, ThemeToggle } from '../components/ui';
// Widget/modal không cần cho lần vẽ đầu: tách chunk riêng, tải sau khi
// home hiện (AiChat kéo theo AiMarkdown ~167KB khỏi bundle đầu trang).
const EnterCodeModal = lazy(() => import('../components/EnterCodeModal.jsx').then((m) => ({ default: m.EnterCodeModal })))
const AiChatWidget = lazy(() => import('../components/ai/AiChatWidget.jsx'))
const SupportRequestWidget = lazy(() => import('../components/support/SupportRequestWidget.jsx'))
import { PetAvatar } from '../components/PetAvatar.jsx'
import { usePet, moodLabel, petDisplayName, seedPet } from '../pet/petApi.js'
import DailyGiftModal from '../components/home/DailyGiftModal.jsx'
import CheckinCard from '../components/home/CheckinCard.jsx'
import SeasonalEventBlock from '../components/home/SeasonalEventBlock.jsx'
import HomeCharacter from '../components/home/HomeCharacter.jsx'
import HomeNotificationStrip from '../components/HomeNotificationStrip.jsx'
import SiteBanner from '../components/SiteBanner.jsx'
const DonateModal = lazy(() => import('../components/profile/DonateModal.jsx'))
import { useCheckin } from '../hooks/useCheckin.js'
import { useKidSettings, ageBandLabel } from '../lib/kidSettings.js'
import { requestNotificationPermission, onForegroundMessage, getPushSupportStatus } from '../firebase/messaging.js'
import useReminderCheck from '../hooks/useReminderCheck.js'
import { useSiteConfig } from '../hooks/useSiteConfig.js'
import { loadSiteConfig } from '../lib/siteConfig.js'
import { playVibration, playReminderSound, stopVibrationLoop } from '../lib/reminderUtils.js'
import {
  House,
  MessageCircle,
  Search,
  Gamepad2,
  GraduationCap,
  BookOpen,
  KeyRound,
  Sparkles,
  PartyPopper,
  Gift,
  ShipWheel,
  Star,
  Send,
  RefreshCw,
  LayoutDashboard,
  LayoutGrid,
  Grip,
  Settings,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Play,
  School,
  Ticket,
  // Volume2, VolumeX, // nút âm thanh tạm ẩn (Nguyên 22/12)
  ListChecks,
  PawPrint,
  LogIn,
  X,
  Users,
  CalendarDays,
  History,
  Layers,
  Languages,
  NotebookPen,
  Bell,
  Briefcase,
  Heart,
} from 'lucide-react'


// TẠM ẨN Math Adventure phía học sinh (yêu cầu của Nguyên, 2026-11-09):
// thẻ ghim dưới đây không render khi cờ này là false. Muốn hiện lại chỉ cần
// đổi thành true — trang /math-adventure, code game và dữ liệu đều giữ nguyên.
const SHOW_MATH_ADVENTURE = false;

// Game nổi bật được ghim lên đầu (chơi ngay, không cần qua API)
const FEATURED_GAME = {
  key: "math-adventure",
  path: "/math-adventure",
  name: "Math Adventure",
  subject: "Toán học",
  description: "Giải bài tập, nhận thưởng!",
  icon: "🧮",
};


import { OFFLINE_GAME_MANIFEST, STORY_COLLECTION } from "../games/offline/games-src/manifest.js";
import { StoryCollectionPicker, STORY_GAMES } from "../components/StoryCollectionPicker.jsx";
import { gameThumbnail, thumbnailForGame } from "../lib/gameThumbnail.js";
import { subscribeWallet } from "../lib/coinWallet.js";
import { clearAppCaches } from "../lib/appUpdate.js";
import SubjectIcon from '../components/SubjectIcon.jsx'



const PREVIEW_GAMES = 8;

/* Badge trên header chỉ chứa vài chữ số nên số lớn phải rút gọn: 1200 → 1,2k. */
const shortCount = (n) => {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  return `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(".", ",")}k`;
};

// Giá trị `activeSubject` đặc biệt: xem nhóm game offline thay vì môn học.
// Game offline. Nguon su that: src/games/src/manifest.js (sinh boi scripts/build-offline-games.mjs)
// Moi game la MOT file HTML rieng trong src/games/offline/<id>.html
// Màu nhận diện cho từng game — khai tường minh để không phải đoán từ class gradient.
const TILE_COLORS = Object.fromEntries(
  OFFLINE_GAME_MANIFEST.map((g) => [
    g.id,
    ({
      "mua-pho-co": "#334155", "dao-ca-do": "#0EA5E9", "math": "#F2B632", "memory": "#3D6FD8", "scramble": "#EE7FA6", "quiz": "#7C5CE0", "snake": "#2A9D8F",
      "flap": "#F2B632", "g2048": "#7C5CE0", "chem": "#2A9D8F", "clock": "#E5533D", "pattern": "#3D6FD8",
      "simon": "#EE7FA6", "anagram": "#F2B632", "stroop": "#7C5CE0", "sumseq": "#3D6FD8", "compare": "#2A9D8F",
      "riddle": "#E5533D", "shapecount": "#EE7FA6",
      "fruit-slash": "#E5533D", "fruit-jar": "#F2B632", "color-blocks": "#3D6FD8", "neon-brick-breaker": "#7C5CE0",
      "spin-jump": "#3D6FD8", "relax-corner": "#2A9D8F", "trung-tam-game": "#7C8AA0",
      "bug-smash": "#E5533D", "garden-pairs": "#EE7FA6", "apple-worm": "#F2B632",
      "parkour-3d-pro": "#2A9D8F", "plantvsanimal": "#7AC74F", "night-strike": "#C0392B",
      "windland": "#7C5CE0", "spirit-realm": "#4A72B8", "first-person-parkour": "#2AA8C8",
      "happy-farm": "#7AC74F", "fieldrunner": "#8BC34A", "cargo": "#F2A03D",
      "find-the-number": "#3D6FD8", "labyrinth": "#7C5CE0", "merge-and-blast": "#F2B632", "temple-run-2d": "#2AA8C8",
    })[g.id] || "#F2B632",
  ])
);

// Game thư giãn offline (loại trừ nhập vai — nằm ở SCHOOL_RPG_GAME)
const OFFLINE_GAMES = OFFLINE_GAME_MANIFEST.map((g) => ({
  key: g.id,
  id: g.id,
  path: `/offline/${g.id}`,
  name: g.name,
  tag: g.tag,
  description: g.tag,
  icon: g.icon,
  collection: g.collection,
  tint: TILE_COLORS[g.id] || "#F2B632",
  thumb: thumbnailForGame(g),
}));

/* ───────── GIỮ VỊ TRÍ CUỘN KHI ĐI CHƠI GAME RỒI QUAY LẠI ─────────
 * Rời trang là unmount HomeScreen, và router.js luôn scrollTo(0) khi điều
 * hướng → mất cả cuộn dọc của trang lẫn cuộn ngang của từng hàng game.
 * Trên điện thoại mỗi hàng là một thanh cuộn ngang, nên chơi game ở cuối hàng
 * xong quay về là hàng bị kéo về đầu, phải vuốt lại — khối này ghi nhớ cả hai.
 * sessionStorage (chỉ sống trong tab hiện tại): mở app lần sau vẫn vào đầu trang. */
const SCROLL_MEMO_KEY = "gq:home:scroll:v1";

function readScrollMemo() {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_MEMO_KEY) || "null");
  } catch {
    return null;
  }
}

function writeScrollMemo() {
  try {
    const rails = {};
    document.querySelectorAll("[data-rail]").forEach((el) => {
      rails[el.dataset.rail] = Math.round(el.scrollLeft);
    });
    sessionStorage.setItem(SCROLL_MEMO_KEY, JSON.stringify({ y: Math.round(window.scrollY), rails }));
  } catch {
    /* sessionStorage bị chặn (private mode…) — chỉ là tiện ích, không phá trang */
  }
}

/** Dạng 3: Game nhập vai trường học — file gốc src/games/school_mission/ */
const SCHOOL_RPG_GAME = {
  key: "school-mission",
  path: "/school-mission",
  name: "Trường Vui Vẻ",
  tag: "Nhập vai",
  description: "Khám phá trường học, học từng lớp, làm bài thi",
  icon: "🏫",
  tint: "#3FA97A",
};

// Metadata môn học (metaForSubject / tintFor / subjectLabel / hashString)
// đã tách sang src/lib/subjectMeta.js để trang Danh mục dùng chung.

// Danh sách mục đầy đủ cho menu ⚙️ (sheet) — hàng tab ngang trên header đã
// bỏ (2026-11-09, xem ghi chú ở gq-navrow), điều hướng dồn vào sheet này,
// thanh điều hướng dưới cùng (mobile) và trang Danh mục riêng.
const MORE_ITEMS = (userAuth) => ([
  { key: "reminders", icon: Bell, label: "Nhắc nhở", type: "path", path: "/reminders", show: !!userAuth?.user },
  { key: "schedule", icon: CalendarDays, label: "Lịch học", type: "path", path: "/schedule", show: !!userAuth?.user },
  { key: "notes", icon: NotebookPen, label: "Ghi chú", type: "path", path: "/ghi-chu", show: true },
  { key: "tuyen-dung", icon: Briefcase, label: "Tuyển dụng", type: "path", path: "/tuyen-dung", show: hasUserPermission(userAuth?.user, "tuyen-dung") },
  { key: "friends", icon: Search, label: "Tìm bạn", type: "path", path: "/find-friends", show: !!userAuth?.user },
  { key: "parent", icon: Users, label: "Phụ huynh", type: "path", path: "/parent", show: !userAuth?.user || userAuth.user.role !== "student" },
  { key: "assignment", icon: IconFile, label: "Bài tập", type: "path", path: "/assignment", show: !!userAuth?.user },
  { key: "lessons", icon: BookOpen, label: "Bài học", type: "path", path: "/lessons", show: !!userAuth?.user },
  { key: "question-sets", icon: Layers, label: "Bộ đề luyện tập", type: "path", path: "/question-sets", show: !!userAuth?.user },
  { key: "english-b1", icon: Languages, label: "Tiếng Anh B1", type: "path", path: "/english-b1", show: true },
  { key: "spin", icon: ShipWheel, label: "Vòng quay", type: "path", path: "/spin-wheel", show: !!userAuth?.user },
]);

// Menu đầy đủ (dùng cho mục "Khám phá" trong sheet menu ⚙️)
const SIDEBAR_ITEMS = (userAuth) => ([
  { key: "home", icon: House, label: "Trang chủ", type: "path", path: "/", show: true },
  { key: "categories", icon: LayoutGrid, label: "Danh mục", type: "path", path: "/categories", show: true },
  { key: "games", icon: Gamepad2, label: "Game học tập", type: "path", path: "/categories?tab=games", show: true },
  { key: "offline", icon: Sparkles, label: "Thư giãn", type: "path", path: "/categories?tab=relax", show: true },
  { key: "rpg", icon: GraduationCap, label: "Nhập vai", type: "path", path: "/school-mission", show: true },
  { key: "subjects", icon: BookOpen, label: "Môn học", type: "path", path: "/categories?tab=subjects", show: true },
  { key: "reminders", icon: Bell, label: "Nhắc nhở", type: "path", path: "/reminders", show: !!userAuth?.user },
  { key: "schedule", icon: CalendarDays, label: "Lịch học", type: "path", path: "/schedule", show: !!userAuth?.user },
  { key: "chat", icon: MessageCircle, label: "Tin nhắn", type: "path", path: "/chat", show: !!userAuth?.user },
  { key: "friends", icon: Search, label: "Tìm bạn", type: "path", path: "/find-friends", show: !!userAuth?.user },
  { key: "parent", icon: Users, label: "Phụ huynh", type: "path", path: "/parent", show: !userAuth?.user || userAuth.user.role !== "student" },
  { key: "assignment", icon: IconFile, label: "Bài tập", type: "path", path: "/assignment", show: !!userAuth?.user },
  { key: "lessons", icon: BookOpen, label: "Bài học", type: "path", path: "/lessons", show: !!userAuth?.user },
  { key: "question-sets", icon: Layers, label: "Bộ đề luyện tập", type: "path", path: "/question-sets", show: !!userAuth?.user },
  { key: "english-b1", icon: Languages, label: "Tiếng Anh B1", type: "path", path: "/english-b1", show: true },
  { key: "spin", icon: ShipWheel, label: "Vòng quay", type: "path", path: "/spin-wheel", show: !!userAuth?.user },
  { key: "tuyen-dung", icon: Briefcase, label: "Tuyển dụng", type: "path", path: "/tuyen-dung", show: hasUserPermission(userAuth?.user, "tuyen-dung") },
]);

// Nhóm + màu pastel cho modal Menu (Nguyên giao 20/12/2026: chia 2 bên,
// icon có ô màu riêng thay lưới xám phẳng).
// Dọn trùng với trang Hồ sơ (Nguyên 20/12 tối): bỏ Nhiệm vụ, Khu vườn,
// Kho đồ, Cửa hàng sao, Bảng xếp hạng, Hồ sơ khỏi Menu vì sidebar/thẻ
// lối tắt ở #/profile/home đã có — còn 2 nhóm Học tập | Vui chơi &
// cộng đồng, học sinh thấy 8-8 (lưới 4x2 mỗi bên), admin thêm Phụ
// huynh + Tuyển dụng ở nhóm phải (8-10), khách 3-6. Mobile xếp dọc.
// Mọi mục trong Menu đều là "path" (vào hẳn một trang): Game học tập /
// Môn học / Thư giãn mở trang Danh mục đúng tab qua ?tab=, Nhập vai vào
// /school-mission — không còn mục nào chỉ cuộn xuống section ở home.
const MENU_GROUPS = [
  { key: "learn", label: "Học tập", color: "#2563EB", keys: ["lessons", "assignment", "question-sets", "english-b1", "subjects", "schedule", "reminders", "notes"] },
  { key: "play", label: "Vui chơi & cộng đồng", color: "#DB2777", keys: ["home", "categories", "games", "offline", "rpg", "spin", "friends", "chat", "parent", "tuyen-dung"] },
];
const MENU_TINTS = {
  lessons: ["#DBEAFE", "#2563EB"], assignment: ["#E0E7FF", "#4F46E5"],
  "question-sets": ["#EDE9FE", "#7C3AED"], "english-b1": ["#FFE4E6", "#E11D48"],
  schedule: ["#FEF3C7", "#D97706"], reminders: ["#FFEDD5", "#EA580C"],
  tasks: ["#D1FAE5", "#059669"], home: ["#DBEAFE", "#0284C7"],
  categories: ["#E0E7FF", "#6366F1"], games: ["#FCE7F3", "#DB2777"],
  offline: ["#FEF9C3", "#CA8A04"], rpg: ["#D1FAE5", "#059669"],
  subjects: ["#CCFBF1", "#0D9488"], spin: ["#F3E8FF", "#9333EA"],
  garden: ["#DCFCE7", "#16A34A"], shop: ["#FFE4E6", "#F43F5E"],
  store: ["#FEF3C7", "#F59E0B"], leaderboard: ["#FEF3C7", "#D97706"],
  friends: ["#DBEAFE", "#2563EB"], chat: ["#E0E7FF", "#4F46E5"],
  profile: ["#FCE7F3", "#DB2777"], notes: ["#FEF9C3", "#A16207"],
  parent: ["#CCFBF1", "#0F766E"], "tuyen-dung": ["#E2E8F0", "#475569"],
};

// Danh sách mục của thanh điều hướng dưới cùng đã chuyển sang component
// dùng chung src/components/BottomNav.jsx (BOTTOM_NAV_ITEMS) — trang Danh
// mục (/categories) dùng cùng một bản, không khai báo lại ở đây nữa.

// Đích điều hướng trong app trích từ field `link` của thông báo.
// Server lưu link dạng "educational-games/#/assignment/<code>" (bản cũ)
// hoặc "#/assignment/<code>"; phần sau dấu # là path cho router. Link
// đã là path "/..." thì dùng thẳng. Không có link hợp lệ → null (bấm
// vào chỉ đánh dấu đã đọc như trước).
function notifDest(n) {
  const raw = n?.link || n?.data?.link || "";
  if (!raw) {
    // Thông báo nhắc hết hạn tạo TRƯỚC khi có field link chỉ lưu
    // data.assignmentId — trang bài tập resolve được cả id lẫn mã nên
    // vẫn mở thẳng được bài, không đứng yên như trước.
    const aid = n?.data?.assignmentId;
    return aid ? `/assignment/${aid}` : null;
  }
  const str = String(raw);
  const i = str.indexOf("#");
  if (i >= 0) return str.slice(i + 1) || null;
  return str.startsWith("/") ? str : null;
}

// Giờ ngắn cho danh sách thông báo trong góc Menu: hôm nay hiện giờ,
// cũ hơn hiện ngày/tháng — đủ để bé/anh biết thông báo mới hay cũ.
function fmtNotifTime(n) {
  const raw = n?.createdAt || n?.sentAt || n?.updatedAt;
  const d = raw ? new Date(raw) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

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

export default function HomeScreen({ onSelectGame, userAuth, onUserLogin, onUserRegister, onUserLogout }) {
  // ─── STATE / LOGIC (giữ nguyên từ bản cũ) ───
  // Tên trang + logo admin cấu hình ở trang Cài đặt; để trống thì dùng chữ cũ.
  const { site } = useSiteConfig();
  const [games, setGames] = useState(null);
  const [error, setError] = useState(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [userCoins, setUserCoins] = useState(0);
  const [userStars, setUserStars] = useState(0);
  // Ví đã nạp xong chưa — trước đây số xu/sao hiện "0" ngay khi mở trang rồi
  // mới nhảy về số thật (audit 2026-11-02); nay hiện dấu chờ tới khi có dữ liệu.
  const [walletLoaded, setWalletLoaded] = useState(false);
  const [gift, setGift] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDonate, setShowDonate] = useState(false);
  const [menuNotifOpen, setMenuNotifOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem('gq_sound') !== '0'; } catch { return true; }
  });
  const [pwaVisible, setPwaVisible] = useState(() => {
    try { return localStorage.getItem('gq_pwa_closed') !== '1'; } catch { return true; }
  });
  // Tuổi/lớp do phụ huynh đặt ở trang hồ sơ → tự đồng bộ sang trang này.
  const kidSettings = useKidSettings();
  const [notifications, setNotifications] = useState([]);
  // Banner trên cùng CHỈ thông báo Trung tâm admin gửi (toàn web/lớp/cá
  // nhân) — tách khỏi danh sách chung của chuông (kết bạn/mời chơi/tin nhắn).
  const [bannerNotifications, setBannerNotifications] = useState([]);
  // Dữ liệu gộp trang chủ (/api/home): null = đang tải (các hook con nhận
  // seed "__pending__" để chờ, không gọi API riêng), false = API gộp lỗi
  // (backend cũ) → quay về gọi lẻ từng mục như trước.
  const [homeData, setHomeData] = useState(null);
  const homeSeed = (value) => (homeData === null ? "__pending__" : homeData === false ? undefined : value);
  const templates = useTemplates(undefined, { defer: true });
  const { dueReminder, dismissDue } = useReminderCheck(
    userAuth?.user?.id || null,
    userAuth?.user ? homeSeed(homeData?.dueReminders) : undefined
  );

  const toggleSound = () => {
    setSoundOn((v) => {
      try { localStorage.setItem('gq_sound', v ? '0' : '1'); } catch { /* ignore */ }
      return !v;
    });
  };

  // Khi nhắc nhở tới giờ: rung + phát chuông theo đúng cấu hình của reminder đó.
  // (Trước đây modal hiện lên im lặng — đây chính là bug "cấu hình rung không có tác dụng".)
  useEffect(() => {
    if (!dueReminder) return;
    playVibration(dueReminder.vibratePattern, dueReminder.vibrate);
    // Nút 🔊 trên header tắt/bật chuông báo nhắc nhở.
    if (dueReminder.sound !== false && soundOn) playReminderSound();
    return () => stopVibrationLoop();
  }, [dueReminder, soundOn]);

  /* Khôi phục + ghi nhớ vị trí cuộn (bộ nhớ ở SCROLL_MEMO_KEY phía trên).
   * Gộp chung MỘT effect: tách làm hai thì effect ghi dễ chạy trước khi các hàng
   * ngang kịp nhận scrollLeft, xoá mất vị trí vừa khôi phục. */
  useEffect(() => {
    // Có "ý định cuộn" từ thanh điều hướng ở trang khác (vd bấm mục Game
    // ở trang Danh mục) thì ý định đó thắng: không khôi phục vị trí cũ,
    // effect riêng bên dưới sẽ cuộn tới section được yêu cầu.
    const saved = peekHomeScrollIntent() ? null : readScrollMemo();
    // Số hàng từng cuộn ngang (scrollLeft > 0) — phải khôi phục đủ mới xong.
    const targets = Object.entries(saved?.rails || {}).filter(([, x]) => x > 0);
    let restoring = targets.length > 0 || (saved?.y || 0) > 0;
    let finished = false;
    let timer = 0;
    let tries = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      restoring = false;
      writeScrollMemo();
    };

    const apply = () => {
      tries += 1;
      const present = new Set();
      let restored = 0;
      document.querySelectorAll("[data-rail]").forEach((el) => {
        const key = el.dataset.rail;
        present.add(key);
        const want = saved?.rails?.[key] || 0;
        if (want <= 0) return;
        // So sánh có dung sai: scrollLeft trả về số lẻ (12.4) trong khi bộ nhớ
        // đã làm tròn (12), so bằng tuyệt đối thì khôi phục không bao giờ "xong".
        if (Math.abs(el.scrollLeft - want) > 2) el.scrollLeft = want;
        if (Math.abs(el.scrollLeft - want) <= 2) restored += 1;
      });
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const savedY = saved?.y || 0;
      const wantY = Math.min(savedY, maxY);
      if (wantY - window.scrollY > 2) window.scrollTo(0, wantY);
      // Nội dung trang chủ tải bất đồng bộ (game/ảnh) nên lúc mới quay lại
      // trang còn ngắn: KHÔNG chốt vị trí theo chiều cao hiện tại (kẹp
      // wantY rồi ghi đè bộ nhớ làm mất chỗ cũ). Chờ trang dài đủ để cuộn
      // tới đúng savedY, tối đa ~9 giây; người dùng chạm/cuộn là dừng chờ
      // ngay (onInput). Hết lượt chờ mà trang vẫn ngắn hơn thì giữ nguyên
      // bộ nhớ cũ, không ghi đè bằng vị trí bị kẹp.
      const waiting = targets.filter(([key]) => present.has(key) || tries < 7);
      const pending = restored < waiting.length || savedY - window.scrollY > 2;
      if (!pending) {
        finish();
        return;
      }
      if (tries >= 60) {
        finished = true;
        restoring = false;
        return;
      }
      timer = window.setTimeout(apply, 150);
    };

    const remember = () => {
      // Không throttle: ghi trực tiếp ~100 byte mỗi lần scroll rẻ hơn để trễ,
      // và trễ (rAF/setTimeout) sẽ mất vị trí nếu người dùng cuộn rồi bấm ngay.
      if (restoring || Date.now() < leavingUntil) return;
      writeScrollMemo();
    };
    // router.js gọi scrollTo(0) NGAY khi đổi hash, lúc HomeScreen chưa unmount →
    // cú nhảy đó kích hoạt remember và ghi đè y=900 thành 0. Bấm/cúc phím nghĩa là
    // sắp rời trang: chốt vị trí tại đây rồi làm ngơ mọi scroll trong ~0,8 giây kế
    // (đủ cho React unmount, không đủ để người dùng kịp cuộn lại).
    let leavingUntil = 0;
    const onInput = () => {
      finish();
      leavingUntil = Date.now() + 800;
      writeScrollMemo();
    };
    const INPUT_EVENTS = ["pointerdown", "wheel", "keydown", "touchstart"];
    INPUT_EVENTS.forEach((ev) => window.addEventListener(ev, onInput, { capture: true, passive: true }));

    if (restoring) apply();
    else writeScrollMemo();
    window.addEventListener("scroll", remember, { passive: true });
    document.addEventListener("scroll", remember, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", remember);
      document.removeEventListener("scroll", remember, true);
      INPUT_EVENTS.forEach((ev) => window.removeEventListener(ev, onInput, { capture: true }));
    };
  }, []);

  const handleDismissDue = () => {
    stopVibrationLoop();
    dismissDue();
  };

  const [dailyTasks, setDailyTasks] = useState(null);
  // Từ khoá của ô tìm kiếm game toàn cục (dưới hero) — rỗng thì trang chủ
  // hiện như bình thường, section kết quả chỉ dựng khi có từ khoá.
  const [query, setQuery] = useState("");
  // Tiến độ chơi của bé (GET /users/me/games) cho rail "Chơi tiếp":
  // null = chưa tải xong hoặc tải lỗi → ẩn rail, không vỡ trang.
  const [recentProgress, setRecentProgress] = useState(null);
  const [showAllGames, setShowAllGames] = useState(false);
  // Game thư giãn: xem trước gọn như game học tập, bấm Xem tất cả mới
  // liệt kê đủ (59 game dựng hết làm home dài/nặng — test đêm 16/12).
  const [showAllOffline, setShowAllOffline] = useState(false);
  // Môn đang lọc ở khu Game học tập — đặt khi bấm vào thẻ môn ở bảng Môn học.
  const [subjectFilter, setSubjectFilter] = useState(null);
  const [resettingCache, setResettingCache] = useState(false);
  // Phản hồi riêng của nút "Xóa cache" — hiện ngay dưới nút trong sheet.
  // Trước đây dùng chung pushMessage: thông báo nằm ở mục Thông báo đẩy
  // (phía trên, có thể đã cuộn khuất) hoặc ở banner đầu trang BÊN DƯỚI lớp
  // phủ của sheet → bấm xong không thấy phản hồi gì, nhất là với khách.
  const [cacheMsg, setCacheMsg] = useState("");
  const pet = usePet();
  // Tên hiển thị theo catalog diện mạo (c=206 → "Cáo"), khớp Hồ sơ —
  // không dùng pet.name mặc định "Cún của tôi" khi đã đổi loài.
  const petName = petDisplayName(pet);

  // Điểm danh mỗi ngày: chỉ học sinh mới tải trạng thái + thấy thẻ (server
  // cho mọi tài khoản đăng nhập, nhưng UI chốt cho học sinh). Lỗi tải thì
  // hook giữ status=null và CheckinCard tự ẩn.
  const checkinState = useCheckin(
    userAuth?.user?.role === "student",
    userAuth?.user ? homeSeed(homeData?.checkin ?? null) : undefined
  );
  // Điểm danh xong server trả số xu MỚI → cập nhật luôn pill ví trên header.
  const handleCheckedIn = useCallback((result) => {
    if (typeof result?.coins === "number") {
      setUserCoins(result.coins);
      setWalletLoaded(true);
    }
  }, []);

  // Nhân vật của bé đứng ở hero: điểm danh xong là nhận thưởng NGAY trên
  // trang (không chuyển trang như nút Chơi ngay/Bài học) → nhảy ăn mừng
  // một nhịp. Các nút chơi điều hướng đi ngay nên không gắn ăn mừng ở đó.
  const [charCelebrate, setCharCelebrate] = useState(0);
  const handleCheckedInCheer = useCallback((result) => {
    handleCheckedIn(result);
    setCharCelebrate((k) => k + 1);
  }, [handleCheckedIn]);

  // Sheet menu đang mở thì khoá cuộn trang nền (chuẩn chung của app;
  // hộp quà tự khoá trong DailyGiftModal, modal nhập mã qua Modal dùng chung).

  const loadGames = async () => {
    setGames(null); setError(null);
    try {
      setGames(await gameService.list({ status: "published" }));
    } catch (e) {
      setError(e.message);
    }
  };
  // games lấy từ /api/home (gộp), chỉ gọi riêng khi API gộp lỗi/thiếu.

  const loadNotifications = async () => {
    if (!userAuth?.user) return;
    try {
      const [all, banner] = await Promise.all([
        notificationService.list(),
        notificationService.listBanner().catch(() => []),
      ]);
      setNotifications(all);
      setBannerNotifications(Array.isArray(banner) ? banner : []);
    } catch { /* ignore */ }
  };

  const loadTasks = async () => {
    if (!userAuth?.user) { setDailyTasks([]); return; }
    try {
      const data = await taskService.getTasks("DAILY");
      setDailyTasks(data?.tasks || []);
    } catch { setDailyTasks([]); }
  };

  // ── Dữ liệu gộp trang chủ: MỘT lượt GET /api/home cho templates, thông
  // báo, nhiệm vụ ngày, ví + quà ngày, tiến độ, sự kiện, pet, điểm danh,
  // tin chưa đọc, nhắc việc (Nguyên chốt 2026-12-11: trang chủ chỉ còn
  // games riêng + /home + /auth/me tầng app). API gộp lỗi (backend cũ
  // chưa có route) → homeData=false, mọi mục quay về gọi lẻ như trước.
  const applyDailyGift = async (res) => {
    if (typeof res?.stars === "number") setUserStars(res.stars);
    // claimed=true = đã nhận hôm nay (hoặc admin) → KHÔNG hiện hộp quà.
    // claimed=false kèm amount = vừa nhận xong → mở modal.
    if (res?.claimed === false && Number(res?.amount) > 0) {
      const rewardTypes = ['stars', 'coins', 'tickets'];
      const randomType = rewardTypes[Math.floor(Math.random() * rewardTypes.length)];
      const rewardAmounts = {
        stars: res.amount || 5,
        coins: Math.floor(Math.random() * 20) + 10,
        tickets: 1,
      };
      if (randomType === 'coins') {
        try {
          const w = await walletService.addCoins(rewardAmounts.coins);
          setUserCoins(w?.coins || 0);
        } catch (e) {
          console.error("[DailyGift] Failed to add coins:", e);
        }
      } else if (randomType === 'tickets') {
        try {
          await ticketService.add(rewardAmounts.tickets);
        } catch (e) {
          console.error("[DailyGift] Failed to add tickets:", e);
        }
      }
      setGift({ type: randomType, amount: rewardAmounts[randomType], total: res.stars || 0 });
    }
  };

  useEffect(() => {
    let cancelled = false;
    setHomeData(null);
    if (!userAuth?.user) {
      setDailyTasks([]);
      // Khách vẫn gọi /home một lượt để lấy templates công khai (seed
      // cache dùng chung), không gọi lẻ /templates nữa.
      homeService.get()
        .then((data) => {
          if (cancelled) return;
          seedTemplates(data?.templates);
          if (Array.isArray(data?.games)) setGames(data.games); else loadGames();
          setHomeData(data || {});
        })
        .catch(() => {
          if (cancelled) return;
          setHomeData(false);
          loadGames();
          fetchTemplates().catch(() => {});
        });
      // Khách / vừa đăng xuất: xoá số ví của tài khoản trước khỏi state.
      // Trước đây nhánh này bỏ trống nên header vẫn hiện Xu/Sao của người
      // vừa đăng xuất (badge ở header chỉ xét userCoins > 0 chứ không xét
      // đã đăng nhập hay chưa). walletLoaded=false vô hại với khách vì
      // dấu "…" chỉ hiện khi có user; đăng nhập lại effect này tự nạp ví.
      setUserCoins(0);
      setUserStars(0);
      setWalletLoaded(false);
      return () => { cancelled = true; };
    }
    setWalletLoaded(false);
    homeService.get()
      .then((data) => {
        if (cancelled) return;
        seedTemplates(data?.templates);
        if (Array.isArray(data?.games)) setGames(data.games); else loadGames();
        seedPet(data?.pet);
        setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
        notificationService.listBanner().then((b) => setBannerNotifications(Array.isArray(b) ? b : [])).catch(() => {});
        setDailyTasks(data?.dailyTasks?.tasks || []);
        setUserCoins(data?.wallet?.coins || 0);
        setUserStars(data?.wallet?.stars || 0);
        setWalletLoaded(true);
        setRecentProgress(Array.isArray(data?.recentProgress) ? data.recentProgress : null);
        setHomeData(data || {});
        // Quà hằng ngày server đã nhận luôn trong /api/home.
        if (data?.dailyGift) applyDailyGift(data.dailyGift);
      })
      .catch(() => {
        if (cancelled) return;
        // Dự phòng backend cũ: gọi lẻ từng mục như trước đây.
        setHomeData(false);
        loadGames();
        fetchTemplates().catch(() => {});
        loadNotifications();
        loadTasks();
        walletService.get().then(w => { setUserCoins(w?.coins || 0); setUserStars(w?.stars || 0); setWalletLoaded(true); }).catch(() => setWalletLoaded(true));
        gameProgressService.listGames()
          .then((list) => { if (!cancelled) setRecentProgress(Array.isArray(list) ? list : []); })
          .catch(() => { if (!cancelled) setRecentProgress(null); });
        if (userAuth.user.role !== "admin") {
          walletService.claimDailyGift().then((res) => { if (!cancelled) applyDailyGift(res); }).catch(() => {});
        }
      });

    // Register FCM token if permission is already granted
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      requestNotificationPermission().then((token) => {
        if (token) notificationService.registerDevice(token, "WEB").catch(() => { });
      }).catch(() => { });
    }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userAuth?.user]);

  // Số xu đổi khi chơi game offline (ví ở src/lib/coinWallet.js) → trang chủ
  // cập nhật luôn, không phải tải lại. Chỉ nghe khi ĐÃ đăng nhập: cache ví
  // local vẫn giữ số của tài khoản trước, nếu khách cũng nghe thì số cũ sẽ
  // tự hiện lại trên header sau khi đăng xuất (vd sự kiện "online" kích
  // sync → notify). Đăng xuất → effect cleanup tự huỷ đăng ký nghe.
  useEffect(() => {
    if (!userAuth?.user) return;
    return subscribeWallet((w) => { setUserCoins(w.coins); setWalletLoaded(true); });
  }, [userAuth?.user]);

  // Tiến độ chơi cho rail "Chơi tiếp" nằm trong /api/home (recentProgress);
  // đăng xuất không cần xoá state: continueCards tự đóng cổng theo userAuth.

  const [pushStatus, setPushStatus] = useState(() => getPushSupportStatus());
  const [testingPush, setTestingPush] = useState(false);
  const [pushMessage, setPushMessage] = useState("");

  const handleEnablePush = async () => {
    try {
      setPushMessage("Đang xin quyền thông báo...");
      const token = await requestNotificationPermission();
      setPushStatus(getPushSupportStatus());
      if (token) {
        await notificationService.registerDevice(token, "WEB");
        setPushMessage("Đã bật thông báo thành công!");
      } else {
        setPushMessage("Chưa thể cấp quyền. Hãy kiểm tra cài đặt trình duyệt hoặc thêm vào Màn hình chính.");
      }
    } catch (err) {
      setPushMessage("Lỗi: " + (err.message || "Không thể bật thông báo"));
    }
  };

  const handleTestPush = async () => {
    try {
      setTestingPush(true);
      setPushMessage("Đang gửi thông báo thử nghiệm...");
      const res = await notificationService.testPush();
      if (res?.sent > 0) {
        setPushMessage(`Đã gửi thông báo thành công tới ${res.sent} thiết bị!`);
      } else if (res?.reason === "no_registered_devices") {
        setPushMessage("Chưa có thiết bị nào được đăng ký. Hãy nhấn 'Bật thông báo đẩy' trước!");
      } else if (res?.reason === "fcm_not_configured") {
        setPushMessage("Backend Render chưa cấu hình FIREBASE_SERVICE_ACCOUNT.");
      } else {
        setPushMessage("Kết quả: " + JSON.stringify(res));
      }
    } catch (err) {
      setPushMessage("Lỗi gửi thông báo: " + (err.message || "Thất bại"));
    } finally {
      setTestingPush(false);
    }
  };

  const handleResetDevices = async () => {
    try {
      setPushMessage("Đang reset device token...");
      await notificationService.resetDevices();
      const token = await requestNotificationPermission();
      if (token) {
        await notificationService.registerDevice(token, "WEB");
        setPushMessage("Đã reset và đăng ký lại device thành công!");
      } else {
        setPushMessage("Đã xóa token cũ. Hãy bật lại thông báo để đăng ký mới.");
      }
      setPushStatus(getPushSupportStatus());
    } catch (err) {
      setPushMessage("Lỗi reset: " + (err.message || "Thất bại"));
    }
  };

  const handleResetCache = async () => {
    setResettingCache(true);
    try {
      // Dọn toàn bộ cache + huỷ đăng ký SW qua helper dùng chung với
      // luồng tự cập nhật bản mới (src/lib/appUpdate.js) — một logic
      // duy nhất cho cả nút thủ công lẫn tự động, không viết trùng.
      await clearAppCaches();

      // Clear localStorage (optional - only specific keys)
      localStorage.removeItem('gq_pwa_closed');
      localStorage.removeItem('gq_sound');

      setCacheMsg("Đã xóa cache thành công! Trang sẽ tự reload...");

      // Reload after 1 second
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err) {
      setCacheMsg("Lỗi xóa cache: " + (err.message || "Thất bại"));
    } finally {
      setResettingCache(false);
    }
  };

  // Vào home là tải thông báo ngay để dải dưới header hiện lập tức,
  // không chờ /api/home xong hay bấm menu/chuông (Nguyên 2026-12-14).
  useEffect(() => { if (userAuth?.user) loadNotifications(); }, [userAuth?.user?.id]);

  // Refresh notifications when receiving game invite or any new notification via socket (realtime)
  useEffect(() => {
    if (!userAuth?.user) return;
    const onInvite = () => loadNotifications();
    const onNotificationNew = () => loadNotifications();
    socket.on(SOCKET_EVENTS.GAME_INVITE_RECEIVED, onInvite);
    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
    return () => {
      socket.off(SOCKET_EVENTS.GAME_INVITE_RECEIVED, onInvite);
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
    };
  }, [userAuth?.user]);

  // Listen for foreground push messages
  useEffect(() => {
    if (!userAuth?.user) return;
    const unsubscribe = onForegroundMessage((payload) => {
      const data = payload.data || {};
      const title = data.title || payload.notification?.title || "Thông báo";
      // Backend lưu nội dung ở field "message"; payload push có thể gửi kèm "body" — lấy cả hai
      const body = data.message || data.body || payload.notification?.body || "";
      setNotifications(prev => [{
        id: `fg-${Date.now()}`,
        title,
        message: body,
        type: data.type || "SYSTEM",
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }, ...prev]);

      try {
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          const notif = new Notification(title, {
            body,
            icon: "/educational-games/eduplay-icon-192x192.png",
            badge: "/educational-games/eduplay-icon-192x192.png",
            tag: data.type || "eduplay-fg",
          });
          notif.onclick = () => {
            window.focus();
            if (data.type === "chat_message" || data.type === "CHAT" || data.conversationId?.startsWith?.("dm:")) {
              navigate("/chat");
            } else if (data.link) {
              navigate(data.link);
            }
            notif.close();
          };
        }
      } catch { /* ignore */ }

      // Play sound for reminder notifications
      if (data.sound !== "false" && (data.type === "REMINDER" || data.type === "REMINDER_CREATED")) {
        try {
          const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.type = "sine";
          osc.frequency.setValueAtTime(880, audioCtx.currentTime);
          osc.frequency.setValueAtTime(1100, audioCtx.currentTime + 0.1);
          osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.2);
          gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
          osc.start(audioCtx.currentTime);
          osc.stop(audioCtx.currentTime + 0.5);
        } catch { /* ignore */ }
      }

      // Vibrate device with custom pattern
      if (data.vibrate !== "false" && navigator.vibrate) {
        function parseVibratePattern(str) {
          if (!str) return [200, 100, 200];
          if (str === "repeat") return "repeat";
          const nums = str.split(",").map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n >= 0);
          return nums.length > 0 ? nums : [200, 100, 200];
        }
        const vp = parseVibratePattern(data.vibratePattern);
        if (vp === "repeat") {
          function vibrateLoop() {
            navigator.vibrate([300, 100, 300, 100, 300]);
            window._fgVibrateInterval = setInterval(() => {
              navigator.vibrate([300, 100, 300, 100, 300]);
            }, 800);
          }
          vibrateLoop();
          setTimeout(() => { if (window._fgVibrateInterval) { clearInterval(window._fgVibrateInterval); window._fgVibrateInterval = null; } }, 30000);
        } else {
          navigator.vibrate(vp);
        }
      }
    });
    return unsubscribe;
  }, [userAuth?.user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Huy hiệu tin nhắn chưa đọc ở mục "Tin nhắn" (thanh điều hướng + sheet
  // menu): logic nạp/socket đã tách sang hook dùng chung useChatUnread —
  // trang Danh mục dùng cùng hook này cho thanh điều hướng của nó.
  // Mở mục Tin nhắn thì huy hiệu về 0 (resetChatUnread trong handleNavClick).
  const { chatUnread, resetChatUnread } = useChatUnread(
    userAuth,
    userAuth?.user ? homeSeed(homeData?.chatUnread ?? 0) : undefined
  );

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markRead(id);
      loadNotifications();
    } catch { /* ignore */ }
  };

  // Bấm một thông báo ở góc Menu: đánh dấu đã đọc ngay (badge giảm liền)
  // rồi đi tới đích của thông báo nếu có, như banner trên cùng.
  const openMenuNotif = (n) => {
    if (!n.read) {
      setNotifications((prev) => (prev || []).map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      notificationService.markRead(n.id).catch(() => {});
    }
    const dest = notifDest(n);
    if (dest) { setMenuNotifOpen(false); goTo(dest); }
    else if (/^https?:\/\//i.test(n.link || n.data?.link || "")) {
      setMenuNotifOpen(false);
      setMenuOpen(false);
      window.open(n.link || n.data.link, "_blank", "noopener");
    }
  };

  const markAllMenuNotifsRead = async () => {
    setNotifications((prev) => (prev || []).map((x) => ({ ...x, read: true })));
    try { await notificationService.markAllRead(); } catch { /* giữ nguyên */ }
  };


  const lv = getLevelProgress(userCoins);

  const pendingTaskCount = (dailyTasks || []).filter(t => !t.claimed).length;

  const visibleGames = useMemo(() => games || [], [games]);

  // Game học tập: ghim game nổi bật rồi tới danh sách của môn đang chọn.
  // Offline: bấm card trên hàng ngang → nhảy thẳng vào game luôn, không cần
  // bước chọn trung gian (mỗi game là 1 file HTML riêng).
  const learningGamesAll = useMemo(() => (
    visibleGames.map((g, i) => ({ game: g, index: i, template: templates.find(t => t._id === (typeof g.templateId === "string" ? g.templateId : g.templateId?.$oid)) }))
  ), [visibleGames, templates]);

  // Bảng môn học: gom theo subject thật của game, đếm số game mỗi môn.
  const subjectCards = useMemo(() => {
    const counts = new Map();
    for (const g of visibleGames) {
      const s = subjectLabel(g.subject);
      counts.set(s, (counts.get(s) || 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count, meta: metaForSubject(name) }))
      .sort((a, b) => b.count - a.count);
  }, [visibleGames]);

  const learningGames = useMemo(() => {
    const list = subjectFilter
      ? learningGamesAll.filter(({ game }) => subjectLabel(game.subject) === subjectFilter)
      : learningGamesAll;
    // Đang lọc theo môn thì hiện hết game của môn đó, không cắt ở PREVIEW_GAMES.
    return showAllGames || subjectFilter ? list : list.slice(0, PREVIEW_GAMES);
  }, [learningGamesAll, showAllGames, subjectFilter]);

  const goTo = (path) => {
    navigate(path);
    setMenuOpen(false);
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
    if (item.path) return goTo(item.path);
  };

  // Bấm thẻ môn ở bảng Môn học: lọc khu Game học tập theo môn rồi cuộn xuống.
  const pickSubject = (name) => {
    setSubjectFilter(name);
    scrollTo("games-section");
  };

  const moreItems = MORE_ITEMS(userAuth).filter(i => i.show);
  const navItems = SIDEBAR_ITEMS(userAuth).filter(i => i.show);

  /* Danh sách điều hướng đầy đủ cho mục "Khám phá" trong sheet ⚙️: menu
     chính + các mục phụ, bỏ trùng key, giữ nguyên thứ tự ưu tiên. Đây là
     nơi giữ MỌI điểm đến của hàng tab ngang cũ (đã bỏ khỏi header) để
     không mất chức năng điều hướng nào. Thú cưng có chip riêng trên
     header nên không nằm trong danh sách. */
  const seenNavKeys = new Set();
  const sheetNav = [...navItems, ...moreItems].filter((item) => {
    if (seenNavKeys.has(item.key)) return false;
    seenNavKeys.add(item.key);
    return true;
  });
  const sheetGroups = MENU_GROUPS.map((group) => ({
    ...group,
    items: group.keys.map((k) => sheetNav.find((i) => i.key === k)).filter(Boolean),
  })).filter((group) => group.items.length > 0);
  const groupedKeys = new Set(MENU_GROUPS.flatMap((g) => g.keys));
  const ungroupedNav = sheetNav.filter((i) => !groupedKeys.has(i.key));
  if (ungroupedNav.length && sheetGroups.length) {
    sheetGroups[sheetGroups.length - 1].items.push(...ungroupedNav);
  }

  // Sheet menu ⚙️ đóng bằng ESC như các modal khác của app (trước đây chỉ
  // đóng được bằng nút X hoặc bấm ra ngoài nền).
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Popover khong con lop phu bat click nua nen dong bang listener ngoai:
  // mousedown ngoai vung .gq-menu-root (nut Menu + chinh popover) thi dong.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => { if (!e.target.closest('.gq-menu-root')) setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  /* ══════════════════════════════════════════════════════════════════════
     GIAO DIỆN MỚI — theo bản mẫu: header nhẹ, banner PWA, hàng nút tròn +
     nút "Chơi ngẫu nhiên", rồi các dải game cuộn ngang theo chủ đề.
     Toàn bộ menu cũ + nhiệm vụ + thú cưng + thành tựu chuyển vào sheet ⚙️.
     ══════════════════════════════════════════════════════════════════════ */

  // Quà hằng ngày: server nhận luôn trong /api/home, applyDailyGift ở trên.

  // Bảo đảm dữ liệu nạp được ngay khi mở sheet (nếu chưa từng nạp).
  const openMenu = () => {
    setMenuOpen(true);
    setMenuNotifOpen(false);
    if (!userAuth?.user) return;
    loadNotifications();
    loadTasks();
  };

  // Menu dang POPOVER duoi header (Nguyen yeu cau 2026-12-07): re chuot
  // vao nut Menu tren header la popover bu hien ngay ben duoi; chuot roi
  // ca nut lan popover thi dong sau 250ms (kip cho chuot chay qua khe ho
  // giua header va popover). Thiet bi cam ung van bam de bat/tat nhu cu.
  const menuCloseTimer = useRef(null);
  const cancelMenuClose = () => {
    if (menuCloseTimer.current) { clearTimeout(menuCloseTimer.current); menuCloseTimer.current = null; }
  };
  const scheduleMenuClose = () => {
    cancelMenuClose();
    menuCloseTimer.current = setTimeout(() => setMenuOpen(false), 250);
  };
  const openMenuHover = () => { cancelMenuClose(); openMenu(); };
  // FIX 2026-12-07 (lan 2): ban #224 con lop phu .gq-scrim phu toan man
  // hinh - vua mo popover, scrim da de len nut Menu nen trinh duyet ban
  // mouseleave gia vao nut -> dong ngay sau 250ms (ca hover lan click).
  // Nay BO HAN lop phu: popover la panel fixed doc lap, dong bang
  // mouseleave that cua nut/panel, click ra ngoai (effect duoi), Esc
  // hoac bam vao mot muc. Click vao nut chi MO (khong toggle) de cham
  // cam ung (vua mouseenter vua click) khong bi tat ngay.

  /* Bảng màu ô tròn trong dải card: băm theo tên để giữ ổn định giữa các lần
     render (không đổi màu mỗi lần F5). */

  /* "Hôm nay của bé": lấy tối đa 8 game, ưu tiên game mới nhất rồi tới game có
     nhiều người chơi — không phụ thuộc môn để mỗi ngày có chút đổi mới. */
  const todayGames = useMemo(() => {
    const list = (games || []).map((game, i) => {
      const t = templates.find((x) => x._id === (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid));
      const subject = subjectLabel(game.subject);
      const meta = metaForSubject(subject);
      return {
        key: String(game._id || game.id || i),
        name: game.name,
        // thumbnail template (Supabase) được ưu tiên, rồi ảnh trong public/
        thumb: gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name),
        tint: tintFor(game.name || String(i)),
        badge: meta.kind === "learn" ? "Học" : "Chơi",
        mode: gamePlayMode(game, t),
        age: meta.age,
        play: () => onSelectGame(game),
      };
    });
    return [...list].sort((a, b) => hashString(b.key) - hashString(a.key)).slice(0, 8);
  }, [games, templates, onSelectGame]);

  const mathGames = useMemo(() => {
    return (games || [])
      .filter((g) => /toan|math|so\b/i.test(subjectLabel(g.subject)))
      .map((game, i) => {
        const t = templates.find((x) => x._id === (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid));
        return {
          key: String(game._id || game.id || i),
          name: game.name,
          thumb: gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name),
          tint: tintFor(game.name || `m${i}`),
          badge: "Học",
          mode: gamePlayMode(game, t),
          age: metaForSubject(subjectLabel(game.subject)).age,
          play: () => onSelectGame(game),
        };
      });
  }, [games, templates, onSelectGame]);

  const offlineCards = useMemo(
    () => OFFLINE_GAMES.map((g) => ({
      key: g.id,
      name: g.name,
      icon: g.icon || "🎮",
      thumb: g.thumb,
      tint: g.tint,
      badge: "Offline",
      mode: "solo",
      age: g.tag || "Mọi lứa tuổi",
      // FieldRunner là game offline duy nhất tiêu/cộng XU TÀI KHOẢN thật —
      // gắn nhãn ngay ở thẻ game để phụ huynh thấy trước khi con vào chơi.
      note: g.id === "fieldrunner" ? "💰 Dùng xu tài khoản" : undefined,
      play: () => navigate(g.path),
    })),
    []
  );

  // Mục riêng "Truyện tương tác": rail Game thư giãn hiện MỘT thẻ chung
  // thay 4 thẻ truyện, bấm vào mở hộp chọn truyện. Tìm kiếm/Chơi tiếp
  // vẫn dùng offlineCards đầy đủ nên từng truyện vẫn tìm/chơi tiếp được.
  const [storyPickerOpen, setStoryPickerOpen] = useState(false);
  // Ảnh nền trang chủ do admin chọn ở Cài đặt hệ thống (mặc định school — Trường học cầu vồng).
  // Đọc nền từ siteConfig dùng chung (admin lưu xong loadSiteConfig force
  // phát bản mới) + mỗi lần vào home tải tươi bỏ cache GET, nên đổi nền ở
  // Cài đặt là home nhận ngay, không kẹt bản cũ 15–60 giây.
  const homeBg = site.homeBackground || "school";
  useEffect(() => { loadSiteConfig({ maxAgeMs: 60000 }); }, []);
  const homeBgUrl = homeBg === "none" ? null
    : /^https:\/\//.test(homeBg) ? homeBg
    : homeBg === "school" ? `${import.meta.env.BASE_URL}home-bg/school.svg`
    : homeBg === "christmas" ? `${import.meta.env.BASE_URL}home-bg/christmas-mobile.svg`
    : `${import.meta.env.BASE_URL}home-bg/${["forest","hills","rainbow","night","sunmoon","island","volcano","alien","snow","desert","undersea","waterfall","demon-stairs","demon-moon","demon-academy","demon-castle","demon-library"].includes(homeBg) ? homeBg : "hills"}.svg`;
  const offlineDisplayCards = useMemo(() => {
    const firstStory = offlineCards.find((c) => STORY_GAMES.some((g) => g.id === c.key));
    const collectionCard = {
      key: STORY_COLLECTION.id,
      name: STORY_COLLECTION.name,
      icon: STORY_COLLECTION.icon,
      thumb: firstStory?.thumb,
      tint: STORY_COLLECTION.tint,
      badge: "Offline",
      mode: "solo",
      age: STORY_COLLECTION.tag,
      play: () => setStoryPickerOpen(true),
    };
    return offlineCards.filter((c) => !STORY_GAMES.some((g) => g.id === c.key));
  }, [offlineCards]);

  const schoolRpgCard = useMemo(
    () => ({
      name: SCHOOL_RPG_GAME.name,
      icon: SCHOOL_RPG_GAME.icon,
      thumb: gameThumbnail(SCHOOL_RPG_GAME.key, SCHOOL_RPG_GAME.name),
      tint: SCHOOL_RPG_GAME.tint,
      badge: "Nhập vai",
      mode: "solo",
      age: SCHOOL_RPG_GAME.tag,
      play: () => navigate(SCHOOL_RPG_GAME.path),
    }),
    []
  );

  /* Thẻ game online dựng MỘT lần theo đúng cách khu "Game học tập" vẫn
     dựng (cùng template/thumb/tint/nhãn) — nguồn cho pool dùng chung bên
     dưới, để ô tìm kiếm và rail "Chơi tiếp" không tự dựng thẻ riêng. */
  const onlineGameCards = useMemo(() => learningGamesAll.map(({ game, index, template: t }) => {
    const subject = subjectLabel(game.subject);
    const meta = metaForSubject(subject);
    return {
      key: String(game._id || game.id || index),
      id: String(game._id || game.id || ""),
      name: game.name,
      icon: t?.icon,
      thumb: gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name),
      tint: tintFor(game.name || String(index)),
      badge: meta.kind === "learn" ? "Học" : "Chơi",
      mode: gamePlayMode(game, t),
      age: meta.age,
      // Game coop gắn thêm alias chế độ chơi để tìm "đồng đội"/"cùng
      // nhau"/"coop" ra đúng nhóm này (tên thẻ vd "Giải Mã Mật Thư"
      // không chứa các từ đó).
      haystack: `${game.name || ""} ${subject}${gamePlayMode(game, t) === "coop" ? " đồng đội cùng nhau coop" : ""}`,
      play: () => onSelectGame(game),
    };
  }), [learningGamesAll, onSelectGame]);

  /* Pool thẻ game TOÀN CỤC của trang chủ: online + offline + nhập vai.
     Mỗi thẻ mang `id` (khoá ghép với tiến độ chơi) và `haystack` (chuỗi
     đem so khớp tìm kiếm) — hai tính năng mới dùng chung pool này. */
  const searchPool = useMemo(() => [
    ...onlineGameCards,
    ...offlineCards.map((c) => ({ ...c, id: c.key, haystack: `${c.name || ""} ${c.age || ""}` })),
    { ...schoolRpgCard, key: SCHOOL_RPG_GAME.key, id: SCHOOL_RPG_GAME.key, haystack: `${SCHOOL_RPG_GAME.name} ${SCHOOL_RPG_GAME.tag}` },
  ], [onlineGameCards, offlineCards, schoolRpgCard]);

  // ── Tìm kiếm: so khớp không dấu/không phân biệt hoa thường qua helper
  // dùng chung matchesQuery (lib/searchText.js) trên haystack của thẻ.
  const searching = query.trim().length > 0;
  const searchResults = useMemo(
    () => (searching ? searchPool.filter((c) => matchesQuery(query, c.haystack)) : []),
    [searchPool, query, searching]
  );

  /* ── "Chơi tiếp": tiến độ server trả kèm `lastPlayedAt` (route
     /users/me/games gắn lastPlayedAt = lastPlayedAt || updatedAt) nên
     sắp xếp giảm dần theo field đó; bản ghi thiếu giờ thì coi như 0 và
     giữ nguyên thứ tự tương đối. Ghép thẻ hiển thị theo gameId; game đã
     gỡ khỏi thư viện (server gắn nhãn "Trò chơi đã gỡ", hoặc không còn
     thẻ nào khớp id) thì BỎ QUA — rail này chỉ chứa game còn chơi được. */
  const continueCards = useMemo(() => {
    if (!userAuth?.user || !Array.isArray(recentProgress) || recentProgress.length === 0) return [];
    const byId = new Map();
    for (const c of searchPool) if (c.id) byId.set(c.id, c);
    const sorted = [...recentProgress].sort((a, b) =>
      (Date.parse(b.lastPlayedAt || "") || 0) - (Date.parse(a.lastPlayedAt || "") || 0));
    const seen = new Set();
    const out = [];
    for (const p of sorted) {
      const id = String(p.gameId || "");
      if (!id || seen.has(id)) continue;
      seen.add(id);
      if (p.name === "Trò chơi đã gỡ") continue;
      const card = byId.get(id);
      if (!card) continue;
      out.push(card);
      if (out.length >= 10) break;
    }
    return out;
  }, [recentProgress, searchPool, userAuth?.user]);

  // Tổng số trò chơi đang chờ bé (học tập + thư giãn + nhập vai) cho câu chào.
  const gameCount = visibleGames.length + OFFLINE_GAMES.length + 1;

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
      ...OFFLINE_GAMES.map((g) => ({ label: g.name, run: () => navigate(g.path) })),
      { label: SCHOOL_RPG_GAME.name, run: () => navigate(SCHOOL_RPG_GAME.path) },
    ];
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    pick.run();
  };

  const closePwaBanner = () => {
    setPwaVisible(false);
    try { localStorage.setItem("gq_pwa_closed", "1"); } catch { /* ignore */ }
  };

  /* Lưới chức năng của layout MOBILE riêng (khối .gq-mhome, chỉ hiện ở
     ≤820px — xem home-gq.css): 8 ô theo ảnh mẫu app điện thoại Nguyên gửi
     2026-11-16. Khai thành hai mảng tường minh theo trạng thái đăng nhập
     để THỨ TỰ ô đúng thiết kế từng trường hợp (mảng dùng chung kiểu
     SIDEBAR_ITEMS sẽ xáo trộn thứ tự tương đối giữa hai trạng thái).
     Mọi onPress đều là handler có sẵn của trang — không thêm logic mới. */
  const mobileQuickItems = userAuth?.user
    ? [
        { key: "lessons", icon: BookOpen, label: "Bài học", tint: "sky", onPress: () => goTo("/lessons") },
        { key: "tasks", icon: ListChecks, label: "Nhiệm vụ", tint: "violet", onPress: () => goTo("/daily-tasks") },
        { key: "code", icon: Ticket, label: "Nhập mã", tint: "pink", onPress: () => setShowCodeModal(true) },
        { key: "play", icon: Play, label: "Chơi ngay", tint: "orange", onPress: handleRandomPlay },
        { key: "pet", icon: PawPrint, label: "Thú cưng", tint: "green", onPress: () => goTo("/pet") },
        { key: "store", icon: Star, label: "Cửa hàng", tint: "amber", onPress: () => goTo("/store") },
        { key: "coins", icon: Coins, label: "Xu của bé", tint: "yellow", onPress: () => goTo("/my-coins") },
        { key: "cats", icon: LayoutGrid, label: "Danh mục", tint: "teal", onPress: () => goTo("/categories") },
        { key: "more", icon: Grip, label: "Thêm", tint: "slate", onPress: openMenu },
      ]
    : [
        { key: "login", icon: LogIn, label: "Đăng nhập", tint: "sky", onPress: onUserLogin },
        { key: "play", icon: Play, label: "Chơi ngay", tint: "orange", onPress: handleRandomPlay },
        { key: "code", icon: Ticket, label: "Nhập mã", tint: "pink", onPress: () => setShowCodeModal(true) },
        { key: "cats", icon: LayoutGrid, label: "Danh mục", tint: "teal", onPress: () => goTo("/categories") },
        { key: "store", icon: Star, label: "Cửa hàng", tint: "amber", onPress: () => goTo("/store") },
        // Âm thanh tạm ẩn theo yêu cầu Nguyên 22/12.
        { key: "offline", icon: Sparkles, label: "Thư giãn", tint: "violet", onPress: () => scrollTo("offline-section") },
        { key: "subjects", icon: BookOpen, label: "Môn học", tint: "green", onPress: () => scrollTo("subjects-section") },
        { key: "more", icon: Grip, label: "Thêm", tint: "slate", onPress: openMenu },
      ];

  return (
    <div className="gq-home" style={homeBgUrl ? {
      backgroundImage: `url(${homeBgUrl})`,
      backgroundSize: "cover", backgroundPosition: "center top", backgroundAttachment: "fixed", backgroundRepeat: "no-repeat",
    } : undefined}>
      {/* Banner thông báo ngang trên cùng kiểu GitHub (trên header):
          vào home có thông báo là hiện luôn, đã đọc vẫn hiện không mất. */}
      {userAuth?.user && (
        <HomeNotificationStrip
          notifications={bannerNotifications}
          onOpen={(n) => { if (!n.read) handleMarkAsRead(n.id); const dest = notifDest(n); if (dest) goTo(dest); else if (/^https?:\/\//i.test(n.link || n.data?.link || "")) window.open(n.link || n.data.link, "_blank", "noopener"); }}
          onMarkAll={async () => { try { await notificationService.markAllBannerRead(); setBannerNotifications((prev) => (prev || []).map((x) => ({ ...x, read: true }))); } catch { /* giữ nguyên */ } }}
        />
      )}
      <Confetti />

      {dueReminder && (
        <div className="gq-reminder">
          <div className="w-10 h-10 rounded-full bg-amber-100 grid place-items-center flex-shrink-0"><Bell className="w-5 h-5 text-amber-700" /></div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">Nhắc nhở!</p>
            <p className="font-semibold text-sm">{dueReminder.title}</p>
            {dueReminder.message && <p className="text-xs text-slate-500 mt-0.5">{dueReminder.message}</p>}
          </div>
          <button onClick={handleDismissDue}
            className="text-xs bg-amber-500 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-amber-600 transition flex-shrink-0">
            OK
          </button>
        </div>
      )}

      <div className="gq-page">
        {/* ─────────── GIAO DIỆN MOBILE RIÊNG (≤820px) ───────────
            Header nổi trên nền tranh như desktop + card lưới chức
            năng + banner, kiểu app điện thoại theo ảnh mẫu Nguyên gửi
            2026-11-16. Khối này ẩn
            hẳn ở desktop (CSS .gq-mhome display:none), và ở mobile thì
            .gq-top/.gq-hero/.gq-playbar bị ẩn thay thế — hai layout
            dùng chung dữ liệu/handler, chỉ khác cách trình bày. Các
            section .gq-sect bên dưới dùng chung cho cả hai layout
            (trên mobile chúng chuyển thành lưới thẻ 2 cột bằng CSS). */}
        <div className="gq-mhome">
          {/* Header mobile kiểu app điện thoại (22/12, theo ảnh mẫu Nguyên
              gửi): search, chào bé, thẻ thông tin trắng — nội dung EduPlay
              thật. Nền header KHÔNG ép Giáng sinh: dùng đúng ảnh nền admin
              đã chọn ở Cài đặt hệ thống (homeBgUrl, đồng bộ desktop/mobile);
              admin chọn preset "Giáng sinh" mới hiện tranh Giáng sinh. */}
          <div className="gq-mxmas" style={{ "--gq-mxmas-bg": homeBgUrl ? `url(${homeBgUrl})` : "none" }}>
            <div className="gq-mxmas__top">
              <button className="gq-mxmas__iconbtn gq-menu-root" onClick={openMenu} aria-label="Menu" aria-expanded={menuOpen}>
                <Grip className="w-5 h-5" />
                {unreadCount > 0 && <span className="gq-iconbtn__n">{unreadCount}</span>}
              </button>
              <span className="gq-mxmas__logo">
                <img src={`${import.meta.env.BASE_URL}eduplay-logo.svg`} alt="EduPlay" fetchPriority="high" decoding="async" />
              </span>
              <label className="gq-mxmas__search">
                <Search className="w-4 h-4" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm trò chơi, bài học…"
                  aria-label="Tìm trò chơi"
                />
                {query && (
                  <button type="button" onClick={() => setQuery("")} aria-label="Xoá tìm kiếm"><X className="w-4 h-4" /></button>
                )}
              </label>
              <ThemeToggle className="gq-mxmas__iconbtn" />
            </div>

            <div className="gq-mxmas__hello">
              <span className="gq-mxmas__ava" aria-hidden="true"><IconUser className="w-6 h-6" /></span>
              <div className="gq-mxmas__hellotxt">
                <span>Xin chào,</span>
                <b>{userAuth?.user ? heroName : "bạn nhỏ"}</b>
              </div>
              <button className="gq-mxmas__info" onClick={() => goTo(userAuth?.user ? "/kid-dashboard" : "/categories")}>
                Thông tin học tập <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="gq-mxmas__balance">
              {userAuth?.user ? (
                <>
                  <span className="gq-mxmas__bal-lbl">Xu của bé</span>
                  <span className="gq-mxmas__bal-val"><Coins className="w-4 h-4" aria-hidden="true" /> {!walletLoaded ? "…" : shortCount(userCoins)}</span>
                  <span className="gq-mxmas__bal-star"><Star className="w-4 h-4" fill="currentColor" aria-hidden="true" /> {!walletLoaded ? "…" : shortCount(userStars)} sao</span>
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

          {userAuth?.user?.role === "student" && (
            <CheckinCard state={checkinState} onCheckedIn={handleCheckedInCheer} className="gq-checkin--mobile gq-checkin--top" />
          )}

          <div className="gq-msecthead">
            <h2>Tiện ích của bé</h2>
            <button onClick={() => goTo("/categories")}>Xem tất cả</button>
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

          <SeasonalEventBlock userAuth={userAuth} seedViews={homeSeed(homeData?.events)} seedPlantTypes={homeSeed(homeData?.plantTypes)} />

        </div>

        {/* ─────────── KHUNG CẢNH: HEADER + HERO trên nền tranh ───────────
            Header trong suốt nổi trên nền trời của ảnh phong cảnh (ảnh nằm
            ở .gq-home phủ toàn trang, .gq-scene trong suốt — xem
            home-gq.css). Hàng nút tắt nằm NGOÀI scene, chồng lên mép
            dưới hero. */}
        <div className="gq-scene">
        {/* ─────────── HEADER ─────────── */}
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

            {/* <div className="gq-age" title={`${heroName || "Bé"} · ${kidSettings.age} tuổi · ${ageBandLabel(kidSettings.age)}`}>
              <span className="gq-age__num">{kidSettings.age}</span>
              <span className="gq-age__txt">
                <span className="gq-age__lbl">{heroName || "Bé"}</span>
                <span className="gq-age__sub">{kidSettings.age} tuổi · {ageBandLabel(kidSettings.age)}</span>
              </span>
            </div> */}

            {/* Tìm kiếm đưa lên header (Nguyên 22/12) — bản dưới hero chỉ
                còn hiện ở mobile, nơi header desktop bị ẩn. */}
            <div className="gq-searchbar gq-searchbar--head">
              <label className="gq-search">
                <Search className="w-5 h-5" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm trò chơi… (ví dụ: toán, mê cung, xếp hình)"
                  aria-label="Tìm trò chơi"
                />
                {query && (
                  <button type="button" className="gq-search__x" onClick={() => setQuery("")} aria-label="Xoá tìm kiếm">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </label>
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
                <button className="gq-wallet" onClick={() => goTo("/my-coins")} aria-label={`Xu: ${userCoins}`} title="Xu của bé">
                  <span className="gq-wallet__ico gq-wallet__ico--coin" aria-hidden="true"><Coins className="w-4 h-4" /></span>
                  <span className="gq-wallet__val">{!walletLoaded ? "…" : shortCount(userCoins)}</span>
                </button>
                <button className="gq-wallet" onClick={() => goTo("/store")} aria-label={`Sao: ${userStars} — mở cửa hàng sao`} title="Cửa hàng sao — đổi coin ⇄ sao">
                  <span className="gq-wallet__ico gq-wallet__ico--star" aria-hidden="true"><Star className="w-4 h-4" fill="currentColor" /></span>
                  <span className="gq-wallet__val">{!walletLoaded ? "…" : shortCount(userStars)}</span>
                </button>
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
          
        {/* ─────────── HERO CHÀO BÉ ─────────── */}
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
              {games === null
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
              <button className="gq-play gq-play--learn" onClick={() => goTo("/lessons")}>
                <span className="gq-play__ico" aria-hidden="true"><BookOpen className="w-6 h-6" /></span>
                <span className="gq-play__lbl">Bài học</span>
                <span className="gq-play__chev" aria-hidden="true"><ChevronRight className="w-5 h-5" /></span>
              </button>
            ) : (
              <button className="gq-play gq-play--learn" onClick={onUserLogin}>
                <span className="gq-play__ico" aria-hidden="true"><LogIn className="w-6 h-6" /></span>
                <span className="gq-play__lbl">Đăng nhập</span>
                <span className="gq-play__chev" aria-hidden="true"><ChevronRight className="w-5 h-5" /></span>
              </button>
            )}
            <button className="gq-play gq-play--code" onClick={() => setShowCodeModal(true)}>
              <span className="gq-play__ico" aria-hidden="true"><Ticket className="w-6 h-6" /></span>
              <span className="gq-play__lbl">Nhập mã</span>
              <span className="gq-play__chev" aria-hidden="true"><ChevronRight className="w-5 h-5" /></span>
            </button>
            <button className="gq-play gq-play--go" onClick={handleRandomPlay}>
              <span className="gq-play__ico" aria-hidden="true"><Play className="w-6 h-6" fill="currentColor" /></span>
              <span className="gq-play__lbl">Chơi ngay</span>
            </button>
          </div>
          {/* Nhân vật của chính bé (body theo bộ đồ đã lưu) đứng cạnh
              bong bóng chào — chỉ hiện khi đã đăng nhập. */}
          <HomeCharacter userAuth={userAuth} celebrateKey={charCelebrate} />
        </section>

        {/* ─────────── BANNER CÀI APP ─────────── */}
        {/* {pwaVisible && (
          <div className="gq-pwa">
            <button className="gq-pwa__x" onClick={closePwaBanner} aria-label="Đóng"><X className="w-4 h-4" /></button>
            <p className="gq-pwa__t">Có app Lớp Học Vui cho điện thoại</p>
            <p className="gq-pwa__s">Tải về để bé chơi mượt hơn trên điện thoại và máy tính bảng.</p>
            <div className="gq-pwa__row">
              <button className="gq-store" onClick={() => setPushMessage("Trên iPhone: dùng Safari → Chia sẻ → Thêm vào Màn hình chính")}>
                <small>↓ Tải trên</small><b>App Store</b>
              </button>
              <button className="gq-store" onClick={() => setPushMessage("Trên Android: dùng Chrome → ⋮ → Thêm vào Màn hình chính")}>
                <small>↓ Tải trên</small><b>Google Play</b>
              </button>
            </div>
          </div>
        )} */}
        {pushMessage && (
          <p className="text-xs text-center bg-white rounded-2xl py-2 px-3 shadow mb-3">{pushMessage}</p>
        )}

        </div>{/* hết .gq-scene */}

        {/* Banner trang chủ do admin tự đổi ở trang Cài đặt (ảnh/tiêu đề/
            link) — tự ẩn khi admin tắt hoặc chưa cấu hình. Một bản dùng
            chung: desktop nằm dưới hero, mobile nằm dưới lưới chức năng
            nhanh (scene/hero ẩn ở mobile). */}
        <SiteBanner className="mb-4" />

        {/* ─────────── ĐIỂM DANH MỖI NGÀY — LÊN ĐẦU HOME ───────────
            Nguyên 16/12: hiện nổi bật trên cùng ngay dưới banner/header
            + hero, trước hàng nút tắt, để bé thấy trạng thái hôm nay,
            chuỗi ngày và nút điểm danh/nhận quà ngay khi vào. Chỉ học
            sinh; bản mobile nằm đầu .gq-mhome, bản này ẩn ở ≤820px. */}
        {userAuth?.user?.role === "student" && (
          <CheckinCard state={checkinState} onCheckedIn={handleCheckedInCheer} className="gq-checkin--desktop gq-checkin--top" />
        )}

        {/* ─────────── Ô TÌM KIẾM GAME ───────────
            Nằm ngay dưới hero/lời chào (sau hàng nút tắt). Khối này
            không thuộc .gq-scene/.gq-mhome nên hiện ở cả desktop lẫn
            mobile; gõ từ khoá thì section kết quả hiện ngay bên dưới,
            xoá từ khoá là trang chủ trở lại như cũ. */}
        <div className="gq-searchbar gq-searchbar--below">
          <label className="gq-search">
            <Search className="w-5 h-5" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm trò chơi… (ví dụ: toán, mê cung, xếp hình)"
              aria-label="Tìm trò chơi"
            />
            {query && (
              <button type="button" className="gq-search__x" onClick={() => setQuery("")} aria-label="Xoá tìm kiếm">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
        </div>

        {/* ─────────── KẾT QUẢ TÌM KIẾM ─────────── */}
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
              <div className="gq-grid gq-board">
                {searchResults.map(({ key, ...card }) => (
                  <HomeGameCard key={key} {...card} />
                ))}
              </div>
            )}
          </section>
        )}

         {/* ─────────── MÔN HỌC ─────────── */}
        {subjectCards.length > 0 && (
          <section className="gq-sect" id="subjects-section">
            <HomeSectionHead icon={<BookOpen className="w-5 h-5 text-violet-600" />} title="Môn học" count={subjectCards.length} sub="Chọn một môn để xem các trò chơi của môn đó" onSeeAll={() => goTo("/categories")} />
            <div className="gq-grid gq-board">
              {subjectCards.map(({ name, count, meta }) => (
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

        {/* ─────────── CHƠI TIẾP ───────────
            Chỉ hiện khi đã đăng nhập và ghép được ít nhất một game còn
            trong thư viện từ tiến độ chơi gần đây (continueCards). */}
        {continueCards.length > 0 && (
          <section className="gq-sect">
            <HomeSectionHead
              icon={<History className="w-5 h-5" />}
              title="Chơi tiếp"
              sub="Những trò bé vừa chơi — bấm vào để chơi tiếp ngay"
            />
            <HomeRail dataRail="continue">
              {continueCards.map(({ key, ...card }) => (
                <HomeGameCard key={key} {...card} />
              ))}
            </HomeRail>
          </section>
        )}

        {/* ─────────── SỰ KIỆN THEO MÙA ───────────
            Ngay dưới khối điểm danh, chỉ hiện khi có sự kiện đang chạy
            thuộc phạm vi của bé (component tự ẩn khi không có). Bản
            mobile nằm trong .gq-mhome; bản này ẩn ở ≤820px (CSS). */}
        <SeasonalEventBlock userAuth={userAuth} className="gq-event--desktop" seedViews={homeSeed(homeData?.events)} seedPlantTypes={homeSeed(homeData?.plantTypes)} />

        {/* ─────────── HÔM NAY CỦA BÉ ─────────── */}
        <section className="gq-sect">
          <HomeSectionHead
            icon={<Star className="w-5 h-5" fill="currentColor" />}
            title="Hôm nay của bé"
            sub="Học xen chơi · đổi mới ngày"
            onSeeAll={() => goTo("/categories")}
          />

          {/* error xét TRƯỚC games===null: tải lỗi thì games vẫn null, để
              games trước là ErrorState không bao giờ hiện (quay vòng mãi). */}
          {error ? (
            <ErrorState title="Không tải được danh sách" subtitle={error} onRetry={loadGames} />
          ) : games === null ? (
            <Loader label="Đang tải trò chơi..." />
          ) : todayGames.length === 0 ? (
            <EmptyState icon={<PartyPopper className="w-10 h-10 text-gray-400" />} title="Chưa có trò chơi nào" subtitle="Thầy cô thêm game vào nhé!" />
          ) : (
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
              {todayGames.slice(2).map(({ key, ...card }) => (
                <HomeGameCard key={key} {...card} />
              ))}
            </HomeRail>
          )}
        </section>

        {/* ─────────── SỐ & TOÁN (nền xanh lá) ─────────── */}
        {mathGames.length > 0 && (
          <section className="gq-sect gq-sect--green" id="math-section">
            <HomeSectionHead icon={<Calculator className="w-5 h-5 text-emerald-600" />} title="Số & toán" count={mathGames.length} sub="Học số · tập đếm · so sánh · chia đều · đồng hồ · công trừ" onSeeAll={() => goTo("/categories")} />
            <HomeRail dataRail="math">
              {mathGames.map(({ key, ...card }) => <HomeGameCard key={key} {...card} />)}
            </HomeRail>
          </section>
        )}

        {/* ─────────── GAME NHẬP VAI TRƯỜNG HỌC — BANNER LỚN ───────────
            Nguyên chốt 07/12: đưa mục này LÊN TRƯỚC Game thư giãn và hiển
            thị BỰ như banner mẫu (banner ngang full chiều ngang, tiêu đề
            lớn, nút Vào trường ngay) thay cho thẻ nhỏ trong rail trước đây. */}
        <section className="gq-sect" id="rpg-section">
          <HomeSectionHead icon={<School className="w-5 h-5 text-emerald-600" />} title="Game nhập vai trường học" sub="Khám phá trường · học từng lớp · làm bài thi" onSeeAll={() => goTo("/categories")} />
          <button type="button" className="gq-rpg-banner" onClick={schoolRpgCard.play} aria-label="Vào chơi game nhập vai Trường Vui Vẻ">
            {schoolRpgCard.thumb && (
              <img className="gq-rpg-banner__img" src={schoolRpgCard.thumb} alt="" aria-hidden="true" loading="lazy" decoding="async"
                onError={(e) => { e.currentTarget.style.display = "none"; }} />
            )}
            <span className="gq-rpg-banner__shade" aria-hidden="true" />
            <span className="gq-rpg-banner__body">
              <span className="gq-rpg-banner__badge">🏫 Nhập vai · Khám phá trường học</span>
              <span className="gq-rpg-banner__title">Trường Vui Vẻ</span>
              <span className="gq-rpg-banner__sub">Vào vai học sinh, dạo quanh sân trường, lên cầu thang vào từng lớp, học bài và làm bài thi cùng bạn bè!</span>
            </span>
            <span className="gq-rpg-banner__cta">Vào trường ngay →</span>
          </button>
        </section>

        {/* ─────────── TRUYỆN TƯƠNG TÁC — MỤC RIÊNG ───────────
            Nguyên chốt 21/12: tách hẳn khỏi Game thư giãn, mục riêng
            như Game nhập vai/Truyện trinh thám nhưng kiểu khác: banner
            tím + bìa 4 truyện, bấm mở hộp chọn truyện. */}
        <section className="gq-sect" id="story-section">
          <HomeSectionHead icon={<BookOpen className="w-5 h-5 text-purple-600" />} title="Truyện tương tác" count={STORY_GAMES.length} sub="Đọc truyện · lựa chọn của bé quyết định kết thúc" />
          <button type="button" className="gq-rpg-banner" style={{ background: "linear-gradient(120deg,#4c1d95,#7c3aed 55%,#a855f7)" }} onClick={() => setStoryPickerOpen(true)} aria-label="Mở hộp chọn truyện tương tác">
            <span className="gq-rpg-banner__shade" aria-hidden="true" />
            <span className="gq-rpg-banner__body">
              <span className="gq-rpg-banner__badge">📖 5 truyện · chọn truyện để đọc</span>
              <span className="gq-rpg-banner__title">Truyện Tương Tác</span>
              <span className="gq-rpg-banner__sub">Tin nhắn 23:59 · Mưa Phố Cổ · Mưa Phố Cổ 2 · Vụ Án Trang Viên Kuroda — mỗi lựa chọn mở ra một kết thúc khác!</span>
            </span>
            <span className="gq-rpg-banner__cta" style={{ color: "#4c1d95" }}>Chọn truyện →</span>
          </button>
        </section>

        {/* ─────────── 2. GAME THƯ GIÃN (OFFLINE) ─────────── */}
        <section className="gq-sect" id="offline-section">
          <HomeSectionHead icon={<Gamepad2 className="w-5 h-5 text-violet-500" />} title="Game thư giãn" count={offlineDisplayCards.length} sub={showAllOffline ? "Chơi không cần mạng · tiến độ lưu trên máy" : `Xem trước ${PREVIEW_GAMES} game · chơi không cần mạng`} onSeeAll={() => goTo("/categories")} />
          <HomeRail dataRail="offline">
            {(showAllOffline ? offlineDisplayCards : offlineDisplayCards.slice(0, PREVIEW_GAMES)).map(({ key, ...card }) => <HomeGameCard key={key} {...card} />)}
          </HomeRail>
          {offlineDisplayCards.length > PREVIEW_GAMES && (
            <div className="flex justify-center mt-3">
              <button onClick={() => setShowAllOffline((v) => !v)} className="gq-more">
                {showAllOffline ? "Thu gọn ▲" : `Xem tất cả ${offlineDisplayCards.length} game thư giãn ▼`}
              </button>
            </div>
          )}
        </section>

        <StoryCollectionPicker open={storyPickerOpen} onClose={() => setStoryPickerOpen(false)} />

        {/* ─────────── 1. GAME HỌC TẬP (API) ─────────── */}
        <section className="gq-sect" id="games-section">
          <HomeSectionHead
            icon={<BookOpen className="w-5 h-5 text-sky-600" />}
            title="Game học tập"
            count={subjectFilter ? learningGames.length : visibleGames.length}
            sub={subjectFilter
              ? <>Đang xem môn <b>{subjectFilter}</b> · <button onClick={() => setSubjectFilter(null)} className="underline font-bold">Bỏ lọc</button></>
              : showAllGames ? "Đồng bộ điểm & tiến trình khi có mạng" : `Xem trước ${PREVIEW_GAMES} game · lưu kết quả lên máy chủ`}
            onSeeAll={() => goTo("/categories")}
          />

          {/* Trạng thái tải/lỗi/rỗng giống hệt khu "Hôm nay của bé" — trước
              đây khu này để bảng trắng trong lúc tải và im lặng khi lỗi. */}
          {error ? (
            <ErrorState title="Không tải được danh sách" subtitle={error} onRetry={loadGames} />
          ) : games === null ? (
            <Loader label="Đang tải trò chơi..." />
          ) : visibleGames.length === 0 && !subjectFilter ? (
            <EmptyState icon={<PartyPopper className="w-10 h-10 text-gray-400" />} title="Chưa có trò chơi nào" subtitle="Thầy cô thêm game vào nhé!" />
          ) : (
          <div className="gq-grid gq-board">
            {learningGames.map(({ game, index }) => {
              const t = templates.find((x) => x._id === (typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid));
              const subject = subjectLabel(game.subject);
              const meta = metaForSubject(subject);
              const tint = tintFor(game.name || String(index));
              return (
                <HomeGameCard
                  key={game._id || game.id || index}
                  name={game.name}
                  icon={t?.icon}
                  thumb={gameThumbnail("", game.name) || t?.thumbnail || gameThumbnail(t?.slug || t?.id || t?._id, game.name)}
                  tint={tint}
                  badge={meta.kind === "learn" ? "Học" : "Chơi"}
                  mode={gamePlayMode(game, t)}
                  age={meta.age}
                  play={() => onSelectGame(game)}
                />
              );
            })}
          </div>
          )}

          {subjectFilter && learningGames.length === 0 && (
            <p className="text-sm text-slate-500 px-1 py-3">Chưa có trò chơi nào thuộc môn này.</p>
          )}

          {!subjectFilter && visibleGames.length > PREVIEW_GAMES && (
            <div className="flex justify-center mt-3">
              <button onClick={() => setShowAllGames((v) => !v)} className="gq-more">
                {showAllGames ? "Thu gọn ▲" : `Xem tất cả ${visibleGames.length} game ▼`}
              </button>
            </div>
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

      {/* ─────────── BOTTOM NAV (mobile) — component dùng chung với trang
          Danh mục; trang chủ truyền handleNavClick sẵn có nên hành vi
          (cuộn section, huy hiệu tin nhắn…) giữ nguyên 100%. ─────────── */}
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
        className="fixed bottom-[204px] right-4 lg:bottom-[138px] lg:right-6 z-40 w-12 h-12 rounded-full bg-[#ffd45e] text-[#6b4a00] shadow-lg flex items-center justify-center hover:opacity-90 transition"
      >
        <Heart className="w-5 h-5" fill="currentColor" aria-hidden="true" />
      </button>
      <Suspense fallback={null}><SupportRequestWidget userAuth={userAuth} onRequireLogin={onUserLogin} /></Suspense>
      <Suspense fallback={null}><AiChatWidget title="AI Bạn Học" /></Suspense>

      {/* ─────────── SHEET MENU ⚙️ ─────────── */}
      {menuOpen && (
        <div className="gq-sheet gq-menu-root" role="dialog" aria-label="Menu" onMouseEnter={cancelMenuClose} onMouseLeave={scheduleMenuClose}>
            <div className="gq-sheet__head">
              <div>
                <span className="gq-sheet__t">Menu</span>
                {userAuth?.user && (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                    {walletLoaded
                      ? <>{userAuth.user.name} · Lv {lv.level} · <Star className="w-3 h-3 text-amber-400" /> {userStars}</>
                      : <>{userAuth.user.name} · Đang tải số dư…</>}
                  </span>
                )}
              </div>
              <div className="gq-sheet__head-actions">
                {/* Thông báo ở một góc riêng nhỏ (Nguyên 20/12 tối): chuông
                    cạnh nút đóng kèm badge chưa đọc, bấm mở panel nhỏ ngay
                    dưới đầu Menu — không chiếm khối lớn dưới lưới nữa. */}
                {userAuth?.user && (
                  <button
                    type="button"
                    className={`gq-sheet__iconbtn${menuNotifOpen ? " gq-sheet__iconbtn--on" : ""}`}
                    onClick={() => { setMenuNotifOpen((v) => !v); loadNotifications(); }}
                    aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"}
                    aria-expanded={menuNotifOpen}
                    title="Thông báo"
                  >
                    <Bell className="w-5 h-5" aria-hidden="true" />
                    {unreadCount > 0 && <span className="gq-sheet__iconbtn-n">{unreadCount > 99 ? "99+" : unreadCount}</span>}
                  </button>
                )}
                <button type="button" onClick={() => setMenuOpen(false)} className="gq-sheet__iconbtn" aria-label="Đóng"><X className="w-5 h-5" /></button>
              </div>
            </div>
            <div className="gq-sheet__body">
              {menuNotifOpen && userAuth?.user && (
                <section className="gq-menu-notifs" aria-label="Thông báo">
                  <div className="gq-menu-notifs__head">
                    <span className="gq-menu-notifs__t">Thông báo{unreadCount > 0 ? ` · ${unreadCount} chưa đọc` : ""}</span>
                    {unreadCount > 0 && (
                      <button type="button" className="gq-menu-notifs__all" onClick={markAllMenuNotifsRead}>Đọc hết</button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="gq-menu-notifs__empty">Chưa có thông báo nào.</p>
                  ) : (
                    <div className="gq-menu-notifs__list">
                      {notifications.slice(0, 8).map((n) => (
                        <button key={n.id} type="button" className={`gq-menu-notif${n.read ? "" : " gq-menu-notif--unread"}`} onClick={() => openMenuNotif(n)}>
                          <span className="gq-menu-notif__dot" aria-hidden="true" />
                          <span className="gq-menu-notif__txt">
                            <span className="gq-menu-notif__title">{n.title || "Thông báo"}</span>
                            {(n.message || n.body) && <span className="gq-menu-notif__body">{n.message || n.body}</span>}
                          </span>
                          <span className="gq-menu-notif__time">{fmtNotifTime(n)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}
              {/* Khám phá — TOÀN BỘ điểm đến điều hướng. Hàng tab ngang trên
                  header đã bỏ (2026-11-09) nên danh sách này là nơi giữ mọi
                  mục của hàng tab cũ + popover "Thêm": không mất điểm đến
                  nào khi dọn header. Mọi mục đều vào hẳn một trang riêng
                  (Nguyên 20/12 tối: không cuộn xuống section ở home nữa). */}
              <div className="gq-menu-groups">
                {sheetGroups.map((group) => (
                  <section key={group.key} className={`gq-menu-group gq-menu-group--${group.key}`} aria-label={group.label}>
                    <p className="gq-menu-group__t">
                      <span className="gq-menu-group__dot" style={{ background: group.color }} aria-hidden="true" />
                      {group.label}
                    </p>
                    <div className="gq-menu-grid">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const [tintBg, tintFg] = MENU_TINTS[item.key] || ["#EEF3FC", "#475569"];
                        return (
                          <button
                            key={item.key}
                            onClick={() => handleNavClick(item)}
                            className="gq-menu-item"
                          >
                            <span className="gq-menu-item__ico" style={{ background: tintBg, color: tintFg }}>
                              <Icon className="gq-menu-item__svg" strokeWidth={2.1} aria-hidden="true" />
                              {item.badge && pendingTaskCount > 0 && (
                                <span className="gq-menu-item__badge">{pendingTaskCount}</span>
                              )}
                              {item.key === "chat" && chatUnread > 0 && (
                                <span className="gq-menu-item__badge">{chatUnread > 99 ? "99+" : chatUnread}</span>
                              )}
                            </span>
                            <span className="gq-menu-item__label">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
              <div className="gq-sheet__sep" />

              {/* Hàng tiện ích đồng bộ cùng hệ button với lưới trên
                  (Nguyên 20/12 tối): Admin Dashboard / thông báo đẩy /
                  xóa cache / tài khoản đều là ô cùng chiều cao, icon trong
                  ô pastel, nhãn căn giữa — không còn khối tiêu đề lớn
                  THÔNG BÁO ĐẨY / CÀI ĐẶT chiếm chỗ dưới lưới. */}
              <div className="gq-menu-utils">
                {(userAuth?.user?.role === "admin" || userAuth?.user?.role === "teacher") && (
                  <button type="button" onClick={() => goTo("/dashboard")} className="gq-menu-util gq-menu-util--admin">
                    <span className="gq-menu-util__ico" style={{ background: "#E0E7FF", color: "#4338CA" }}><GraduationCap className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" /></span>
                    <span className="gq-menu-util__label">Admin Dashboard</span>
                  </button>
                )}
                {userAuth?.user && (
                  <button type="button" onClick={handleEnablePush} disabled={testingPush} className="gq-menu-util">
                    <span className="gq-menu-util__ico" style={{ background: "#FFEDD5", color: "#EA580C" }}><Bell className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" /></span>
                    <span className="gq-menu-util__label">{testingPush ? "Đang bật..." : pushStatus.permission === "granted" ? "Đã bật thông báo đẩy" : "Bật thông báo đẩy"}</span>
                  </button>
                )}
                {userAuth?.user && pushStatus.permission === "granted" && (
                  <>
                    <button type="button" onClick={handleTestPush} disabled={testingPush} className="gq-menu-util">
                      <span className="gq-menu-util__ico" style={{ background: "#DBEAFE", color: "#2563EB" }}><Send className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" /></span>
                      <span className="gq-menu-util__label">{testingPush ? "Đang gửi..." : "Gửi thử thông báo"}</span>
                    </button>
                    <button type="button" onClick={handleResetDevices} disabled={testingPush} className="gq-menu-util">
                      <span className="gq-menu-util__ico" style={{ background: "#FFE4E6", color: "#E11D48" }}><IconTrash className="gq-menu-util__svg" aria-hidden="true" /></span>
                      <span className="gq-menu-util__label">Reset thiết bị</span>
                    </button>
                  </>
                )}
                <button type="button" onClick={handleResetCache} disabled={resettingCache} className="gq-menu-util">
                  <span className="gq-menu-util__ico" style={{ background: "#CCFBF1", color: "#0F766E" }}><RefreshCw className={`gq-menu-util__svg ${resettingCache ? "animate-spin" : ""}`} strokeWidth={2.1} aria-hidden="true" /></span>
                  <span className="gq-menu-util__label">{resettingCache ? "Đang xóa cache..." : "Xóa cache"}</span>
                </button>
                {userAuth?.user ? (
                  <button type="button" onClick={() => { onUserLogout(); setMenuOpen(false); }} className="gq-menu-util gq-menu-util--danger">
                    <span className="gq-menu-util__ico" style={{ background: "#FFE4E6", color: "#E11D48" }}><IconLogout className="gq-menu-util__svg" aria-hidden="true" /></span>
                    <span className="gq-menu-util__label">Đăng xuất</span>
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => { setMenuOpen(false); onUserLogin(); }} className="gq-menu-util">
                      <span className="gq-menu-util__ico" style={{ background: "#DBEAFE", color: "#2563EB" }}><KeyRound className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" /></span>
                      <span className="gq-menu-util__label">Đăng nhập</span>
                    </button>
                    <button type="button" onClick={() => { setMenuOpen(false); onUserRegister(); }} className="gq-menu-util">
                      <span className="gq-menu-util__ico" style={{ background: "#FEF9C3", color: "#A16207" }}><Sparkles className="gq-menu-util__svg" strokeWidth={2.1} aria-hidden="true" /></span>
                      <span className="gq-menu-util__label">Đăng ký</span>
                    </button>
                  </>
                )}
              </div>
              {(pushMessage || cacheMsg) && (
                <p className="gq-menu-utils__msg">{pushMessage || cacheMsg}</p>
              )}
            </div>
        </div>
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

/* ═══════════════════════ COMPONENT PHỤ ═══════════════════════ */

/** Thẻ game RIÊNG cho trang chủ theo ảnh mẫu mới: ảnh bìa chữ nhật bo
 *  tròn tỉ lệ 4/3 phủ kín (cover), nhãn loại ở góc trái trên vùng ảnh,
 *  tên 2 dòng + pill tuổi ở dưới. Dùng cho MỌI section của trang chủ
 *  (trang Danh mục vẫn dùng GqGameCard dùng chung như cũ).
 *  Màu nhãn theo loại: "Học" xanh dương, "Mới" cam đỏ, "Offline" cam hổ
 *  phách, còn lại tím. Thiếu ảnh bìa thì nền tint + icon/chữ cái đầu tên
 *  game. `ariaLabel` ghi đè nhãn mặc định "Chơi {name}" (thẻ Môn học
 *  không phải game để "chơi"). */
function HomeGameCard({ icon, name, tint, badge, age, note, thumb, play, ariaLabel, mode }) {
  const [thumbBroken, setThumbBroken] = useState(false);
  return (
    <button
      onClick={play}
      aria-label={ariaLabel || `Chơi ${name}`}
      title={name}
      className="gq-hcard"
    >
      <span className="gq-hcard__media" style={{ backgroundColor: tint }} aria-hidden="true">
        {thumb && !thumbBroken ? (
          <img src={thumb} alt="" loading="lazy" decoding="async" onError={() => setThumbBroken(true)} />
        ) : (
          <span className="gq-hcard__glyph">{icon || String(name || " ").trim().charAt(0).toUpperCase()}</span>
        )}
        {badge && (
          <span className={`gq-hcard__badge gq-hcard__badge--${badge === "Mới" ? "new" : badge === "Học" ? "learn" : badge === "Offline" ? "offline" : "play"}`}>
            {badge}
          </span>
        )}
      </span>
      <span className="gq-hcard__name">{name}</span>
      {(age || mode) && (
        <span className="gq-hcard__pills">
          {age && <span className="gq-hcard__age">{age}</span>}
          {mode && <span className={`gq-hcard__mode gq-hcard__mode--${mode}`}>{GAME_MODE_LABEL[mode]}</span>}
        </span>
      )}
      {note && <span className="gq-hcard__note">{note}</span>}
    </button>
  );
}

/** Đầu mục DÙNG CHUNG cho mọi section của trang chủ, theo diện mạo của
 *  section "Hôm nay của bé": biển gỗ (gradient nâu, nghiêng −1deg) với
 *  huy hiệu tròn vàng ở mép trái chứa `icon` của section, `count` (nếu
 *  có) thành pill đỏ nhỏ ngay trên biển, `sub` nằm dưới biển, pill
 *  "Xem tất cả" ở mép phải khi có `onSeeAll`. `sub` nhận cả JSX (khu
 *  Game học tập có nút "Bỏ lọc" trong dòng mô tả). */
function HomeSectionHead({ icon, title, count, sub, onSeeAll }) {
  return (
    <div className="gq-todayhead">
      <div className="gq-todayhead__left">
        <div className="gq-woodsign">
          <span className="gq-woodsign__badge" aria-hidden="true">{icon}</span>
          <h2 className="gq-woodsign__t">{title}</h2>
          {count != null && <span className="gq-woodsign__n">{count}</span>}
        </div>
        {sub && <p className="gq-todayhead__sub">{sub}</p>}
      </div>
      {onSeeAll && (
        <button className="gq-seeall" onClick={onSeeAll}>
          Xem tất cả
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Rail cuộn ngang DÙNG CHUNG cho các section dạng dải của trang chủ:
 *  khung board + nút prev/next tròn ở hai mép, cuộn ~80% bề rộng đang
 *  thấy mỗi lần bấm. Chỉ hiện nút trên thiết bị có hover (màn cảm ứng
 *  vuốt trực tiếp) — ẩn bằng CSS ở khối .gq-railnav. `dataRail` giữ
 *  nguyên giá trị cũ của từng section vì cơ chế nhớ vị trí cuộn
 *  (writeScrollMemo) đọc theo thuộc tính data-rail. */
function HomeRail({ dataRail, children }) {
  const railRef = useRef(null);
  const scrollRail = (dir) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div className="gq-railwrap">
      <button className="gq-railnav gq-railnav--prev" onClick={() => scrollRail(-1)} aria-label="Cuộn danh sách sang trái">
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
      </button>
      <div className="gq-rail gq-board" data-rail={dataRail} ref={railRef}>
        {children}
      </div>
      <button className="gq-railnav gq-railnav--next" onClick={() => scrollRail(1)} aria-label="Cuộn danh sách sang phải">
        <ChevronRight className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );
}

/* Ô game dùng chung GqGameCard (src/components/GqGameCard.jsx) nay chỉ
   còn trang Danh mục dùng — trang chủ đã chuyển hẳn sang HomeGameCard. */

/**
 * Confetti — dải hoạ tiết ôm lấy phần đầu trang (đằng sau header).
 *
 * Vị trí tính theo PIXEL trong khung cao cố định (xem `.gq-confetti`), không
 * tính theo % của chiều cao trang — nếu tính theo % thì trang bị kéo dài và
 * sinh thanh cuộn thứ hai. Danh sách vị trí cố định để không nhảy mỗi lần render.
 */
function Confetti() {
  const bits = useMemo(() => {
    const marks = ["★", "♥", "●", "★", "♥", "★", "●", "♥"];
    const colors = ["#ffd45e", "#ff8a8a", "#7fd18a", "#8fb8ff", "#ffb3d1", "#c8a6ff"];
    const H = 200; // khớp height của .gq-confetti
    return Array.from({ length: 34 }, (_, i) => {
      const n = hashString(`confetti-${i}`);
      return {
        left: `${(n % 970) / 10}%`,
        top: `${(n % (H - 24)) + 4}px`,
        size: 9 + (n % 15),
        color: colors[n % colors.length],
        char: marks[n % marks.length],
        op: 0.3 + ((n % 5) / 10),
      };
    });
  }, []);

  return (
    <div className="gq-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: b.left,
            top: b.top,
            fontSize: b.size,
            color: b.color,
            opacity: b.op,
            lineHeight: 1,
          }}
        >
          {b.char}
        </span>
      ))}
    </div>
  );
}

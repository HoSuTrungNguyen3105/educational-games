import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { useRoute, navigate } from "./lib/router.js";
import { useToast } from "./lib/hooks.js";
import { Loader } from "./components/ui";
import { useUserAuthStore } from "./stores/userAuth.store.js";
import { canAccessDashboard, hasUserPermission } from "./config/roles.js";
import { useSocketManager } from "./hooks/useSocketManager.js";
import { useScrollLock } from "./hooks/useScrollLock.js";
import { useGameLoader } from "./hooks/useGameLoader.js";
import RouteShell from "./components/RouteShell.jsx";
import PlayGate from "./components/PlayGate.jsx";
import HomeScreen from "./screens/HomeScreen.jsx";
import NoAccessPage from "./pages/NoAccessPage.jsx";
import OnboardingScreen from "./pages/OnboardingScreen.jsx";
import { useKidSettings, completeOnboarding } from "./lib/kidSettings.js";
import { ageCodeForGrade } from "./lib/ageCodes.js";
import { startKidProfileSync } from "./lib/kidProfileSync.js";
import PageLoading from "./components/PageLoading.jsx";
import PWAInstallPrompt from "./components/PWAInstallPrompt.jsx";
import MaintenanceBanner from "./components/MaintenanceBanner.jsx";
import ServerWakeBanner from "./components/ServerWakeBanner.jsx";
import AppErrorBoundary from "./components/AppErrorBoundary.jsx";
import { scheduleChunkReloadMarkCleanup } from "./lib/chunkRecovery.js";
import { GameVersionProvider } from "./components/GameVersionProvider.jsx";
import { loadSiteConfig } from "./lib/siteConfig.js";
import LearningPlatformWithAITutor from "./components/LearningPlatformWithAITutor.jsx";

const USERNAME_SAFE = "abcdefghijklmnopqrstuvwxyz0123456789";
const PASSWORD_SAFE = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function randomString(length, alphabet) {
  const out = [];
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) out.push(alphabet[buf[i] % alphabet.length]);
    return out.join("");
  }
  for (let i = 0; i < length; i++) out.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
  return out.join("");
}

function usernameFromName(name) {
  const base = String(name || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 14) || "hocsinh";
  return `${base}_${randomString(6, USERNAME_SAFE)}`;
}

function randomPassword() {
  return randomString(10, PASSWORD_SAFE);
}

/* Lớp phủ đăng nhập/đăng ký: hiện ĐÈ lên màn hình hiện tại thay vì thay thế
 * nó. Trước đây renderScreen trả về màn hình đăng nhập thay cho route đang
 * mở → trang chủ bị unmount, mất vị trí cuộn + bộ lọc, số liệu nạp lại từ
 * đầu (chớp "Xu: 0, Sao: 0"). Nay màn hình nền giữ nguyên trạng thái: đóng
 * lớp phủ — hoặc đăng nhập xong — là quay lại đúng chỗ cũ, không tải lại.
 * Chuẩn lớp phủ như các modal khác của app: khoá cuộn nền, bấm ra ngoài
 * hoặc ESC để đóng. z-[80] nằm dưới Toast (z-[100]). */
function AuthOverlay({ onClose, children }) {
  useScrollLock();
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[80] overflow-y-auto bg-[#16233c]/50 backdrop-blur-[2px]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {children}
    </div>
  );
}

// Lazy-loaded Pages / Screens
const TeacherApp = lazy(() => import("./pages/teacher/TeacherApp.jsx"));
const StudentApp = lazy(() => import("./pages/student/StudentApp.jsx"));
const InventoryPage = lazy(() => import("./pages/user/InventoryPage.jsx"));
const StorePage = lazy(() => import("./pages/user/StorePage.jsx"));
const LeaderboardPage = lazy(() => import("./pages/user/LeaderboardPage.jsx"));
const AchievementsPage = lazy(() => import("./pages/user/AchievementsPage.jsx"));
const WrongAnswersPage = lazy(() => import("./pages/user/WrongAnswersPage.jsx"));
const LearningPathPage = lazy(() => import("./pages/user/LearningPathPage.jsx"));
const RemindersPage = lazy(() => import("./pages/user/RemindersPage.jsx"));
const AiLearningAnalysisPage = lazy(() => import("./pages/user/AiLearningAnalysisPage.jsx"));
const AiTutorPage = lazy(() => import("./pages/user/AiTutorPage.jsx"));
const PortfolioPage = lazy(() => import("./pages/user/PortfolioPage.jsx"));
const KidDashboard = lazy(() => import("./pages/user/KidDashboard.jsx"));
const FindFriendsScreen = lazy(() => import("./pages/user/FindFriendsScreen.jsx"));
const DailyTasksPage = lazy(() => import("./pages/user/DailyTasksPage.jsx"));
const GardenPage = lazy(() => import("./pages/user/GardenPage.jsx"));
const ParentPage = lazy(() => import("./pages/user/ParentPage.jsx"));
const SchedulePage = lazy(() => import("./pages/user/SchedulePage.jsx"));
const SpinWheel = lazy(() => import("./pages/user/SpinWheel.jsx"));
const ConversationListScreen = lazy(() => import("./pages/user/ConversationListScreen.jsx"));
const AssignmentJoin = lazy(() => import("./pages/user/AssignmentJoin.jsx"));
const JoinCodePage = lazy(() => import("./pages/JoinCodePage.jsx"));
const AssignmentTake = lazy(() => import("./pages/user/AssignmentTake.jsx"));
const LoginScreen = lazy(() => import("./pages/LoginScreen.jsx"));
const UserLoginScreen = lazy(() => import("./pages/user/UserLoginScreen.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage.jsx"));
const UserRegisterScreen = lazy(() => import("./pages/user/UserRegisterScreen.jsx"));
const CategoryPage = lazy(() => import("./pages/CategoryPage.jsx"));
const IntroPage = lazy(() => import("./pages/IntroPage.jsx"));
const LessonListPage = lazy(() => import("./pages/user/LessonListPage.jsx"));
const LessonPlayPage = lazy(() => import("./pages/user/LessonPlayPage.jsx"));
const QuestionSetListPage = lazy(() => import("./pages/user/QuestionSetListPage.jsx"));
const StudentEventsPage = lazy(() => import("./pages/user/StudentEventsPage.jsx"));
const QuestionSetPracticePage = lazy(() => import("./pages/user/QuestionSetPracticePage.jsx"));
// English B1 (src/englishB1) — phân hệ tự chứa, tiến độ lưu local
const EnglishB1Dashboard = lazy(() => import("./englishB1/pages/EnglishB1Dashboard.jsx"));
const EnglishB1VocabularyPage = lazy(() => import("./englishB1/pages/VocabularyPage.jsx"));
const EnglishB1GrammarPage = lazy(() => import("./englishB1/pages/GrammarPage.jsx"));
const EnglishB1ListeningPage = lazy(() => import("./englishB1/pages/ListeningPage.jsx"));
const EnglishB1ReadingPage = lazy(() => import("./englishB1/pages/ReadingPage.jsx"));
const EnglishB1WritingPage = lazy(() => import("./englishB1/pages/WritingPage.jsx"));
const EnglishB1SpeakingPage = lazy(() => import("./englishB1/pages/SpeakingPage.jsx"));
const EnglishB1ExamListPage = lazy(() => import("./englishB1/pages/ExamListPage.jsx"));
const EnglishB1ExamTakingPage = lazy(() => import("./englishB1/pages/ExamTakingPage.jsx"));
const EnglishB1ExamResultPage = lazy(() => import("./englishB1/pages/ExamResultPage.jsx"));
const EnglishB1ProgressPage = lazy(() => import("./englishB1/pages/ProgressPage.jsx"));
const MathAdventurePage = lazy(() => import("./pages/MathAdventurePage.jsx"));
const SchoolMissionPage = lazy(() => import("./pages/SchoolMissionPage.jsx"));
const OfflineGamePage = lazy(() => import("./pages/OfflineGamePage.jsx"));
const BirthdayPage = lazy(() => import("./pages/BirthdayPage.jsx"));
const NotesPage = lazy(() => import("./pages/NotesPage.jsx"));
const TuyenDungPage = lazy(() => import("./pages/TuyenDungPage.jsx"));
const PetPage = lazy(() => import("./pages/PetPage.jsx"));
const PetWardrobePage = lazy(() => import("./pages/user/PetWardrobePage.jsx"));
const AttendancePage = lazy(() => import("./pages/AttendancePage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

function App() {
  const route = useRoute();
  const [toast, showToast] = useToast();

  const { user, token, login, register, logout, init } = useUserAuthStore();
  const [showUserLogin, setShowUserLogin] = useState(false);
  const [showUserRegister, setShowUserRegister] = useState(false);
  const kidSettings = useKidSettings();

  useEffect(() => { init(); }, [init]);

  /* App chạy ổn định thì xoá dấu tự-tải-lại-vì-chunk-lỗi (xem
   * lib/chunkRecovery.js) để lần khôi phục sau luôn còn nguyên 1 lượt. */
  useEffect(() => { scheduleChunkReloadMarkCleanup(); }, []);

  /* Tên trang / logo / favicon / banner bảo trì admin cài ở trang Cài đặt —
   * tải một lúc ngay khi mở app (đọc /api/public-config, không cần đăng nhập). */
  useEffect(() => { loadSiteConfig(); }, []);

  /* Lớp + giới tính đổi ở màn chào hay Cài đặt thì tự đẩy lên hồ sơ tài khoản. */
  useEffect(() => { startKidProfileSync(); }, []);

  useSocketManager(!!user);

  const { playGame, loadingGame, selectGame, coopSession } = useGameLoader(route);

  const handleLogin = async (identifier, password, portal) => {
    const u = await login(identifier, password, portal);
    setShowUserLogin(false);
    setShowUserRegister(false);
    return u;
  };

  const skipOnboarding =
    typeof window !== "undefined" &&
    (new URLSearchParams(window.location.search).has("skipOnboarding") ||
      // Mở link mời coop khi chưa đăng nhập: vào thẳng trang game để
      // đăng nhập rồi tự join phòng, không chặn bởi onboarding.
      /[?&]coop=[A-Za-z0-9]{4,10}/.test(window.location.hash || "") ||
      // Quét mã QR lớp/phụ huynh: vào thẳng trang dùng mã.
      (window.location.hash || "").startsWith("#/join-code/"));
  const needOnboarding = !user && !kidSettings.onboarded && !skipOnboarding;

  const handleRegister = async (data) => {
    const u = await register(data);
    setShowUserLogin(false);
    setShowUserRegister(false);
    return u;
  };

  const handleOnboardingComplete = async ({ name, grade, gender }) => {
    const displayName = String(name || "").trim();
    const password = randomPassword();
    let lastError = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const u = await register({
          username: usernameFromName(displayName),
          password,
          generatedPassword: password,
          name: displayName,
          // Server chỉ nhận mã tuổi + giới tính — avatar vẽ theo giới tính này
          // nên bé gái không còn bị mặc định thành bé trai.
          ageCode: ageCodeForGrade(grade),
          gender: gender || null,
        });
        completeOnboarding({ name: displayName, grade, gender });
        setShowUserLogin(false);
        setShowUserRegister(false);
        return u;
      } catch (err) {
        lastError = err;
        const message = err?.message || "";
        if (!/tồn tại|đã được sử dụng/i.test(message)) throw err;
      }
    }
    throw lastError;
  };

  const handleLogout = async () => {
    // Chốt vai TRƯỚC khi xoá phiên: đăng xuất xong về đúng cổng đăng
    // nhập của vai đó (phụ huynh → /parent/login, quản trị/giáo viên
    // → /admin-login, học sinh → trang chủ).
    const role = user?.role;
    await logout();
    setShowUserLogin(false);
    setShowUserRegister(false);
    if (role === "parent") navigate("/parent/login");
    else if (canAccessDashboard(role)) navigate("/admin-login");
    else navigate("/");
  };

  /* `userAuth` phải là một object ÔN ĐỊNH. Nhiều trang (Profile, SpinWheel,
   * FindFriends, StudentApp, HtmlGameLoader) đặt nó làm dep của useEffect để
   * gọi `/auth/me`; nếu mỗi lần App render đều tạo object mới thì các hiệu ứng
   * đó chạy lại liên tục — một lần setKidSettings là đủ tạo vòng lặp
   * render → gọi /me → setKidSettings → … */
  const userAuth = useMemo(() => (user ? { user } : null), [user]);

  /* Phụ huynh đăng nhập xong về thẳng Góc phụ huynh (trang landing theo
   * landingpage_home.html) thay vì trang chủ của học sinh. Chỉ chuyển khi
   * đang ở trang chủ — link mời /play/<id> và game offline /offline/<id>
   * vẫn mở thẳng như thường. */
  useEffect(() => {
    if (user?.role === "parent" && route.name === "home") navigate("/parent");
  }, [user, route.name]);

  /* Đã đăng nhập quản trị/giáo viên mà vào lại trang đăng nhập quản trị
   * thì đi thẳng dashboard. */
  useEffect(() => {
    if (user && canAccessDashboard(user.role) && route.name === "login-admin") navigate("/dashboard");
  }, [user, route.name]);

  /* Đã đăng nhập phụ huynh mà vào lại trang đăng nhập phụ huynh
   * (/parent/login) thì đi thẳng khu quản lí /parent. */
  useEffect(() => {
    if (user?.role === "parent" && route.name === "parent-login") navigate("/parent");
  }, [user, route.name]);

  const renderStudent = () => {
    if (loadingGame) {
      return (
        <div className="min-h-screen bg-paper flex items-center justify-center">
          <Loader label="Đang mở trò chơi..." />
        </div>
      );
    }
    return (
      <PlayGate user={user}>
      <StudentApp
        initialGame={playGame}
        coopSession={coopSession}
        onExit={() => navigate("/")}
        showToast={showToast}
        toast={toast}
        userAuth={userAuth}
        onUserLogin={() => setShowUserLogin(true)}
        onUserLogout={handleLogout}
      />
      </PlayGate>
    );
  };

  // /daily-tasks và /missions dùng chung một trang Nhiệm vụ.
  const renderDailyTasks = () => (
    <RouteShell toast={toast} showBack={false}>
      <DailyTasksPage userAuth={userAuth} onBack={() => navigate("/")} />
    </RouteShell>
  );

  const routeMap = {
    student: renderStudent,
    "student-join": renderStudent,
    chat: () => (
      <RouteShell toast={toast} fullHeight showBack={false}>
        <ConversationListScreen userAuth={userAuth} onLogout={handleLogout} />
      </RouteShell>
    ),
    // Trang Hồ sơ cũ (/profile) đã GỘP vào trang Bé — render cùng component
    // để link "Hồ sơ" ở trang chủ, BottomNav và Attendance không chết.
    profile: () => (
      <RouteShell toast={toast} showBack={false}>
        <KidDashboard
          userAuth={userAuth}
          onLogout={handleLogout}
          onUserLogin={() => setShowUserLogin(true)}
          showToast={showToast}
          onSelectGame={selectGame}
        />
      </RouteShell>
    ),
    "kid-dashboard": () => (
      <RouteShell toast={toast} showBack={false}>
        <KidDashboard
          userAuth={userAuth}
          onLogout={handleLogout}
          onUserLogin={() => setShowUserLogin(true)}
          showToast={showToast}
          onSelectGame={selectGame}
        />
      </RouteShell>
    ),
    "find-friends": () => (
      <RouteShell toast={toast} showBack={false}>
        <FindFriendsScreen userAuth={userAuth} />
      </RouteShell>
    ),
    parent: () => (
      <RouteShell toast={toast} showBack={false}>
        <ParentPage userAuth={userAuth} onLogin={handleLogin} onLogout={handleLogout} showToast={showToast} section={route.params?.section} />
      </RouteShell>
    ),
    "parent-login": () => (
      <RouteShell toast={toast} showBack={false}>
        <ParentPage userAuth={userAuth} onLogin={handleLogin} onLogout={handleLogout} showToast={showToast} />
      </RouteShell>
    ),
    "reset-password": () => <ResetPasswordPage />,
    "login-admin": () => (
      <LoginScreen onBack={() => navigate("/")} onLogin={handleLogin} showToast={showToast} />
    ),
    "daily-tasks": renderDailyTasks,
    missions: renderDailyTasks,
    garden: () => (
      <RouteShell toast={toast} showBack={false}>
        <GardenPage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      </RouteShell>
    ),
    "spin-wheel": () => (
      <RouteShell toast={toast} showBack={false}>
        <SpinWheel userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      </RouteShell>
    ),
    inventory: () => (
      <RouteShell toast={toast} showBack={false}>
        <InventoryPage userAuth={userAuth} onBack={() => navigate("/")} />
      </RouteShell>
    ),
    store: () => (
      <RouteShell toast={toast} showBack={false}>
        <StorePage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      </RouteShell>
    ),
    leaderboard: () => (
      <RouteShell toast={toast} showBack={false}>
        <LeaderboardPage userAuth={userAuth} onBack={() => navigate("/")} />
      </RouteShell>
    ),
    achievements: () => (
      <RouteShell toast={toast} showBack={false}>
        <AchievementsPage userAuth={userAuth} onBack={() => navigate("/")} />
      </RouteShell>
    ),
    "wrong-answers": () => (
      <RouteShell toast={toast} showBack={false}>
        <WrongAnswersPage userAuth={userAuth} onBack={() => navigate("/")} />
      </RouteShell>
    ),
    "learning-path": () => (
      <RouteShell toast={toast} showBack={false}>
        <LearningPathPage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      </RouteShell>
    ),
    reminders: () => (
      <RouteShell toast={toast} showBack={false}>
        <RemindersPage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      </RouteShell>
    ),
    schedule: () => (
      <RouteShell toast={toast} showBack={false}>
        <SchedulePage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    // Trang phân tích học tập bằng AI — yêu cầu đăng nhập vì AI Service xác thực token.
    "ai-learning": () => {
      if (!userAuth) {
        // Trang của học sinh → đăng nhập qua cổng học sinh ở trang chủ.
        return (
          <RouteShell toast={toast} showBack={false}>
            <div className="max-w-md mx-auto px-4 py-16 text-center">
              <h2 className="font-display text-2xl text-ink mb-2">Đăng nhập để xem phân tích học tập</h2>
              <p className="text-sm text-[#8A7C63] mb-5">Trang này dành cho học sinh đã đăng nhập.</p>
              <button onClick={() => setShowUserLogin(true)} className="px-5 py-2.5 rounded-full bg-teal text-white font-semibold">
                Đăng nhập học sinh
              </button>
            </div>
          </RouteShell>
        );
      }
      return (
        <RouteShell toast={toast} showBack={false}>
          <AiLearningAnalysisPage />
        </RouteShell>
      );
    },
    // AI Gia Sư: trang chat riêng toàn màn hình (sidebar lịch sử theo
    // tài khoản) — tự có header/nút về trang chủ nên không bọc RouteShell.
    "ai-tutor": () => (
      <AiTutorPage userAuth={userAuth} onUserLogin={() => setShowUserLogin(true)} />
    ),
    // Portfolio của bé + comment (mục 8) — trang học sinh thường trong
    // RouteShell; studentId chỉ có khi phụ huynh/giáo viên mở của một bé.
    portfolio: () => (
      <RouteShell toast={toast} showBack={false}>
        <PortfolioPage
          userAuth={userAuth}
          studentId={route.params?.studentId}
          onUserLogin={() => setShowUserLogin(true)}
          showToast={showToast}
        />
      </RouteShell>
    ),
    "assignment-join": () => <AssignmentJoin userAuth={userAuth} />,
    // Quét mã QR lớp/phụ huynh (mục 9) — không qua onboarding, trang tự
    // hướng đăng nhập đúng cổng rồi xác nhận dùng mã.
    "join-code": () => (
      <JoinCodePage
        code={route.params?.code}
        userAuth={userAuth}
        onUserLogin={() => setShowUserLogin(true)}
        showToast={showToast}
      />
    ),
    "assignment-take": () => <AssignmentTake code={route.params?.code} />,
    "LearningPlatformWithAITutor":() => <LearningPlatformWithAITutor />,
    // Bài học AI Studio (đợt 3): danh sách trong RouteShell như các trang
    // học sinh khác; trang học dùng LessonPlayer toàn màn hình (tự có
    // header + nút Đóng) nên không bọc RouteShell để tránh hai thanh đầu.
    // Trang Danh mục: duyệt môn → chủ đề → game, chơi qua selectGame
    // dùng chung với trang chủ. showBack={false} theo yêu cầu của Nguyên
    // (2026-11-09): bỏ nút "← Về trang chủ" của RouteShell ở đầu trang.
    // Route độc lập truyền showHomeLink để CategoryPage tự hiện nút về
    // trang chủ RIÊNG trên desktop (BottomNav ẩn từ breakpoint lg nên
    // desktop không còn đường về nào khác); mobile giữ nguyên không nút.
    intro: () => (
      <RouteShell toast={toast} showBack={false}>
        <IntroPage userAuth={userAuth} onUserLogin={() => setShowUserLogin(true)} />
      </RouteShell>
    ),
    categories: () => (
      <RouteShell toast={toast} showBack={false}>
        <CategoryPage onSelectGame={selectGame} userAuth={userAuth} showHomeLink />
      </RouteShell>
    ),
    lessons: () => (
      <RouteShell toast={toast} showBack={false}>
        <LessonListPage userAuth={userAuth} onBack={() => navigate("/")} />
      </RouteShell>
    ),
    "lesson-play": () => (
      <LessonPlayPage lessonId={route.params?.lessonId} userAuth={userAuth} showToast={showToast} />
    ),
    // Bộ đề luyện tập: danh sách thẻ combo trong RouteShell như Bài học;
    // trang luyện tập tự có header riêng (giống AssignmentTake) nên không bọc.
    "question-sets": () => (
      <RouteShell toast={toast} showBack={false}>
        <QuestionSetListPage userAuth={userAuth} onBack={() => navigate("/")} />
      </RouteShell>
    ),
    "question-set-practice": () => (
      <QuestionSetPracticePage setId={route.params?.setId} userAuth={userAuth} />
    ),
    // Sự kiện theo mùa phía học sinh (Đợt 3): danh sách sự kiện đang chạy
    // thuộc phạm vi của bé + chi tiết một sự kiện (tiến độ + xếp hạng).
    events: () => (
      <RouteShell toast={toast} showBack={false}>
        <StudentEventsPage userAuth={userAuth} onUserLogin={() => setShowUserLogin(true)} />
      </RouteShell>
    ),
    "event-detail": () => (
      <RouteShell toast={toast} showBack={false}>
        <StudentEventsPage userAuth={userAuth} eventId={route.params?.eventId} onUserLogin={() => setShowUserLogin(true)} />
      </RouteShell>
    ),
    // English B1: mọi trang tự render EnglishB1Shell (có header + tab riêng)
    // nên bọc RouteShell showBack={false} như Bài học/Danh mục; làm bài thi
    // và kết quả nhận examId từ route params (README englishB1 §2).
    "english-b1": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1Dashboard userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-vocabulary": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1VocabularyPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-grammar": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1GrammarPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-listening": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1ListeningPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-reading": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1ReadingPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-writing": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1WritingPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-speaking": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1SpeakingPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-exams": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1ExamListPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-exam": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1ExamTakingPage examId={route.params?.examId} userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-exam-result": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1ExamResultPage examId={route.params?.examId} userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "english-b1-progress": () => (
      <RouteShell toast={toast} showBack={false}>
        <EnglishB1ProgressPage userAuth={userAuth} showToast={showToast} />
      </RouteShell>
    ),
    "math-adventure": () => <MathAdventurePage />,
    "school-mission": () => <SchoolMissionPage />,
    pet: () => <PetPage />,
    "pet-wardrobe": () => <PetWardrobePage />,
    attendance: () => <AttendancePage userAuth={userAuth} />,
    // Game offline thư giãn — mỗi game 1 file HTML riêng
    "offline-game": () => (<PlayGate user={user}><OfflineGamePage gameId={route.params?.gameId} userAuth={userAuth} /></PlayGate>),
    // Trang sinh nhật riêng toàn màn hình (không RouteShell) — nội dung HTML
    // lấy từ API /pages, hiển thị tràn màn hình như các trang trình diễn khác.
    birthday: () => <BirthdayPage userAuth={userAuth} showToast={showToast} />,
    // Trang Sổ ghi chú toàn màn hình (không RouteShell) — nội dung HTML
    // tĩnh từ public/soghichu.html, render qua iframe srcDoc như BirthdayPage.
    "ghi-chu": () => <NotesPage />,
    "tuyen-dung": () => hasUserPermission(userAuth?.user, "tuyen-dung")
      ? <TuyenDungPage />
      : (
        <RouteShell toast={toast} showBack={false}>
          <NotFoundPage />
        </RouteShell>
      ),
    // Route không tồn tại (router.js trả "not-found") — trang 404 thân thiện
    "not-found": () => (
      <RouteShell toast={toast} showBack={false}>
        <NotFoundPage />
      </RouteShell>
    ),
  };

  const renderScreen = () => {
    // Onboarding KHÔNG thay thế màn hình ở đây — nó là TRANG RIÊNG toàn màn
    // hình render ở return chính của App (xem dưới) khi `needOnboarding`,
    // thay cho toàn bộ nội dung chính (từ 2026-11-05, bỏ dạng modal PR #19).

    // Đăng nhập/đăng ký KHÔNG còn thay thế màn hình ở đây nữa — chúng render
    // dạng lớp phủ ở return chính của App (xem AuthOverlay) để màn hình nền
    // không bị unmount.

    if (route.name.startsWith("admin-")) {
      if (!user) {
        return <LoginScreen onBack={() => navigate("/")} onLogin={handleLogin} showToast={showToast} />;
      }
      if (!canAccessDashboard(user.role)) {
        // Đã đăng nhập nhưng vai trò không vào được khu quản trị
        // (học sinh/phụ huynh mở link #/dashboard/...): báo rõ không có
        // quyền + nút về đúng cổng, thay vì âm thầm hiện trang chủ
        // trong khi URL vẫn là dashboard như trước.
        return (
          <NoAccessPage
            user={user}
            onLogoutAdmin={async () => { await logout(); navigate("/admin-login"); }}
          />
        );
      }
      return (
        <TeacherApp
          user={user}
          route={route}
          onExit={() => navigate("/")}
          onLogout={handleLogout}
          showToast={showToast}
          toast={toast}
        />
      );
    }

    const renderTarget = routeMap[route.name];
    if (renderTarget) {
      return renderTarget();
    }

    return (
      <HomeScreen
        onSelectGame={selectGame}
        userAuth={userAuth}
        onUserLogin={() => setShowUserLogin(true)}
        onUserRegister={() => setShowUserRegister(true)}
        onUserLogout={handleLogout}
      />
    );
  };

  return (
    <GameVersionProvider>
      {/* Lưới đỡ toàn app: chunk lazy tải lỗi → tự tải lại 1 lần hoặc
          hiện màn hình lỗi thân thiện, không bao giờ trắng trang (xem
          components/AppErrorBoundary.jsx + lib/chunkRecovery.js).
          resetKey theo route để lỗi ở một trang không khoá cả phiên. */}
      <AppErrorBoundary resetKey={route.name}>
      <MaintenanceBanner />
      {/* Thanh tiến trình ngang khi máy chủ (Render free) đang thức giấc
          lúc mở app — cố định trên đỉnh, không chặn thao tác. */}
      <ServerWakeBanner />
      {needOnboarding && !user ? (
        /* Onboarding là TRANG RIÊNG toàn màn hình (carousel giới thiệu +
         * wizard từng bước) thay cho nội dung chính khi khách chưa onboard —
         * từ 2026-11-05 bỏ dạng modal lớp phủ của PR #19 theo yêu cầu của
         * Nguyên. Điều kiện hiện (`needOnboarding`, xét thêm `!user` cho
         * khớp điều kiện render cũ) giữ nguyên; lớp phủ đăng nhập bên dưới
         * vẫn mở đè lên được từ nút "Đã có tài khoản" của onboarding. */
        <OnboardingScreen
          onComplete={handleOnboardingComplete}
          onLogin={() => setShowUserLogin(true)}
        />
      ) : (
        <Suspense fallback={<PageLoading />}>
          {renderScreen()}
        </Suspense>
      )}
      {showUserLogin && (
        <AuthOverlay onClose={() => setShowUserLogin(false)}>
          {/* Suspense riêng: hai màn hình này lazy-load và nằm NGOÀI Suspense
              chính — thiếu boundary là React treo khi chunk đang tải. */}
          <Suspense fallback={null}>
            <UserLoginScreen
              onBack={() => setShowUserLogin(false)}
              onLogin={handleLogin}
              onGoRegister={() => { setShowUserLogin(false); setShowUserRegister(true); }}
              showToast={showToast}
            />
          </Suspense>
        </AuthOverlay>
      )}
      {showUserRegister && (
        <AuthOverlay onClose={() => setShowUserRegister(false)}>
          <Suspense fallback={null}>
            <UserRegisterScreen
              onBack={() => setShowUserRegister(false)}
              onRegistered={handleRegister}
              onGoLogin={() => { setShowUserRegister(false); setShowUserLogin(true); }}
              showToast={showToast}
            />
          </Suspense>
        </AuthOverlay>
      )}
      {/* Popup cài PWA chỉ hiện trên trang chủ học sinh; onboarding,
          lớp phủ đăng nhập/đăng ký và mọi route khác đều không hiện. */}
      <PWAInstallPrompt
        enabled={
          route.name === "home" &&
          !(needOnboarding && !user) &&
          !showUserLogin &&
          !showUserRegister &&
          user?.role !== "parent"
        }
      />
      </AppErrorBoundary>
    </GameVersionProvider>
  );
}

export default App;

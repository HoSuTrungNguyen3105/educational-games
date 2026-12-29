import { useState, useEffect, useMemo, Suspense } from "react";
import { useShallow } from "zustand/react/shallow";
import { useRoute, navigate } from "./lib/router.js";
import { useUserAuthStore } from "./stores/userAuth.store.js";
import { useToastStore } from "./stores/toast.store.js";
import { canAccessDashboard } from "./config/roles.js";
import { useSocketManager } from "./hooks/useSocketManager.js";
import { useGameLoader } from "./hooks/useGameLoader.js";
import AuthOverlay from "./components/AuthOverlay.jsx";
import HomeScreen from "./screens/HomeScreen.jsx";
import NoAccessPage from "./pages/NoAccessPage.jsx";
import OnboardingScreen from "./pages/OnboardingScreen.jsx";
import { useKidSettings, completeOnboarding } from "./lib/kidSettings.js";
import { ageCodeForGrade } from "./lib/ageCodes.js";
import { startKidProfileSync } from "./lib/kidProfileSync.js";
import { usernameFromName, randomPassword } from "./lib/autoAccount.js";
import PageLoading from "./components/PageLoading.jsx";
import PWAInstallPrompt from "./components/PWAInstallPrompt.jsx";
import MaintenanceBanner from "./components/MaintenanceBanner.jsx";
import ServerWakeBanner from "./components/ServerWakeBanner.jsx";
import AppErrorBoundary from "./components/AppErrorBoundary.jsx";
import { scheduleChunkReloadMarkCleanup } from "./lib/chunkRecovery.js";
import { GameVersionProvider } from "./components/GameVersionProvider.jsx";
import { loadSiteConfig } from "./lib/siteConfig.js";
import { createRouteMap, TeacherApp, LoginScreen, UserLoginScreen, UserRegisterScreen } from "./routes.jsx";

/* App chỉ lo phiên đăng nhập, onboarding, lớp phủ đăng nhập/đăng ký và
 * chuyển hướng theo vai trò. Bảng route + lazy import nằm ở routes.jsx,
 * lớp phủ ở components/AuthOverlay.jsx, sinh tài khoản tự động ở
 * lib/autoAccount.js. */

function App() {
  const route = useRoute();
  // showToast lấy từ toast store (hàm ổn định): App không giữ state toast
  // nên có thông báo mới cũng không render lại App/trang đang mở.
  const showToast = useToastStore((s) => s.showToast);

  // Chỉ lấy đúng field App dùng (useShallow): store đổi field khác
  // (isLoading/error/token…) không làm App render lại.
  const { user, login, register, logout, init } = useUserAuthStore(useShallow((s) => ({
    user: s.user, login: s.login, register: s.register, logout: s.logout, init: s.init,
  })));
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
        />
      );
    }

    const routeMap = createRouteMap({
      route, user, userAuth, showToast, handleLogin, handleLogout,
      selectGame, playGame, loadingGame, coopSession, setShowUserLogin,
    });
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

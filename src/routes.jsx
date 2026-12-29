import { lazy } from "react";
import { navigate } from "./lib/router.js";
import { Loader } from "./components/ui";
import RouteShell from "./components/RouteShell.jsx";
import PlayGate from "./components/PlayGate.jsx";
import { hasUserPermission } from "./config/roles.js";

/* Bảng route + lazy import tách khỏi App.jsx: App chỉ lo phiên đăng nhập,
 * onboarding và lớp phủ; route nào render trang nào nằm hết ở đây.
 * Tên route, điều kiện phân quyền và props từng trang giữ nguyên như cũ. */

// Lazy-loaded Pages / Screens
export const TeacherApp = lazy(() => import("./pages/teacher/TeacherApp.jsx"));
export const StudentApp = lazy(() => import("./pages/student/StudentApp.jsx"));
export const InventoryPage = lazy(() => import("./pages/user/InventoryPage.jsx"));
export const StorePage = lazy(() => import("./pages/user/StorePage.jsx"));
export const LeaderboardPage = lazy(() => import("./pages/user/LeaderboardPage.jsx"));
export const AchievementsPage = lazy(() => import("./pages/user/AchievementsPage.jsx"));
export const WrongAnswersPage = lazy(() => import("./pages/user/WrongAnswersPage.jsx"));
export const LearningPathPage = lazy(() => import("./pages/user/LearningPathPage.jsx"));
export const RemindersPage = lazy(() => import("./pages/user/RemindersPage.jsx"));
export const AiLearningAnalysisPage = lazy(() => import("./pages/user/AiLearningAnalysisPage.jsx"));
export const AiTutorPage = lazy(() => import("./pages/user/AiTutorPage.jsx"));
export const PortfolioPage = lazy(() => import("./pages/user/PortfolioPage.jsx"));
export const KidDashboard = lazy(() => import("./pages/user/KidDashboard.jsx"));
export const FindFriendsScreen = lazy(() => import("./pages/user/FindFriendsScreen.jsx"));
export const DailyTasksPage = lazy(() => import("./pages/user/DailyTasksPage.jsx"));
export const GardenPage = lazy(() => import("./pages/user/GardenPage.jsx"));
export const ParentPage = lazy(() => import("./pages/user/ParentPage.jsx"));
export const SchedulePage = lazy(() => import("./pages/user/SchedulePage.jsx"));
export const SpinWheel = lazy(() => import("./pages/user/SpinWheel.jsx"));
export const ConversationListScreen = lazy(() => import("./pages/user/ConversationListScreen.jsx"));
export const AssignmentJoin = lazy(() => import("./pages/user/AssignmentJoin.jsx"));
export const JoinCodePage = lazy(() => import("./pages/JoinCodePage.jsx"));
export const AssignmentTake = lazy(() => import("./pages/user/AssignmentTake.jsx"));
export const LoginScreen = lazy(() => import("./pages/LoginScreen.jsx"));
export const UserLoginScreen = lazy(() => import("./pages/user/UserLoginScreen.jsx"));
export const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage.jsx"));
export const UserRegisterScreen = lazy(() => import("./pages/user/UserRegisterScreen.jsx"));
export const CategoryPage = lazy(() => import("./pages/CategoryPage.jsx"));
export const IntroPage = lazy(() => import("./pages/IntroPage.jsx"));
export const LessonListPage = lazy(() => import("./pages/user/LessonListPage.jsx"));
export const LessonPlayPage = lazy(() => import("./pages/user/LessonPlayPage.jsx"));
export const QuestionSetListPage = lazy(() => import("./pages/user/QuestionSetListPage.jsx"));
export const StudentEventsPage = lazy(() => import("./pages/user/StudentEventsPage.jsx"));
export const QuestionSetPracticePage = lazy(() => import("./pages/user/QuestionSetPracticePage.jsx"));
// English B1 (src/englishB1) — phân hệ tự chứa, tiến độ lưu local
export const EnglishB1Dashboard = lazy(() => import("./englishB1/pages/EnglishB1Dashboard.jsx"));
export const EnglishB1VocabularyPage = lazy(() => import("./englishB1/pages/VocabularyPage.jsx"));
export const EnglishB1GrammarPage = lazy(() => import("./englishB1/pages/GrammarPage.jsx"));
export const EnglishB1ListeningPage = lazy(() => import("./englishB1/pages/ListeningPage.jsx"));
export const EnglishB1ReadingPage = lazy(() => import("./englishB1/pages/ReadingPage.jsx"));
export const EnglishB1WritingPage = lazy(() => import("./englishB1/pages/WritingPage.jsx"));
export const EnglishB1SpeakingPage = lazy(() => import("./englishB1/pages/SpeakingPage.jsx"));
export const EnglishB1ExamListPage = lazy(() => import("./englishB1/pages/ExamListPage.jsx"));
export const EnglishB1ExamTakingPage = lazy(() => import("./englishB1/pages/ExamTakingPage.jsx"));
export const EnglishB1ExamResultPage = lazy(() => import("./englishB1/pages/ExamResultPage.jsx"));
export const EnglishB1ProgressPage = lazy(() => import("./englishB1/pages/ProgressPage.jsx"));
export const MathAdventurePage = lazy(() => import("./pages/MathAdventurePage.jsx"));
export const SchoolMissionPage = lazy(() => import("./pages/SchoolMissionPage.jsx"));
export const OfflineGamePage = lazy(() => import("./pages/OfflineGamePage.jsx"));
export const BirthdayPage = lazy(() => import("./pages/BirthdayPage.jsx"));
export const NotesPage = lazy(() => import("./pages/NotesPage.jsx"));
export const TuyenDungPage = lazy(() => import("./pages/TuyenDungPage.jsx"));
export const PetPage = lazy(() => import("./pages/PetPage.jsx"));
export const PetWardrobePage = lazy(() => import("./pages/user/PetWardrobePage.jsx"));
export const AttendancePage = lazy(() => import("./pages/AttendancePage.jsx"));
export const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));
// Trước đây import tĩnh duy nhất còn lại — nay lazy như các trang khác để
// chunk của nó không nằm trong bundle đầu.
export const LearningPlatformWithAITutor = lazy(() => import("./components/LearningPlatformWithAITutor.jsx"));

/* Bọc trang học sinh trong RouteShell (không nút quay lại — các trang tự có
 * header riêng). Route cần props khác (chat: fullHeight) truyền qua tham số
 * thứ hai để giữ đúng bố cục cũ. Toast do RouteShell tự lấy từ toast store
 * nên App không render lại mỗi khi có thông báo. */
const shell = (page, shellProps) => (
  <RouteShell showBack={false} {...shellProps}>
    {page}
  </RouteShell>
);

export function createRouteMap(ctx) {
  const {
    route, user, userAuth, showToast, handleLogin, handleLogout,
    selectGame, playGame, loadingGame, coopSession, setShowUserLogin,
  } = ctx;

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
        userAuth={userAuth}
        onUserLogin={() => setShowUserLogin(true)}
        onUserLogout={handleLogout}
      />
      </PlayGate>
    );
  };

  // /daily-tasks và /missions dùng chung một trang Nhiệm vụ.
  const renderDailyTasks = () => (
    shell(
      <DailyTasksPage userAuth={userAuth} onBack={() => navigate("/")} />
    )
  );

  const renderKidDashboard = () => shell(
        <KidDashboard
          userAuth={userAuth}
          onLogout={handleLogout}
          onUserLogin={() => setShowUserLogin(true)}
          showToast={showToast}
          onSelectGame={selectGame}
        />
  );

  return {
    student: renderStudent,
    "student-join": renderStudent,
    chat: () => (
      shell(<ConversationListScreen userAuth={userAuth} onLogout={handleLogout} />, { fullHeight: true })
    ),
    // Trang Hồ sơ cũ (/profile) đã GỘP vào trang Bé — hai route render cùng
    // một hàm để link "Hồ sơ" ở trang chủ, BottomNav và Attendance không chết.
    profile: renderKidDashboard,
    "kid-dashboard": renderKidDashboard,
    "find-friends": () => (
      shell(
        <FindFriendsScreen userAuth={userAuth} />
      )
    ),
    parent: () => (
      shell(
        <ParentPage userAuth={userAuth} onLogin={handleLogin} onLogout={handleLogout} showToast={showToast} section={route.params?.section} />
      )
    ),
    "parent-login": () => (
      shell(
        <ParentPage userAuth={userAuth} onLogin={handleLogin} onLogout={handleLogout} showToast={showToast} />
      )
    ),
    "reset-password": () => <ResetPasswordPage />,
    "login-admin": () => (
      <LoginScreen onBack={() => navigate("/")} onLogin={handleLogin} showToast={showToast} />
    ),
    "daily-tasks": renderDailyTasks,
    missions: renderDailyTasks,
    garden: () => (
      shell(
        <GardenPage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      )
    ),
    "spin-wheel": () => (
      shell(
        <SpinWheel userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      )
    ),
    inventory: () => (
      shell(
        <InventoryPage userAuth={userAuth} onBack={() => navigate("/")} />
      )
    ),
    store: () => (
      shell(
        <StorePage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      )
    ),
    leaderboard: () => (
      shell(
        <LeaderboardPage userAuth={userAuth} onBack={() => navigate("/")} />
      )
    ),
    achievements: () => (
      shell(
        <AchievementsPage userAuth={userAuth} onBack={() => navigate("/")} />
      )
    ),
    "wrong-answers": () => (
      shell(
        <WrongAnswersPage userAuth={userAuth} onBack={() => navigate("/")} />
      )
    ),
    "learning-path": () => (
      shell(
        <LearningPathPage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      )
    ),
    reminders: () => (
      shell(
        <RemindersPage userAuth={userAuth} onBack={() => navigate("/")} showToast={showToast} />
      )
    ),
    schedule: () => (
      shell(
        <SchedulePage userAuth={userAuth} showToast={showToast} />
      )
    ),
    // Trang phân tích học tập bằng AI — yêu cầu đăng nhập vì AI Service xác thực token.
    "ai-learning": () => {
      if (!userAuth) {
        // Trang của học sinh → đăng nhập qua cổng học sinh ở trang chủ.
        return (
          shell(
            <div className="max-w-md mx-auto px-4 py-16 text-center">
              <h2 className="font-display text-2xl text-ink mb-2">Đăng nhập để xem phân tích học tập</h2>
              <p className="text-sm text-[#8A7C63] mb-5">Trang này dành cho học sinh đã đăng nhập.</p>
              <button onClick={() => setShowUserLogin(true)} className="px-5 py-2.5 rounded-full bg-teal text-white font-semibold">
                Đăng nhập học sinh
              </button>
            </div>
          )
        );
      }
      return (
        shell(
          <AiLearningAnalysisPage />
        )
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
      shell(
        <PortfolioPage
          userAuth={userAuth}
          studentId={route.params?.studentId}
          onUserLogin={() => setShowUserLogin(true)}
          showToast={showToast}
        />
      )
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
      shell(
        <IntroPage userAuth={userAuth} onUserLogin={() => setShowUserLogin(true)} />
      )
    ),
    categories: () => (
      shell(
        <CategoryPage onSelectGame={selectGame} userAuth={userAuth} showHomeLink />
      )
    ),
    lessons: () => (
      shell(
        <LessonListPage userAuth={userAuth} onBack={() => navigate("/")} />
      )
    ),
    "lesson-play": () => (
      <LessonPlayPage lessonId={route.params?.lessonId} userAuth={userAuth} showToast={showToast} />
    ),
    // Bộ đề luyện tập: danh sách thẻ combo trong RouteShell như Bài học;
    // trang luyện tập tự có header riêng (giống AssignmentTake) nên không bọc.
    "question-sets": () => (
      shell(
        <QuestionSetListPage userAuth={userAuth} onBack={() => navigate("/")} />
      )
    ),
    "question-set-practice": () => (
      <QuestionSetPracticePage setId={route.params?.setId} userAuth={userAuth} />
    ),
    // Sự kiện theo mùa phía học sinh (Đợt 3): danh sách sự kiện đang chạy
    // thuộc phạm vi của bé + chi tiết một sự kiện (tiến độ + xếp hạng).
    events: () => (
      shell(
        <StudentEventsPage userAuth={userAuth} onUserLogin={() => setShowUserLogin(true)} />
      )
    ),
    "event-detail": () => (
      shell(
        <StudentEventsPage userAuth={userAuth} eventId={route.params?.eventId} onUserLogin={() => setShowUserLogin(true)} />
      )
    ),
    // English B1: mọi trang tự render EnglishB1Shell (có header + tab riêng)
    // nên bọc RouteShell showBack={false} như Bài học/Danh mục; làm bài thi
    // và kết quả nhận examId từ route params (README englishB1 §2).
    "english-b1": () => (
      shell(
        <EnglishB1Dashboard userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-vocabulary": () => (
      shell(
        <EnglishB1VocabularyPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-grammar": () => (
      shell(
        <EnglishB1GrammarPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-listening": () => (
      shell(
        <EnglishB1ListeningPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-reading": () => (
      shell(
        <EnglishB1ReadingPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-writing": () => (
      shell(
        <EnglishB1WritingPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-speaking": () => (
      shell(
        <EnglishB1SpeakingPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-exams": () => (
      shell(
        <EnglishB1ExamListPage userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-exam": () => (
      shell(
        <EnglishB1ExamTakingPage examId={route.params?.examId} userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-exam-result": () => (
      shell(
        <EnglishB1ExamResultPage examId={route.params?.examId} userAuth={userAuth} showToast={showToast} />
      )
    ),
    "english-b1-progress": () => (
      shell(
        <EnglishB1ProgressPage userAuth={userAuth} showToast={showToast} />
      )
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
        shell(
          <NotFoundPage />
        )
      ),
    // Route không tồn tại (router.js trả "not-found") — trang 404 thân thiện
    "not-found": () => (
      shell(
        <NotFoundPage />
      )
    ),
  };
}

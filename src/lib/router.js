import { useEffect, useLayoutEffect, useState } from 'react'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function scrollRouteToTop() {
  if (typeof window === 'undefined') return
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  // Khu admin/phụ huynh có vùng nội dung cuộn riêng; đổi trang cũng phải
  // đưa vùng đó về đầu, không giữ vị trí của trang trước.
  document.querySelector('.edu-admin-content')?.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}

// ─── Route Table ───────────────────────────────────────────────
// Thêm/sửa/xóa route ở đây — parseRoute tự động match.
// Pattern hỗ trợ: "/prefix", "/prefix/:param", "/prefix/:param1/:param2"
const ROUTES = [
  // ── Student ──
  { name: "student",       pattern: "/play/:gameId" },
  { name: "student-join",  pattern: "/play" },

  // ── Teacher / Admin ──
  { name: "admin-dashboard", pattern: "/dashboard" },
  { name: "admin-library",   pattern: "/dashboard/library" },
  { name: "admin-users",     pattern: "/dashboard/users" },
  { name: "admin-parents",   pattern: "/dashboard/parents" },
  { name: "admin-roles",     pattern: "/dashboard/roles" },
  { name: "admin-permissions", pattern: "/dashboard/permissions" },
  { name: "admin-templates", pattern: "/dashboard/templates" },
  { name: "admin-template-storage", pattern: "/dashboard/template-storage" },
  // Quản trị nội dung trang sinh nhật (#/sinh-nhat): tải file HTML lên qua API /pages
  { name: "admin-birthday", pattern: "/dashboard/birthday" },
  // Tạo bài học AI (tách khỏi AI Studio cũ theo REFACTOR_AI_STUDIO.md):
  // danh sách bài học + editor soạn bài (API /api/lessons)
  { name: "admin-lesson-creator", pattern: "/dashboard/ai-lesson-creator" },
  // Route tĩnh /generate PHẢI đứng trước pattern :lessonId (router khớp theo thứ tự).
  { name: "admin-lesson-creator-generate", pattern: "/dashboard/ai-lesson-creator/generate" },
  { name: "admin-lesson-creator-edit", pattern: "/dashboard/ai-lesson-creator/:lessonId" },
  // AI Studio mới: trung tâm cấu hình Gia sư AI (RAG) — khung 3 tab
  // (Cấu hình / Đính chính / Kiểm thử), backend RAG nối ở bước sau.
  { name: "admin-ai-studio", pattern: "/dashboard/ai-studio" },
  // Route cũ của AI Studio trước khi tách — giữ để link cũ không 404;
  // TeacherApp chuyển hướng /dashboard/studio → /dashboard/ai-studio và
  // /dashboard/studio/:lessonId → /dashboard/ai-lesson-creator/:lessonId.
  { name: "admin-studio", pattern: "/dashboard/studio" },
  { name: "admin-studio-edit", pattern: "/dashboard/studio/:lessonId" },
  // Teacher Document Studio: soạn tài liệu Word/PowerPoint (API /api/documents)
  { name: "admin-documents", pattern: "/dashboard/documents" },
  { name: "admin-document-templates", pattern: "/dashboard/documents/templates" },
  { name: "admin-document-edit", pattern: "/dashboard/documents/:documentId" },
  // Công cụ Chỉnh sửa PDF (xử lý 100% phía client): xem theo trang, thêm đối
  // tượng, rồi xuất file mới hậu tố -edited (file gốc không bị ghi đè).
  { name: "admin-pdf-editor", pattern: "/dashboard/pdf-editor" },
  { name: "admin-pdf-editor-edit", pattern: "/dashboard/pdf-editor/edit/:fileId" },
  { name: "admin-game-config", pattern: "/dashboard/game-config" },
  // Cấu hình JSON riêng của game offline Vườn Thủ Hộ (plantvsanimal.html)
  { name: "admin-vth-config", pattern: "/dashboard/vth-config" },
  // Cốt truyện JSON của game Vụ Án Trang Viên Kuroda (admin sửa/thêm)
  { name: "admin-kuroda-stories", pattern: "/dashboard/kuroda-stories" },
  { name: "admin-curriculum", pattern: "/dashboard/curriculum" },
  { name: "admin-gradebook", pattern: "/dashboard/gradebook" },
  { name: "admin-client-errors", pattern: "/dashboard/client-errors" },
  { name: "admin-audit-logs", pattern: "/dashboard/audit-logs" },
  { name: "admin-system-status", pattern: "/dashboard/system-status" },
  { name: "admin-dev-api", pattern: "/dashboard/dev-api" },
  // Cài đặt khu quản trị: đổi mật khẩu thật qua API + dữ liệu cục bộ
  { name: "admin-settings", pattern: "/dashboard/settings" },
  // Anime Theme Studio (chuyển từ repo anime-theme-studio): chỉ admin +
  // quyền anime_theme.view — menu ẩn theo quyền, API /anime-theme/access chốt lại.
  { name: "admin-anime-theme", pattern: "/dashboard/anime-theme" },
  // Ticket hỗ trợ người dùng (nút "Hỗ trợ" ở trang chủ gửi vào đây)
  { name: "admin-support", pattern: "/dashboard/support" },
  // Ticket được gán cho giáo viên phụ trách lớp (GET /api/support/tickets/assigned)
  { name: "admin-teacher-support", pattern: "/teacher-support" },
  { name: "admin-template-new", pattern: "/dashboard/templates/new" },
  { name: "admin-template-edit", pattern: "/dashboard/templates/:templateId" },
  { name: "admin-categories", pattern: "/dashboard/categories" },
  { name: "admin-subjects",  pattern: "/dashboard/subjects" },
  { name: "admin-all-questions", pattern: "/dashboard/all-questions" }, // legacy redirect → /dashboard/question-bank (tab Theo game)
  { name: "admin-question-bank", pattern: "/dashboard/question-bank" },
  { name: "admin-create",    pattern: "/dashboard/create" },
  { name: "admin-edit",      pattern: "/dashboard/edit/:gameId" },
  { name: "admin-results",   pattern: "/dashboard/results/:gameId" },
  { name: "admin-coins",     pattern: "/dashboard/coins" },
  { name: "admin-daily-tasks", pattern: "/dashboard/daily-tasks" },
  { name: "admin-spin-wheel", pattern: "/dashboard/spin-wheel" },
  { name: "admin-classes", pattern: "/dashboard/classes" },
  // Mục 9: mã QR lớp/phụ huynh có hạn + nhập Excel xem trước.
  { name: "admin-class-access", pattern: "/dashboard/class-access" },
  // Công cụ lớp học (gọi tên, điểm thi đua tại lớp…): dữ liệu roster lưu
  // localStorage máy giáo viên, không qua API.
  { name: "admin-class-tools", pattern: "/dashboard/class-tools" },
  { name: "admin-heatmap", pattern: "/dashboard/heatmap" },
  // Lịch học tuần của lớp: giáo viên đặt lịch cho lớp ở Dashboard,
  // học sinh thuộc lớp chỉ xem ở trang #/schedule của mình.
  { name: "admin-schedule", pattern: "/dashboard/schedule" },
  // Sự kiện & thử thách theo mùa (Đợt 3): quản trị chiến dịch cho admin
  { name: "admin-events", pattern: "/dashboard/events" },
  { name: "admin-class-students", pattern: "/dashboard/classes/:classId/students" },
  { name: "admin-assignments", pattern: "/dashboard/assignments" },
  { name: "admin-assignment-new", pattern: "/dashboard/assignments/new" },
  { name: "admin-assignment-edit", pattern: "/dashboard/assignments/:assignmentId/edit" },
  { name: "admin-assignment-detail", pattern: "/dashboard/assignments/:assignmentId" },
  { name: "admin-avatar-items", pattern: "/dashboard/avatar-items" },
  // Route cũ của trang Avatar đã gộp — giữ để link cũ không 404; TeacherApp
  // chuyển hướng về /dashboard/avatar-items?tab=template.
  { name: "admin-avatar-template", pattern: "/dashboard/avatar-template" },
  { name: "admin-pet-catalog", pattern: "/dashboard/pet-catalog" },
  { name: "admin-plant-types", pattern: "/dashboard/plant-types" },
  { name: "admin-inventory-catalog", pattern: "/dashboard/inventory-catalog" },
  // Route cũ của trang Avatar đã gộp — giữ để link cũ không 404; TeacherApp
  // chuyển hướng về /dashboard/avatar-items?tab=body.
  { name: "admin-body-custom", pattern: "/dashboard/body-custom" },
  { name: "admin-images", pattern: "/dashboard/images" },
  { name: "admin-upload-items", pattern: "/dashboard/upload-items" },
  { name: "admin-chat", pattern: "/dashboard/chat" }, // cũ → /dashboard/communication?tab=messages
  { name: "admin-communication", pattern: "/dashboard/communication" },
  { name: "admin-ai-analysis", pattern: "/dashboard/ai-analysis" },
  { name: "admin-ai-history", pattern: "/dashboard/ai-history" },
  { name: "admin-ai-manage", pattern: "/dashboard/ai-manage" },
  { name: "admin-zalo-oa", pattern: "/dashboard/zalo-oa" },
  { name: "admin-novel-reader", pattern: "/dashboard/novel-reader" },
  { name: "admin-branching-novel", pattern: "/dashboard/novel-reader/branching" },
  { name: "admin-reminders", pattern: "/dashboard/reminders" },
  // Trung tâm gửi thông báo + cảnh báo học sinh + điểm danh lớp
  // (Nguyên giao 2026-12-11, 3 mục ưu tiên phía admin).
  { name: "admin-notifications", pattern: "/dashboard/notifications" },
  { name: "admin-student-alerts", pattern: "/dashboard/student-alerts" },
  { name: "admin-attendance", pattern: "/dashboard/attendance" },
  { name: "admin-contact-book", pattern: "/dashboard/contact-book" },
  { name: "admin-morning-assistant", pattern: "/dashboard/morning-assistant" },
  { name: "admin-class-ops", pattern: "/dashboard/class-ops" },
  { name: "admin-profile", pattern: "/dashboard/profile" },

  // ── User / Social ──
  { name: "chat",         pattern: "/chat" },
  { name: "profile",      pattern: "/profile" },
  // Panel của trang Bé nằm ngay trên đường dẫn: /profile/{tên panel}
  // (Nguyên chốt 2026-12-10, bỏ ?panel=); đuôi /pet = modal Tùy chỉnh
  // Thú cưng. Cùng tên route → App render cùng KidDashboard.
  { name: "profile",      pattern: "/profile/:panel" },
  { name: "profile",      pattern: "/profile/:panel/:sub" },
  { name: "kid-dashboard", pattern: "/kid-dashboard" },
  { name: "kid-dashboard", pattern: "/kid-dashboard/:panel" },
  { name: "kid-dashboard", pattern: "/kid-dashboard/:panel/:sub" },
  { name: "pet",          pattern: "/pet" },
  { name: "pet-wardrobe", pattern: "/pet-wardrobe" },
  { name: "find-friends", pattern: "/find-friends" },
  { name: "parent",       pattern: "/parent" },
  { name: "reset-password", pattern: "/reset-password" },
  // Đăng nhập phụ huynh có router riêng để phân biệt với khu quản lí
  // /parent và /parent/{mục}; /parent-login giữ làm bí danh cũ.
  { name: "parent-login", pattern: "/parent/login" },
  { name: "parent-login", pattern: "/parent-login" },
  // Trang phụ huynh style admin: mục con theo đường dẫn /parent/{mục}
  // (overview/children/heatmap/images/schedule/assignments/daily-tasks/
  // notifications/play/settings) — không dùng query params.
  { name: "parent",       pattern: "/parent/:section" },
  { name: "parent",       pattern: "/parent/:section/:sub" },
  // Trang đăng nhập quản trị riêng (Nguyên chốt 2026-12-11). Tên route
  // KHÔNG bắt đầu bằng "admin-" để không rơi vào nhánh dashboard ở App.
  { name: "login-admin",  pattern: "/admin-login" },
  { name: "daily-tasks",  pattern: "/daily-tasks" },
  // /missions là đường dẫn nhiệm vụ được nhắc tới trong menu/audit — dùng
  // chung trang Nhiệm vụ (DailyTasksPage) với /daily-tasks, không nhân bản code.
  { name: "missions",     pattern: "/missions" },
  { name: "garden",       pattern: "/garden" },
  { name: "spin-wheel",   pattern: "/spin-wheel" },
  { name: "inventory",    pattern: "/inventory" },
  { name: "store",        pattern: "/store" },
  { name: "leaderboard",  pattern: "/leaderboard" },
  { name: "achievements", pattern: "/achievements" },
  { name: "wrong-answers", pattern: "/wrong-answers" },
  { name: "learning-path", pattern: "/learning-path" },
  { name: "reminders",    pattern: "/reminders" },
  { name: "schedule",     pattern: "/schedule" },
  { name: "attendance",   pattern: "/attendance" },
  { name: "ai-learning",  pattern: "/ai-learning" },
  { name: "ai-tutor",     pattern: "/ai-tutor" },
  // Portfolio của bé (mục 8): của mình, hoặc /portfolio/{studentId} cho
  // phụ huynh đã liên kết / giáo viên của lớp xem + nhận xét theo quyền.
  { name: "portfolio",    pattern: "/portfolio" },
  { name: "portfolio",    pattern: "/portfolio/:studentId" },
  { name: "assignment-join", pattern: "/assignment" },
  // Quét mã QR lớp/phụ huynh (mục 9): /join-code/<MÃ> — trang dùng mã
  // tự nhận diện vai trò sau đăng nhập.
  { name: "join-code", pattern: "/join-code/:code" },
  { name: "assignment-take", pattern: "/assignment/:code" },
  // Trang Danh mục bài học & trò chơi: duyệt môn → chủ đề → game
  { name: "categories",   pattern: "/categories" },
  { name: "intro",        pattern: "/gioi-thieu" },
  // Bài học AI Studio phía học sinh: danh sách bài đã xuất bản + trang học
  { name: "lessons",      pattern: "/lessons" },
  { name: "lesson-play",  pattern: "/lessons/:lessonId" },
  // Bộ đề luyện tập: combo câu hỏi đóng gói từ ngân hàng câu hỏi — danh sách
  // thẻ combo + trang tự luyện cả bộ (API /question-banks/sets).
  { name: "question-sets", pattern: "/question-sets" },
  // Sự kiện theo mùa phía học sinh: danh sách sự kiện đang chạy thuộc
  // phạm vi của mình + chi tiết một sự kiện (tiến độ + bảng xếp hạng).
  { name: "events",       pattern: "/events" },
  { name: "event-detail", pattern: "/events/:eventId" },
  { name: "question-set-practice", pattern: "/question-sets/:setId" },
  // English B1 (src/englishB1) — phân hệ học tiếng Anh tự chứa, tiến độ lưu
  // local. Route tĩnh PHẢI đứng trước :examId (router khớp theo thứ tự).
  { name: "english-b1", pattern: "/english-b1" },
  { name: "english-b1-vocabulary", pattern: "/english-b1/vocabulary" },
  { name: "english-b1-grammar", pattern: "/english-b1/grammar" },
  { name: "english-b1-listening", pattern: "/english-b1/listening" },
  { name: "english-b1-reading", pattern: "/english-b1/reading" },
  { name: "english-b1-writing", pattern: "/english-b1/writing" },
  { name: "english-b1-speaking", pattern: "/english-b1/speaking" },
  { name: "english-b1-exams", pattern: "/english-b1/exams" },
  { name: "english-b1-progress", pattern: "/english-b1/progress" },
  { name: "english-b1-exam-result", pattern: "/english-b1/exams/:examId/result" },
  { name: "english-b1-exam", pattern: "/english-b1/exams/:examId" },
  { name: "math-adventure", pattern: "/math-adventure" },
  // Game nhập vai trường học (src/games/school_mission/School_mission.html)
  { name: "school-mission", pattern: "/school-mission" },
  // Game offline thư giãn, mỗi game 1 file HTML → /offline/<gameId>
  { name: "offline-game", pattern: "/offline/:gameId" },
  // Trang sinh nhật riêng toàn màn hình — nội dung HTML lấy từ API /pages
  { name: "birthday", pattern: "/sinh-nhat" },
  // Trang Sổ ghi chú toàn màn hình — nội dung là file HTML tĩnh
  // public/soghichu.html (ghi chú lưu localStorage ngay trong file, không qua API)
  { name: "ghi-chu", pattern: "/ghi-chu" },
  // Trang tuyển dụng: dán tin tuyển dụng → AI soạn email ứng tuyển + upload CV
  { name: "tuyen-dung", pattern: "/tuyen-dung" },

  // ── Home ──
  { name: "home", pattern: "/" },
  { name: "LearningPlatformWithAITutor", pattern: "/LearningPlatformWithAITutor" },
];

// ─── Pattern Parser ────────────────────────────────────────────
// Biến "/play/:gameId" thành RegExp + danh sách param names
function compilePattern(pattern) {
  const paramNames = [];
  const regexStr = pattern
    .replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (_, name) => {
      paramNames.push(name);
      return "([^/]+)";
    })
    .replace(/\/+$/, "");  // bỏ trailing slash

  return { regex: new RegExp(`^${regexStr}$`), paramNames };
}

// Compile một lần — không parse lại mỗi request
const COMPILED_ROUTES = ROUTES.map(({ name, pattern }) => ({
  name,
  ...compilePattern(pattern),
}));

// ─── Parse Route ───────────────────────────────────────────────
export function parseRoute() {
  // SSR (Render): server không có window/hash — render trang chủ, client
  // hydrate xong useEffect đọc hash thật và chuyển đúng route.
  if (typeof window === "undefined") return { name: "home", params: {} };
  const hash = (window.location.hash || "").replace(/^#/, "") || "/";
  let path = hash.split("?")[0].split("#")[0]; // bỏ query/hash nếu có

  // Trang chủ: hash rỗng hoặc "#/" đều là path "/". Pattern "/" khi compile
  // bị rút slash cuối thành regex rỗng (^$) nên không bao giờ khớp path "/"
  // — trước đây lỗi này bị che vì route lạ rơi về home; từ khi route lạ trả
  // 404 thì trang chủ cũng thành 404. Xử lý tường minh ở đây.
  if (path === "" || path === "/") {
    return { name: "home", params: {} };
  }

  // Bỏ slash cuối ở path thật ("/profile/" → "/profile") cho khớp pattern
  path = path.replace(/\/+$/, "");

  // Đường dẫn cũ #/admin (nay là #/dashboard) — giữ cho link cũ không chết
  if (path === "/admin") {
    return { name: "admin-dashboard", params: {} };
  }

  for (const { name, regex, paramNames } of COMPILED_ROUTES) {
    const match = path.match(regex);
    if (match) {
      const params = {};
      paramNames.forEach((key, i) => { params[key] = match[i + 1]; });
      return { name, params };
    }
  }

  // Không khớp route nào (kể cả alias cũ /admin đã xử lý ở trên) → trang 404.
  // Trước đây rơi về "home" khiến link gõ sai/đường dẫn cũ trông như trang chủ
  // bị lỗi; nay trả "not-found" để App hiển thị trang Không tìm thấy riêng.
  return { name: "not-found", params: {} };
}

// ─── Navigate ──────────────────────────────────────────────────
export function navigate(path) {
  if (typeof window === "undefined") return;
  const target = String(path).startsWith("#") ? String(path) : `#${String(path).replace(/^\/?/, "/")}`;
  if (window.location.hash !== target) window.location.hash = target;
  scrollRouteToTop();
}

// ─── useRoute Hook ─────────────────────────────────────────────
// Trả về { name, params } — dùng route.name để match, route.params.gameId để lấy param
export function useRoute() {
  const [route, setRoute] = useState(parseRoute);
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute());
      scrollRouteToTop();
    };
    window.addEventListener("hashchange", onChange);
    window.addEventListener("popstate", onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
      window.removeEventListener("popstate", onChange);
    };
  }, []);

  // Cuộn lại SAU khi trang mới đã render: lần cuộn trong hashchange xảy ra
  // lúc trang cũ còn trên màn hình, nên nội dung bất đồng bộ/bộ nhớ cuộn
  // của trang đích có thể kéo vị trí xuống lại. Chỉ chạy khi danh tính
  // route/params đổi; đổi query mở modal trên cùng trang không nhảy đầu.
  const routeKey = `${route.name}:${JSON.stringify(route.params || {})}`;
  useIsoLayoutEffect(() => {
    scrollRouteToTop();
  }, [routeKey]);

  return route;
}

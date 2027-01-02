import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { isReady } from "./db.js";
import { permissionFilter } from "./middleware/permission.js";
import { sendSuccess, sendError } from "./utils/response.js";
import { getHomeCatalogState } from "./services/homeCatalogLogic.js";

import gamesRouter from "./routes/games.js";
import gameConfigsRouter from "./routes/gameConfigs.js";
import clientErrorsRouter from "./routes/clientErrors.js";
import auditLogsRouter from "./routes/auditLogs.js";
import devApiRouter from "./routes/devApi.js";
import notesRouter from "./routes/notes.js";
import dashboardAlertsRouter from "./routes/dashboardAlerts.js";
import wrongAnswersRouter from "./routes/wrongAnswers.js";
import gradebookRouter from "./routes/gradebook.js";
import questionsRouter from "./routes/questions.js";
import questionBanksRouter from "./routes/questionBanks.js";
import resultsRouter from "./routes/results.js";
import gameAttemptsRouter from "./routes/gameAttempts.js";
import setupRouter from "./routes/setup.js";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import usersSearchRouter from "./routes/usersSearch.js";
import usersDirectoryRouter from "./routes/usersDirectory.js";
import leaderboardRouter from "./routes/leaderboard.js";
import statsRouter from "./routes/stats.js";
import chatRouter from "./routes/chat.js";
import conversationsRouter from "./routes/conversations.js";
import friendsRouter from "./routes/friends.js";
import seedRouter from "./routes/seed.js";
import gameProgressRouter, { adminRouter } from "./routes/gameProgress.js";
import examResultsRouter from "./routes/examResults.js";
import gamePlaysRouter from "./routes/gamePlays.js";
import dailyTasksRouter from "./routes/dailyTasks.js";
import tasksRouter from "./routes/tasks.js";
import gameEventsRouter from "./routes/gameEvents.js";
import notificationsRouter from "./routes/notifications.js";
import classesRouter from "./routes/classes.js";
import classAccessRouter from "./routes/classAccess.js";
import assignmentsRouter from "./routes/assignments.js";
import heatmapRouter from "./routes/heatmap.js";
import recruitmentRouter from "./routes/recruitment.js";
import remediationRouter from "./routes/remediation.js";
import learningPathRouter from "./routes/learningPath.js";
import eventsRouter from "./routes/events.js";
import avatarRouter from "./routes/avatar.js";
import gardenRouter from "./routes/garden.js";
import spinWheelRouter from "./routes/spinWheel.js";
import plantTypesRouter from "./routes/plantTypes.js";
import imagesRouter from "./routes/images.js";
import gameInvitesRouter from "./routes/gameInvites.js";
import remindersRouter from "./routes/reminders.js";
import scheduleRouter from "./routes/schedule.js";
import attendanceRouter from "./routes/attendance.js";
import permissionsRouter from "./routes/permissions.js";
import rolesRouter from "./routes/roles.js";
import rolePermissionsRouter from "./routes/rolePermissions.js";
import supportRouter from "./routes/support.js";
import aiRouter from "./routes/ai.js";
import automationRouter from "./routes/automation.js";
import aiDraftsRouter from "./routes/aiDrafts.js";
import novelsRouter from "./routes/novels.js";
import branchingNovelsRouter from "./routes/branchingNovels.js";
import parentsRouter from "./routes/parents.js";
import parentTeacherHubRouter from "./routes/parentTeacherHub.js";
import zaloRouter from "./routes/zalo.js";
import portfolioRouter from "./routes/portfolio.js";
import englishB1Router from "./routes/englishB1.js";
import contactBookRouter from "./routes/contactBook.js";
import classOpsRouter from "./routes/classOps.js";
import pagesRouter from "./routes/pages.js";
import lessonsRouter from "./routes/lessons.js";
import documentsRouter from "./routes/documents.js";
import homeRouter from "./routes/home.js";
import itineraryRouter from "./routes/itinerary.js";
import animeThemeRouter from "./routes/animeTheme.js";
import maouGakuinRouter from "./routes/maouGakuin.js";
import systemRouter, { publicRouter as publicConfigRouter } from "./routes/system.js";
import * as reminderService from "./services/reminderService.js";
import * as scheduledBroadcastService from "./services/broadcastService.js";
import * as eventService from "./services/eventService.js";
import * as automationService from "./services/automationService.js";
import * as assistantTaskService from "./services/assistantTaskService.js";
import * as dataAdminService from "./services/dataAdminService.js";
import * as monitoringService from "./services/monitoringService.js";
import { config } from "./config.js";
import { createBffApp, connectBffSessions, config as bffConfig } from "../bff/index.js";
import { isAllowedOrigin } from "./services/refreshTokenService.js";
import { mountSsr } from "./ssr.js";

const app = express();
// Render/BFF đứng trước app một hop: req.ip/clientIp lấy IP thật từ
// X-Forwarded-For do proxy tin cậy gắn, không còn ::ffff:127.0.0.1.
app.set("trust proxy", 1);

// `Access-Control-Allow-Credentials` phải được đặt TRƯỚC cors() vì cors kết thúc
// ngay request preflight (OPTIONS). Chỉ origin trong REFRESH_ALLOWED_ORIGINS mới
// được gửi cookie — mở credentials cho mọi origin nghĩa là bất kỳ website nào
// cũng đổi được access token từ cookie của người dùng.
app.use((req, res, next) => {
  if (isAllowedOrigin(req.headers.origin)) {
    res.setHeader("Access-Control-Allow-Credentials", "true");
  }
  next();
});
// `origin` là function ⇒ cors luôn phản chiếu ĐÚNG origin thay vì gửi "*".
// Bắt buộc: trình duyệt từ chối response có `Allow-Origin: *` đi kèm credentials,
// mà thiếu nó thì login/refresh từ frontend khác host (github.io ↔ API) chết đứng.
app.use(cors({ origin: (origin, cb) => cb(null, origin || true) }));
// Đo độ trễ + lỗi 5xx của request /api/* cho giám sát hệ thống (chỉ ghi số
// liệu tổng hợp trong bộ nhớ, mẫu định kỳ mới lưu Mongo — xem monitoringService).
app.use(monitoringService.requestStatsMiddleware);
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// File HTML game (uploads/html/<uuid>.html) + asset upload — phục vụ tĩnh,
// tên file là UUID nên không lộ đường dẫn nội bộ, không cho phép duyệt thư mục.
app.use(
  "/uploads",
  express.static(path.join(__dirname, "../uploads"), {
    index: false,
    setHeaders: (res, filePath) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      if (/\.html?$/i.test(filePath)) res.setHeader("Cache-Control", "public, max-age=86400");
      else if (/\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|mp3|wav|ogg|mp4|webm)$/i.test(filePath))
        res.setHeader("Cache-Control", "public, max-age=2592000, stale-while-revalidate=604800");
    },
  })
);

app.get("/api/health", (_req, res) => {
  // Lộ dấu bản build đang phục vụ để kiểm chứng deploy từ ngoài:
  // commit Render đang chạy + buildId trong build/client/version.json.
  // Lệch nhau/ cũ hơn main = deploy chưa lên, không phải cache trình duyệt.
  let buildId = null;
  try {
    const versionPath = path.join(__dirname, "../../build/client/version.json");
    buildId = JSON.parse(fs.readFileSync(versionPath, "utf8"))?.buildId || null;
  } catch { /* local chưa build frontend */ }
  res.setHeader("Cache-Control", "no-store");
  sendSuccess(res, {
    ok: true,
    ts: new Date().toISOString(),
    commit: process.env.RENDER_GIT_COMMIT || null,
    buildId,
    // Trạng thái cập nhật catalog trang chủ (chỉ mốc thời gian, không dữ
    // liệu chi tiết): /api/home ghi lại mỗi lần tính version, health chỉ
    // đọc bộ nhớ nên nhịp monitor vẫn nhẹ và không chờ DB. Chưa có lượt
    // /api/home nào từ lúc khởi động → updatedAt/checkedAt null.
    home: getHomeCatalogState(),
  });
});

// Trong lúc DB đang khởi động (cold start) → trả 503 để client retry nhanh
app.use("/api", (_req, res, next) => {
  if (isReady()) return next();
  sendError(res, "Server đang khởi động, vui lòng thử lại", 503);
});

// Bước lọc thứ hai: vai trò của token phải mang quyền tương ứng với đường dẫn
// (đúng mảng `permissions` trong GET /api/auth/me) — xem middleware/permission.js.
app.use("/api", permissionFilter);

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/users", gameProgressRouter);
// Router học sinh phải mounts TRƯỚC các adminRouter — adminRouter dùng
// router.use(requireRoles) nên chặn mọi request student đi sau nó.
app.use("/api/users", examResultsRouter);
// Thư mục người dùng tối thiểu (GET /users/directory) cho phía người dùng —
// phải mount TRƯỚC adminRouter: adminRouter dùng router.use(requireRoles)
// nên sẽ chặn đứng học sinh trước khi request tới được các router phía sau.
// Router này chỉ khai đúng một route tĩnh "/directory" nên không nuốt các
// path khác của /api/users.
app.use("/api/users", usersDirectoryRouter);
app.use("/api/users", adminRouter);
// usersSearchRouter có GET "/:id" — phải mount SAU các route admin có path
// tĩnh (/game-progress…), nếu không sẽ bị nuốt → 404.
app.use("/api/users", usersSearchRouter);

app.use("/api/games", gamesRouter);
app.use("/api/game-configs", gameConfigsRouter);
app.use("/api/client-errors", clientErrorsRouter);
app.use("/api/audit-logs", auditLogsRouter);
// Trang Dev API Explorer (chỉ admin): catalog route quét từ mã nguồn đang chạy.
app.use("/api/dev", devApiRouter);
app.use("/api/notes", notesRouter);
app.use("/api/dashboard", dashboardAlertsRouter);
app.use("/api/wrong-answers", wrongAnswersRouter);
app.use("/api/gradebook", gradebookRouter);
app.use("/api/questions", questionsRouter);
app.use("/api/question-banks", questionBanksRouter);
app.use("/api/results", resultsRouter);
app.use("/api/game-attempts", gameAttemptsRouter);
app.use("/api/game-plays", gamePlaysRouter);
app.use("/api/daily-tasks", dailyTasksRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/game-events", gameEventsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/classes", classesRouter);
// Mục 9: mã QR lớp/phụ huynh có hạn + nhập Excel xem trước.
app.use("/api/class-access", classAccessRouter);
app.use("/api/assignments", assignmentsRouter);
app.use("/api/heatmap", heatmapRouter);
app.use("/api/recruitment", recruitmentRouter);
app.use("/api/remediation", remediationRouter);
app.use("/api/learning-path", learningPathRouter);
app.use("/api/events", eventsRouter);
app.use("/api/avatar", avatarRouter);
app.use("/api/garden", gardenRouter);
app.use("/api/spin-wheel", spinWheelRouter);
app.use("/api/plant-types", plantTypesRouter);
app.use("/api/images", imagesRouter);
app.use("/api/game-invites", gameInvitesRouter);
app.use("/api/reminders", remindersRouter);
app.use("/api/schedule", scheduleRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api/permissions", permissionsRouter);
app.use("/api/roles", rolesRouter);
app.use("/api/rolePermissions", rolePermissionsRouter);
app.use("/api/support", supportRouter);
app.use("/api/stats", statsRouter);
app.use("/api/chat", chatRouter);
app.use("/api/conversations", conversationsRouter);
app.use("/api/friends", friendsRouter);
// Bảng xếp hạng phía người dùng — endpoint riêng, không dùng /api/users.
app.use("/api/leaderboard", leaderboardRouter);
// API trung gian cho AI — Frontend chỉ gọi vào đây, Backend chính mới gọi AI Service :8081.
app.use("/api/ai", aiRouter);
app.use("/api/automation", automationRouter);
app.use("/api/ai-drafts", aiDraftsRouter);
app.use("/api/novels", novelsRouter);
app.use("/api/branching-novels", branchingNovelsRouter);
// Phụ huynh: đăng ký tài khoản parent, liên kết con bằng mã, báo cáo học tập.
app.use("/api/parents", parentsRouter);
app.use("/api/hub", parentTeacherHubRouter);
app.use("/api/zalo", zaloRouter);
// Portfolio của bé + comment phụ huynh/giáo viên (mục 8) — quyền chốt ở service.
app.use("/api/portfolio", portfolioRouter);
// English B1: đồng bộ tiến độ local-first của chính tài khoản (cloud không lưu recording).
app.use("/api/english-b1", englishB1Router);
app.use("/api/contact-book", contactBookRouter);
app.use("/api/class-ops", classOpsRouter);
// Trang HTML tĩnh (vd trang chúc mừng sinh nhật): đọc công khai theo slug,
// ghi chỉ giáo viên/admin — nội dung HTML lưu ở storage, Mongo giữ htmlUrl.
app.use("/api/pages", pagesRouter);
// Bài học AI Studio: CRUD + publish cho giáo viên (chủ sở hữu), đọc bản đã
// published (đã lọc đáp án) cho học sinh — xem routes/lessons.js.
app.use("/api/lessons", lessonsRouter);
// Tài liệu giáo viên (Teacher Document Studio): CRUD theo chủ sở hữu —
// xem routes/documents.js.
app.use("/api/documents", documentsRouter);
// Dữ liệu gộp trang chủ: 1 request thay ~13 request rời (xem routes/home.js).
app.use("/api/home", homeRouter);
// Lịch trình 1 ngày theo tài khoản (solenlichtrinh.html).
app.use("/api/itinerary", itineraryRouter);
// Chốt quyền trang Anime Theme Studio (admin + anime_theme.view).
app.use("/api/anime-theme", animeThemeRouter);
// Trang giới thiệu Maou Gakuin (home): phục vụ file visualizations/maougakuin
// sau khi chốt quyền maou_gakuin_home.view — không để tĩnh công khai.
app.use("/api/maou-gakuin", maouGakuinRouter);
// ── Trang Cài đặt quản trị ────────────────────────────────────────────────
// /api/system/* cần đăng nhập + quyền settings.* (xem middleware/permission.js).
// /api/public-config KHÔNG cần đăng nhập: app học sinh đọc banner bảo trì, tên site.
app.use("/api/system", systemRouter);
app.use("/api/public-config", publicConfigRouter);
app.use("/api", setupRouter);
app.use("/api", seedRouter);

// ── BFF embedded: frontend + BFF + API chung MỘT tiến trình, MỘT URL ─────
// Nguyên chốt 2026-11-29: không tạo service BFF riêng trên Render nữa.
// BFF chạy cùng tiến trình với API trên service `educational-games`, tự
// phục vụ luôn bản build frontend ở <basePath>/ → cookie session thành
// first-party, iPhone/Safari không chặn như cookie bên thứ ba.
//   - Chưa đặt env BACKEND_URL thì BFF proxy vòng về chính API qua
//     loopback http://127.0.0.1:<cổng API>/api (cùng tiến trình, không
//     tốn một vòng mạng ra ngoài).
//   - Chưa đặt env BFF_BASE_PATH thì mặc định "/educational-games"
//     (khớp vite base của frontend); cookie session cũng phải phủ đúng
//     path này mới được trình duyệt gửi kèm.
// Gắn SAU toàn bộ route /api + /uploads ở trên và TRƯỚC 404 handler bên
// dưới — 404 handler nuốt mọi path lạ, gắn sau nó thì /educational-games/*
// không bao giờ tới được BFF. Chế độ embedded chỉ đăng ký routes theo
// basePath nên không đụng vào /api thật của API.
if (!process.env.BACKEND_URL) {
  bffConfig.backendUrl = `http://127.0.0.1:${config.port}/api`;
}
if (!process.env.BFF_BASE_PATH) {
  bffConfig.basePath = "/educational-games";
  bffConfig.sessionCookiePath = "/educational-games";
}
// Cookie session phải chạy được CẢ HAI kiểu mở trang (Nguyên chốt
// 2026-11-29): mở trực tiếp trên domain này (cùng origin) và mở bản
// frontend trên GitHub Pages trỏ về đây (chéo origin — .env.production
// đặt VITE_BFF_BASE về service này). SameSite=Lax bị trình duyệt chặn
// khi gửi chéo origin nên đăng nhập từ Pages không giữ được phiên;
// SameSite=None + Secure thì cả hai kiểu đều gửi được (None bắt buộc
// kèm Secure, domain này là https nên đạt). Chỉ áp khi CHƯA đặt env
// BFF_COOKIE_SAMESITE — env đặt tay luôn thắng.
if (!process.env.BFF_COOKIE_SAMESITE) {
  bffConfig.sessionCookieSameSite = "none";
  bffConfig.sessionCookieSecure = true;
}
app.use(createBffApp({ embedded: true }));
// Session store của BFF dùng Mongo riêng (collection bff_sessions) —
// nối kiểu fire-and-forget: lỗi thì LOG RÕ nhưng không làm sập API.
connectBffSessions().catch((e) => {
  console.error("[BFF] Không kết nối được session store (BFF login sẽ lỗi, API vẫn chạy):", e.message);
});

// SSR React Router (đợt 4): gắn SAU /api + BFF, TRƯỚC 404 handler.
// Không có build SSR thì mountSsr trả false và frontend dist SPA của BFF
// (ở trên) phục vụ như cũ — rollback không cần sửa code.
await mountSsr(app, bffConfig.basePath || "/educational-games");

app.use((req, res) => {
  sendError(res, `Không tìm thấy endpoint: ${req.method} ${req.path}`, 404);
});

app.use((err, _req, res, _next) => {
  console.error("[error]", err.message || err);
  if (err.http_code) console.error("[error] Cloudinary http_code:", err.http_code);
  if (err.name) console.error("[error] name:", err.name);
  // Tôn trọng mã lỗi client service đã gắn (409 trùng tên, 400 validate…)
  // thay vì nuốt hết thành 500; lỗi không gắn mã vẫn là 500 như cũ.
  const code = [err.status, err.statusCode].find((c) => Number.isInteger(c) && c >= 400 && c < 500);
  sendError(res, err.message || "Lỗi máy chủ", code || 500, err.errorCode ? { errorCode: err.errorCode } : null);
});

export default app;

// ── Background scheduler: check due reminders every 10s ──
setInterval(() => {
  reminderService.processDueReminders().catch((e) => {
    console.error("[ReminderScheduler] Error:", e.message);
  });
}, 10000);
console.log("[ReminderScheduler] Started — checking every 10s");

// ── Background scheduler: tổng kết sự kiện theo mùa vừa kết thúc ──
// Cùng pattern với scheduler nhắc nhở ở trên: quét mỗi 60s, sự kiện
// enabled đã qua endsAt mà chưa có finalizedAt → trao thưởng phần chưa
// nhận + snapshot bảng xếp hạng (eventService.processEndedEvents).
setInterval(() => {
  eventService.processEndedEvents().catch((e) => {
    console.error("[EventScheduler] Error:", e.message);
  });
}, 60000);
console.log("[EventScheduler] Started — checking every 60s");

// ── Background scheduler: hẹn giờ gửi thông báo ──
// Quét mỗi 30 giây các lượt hẹn đã tới giờ (scheduledBroadcastService tự
// chiếm lượt trước khi gửi để không gửi trùng; lặp hằng tuần tự dời lịch).
setInterval(() => {
  scheduledBroadcastService.processDueScheduledBroadcasts().catch((e) => {
    console.error("[ScheduledBroadcastScheduler] Error:", e.message);
  });
}, 30000);
console.log("[ScheduledBroadcastScheduler] Started — checking every 30s");

// ── Background scheduler: tự động hoá đợt 1 ─────────────────────────────
// Quét mỗi 10 phút (+ một lượt 30 giây sau khởi động): nhắc sắp hạn cho
// học sinh + phụ huynh active, báo quá hạn cho học sinh/phụ huynh/giáo
// viên, báo cáo tuần khi tới mốc cấu hình (mặc định Chủ nhật 19:00 giờ
// VN). automationService tự chống trùng bằng dedupeKey + cooldown ở
// collection automation_deliveries nên quét lặp/restart không spam, và
// ghi lịch sử từng lượt ở automation_runs. Đây là đường DUY NHẤT cho ba
// việc trên — hai scheduler cũ (nhắc phụ huynh sắp hạn, báo cáo tuần mỗi
// giờ) đã gộp vào đây để không gửi trùng.
const runAutomationScan = () => {
  automationService.runDueAutomations()
    .then(({ results }) => {
      for (const r of results) {
        if (r.sent > 0 || r.errors > 0) {
          console.log(`[AutomationScheduler] ${r.kind}: gửi ${r.sent}, bỏ qua ${r.skipped}, lỗi ${r.errors}`);
        }
      }
    })
    .catch((e) => console.error("[AutomationScheduler] Error:", e.message));
};
setInterval(runAutomationScan, 10 * 60 * 1000);
// Giao việc AI trợ lí: quét mỗi 30s việc tới hạn, tự gửi thông báo nhắc.
setInterval(() => { assistantTaskService.processDueAssistantTasks()
  .then(({done,failed}) => { if (done||failed) console.log(`[AssistantTaskScheduler] done=${done} failed=${failed}`); })
  .catch((e) => console.error("[AssistantTaskScheduler] Error:", e.message)); }, 30000);
console.log("[AssistantTaskScheduler] Started — checking every 30s");
setTimeout(runAutomationScan, 30000);
console.log("[AutomationScheduler] Started — checking every 10m");

// ── Background scheduler: sao lưu tự động + dọn thùng rác (mục 13) ──────
// Quét mỗi giờ (+ một lượt 2 phút sau khởi động): tới kỳ AUTO_BACKUP_
// INTERVAL_HOURS (mặc định 24h) thì lưu snapshot JSON vào Mongo, tỉa theo
// giới hạn số bản/dung lượng, đồng thời xoá thùng rác quá hạn lưu giữ.
// Tắt bằng AUTO_BACKUP_ENABLED=false.
const runAutoBackup = () => {
  dataAdminService.runAutoBackupIfDue()
    .then((r) => {
      if (r.created) console.log(`[AutoBackupScheduler] Đã tạo snapshot ${r.created.id} (${r.created.bytes} bytes)`);
      if (r.purgedTrash) console.log(`[AutoBackupScheduler] Đã dọn ${r.purgedTrash} bản ghi thùng rác quá hạn`);
    })
    .catch((e) => console.error("[AutoBackupScheduler] Error:", e.message));
};
setInterval(runAutoBackup, 60 * 60 * 1000);
setTimeout(runAutoBackup, 2 * 60 * 1000);
console.log("[AutoBackupScheduler] Started — checking every 1h");
// ── Background scheduler: giám sát hệ thống ──
// Lấy mẫu độ trễ API/DB, bộ nhớ, lỗi theo chu kỳ admin cấu hình
// (monitoring.intervalSec, mặc định 60s), lưu lịch sử + cảnh báo ngưỡng.
// Tự bỏ qua khi DB chưa sẵn sàng hoặc admin tắt monitoring.enabled.
monitoringService.startMonitoring();


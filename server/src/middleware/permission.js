/**
 * permission.js — bước lọc THỨ HAI sau bước đăng nhập/role.
 *
 * Luồng một request nay đi qua:
 *   1. `authenticate` + `requireRoles` (giữ nguyên như cũ, ở từng route)
 *   2. middleware này: role của token có quyền tương ứng trong `permissions`
 *      (đúng mảng mà GET /api/auth/me trả về) hay không → không có là 403.
 *
 * Quy tắc:
 *  · Đường dẫn khớp rule ĐẦU TIÊN trong danh sách dưới đây.
 *  · `feature` + method → quyền tự suy ra: GET=`.view`, POST/PUT/PATCH=`.edit`,
 *    DELETE=`.delete` (khớp ma trận ở trang Phân quyền).
 *  · `perms` = danh sách quyền thay thế, chỉ cần CÓ MỘT quyền trong danh sách.
 *  · `perms: []` = không đòi quyền (API công khai: login, health…).
 *  · Không có token hợp lệ → middleware đi qua, để route tự quyết (API công khai
 *    cho phép ẩn danh vẫn chạy đúng như trước, API cần đăng nhập vẫn 401 như cũ).
 *  · Đường dẫn không khớp rule nào đòi quyền cơ bản `profile` — nghĩa là mọi tài
 *    khoản đăng nhập đều phải mang ít nhất quyền hồ sơ của mình.
 */
import { verifyToken } from "../services/authService.js";
import { getRolePermissionsCached } from "../services/permissionService.js";
import { PERMISSION_CATALOG } from "../../../src/config/roles.js";
import { sendError } from "../utils/response.js";

const PLAY = "games.play";
const PROFILE = "profile";
const ACTION = { GET: "view", HEAD: "view", OPTIONS: "view", POST: "edit", PUT: "edit", PATCH: "edit", DELETE: "delete" };

/**
 * Nhãn thân thiện cho câu lỗi 403 — lấy thẳng `name_vi` của Permission
 * Catalog ("Trò chơi - Xóa"…) nên mọi permission string hệ thống kiểm
 * tra đều có nhãn, kể cả alias kiểu cũ và quyền `_all`.
 */
const LABELS = (() => {
  const m = {};
  for (const p of PERMISSION_CATALOG) m[p.slug] = p.name_vi;
  return m;
})();
const label = (perm) => LABELS[perm] || perm;

/** `m` = method (bỏ trống = mọi method). */
const RULES = [
  // ── API công khai: không đòi quyền ────────────────────────────────────
  { re: /^\/health$/, perms: [] },
  { re: /^\/auth\/(login|register|refresh|logout)$/, perms: [] },
  { re: /^\/ai\/health$/, perms: [] },
  { re: /^\/avatar\/categories$/, perms: [] },

  // ── Tài khoản của chính mình ─────────────────────────────────────────
  { re: /^\/home$/, m: "GET", perms: [PROFILE] }, // dữ liệu gộp trang chủ — mọi vai đăng nhập; khách không token đi qua, route tự lọc phần công khai
  { re: /^\/auth\/me/, perms: [PROFILE] },                 // /me, /me/wallet, /me/xp, change-password
  { re: /^\/users\/me\/games/, perms: [PLAY, "games.view"] },   // tiến độ game của bản thân
  { re: /^\/users\/me\/check-in/, perms: [PROFILE] },      // điểm danh mỗi ngày của bản thân (checkinService)
  { re: /^\/english-b1(\/|$)/, perms: [PROFILE, PLAY] },   // tiến độ English B1 local-first của bản thân
  { re: /^\/users\/me\/pet/, perms: [PROFILE] },           // thú cưng của bản thân (đã gộp từ /api/pet cũ)
  { re: /^\/users\/admin\/pet-catalog/, feature: "pet_catalog" }, // danh mục thú cưng — admin (đã gộp từ /api/pet/admin cũ)
  { re: /^\/users\/me\/exam-results/, perms: [PLAY, "assignments.view"] },
  { re: /^\/users\/game-progress/, feature: "coins" },     // admin xem/sửa JSON save của user
  { re: /^\/users\/exam-results/, feature: "reports" },    // admin xem điểm thi
  { re: /^\/users\/directory/, perms: [PROFILE] },        // thư mục tối thiểu cho phía người dùng (Tìm bạn…) — phải đứng TRƯỚC rule /users chung
  { re: /^\/users\/search/, feature: "users" },
  { re: /^\/users(\/|$)/, feature: "users" },

  // ── Trò chơi ─────────────────────────────────────────────────────────
  { m: "POST", re: /^\/games\/answer$/, perms: [PLAY] },                 // học sinh bấm đáp án
  { re: /^\/games\/code\//, perms: [PLAY, "games.view"] },
  { re: /^\/games\/[^/]+\/(data|version)$/, perms: [PLAY, "games.view"] },
  { re: /^\/games\/[^/]+\/config$/, m: "GET", perms: [PLAY, "game_config.view"] },
  { re: /^\/games\/[^/]+\/players$/, perms: [PLAY, "games.view", "reports.view"] },
  { re: /^\/games(\/|$)/, feature: "games" },
  { re: /^\/spin-wheel(\/|$)/, perms: [PROFILE, PLAY] },
  { re: /^\/game-configs\/[^/]+$/, m: "GET", perms: [PLAY, "game_config.view"] }, // game tự nạp cấu hình
  { re: /^\/game-configs/, feature: "game_config" },

  // ── Nội dung: câu hỏi / ngân hàng / môn / danh mục / template ────────
  { re: /^\/questions/, m: "GET", perms: [PLAY, "questions.view"] },
  { re: /^\/questions/, feature: "questions" },
  // Học sinh tự luyện BỘ ĐỀ: server chấm 1 câu (như explain-context) — phải
  // đứng trước rule question_bank chung, nếu không POST bị đòi .edit.
  { m: "POST", re: /^\/question-banks\/sets\/[^/]+\/check$/, perms: [PLAY, PROFILE] },
  { re: /^\/question-banks/, m: "GET", perms: [PLAY, "question_bank.view"] },
  { re: /^\/question-banks/, feature: "question_bank" },
  { re: /^\/subjects/, m: "GET", perms: [PLAY, "subjects.view", "parent.children.view"] }, // phụ huynh cần danh sách môn cho giới hạn giờ/mục tiêu của con
  { re: /^\/subjects/, feature: "subjects" },
  { re: /^\/categories/, m: "GET", perms: [PLAY, "categories.view"] },
  { re: /^\/categories/, feature: "categories" },
  { re: /^\/templates/, m: "GET", perms: [PLAY, PROFILE, "templates.view"] }, // phòng thi mở bằng link
  { re: /^\/templates/, feature: "templates" },
  // Trang HTML tĩnh (vd trang sinh nhật): ĐỌC công khai như link phòng thi —
  // ai có link cũng mở/xem được; GHI cần cùng quyền sửa nội dung HTML như
  // template, route còn chặn thêm requireRoles("teacher", "admin").
  { re: /^\/pages(\/|$)/, m: "GET", perms: [] },
  { re: /^\/pages(\/|$)/, perms: ["templates.edit"] },

  // ── Kết quả / lượt chơi / phiên chơi (dữ liệu của người chơi) ────────
  { re: /^\/results/, m: "GET", perms: ["reports.view", PLAY] },
  { re: /^\/results/, perms: [PLAY, "reports.edit"] },
  { re: /^\/game-attempts/, perms: [PLAY] },
  { re: /^\/game-plays/, perms: [PLAY, "coins.edit"] },
  { re: /^\/game-events/, perms: [PLAY] },
  // Vào phòng của bé bằng mã: phụ huynh không có games.play, chỉ có
  // games.playOffline — hai endpoint này mở cho cả hai quyền.
  { re: /^\/game-invites\/(by-code|join-by-code|pending)/, perms: [PLAY, "games.playOffline"] },
  { re: /^\/game-invites/, perms: [PLAY] },
  { m: "DELETE", re: /^\/mini\/users\//, feature: "games" },
  { re: /^\/mini\//, perms: [PLAY, "reports.view"] },

  // ── Lớp học / bài tập ────────────────────────────────────────────────
  { m: "POST", re: /^\/classes\/join$/, perms: [PROFILE] },              // học sinh nhập mã lớp
  // Mục 9: dùng/xem trước mã QR — học sinh (profile) + phụ huynh (liên kết con).
  { re: /^\/class-access\/(redeem|peek)$/, perms: [PROFILE, "parent.children.view"] },
  // Tạo/thu hồi mã + nhập Excel: giáo viên/admin theo quyền lớp học.
  { re: /^\/class-access\/(codes|import)(\/|$)/, perms: ["classes.view", "classes.edit", PROFILE] },
  { re: /^\/classes/, m: "GET", perms: ["classes.view", PROFILE] },
  { re: /^\/classes/, feature: "classes" },
  { re: /^\/assignments\/resolve\//, perms: [] },                        // link phòng thi (ẩn danh)
  { re: /^\/assignments\/(my-completed|)$/, m: "GET", perms: [PROFILE, "assignments.view"] },
  { m: "POST", re: /^\/assignments\/[^/]+\/(start|submit)$/, perms: [PLAY, "assignments.edit"] },
  { m: "POST", re: /^\/assignments\/join$/, perms: [PROFILE] },
  { re: /^\/assignments\/[^/]+\/(stats|submissions)$/, perms: ["assignments.view", "reports.view"] },
  { re: /^\/assignments/, m: "GET", perms: [PROFILE, "assignments.view"] },
  { re: /^\/assignments/, feature: "assignments" },
  { re: /^\/branching-novels(\/|$)/, perms: ["reports.view"] }, // tiểu thuyết phân nhánh AI — admin/giáo viên (route còn chặn requireRoles + chủ sở hữu)
  { re: /^\/heatmap\//, perms: ["reports.view"] },                       // bản đồ nhiệt điểm mù — giáo viên/admin (route còn chặn requireRoles + phạm vi lớp)
  { re: /^\/recruitment\//, perms: ["tuyen-dung"] },            // trang Tuyển dụng gửi email kèm CV — quyền tuyen-dung là quyền cơ bản mọi vai trò đều có; route còn bắt đăng nhập
  { m: "GET", re: /^\/remediation\//, perms: ["reports.view"] },         // gói can thiệp 1 chạm: xem trước câu cơ bản cùng chủ đề
  { m: "POST", re: /^\/remediation\//, perms: ["assignments.edit"] },    // gói can thiệp 1 chạm: tạo gói (route còn chặn requireRoles + phạm vi lớp)
  { re: /^\/learning-path\//, perms: [PROFILE] },                        // lộ trình học của chính bé: bản đồ kỹ năng/xếp lớp/ôn câu sai đến hạn
  // Sự kiện theo mùa (Đợt 3): CRUD admin đòi quyền events.manage (chỉ
  // admin có — feature "events" trong src/config/roles.js); đường học
  // sinh đọc sự kiện chỉ cần quyền hồ sơ như các trang cá nhân khác.
  // Rule /events/admin PHẢI đứng trước rule /events chung.
  { re: /^\/events\/admin(\/|$)/, perms: ["events.manage"] },
  { re: /^\/events(\/|$)/, m: "GET", perms: [PROFILE] },

  // ── Nhiệm vụ ngày / nhắc nhở / thông báo / chat ──────────────────────
  { re: /^\/daily-tasks/, perms: ["daily-tasks", "daily_tasks.view"] },
  { re: /^\/tasks\/admin\//, feature: "daily_tasks" },
  { re: /^\/tasks/, perms: ["daily-tasks", "daily_tasks.view"] },
  { re: /^\/reminders\/due$/, perms: [PROFILE] },                        // endpoint polling của app
  { re: /^\/reminders/, perms: [PROFILE, "reminders.view"] },
  { re: /^\/schedule/, perms: [PROFILE] }, // lịch học: của mình + lớp của mình
  { re: /^\/itinerary/, perms: [PROFILE] }, // lịch trình của chính mình
  { re: /^\/notifications/, perms: [PROFILE] },

  // ── Chấm công ─────────────────────────────────────────────────────────
  // Học sinh TỰ chấm công cũng đi qua đường này: quyền `attendance.checkin`
  // (= ô "Chấm công · sửa" trong trang Phân quyền) là điều kiện cần; phần
  // "chỉ được chấm mình/hôm nay/present-late" route /attendance xử lý tiếp.
  { m: "POST", re: /^\/attendance\/checkin$/, perms: ["attendance.checkin", "attendance.edit"] },
  { re: /^\/attendance(\/|$)/, feature: "attendance" },

  // ── Vườn / thú cưng / avatar / ảnh ───────────────────────────────────
  { re: /^\/garden/, perms: [PLAY] },
  { re: /^\/plant-types/, m: "GET", perms: [PLAY, "plant_types.view"] },
  { re: /^\/plant-types/, feature: "plant_types" },
  { re: /^\/avatar\/upload$/, feature: "avatar_items" },
  { re: /^\/avatar\/admin\//, feature: "avatar_items" },
  { m: "PUT", re: /^\/avatar\/template$/, feature: "avatar_templates" },
  { re: /^\/avatar\/(inventory|buy|save)$/, perms: [PROFILE] },
  { re: /^\/avatar\//, m: "GET", perms: [PROFILE, "avatar_items.view", PLAY] },
  { re: /^\/images/, m: "GET", perms: ["images.view"] },
  { re: /^\/images/, feature: "images" },

  // ── Ticket hỗ trợ ──────────────────────────────────────────────
  // /admin/ cần quyền `support_all` (chỉ admin tổng — xem mọi ticket của mọi
  // GV); nhóm /tickets/assigned cho giáo viên (quyền support.view, route tự
  // lọc theo người được gán); còn lại mọi tài khoản đăng nhập gửi được.
  { re: /^\/support\/admin/, perms: ["support_all"] },
  { re: /^\/support\/tickets\/assigned/, perms: ["support.view"] },
  { re: /^\/support/, perms: [PROFILE] },

  // ── Phân quyền / thống kê / AI / seed ────────────────────────────────
  // API gán quyền theo vai trò (refactor Role & Permission): GET cần
  // roles.view, POST/PUT roles.edit, DELETE roles.delete (feature roles);
  // route còn chốt requireRoles("admin") cho các thao tác ghi.
  { re: /^\/rolePermissions(\/|$)/, feature: "roles" },
  { re: /^\/roles(\/|$)/, feature: "roles" },
  { re: /^\/permissions\/roles/, feature: "roles" },
  { re: /^\/permissions/, perms: ["roles.view"] },
  // Tổng quan theo phạm vi + badge việc cần làm: phụ huynh đọc được bản
  // CHỈ gồm con đã liên kết (service chốt phạm vi), giáo viên/admin như cũ.
  { re: /^\/stats\/todo-counts$/, m: "GET", perms: [PROFILE] },
  { re: /^\/stats\/overview$/, m: "GET", perms: ["reports.view", "parent.children.view"] },
  { re: /^\/stats/, feature: "reports" },
  { re: /^\/chat/, perms: ["chat", "chat.view"] },                  // quyền cơ bản `chat`
  { re: /^\/conversations/, perms: ["chat", "chat.view"] },
  { re: /^\/friends/, perms: ["friends"] },               // kết bạn: quyền cơ bản `friends`
  { re: /^\/leaderboard/, perms: [PROFILE] },                      // bảng xếp hạng: mọi tài khoản đăng nhập
  // setupRouter mount ở "/api" (không có prefix /setup) nên các đường dẫn của nó
  // (/templates, /categories, /subjects, /players, /games/:id/players) đã được
  // các rule tương ứng phía trên che phủ — không cần rule riêng.
  { m: "POST", re: /^\/ai\/quizzes\/generate$/, perms: ["questions.edit"] },
  // Lịch sử hỏi AI: CHỈ admin (route còn requireRoles("admin") chốt cuối).
  // Gắn feature reports như /stats: GET cần reports.view, DELETE cần
  // reports.delete — giáo viên có reports.view nhưng THIẾU reports.delete
  // và vẫn bị route chặn 403 vì không phải admin; học sinh rớt ngay ở đây.
  { re: /^\/ai\/chat-logs/, feature: "reports" },
  { re: /^\/ai\//, perms: [PLAY, PROFILE] },
  { re: /^\/seed$/, perms: ["settings.edit"] },
  // Phụ huynh: đăng ký là API công khai (giống /auth/register); mọi endpoint
  // còn lại chỉ cần đăng nhập — quyền xem ĐÚNG người con nào được route/service
  // kiểm tra theo bản ghi liên kết, không chỉ dựa vào middleware này.
  // Portfolio của bé: mọi tài khoản đăng nhập tới được route, quyền xem
  // ĐÚNG bé nào (chính mình/con đã liên kết/lớp mình dạy) service chốt tiếp.
  { re: /^\/portfolio(\/|$)/, perms: [PROFILE, "parent.children.view"] },
  { re: /^\/parents\/register$/, perms: [] },
  { re: /^\/parents\/weekly-report\/run$/, perms: [] },
  { re: /^\/parents\/(children|link|weekly-report\/preference)(\/|$)/, perms: ["parent.children.view"] },
  { re: /^\/parents\/(link-code|my-parents|my-controls)(\/|$)/, perms: [PROFILE] },
  { re: /^\/parents/, perms: ["parent.children.view", PROFILE] },
  { m: "POST", re: /^\/contact-book\/children\/[^/]+\/leave-requests$/, perms: ["parent.leave.create"] },
  { m: "GET", re: /^\/contact-book\/leave-requests$/, perms: ["parent.leave.create", "attendance.view"] },
  { re: /^\/contact-book\/children(\/|$)/, perms: ["parent.contact_book.view"] },
  { re: /^\/contact-book\/goals(\/|$)/, perms: ["parent.contact_book.view"] },
  { re: /^\/contact-book\/(students|inbox|leave-requests)(\/|$)/, perms: ["attendance.view", "reports.view"] },

  // ── Trang Cài đặt quản trị (update_admin_page.md) ──────────────────────
  // Kiểm quyền ở SERVER — frontend có ẩn nút thì vẫn phải chặn được.
  { re: /^\/public-config$/, perms: [] },                       // banner bảo trì: mọi client
  { m: "PUT", re: /^\/system\/config$/, perms: ["settings.edit"] },
  { m: "POST", re: /^\/system\/(backup|danger\/delete)$/, perms: ["settings.edit"] },
  // Mục 13: snapshot/thùng rác — ghi cần settings.edit, route còn chốt
  // requireRoles("admin") nên giáo viên có settings.edit vẫn bị 403.
  { m: "POST", re: /^\/system\/(backups|trash)(\/|$)/, perms: ["settings.edit"] },
  // Giám sát hệ thống: sửa ngưỡng cảnh báo + lấy mẫu ngay là thao tác GHI.
  { m: "PUT", re: /^\/system\/monitoring\/thresholds$/, perms: ["settings.edit"] },
  { m: "POST", re: /^\/system\/monitoring\/sample$/, perms: ["settings.edit"] },
  { re: /^\/system\//, perms: ["settings.view"] },              // status / storage / scan / logs / config / monitoring (đọc)
  // Trang Dev API Explorer: catalog route — route còn chốt requireRoles("admin").
  { re: /^\/dev\//, perms: ["settings.view"] },
  // Trang Anime Theme Studio: chỉ admin có anime_theme.view (route còn
  // chốt requireRoles("admin") — giáo viên được cấp quyền này vẫn bị chặn).
  { re: /^\/anime-theme(\/|$)/, perms: ["anime_theme.view"] },
  // Trang giới thiệu Maou Gakuin ở home: chỉ tài khoản có quyền
  // maou_gakuin_home.view (admin mặc định có) mới được server phục vụ file.
  { re: /^\/maou-gakuin(\/|$)/, perms: ["maou_gakuin_home.view"] },
];

function needFor(method, path) {
  for (const r of RULES) {
    if (r.m && r.m !== method) continue;
    if (!r.re.test(path)) continue;
    if (r.perms) return r.perms;
    if (r.feature) return [`${r.feature}.${ACTION[method] || "view"}`, ...(r.also || [])];
  }
  return null; // không khớp rule nào → quyền cơ bản
}

/** Middleware toàn cục, mount trước các router trong app.js. */
export async function permissionFilter(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  // Không token (hoặc token sai) → tầng này không nói gì; `authenticate` của route
  // sẽ quyết định 401, còn API công khai cho phép ẩn danh vẫn chạy như trước.
  if (!token) return next();
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return next();
  }

  const path = (req.path || "").replace(/^\/api/, "");
  // Chốt cứng vai phụ huynh: dù dữ liệu quyền cũ/tùy chỉnh còn sót slug,
  // backend vẫn không mở thư viện ảnh, kết bạn, tuyển dụng, vườn/xu/nhiệm vụ
  // của chính phụ huynh. Duyệt kết bạn của con đi qua /parents/children/*.
  if (payload.role === "parent" && /^\/(images|friends|recruitment|garden|daily-tasks|tasks)(\/|$)/.test(path)) {
    return sendError(res, "Tài khoản phụ huynh không có quyền dùng chức năng này", 403);
  }
  const need = needFor(req.method, path) || [PROFILE];
  if (!need.length) return next();                       // rule `perms: []` = API công khai
  const granted = await getRolePermissionsCached(payload.role).catch(() => []);
  if (need.some((p) => granted.includes(p))) return next();

  return sendError(
    res,
    `Bạn không có quyền: ${need.map(label).join(" hoặc ")} (${need.join(" / ")}) — vai trò ${payload.role}`,
    403,
  );
}

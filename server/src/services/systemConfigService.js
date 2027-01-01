// services/systemConfigService.js
//
// Cấu hình CHUNG của hệ thống EduPlay — lưu ở MongoDB (collection `system_config`)
// để mọi thiết bị dùng chung, KHÔNG nằm trong localStorage của trình duyệt.
//
// Chỉ đúng những khoá nằm trong DEFAULTS mới được phép ghi (whitelist), để trang
// Cài đặt không thể nhét tuỳ tiện field lạ vào DB.
//
// Secret key / chuỗi kết nối (SUPABASE_SECRET_KEY, MONGODB_URI, JWT_SECRET…)
// cố ý KHÔNG nằm ở đây: chúng thuộc về biến môi trường của server và không bao
// giờ được đưa qua API ra frontend.

import { getCollection } from "../db.js";
import { config } from "../config.js";
// Chỉ import HÀM kiểm tra (không import GROQ_MODELS): aiModelConfig import
// ngược `get` từ file này, và DEFAULTS ở đây chạy lúc nạp module — nếu
// DEFAULTS tham chiếu trực tiếp GROQ_MODELS sẽ thành vòng lặp khởi tạo
// (TDZ). Danh sách model cho frontend đi qua hàm getGroqModelOptions().
import { getGroqModelOptions, isGroqModelAllowed } from "./aiModelConfig.js";
import { getRolePermissionsCached } from "./permissionService.js";
// Ngưỡng giám sát hệ thống: mặc định + khoảng kẹp dùng chung với
// monitoringService (monitoringLogic không import gì nên không vòng lặp).
import { MONITORING_DEFAULTS, clampThresholdValue } from "./monitoringLogic.js";
// Tự động hoá đợt 1: mặc định + ép kiểu lá automation.* dùng chung với
// automationService (automationLogic không import gì nên không vòng lặp).
import { AUTOMATION_DEFAULTS, clampAutomationValue } from "./automationLogic.js";

const COLLECTION = "system_config";
const DOC_KEY = "global";

// Key nền Học viện Ma Vương chuẩn là demon-king-1..5. Key demon-* cũ chỉ
// nhận để migrate dữ liệu/API cũ, không còn là key lưu mới.
export const DEMON_KING_HOME_BACKGROUND_IDS = [
  "demon-king-1", "demon-king-2", "demon-king-3", "demon-king-4", "demon-king-5",
];
const LEGACY_DEMON_KING_HOME_BACKGROUNDS = {
  "demon-stairs": "demon-king-1",
  "demon-moon": "demon-king-2",
  "demon-academy": "demon-king-3",
  "demon-castle": "demon-king-4",
  "demon-library": "demon-king-5",
};
const HOME_BACKGROUND_PRESETS = [
  "school", "forest", "hills", "rainbow", "night", "sunmoon", "island",
  "volcano", "alien", "snow", "desert", "undersea", "waterfall",
  "christmas", ...DEMON_KING_HOME_BACKGROUND_IDS, "none",
];

export function normalizeHomeBackground(value) {
  const key = value == null ? "" : String(value).trim().slice(0, 500);
  return LEGACY_DEMON_KING_HOME_BACKGROUNDS[key] || key;
}

export function isDemonKingHomeBackground(value) {
  return DEMON_KING_HOME_BACKGROUND_IDS.includes(normalizeHomeBackground(value));
}

/** Giá trị mặc định — cũng là danh sách khoá hợp lệ duy nhất. */
export const DEFAULTS = {
  site: {
    // Để trống nghĩa là "admin chưa cấu hình" → frontend giữ nguyên thương hiệu
    // đang có trong mã (title trong index.html, chữ "Lớp Học Vui" ở trang chủ).
    // Không đặt sẵn "EduPlay" vì app sẽ đổi tên tab/đầu trang ngay lần chạy đầu.
    name: "",
    logoUrl: "",
    faviconUrl: "",
    supportContact: "",
    // Banner trang chủ học sinh do admin tự đổi (Nguyên yêu cầu 18/12/2026):
    // ảnh + tiêu đề + mô tả + link bấm vào, hiện dưới hero khi bật. Tắt
    // hoặc chưa có ảnh/tiêu đề thì trang chủ giữ nguyên như cũ. Ảnh gửi
    // dạng data-URL được routes/system.js đổi thành link Supabase khi lưu
    // (giống logo/favicon); bannerLinkUrl chỉ nhận http(s) hoặc đường dẫn
    // nội bộ "#/..." (ép ở coerce).
    bannerEnabled: false,
    bannerImageUrl: "",
    bannerTitle: "",
    bannerSubtitle: "",
    bannerLinkUrl: "",
    // Banner RIÊNG cho trang phụ huynh (Nguyên yêu cầu 18/12/2026) — thông
    // báo cho phụ huynh thường khác nội dung cho học sinh (họp phụ huynh,
    // học phí…) nên cấu hình tách hẳn, cùng cơ chế với banner trang chủ.
    parentBannerEnabled: false,
    parentBannerImageUrl: "",
    parentBannerTitle: "",
    parentBannerSubtitle: "",
    parentBannerLinkUrl: "",
    // Khóa/mở đăng ký tài khoản mới (Nguyên yêu cầu 18/12/2026): mặc định
    // MỞ như hành vi cũ; admin tắt thì POST /api/auth/register bị chặn và
    // màn hình đăng ký hiện thông báo tạm khóa. Tài khoản admin tạo tay ở
    // trang Người dùng không bị ảnh hưởng.
    registrationOpen: true,
    // Ảnh nền trang chủ (Nguyên yêu cầu 21/12/2026): id preset
    // school (Trường học cầu vồng — MẶC ĐỊNH, ảnh PNG sáng rõ
    // public/cd961dc9-…png)/forest/hills/rainbow/night/sunmoon/island/
    // volcano/alien/snow/desert/undersea/waterfall, "none" = không nền,
    // hoặc URL ảnh http(s) tuỳ chỉnh admin nhập. Ép ở coerce.
    homeBackground: "school",
    // Phiên bản mặc định ảnh nền: DB cũ chưa có khoá này (0) thì
    // getConfig chuyển nền đang lưu sang "school" đúng MỘT lần rồi
    // ghi 1 — sau đó admin chọn nền khác vẫn giữ nguyên lựa chọn.
    homeBackgroundVersion: 1,
  },
  maintenance: {
    enabled: false,
    message: "",
    until: "",
  },
  // Mỗi cờ ở đây đều đang thật sự chặn một luồng thông báo (xem `isOn`):
  //  push               → gửi FCM trong notificationService.createNotification
  //  realtime           → emit socket `notification:new`
  //  assignments        → thông báo "bài tập mới" khi giáo viên giao bài
  //  deadlineReminders  → job nhắc hạn nộp chạy định kỳ trong app.js
  notifications: {
    push: true,
    realtime: true,
    assignments: true,
    deadlineReminders: true,
  },
  // Trợ lý AI — mặc định TẮT vì AI Service + Ollama đang được cấu hình và chỉ chạy
  // trên máy local (Render không có nơi chạy model).
  //   false → mọi endpoint /api/ai/* trả 503 kèm "đang được cấu hình, chưa sử dụng được",
  //           frontend hiển thị cùng một thông báo ở mọi tính năng AI, không gọi sang
  //           AI Service (kể cả khi nó đang bật).
  //   true  → routes/ai.js mới chuyển request xuống AI Service.
  // Đây là cờ nghiệp vụ, KHÔNG phải secret: secret (AI_BACKEND_TOKEN, OLLAMA_KEY)
  // vẫn chỉ nằm trong biến môi trường.
  ai: {
    enabled: false,
    // Model AI do ADMIN chọn ở trang Cài đặt (chỉ áp dụng đường Groq).
    // Rỗng = chưa chọn → backend dùng GROQ_MODEL của biến môi trường.
    // Chỉ nhận đúng các id trong GROQ_MODELS (xem aiModelConfig.js) — ép
    // kiểu ở coerce() bên dưới, giá trị lạ bị đưa về "".
    model: "",
    // Model RIÊNG theo tính năng (trang Quản lý AI) — rỗng = dùng model
    // chung ở trên. Cùng whitelist GROQ_MODELS như ai.model (coerce bên
    // dưới). Xem aiModelConfig.AI_MODEL_PURPOSE_KEYS.
    modelTutor: "",
    modelLesson: "",
    modelQuiz: "",
    modelAdmin: "",
    modelAssistant: "",
    // Ngưỡng "điểm kiểm tra thấp" (thang 100) cho tra cứu AI của admin
    // (update_features.md §3.2). null = CHƯA CẤU HÌNH → AI phải HỎI LẠI
    // admin muốn lấy ngưỡng bao nhiêu, TUYỆT ĐỐI không tự đặt số. Ép kiểu
    // ở coerce(): chỉ nhận số 0–100, còn lại về null.
    lowScoreThreshold: null,
    // Hạn mức NGÀY của Groq free tier theo TỪNG MODEL — aiUsageService
    // dùng để tính "credit AI còn lại" hiện trong khung chat. Mặc định là
    // số free tier công khai (200K token/ngày, 1.000 request/ngày); khi
    // Groq đổi hạn mức hoặc tài khoản đổi gói, admin sửa HAI SỐ NÀY trong
    // Cài đặt là đủ, không cần sửa code. Ép kiểu ở coerce(): số nguyên
    // dương, còn lại về mặc định.
    dailyTokenLimit: 200000,
    dailyRequestLimit: 1000,
    // Cấu hình hành vi Gia sư AI theo (cấp học × môn học) do trang AI
    // Studio (Tab "Cấu hình Gia sư AI") lưu: MAP khoá "level|subject" →
    // { systemPrompt, temperature, scopeOnly, requireCitation,
    // refuseOffTopic, updatedAt }. level "default" = mặc định toàn hệ
    // thống, subject "" = mọi môn. Là LÁ dạng object duy nhất trong
    // DEFAULTS (xem xử lý riêng ở coerce/LEAF_PATHS) — aiTutorConfigService
    // là nơi đọc/ghi nghiệp vụ, ở đây chỉ whitelist + ép kiểu khi ghi.
    tutorConfigs: {},
  },
  // Màu tuỳ chỉnh của KHU QUẢN TRỊ (trang Cài đặt → Giao diện): admin chọn
  // màu thanh header / sidebar / nền body cho dashboard, áp cho mọi tài
  // khoản giáo viên/quản trị. "" = chưa đặt → dashboard dùng màu mặc định
  // theo chế độ Sáng/Tối của từng máy. Ép kiểu ở coerce(): chỉ nhận "" hoặc
  // mã hex #RRGGBB, giá trị lạ bị đưa về "" (không cho nhét CSS tuỳ ý).
  // Tự động hoá n8n (trang Quản lý AI): địa chỉ n8n của máy nhà qua
  // Tailscale Funnel. API key của n8n KHÔNG lưu ở đây (secret → biến môi
  // trường N8N_API_KEY trên server, xem n8nService).
  automation: {
    // Địa chỉ n8n Nguyên cung cấp 28/12/2026 làm mặc định phía server;
    // admin đổi được ở Quản lý AI (lưu DB thắng mặc định), non-admin
    // luôn bị redact rỗng ở routes/system.js nên không lộ ra client.
    n8nUrl: process.env.N8N_URL || "https://desktop-pnqioet.tail3bc25f.ts.net",
    // Tự động hoá đợt 1 (automationService): nhắc sắp hạn / báo quá hạn /
    // báo cáo tuần (weeklyReportDay 0=Chủ nhật, weeklyReportHour giờ VN) /
    // cửa sổ sắp hạn + cooldown chống spam / webhook n8n tuỳ chọn. Secret
    // ký webhook KHÔNG lưu ở đây (env AUTOMATION_WEBHOOK_SECRET). Mặc định
    // + khoảng kẹp ở automationLogic.js, ép kiểu ở coerce() bên dưới.
    ...AUTOMATION_DEFAULTS,
  },

  appearance: {
    headerColor: "",
    sidebarColor: "",
    bodyColor: "",
  },
  // Anime Theme áp dụng thật cho web: admin có anime_theme.view chỉnh token
  // ở Cài đặt/Anime Theme Studio, lưu tại đây; public-config trả cho client
  // để trang chủ + thông báo hệ thống nhận cùng bộ màu/tốc độ. Mặc định TẮT
  // để web giữ nguyên giao diện cho tới khi admin chủ động bật.
  animeTheme: {
    enabled: false,
    applyHome: true,
    applyToast: true,
    loadingStyle: "current",
    preset: "goc",
    hue: 0,
    sat: 1,
    light: 1,
    contrast: 1,
    speed: 1,
  },
  // Giám sát hệ thống (trang Giám sát hệ thống): chu kỳ lấy mẫu, ngưỡng
  // cảnh báo độ trễ API/DB, bộ nhớ, lỗi; thời gian giữ lịch sử và cooldown
  // chống spam cảnh báo. Mặc định + khoảng kẹp ở monitoringLogic.js, ép
  // kiểu ở coerce() bên dưới. monitoringService đọc nhánh này mỗi chu kỳ.
  monitoring: { ...MONITORING_DEFAULTS },
};

/** Đọc 1 khoá theo đường dẫn "a.b" từ object. */
function pick(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Ghi 1 khoá theo đường dẫn "a.b" vào bản sao object. */
function project(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof cur[keys[i]] !== "object" || cur[keys[i]] === null) cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
  return obj;
}

const clone = (o) => JSON.parse(JSON.stringify(o));

/** Đường dẫn khoá hợp lệ = mọi lá của DEFAULTS. */
const LEAF_PATHS = (() => {
  const out = [];
  const walk = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      const p = prefix ? `${prefix}.${k}` : k;
      // Mảng trong DEFAULTS (ai.modelOptions) là HẰNG SỐ hiển thị phía
      // server, KHÔNG phải khoá ghi được — loại khỏi danh sách lá để client
      // không ghi đè được qua API cấu hình.
      if (Array.isArray(v)) continue;
      if (v && typeof v === "object") {
        // Object RỖNG (ai.tutorConfigs — map do nghiệp vụ tự quản lý khoá
        // con) được tính là MỘT lá: toàn bộ map là một giá trị ghi được,
        // ép kiểu tập trung ở coerce().
        if (Object.keys(v).length === 0) out.push(p);
        else walk(v, p);
      }
      else out.push(p);
    }
  };
  walk(DEFAULTS, "");
  return out;
})();

/**
 * Ép kiểu MAP cấu hình Gia sư AI (ai.tutorConfigs) — xem DEFAULTS.ai.
 * Chỉ giữ đúng cấu trúc nghiệp vụ: khoá "level|subject" (cắt độ dài),
 * mỗi giá trị gồm systemPrompt (≤4000 ký tự), temperature (số kẹp
 * [0, 0.5] như thanh trượt AI Studio, lạ → 0.2), 3 công tắc boolean và
 * updatedAt. Mọi field lạ bị loại — không cho nhét dữ liệu tuỳ ý vào
 * system_config qua đường này. Trần 64 mục để map không phình vô hạn.
 */
function sanitizeTutorConfigs(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out = {};
  for (const [key, raw] of Object.entries(value)) {
    if (Object.keys(out).length >= 64) break;
    const k = String(key).slice(0, 121);
    if (!k.includes("|") || !raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const t = Number(raw.temperature);
    out[k] = {
      systemPrompt: raw.systemPrompt == null ? "" : String(raw.systemPrompt).slice(0, 4000),
      temperature: Number.isFinite(t) ? Math.min(0.5, Math.max(0, t)) : 0.2,
      scopeOnly: raw.scopeOnly === true,
      requireCitation: raw.requireCitation === true,
      refuseOffTopic: raw.refuseOffTopic === true,
      updatedAt: raw.updatedAt == null ? null : String(raw.updatedAt).slice(0, 40),
    };
  }
  return out;
}

/** Ép kiểu theo giá trị mặc định — boolean/string, chuỗi bị cắt theo trần an toàn. */
function coerce(path, value) {
  // Ngưỡng giám sát hệ thống: số bị kẹp trong khoảng an toàn của
  // monitoringLogic (vd chu kỳ lấy mẫu tối thiểu 30s để không dồn tải DB,
  // giữ lịch sử tối đa 30 ngày); giá trị hỏng → mặc định. Công tắc
  // monitoring.enabled đi đường boolean chung ở cuối hàm.
  if (path.startsWith("monitoring.") && path !== "monitoring.enabled") {
    return clampThresholdValue(path.slice("monitoring.".length), value);
  }
  // Map cấu hình Gia sư AI: cấu trúc riêng, xem sanitizeTutorConfigs.
  if (path === "ai.tutorConfigs") return sanitizeTutorConfigs(value);
  // Model AI: CHỈ nhận đúng id trong danh sách cấu hình sẵn (aiModelConfig)
  // hoặc rỗng (= dùng GROQ_MODEL của env). Giá trị lạ → "" để không ai nhét
  // được tên model tuỳ ý qua API cấu hình.
  if (path === "ai.model" || path === "ai.modelTutor" || path === "ai.modelLesson" || path === "ai.modelQuiz" || path === "ai.modelAdmin" || path === "ai.modelAssistant") {
    const s = value == null ? "" : String(value).trim();
    return s === "" || isGroqModelAllowed(s) ? s : "";
  }
  // URL n8n: chỉ http(s), cắt ở 300 ký tự, bỏ "/" cuối; giá trị lạ → rỗng.
  if (path === "automation.n8nUrl") {
    const s = value == null ? "" : String(value).trim().replace(/\/+$/, "").slice(0, 300);
    return /^https?:\/\/[^\s]+$/.test(s) ? s : "";
  }
  // Lá tự động hoá đợt 1: boolean/số kẹp khoảng/URL webhook — một nguồn
  // ép kiểu ở automationLogic (clampAutomationValue).
  if (path.startsWith("automation.")) {
    return clampAutomationValue(path.slice("automation.".length), value);
  }
  // Ngưỡng điểm thấp: null/rỗng/không phải số = CHƯA CẤU HÌNH (giữ null để
  // tầng tra cứu AI biết phải hỏi lại admin). Số hợp lệ bị kẹp trong 0–100.
  if (path === "ai.lowScoreThreshold") {
    if (value == null || value === "") return null;
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
  }
  // Hạn mức ngày Groq (token/request): số nguyên dương, có trần an toàn;
  // rỗng/không phải số/không dương → về MẶC ĐỊNH free tier (không bao giờ
  // để hạn mức 0 làm "credit còn lại" hiện sai thành hết sạch).
  // Màu giao diện dashboard: chỉ "" (mặc định) hoặc hex #RRGGBB. Ngoài hai
  // dạng này (tên màu, rgb(), url()…) đều về "" để giá trị đi thẳng vào
  // CSS var ở frontend mà không thành lỗ hổng chèn CSS.
  if (path === "animeTheme.loadingStyle") return value === "summon" ? "summon" : "current";
  if (path.startsWith("animeTheme.") && path !== "animeTheme.preset"
      && !["animeTheme.enabled", "animeTheme.applyHome", "animeTheme.applyToast"].includes(path)) {
    const ranges = {
      "animeTheme.hue": [-180, 180, 0],
      "animeTheme.sat": [0, 2, 1],
      "animeTheme.light": [0.5, 1.5, 1],
      "animeTheme.contrast": [0.7, 1.6, 1],
      "animeTheme.speed": [0.25, 3, 1],
    };
    const [min, max, fallback] = ranges[path] || [0, 1, 0];
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : fallback;
  }
  if (path.startsWith("appearance.")) {
    const s = value == null ? "" : String(value).trim();
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s : "";
  }
  if (path === "ai.dailyTokenLimit" || path === "ai.dailyRequestLimit") {
    const def = pick(DEFAULTS, path);
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return def;
    const cap = path === "ai.dailyTokenLimit" ? 100_000_000 : 10_000_000;
    return Math.min(cap, Math.round(n));
  }
  // Link banner trang chủ: chỉ http(s) (mở tab mới) hoặc đường dẫn nội bộ
  // "#/..." của app; dạng khác (javascript:, data:…) bị đưa về "" để link
  // đi thẳng vào href ở frontend mà không thành lỗ hổng.
  if (path === "site.homeBackgroundVersion") {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(99, Math.round(n))) : 1;
  }
  if (path === "site.homeBackground") {
    const s = normalizeHomeBackground(value);
    if (HOME_BACKGROUND_PRESETS.includes(s)) return s;
    return /^https:\/\/[^\s]+$/.test(s) ? s : "school";
  }
  if (path === "site.bannerLinkUrl" || path === "site.parentBannerLinkUrl") {
    const s = value == null ? "" : String(value).trim().slice(0, 500);
    return /^https?:\/\/[^\s]+$/.test(s) || /^#\/[^\s]*$/.test(s) ? s : "";
  }
  const def = pick(DEFAULTS, path);
  if (typeof def === "boolean") {
    if (value === true || value === "true" || value === 1) return true;
    if (value === false || value === "false" || value === 0 || value == null || value === "") return false;
    return Boolean(value);
  }
  if (typeof def === "string") {
    const s = value == null ? "" : String(value).trim();
    // Logo/favicon/banner là link ảnh (data-URL đã đổi thành URL Supabase trước khi tới đây).
    const max = path.endsWith("Url") ? 500
      : path === "maintenance.message" ? 300
      : path === "site.bannerSubtitle" || path === "site.parentBannerSubtitle" ? 200
      : 120;
    return s.slice(0, max);
  }
  return value;
}

/**
 * Trộn patch của client vào cấu hình hiện hành.
 * Field không nằm trong whitelist bị bỏ qua (không ném lỗi để form cũ không chết).
 * @returns {{ next: object, changed: string[], ignored: string[] }}
 */
export function mergeConfig(current, patch = {}) {
  const next = clone(current);
  const changed = [];
  const ignored = [];
  for (const [group, values] of Object.entries(patch || {})) {
    if (values && typeof values === "object" && !Array.isArray(values)) {
      for (const [key, value] of Object.entries(values)) {
        const path = `${group}.${key}`;
        if (!LEAF_PATHS.includes(path)) { ignored.push(path); continue; }
        const v = coerce(path, value);
        if (pick(next, path) !== v) {
          project(next, path, v);
          changed.push(path);
        }
      }
    } else {
      // Cho phép ghi kiểu phẳng: { "maintenance.enabled": true }
      if (!LEAF_PATHS.includes(group)) { ignored.push(group); continue; }
      const v = coerce(group, values);
      if (pick(next, group) !== v) {
        project(next, group, v);
        changed.push(group);
      }
    }
  }
  return { next, changed, ignored };
}

// ── Cache in-memory ───────────────────────────────────────────────────────
// createNotification() gọi isOn() mỗi lần có thông báo → không được phép chạm
// DB liên tục. TTL ngắn nên đổi cấu hình có hiệu lực gần như ngay.
const CACHE_TTL_MS = 10_000;
let cache = null;       // { doc, at }
let cacheAt = 0;

export async function getConfig({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cacheAt < CACHE_TTL_MS) return clone(cache);
  let doc = null;
  try {
    const found = await getCollection(COLLECTION).findOne({ key: DOC_KEY });
    if (found) doc = found;
  } catch (e) {
    // DB lỗi → dùng mặc định, trang Cài đặt vẫn mở được để báo tình trạng hệ thống.
    console.warn("[systemConfig] Không đọc được cấu hình:", e.message);
  }
  const merged = { ...clone(DEFAULTS), ...(doc || {}) };
  for (const p of LEAF_PATHS) {
    if (pick(merged, p) === undefined) project(merged, p, pick(DEFAULTS, p));
  }
  // Migrate key nền Ma Vương cũ trong DB sang demon-king-1..5. Ghi lại
  // ngay để GET /api/system/config và public-config cùng trả key chuẩn;
  // lỗi ghi DB không chặn đọc vì merged đã chuẩn hoá trong bộ nhớ/cache.
  const normalizedHomeBackground = normalizeHomeBackground(merged.site?.homeBackground);
  if (doc && normalizedHomeBackground !== merged.site?.homeBackground) {
    merged.site.homeBackground = normalizedHomeBackground;
    try {
      await getCollection(COLLECTION).updateOne(
        { key: DOC_KEY },
        { $set: { "site.homeBackground": normalizedHomeBackground } },
      );
    } catch (e) {
      console.warn("[systemConfig] Không migrate được key nền Ma Vương:", e.message);
    }
  }
  // Chuyển mặc định ảnh nền sang "school" đúng một lần cho DB cũ
  // (chưa có homeBackgroundVersion): chỉ đổi khi nền đang lưu là
  // preset cũ; URL tuỳ chỉnh/"none" của admin giữ nguyên. Ghi lại
  // version=1 để lần sau không ép nữa — admin đổi nền thoải mái.
  if (doc && !(Number(doc.site?.homeBackgroundVersion) >= 1)) {
    const cur = merged.site?.homeBackground;
    if (["forest", "hills", "rainbow", "night", "sunmoon", "island", "volcano", "alien", "snow", "desert", "undersea", "waterfall"].includes(cur)) {
      merged.site.homeBackground = "school";
    }
    merged.site.homeBackgroundVersion = 1;
    try {
      await getCollection(COLLECTION).updateOne(
        { key: DOC_KEY },
        { $set: { "site.homeBackground": merged.site.homeBackground, "site.homeBackgroundVersion": 1 } },
      );
    } catch (e) {
      console.warn("[systemConfig] Không ghi được mốc ảnh nền mặc định:", e.message);
    }
  }
  // Danh sách model AI là hằng số phía server (aiModelConfig.js) — gắn vào
  // bản trả về để trang Cài đặt hiển thị, KHÔNG lấy từ DB và KHÔNG ghi được
  // qua API (không nằm trong LEAF_PATHS, xem khai báo ở đầu file).
  merged.ai = { ...(merged.ai || {}), modelOptions: getGroqModelOptions() };
  cache = merged;
  cacheAt = Date.now();
  return clone(merged);
}

/**
 * Giá trị của 1 khoá cấu hình (đường dẫn "a.b").
 * `fresh: true` = bỏ qua bộ nhớ đệm, đọc thẳng DB — dùng cho các giá trị
 * phải có hiệu lực NGAY khi admin lưu (hiện tại: ai.model, xem
 * aiModelConfig.getEffectiveGroqModel).
 */
export async function get(path, { fresh = false } = {}) {
  return pick(await getConfig({ fresh }), path);
}

/** Cờ bật/tắt — dùng cho các luồng thông báo. */
export async function isOn(path) {
  return (await get(path)) === true;
}

/** Ghi cấu hình. Trả về cấu hình mới + danh sách khoá thay đổi. */
export async function updateConfig(patch, actor = null) {
  const current = await getConfig();
  const requestedHomeBackground = patch?.site?.homeBackground ?? patch?.["site.homeBackground"];
  // Backend lọc quyền nền Ma Vương, không tin client đã ẩn 5 thẻ. Chỉ chặn
  // khi actor đổi sang một key demon-king-* (kể cả gửi key cũ); lưu cấu hình
  // khác trong lúc nền Ma Vương đang là giá trị hiện hành không bị chặn.
  if (
    requestedHomeBackground !== undefined
    && isDemonKingHomeBackground(requestedHomeBackground)
    && normalizeHomeBackground(requestedHomeBackground) !== normalizeHomeBackground(current.site?.homeBackground)
  ) {
    const permissions = actor?.role
      ? await getRolePermissionsCached(actor.role).catch(() => [])
      : [];
    if (!permissions.includes("background_home_demon_king.view") && !permissions.includes("*")) {
      const err = new Error("Bạn chưa có quyền background_home_demon_king.view để chọn ảnh nền Học viện Ma Vương");
      err.status = 403;
      throw err;
    }
  }
  // Anime Theme chỉ admin có anime_theme.view mới được lưu/áp dụng lên web,
  // kể cả khi client khác cố gửi patch thẳng qua API cấu hình.
  const touchesAnimeTheme = Object.keys(patch || {}).some(
    (k) => k === "animeTheme" || k.startsWith("animeTheme."),
  );
  if (touchesAnimeTheme) {
    const permissions = actor?.role
      ? await getRolePermissionsCached(actor.role).catch(() => [])
      : [];
    if (actor?.role !== "admin" || (!permissions.includes("anime_theme.view") && !permissions.includes("*"))) {
      const err = new Error("Bạn chưa có quyền anime_theme.view để áp dụng Anime Theme lên web");
      err.status = 403;
      throw err;
    }
  }
  // Địa chỉ tự động hoá nội bộ (n8n/Tailscale): chỉ admin được đổi,
  // kể cả khi giáo viên có settings.edit và gửi patch thẳng qua API.
  const touchesAutomation = Object.keys(patch || {}).some(
    (k) => k === "automation" || k.startsWith("automation."),
  );
  if (touchesAutomation && actor?.role !== "admin") {
    // Địa chỉ nội bộ (n8nUrl/webhookUrl) bị ẩn (rỗng) khi trả cho vai
    // không phải admin — client gửi lại nguyên cấu hình thì hai trường
    // này rỗng: đó là bản echo đã ẩn, bỏ qua chứ không coi là cố xoá.
    // Chỉ khi gửi giá trị KHÁC RỖNG mà khác đang lưu mới là cố thay đổi.
    for (const key of ["n8nUrl", "webhookUrl"]) {
      const requested = patch?.automation?.[key] ?? patch?.[`automation.${key}`];
      const req = String(requested || "").trim().replace(/\/+$/, "");
      const cur = String(current.automation?.[key] || "").trim().replace(/\/+$/, "");
      if (req && req !== cur) {
        const err = new Error("Chỉ quản trị viên mới được thay đổi địa chỉ tự động hoá nội bộ");
        err.status = 403;
        throw err;
      }
    }
    // Lá automation.* khác (công tắc/giờ/cooldown) mà gửi giá trị khác
    // đang lưu cũng là cố thay đổi → 403 rõ ràng thay vì lặng lẽ bỏ qua
    // khiến người gửi tưởng đã lưu. Gửi lại nguyên giá trị hiện hành
    // (form cấu hình chung) thì không sao.
    const requestedLeaves = { ...(patch.automation || {}) };
    for (const k of Object.keys(patch)) {
      if (k.startsWith("automation.")) requestedLeaves[k.slice("automation.".length)] = patch[k];
    }
    for (const [key, value] of Object.entries(requestedLeaves)) {
      if (key === "n8nUrl" || key === "webhookUrl") continue;
      const path = `automation.${key}`;
      if (!LEAF_PATHS.includes(path)) continue;
      if (clampAutomationValue(key, value) !== pick(current, path)) {
        const err = new Error("Chỉ quản trị viên mới được thay đổi cấu hình tự động hoá");
        err.status = 403;
        throw err;
      }
    }
    // Patch automation của vai khác bị bỏ qua toàn bộ nhánh (không
    // xoá/ghi đè giá trị đang lưu).
    if (patch.automation) delete patch.automation;
    for (const k of Object.keys(patch)) {
      if (k.startsWith("automation.")) delete patch[k];
    }
  }
  const { next, changed, ignored } = mergeConfig(current, patch);
  if (!changed.length) return { config: next, changed, ignored, updated: false };

  // Ghi ĐỦ mọi lá whitelist (LEAF_PATHS) xuống DB — trước đây doc liệt kê
  // tay từng nhóm nên ai.modelTutor/modelLesson/modelQuiz/modelAdmin và
  // automation.n8nUrl bị rớt khỏi bản ghi: trang Quản lý AI bấm lưu báo
  // thành công nhưng tải lại là mất, và mọi lần lưu cấu hình khác cũng xoá
  // theo. Liệt kê theo LEAF_PATHS thì thêm khoá mới vào DEFAULTS là tự
  // được lưu; ai.modelOptions (hằng số hiển thị, không phải lá) vẫn bị loại.
  const doc = {
    key: DOC_KEY,
    updatedAt: new Date().toISOString(),
    updatedBy: actor ? { id: actor.sub || null, name: actor.name || null, role: actor.role || null } : null,
  };
  for (const p of LEAF_PATHS) project(doc, p, pick(next, p));
  await getCollection(COLLECTION).updateOne(
    { key: DOC_KEY },
    { $set: doc, $setOnInsert: { createdAt: new Date().toISOString() } },
    { upsert: true },
  );
  cache = null; // mất hiệu lực cache để lần đọc kế tiếp thấy giá trị mới
  return { config: next, changed, ignored, updated: true };
}

/**
 * Cấu hình công khai cho client (trang chủ/APP nào cũng đọc được để hiện banner
 * bảo trì, tên site, favicon). KHÔNG chứa gì nhạy cảm — chỉ 4 nhóm đã whitelist.
 */
export async function getPublicConfig() {
  const c = await getConfig();
  return {
    site: {
      name: c.site.name,
      supportContact: c.site.supportContact || "",
      logoUrl: c.site.logoUrl,
      faviconUrl: c.site.faviconUrl,
      bannerEnabled: c.site.bannerEnabled === true,
      bannerImageUrl: c.site.bannerImageUrl || "",
      bannerTitle: c.site.bannerTitle || "",
      bannerSubtitle: c.site.bannerSubtitle || "",
      bannerLinkUrl: c.site.bannerLinkUrl || "",
      parentBannerEnabled: c.site.parentBannerEnabled === true,
      parentBannerImageUrl: c.site.parentBannerImageUrl || "",
      parentBannerTitle: c.site.parentBannerTitle || "",
      parentBannerSubtitle: c.site.parentBannerSubtitle || "",
      parentBannerLinkUrl: c.site.parentBannerLinkUrl || "",
      registrationOpen: c.site.registrationOpen !== false,
      homeBackground: normalizeHomeBackground(c.site.homeBackground) || "school",
    },
    maintenance: c.maintenance,
    animeTheme: {
      enabled: c.animeTheme?.enabled === true,
      applyHome: c.animeTheme?.applyHome !== false,
      applyToast: c.animeTheme?.applyToast !== false,
      loadingStyle: c.animeTheme?.loadingStyle === "summon" ? "summon" : "current",
      preset: c.animeTheme?.preset || "goc",
      hue: Number.isFinite(Number(c.animeTheme?.hue)) ? Number(c.animeTheme.hue) : 0,
      sat: Number.isFinite(Number(c.animeTheme?.sat)) ? Number(c.animeTheme.sat) : 1,
      light: Number.isFinite(Number(c.animeTheme?.light)) ? Number(c.animeTheme.light) : 1,
      contrast: Number.isFinite(Number(c.animeTheme?.contrast)) ? Number(c.animeTheme.contrast) : 1,
      speed: Number.isFinite(Number(c.animeTheme?.speed)) ? Number(c.animeTheme.speed) : 1,
    },
  };
}

export const CONFIG_LEAF_PATHS = LEAF_PATHS;

// services/aiModelConfig.js
//
// Chọn MODEL AI từ trang Cài đặt quản trị (Nguyên yêu cầu 2026-11-10): danh
// sách model cấu hình sẵn, model đang dùng lưu ở system_config (khoá
// `ai.model`) — admin đổi ở dashboard là backend dùng ngay, KHÔNG cần sửa
// biến môi trường hay deploy lại (khác hẳn GROQ_MODEL vốn là giá trị khởi
// động).
//
// Nguyên tắc:
//  - Chỉ các model trong GROQ_MODELS mới được chọn/lưu (whitelist ở
//    systemConfigService ép kiểu về giá trị hợp lệ gần nhất).
//  - Model HIỆU LỰC = giá trị admin đã chọn trong DB; CHƯA chọn (rỗng) thì
//    dùng GROQ_MODEL của env như trước — hành vi mặc định không đổi.
//  - Chỉ áp dụng cho đường Groq: Ollama Cloud / AI Service vẫn dùng model
//    của env như cũ (trang Cài đặt ghi rõ điều này).

import { config } from "../config.js";
import { get as getConfigValue } from "./systemConfigService.js";

/**
 * Danh sách model cho admin chọn. Ba model đều thuộc gói miễn phí của Groq
 * (mỗi model một bể hạn mức riêng: 30 lượt/phút, 1.000 lượt/ngày, 200K
 * token/ngày) nên đổi model cũng là cách nới hạn mức trong ngày.
 * `limits` là số liệu free tier CÔNG KHAI tại console.groq.com/docs/rate-limits
 * (kiểm chứng 2026-11-10) — chỉ để hiển thị cho admin, không dùng để tính toán.
 */
export const GROQ_MODELS = [
  {
    id: "openai/gpt-oss-20b",
    label: "GPT-OSS 20B",
    note: "Đang dùng mặc định — nhanh, nhẹ, đủ cho chat và sinh câu hỏi.",
    limits: "30 lượt/phút · 1.000 lượt/ngày · 200K token/ngày",
  },
  {
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    note: "Bản lớn hơn — trả lời sâu hơn, chậm hơn một chút.",
    limits: "30 lượt/phút · 1.000 lượt/ngày · 200K token/ngày",
  },
  {
    id: "qwen/qwen3.8-27b",
    label: "Qwen 3.8 27B",
    note: "Lựa chọn khác hãng — tiếng Việt tốt. (Model xem trước: Groq có thể ngừng không báo trước.)",
    limits: "30 lượt/phút · 1.000 lượt/ngày · 200K token/ngày",
  },
];

/**
 * Hạn mức NGÀY mặc định của Groq free tier, TÍNH THEO TỪNG MODEL
 * (console.groq.com/docs/rate-limits, kiểm chứng 2026-11-10): 200.000
 * token/ngày (gộp đầu vào + đầu ra) và 1.000 request/ngày. Đây là số để
 * aiUsageService tính "credit còn lại" hiển thị trong khung chat. Admin
 * ghi đè được bằng `ai.dailyTokenLimit` / `ai.dailyRequestLimit` trong
 * system_config (khi Groq đổi hạn mức hoặc đổi gói thì sửa cấu hình,
 * KHÔNG sửa code) — xem getGroqDailyLimits().
 */
export const GROQ_DAILY_LIMIT_DEFAULTS = { tokensPerDay: 200_000, requestsPerDay: 1_000 };

/**
 * Hạn mức ngày hiệu lực: ưu tiên giá trị admin đã lưu trong system_config,
 * chưa lưu/không hợp lệ thì dùng mặc định free tier ở trên. Lỗi đọc cấu
 * hình → mặc định (hiển thị credit không bao giờ được làm hỏng chat).
 */
export async function getGroqDailyLimits() {
  let { tokensPerDay, requestsPerDay } = GROQ_DAILY_LIMIT_DEFAULTS;
  try {
    const t = Number(await getConfigValue("ai.dailyTokenLimit"));
    if (Number.isFinite(t) && t > 0) tokensPerDay = Math.round(t);
    const r = Number(await getConfigValue("ai.dailyRequestLimit"));
    if (Number.isFinite(r) && r > 0) requestsPerDay = Math.round(r);
  } catch {
    // đọc cấu hình lỗi → giữ mặc định
  }
  return { tokensPerDay, requestsPerDay };
}

/**
 * Model RIÊNG theo tính năng (trang Quản lý AI): mỗi tính năng có một khoá
 * cấu hình riêng trong system_config; để trống = dùng model chung
 * (`ai.model` → GROQ_MODEL của env). Chỉ áp dụng đường Groq, giống
 * `ai.model`. Danh sách khoá phải khớp DEFAULTS + coerce() trong
 * systemConfigService và các call-site gắn `purpose` trong
 * aiDirectService/aiToolUseService.
 */
export const AI_MODEL_PURPOSE_KEYS = {
  tutor: "ai.modelTutor",   // AI Bạn Học (chat học sinh + giải thích bài)
  lesson: "ai.modelLesson", // AI tạo bài học (AI Lesson Creator)
  quiz: "ai.modelQuiz",     // AI tạo câu hỏi / bộ đề
  admin: "ai.modelAdmin",   // Tra cứu AI của admin (tool-use)
  assistant: "ai.modelAssistant", // Trợ lí Sao Nhỏ giao việc (parse lệnh)
};

/**
 * Model hiệu lực cho MỘT tính năng: ưu tiên model riêng của tính năng đó;
 * chưa đặt/không hợp lệ → model chung (getEffectiveGroqModel). `purpose`
 * lạ/không có → model chung.
 */
export async function getEffectiveGroqModelFor(purpose) {
  const key = AI_MODEL_PURPOSE_KEYS[purpose];
  if (key) {
    try {
      const chosen = String((await getConfigValue(key, { fresh: true })) || "").trim();
      if (chosen && isGroqModelAllowed(chosen)) return chosen;
    } catch {
      // đọc cấu hình lỗi → lùi về model chung, AI vẫn chạy
    }
  }
  return getEffectiveGroqModel();
}

/**
 * Toàn cảnh cấu hình model cho trang Quản lý AI: model đã đặt (configured,
 * "" = chưa đặt) + model hiệu lực (effective) của model chung và từng tính
 * năng, kèm danh sách model được phép chọn.
 */
export async function getAiModelSettings() {
  const globalEffective = await getEffectiveGroqModel();
  const read = async (key) => {
    try {
      const v = String((await getConfigValue(key, { fresh: true })) || "").trim();
      return isGroqModelAllowed(v) ? v : "";
    } catch {
      return "";
    }
  };
  const purposes = {};
  for (const [purpose, key] of Object.entries(AI_MODEL_PURPOSE_KEYS)) {
    const configured = await read(key);
    purposes[purpose] = {
      configured,
      effective: configured || globalEffective,
    };
  }
  return {
    options: getGroqModelOptions(),
    envDefault: config.groq.model || "",
    global: { configured: await read("ai.model"), effective: globalEffective },
    purposes,
  };
}

/** true nếu id nằm trong danh sách được phép chọn. */
export function isGroqModelAllowed(id) {
  return GROQ_MODELS.some((m) => m.id === id);
}

/** Bản sao danh sách model — dùng khi gắn vào cấu hình trả cho frontend. */
export function getGroqModelOptions() {
  return GROQ_MODELS.map((m) => ({ ...m }));
}

/**
 * Model Groq HIỆU LỰC cho lượt gọi sắp tới: ưu tiên lựa chọn của admin trong
 * DB; chưa chọn hoặc giá trị lạ thì quay về GROQ_MODEL (env). Đọc thẳng
 * system_config ở MỖI lượt gọi (bỏ qua bộ nhớ đệm 10 giây của cấu hình
 * chung) để admin bấm lưu là lượt gọi kế tiếp dùng model mới ngay.
 */
export async function getEffectiveGroqModel() {
  let chosen = "";
  try {
    chosen = String((await getConfigValue("ai.model", { fresh: true })) || "").trim();
  } catch {
    chosen = ""; // đọc cấu hình lỗi → dùng env, AI vẫn chạy
  }
  if (chosen && isGroqModelAllowed(chosen)) return chosen;
  return config.groq.model;
}

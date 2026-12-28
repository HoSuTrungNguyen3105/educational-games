// services/portfolioLogic.js
//
// Phần THUẦN của portfolio (mục 8): chuẩn hoá đầu vào, không chạm DB —
// tách riêng như automationLogic để scripts/check-ai-tutor-portfolio.mjs
// kiểm chứng được mà không cần MongoDB. portfolioService import + re-export.

import { httpError } from "../utils/response.js";

export const ENTRY_KINDS = ["work", "art", "project", "certificate", "other"];
export const KIND_LABEL = {
  work: "Bài làm", art: "Tranh / sáng tạo", project: "Dự án",
  certificate: "Chứng nhận", other: "Khác",
  assignment: "Bài tập đã nộp", game: "Trò chơi điểm cao",
  lesson: "Bài học hoàn thành", achievement: "Thành tựu",
};

/** Chỉ nhận URL http/https (chặn javascript:/data: trong link/ảnh bé dán). */
export function safeHttpUrl(value) {
  const s = String(value || "").trim().slice(0, 500);
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Chuẩn hoá mục bé tự thêm — ném httpError 400 khi thiếu tiêu đề. */
export function normalizeEntryInput(body = {}) {
  const title = String(body.title || "").trim().slice(0, 120);
  if (!title) throw httpError("Tiêu đề mục portfolio là bắt buộc", 400);
  const kind = ENTRY_KINDS.includes(body.kind) ? body.kind : "work";
  return {
    title,
    description: String(body.description || "").trim().slice(0, 1000),
    kind,
    linkUrl: safeHttpUrl(body.linkUrl),
    imageUrl: safeHttpUrl(body.imageUrl),
  };
}

/** Chuẩn hoá comment — body bắt buộc, entryKey tuỳ chọn (gắn vào một mục). */
export function normalizeCommentInput(body = {}) {
  const text = String(body.body || "").trim().slice(0, 500);
  if (!text) throw httpError("Nội dung nhận xét là bắt buộc", 400);
  const entryKey = String(body.entryKey || "").trim().slice(0, 120) || null;
  return { body: text, entryKey };
}

/** Chuẩn hoá danh sách key ghim/ẩn (mảng chuỗi, khử trùng, trần 100). */
export function normalizeKeyList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((x) => typeof x === "string" && x.trim())
    .map((x) => x.trim().slice(0, 120)))].slice(0, 100);
}


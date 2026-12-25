// response.js — envelope + pagination DÙNG CHUNG cho mọi API quản trị.
//
// Hợp đồng thống nhất (mọi endpoint danh sách admin đều trả đúng cấu trúc
// này, client chỉ cần một cách đọc duy nhất):
//   { status, code, msg, data, pagination: {
//       current_page, per_page, total, total_pages,
//       from, to, count,                 // khoảng bản ghi đang trả + số lượng
//       has_prev, has_next,              // còn trang trước/sau không
//       prev_page, next_page,            // số trang trước/sau (null nếu không có)
//       keyword, sort_by, sort_dir, from_date, to_date, date_col } }
//
// Route danh sách mới: dùng sendList(res, items, { page, perPage, total })
// hoặc respondWithRange (rangeList.js) — không tự chế shape riêng nữa.

const DEFAULT_PAGINATION = {
  current_page: 1,
  per_page: 100,
  total: 0,
  total_pages: 1,
  from: 0,
  to: 0,
  count: 0,
  has_prev: false,
  has_next: false,
  prev_page: null,
  next_page: null,
  keyword: "",
  sort_by: "",
  sort_dir: "DESC",
  from_date: "",
  to_date: "",
  date_col: "created_at",
};

export function sendSuccess(res, data, msg = "success", pagination = null) {
  const body = { status: true, code: 200, msg, data };
  if (pagination) body.pagination = pagination;
  return res.json(body);
}

/**
 * Gửi một trang danh sách theo hợp đồng chung ở đầu file.
 * `items` là đoạn ĐÃ cắt của trang hiện tại; `total` là tổng sau lọc.
 * Truyền thêm from/to khi đoạn cắt theo khoảng bản ghi (?from=&to=)
 * thay vì theo page/perPage.
 */
export function sendList(res, items, { page, perPage, total, from, to, keyword, sortBy, sortDir, msg = "success" } = {}) {
  const list = Array.isArray(items) ? items : [];
  return sendSuccess(res, list, msg, buildPagination({
    page, perPage, total: total ?? list.length, from, to, count: list.length,
    keyword, sortBy, sortDir,
  }));
}

export function sendCreated(res, data, msg = "created") {
  return res.status(201).json({ status: true, code: 201, msg, data });
}

export function sendNoContent(res) {
  return res.status(204).end();
}

export function sendError(res, msg = "error", code = 400, extra = null) {
  const body = { status: false, code, msg, data: null };
  // Trường phụ (vd errorCode máy đọc được) — chỉ gắn khi caller truyền, giữ
  // nguyên shape mặc định cho mọi nơi dùng hiện có.
  if (extra && typeof extra === "object") Object.assign(body, extra);
  return res.status(code).json(body);
}

export function buildPagination({ page, perPage, total, from, to, count, keyword, sortBy, sortDir, fromDate, toDate, dateCol } = {}) {
  const p = { ...DEFAULT_PAGINATION };
  if (perPage != null) p.per_page = Math.max(1, Number(perPage) || 100);
  p.total = Math.max(0, Number(total) || 0);
  p.total_pages = Math.max(1, Math.ceil(p.total / p.per_page));

  // Trang hiện tại: caller truyền page, hoặc suy từ khoảng from/to.
  if (page != null) p.current_page = Number(page) || 1;
  else if (from != null) p.current_page = Math.floor((Math.max(1, Number(from) || 1) - 1) / p.per_page) + 1;
  p.current_page = Math.min(Math.max(1, p.current_page), p.total_pages);

  // Khoảng bản ghi đang trả (1-based) + số lượng của trang này.
  if (from != null || to != null) {
    p.from = p.total === 0 ? 0 : Math.max(1, Number(from) || 1);
    p.to = p.total === 0 ? 0 : Math.min(p.total, Number(to) || p.from + p.per_page - 1);
  } else if (p.total === 0) {
    p.from = 0;
    p.to = 0;
  } else {
    p.from = (p.current_page - 1) * p.per_page + 1;
    p.to = Math.min(p.total, p.current_page * p.per_page);
  }
  p.count = count != null
    ? Math.max(0, Number(count) || 0)
    : (p.to >= p.from && p.total > 0 ? p.to - p.from + 1 : 0);

  p.has_prev = p.current_page > 1;
  p.has_next = p.current_page < p.total_pages;
  p.prev_page = p.has_prev ? p.current_page - 1 : null;
  p.next_page = p.has_next ? p.current_page + 1 : null;

  if (keyword != null) p.keyword = keyword;
  if (sortBy != null) p.sort_by = sortBy;
  if (sortDir != null) p.sort_dir = String(sortDir).toUpperCase() === "ASC" ? "ASC" : "DESC";
  if (fromDate != null) p.from_date = fromDate;
  if (toDate != null) p.to_date = toDate;
  if (dateCol != null) p.date_col = dateCol;
  return p;
}

// ── Gộp từ httpError.js (refactor giảm số file, giữ nguyên logic) ──
// utils/response.js — Error gắn `status` để middleware lỗi trả đúng HTTP code.
// Trước đây reportService/parentService/scheduleService đều có bản sao local
// giống hệt nhau.

/** @param {string} message @param {number} status @returns {Error & { status: number }} */
export function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

// ── Gộp từ clientIp.js (refactor giảm số file, giữ nguyên logic) ──
// utils/response.js — đọc IP thật của client từ X-Forwarded-For (nhãn đầu),
// fallback sang req.ip / socket.remoteAddress; cắt 64 ký tự. Dùng chung cho
// aiBackendService và aiDirectService (trước đây mỗi file có bản sao local).

/** @param {import("express").Request} req @returns {string} */
export function clientIp(req) {
  const fwd = req?.headers?.["x-forwarded-for"];
  const raw = (typeof fwd === "string" && fwd) ? fwd.split(",")[0].trim() : req?.ip || req?.socket?.remoteAddress;
  return raw ? String(raw).replace(/^::ffff:/i, "").slice(0, 64) : "";
}

// ── Gộp từ rangeList.js (refactor giảm số file, giữ nguyên logic) ──
// rangeList.js — Phân đoạn danh sách quản trị bằng ?from=&to= (chỉ số bản ghi
// 1-based, bao gồm cả hai đầu: from=1&to=10 = 10 bản ghi đầu tiên).
//
// Chỉ đạo: MỌI endpoint DANH SÁCH phục vụ trang quản trị ở dashboard đều hỗ
// trợ from/to theo cùng một hợp đồng, qua helper này — không lặp logic ở
// từng route:
//   • Không có from lẫn to → { present: false } — route giữ NGUYÊN hành vi
//     và shape response hiện tại (không trang nào được gãy).
//   • Có from và/hoặc to → response envelope chung { status, code, msg }
//     kèm { data: [...đoạn đã cắt...], pagination } — total/from/to CHỈ nằm
//     trong pagination, không lặp ở cấp đầu.
//     from thiếu → 1; to thiếu → from + 9 (một "trang" 10 bản ghi).
//   • Giá trị không hợp lệ (không phải số nguyên, < 1, to < from) → 400 với
//     message rõ ràng.
//   • Cắt SAU khi endpoint đã sắp xếp/lọc như thường lệ (helper chỉ cắt
//     trên mảng cuối cùng route đã dựng), nên thứ tự bản ghi không đổi.
//
// NGOẠI LỆ có chủ đích (from/to đã có nghĩa khác từ trước, không đụng vào):
//   • GET /api/system/logs và GET /api/ai/chat-logs: from/to là bộ lọc
//     KHOẢNG NGÀY (from_date/to_date) mà trang Cài đặt / Lịch sử AI đang dùng.


const RANGE_PAGE_SIZE = 10;

function parsePositiveInt(raw) {
  const s = String(raw ?? "").trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

/**
 * Đọc from/to từ query. Trả:
 *   { present: false }                        — không có cả hai tham số
 *   { present: true, error }                  — có nhưng không hợp lệ
 *   { present: true, from, to }               — hợp lệ (đã điền mặc định)
 */
export function parseRange(query = {}) {
  const hasFrom = query.from !== undefined;
  const hasTo = query.to !== undefined;
  if (!hasFrom && !hasTo) return { present: false };

  let from = 1;
  let to;
  if (hasFrom) {
    from = parsePositiveInt(query.from);
    if (from === null) {
      return { present: true, error: "Tham số from phải là số nguyên >= 1 (chỉ số bản ghi bắt đầu, tính từ 1)" };
    }
  }
  if (hasTo) {
    to = parsePositiveInt(query.to);
    if (to === null) {
      return { present: true, error: "Tham số to phải là số nguyên >= 1 (chỉ số bản ghi kết thúc, tính từ 1)" };
    }
  } else {
    to = from + RANGE_PAGE_SIZE - 1;
  }
  if (to < from) {
    return { present: true, error: "Tham số to phải lớn hơn hoặc bằng from" };
  }
  return { present: true, from, to };
}

/** Cắt đoạn [from, to] (1-based, gồm cả hai đầu) khỏi mảng đã sắp xếp. */
export function sliceRange(items, range) {
  return items.slice(range.from - 1, range.to);
}

/**
 * Gửi response theo hợp đồng from/to: envelope chung + data đã cắt +
 * pagination (total/from/to CHỈ nằm trong pagination — client đọc
 * pagination.total / pagination.from / pagination.to như /api/games,
 * không lặp ở cấp đầu để response khỏi dư field).
 * `data` phải là đoạn ĐÃ cắt; `total` là tổng số bản ghi trước khi cắt.
 */
export function sendRangedList(res, data, range, total, msg = "success", extraPagination = null) {
  const size = Math.max(1, range.to - range.from + 1);
  // buildPagination tự suy current_page/has_prev/has_next/prev_page/
  // next_page/from/to/count theo hợp đồng chung (response.js).
  const pagination = buildPagination({
    perPage: size,
    total,
    from: range.from,
    to: Math.min(range.to, total),
    count: Array.isArray(data) ? data.length : undefined,
  });
  if (extraPagination) Object.assign(pagination, extraPagination);
  return res.json({
    status: true,
    code: 200,
    msg,
    data,
    pagination,
  });
}

/**
 * Điểm nối dùng chung cho các route có sẵn TOÀN BỘ danh sách trong bộ nhớ:
 *   if (respondWithRange(req, res, items)) return;
 *   sendSuccess(res, items, ...); // hành vi cũ khi không có from/to
 * Trả true khi đã gửi response (đoạn from/to hoặc lỗi 400); false khi
 * request không có from/to và route nên đi tiếp như cũ.
 */
export function respondWithRange(req, res, items, msg = "success", extraPagination = null) {
  const range = parseRange(req.query);
  if (!range.present) return false;
  if (range.error) {
    sendError(res, range.error, 400);
    return true;
  }
  sendRangedList(res, sliceRange(items, range), range, items.length, msg, extraPagination);
  return true;
}

/**
 * Thu thập đủ bản ghi cho đoạn [from, to] từ một service phân trang kiểu
 * page/perPage (trần mỗi trang thường bị cap ở 100): gọi liên tiếp các
 * trang cho tới khi đủ `to` bản ghi hoặc hết dữ liệu. Trả { items, total }
 * với items chứa tối đa `to` phần tử đầu (chưa cắt from — dùng sliceRange).
 */
export async function collectPagedRange(fetchPage, range, { pageSize = 100, maxPages = 200 } = {}) {
  const items = [];
  let total = 0;
  for (let page = 1; page <= maxPages; page++) {
    const r = await fetchPage(page, pageSize);
    total = r.total;
    items.push(...r.items);
    if (items.length >= Math.min(range.to, total) || r.items.length === 0) break;
  }
  return { items, total };
}

/**
 * Điểm nối cho route dùng service phân trang page/perPage: khi có from/to
 * thì thu thập + cắt + trả theo hợp đồng; không có thì trả false để route
 * giữ nguyên đường page/perPage hiện tại.
 *   if (await respondWithPagedRange(req, res, (page, perPage) => svc.list({ page, perPage }))) return;
 */
export async function respondWithPagedRange(req, res, fetchPage, msg = "success") {
  const range = parseRange(req.query);
  if (!range.present) return false;
  if (range.error) {
    sendError(res, range.error, 400);
    return true;
  }
  const { items, total } = await collectPagedRange(fetchPage, range);
  sendRangedList(res, sliceRange(items, range), range, total, msg);
  return true;
}

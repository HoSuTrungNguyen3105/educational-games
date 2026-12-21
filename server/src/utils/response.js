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

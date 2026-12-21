// Helper phân trang from/to dùng chung cho các trang quản lí (dashboard).
//
// Hợp đồng với server (server/src/utils/rangeList.js, PR #111): mọi API lấy
// DANH SÁCH ở khu quản trị chỉ nhận hai tham số phân trang `from`/`to`
// (số thứ tự bản ghi, tính từ 1) — KHÔNG dùng page/perPage/limit/offset nữa.
// Có from/to thì server trả envelope { data: [đoạn đã cắt], pagination }
// (total/from/to CHỈ nằm trong pagination); các service trong
// src/services/api.js chuẩn hoá kết quả có range về dạng
// { items, total, pagination } với total lấy từ pagination.total.
//
// Trang có UI phân trang thật: dùng rangeForPage(page, pageSize) và lấy tổng
// số bản ghi từ field `total` của kết quả để vẽ phân trang.
// Trang mà hành vi hiện tại cần TOÀN BỘ danh sách ở client (lọc/tìm kiếm/
// chọn tất cả/tổng hợp chạy trên toàn bộ dữ liệu, server chưa có params lọc
// tương ứng): dùng rangeAll() để xin một khoảng đủ rộng — hành vi hiển thị
// giữ nguyên, chỉ đổi cách truyền tham số phân trang.

/** Trần khoảng "lấy tất cả" — đủ lớn cho mọi danh sách quản trị hiện tại. */
export const FULL_LIST_TO = 10;

/** { from, to } cho trang `page` (tính từ 1) với `pageSize` bản ghi/trang. */
export function rangeForPage(page, pageSize = 10) {
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  const size = Math.max(1, Math.floor(Number(pageSize)) || 10);
  return { from: (p - 1) * size + 1, to: p * size };
}

/** Khoảng "lấy tất cả" cho các trang cần toàn bộ danh sách ở client. */
export function rangeAll() {
  return { from: 1, to: FULL_LIST_TO };
}

/**
 * Tổng số bản ghi từ kết quả đã chuẩn hoá của service ({ items, total,
 * pagination }) hoặc từ envelope thô ({ data, pagination }) — luôn ưu tiên
 * pagination.total (nguồn sự thật duy nhất phía server); field total ở cấp
 * đầu chỉ còn là giá trị đã chuẩn hoá phía client.
 */
export function rangeTotal(result, fallback = 0) {
  if (!result) return fallback;
  if (typeof result.pagination?.total === "number") return result.pagination.total;
  if (typeof result.total === "number") return result.total;
  if (Array.isArray(result.items)) return result.items.length;
  if (Array.isArray(result.data)) return result.data.length;
  if (Array.isArray(result)) return result.length;
  return fallback;
}

/**
 * Chuẩn hoá pagination từ server (hợp đồng chung ở
 * server/src/utils/response.js) về một shape duy nhất cho mọi trang admin:
 * { page, totalPages, perPage, total, from, to, count,
 *   hasPrev, hasNext, prevPage, nextPage }.
 * Server cũ thiếu next/prev thì tự suy từ current_page/total_pages.
 */
export function normalizePagination(pagination, fallbackTotal = 0) {
  const p = pagination && typeof pagination === "object" ? pagination : {};
  const total = typeof p.total === "number" ? p.total : fallbackTotal;
  const perPage = Math.max(1, Number(p.per_page) || 10);
  const totalPages = Math.max(1, Number(p.total_pages) || Math.ceil(total / perPage) || 1);
  const page = Math.min(Math.max(1, Number(p.current_page) || 1), totalPages);
  const from = typeof p.from === "number" ? p.from : (total === 0 ? 0 : (page - 1) * perPage + 1);
  const to = typeof p.to === "number" ? p.to : Math.min(total, page * perPage);
  return {
    page,
    totalPages,
    perPage,
    total,
    from,
    to,
    count: typeof p.count === "number" ? p.count : Math.max(0, to - from + (total > 0 ? 1 : 0)),
    hasPrev: typeof p.has_prev === "boolean" ? p.has_prev : page > 1,
    hasNext: typeof p.has_next === "boolean" ? p.has_next : page < totalPages,
    prevPage: p.prev_page ?? (page > 1 ? page - 1 : null),
    nextPage: p.next_page ?? (page < totalPages ? page + 1 : null),
  };
}

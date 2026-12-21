/**
 * test-pagination-contract.mjs — hợp đồng pagination dùng chung admin.
 * Chạy: node scripts/test-pagination-contract.mjs
 * Kiểm tra buildPagination/sendList/respondWithRange phía server và
 * normalizePagination phía client cho cùng một shape next/prev/số trang.
 */
import assert from "node:assert/strict";
import { buildPagination, sendList } from "../server/src/utils/response.js";
import { parseRange, respondWithRange } from "../server/src/utils/rangeList.js";
import { normalizePagination, rangeForPage } from "../src/lib/rangePagination.js";

function mockRes() {
  return {
    body: null,
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

// Trang giữa: có cả prev lẫn next, khoảng bản ghi đúng.
let p = buildPagination({ page: 2, perPage: 10, total: 35 });
assert.equal(p.current_page, 2);
assert.equal(p.total_pages, 4);
assert.equal(p.from, 11);
assert.equal(p.to, 20);
assert.equal(p.count, 10);
assert.equal(p.has_prev, true);
assert.equal(p.has_next, true);
assert.equal(p.prev_page, 1);
assert.equal(p.next_page, 3);

// Trang cuối: next tắt, count là phần dư.
p = buildPagination({ page: 4, perPage: 10, total: 35 });
assert.equal(p.from, 31);
assert.equal(p.to, 35);
assert.equal(p.count, 5);
assert.equal(p.has_next, false);
assert.equal(p.next_page, null);

// Rỗng + trang vượt quá đều kẹp về hợp lệ.
p = buildPagination({ page: 99, perPage: 10, total: 0 });
assert.equal(p.current_page, 1);
assert.equal(p.from, 0);
assert.equal(p.count, 0);
assert.equal(p.has_prev, false);
assert.equal(p.has_next, false);

// Cắt theo khoảng from/to: suy ra trang + next/prev.
p = buildPagination({ perPage: 10, total: 35, from: 21, to: 30, count: 10 });
assert.equal(p.current_page, 3);
assert.equal(p.prev_page, 2);
assert.equal(p.next_page, 4);

// sendList: envelope chung + pagination đầy đủ.
let res = mockRes();
sendList(res, [1, 2, 3], { page: 1, perPage: 10, total: 23 });
assert.equal(res.body.status, true);
assert.deepEqual(res.body.data, [1, 2, 3]);
assert.equal(res.body.pagination.count, 3);
assert.equal(res.body.pagination.next_page, 2);

// respondWithRange: có from/to thì cắt + pagination; không có thì nhường route.
res = mockRes();
const items = Array.from({ length: 25 }, (_, i) => i + 1);
assert.equal(respondWithRange({ query: { from: "11", to: "20" } }, res, items), true);
assert.deepEqual(res.body.data, items.slice(10, 20));
assert.equal(res.body.pagination.current_page, 2);
assert.equal(res.body.pagination.total, 25);
assert.equal(res.body.pagination.has_next, true);
assert.equal(respondWithRange({ query: {} }, mockRes(), items), false);
assert.equal(parseRange({ from: "0" }).error !== undefined, true);

// Client đọc cùng shape; server cũ thiếu next/prev vẫn suy đúng.
let n = normalizePagination(res.body.pagination);
assert.equal(n.page, 2);
assert.equal(n.totalPages, 3);
assert.equal(n.hasPrev, true);
assert.equal(n.nextPage, 3);
n = normalizePagination({ current_page: 1, per_page: 10, total: 5, total_pages: 1 });
assert.equal(n.hasNext, false);
assert.equal(n.count, 5);
assert.deepEqual(rangeForPage(3, 10), { from: 21, to: 30 });

console.log("pagination contract: OK");

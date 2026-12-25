import { Router } from "express";
import { clientIp } from "../utils/response.js";
import { getCollection } from "../db.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { parseBulkIds, bulkResultPayload } from "../utils/bulkDelete.js";
import { ObjectId } from "mongodb";

const router = Router();

/**
 * Theo dõi lỗi production phía client.
 *  POST   /api/client-errors  — client tự báo lỗi (không cần đăng nhập),
 *                               rate limit theo IP, cắt ngắn mọi trường.
 *  GET    /api/client-errors  — teacher/admin xem lỗi mới nhất (?limit=).
 *  DELETE /api/client-errors  — admin xoá toàn bộ.
 * Lưu collection `client_errors`, tự tỉa còn tối đa MAX_KEPT bản ghi.
 */

const MAX_KEPT = 1000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20; // tối đa 20 báo lỗi/phút/IP
const hits = new Map(); // ip -> [timestamps]

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear(); // tránh phình bộ nhớ khi bị quét IP
  return list.length > RATE_MAX;
}

const cut = (v, n) => String(v ?? "").slice(0, n);

router.post("/", async (req, res, next) => {
  try {
    const ip = cut(clientIp(req), 64);
    if (rateLimited(ip)) return sendError(res, "Báo lỗi quá nhanh, thử lại sau", 429);
    const body = req.body || {};
    const message = cut(body.message, 500).trim();
    if (!message) return sendError(res, "Thiếu message", 400);
    const doc = {
      message,
      stack: cut(body.stack, 4000),
      url: cut(body.url, 500),
      userAgent: cut(body.userAgent || req.headers["user-agent"], 300),
      source: cut(body.source, 40) || "window.onerror",
      ip,
      createdAt: new Date(),
    };
    const col = getCollection("client_errors");
    await col.insertOne(doc);
    // Tỉa bớt bản ghi cũ nhất khi vượt trần (không chặn response nếu lỗi).
    col.countDocuments().then(async (total) => {
      if (total <= MAX_KEPT) return;
      const old = await col.find({}, { projection: { _id: 1 } })
        .sort({ createdAt: 1 }).limit(total - MAX_KEPT).toArray();
      if (old.length) await col.deleteMany({ _id: { $in: old.map((d) => d._id) } });
    }).catch(() => {});
    sendSuccess(res, { received: true });
  } catch (e) {
    next(e);
  }
});

router.get("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
    const col = getCollection("client_errors");
    const [items, total] = await Promise.all([
      col.find({}).sort({ createdAt: -1 }).limit(limit).toArray(),
      col.countDocuments(),
    ]);
    sendSuccess(res, {
      total,
      items: items.map((d) => ({
        id: String(d._id),
        message: d.message,
        stack: d.stack || "",
        url: d.url || "",
        userAgent: d.userAgent || "",
        source: d.source || "",
        createdAt: d.createdAt,
      })),
    });
  } catch (e) {
    next(e);
  }
});

router.delete("/bulk", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const valid = parsed.ids.filter((id) => ObjectId.isValid(id));
    const col = getCollection("client_errors");
    const rows = valid.length ? await col.find({ _id: { $in: valid.map((id) => new ObjectId(id)) } }).project({ _id: 1 }).toArray() : [];
    const deleted = rows.map((r) => String(r._id));
    if (deleted.length) await col.deleteMany({ _id: { $in: deleted.map((id) => new ObjectId(id)) } });
    const set = new Set(deleted);
    const failed = parsed.ids.filter((id) => !set.has(id)).map((id) => ({ id, error: "Không tìm thấy bản ghi lỗi" }));
    sendSuccess(res, bulkResultPayload({ deleted, failed }), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

router.delete("/", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const r = await getCollection("client_errors").deleteMany({});
    sendSuccess(res, { deleted: r.deletedCount || 0 });
  } catch (e) {
    next(e);
  }
});

export default router;

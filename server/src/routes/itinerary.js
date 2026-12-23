// itinerary.js — lịch trình 1 ngày theo tài khoản (trang solenlichtrinh.html).
// Một cấu hình JSON cho mỗi user, trường ngắn: title/date/items/backups,
// mỗi điểm: time/type/name/addr/note/closed/backups. Nhận cả khóa tiếng
// Việt cũ (tieuDe/ngay/lichTrinh/duPhongChung...) để import bản local cũ.
import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { getCollection } from "../db.js";
import { sendSuccess, sendError } from "../utils/response.js";

const router = Router();
const col = () => getCollection("itineraries");
const str = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).slice(0, max) : "");
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);

function place(p) {
  if (!isObj(p) || !str(p.name ?? p.ten, 200).trim()) throw Error('mỗi điểm/quán cần có "name"');
  return {
    name: str(p.name ?? p.ten, 200),
    addr: str(p.addr ?? p.diaChi, 300),
    note: str(p.note ?? p.ghiChu, 500),
    closed: (p.closed ?? p.dongCua) === true,
  };
}
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function normItinerary(d) {
  const items = d?.items ?? d?.lichTrinh;
  if (!isObj(d) || !Array.isArray(items)) throw Error('thiếu danh sách "items"');
  return {
    title: str(d.title ?? d.tieuDe, 200) || "Lịch trình 1 ngày",
    date: str(d.date ?? d.ngay, 20),
    items: list(items, 100).map((s) => ({
      ...place(s),
      time: str(s.time ?? s.gio, 10),
      type: ["an", "choi", "khac"].includes(s.type ?? s.loai) ? (s.type ?? s.loai) : "khac",
      backups: list(s.backups ?? s.duPhong, 20).map(place),
    })),
    backups: list(d.backups ?? d.duPhongChung, 50).map(place),
  };
}

router.get("/", authenticate, async (req, res, next) => {
  try {
    const doc = await col().findOne({ userId: req.user.sub }, { projection: { _id: 0, userId: 0, updatedAt: 0 } });
    sendSuccess(res, doc || null);
  } catch (e) { next(e); }
});

router.put("/", authenticate, async (req, res) => {
  let cfg;
  try { cfg = normItinerary(req.body?.data ?? req.body); }
  catch (e) { return sendError(res, e.message, 400); }
  await col().updateOne(
    { userId: req.user.sub },
    { $set: { ...cfg, updatedAt: new Date() } },
    { upsert: true },
  );
  sendSuccess(res, cfg);
});

router.delete("/", authenticate, async (req, res, next) => {
  try {
    await col().deleteOne({ userId: req.user.sub });
    sendSuccess(res, null);
  } catch (e) { next(e); }
});

export default router;

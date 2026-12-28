import { Router } from "express";
import { getCollection } from "../db.js";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { uid } from "../utils/id.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";

const router = Router();
const COLLECTION = "wrong_answers";
const cut = (v, n) => String(v ?? "").trim().slice(0, n);
const pub = ({ _id, userId, ...rest }) => rest;

/**
 * Sổ câu sai của học sinh — sai đâu ôn đó.
 *  POST   /api/wrong-answers            lưu 1 câu sai (chống trùng:
 *                                       cùng user+câu hỏi+đáp án đúng
 *                                       thì tăng count, cập nhật lastAt)
 *  GET    /api/wrong-answers?subject=   câu sai của mình, mới nhất trước
 *  DELETE /api/wrong-answers/bulk       xoá hàng loạt khỏi sổ
 *  POST   /api/wrong-answers/:id/mastered  đánh dấu đã thuộc (xoá khỏi sổ)
 * Mọi thao tác chỉ đụng dữ liệu của chính người đăng nhập.
 */
router.use(authenticate);

router.post("/", async (req, res, next) => {
  try {
    const body = req.body || {};
    const question = cut(body.question, 1000);
    const correctAnswer = cut(body.correctAnswer, 500);
    if (!question || !correctAnswer) {
      return sendError(res, "Thiếu câu hỏi hoặc đáp án đúng", 400);
    }
    const userId = req.user.sub;
    const col = getCollection(COLLECTION);
    const now = new Date();
    const existing = await col.findOne({ userId, question, correctAnswer });
    if (existing) {
      await col.updateOne(
        { id: existing.id },
        {
          $inc: { count: 1 },
          $set: {
            lastAt: now,
            // Ôn cách quãng (mục 2): sai lại → hẹn ôn ngày mai, streak về 0.
            streak: 0, intervalDays: 1, dueAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
            yourAnswer: cut(body.yourAnswer, 500) || existing.yourAnswer || "",
            subject: cut(body.subject, 80) || existing.subject || "",
            source: cut(body.source, 120) || existing.source || "",
          },
        },
      );
      const updated = await col.findOne({ id: existing.id });
      return sendSuccess(res, { item: pub(updated), duplicate: true });
    }
    const doc = {
      id: uid("wa"),
      userId,
      question,
      correctAnswer,
      yourAnswer: cut(body.yourAnswer, 500),
      subject: cut(body.subject, 80),
      source: cut(body.source, 120),
      count: 1,
      streak: 0, intervalDays: 1, dueAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      createdAt: now,
      lastAt: now,
    };
    await col.insertOne(doc);
    sendSuccess(res, { item: pub(doc), duplicate: false });
  } catch (e) { next(e); }
});

router.get("/", async (req, res, next) => {
  try {
    const filter = { userId: req.user.sub };
    const subject = cut(req.query.subject, 80);
    if (subject) filter.subject = subject;
    const items = await getCollection(COLLECTION)
      .find(filter)
      .sort({ lastAt: -1 })
      .limit(500)
      .toArray();
    const subjects = [...new Set(items.map((i) => i.subject).filter(Boolean))];
    sendSuccess(res, { items: items.map(pub), total: items.length, subjects });
  } catch (e) { next(e); }
});

async function removeOwn(req, res) {
  const result = await getCollection(COLLECTION).deleteOne({
    id: String(req.params.id || ""),
    userId: req.user.sub,
  });
  if (!result.deletedCount) {
    sendError(res, "Không tìm thấy câu sai này trong sổ của bé", 404);
    return false;
  }
  return true;
}

router.delete("/bulk", async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const col = getCollection(COLLECTION);
    const rows = await col.find({ id: { $in: parsed.ids }, userId: req.user.sub }).project({ id: 1 }).toArray();
    const deleted = [...new Set(rows.map((r) => r.id))];
    if (deleted.length) await col.deleteMany({ id: { $in: deleted }, userId: req.user.sub });
    const set = new Set(deleted);
    const failed = parsed.ids.filter((id) => !set.has(id)).map((id) => ({ id, error: "Không tìm thấy câu sai này trong sổ của bé" }));
    sendSuccess(res, bulkResultPayload({ deleted, failed }), "Đã xử lý xóa hàng loạt");
  } catch (e) { next(e); }
});

router.post("/:id/mastered", async (req, res, next) => {
  try {
    if (await removeOwn(req, res)) {
      sendSuccess(res, { mastered: true, message: "Giỏi lắm! Câu này đã thuộc rồi 🎉" });
    }
  } catch (e) { next(e); }
});

export default router;

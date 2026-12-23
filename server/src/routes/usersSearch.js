import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { getCollection } from "../db.js";
import { sendSuccess, sendError, buildPagination } from "../utils/response.js";

const router = Router();
// Chỉ trả trường client thật sự dùng (TeacherChat/AiStudentAnalysis/hồ sơ
// đối tác chat) — trước đây trả nguyên document user trừ passwordHash.
const FIELDS = { _id: 0, id: 1, username: 1, name: 1, role: 1, email: 1, avatar: 1, classId: 1, className: 1, grade: 1 };

router.get("/search", authenticate, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    if (q.length < 2) return sendSuccess(res, []);
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const cond = [
      { id: { $ne: req.user.sub } },
      { $or: [{ name: rx }, { username: rx }, { email: rx }] },
    ];
    if (req.user.role !== "admin") cond.push({ role: { $in: ["student", "teacher"] } });
    const users = await getCollection("users")
      .find({ $and: cond }, { projection: FIELDS })
      .limit(20)
      .toArray();
    sendSuccess(res, users, "success", buildPagination({ total: users.length, keyword: q }));
  } catch (e) { next(e); }
});

router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const user = await getCollection("users").findOne({ id: req.params.id }, { projection: FIELDS });
    if (!user) return sendError(res, "Không tìm thấy người dùng", 404);
    sendSuccess(res, user);
  } catch (e) { next(e); }
});

export default router;

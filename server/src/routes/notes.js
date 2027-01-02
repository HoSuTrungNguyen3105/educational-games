import { Router } from "express";
import { getCollection } from "../db.js";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";

// Sổ ghi chú đồng bộ theo tài khoản: mỗi user một bản { userId, notes, updatedAt }.
// Client (NotesPage) merge theo id/updatedAt với bản local rồi PUT toàn bộ danh sách.
const router = Router();
const MAX_NOTES = 500;

function cleanNotes(raw) {
  if (!Array.isArray(raw)) return null;
  if (raw.length > MAX_NOTES) return null;
  const out = [];
  for (const n of raw) {
    if (!n || typeof n !== "object" || !String(n.id || "").trim()) continue;
    const note = { ...n, id: String(n.id).slice(0, 80) };
    for (const k of Object.keys(note)) {
      if (typeof note[k] === "string") note[k] = note[k].slice(0, 20000);
    }
    out.push(note);
  }
  return out;
}

router.get("/me", authenticate, async (req, res) => {
  try {
    const doc = await getCollection("userNotes").findOne({ userId: req.user.sub });
    sendSuccess(res, { notes: doc?.notes || [], updatedAt: doc?.updatedAt || null });
  } catch (e) { sendError(res, e.message || "Không tải được ghi chú", 500); }
});

router.put("/me", authenticate, async (req, res) => {
  try {
    const notes = cleanNotes(req.body?.notes);
    if (!notes) return sendError(res, `Danh sách ghi chú không hợp lệ (tối đa ${MAX_NOTES} ghi chú)`, 400);
    const updatedAt = new Date().toISOString();
    await getCollection("userNotes").updateOne(
      { userId: req.user.sub },
      { $set: { userId: req.user.sub, notes, updatedAt } },
      { upsert: true },
    );
    sendSuccess(res, { notes, updatedAt }, "Đã đồng bộ ghi chú");
  } catch (e) { sendError(res, e.message || "Không đồng bộ được ghi chú", 500); }
});

export default router;

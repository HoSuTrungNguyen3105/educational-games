// routes/branchingNovels.js — Tiểu thuyết phân nhánh AI (admin/giáo viên).
// Collection branching_novels; mỗi truyện thuộc một chủ sở hữu (admin xem tất cả).
import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { getCollection } from "../db.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import {
  LIMITS, makeId, normalizeStory, aiGenerateStory, aiGenerateChoices, aiExpandChoice,
} from "../services/branchingNovelService.js";

const router = Router();
router.use(authenticate, requireRoles("admin", "teacher"));
const COL = "branching_novels";
const ownerOf = (req) => String(req.user?.sub || req.user?.id || req.user?.username || "");
const isAdmin = (req) => req.user?.role === "admin";

// Giới hạn gọi AI: 10 lượt/phút/người dùng (chống lạm dụng token).
const aiHits = new Map();
function aiRateLimit(req, res, next) {
  const key = ownerOf(req); const now = Date.now();
  const hits = (aiHits.get(key) || []).filter((t) => now - t < 60_000);
  if (hits.length >= 10) return sendError(res, "Bạn gọi AI quá nhiều trong thời gian ngắn. Đợi một lát rồi thử lại.", 429);
  hits.push(now); aiHits.set(key, hits); next();
}

async function loadStory(req, res) {
  const doc = await getCollection(COL).findOne({ id: req.params.id });
  if (!doc || (!isAdmin(req) && doc.ownerId !== ownerOf(req))) {
    sendError(res, "Không tìm thấy truyện.", 404); return null;
  }
  return doc;
}
const strip = ({ _id, ...rest }) => rest;
async function save(doc) {
  doc.updatedAt = new Date();
  await getCollection(COL).updateOne({ id: doc.id }, { $set: strip(doc) }, { upsert: true });
  return strip(doc);
}
function fail(res, e) {
  const code = Number(e?.httpCode) || 400;
  return sendError(res, e?.message || "Đã xảy ra lỗi. Hãy thử lại.", code >= 400 && code < 600 ? code : 400);
}

router.get("/", async (req, res) => {
  const q = isAdmin(req) ? {} : { ownerId: ownerOf(req) };
  const items = await getCollection(COL).find(q).sort({ updatedAt: -1 }).limit(100).toArray();
  sendSuccess(res, items.map((d) => ({
    id: d.id, title: d.title, description: d.description, genre: d.genre,
    nodeCount: (d.nodes || []).length, choiceCount: (d.choices || []).length,
    endingCount: (d.nodes || []).filter((n) => n.isEnding).length,
    ownerId: d.ownerId, createdAt: d.createdAt, updatedAt: d.updatedAt,
  })));
});

router.post("/generate", aiRateLimit, async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || "").trim().slice(0, LIMITS.prompt);
    const genre = String(req.body?.genre || "").trim().slice(0, LIMITS.genre);
    if (prompt.length < 10) return sendError(res, "Hãy mô tả ý tưởng truyện ít nhất 10 ký tự.", 400);
    const story = await aiGenerateStory({ prompt, genre });
    const doc = { ...story, id: makeId("bn"), ownerId: ownerOf(req), createdAt: new Date(), updatedAt: new Date() };
    await getCollection(COL).insertOne({ ...doc });
    sendCreated(res, doc, "AI đã tạo cốt truyện.");
  } catch (e) { fail(res, e); }
});

router.get("/:id", async (req, res) => {
  const doc = await loadStory(req, res); if (doc) sendSuccess(res, strip(doc));
});

/** Lưu bản sửa tay toàn bộ (tiêu đề/đoạn/lựa chọn/nhánh) — AI dùng bản này làm ngữ cảnh. */
router.put("/:id", async (req, res) => {
  try {
    const doc = await loadStory(req, res); if (!doc) return;
    const story = normalizeStory(req.body || {}, { prompt: doc.prompt });
    sendSuccess(res, await save({ ...doc, ...story }), "Đã lưu tiến trình.");
  } catch (e) { fail(res, e); }
});

router.delete("/bulk", async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, async (id) => {
    const doc = await getCollection(COL).findOne({ id });
    if (!doc || (!isAdmin(req) && doc.ownerId !== ownerOf(req))) throw new Error("Không tìm thấy truyện.");
    await getCollection(COL).deleteOne({ id });
  });
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/:id", async (req, res) => {
  const doc = await loadStory(req, res); if (!doc) return;
  await getCollection(COL).deleteOne({ id: doc.id });
  sendSuccess(res, { ok: true }, "Đã xoá truyện.");
});

/** AI tạo thêm lựa chọn cho một đoạn (replace=true: thay các lựa chọn chưa mở nhánh). */
router.post("/:id/nodes/:nodeId/choices/generate", aiRateLimit, async (req, res) => {
  try {
    const doc = await loadStory(req, res); if (!doc) return;
    const node = (doc.nodes || []).find((n) => n.id === req.params.nodeId);
    if (!node) return sendError(res, "Không tìm thấy đoạn truyện.", 404);
    // Client gửi kèm bản sửa mới nhất chưa lưu → dùng làm ngữ cảnh + lưu luôn.
    let story = doc;
    if (req.body?.story) story = { ...doc, ...normalizeStory(req.body.story, { prompt: doc.prompt }) };
    const generated = await aiGenerateChoices(story, node.id, req.body?.count);
    let choices = story.choices || [];
    if (req.body?.replace) choices = choices.filter((c) => c.nodeId !== node.id || c.childNodeId);
    const room = LIMITS.choicesPerNode - choices.filter((c) => c.nodeId === node.id).length;
    if (room <= 0) return sendError(res, `Đoạn này đã đủ ${LIMITS.choicesPerNode} lựa chọn. Xoá bớt hoặc tạo lại.`, 400);
    const labels = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const start = choices.filter((c) => c.nodeId === node.id).length;
    const added = generated.slice(0, room).map((c, i) => ({
      id: makeId("choice"), nodeId: node.id, label: labels[start + i] || "",
      text: c.text, direction: c.direction, childNodeId: null,
    }));
    const saved = await save({ ...story, choices: [...choices, ...added] });
    sendSuccess(res, { story: saved, added }, `AI đã tạo ${added.length} lựa chọn.`);
  } catch (e) { fail(res, e); }
});

/** Chọn một lựa chọn → AI viết tiếp nhánh đó (đã có nhánh thì mở nhánh cũ). */
router.post("/:id/choices/:choiceId/expand", aiRateLimit, async (req, res) => {
  try {
    const doc = await loadStory(req, res); if (!doc) return;
    let story = doc;
    if (req.body?.story) story = { ...doc, ...normalizeStory(req.body.story, { prompt: doc.prompt }) };
    const choice = (story.choices || []).find((c) => c.id === req.params.choiceId);
    if (!choice) return sendError(res, "Không tìm thấy lựa chọn.", 404);
    if (choice.childNodeId && (story.nodes || []).some((n) => n.id === choice.childNodeId)) {
      return sendSuccess(res, { story: await save(story), nodeId: choice.childNodeId, existed: true }, "Nhánh này đã có, mở lại để sửa tiếp.");
    }
    if ((story.nodes || []).length >= LIMITS.nodes) return sendError(res, `Truyện đã đạt tối đa ${LIMITS.nodes} đoạn.`, 400);
    const node = await aiExpandChoice(story, choice);
    const choices = (story.choices || []).map((c) => (c.id === choice.id ? { ...c, childNodeId: node.id } : c));
    const saved = await save({ ...story, nodes: [...(story.nodes || []), node], choices });
    sendSuccess(res, { story: saved, nodeId: node.id }, "AI đã viết tiếp nhánh đã chọn.");
  } catch (e) { fail(res, e); }
});

export default router;

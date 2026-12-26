import { Router } from "express";
import { ObjectId } from "mongodb";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import * as gameProgressService from "../services/gameProgressService.js";
import { AGE_RESTRICTED_MESSAGE, ageRestrictedBlocked, canAccessAgeRestrictedContent, isAgeRestrictedGameId } from "../lib/contentAgePolicy.js";
import { getCollection } from "../db.js";

const router = Router();

// All routes require authentication
router.use(authenticate);

function blockAgeRestricted(req, res) {
  if (!ageRestrictedBlocked(req.user.role, req.params.gameId)) return false;
  sendError(res, AGE_RESTRICTED_MESSAGE, 403);
  return true;
}

// GET /api/users/me/games — list all game progress for the user
router.get("/me/games", async (req, res, next) => {
  try {
    // Lọc bản ghi sổ XP server thưởng — đó không phải một game, không được
    // hiện trong danh sách game của người dùng (nó vẫn tính vào XP chuẩn).
    const list = (await gameProgressService.getByUser(req.user.sub))
      .filter((p) => p.gameId !== gameProgressService.XP_LEDGER_GAME_ID)
      .filter((p) => canAccessAgeRestrictedContent(req.user.role) || !isAgeRestrictedGameId(p.gameId));
    // Game online có document trong collection `games` → lấy tên thật từ đó;
    // game offline (gameId là slug, không phải ObjectId) chỉ có `gameName` do
    // cầu sync của game ghi lên. Chỉ id đủ 24 hex mới đem so với `_id` (truyền
    // chuỗi thẳng vào $in thì Mongo không khớp kiểu dữ liệu → luôn rỗng).
    const oids = [];
    for (const id of [...new Set(list.map((p) => String(p.gameId || "")))]) {
      if (!/^[0-9a-f]{24}$/i.test(id)) continue;
      try {
        oids.push(new ObjectId(id));
      } catch { /* id không phải ObjectId hợp lệ → bỏ qua */ }
    }
    const docs = oids.length ? await getCollection("games").find({ _id: { $in: oids } }).toArray() : [];
    const nameOf = {};
    docs.forEach((d) => { nameOf[String(d._id).toLowerCase()] = d.name; });
    const mapped = list.map((p) => ({
      gameId: p.gameId,
      // Game online đã bị xoá khỏi thư viện: tra tên trượt và gameName chỉ có
      // ở game offline → trước đây rơi xuống chính gameId (chuỗi ObjectId
      // 24-hex) và trang Hồ sơ in thô ra màn hình. Nay hiện nhãn thân thiện;
      // game offline thiếu gameName vẫn giữ slug như cũ.
      name:
        nameOf[String(p.gameId).toLowerCase()] ||
        p.gameName ||
        (/^[0-9a-f]{24}$/i.test(String(p.gameId || "")) ? "Trò chơi đã gỡ" : p.gameId),
      progress: p.progress || 0,
      level: p.level || 1,
      experience: p.experience || 0,
      gamesPlayed: p.gamesPlayed || 0,
      lastPlayedAt: p.lastPlayedAt || p.updatedAt,
    }));
    sendSuccess(res, mapped);
  } catch (e) {
    next(e);
  }
});

// GET /api/users/me/games/:gameId — get progress for a specific game
router.get("/me/games/:gameId", async (req, res, next) => {
  try {
    if (blockAgeRestricted(req, res)) return;
    const progress = await gameProgressService.getByUserAndGame(
      req.user.sub,
      req.params.gameId
    );
    if (!progress) {
      return sendSuccess(res, {
        gameId: req.params.gameId,
        level: 1,
        experience: 0,
        progress: 0,
        gamesPlayed: 0,
        questsCompleted: 0,
        inventory: [],
        loadout: null,
        gameState: null,
      });
    }
    sendSuccess(res, {
      gameId: progress.gameId,
      level: progress.level || 1,
      experience: progress.experience || 0,
      progress: progress.progress || 0,
      gamesPlayed: progress.gamesPlayed || 0,
      questsCompleted: progress.questsCompleted || 0,
      inventory: progress.inventory || [],
      loadout: progress.loadout || null,
      gameState: progress.gameState || null,
      lastPlayedAt: progress.lastPlayedAt,
    });
  } catch (e) {
    next(e);
  }
});

// PUT /api/users/me/games/:gameId — upsert progress (level, experience, etc.)
router.put("/me/games/:gameId", async (req, res, next) => {
  try {
    if (blockAgeRestricted(req, res)) return;
    const { level, experience, progress, gamesPlayed, questsCompleted, inventory, gameName, loadout, gameState } = req.body || {};
    const data = {};
    if (level !== undefined) data.level = level;
    if (experience !== undefined) data.experience = experience;
    if (progress !== undefined) data.progress = progress;
    if (gamesPlayed !== undefined) data.gamesPlayed = gamesPlayed;
    if (questsCompleted !== undefined) data.questsCompleted = questsCompleted;
    if (inventory !== undefined) data.inventory = inventory;
    if (gameName !== undefined) data.gameName = gameName;
    if (loadout !== undefined) data.loadout = loadout;
    // State tuỳ game (Trường Vui Vẻ: coins, XP, cấp, nhiệm vụ, kết quả bài thi…)
    if (gameState !== undefined) data.gameState = gameState;

    const result = await gameProgressService.upsert(req.user.sub, req.params.gameId, data);
    sendSuccess(res, {
      gameId: result.gameId,
      level: result.level || 1,
      experience: result.experience || 0,
      progress: result.progress || 0,
      gamesPlayed: result.gamesPlayed || 0,
      questsCompleted: result.questsCompleted || 0,
      inventory: result.inventory || [],
      loadout: result.loadout || null,
      gameState: result.gameState || null,
      lastPlayedAt: result.lastPlayedAt,
    });
  } catch (e) {
    next(e);
  }
});

// POST /api/users/me/games/:gameId/experience — add experience
router.post("/me/games/:gameId/experience", async (req, res, next) => {
  try {
    if (blockAgeRestricted(req, res)) return;
    const { amount } = req.body || {};
    if (amount === undefined || typeof amount !== "number") {
      return sendError(res, "amount (number) is required", 400);
    }
    const result = await gameProgressService.incrementExperience(req.user.sub, req.params.gameId, amount);
    sendSuccess(res, { gameId: result.gameId, experience: result.experience });
  } catch (e) {
    next(e);
  }
});

// POST /api/users/me/games/:gameId/play — increment gamesPlayed
router.post("/me/games/:gameId/play", async (req, res, next) => {
  try {
    if (blockAgeRestricted(req, res)) return;
    const result = await gameProgressService.incrementGamesPlayed(req.user.sub, req.params.gameId);
    sendSuccess(res, { gameId: result.gameId, gamesPlayed: result.gamesPlayed });
  } catch (e) {
    next(e);
  }
});

// POST /api/users/me/games/:gameId/inventory — add item
router.post("/me/games/:gameId/inventory", async (req, res, next) => {
  try {
    if (blockAgeRestricted(req, res)) return;
    const { itemId, quantity } = req.body || {};
    if (!itemId) return sendError(res, "itemId is required", 400);
    const result = await gameProgressService.addInventoryItem(
      req.user.sub,
      req.params.gameId,
      { itemId, quantity: quantity || 1 }
    );
    sendSuccess(res, { gameId: result.gameId, inventory: result.inventory });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/users/me/games/:gameId/inventory/:itemId — remove item
router.delete("/me/games/:gameId/inventory/:itemId", async (req, res, next) => {
  try {
    if (blockAgeRestricted(req, res)) return;
    const { quantity } = req.query || {};
    const result = await gameProgressService.removeInventoryItem(
      req.user.sub,
      req.params.gameId,
      req.params.itemId,
      Number(quantity) || 1
    );
    if (!result) return sendError(res, "Item not found", 404);
    sendSuccess(res, { gameId: result.gameId, inventory: result.inventory });
  } catch (e) {
    next(e);
  }
});

// ── Admin routes ──
const adminRouter = Router();
adminRouter.use(authenticate);
adminRouter.use(requireRoles("teacher", "admin"));

// GET /api/users/game-progress — list all users' game progress
adminRouter.get("/game-progress", async (req, res, next) => {
  try {
    const all = await gameProgressService.listAll();
    const { getCollection } = await import("../db.js");
    const games = await getCollection("games").find({}).toArray();
    const gameNameMap = {};
    games.forEach(g => { gameNameMap[g.code] = g.name; });
    const enriched = all.map(p => ({
      ...p,
      gameName: gameNameMap[p.gameId] || p.gameName || p.gameId,
    }));
    if (respondWithRange(req, res, enriched)) return;
    sendSuccess(res, enriched);
  } catch (e) {
    next(e);
  }
});

// PUT /api/users/game-progress/:id — admin update any user's progress
adminRouter.put("/game-progress/:id", async (req, res, next) => {
  try {
    const { level, experience, progress, gamesPlayed, questsCompleted } = req.body || {};
    const data = {};
    if (level !== undefined) data.level = level;
    if (experience !== undefined) data.experience = experience;
    if (progress !== undefined) data.progress = progress;
    if (gamesPlayed !== undefined) data.gamesPlayed = gamesPlayed;
    if (questsCompleted !== undefined) data.questsCompleted = questsCompleted;

    const { getCollection } = await import("../db.js");
    const doc = await getCollection("userGameProgress").findOne({ _id: req.params.id });
    if (!doc) return sendError(res, "Not found", 404);

    await getCollection("userGameProgress").updateOne(
      { _id: req.params.id },
      { $set: { ...data, updatedAt: new Date().toISOString() } }
    );
    sendSuccess(res, { ...doc, ...data });
  } catch (e) {
    next(e);
  }
});

// PUT /api/users/game-progress/:id/state — admin sửa JSON save (gameState)
// của một bản ghi tiến trình. Chỉ role admin — teacher chỉ xem.
adminRouter.put("/game-progress/:id/state", requireRoles("admin"), async (req, res, next) => {
  try {
    const { gameState } = req.body || {};
    if (gameState === undefined || gameState === null || typeof gameState !== "object") {
      return sendError(res, "Thiếu dữ liệu gameState (object)", 400);
    }
    const entries = gameState.entries;
    if (entries !== undefined && (typeof entries !== "object" || Array.isArray(entries))) {
      return sendError(res, "gameState.entries phải là object", 400);
    }
    if (entries) {
      for (const [k, e] of Object.entries(entries)) {
        if (typeof e?.val !== "string") return sendError(res, `entries["${k}"].val phải là chuỗi`, 400);
      }
    }
    const { getCollection } = await import("../db.js");
    const doc = await getCollection("userGameProgress").findOne({ _id: req.params.id });
    if (!doc) return sendError(res, "Not found", 404);
    await getCollection("userGameProgress").updateOne(
      { _id: req.params.id },
      { $set: { gameState, updatedAt: new Date().toISOString() } }
    );
    sendSuccess(res, { ...doc, gameState }, "Đã cập nhật dữ liệu save");
  } catch (e) {
    next(e);
  }
});

// DELETE /api/users/game-progress/:id — admin delete progress entry
adminRouter.delete("/game-progress/:id", async (req, res, next) => {
  try {
    const { getCollection } = await import("../db.js");
    await getCollection("userGameProgress").deleteOne({ _id: req.params.id });
    sendSuccess(res, { deleted: true });
  } catch (e) {
    next(e);
  }
});

export default router;
export { adminRouter };

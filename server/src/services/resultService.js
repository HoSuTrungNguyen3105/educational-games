import { getCollection } from "../db.js";

import { uid } from "../utils/id.js";

const COLLECTION = "results";

export async function listByGame(gameId) {
  return getCollection(COLLECTION)
    .find({ gameId })
    .sort({ score: -1, completionTime: 1 })
    .toArray();
}

const RESULT_INPUT_FIELDS = [
  "gameId",
  "playerId",
  "playerName",
  "gameType",
  "score",
  "correctAnswers",
  "totalQuestions",
  "accuracy",
  "completionTime",
];

export async function submit(result) {
  const input = result && typeof result === "object" && !Array.isArray(result) ? result : {};
  const safe = {};
  for (const field of RESULT_INPUT_FIELDS) {
    if (input[field] !== undefined) safe[field] = input[field];
  }
  // id/createdAt luôn do server sinh, không cho caller ghi đè.
  const doc = { id: uid("result"), ...safe, createdAt: new Date().toISOString() };
  await getCollection(COLLECTION).insertOne(doc);

  // cập nhật player count nếu chưa có id người chơi này trong game
  if (doc.gameId && doc.playerId) {
    const existing = await getCollection(COLLECTION).countDocuments({
      gameId: doc.gameId,
      playerId: doc.playerId,
    });
    if (existing === 1) {
      await getCollection("games").updateOne(
        { id: doc.gameId },
        { $inc: { playersCount: 1 } }
      );
    }
  }
  return doc;
}

export async function listAll() {
  return getCollection(COLLECTION).find().sort({ score: -1 }).toArray();
}

/**
 * Xoá mọi phiếu kết quả "mồ côi": gameId không khớp bất kỳ game nào đang
 * tồn tại trong collection `games`. Khớp game theo cùng quy ước với
 * statsService.gameResolver (_id ObjectId dạng chuỗi, field `id` cũ, hoặc
 * `code`) — phiếu gắn game còn tồn tại theo bất kỳ dạng id nào cũng được giữ.
 * gameId rỗng/thiếu luôn là mồ côi (dữ liệu seed đời đầu: "game-001"...).
 * Trả { deletedCount, scanned }.
 */
export async function deleteOrphans() {
  const games = await getCollection("games")
    .find({})
    .project({ _id: 1, id: 1, code: 1 })
    .toArray();
  const valid = new Set();
  for (const g of games) {
    for (const k of [g._id?.toString(), g.id, g.code]) {
      if (k) valid.add(String(k));
    }
  }
  const all = await getCollection(COLLECTION)
    .find({})
    .project({ _id: 1, gameId: 1 })
    .toArray();
  const orphanIds = all
    .filter((r) => {
      const gid = r.gameId == null ? "" : String(r.gameId).trim();
      return !gid || !valid.has(gid);
    })
    .map((r) => r._id);
  if (!orphanIds.length) return { deletedCount: 0, scanned: all.length };
  const res = await getCollection(COLLECTION).deleteMany({ _id: { $in: orphanIds } });
  return { deletedCount: res.deletedCount, scanned: all.length };
}

// ── Gộp từ examResultService.js (refactor giảm số file, giữ nguyên logic) ──
const EXAM_COLLECTION = "examResults";


function clean(data = {}) {
  return {
    gameId: String(data.gameId || "school-mission"),
    examId: String(data.examId || ""),
    examTitle: String(data.examTitle || ""),
    subject: String(data.subject || ""),
    score: Number(data.score) || 0,
    passed: !!data.passed,
    correct: Number(data.correct) || 0,
    total: Number(data.total) || 0,
    durationSec: Number(data.durationSec) || 0,
    takenAt: data.takenAt || new Date().toISOString(),
  };
}

export async function create(userId, data = {}) {
  const now = new Date().toISOString();
  const doc = { _id: uid("exam"), userId, ...clean(data), createdAt: now, updatedAt: now };
  await getCollection(EXAM_COLLECTION).insertOne(doc);
  return doc;
}

export async function listByUser(userId, { limit = 50 } = {}) {
  const lim = Math.min(200, Math.max(1, Number(limit) || 50));
  return getCollection(EXAM_COLLECTION).find({ userId }).sort({ createdAt: -1 }).limit(lim).toArray();
}

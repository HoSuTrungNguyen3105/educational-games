import { Router } from "express";
import * as resultService from "../services/resultService.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError, buildPagination, respondWithRange, clientIp } from "../utils/response.js";
import { uid } from "../utils/id.js";

const router = Router();

const RESULT_RATE_WINDOW_MS = 60_000;
const RESULT_RATE_MAX = 60; // tối đa 60 lượt / phút / IP (POST công khai cho khách)
const resultRateBuckets = new Map();

function resultRateLimited(req) {
  const now = Date.now();
  const key = clientIp(req) || "unknown";
  const recent = (resultRateBuckets.get(key) || []).filter((t) => now - t < RESULT_RATE_WINDOW_MS);
  if (recent.length >= RESULT_RATE_MAX) {
    resultRateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  resultRateBuckets.set(key, recent);
  if (resultRateBuckets.size > 5000) {
    for (const [k, times] of resultRateBuckets) {
      if (!times.some((t) => now - t < RESULT_RATE_WINDOW_MS)) resultRateBuckets.delete(k);
    }
  }
  return false;
}

function invalid(message) {
  return { error: message };
}

function hasControlChars(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function cleanText(value) {
  let out = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    out += code < 32 || code === 127 ? " " : value[i];
  }
  return out.replace(/\s+/g, " ").trim();
}

function parseNumberField(raw, name, { min = 0, max = 1_000_000_000, integer = false } = {}) {
  if (raw === undefined) return { value: undefined };
  if (typeof raw !== "number" || !Number.isFinite(raw)) return invalid(`${name} phải là số hợp lệ`);
  if (raw < min || raw > max) return invalid(`${name} không hợp lệ`);
  if (integer && !Number.isInteger(raw)) return invalid(`${name} phải là số nguyên`);
  return { value: raw };
}

// Chỉ nhận đúng các field của phiếu kết quả khách; id/createdAt do server tự
// sinh, mọi field lạ (role, isAdmin, _id...) bị bỏ qua.
function validateResultInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return invalid("Dữ liệu kết quả không hợp lệ");
  }

  if (typeof body.gameId !== "string" || !body.gameId.trim()) {
    return invalid("gameId là bắt buộc");
  }
  const gameId = body.gameId.trim();
  if (gameId.length > 120 || hasControlChars(gameId)) {
    return invalid("gameId không hợp lệ");
  }

  let playerId;
  if (body.playerId === undefined) {
    playerId = uid("player");
  } else {
    if (typeof body.playerId !== "string" || !body.playerId.trim()) {
      return invalid("playerId không hợp lệ");
    }
    playerId = body.playerId.trim();
    if (playerId.length > 100 || hasControlChars(playerId)) {
      return invalid("playerId không hợp lệ");
    }
  }

  let playerName = "Khách";
  if (body.playerName !== undefined) {
    if (typeof body.playerName !== "string") return invalid("playerName không hợp lệ");
    playerName = cleanText(body.playerName);
    if (playerName.length > 80) return invalid("playerName quá dài");
    if (!playerName) playerName = "Khách";
  }

  let gameType;
  if (body.gameType !== undefined) {
    if (typeof body.gameType !== "string") return invalid("gameType không hợp lệ");
    gameType = body.gameType.trim();
    if (!gameType || gameType.length > 60 || hasControlChars(gameType)) {
      return invalid("gameType không hợp lệ");
    }
  }

  const scoreParsed = parseNumberField(body.score, "score", { min: 0, max: 1_000_000_000 });
  if (scoreParsed.error) return scoreParsed;
  const score = scoreParsed.value ?? 0;

  const totalParsed = parseNumberField(body.totalQuestions, "totalQuestions", {
    min: 0, max: 10_000, integer: true,
  });
  if (totalParsed.error) return totalParsed;
  const totalQuestions = totalParsed.value ?? 0;

  // Play-to-win có thể gửi totalQuestions = 0 nhưng correctAnswers > 0 (game tự
  // đếm); chỉ áp trần theo totalQuestions khi có danh sách câu hỏi thật.
  const correctParsed = parseNumberField(body.correctAnswers, "correctAnswers", {
    min: 0, max: totalQuestions > 0 ? totalQuestions : 10_000, integer: true,
  });
  if (correctParsed.error) return correctParsed;
  const correctAnswers = correctParsed.value ?? 0;

  const accuracyParsed = parseNumberField(body.accuracy, "accuracy", { min: 0, max: 100 });
  if (accuracyParsed.error) return accuracyParsed;
  const accuracy = accuracyParsed.value
    ?? (totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0);

  const completionParsed = parseNumberField(body.completionTime, "completionTime", {
    min: 0, max: 1_000_000_000,
  });
  if (completionParsed.error) return completionParsed;
  const completionTime = completionParsed.value ?? 0;

  const payload = {
    gameId,
    playerId,
    playerName,
    score,
    correctAnswers,
    totalQuestions,
    accuracy,
    completionTime,
  };
  if (gameType !== undefined) payload.gameType = gameType;
  return { value: payload };
}

// DELETE /api/results/orphans — dọn phiếu kết quả gắn game đã bị xoá khỏi
// thư viện (kể cả gameId rỗng/slug seed cũ). Chỉ admin; trước đây hệ thống
// không có endpoint xoá results nào nên admin không dọn được dữ liệu này.
router.delete("/orphans", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const { deletedCount, scanned } = await resultService.deleteOrphans();
    sendSuccess(res, { deletedCount, scanned }, `Đã xoá ${deletedCount} phiếu kết quả mồ côi`);
  } catch (e) {
    next(e);
  }
});

router.get("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const data = await resultService.listAll();
    if (respondWithRange(req, res, data)) return;
    const pagination = buildPagination({ total: data.length });
    sendSuccess(res, data, "success", pagination);
  } catch (e) {
    next(e);
  }
});

// Bảng xếp hạng của game: giữ công khai cho khách sau khi chơi xong.
router.get("/game/:gameId", async (req, res, next) => {
  try {
    const data = await resultService.listByGame(req.params.gameId);
    if (respondWithRange(req, res, data)) return;
    const pagination = buildPagination({ total: data.length });
    sendSuccess(res, data, "success", pagination);
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    if (resultRateLimited(req)) {
      return sendError(res, "Bạn gửi kết quả quá nhanh, vui lòng thử lại sau ít phút", 429);
    }
    const parsed = validateResultInput(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const entry = await resultService.submit(parsed.value);
    sendCreated(res, entry);
  } catch (e) {
    next(e);
  }
});

export default router;

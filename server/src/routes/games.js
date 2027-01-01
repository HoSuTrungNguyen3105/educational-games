import { Router } from "express";
import * as gameService from "../services/gameService.js";
import * as questionService from "../services/questionService.js";
import * as gameVersionService from "../services/gameVersionService.js";
import { authenticate, optionalAuth, requireRoles } from "../middleware/auth.js";
import { getBlockedSubjects } from "../services/parentControlService.js";
import { sendSuccess, sendCreated, sendNoContent, sendError, buildPagination } from "../utils/response.js";
import { parseRange, sliceRange, sendRangedList } from "../utils/response.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import { parseBulkUpdate, runBulkUpdate, bulkUpdatePayload } from "../utils/bulkDelete.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import { AGE_RESTRICTED_MESSAGE, ageRestrictedBlocked, ageRestrictedBlockedForGame, canAccessAgeRestrictedContent, isAgeRestrictedGameId } from "../lib/contentAgePolicy.js";
import { isAnswerCorrect } from "../lib/gradeAnswer.js";

const router = Router();

// Chấm nhanh một câu cho PlayGameScreen. Bắt buộc đăng nhập, giới hạn tần
// suất theo tài khoản và KHÔNG trả correctAnswer: endpoint công khai cũ là
// oracle tra đáp án cho bất kỳ questionId nào. Khách chưa đăng nhập vẫn chơi
// được; client bỏ qua phản hồi nhanh và server chấm lại toàn bộ khi nộp ván.
const answerAttempts = new Map();
const ANSWER_WINDOW_MS = 60_000;
const ANSWER_LIMIT_PER_MINUTE = 60;

function answerRateLimited(req) {
  const now = Date.now();
  const key = String(req.user?.sub || req.user?.id || req.user?.email || req.ip || "unknown");
  const recent = (answerAttempts.get(key) || []).filter((t) => now - t < ANSWER_WINDOW_MS);
  if (recent.length >= ANSWER_LIMIT_PER_MINUTE) {
    answerAttempts.set(key, recent);
    return true;
  }
  recent.push(now);
  answerAttempts.set(key, recent);
  if (answerAttempts.size > 5000) {
    for (const [k, times] of answerAttempts) {
      if (!times.some((t) => now - t < ANSWER_WINDOW_MS)) answerAttempts.delete(k);
    }
  }
  return false;
}


// Chặn tuổi theo game ĐÃ RESOLVE: /:id/* nhận ObjectId, mà danh sách
// minAge 13 là code/slug — chỉ kiểm tra req.params.id thì gọi bằng
// ObjectId sẽ lách được (phát hiện rà API 01/01/2027).
async function ageBlockedByResolvedGame(req, id) {
  if (ageRestrictedBlocked(req.user?.role, id)) return true;
  if (canAccessAgeRestrictedContent(req.user?.role)) return false;
  const game = await gameService.get(id).catch(() => null);
  return ageRestrictedBlockedForGame(req.user?.role, game);
}

router.post("/answer", authenticate, async (req, res, next) => {
  try {
    const { questionId, answerId } = req.body || {};
    if (questionId == null || questionId === "" || answerId == null || answerId === "") {
      return sendError(res, "questionId và answerId là bắt buộc", 400);
    }
    if (answerRateLimited(req)) {
      return sendError(res, "Bạn trả lời quá nhanh, vui lòng thử lại sau ít phút", 429);
    }
    const question = await questionService.getById(String(questionId));
    if (!question) {
      return sendError(res, "Không tìm thấy câu hỏi", 404);
    }
    const correct = isAnswerCorrect(question, answerId);
    sendSuccess(res, { correct, points: correct ? (question.points || 0) : 0 });
  } catch (e) {
    next(e);
  }
});

// Phụ huynh chặn môn học nào thì học sinh không thấy game của môn đó trong
// danh sách (Nguyên giao 2026-12-20). Chỉ áp cho tài khoản học sinh đã
// đăng nhập; khách/giáo viên/admin thấy đủ.
async function filterBlockedSubjects(req, items) {
  if (!Array.isArray(items)) return items;
  if (!canAccessAgeRestrictedContent(req.user?.role)) {
    items = items.filter((g) => !isAgeRestrictedGameId(g?.id) && !isAgeRestrictedGameId(g?.code) && !isAgeRestrictedGameId(g?.slug));
  }
  if (req.user?.role !== "student") return items;
  const blocked = await getBlockedSubjects(req.user.sub).catch(() => []);
  if (!blocked.length) return items;
  const blockedSet = new Set(blocked);
  return items.filter((g) => !blockedSet.has(g.subject));
}

router.get("/", optionalAuth, async (req, res, next) => {
  try {
    // ?from=&to= theo hợp đồng rangeList (dashboard quản lí game): tham số
    // không hợp lệ → 400; hợp lệ → cắt đúng đoạn trên toàn bộ danh sách đã
    // lọc. Không có from/to → giữ nguyên đường cũ (service tự cắt mặc định).
    const range = parseRange(req.query);
    if (range.present) {
      if (range.error) return sendError(res, range.error, 400);
      const listed = await gameService.list({ ...req.query, rangeAll: true });
      const items = await filterBlockedSubjects(req, listed.items);
      return sendRangedList(res, sliceRange(items, range), range, items.length);
    }
    const listed = await gameService.list({ ...req.query, rangeAll: true });
    const visible = await filterBlockedSubjects(req, listed.items);
    const total = visible.length;
    const from = Math.max(1, parseInt(req.query.from) || 1);
    const to = Math.min(parseInt(req.query.to) || Math.min(from + 499, total), total);
    const items = visible.slice(from - 1, to);
    const pagination = buildPagination({
      page: req.query.page, perPage: req.query.per_page, total,
      keyword: req.query.query || "", sortBy: req.query.sort_by || "",
      sortDir: req.query.sort_dir || "DESC",
    });
    pagination.from = from;
    pagination.to = to;
    sendSuccess(res, items, "success", pagination);
  } catch (e) {
    next(e);
  }
});

router.get("/code/:code", optionalAuth, async (req, res, next) => {
  try {
    if (ageRestrictedBlocked(req.user?.role, req.params.code)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    const game = await gameService.getByCode(req.params.code);
    if (!game) return sendError(res, "Không tìm thấy trò chơi", 404);
    if (ageRestrictedBlockedForGame(req.user?.role, game)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    sendSuccess(res, game);
  } catch (e) {
    next(e);
  }
});

router.get("/:id", optionalAuth, async (req, res, next) => {
  try {
    if (ageRestrictedBlocked(req.user?.role, req.params.id)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    const game = await gameService.get(req.params.id);
    if (!game) return sendError(res, "Không tìm thấy trò chơi", 404);
    if (ageRestrictedBlockedForGame(req.user?.role, game)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    sendSuccess(res, game);
  } catch (e) {
    next(e);
  }
});

// Phiên bản mới nhất — công khai vì client chơi game cần check update (GĐ4).
// Chưa publish lần nào → { version: 0, publishedAt: null }.
router.get("/:id/version", optionalAuth, async (req, res, next) => {
  try {
    if (await ageBlockedByResolvedGame(req, req.params.id)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    sendSuccess(res, await gameVersionService.getInfo(req.params.id));
  } catch (e) {
    next(e);
  }
});

// Phiên bản của nhiều game một lượt — thay hàng loạt GET /:id/version
// khi thư viện game liệt kê card.
router.post("/versions/bulk", optionalAuth, async (req, res, next) => {
  try {
    const requested = (Array.isArray(req.body?.ids) ? req.body.ids : []).slice(0, 200);
    const ids = [];
    for (const id of requested) {
      if (!(await ageBlockedByResolvedGame(req, id))) ids.push(id);
    }
    sendSuccess(res, await gameVersionService.getInfoBulk(ids));
  } catch (e) {
    next(e);
  }
});

// Dữ liệu chơi được (config + questions, đã strip correctAnswer) — công khai
// cho học sinh load/cache offline (GĐ3). Ưu tiên bản publish, chưa có thì bản live.
router.get("/:id/data", optionalAuth, async (req, res, next) => {
  try {
    if (await ageBlockedByResolvedGame(req, req.params.id)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    const data = await gameVersionService.getData(req.params.id);
    if (!data) return sendError(res, "Không tìm thấy trò chơi", 404);
    sendSuccess(res, data);
  } catch (e) {
    next(e);
  }
});

router.post("/:id/publish", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const info = await gameVersionService.publish(req.params.id, req.user);
    sendCreated(res, info, `Đã xuất bản phiên bản ${info.version}`);
  } catch (e) {
    next(e);
  }
});

router.get("/:id/versions", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    sendSuccess(res, await gameVersionService.listVersions(req.params.id));
  } catch (e) {
    next(e);
  }
});

router.get("/:id/versions/:version", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const snap = await gameVersionService.getVersion(req.params.id, req.params.version);
    if (!snap) return sendError(res, "Không tìm thấy phiên bản", 404);
    sendSuccess(res, snap);
  } catch (e) {
    next(e);
  }
});

router.post("/:id/versions/:version/restore", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const info = await gameVersionService.restore(req.params.id, req.params.version, req.user);
    sendSuccess(res, info, `Đã khôi phục phiên bản ${req.params.version} thành phiên bản ${info.version}`);
  } catch (e) {
    next(e);
  }
});

router.post("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const game = await gameService.create(req.body);
    audit({ req, action: AUDIT.GAME_CREATE, target: game?.name || "", message: `Tạo trò chơi (${game?.status || ""})`, meta: { id: String(game?._id || "") } }).catch(() => {});
    sendCreated(res, game);
  } catch (e) {
    next(e);
  }
});

router.put("/:id", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const game = await gameService.update(req.params.id, req.body);
    audit({
      req, action: AUDIT.GAME_UPDATE, target: game?.name || req.params.id,
      message: "Cập nhật trò chơi", meta: { fields: Object.keys(req.body || {}) },
    }).catch(() => {});
    sendSuccess(res, game);
  } catch (e) {
    next(e);
  }
});

// Bước 2 của luồng cấu hình: /api/games chỉ trả key, endpoint này trả values.
// Công khai (không cần token) vì học sinh cũng cần config để chơi đúng logic game.
router.get("/:id/config", optionalAuth, async (req, res, next) => {
  try {
    if (await ageBlockedByResolvedGame(req, req.params.id)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    const payload = await gameService.getConfig(req.params.id);
    if (!payload) return sendError(res, "Không tìm thấy trò chơi", 404);
    if (ageRestrictedBlockedForGame(req.user?.role, payload)) return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    sendSuccess(res, payload);
  } catch (e) {
    next(e);
  }
});

router.put("/:id/config", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const { config } = req.body || {};
    if (config === undefined || config === null) {
      return sendError(res, "Thiếu dữ liệu config", 400);
    }
    const game = await gameService.updateConfig(req.params.id, config);
    sendSuccess(res, game);
  } catch (e) {
    next(e);
  }
});

router.post("/:id/duplicate", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const game = await gameService.duplicate(req.params.id);
    audit({ req, action: AUDIT.GAME_CREATE, target: game?.name || "", message: "Nhân bản trò chơi" }).catch(() => {});
    sendCreated(res, game);
  } catch (e) {
    next(e);
  }
});

router.delete("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const result = await gameService.removeAll();
    audit({ req, action: AUDIT.GAME_DELETE, target: "toàn bộ trò chơi", message: `Đã xóa ${result.deleted} trò chơi` }).catch(() => {});
    sendSuccess(res, result, `Đã xóa ${result.deleted} trò chơi`);
  } catch (e) {
    next(e);
  }
});

// Xóa HÀNG LOẠT trò chơi theo danh sách id — PHẢI khai báo TRƯỚC "/:id"
// để "bulk" không bị nuốt thành một id. Body: { ids: string[] } (tối đa
// BULK_DELETE_MAX_IDS). Từng id độc lập; ghi audit MỘT bản ghi/batch.
// Cập nhật HÀNG LOẠT trò chơi — chỉ field status. Body: { ids, patch }.
router.patch("/bulk", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkUpdate(req.body, ["status"], (p) =>
      ["draft", "published", "inactive"].includes(p.status) ? null : 'status phải là "draft", "published" hoặc "inactive"');
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkUpdate(parsed.ids, parsed.patch, (id, p) => gameService.update(id, { status: p.status }));
    sendSuccess(res, bulkUpdatePayload(result), "Đã xử lý cập nhật hàng loạt");
  } catch (e) { next(e); }
});

router.delete("/bulk", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const parsed = parseBulkIds(req.body);
    if (parsed.error) return sendError(res, parsed.error, 400);
    const result = await runBulkDelete(parsed.ids, (id) => gameService.remove(id));
    audit({
      req, action: AUDIT.GAME_BULK_DELETE, target: "games/bulk",
      message: `Xóa hàng loạt trò chơi: ${result.deleted.length} thành công, ${result.failed.length} thất bại`,
      meta: { deletedIds: result.deleted, deletedCount: result.deleted.length, failedCount: result.failed.length },
    }).catch(() => {});
    sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    await gameService.remove(req.params.id);
    audit({ req, action: AUDIT.GAME_DELETE, target: req.params.id, message: "Xóa trò chơi" }).catch(() => {});
    sendNoContent(res);
  } catch (e) {
    next(e);
  }
});

export default router;

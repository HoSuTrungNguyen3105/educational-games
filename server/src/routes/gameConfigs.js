import { Router } from "express";
import * as gameService from "../services/gameService.js";
import * as configStore from "../services/gameConfigStore.js";
import { authenticate, optionalAuth, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import { record as audit, AUDIT } from "../services/auditService.js";
import {
  AGE_CURRICULUM_KEY, DEFAULT_AGE_CURRICULUM, validateAgeCurriculum,
} from "../lib/ageCurriculum.js";
import { enrichAgeCurriculum } from "../lib/curriculumIcons.js";
import { AGE_RESTRICTED_CONFIG_KEYS, AGE_RESTRICTED_MESSAGE, ageRestrictedBlocked, canAccessAgeRestrictedContent } from "../lib/contentAgePolicy.js";

const router = Router();

/**
 * GET /api/game-configs/
 * Danh sách key đã lưu trong kho cấu hình độc lập (không kèm values để nhẹ).
 */
router.get("/", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const data = await configStore.list();
    if (respondWithRange(req, res, data)) return;
    sendSuccess(res, data);
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/game-configs/:key?gameId=<id>
 *
 * Client đã biết `key` từ /api/games, gọi tiếp endpoint này để lấy đúng
 * values cần hiển thị:
 *  - có gameId → lấy config của game đó (nếu game không dùng key này thì config = null)
 *  - không gameId → lấy config mới nhất trong các game dùng key này
 *  - không có game nào dùng key (game offline, không có document trong `games`)
 *    → đọc kho cấu hình độc lập `game_configs` mà trang admin ghi vào.
 */
router.get("/:key", optionalAuth, async (req, res, next) => {
  try {
    const key = String(req.params.key || "").trim();
    if (!key) return sendError(res, "Thiếu key cấu hình", 400);
    if ((AGE_RESTRICTED_CONFIG_KEYS.has(key) && !canAccessAgeRestrictedContent(req.user?.role))
      || ageRestrictedBlocked(req.user?.role, req.query.gameId)) {
      return sendError(res, AGE_RESTRICTED_MESSAGE, 403);
    }
    const fromGame = await gameService.getConfigByKey(key, req.query.gameId);
    if (fromGame?.config) return sendSuccess(res, fromGame);

    const stored = await configStore.get(key);
    if (!stored) {
      // Chương trình theo lớp: chưa lưu bản nào thì trả bản mặc định
      // của backend để client luôn hiển thị đúng, không phụ thuộc bản
      // cứng trong frontend.
      if (key === AGE_CURRICULUM_KEY) {
        return sendSuccess(res, {
          key, gameId: null, source: "default", gamesCount: 0,
          config: { key, values: enrichAgeCurriculum(DEFAULT_AGE_CURRICULUM), updatedAt: null },
        });
      }
      return sendSuccess(res, fromGame);
    }
    sendSuccess(res, {
      key,
      gameId: null,
      source: "store",
      gamesCount: 0,
      config: { key, values: key === AGE_CURRICULUM_KEY ? enrichAgeCurriculum(stored.values) : stored.values, updatedAt: stored.updatedAt },
    });
  } catch (e) {
    next(e);
  }
});

/**
 * PUT /api/game-configs/:key
 *
 * Admin lưu JSON cấu hình cho game không có document trong `games` (game
 * offline). Body nhận cả hai kiểu:
 *   { values: {...} }                 — khuyên dùng
 *   { config: { key, values } }       — cùng hình với games.config cũ
 * Ghi xong GET lại chính key đó sẽ thấy bản mới (client + game đọc được ngay,
 * không cần build lại frontend).
 */
router.put("/:key", authenticate, requireRoles("teacher", "admin"), async (req, res, next) => {
  try {
    const key = String(req.params.key || "").trim();
    if (!key) return sendError(res, "Thiếu key cấu hình", 400);
    const body = req.body || {};
    let values = body.values !== undefined ? body.values : (body.config && body.config.values);
    if (values === undefined) return sendError(res, "Thiếu `values` là JSON cấu hình", 400);
    if (key === AGE_CURRICULUM_KEY) {
      const { errors, value } = validateAgeCurriculum(values);
      if (errors.length) return sendError(res, errors.join("; "), 400);
      values = value;
    }
    const saved = await configStore.set(key, values, req.user);
    // Chỉ ghi key + độ lớn JSON, không ghi nội dung cấu hình vào nhật ký.
    audit({ req, action: AUDIT.GAME_CONFIG_WRITE, target: key, message: `Lưu cấu hình game (${JSON.stringify(values).length} ký tự)` }).catch(() => {});
    sendSuccess(res, {
      key: saved.key,
      gameId: null,
      source: "store",
      gamesCount: 0,
      config: { key: saved.key, values: key === AGE_CURRICULUM_KEY ? enrichAgeCurriculum(saved.values) : saved.values, updatedAt: saved.updatedAt },
    });
  } catch (e) {
    next(e);
  }
});

export default router;

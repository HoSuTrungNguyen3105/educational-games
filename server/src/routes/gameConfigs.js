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
import { validateGameConfig } from "../lib/gameConfigValidators.js";
import { getCollection } from "../db.js";
import { nameKey } from "../utils/textFold.js";

const router = Router();

/** Nạp môn + bài học để nối curriculum: subjects theo _id, lessons theo id. */
async function loadCurriculumLinks(values) {
  const topics = Object.values(values?.grades || {}).flatMap((e) => e.topics || []);
  const lessonIds = [...new Set(topics.map((t) => t.lessonId).filter(Boolean))];
  let subjects = [];
  let lessons = [];
  try {
    [subjects, lessons] = await Promise.all([
    getCollection("subjects").find({}).project({ name: 1 }).toArray().catch(() => []),
    lessonIds.length
      ? getCollection("lessons").find({ id: { $in: lessonIds } })
        .project({ id: 1, title: 1, subjectId: 1, grade: 1, status: 1 }).toArray().catch(() => [])
      : [],
    ]);
  } catch { /* DB chưa sẵn: GET vẫn trả curriculum, chỉ thiếu enrich */ }
  return {
    subjectById: new Map(subjects.map((d) => [String(d._id), d])),
    subjectByNameKey: new Map(subjects.map((d) => [nameKey(d.name), d])),
    lessonById: new Map(lessons.map((d) => [String(d.id), d])),
  };
}

/**
 * Kiểm tra liên kết curriculum trước khi lưu: subjectId phải là môn thật
 * (chưa có thì suy từ tên `sub` khớp danh mục), lessonId phải là bài đã
 * xuất bản đúng lớp + đúng môn. Trả { errors, value } đã đồng bộ tên môn.
 */
async function validateCurriculumLinks(values) {
  const { subjectById, subjectByNameKey, lessonById } = await loadCurriculumLinks(values);
  const errors = [];
  const grades = {};
  for (const [g, entry] of Object.entries(values.grades)) {
    grades[g] = {
      ...entry,
      topics: entry.topics.map((t, i) => {
        let { subjectId, sub } = t;
        if (subjectId && !subjectById.has(String(subjectId))) {
          errors.push(`Lớp ${g} chủ đề ${i + 1}: môn học đã chọn không còn tồn tại`);
        } else if (subjectId) {
          sub = subjectById.get(String(subjectId)).name;
        } else {
          const byName = subjectByNameKey.get(nameKey(sub));
          if (byName) { subjectId = String(byName._id); sub = byName.name; }
        }
        if (t.lessonId) {
          const lesson = lessonById.get(String(t.lessonId));
          if (!lesson) errors.push(`Lớp ${g} chủ đề ${i + 1}: bài học đã gắn không còn tồn tại`);
          else if (lesson.status !== "published") errors.push(`Lớp ${g} chủ đề ${i + 1}: bài học “${lesson.title}” chưa xuất bản`);
          else if (Number(lesson.grade) !== Number(g)) errors.push(`Lớp ${g} chủ đề ${i + 1}: bài học “${lesson.title}” thuộc Lớp ${lesson.grade ?? "?"}`);
          else if (subjectId && lesson.subjectId && String(lesson.subjectId) !== String(subjectId)) {
            errors.push(`Lớp ${g} chủ đề ${i + 1}: bài học “${lesson.title}” không thuộc môn ${sub}`);
          } else if (!subjectId && lesson.subjectId && subjectById.has(String(lesson.subjectId))) {
            subjectId = String(lesson.subjectId);
            sub = subjectById.get(String(lesson.subjectId)).name;
          }
        }
        return { ...t, sub, subjectId: subjectId || null, lessonId: t.lessonId || null };
      }),
    };
  }
  return { errors, value: { grades } };
}

/** GET: tên môn theo subjectId hiện tại + tiêu đề/trạng thái bài đã gắn. */
async function enrichCurriculum(values) {
  const enriched = enrichAgeCurriculum(values);
  if (!enriched?.grades) return enriched;
  const { subjectById, subjectByNameKey, lessonById } = await loadCurriculumLinks(enriched);
  const grades = {};
  for (const [g, entry] of Object.entries(enriched.grades)) {
    grades[g] = {
      ...entry,
      topics: (entry.topics || []).map((t) => {
        const subject = (t.subjectId && subjectById.get(String(t.subjectId)))
          || subjectByNameKey.get(nameKey(t.sub));
        const lesson = t.lessonId ? lessonById.get(String(t.lessonId)) : null;
        return {
          ...t,
          subjectId: subject ? String(subject._id) : (t.subjectId || null),
          sub: subject?.name || t.sub,
          subjectMissing: Boolean(t.subjectId && !subject),
          lessonId: t.lessonId || null,
          lessonTitle: lesson?.title || null,
          lessonStatus: lesson?.status || null,
          lessonMissing: Boolean(t.lessonId && !lesson),
        };
      }),
    };
  }
  return { ...enriched, grades };
}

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
          config: { key, values: await enrichCurriculum(DEFAULT_AGE_CURRICULUM), updatedAt: null },
        });
      }
      return sendSuccess(res, fromGame);
    }
    sendSuccess(res, {
      key,
      gameId: null,
      source: "store",
      gamesCount: 0,
      config: { key, values: key === AGE_CURRICULUM_KEY ? await enrichCurriculum(stored.values) : stored.values, updatedAt: stored.updatedAt },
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
      const linked = await validateCurriculumLinks(value);
      if (linked.errors.length) return sendError(res, linked.errors.join("; "), 400);
      values = linked.value;
    }
    // Key có trang quản trị riêng (vòng quay, vật phẩm avatar, Vườn Thủ
    // Hộ): validate + chuẩn hoá ở server, JSON sai không ghi đè bản tốt.
    const checked = validateGameConfig(key, values);
    if (checked.errors.length) return sendError(res, checked.errors.slice(0, 6).join("; "), 400);
    values = checked.value;
    const saved = await configStore.set(key, values, req.user);
    // Chỉ ghi key + độ lớn JSON, không ghi nội dung cấu hình vào nhật ký.
    audit({ req, action: AUDIT.GAME_CONFIG_WRITE, target: key, message: `Lưu cấu hình game (${JSON.stringify(values).length} ký tự)` }).catch(() => {});
    sendSuccess(res, {
      key: saved.key,
      gameId: null,
      source: "store",
      gamesCount: 0,
      config: { key: saved.key, values: key === AGE_CURRICULUM_KEY ? await enrichCurriculum(saved.values) : saved.values, updatedAt: saved.updatedAt },
    });
  } catch (e) {
    next(e);
  }
});

export default router;

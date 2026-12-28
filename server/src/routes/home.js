import { Router } from "express";
import { optionalAuth } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import * as setupService from "../services/setupService.js";
import * as notificationService from "../services/notificationService.js";
import * as petService from "../services/petService.js";
import * as gameProgressService from "../services/gameProgressService.js";
import * as convService from "../services/conversationService.js";
import { getWallet } from "../services/authService.js";
import { getUserTaskProgress } from "../services/taskEngineService.js";
import { getActiveEventsForStudent } from "../services/eventService.js";
import { getDueReminders } from "../services/reminderService.js";
import { getAllPlantTypes } from "../services/gardenService.js";
import * as gameService from "../services/gameService.js";
import { canAccessAgeRestrictedContent, isAgeRestrictedGameId } from "../lib/contentAgePolicy.js";
import { getBlockedSubjects } from "../services/parentControlService.js";
import { getContinueLessonForStudent } from "../services/lessonService.js";
import { HOME_CATALOG_GROUPS, catalogVersionOf } from "../services/homeCatalogLogic.js";

const router = Router();

/**
 * Nhóm catalog nặng của trang chủ (Nguyên yêu cầu 28/12/2026): /api/home
 * KHÔNG trả thẳng games/templates/plantTypes nữa mà chỉ trả
 * `versions.<group> = { version, updatedAt, count }`. Client so với bản
 * đã lưu ở localStorage: khớp → dùng cache, không gọi thêm; lệch/thiếu/
 * hỏng → gọi đúng `GET /api/home/catalog/<group>` của nhóm đó.
 *
 * `version` là hash nội dung đúng danh sách sẽ trả cho chính user này
 * (games đã lọc môn bị chặn/khoá tuổi), nên admin sửa/xoá/đổi trạng thái
 * bất kỳ mục nào cũng đổi version — không phụ thuộc việc mọi đường sửa
 * có bump updatedAt hay không. `updatedAt` là mốc sửa mới nhất trong
 * nhóm để client/debug nhìn thấy (vd "games cập nhật 28/12/2026").
 */

/** Nạp đúng một nhóm catalog theo switch/case — nhóm lạ trả null. */
async function loadCatalogGroup(group, { userId, role }) {
  switch (group) {
    case "games": {
      const listed = await gameService.list({ status: "published", rangeAll: true });
      let items = listed.items || [];
      if (!canAccessAgeRestrictedContent(role)) {
        items = items.filter(
          (g) => !isAgeRestrictedGameId(g?.id) && !isAgeRestrictedGameId(g?.code) && !isAgeRestrictedGameId(g?.slug)
        );
      }
      if (role === "student" && userId) {
        const blocked = await getBlockedSubjects(userId).catch(() => []);
        if (blocked.length) items = items.filter((g) => !blocked.includes(g.subject));
      }
      return items;
    }
    case "templates":
      return setupService.listTemplatesSlim();
    case "plantTypes":
      return getAllPlantTypes();
    default:
      return null;
  }
}


/**
 * GET /api/home/catalog/:group — dữ liệu đầy đủ của MỘT nhóm catalog,
 * chỉ gọi khi version ở /api/home lệch bản localStorage của client.
 * Trả kèm version/updatedAt để client lưu cache khớp đúng dữ liệu này.
 */
router.get("/catalog/:group", optionalAuth, async (req, res, next) => {
  try {
    const group = req.params.group;
    if (!HOME_CATALOG_GROUPS.includes(group)) {
      return sendError(res, "Nhóm dữ liệu trang chủ không hợp lệ", 404);
    }
    const items = await loadCatalogGroup(group, {
      userId: req.user?.sub || null,
      role: req.user?.role || null,
    });
    sendSuccess(res, { group, ...catalogVersionOf(items), items: items || [] });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/home — dữ liệu nhẹ theo user cho trang chủ + version các nhóm
 * catalog nặng (games/templates/plantTypes, xem trên). Mỗi mục lỗi thì
 * field đó về null/rỗng (Promise.allSettled), không sập cả trang chủ.
 *
 * Điểm danh (check-in) và quà hằng ngày KHÔNG còn nằm trong /home:
 * client gọi API riêng và chỉ khi là học sinh —
 * GET/POST /api/users/me/check-in, POST /api/auth/me/wallet/daily-gift.
 *
 * Khách chưa đăng nhập (optionalAuth): chỉ nhận versions catalog công
 * khai, các mục của user để null/rỗng.
 */
router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub || null;
    const role = req.user?.role || null;

    const sections = {
      wallet: userId ? () => getWallet(userId) : null,
      notifications: userId ? () => notificationService.listByUser(userId, {}) : null,
      dailyTasks: userId
        ? async () => {
            const tasks = await getUserTaskProgress(userId, "DAILY");
            return {
              scope: "DAILY",
              tasks,
              completedCount: tasks.filter((t) => t.completed).length,
              totalCount: tasks.length,
            };
          }
        : null,
      recentProgress: userId ? () => recentProgress(userId, role) : null,
      continueLesson:
        userId && role === "student" ? () => getContinueLessonForStudent(userId) : null,
      events:
        userId && (role === "student" || role === "admin")
          ? () => getActiveEventsForStudent(userId)
          : null,
      pet: userId
        ? async () => {
            const pet = await petService.getByUser(userId);
            return petService.serialize(pet, await petService.getLook(userId));
          }
        : null,
      chatUnread: userId
        ? async () => {
            const convs = await convService.listConversationsEnriched(userId);
            return (convs || []).reduce((sum, c) => sum + (c.unread || 0), 0);
          }
        : null,
      dueReminders: userId ? () => getDueReminders() : null,
    };

    const keys = Object.keys(sections);
    const [settled, versionSettled] = await Promise.all([
      Promise.allSettled(keys.map((k) => (sections[k] ? sections[k]() : Promise.resolve(null)))),
      Promise.allSettled(
        HOME_CATALOG_GROUPS.map((group) => loadCatalogGroup(group, { userId, role }))
      ),
    ]);
    const data = {};
    keys.forEach((k, i) => {
      data[k] = settled[i].status === "fulfilled" ? settled[i].value : null;
    });
    for (const k of ["notifications", "recentProgress", "events", "dueReminders"]) {
      if (!Array.isArray(data[k])) data[k] = [];
    }
    if (typeof data.chatUnread !== "number") data.chatUnread = 0;

    // Nhóm nào lỗi khi tính version → null: client giữ cache cũ (nếu có)
    // và không gọi catalog nhóm đó trong lượt này.
    data.versions = {};
    HOME_CATALOG_GROUPS.forEach((group, i) => {
      data.versions[group] =
        versionSettled[i].status === "fulfilled"
          ? catalogVersionOf(versionSettled[i].value)
          : null;
    });

    sendSuccess(res, data);
  } catch (e) {
    next(e);
  }
});

/** Tiến độ chơi gần đây — cùng cách ghép tên game với GET /users/me/games. */
async function recentProgress(userId, role) {
  const list = (await gameProgressService.getByUser(userId)).filter(
    (p) => p.gameId !== gameProgressService.XP_LEDGER_GAME_ID
      && (canAccessAgeRestrictedContent(role) || !isAgeRestrictedGameId(p.gameId))
  );
  return gameProgressService.mergeGameProgressForDisplay(list);
}

export default router;

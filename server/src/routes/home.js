import { Router } from "express";
import { optionalAuth } from "../middleware/auth.js";
import { sendSuccess } from "../utils/response.js";
import * as setupService from "../services/setupService.js";
import * as notificationService from "../services/notificationService.js";
import * as petService from "../services/petService.js";
import * as gameProgressService from "../services/gameProgressService.js";
import * as convService from "../services/conversationService.js";
import { getWallet, claimDailyStarGift } from "../services/authService.js";
import { getUserTaskProgress } from "../services/taskEngineService.js";
import { getActiveEventsForStudent } from "../services/eventService.js";
import { getCheckinStatus } from "../services/checkinService.js";
import { getDueReminders } from "../services/reminderService.js";
import { getAllPlantTypes } from "../services/gardenService.js";
import * as gameService from "../services/gameService.js";
import { canAccessAgeRestrictedContent, isAgeRestrictedGameId } from "../lib/contentAgePolicy.js";
import { getBlockedSubjects } from "../services/parentControlService.js";
import { getContinueLessonForStudent } from "../services/lessonService.js";

const router = Router();

/**
 * GET /api/home — dữ liệu gộp cho trang chủ (Nguyên chốt 2026-12-11:
 * trang chủ chỉ gọi 2–3 API: games riêng + /home này + /auth/me ở tầng app).
 *
 * Trước đây mở trang chủ là ~13 request rời: templates, thông báo, nhiệm
 * vụ ngày, ví, quà hằng ngày, tiến độ chơi, sự kiện mùa, loại cây (cho
 * khối sự kiện), pet, điểm danh, tin nhắn chưa đọc, nhắc việc tới hạn.
 * Nay tất cả nằm trong một response, mỗi mục một field; mục nào lỗi thì
 * field đó về null/rỗng (Promise.allSettled) chứ không sập cả trang chủ —
 * đúng hành vi "lỗi thì ẩn lặng lẽ" của từng hook cũ.
 *
 * Khách chưa đăng nhập (optionalAuth): chỉ nhận phần công khai
 * (templates + plantTypes), các mục của user để null/rỗng — trang chủ
 * khách không cần gọi thêm API nào ngoài games + /home.
 *
 * Lưu ý quà hằng ngày: trước đây client POST /auth/me/wallet/daily-gift
 * mỗi lần mở trang chủ; nay server nhận quà luôn trong lượt gọi này
 * (claimDailyStarGift idempotent theo ngày, admin không nhận) và trả kết
 * quả ở `dailyGift` để client hiện hộp quà như cũ. Ví đọc SAU khi nhận
 * quà nên số sao đã gồm quà hôm nay.
 */
router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub || null;
    const role = req.user?.role || null;

    // Quà hằng ngày nhận trước (tuần tự) để ví đọc sau đã đúng số sao.
    let dailyGift = null;
    if (userId && role !== "admin") {
      dailyGift = await claimDailyStarGift(userId).catch(() => null);
    }

    const sections = {
      templates: async () => {
        // Bản gọn cho trang chủ/danh mục/game (projection ở Mongo, không
        // đếm gamesCount). Giữ htmlUrl/fileName vì StudentApp mở game từ
        // chính danh sách này qua cache dùng chung.
        return setupService.listTemplatesSlim();
      },
      plantTypes: () => getAllPlantTypes(),
      // Game học tập đã xuất bản — gộp vào /home để trang chủ khỏi gọi
      // riêng games?status=published (Nguyên yêu cầu 21/12). Học sinh bị
      // phụ huynh chặn môn nào thì lọc như route /games.
      games: async () => {
        const listed = await gameService.list({ status: "published", rangeAll: true });
        let items = listed.items || [];
        if (role === "student" && userId) {
          const blocked = await getBlockedSubjects(userId).catch(() => []);
          if (blocked.length) items = items.filter((g) => !blocked.includes(g.subject));
        }
        return items;
      },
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
      // Panel "Học tiếp" cột phải hero: chỉ học sinh mới có tiến độ bài
      // học của chính mình; vai khác/khách nhận null, client hiện lối vào
      // bài học/đăng nhập thay số liệu của người khác.
      continueLesson:
        userId && role === "student" ? () => getContinueLessonForStudent(userId) : null,
      // Sự kiện mùa: route /events/active chỉ cho student/admin — giữ
      // đúng phạm vi đó, vai khác nhận mảng rỗng.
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
      checkin: userId ? () => getCheckinStatus(userId) : null,
      chatUnread: userId
        ? async () => {
            const convs = await convService.listConversationsEnriched(userId);
            return (convs || []).reduce((sum, c) => sum + (c.unread || 0), 0);
          }
        : null,
      dueReminders: userId ? () => getDueReminders(userId) : null,
    };

    const keys = Object.keys(sections);
    const settled = await Promise.allSettled(
      keys.map((k) => (sections[k] ? sections[k]() : Promise.resolve(null)))
    );
    const data = { dailyGift };
    keys.forEach((k, i) => {
      data[k] = settled[i].status === "fulfilled" ? settled[i].value : null;
    });
    // Chuẩn hoá rỗng cho các mục danh sách để client khỏi tự phòng thủ.
    for (const k of ["templates", "plantTypes", "games", "notifications", "recentProgress", "events", "dueReminders"]) {
      if (!Array.isArray(data[k])) data[k] = [];
    }
    if (typeof data.chatUnread !== "number") data.chatUnread = 0;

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

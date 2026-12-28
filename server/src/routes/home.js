import { Router } from "express";
import { optionalAuth } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import * as setupService from "../services/setupService.js";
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
import * as assignmentService from "../services/assignmentService.js";
import * as classService from "../services/classService.js";
import {
  HOME_CATALOG_GROUPS,
  HOME_GROUPS,
  catalogVersionOf,
  maxUpdatedAt,
  rememberHomeCatalogState,
  unavailableVersion,
  versionOfValue,
} from "../services/homeCatalogLogic.js";

const router = Router();

/**
 * Trang chủ (Nguyên yêu cầu 28/12/2026): GET /api/home KHÔNG trả dữ liệu
 * chi tiết nữa — không notifications, không games/templates, không ví/
 * nhiệm vụ/tiến độ/pet/sự kiện... Chỉ trả:
 *   { updatedAt, checkedAt, versions: { <group>: {version, updatedAt,
 *     count, available} } }
 * Client hiện bản localStorage ngay, so version từng nhóm: khớp → dùng
 * cache, không gọi thêm; lệch/thiếu/hỏng → gọi đúng API GET riêng của
 * nhóm đó qua switch/case phía client rồi lưu lại cache.
 *
 * notifications lấy ở GET /api/notifications (+ banner ?source=broadcast)
 * và realtime socket; điểm danh/quà ngày cũng API riêng chỉ học sinh.
 */

/** Nhóm có áp dụng cho user này không (khách/vai không phù hợp → available:false). */
function isGroupAvailable(group, { userId, role }) {
  switch (group) {
    case "games":
    case "templates":
    case "plantTypes":
      return true;
    case "continueLesson":
      return Boolean(userId && role === "student");
    case "events":
      return Boolean(userId && (role === "student" || role === "admin"));
    case "upcomingAssignments":
      return Boolean(userId && ["student", "teacher", "admin"].includes(role));
    case "wallet":
    case "dailyTasks":
    case "recentProgress":
    case "pet":
    case "chatUnread":
    case "dueReminders":
      return Boolean(userId);
    default:
      return false;
  }
}

/** Nạp dữ liệu đúng một nhóm theo switch/case — chỉ để tính version. */
async function loadHomeGroup(group, { userId, role }) {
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
    case "wallet":
      return getWallet(userId);
    case "dailyTasks": {
      const tasks = await getUserTaskProgress(userId, "DAILY");
      return {
        scope: "DAILY",
        tasks,
        completedCount: tasks.filter((t) => t.completed).length,
        totalCount: tasks.length,
      };
    }
    case "recentProgress":
      return recentProgress(userId, role);
    case "continueLesson":
      return getContinueLessonForStudent(userId);
    case "events":
      return getActiveEventsForStudent(userId);
    case "pet": {
      const pet = await petService.getByUser(userId);
      return petService.serialize(pet, await petService.getLook(userId));
    }
    case "chatUnread": {
      const convs = await convService.listConversationsEnriched(userId);
      return (convs || []).reduce((sum, c) => sum + (c.unread || 0), 0);
    }
    case "dueReminders":
      return getDueReminders();
    case "upcomingAssignments":
      return upcomingAssignments(userId, role);
    default:
      return null;
  }
}

/**
 * GET /api/home/catalog/:group — dữ liệu đầy đủ của MỘT nhóm catalog,
 * chỉ gọi khi version ở /api/home lệch bản localStorage của client.
 * Các nhóm còn lại dùng API GET riêng sẵn có của từng tính năng.
 */
router.get("/catalog/:group", optionalAuth, async (req, res, next) => {
  try {
    const group = req.params.group;
    if (!HOME_CATALOG_GROUPS.includes(group)) {
      return sendError(res, "Nhóm dữ liệu trang chủ không hợp lệ", 404);
    }
    const items = await loadHomeGroup(group, {
      userId: req.user?.sub || null,
      role: req.user?.role || null,
    });
    sendSuccess(res, { group, ...catalogVersionOf(items), items: items || [] });
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/home — chỉ updatedAt/checkedAt + versions từng nhóm.
 * Nhóm lỗi khi tính version → version:null, available:true để client giữ
 * cache cũ và không gọi API nhóm đó trong lượt này; nhóm không áp dụng
 * cho khách/vai này → available:false để client dùng mặc định, không
 * dùng cache của vai khác.
 */
router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const ctx = { userId: req.user?.sub || null, role: req.user?.role || null };
    const settled = await Promise.allSettled(
      HOME_GROUPS.map((group) =>
        isGroupAvailable(group, ctx) ? loadHomeGroup(group, ctx) : Promise.resolve(undefined)
      )
    );
    const versions = {};
    HOME_GROUPS.forEach((group, i) => {
      if (!isGroupAvailable(group, ctx)) {
        versions[group] = unavailableVersion();
      } else if (settled[i].status === "fulfilled") {
        versions[group] = versionOfValue(settled[i].value);
      } else {
        versions[group] = { version: null, updatedAt: null, count: 0, available: true };
      }
    });
    rememberHomeCatalogState(versions);
    const checkedAt = new Date().toISOString();
    sendSuccess(res, {
      updatedAt: maxUpdatedAt(versions) || checkedAt,
      checkedAt,
      versions,
    });
  } catch (e) {
    next(e);
  }
});

/** Bài tập sắp hạn cho section dưới Học tiếp — cùng phạm vi GET /assignments. */
async function upcomingAssignments(userId, role) {
  if (role === "teacher" || role === "admin") {
    const assignments = await assignmentService.listAssignments({
      teacherId: userId, includeProgress: true,
    });
    return { assignments, completedIds: [] };
  }
  const cls = await classService.getStudentClass(userId);
  const [classAssignments, completed] = await Promise.all([
    cls ? assignmentService.listAssignments({ classId: cls.id, status: "ACTIVE" }) : [],
    assignmentService.getStudentCompletedAssignments(userId),
  ]);
  return {
    assignments: classAssignments.filter(
      (a) => !a.targetStudentIds?.length || a.targetStudentIds.includes(userId),
    ),
    completedIds: completed.map((c) => c.assignment?.id).filter(Boolean),
  };
}

/** Tiến độ chơi gần đây — cùng cách ghép tên game với GET /users/me/games. */
async function recentProgress(userId, role) {
  const list = (await gameProgressService.getByUser(userId)).filter(
    (p) => p.gameId !== gameProgressService.XP_LEDGER_GAME_ID
      && (canAccessAgeRestrictedContent(role) || !isAgeRestrictedGameId(p.gameId))
  );
  return gameProgressService.mergeGameProgressForDisplay(list);
}

export default router;

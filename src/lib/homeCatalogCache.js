/**
 * Cache dữ liệu trang chủ ở localStorage (Nguyên yêu cầu 28/12/2026).
 *
 * GET /api/home chỉ trả { updatedAt, checkedAt, versions } — không dữ
 * liệu chi tiết, không notifications. Ở đây:
 * - hiện bản cache ngay trong lúc chờ /api/home đối chiếu;
 * - version khớp bản đã lưu → dùng cache, KHÔNG gọi API nhóm đó;
 * - version lệch / chưa có cache / cache hỏng → gọi đúng API GET riêng
 *   của nhóm đó qua switch/case `fetchHomeGroup`, rồi lưu lại kèm version;
 * - gọi API lỗi (mất mạng) → giữ cache cũ nếu có, không làm trắng trang;
 * - nhóm available:false (khách/vai không áp dụng) → mặc định, không
 *   dùng cache của vai/tài khoản khác.
 *
 * Scope cache: templates/plantTypes công khai dùng chung; mọi nhóm còn
 * lại phụ thuộc user (games lọc môn bị chặn/khoá tuổi) nên khoá theo user.
 */
import {
  eventService,
  gameProgressService,
  homeService,
  myPetService,
  reminderService,
  walletService,
  assignmentService,
} from "../services/api.js";
import { taskService } from "../services/taskService.js";
import { lessonService } from "../services/lessonService.js";
import { conversationApi } from "../services/conversationApi.js";

export const HOME_CATALOG_GROUPS = ["games", "templates", "plantTypes"];
export const HOME_GROUPS = [
  ...HOME_CATALOG_GROUPS,
  "wallet",
  "dailyTasks",
  "recentProgress",
  "continueLesson",
  "events",
  "pet",
  "chatUnread",
  "dueReminders",
  "upcomingAssignments",
];

const KEY_PREFIX = "eduplay:home-data:v2:";
const LEGACY_CATALOG_PREFIX = "eduplay:home-catalog:v1:";

export function catalogScope(group, user) {
  switch (group) {
    case "templates":
    case "plantTypes":
      return "public";
    case "games":
      return user?.id ? `user:${user.id}` : "guest";
    default:
      return user?.id ? `user:${user.id}` : "guest";
  }
}

function storageKey(group, user) {
  return `${KEY_PREFIX}${catalogScope(group, user)}:${group}`;
}

/** Giá trị mặc định từng nhóm khi chưa có cache / nhóm không áp dụng. */
export function homeGroupDefault(group) {
  switch (group) {
    case "games":
    case "templates":
    case "plantTypes":
    case "recentProgress":
    case "events":
    case "dueReminders":
      return [];
    case "chatUnread":
      return 0;
    case "wallet":
    case "dailyTasks":
    case "continueLesson":
    case "pet":
    case "upcomingAssignments":
    default:
      return null;
  }
}

/** Cache có đúng hình dạng của nhóm không (hỏng → coi như chưa có). */
function isValidValue(group, value) {
  switch (group) {
    case "games":
    case "templates":
    case "plantTypes":
    case "recentProgress":
    case "events":
    case "dueReminders":
      return Array.isArray(value);
    case "chatUnread":
      return typeof value === "number" && Number.isFinite(value);
    case "wallet":
    case "dailyTasks":
    case "continueLesson":
    case "pet":
    case "upcomingAssignments":
      return value === null || (typeof value === "object" && !Array.isArray(value));
    default:
      return false;
  }
}

/** Đọc cache một nhóm; hỏng/thiếu/sai hình dạng → null. */
export function readHomeCache(group, user) {
  try {
    const raw = localStorage.getItem(storageKey(group, user));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.version === "string" && isValidValue(group, parsed.value)) {
        return parsed;
      }
      return null;
    }
    // Bản catalog v1 (chỉ games/templates/plantTypes, field `items`):
    // dùng tiếp để lần mở đầu sau nâng cấp không phải tải lại catalog.
    if (HOME_CATALOG_GROUPS.includes(group)) {
      const legacyRaw = localStorage.getItem(
        `${LEGACY_CATALOG_PREFIX}${catalogScope(group, user)}:${group}`
      );
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (legacy && typeof legacy.version === "string" && Array.isArray(legacy.items)) {
          return { version: legacy.version, updatedAt: legacy.updatedAt || null, value: legacy.items };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export const readCatalogCache = readHomeCache;

export function writeHomeCache(group, user, entry) {
  try {
    localStorage.setItem(storageKey(group, user), JSON.stringify(entry));
  } catch {
    // Hết quota / trình duyệt chặn storage: bỏ qua, lần sau gọi lại API.
  }
}

/** Gọi API GET riêng đúng một nhóm qua switch/case — nhóm lạ không gọi gì. */
export async function fetchHomeGroup(group, user) {
  switch (group) {
    case "games": {
      const data = await homeService.catalog("games");
      return Array.isArray(data?.items) ? data.items : [];
    }
    case "templates": {
      const data = await homeService.catalog("templates");
      return Array.isArray(data?.items) ? data.items : [];
    }
    case "plantTypes": {
      const data = await homeService.catalog("plantTypes");
      return Array.isArray(data?.items) ? data.items : [];
    }
    case "wallet":
      return walletService.get();
    case "dailyTasks":
      return taskService.getTasks("DAILY");
    case "recentProgress": {
      const list = await gameProgressService.listGames();
      return Array.isArray(list) ? list : [];
    }
    case "continueLesson": {
      const data = await lessonService.continueLesson().catch(() => null);
      // Chỉ giữ bài đang học/đề xuất; dữ liệu cũ còn bài đã học thì lọc
      // bỏ, lọc xong trống mới rơi xuống fallback bài chưa học bên dưới.
      const fresh = Array.isArray(data?.lessons)
        ? data.lessons.filter((l) => l && l.status !== "done")
        : (data?.lesson && data.lesson.status !== "done" ? [data.lesson] : []);
      if (fresh.length) return { ...data, lesson: fresh[0], lessons: fresh.slice(0, 2) };
      if (data && Number(data.totalCount) > 0 && Number(data.completedCount) >= Number(data.totalCount)) return data;
      // Fallback mọi vai: /lessons/continue rỗng/lỗi (cache cũ, API lỗi)
      // vẫn lấy bài đang học, không có thì đề xuất bài chưa học; không
      // hiện bài đã học xong (Nguyên chốt 30/12).
      const [published, progress] = await Promise.all([
        lessonService.listPublished({ perPage: 20 }).catch(() => null),
        lessonService.listMyProgress().catch(() => []),
      ]);
      const items = Array.isArray(published?.data) ? published.data : Array.isArray(published) ? published : [];
      const progressById = new Map((Array.isArray(progress) ? progress : []).map((x) => [x.lessonId, x]));
      const statusOf = (item) => {
        const pr = progressById.get(item.id);
        if (pr?.completedAt || pr?.completed) return "done";
        if (pr && ((pr.attempts || 0) > 0 || (pr.correctCount || 0) > 0)) return "doing";
        return "todo";
      };
      const doingItems = items.filter((item) => statusOf(item) === "doing");
      const lessons = (doingItems.length ? doingItems : items.filter((item) => statusOf(item) === "todo"))
        .slice(0, 2)
        .map((item) => ({
          id: item.id,
          title: item.title || "",
          subject: item.subject || "",
          grade: item.grade ?? null,
          status: statusOf(item),
          correctCount: progressById.get(item.id)?.correctCount || 0,
          totalQuestions: progressById.get(item.id)?.totalQuestions || 0,
        }));
      if (!lessons.length) return data;
      return {
        lesson: lessons[0],
        lessons,
        completedCount: (Array.isArray(progress) ? progress : []).filter((x) => x.completedAt || x.completed).length,
        totalCount: published?.pagination?.total || items.length,
      };
    }
    case "events": {
      const list = await eventService.active();
      return Array.isArray(list) ? list : [];
    }
    case "pet":
      return myPetService.get();
    case "chatUnread": {
      const convs = await conversationApi.list();
      return (convs || []).reduce((sum, c) => sum + (c.unread || 0), 0);
    }
    case "dueReminders": {
      const list = await reminderService.getDue();
      return Array.isArray(list) ? list : [];
    }
    case "upcomingAssignments": {
      const assignments = await assignmentService.list();
      const completed = user?.role === "student"
        ? await assignmentService.getMyCompleted().catch(() => [])
        : [];
      return {
        assignments: Array.isArray(assignments) ? assignments : [],
        completedIds: (completed || []).map((c) => c.assignment?.id).filter(Boolean),
      };
    }
    default:
      throw new Error(`Nhóm dữ liệu trang chủ không hợp lệ: ${group}`);
  }
}

export const fetchCatalogGroup = fetchHomeGroup;

const inflight = new Map();

/**
 * Đối chiếu versions từ /api/home với cache, trả dữ liệu từng nhóm.
 * Chỉ nhóm lệch/thiếu/hỏng mới phát sinh request; nhóm version null
 * (server lỗi tính version) giữ cache cũ; available:false dùng mặc định.
 */
export async function resolveHomeData(versions, user) {
  const result = {};
  await Promise.all(
    HOME_GROUPS.map(async (group) => {
      const meta = versions?.[group] || null;
      if (meta && meta.available === false) {
        result[group] = homeGroupDefault(group);
        return;
      }
      const cached = readHomeCache(group, user);
      const continueEmpty = group === "continueLesson" && cached
        && ((!cached.value?.lesson && !(cached.value?.lessons?.length))
          || cached.value?.lesson?.status === "done"
          || (cached.value?.lessons || []).some((l) => l?.status === "done"));
      if (!meta?.version && !continueEmpty) {
        result[group] = cached ? cached.value : homeGroupDefault(group);
        return;
      }
      if (cached && cached.version === meta?.version && !continueEmpty) {
        result[group] = cached.value;
        return;
      }
      const key = storageKey(group, user);
      if (!inflight.has(key)) {
        inflight.set(
          key,
          fetchHomeGroup(group, user)
            .then((value) => {
              const valid = isValidValue(group, value) ? value : homeGroupDefault(group);
              writeHomeCache(group, user, {
                version: meta?.version || `continue-fallback-${Date.now()}`,
                updatedAt: meta?.updatedAt || null,
                savedAt: new Date().toISOString(),
                value: valid,
              });
              return valid;
            })
            .finally(() => inflight.delete(key))
        );
      }
      try {
        result[group] = await inflight.get(key);
      } catch {
        // Mất mạng/API lỗi: dùng cache cũ (dù version lệch) hơn là trắng.
        result[group] = cached ? cached.value : homeGroupDefault(group);
      }
    })
  );
  return result;
}

export const resolveHomeCatalog = resolveHomeData;

/** Dữ liệu cache hiện có để hiện ngay trong lúc chờ /api/home. */
export function peekHomeData(user) {
  const result = {};
  for (const group of HOME_GROUPS) {
    const cached = readHomeCache(group, user);
    // Cache cũ chỉ còn bài đã học thì không hiện ngay (panel sẽ lọc
    // trống); còn bài đang học/đề xuất thì hiện ngay, panel tự bỏ
    // bài đã học đi kèm.
    const peekLessons = cached?.value?.lessons?.length ? cached.value.lessons : (cached?.value?.lesson ? [cached.value.lesson] : []);
    const emptyContinue = group === "continueLesson" && cached
      && !peekLessons.some((l) => l && l.status !== "done");
    result[group] = cached && !emptyContinue ? cached.value : null;
  }
  return result;
}

export const peekHomeCatalog = peekHomeData;

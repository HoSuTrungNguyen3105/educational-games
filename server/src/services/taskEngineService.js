import { getCollection } from "../db.js";
import { addCoins, addXp } from "./authService.js";
import { buildDefaultTasks } from "./taskDefaults.js";
import { REWARD_LIMITS, validateRewardNumber, rewardWarningsForTask } from "../utils/rewardLimits.js";

const TASKS_COL = "tasks";
const PROGRESS_COL = "user_task_progress";
const EVENTS_COL = "task_events";

// PLAY_23: phần thưởng HIẾM của vòng quay (Nguyên chốt 27/12). Dữ liệu cũ
// tên mã thô + thưởng 1.000.000 xu: chuẩn hoá khi trả API và khi nhận —
// tên hiển thị rõ hiếm, thưởng hạ về mức hợp lí 100 xu (dưới trần
// REWARD_LIMITS.taskCoin), ô vòng quay weight rất thấp nên khó trúng.
export const RARE_TASK_CODE = "PLAY_23";
export const RARE_TASK_REWARD_COIN = 100;
const TASK_TYPE_LABEL = {
  GAME_PLAYED: (t) => `Chơi ${t} trận`,
  GAME_WON: (t) => `Thắng ${t} trận`,
  QUESTION_ANSWERED: (t) => `Trả lời ${t} câu`,
  ANSWER_CORRECT: (t) => `Trả lời đúng ${t} câu`,
  XP_EARNED: (t) => `Kiếm ${t} XP`,
  LOGIN: () => "Đăng nhập hôm nay",
  SPIN: (t) => `Quay vòng may mắn ${t} lượt`,
};
export function taskDisplayName(task) {
  if (task?.code === RARE_TASK_CODE) return "Phần thưởng hiếm — Thắng lớn vòng quay";
  const name = String(task?.name || "").trim();
  const code = String(task?.code || "").trim();
  const looksLikeCode = !name || name === code || /^[A-Z][A-Z0-9_]*(_\d+)?$/.test(name);
  if (!looksLikeCode) return name;
  const label = TASK_TYPE_LABEL[task?.type];
  return label ? label(task.target || 1) : "Nhiệm vụ học tập";
}
export function cappedTaskReward(task) {
  const rare = task?.code === RARE_TASK_CODE;
  return {
    rewardCoin: rare
      ? RARE_TASK_REWARD_COIN
      : Math.min(REWARD_LIMITS.taskCoin, Math.max(0, Number(task?.rewardCoin) || 0)),
    rewardXp: Math.min(REWARD_LIMITS.taskXp, Math.max(0, Number(task?.rewardXp) || 0)),
    rarity: rare ? "rare" : null,
    rewardAbnormal: !rare && rewardWarningsForTask(task || {}).length > 0,
  };
}

// ── Scope helpers ──

function todayKey() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function weekKey() {
  const d = new Date();
  const jan1 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const dayOfYear = Math.floor((d - jan1) / 86400000) + 1;
  const weekNum = Math.ceil(dayOfYear / 7);
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

function getPeriodKey(scope) {
  switch (scope) {
    case "DAILY": return todayKey();
    case "WEEKLY": return weekKey();
    case "TOTAL": return "TOTAL";
    case "EVENT": return "TOTAL";
    default: return todayKey();
  }
}

/**
 * Các scope nhiệm vụ học sinh THẬT SỰ nhìn thấy trên trang Nhiệm vụ —
 * trang đó (`DailyTasksPage.jsx`) chỉ có 3 tab Hàng ngày / Hàng tuần /
 * Tổng cộng. Nhiệm vụ scope EVENT không xuất hiện ở tab nào. Mọi nơi cần
 * đếm "nhiệm vụ của học sinh" để đối chiếu với trang đó (vd báo cáo phụ
 * huynh) phải đếm đúng tập này, không đếm toàn bộ nhiệm vụ đang bật.
 */
export const STUDENT_TASK_SCOPES = ["DAILY", "WEEKLY", "TOTAL"];

// ── Task definitions ──

export async function getAllActiveTasks() {
  return getCollection(TASKS_COL)
    .find({ isActive: true })
    .sort({ sortOrder: 1 })
    .toArray();
}

export async function getTaskById(id) {
  const { ObjectId } = await import("mongodb");
  return getCollection(TASKS_COL).findOne({ _id: new ObjectId(id) });
}

// ── User progress ──

async function getOrCreateProgress(userId, taskId, periodKey) {
  const col = getCollection(PROGRESS_COL);
  let doc = await col.findOne({ userId, taskId, periodKey });
  if (!doc) {
    doc = {
      userId,
      taskId,
      progress: 0,
      target: 0,
      completed: false,
      claimed: false,
      completedAt: null,
      claimedAt: null,
      periodKey,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await col.insertOne(doc);
  }
  return doc;
}

export async function getUserTaskProgress(userId, scope = "DAILY") {
  const tasks = await getAllActiveTasks();
  const periodKey = getPeriodKey(scope);
  const scopedTasks = tasks.filter((t) => t.scope === scope);

  const col = getCollection(PROGRESS_COL);
  const progressDocs = await col
    .find({ userId, periodKey, taskId: { $in: scopedTasks.map((t) => t._id.toString()) } })
    .toArray();

  const progressMap = {};
  for (const doc of progressDocs) {
    progressMap[doc.taskId] = doc;
  }

  return scopedTasks.map((task) => {
    const taskId = task._id.toString();
    const p = progressMap[taskId] || { progress: 0, completed: false, claimed: false };
    const result = {
      id: taskId,
      code: task.code,
      name: taskDisplayName(task),
      description: task.code === RARE_TASK_CODE ? "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn" : (task.description && task.description !== task.code ? task.description : taskDisplayName(task)),
      icon: task.icon,
      type: task.type,
      target: task.target,
      scope: task.scope,
      gameId: task.gameId,
      ...cappedTaskReward(task),
      progress: Math.min(p.progress, task.target),
      completed: p.completed,
      claimed: p.claimed,
      completedAt: p.completedAt,
      claimedAt: p.claimedAt,
    };
    // Add spinsLeft for SPIN_WHEEL task
    if (task.code === "SPIN_WHEEL") {
      result.spinsLeft = Math.max(0, task.target - (p.progress || 0));
    }
    return result;
  });
}

export async function getUserAllTaskStatus(userId) {
  const tasks = await getAllActiveTasks();
  const col = getCollection(PROGRESS_COL);

  const results = [];
  for (const task of tasks) {
    const periodKey = getPeriodKey(task.scope);
    const p = await col.findOne({ userId, taskId: task._id.toString(), periodKey });
    results.push({
      id: task._id.toString(),
      code: task.code,
      name: taskDisplayName(task),
      description: task.code === RARE_TASK_CODE ? "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn" : (task.description && task.description !== task.code ? task.description : taskDisplayName(task)),
      icon: task.icon,
      type: task.type,
      target: task.target,
      scope: task.scope,
      gameId: task.gameId,
      ...cappedTaskReward(task),
      progress: Math.min(p?.progress || 0, task.target),
      completed: p?.completed || false,
      claimed: p?.claimed || false,
      completedAt: p?.completedAt || null,
      claimedAt: p?.claimedAt || null,
    });
  }

  return results;
}

// ── Core: process event through task engine ──

export async function processTaskEvent(userId, { eventId, type, gameId, metadata = {} }) {
  if (!type) throw new Error("Event type is required");

  // 1. Dedup check
  if (eventId) {
    const exists = await getCollection(EVENTS_COL).findOne({ eventId });
    if (exists) return { processed: false, reason: "duplicate", eventId };
  }

  // 2. Save event
  if (eventId) {
    await getCollection(EVENTS_COL).insertOne({
      eventId,
      userId,
      type,
      gameId: gameId || null,
      metadata,
      createdAt: new Date().toISOString(),
    });
  }

  // 3. Find matching tasks
  const allTasks = await getAllActiveTasks();
  const matchingTasks = allTasks.filter((task) => {
    if (task.type !== type) return false;
    // If task has gameId, it must match; if task has no gameId, it matches all
    if (task.gameId && gameId && task.gameId !== gameId) return false;
    return true;
  });

  if (!matchingTasks.length) return { processed: true, updated: 0 };

  // 4. Calculate event amount
  let amount = 1;
  if (metadata.amount && metadata.amount > 0) {
    amount = metadata.amount;
  }

  // 5. Update progress for each matching task
  let updated = 0;
  let completedTasks = [];

  for (const task of matchingTasks) {
    const periodKey = getPeriodKey(task.scope);
    const taskId = task._id.toString();
    const col = getCollection(PROGRESS_COL);

    // Upsert progress doc
    await col.updateOne(
      { userId, taskId, periodKey },
      {
        $setOnInsert: {
          target: task.target,
          claimed: false,
          completedAt: null,
          claimedAt: null,
          createdAt: new Date().toISOString(),
        },
        $set: { updatedAt: new Date().toISOString() },
      },
      { upsert: true }
    );

    const pDoc = await col.findOne({ userId, taskId, periodKey });
    if (pDoc.completed) continue; // Already completed, skip

    const newProgress = Math.min((pDoc.progress || 0) + amount, task.target);
    const isCompleted = newProgress >= task.target;

    const update = { progress: newProgress, updatedAt: new Date().toISOString() };
    if (isCompleted) {
      update.completed = true;
      update.completedAt = new Date().toISOString();
    }

    await col.updateOne({ userId, taskId, periodKey }, { $set: update });
    updated++;

    if (isCompleted) {
      completedTasks.push({ taskId, code: task.code, name: taskDisplayName(task) });
    }
  }

  // Con vừa hoàn thành nhiệm vụ NGÀY và nay đã xong TOÀN BỘ nhiệm vụ ngày
  // → báo phụ huynh đã liên kết (chống trùng theo ngày ở parentNotifyService).
  // Fire-and-forget + dynamic import để không tạo vòng import với service
  // thông báo; lỗi gửi không làm hỏng việc ghi tiến độ.
  if (completedTasks.some((t) => matchingTasks.find((m) => m._id.toString() === t.taskId)?.scope === "DAILY")) {
    (async () => {
      const daily = await getUserTaskProgress(userId, "DAILY");
      if (daily.length && daily.every((t) => t.completed)) {
        const { notifyParentsDailyTasksDone } = await import("./notificationService.js");
        await notifyParentsDailyTasksDone(userId);
      }
    })().catch((e) => console.error("[parent-notify] daily tasks done failed:", e.message));
  }

  return { processed: true, updated, completedTasks };
}

// ── Claim reward ──

export async function claimTaskReward(userId, taskId) {
  const task = await getTaskById(taskId);
  if (!task) throw new Error("Nhiệm vụ không tồn tại");

  const periodKey = getPeriodKey(task.scope);
  const col = getCollection(PROGRESS_COL);
  const pDoc = await col.findOne({ userId, taskId, periodKey });

  if (!pDoc) throw new Error("Chưa có tiến độ nhiệm vụ");
  if (!pDoc.completed) throw new Error("Chưa hoàn thành nhiệm vụ");
  if (pDoc.claimed) throw new Error("Đã nhận thưởng rồi");
  const warnings = task.code === RARE_TASK_CODE ? [] : rewardWarningsForTask(task);
  if (warnings.length) {
    throw new Error(`Nhiệm vụ đang có cấu hình thưởng bất thường (${warnings.join("; ")}). Quản trị viên cần chỉnh lại trước khi nhận thưởng.`);
  }

  // Transaction-like: mark claimed first
  await col.updateOne(
    { userId, taskId, periodKey, claimed: false },
    { $set: { claimed: true, claimedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } }
  );

  // Add coins
  const payout = cappedTaskReward(task);
  let newCoins = null;
  if (payout.rewardCoin > 0) {
    newCoins = await addCoins(userId, payout.rewardCoin);
  }

  // Cộng XP thưởng qua addXp — addXp ghi vào NGUỒN XP CHUẨN (stats.totalXP,
  // xem gameProgressService.XP_LEDGER_GAME_ID). Trước đây hàm này
  // chỉ TRẢ rewardXp trong response mà không cộng thật — giao diện báo "nhận
  // XP" nhưng XP tổng không hề tăng, một phần lý do số XP giữa các trang lệch.
  let xpProfile = null;
  if (task.rewardXp > 0) {
    xpProfile = await addXp(userId, task.rewardXp);
  }

  return {
    taskId,
    code: task.code,
    name: taskDisplayName(task),
    rewardXp: payout.rewardXp,
    rewardCoin: payout.rewardCoin,
    rarity: payout.rarity,
    newCoins,
    newXp: xpProfile ? xpProfile.xp : null,
  };
}

// ── Admin: CRUD tasks ──

export async function createTask({ code, name, description, icon, type, target, rewardXp, rewardCoin, scope, gameId, isActive, sortOrder }) {
  if (!code || !name || !type || !target) throw new Error("Thiếu trường bắt buộc (code, name, type, target)");

  const existing = await getCollection(TASKS_COL).findOne({ code });
  if (existing) throw new Error(`Mã nhiệm vụ "${code}" đã tồn tại`);

  const rare = code === RARE_TASK_CODE;
  const doc = {
    code,
    name: rare ? "Phần thưởng hiếm — Thắng lớn vòng quay" : name,
    description: rare ? "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn" : (description || ""),
    icon: icon || "📋",
    type,
    target: validateRewardNumber(target, { label: "Mục tiêu nhiệm vụ", min: 1, max: REWARD_LIMITS.taskTarget }),
    rewardXp: validateRewardNumber(rewardXp || 0, { label: "Thưởng XP", max: REWARD_LIMITS.taskXp }),
    rewardCoin: rare ? RARE_TASK_REWARD_COIN : validateRewardNumber(rewardCoin || 0, { label: "Thưởng xu", max: REWARD_LIMITS.taskCoin }),
    scope: scope || "DAILY",
    gameId: gameId || null,
    isActive: isActive !== false,
    sortOrder: sortOrder || 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const result = await getCollection(TASKS_COL).insertOne(doc);
  return { id: result.insertedId.toString(), ...doc };
}

export async function updateTask(taskId, data) {
  const { ObjectId } = await import("mongodb");
  const col = getCollection(TASKS_COL);
  const existing = await col.findOne({ _id: new ObjectId(taskId) });
  const rare = (data.code || existing?.code) === RARE_TASK_CODE;
  const update = {};
  const fields = ["code", "name", "description", "icon", "type", "target", "rewardXp", "rewardCoin", "scope", "gameId", "isActive", "sortOrder"];
  for (const f of fields) {
    if (data[f] !== undefined) {
      if (f === "target") update[f] = validateRewardNumber(data[f], { label: "Mục tiêu nhiệm vụ", min: 1, max: REWARD_LIMITS.taskTarget });
      else if (f === "rewardXp") update[f] = validateRewardNumber(data[f], { label: "Thưởng XP", max: REWARD_LIMITS.taskXp });
      else if (f === "rewardCoin") update[f] = rare ? RARE_TASK_REWARD_COIN : validateRewardNumber(data[f], { label: "Thưởng xu", max: REWARD_LIMITS.taskCoin });
      else if (rare && f === "name") update[f] = "Phần thưởng hiếm — Thắng lớn vòng quay";
      else if (rare && f === "description") update[f] = "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn";
      else update[f] = f === "sortOrder" ? Number(data[f]) : data[f];
    }
  }
  if (rare) {
    update.name = "Phần thưởng hiếm — Thắng lớn vòng quay";
    update.description = "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn";
    update.rewardCoin = RARE_TASK_REWARD_COIN;
  }
  if (!Object.keys(update).length) return null;
  update.updatedAt = new Date().toISOString();
  await col.updateOne({ _id: new ObjectId(taskId) }, { $set: update });
  return { id: taskId, ...update };
}

export async function deleteTask(taskId) {
  const { ObjectId } = await import("mongodb");
  await getCollection(TASKS_COL).deleteOne({ _id: new ObjectId(taskId) });
}

/**
 * Nạp bộ nhiệm vụ mẫu (dùng chung nguồn với seed khởi tạo trong db.js).
 * Collection rỗng → nạp toàn bộ; đã có một phần → chỉ nạp mẫu còn thiếu.
 * Khớp theo `code` — tasks có unique index trên code và createTask cũng
 * chặn trùng code, nên code là khoá định danh của một nhiệm vụ mẫu.
 * Trả { inserted, skipped, total }.
 */
export async function seedDefaultTasks() {
  const col = getCollection(TASKS_COL);
  const defaults = buildDefaultTasks();
  const existing = await col
    .find({ code: { $in: defaults.map((t) => t.code) } })
    .project({ code: 1 })
    .toArray();
  const existingCodes = new Set(existing.map((t) => t.code));
  const missing = defaults.filter((t) => !existingCodes.has(t.code));
  if (missing.length > 0) {
    await col.insertMany(missing, { ordered: false });
  }
  return { inserted: missing.length, skipped: defaults.length - missing.length, total: defaults.length };
}

// ── Admin: stats ──

export async function getTaskStats() {
  const tasks = await getAllActiveTasks();
  const col = getCollection(PROGRESS_COL);

  // Một lượt quét toàn bộ tiến độ rồi gom trong bộ nhớ — trước đây hàm này
  // chạy 1 query cho MỖI nhiệm vụ (tuần tự) cộng thêm 1 lượt quét toàn bộ
  // và 1 distinct, nên trang thống kê admin mất vài giây mới trả số.
  // Định nghĩa số liệu giữ nguyên y hệt.
  const allProgress = await col.find({}).toArray();
  const taskById = new Map(tasks.map((t) => [t._id.toString(), t]));

  const participants = new Set();
  let totalClaimed = 0;
  let totalCoinsAwarded = 0;
  const perTaskPeriod = new Map(); // `${taskId}|${periodKey}` -> { completed, claimed }
  for (const p of allProgress) {
    if (p.userId) participants.add(p.userId);
    if (p.claimed) {
      totalClaimed += 1;
      totalCoinsAwarded += cappedTaskReward(taskById.get(p.taskId) || {}).rewardCoin;
    }
    const key = `${p.taskId}|${p.periodKey}`;
    const agg = perTaskPeriod.get(key) || { completed: 0, claimed: 0 };
    if (p.completed) agg.completed += 1;
    if (p.claimed) agg.claimed += 1;
    perTaskPeriod.set(key, agg);
  }

  const results = tasks.map((task) => {
    const periodKey = getPeriodKey(task.scope);
    const agg = perTaskPeriod.get(`${task._id.toString()}|${periodKey}`) || { completed: 0, claimed: 0 };
    const payout = cappedTaskReward(task);
    const rare = task.code === RARE_TASK_CODE;
    return {
      ...task,
      _id: undefined,
      id: task._id.toString(),
      // Admin nhiệm vụ: PLAY_23 legacy hiện tên hiếm + 100 xu + rarity,
      // không hiện tên mã thô/thưởng 1.000.000 cũ và không báo vượt trần.
      name: taskDisplayName(task),
      description: rare ? "Phần thưởng hiếm, rất khó quay trúng ở vòng quay may mắn" : task.description,
      rewardCoin: payout.rewardCoin,
      rewardXp: payout.rewardXp,
      rarity: payout.rarity,
      completedCount: agg.completed,
      claimedCount: agg.claimed,
      totalCoinsAwarded: agg.claimed * payout.rewardCoin,
      rewardWarnings: rare ? [] : rewardWarningsForTask(task),
    };
  });

  return {
    rewardLimits: REWARD_LIMITS,
    rewardWarnings: results.flatMap((t) => (t.rewardWarnings || []).map((message) => ({ taskId: t.id, code: t.code, name: t.name, message }))),
    totalTasks: tasks.length,
    totalParticipants: participants.size,
    totalClaimed,
    totalCoinsAwarded,
    tasks: results,
  };
}

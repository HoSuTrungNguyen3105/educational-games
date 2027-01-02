import { taskImageFor, withTaskImage } from "../lib/taskImages.js";
import { getCollection } from "../db.js";

const TASKS_COL = "dailyTasks";
const PROGRESS_COL = "dailyTaskProgress";

const DEFAULT_TASKS = [
  { id: "play_1_game", name: "Chơi 1 trận", desc: "Hoàn thành 1 trận game bất kỳ", icon: "/educational-games/task-game.svg", image: "/educational-games/task-game.svg", imageUrl: "/educational-games/task-game.svg", type: "play_game", target: 1, coinReward: 10, builtin: true, conditions: {} },
  { id: "play_3_games", name: "Chơi 3 trận", desc: "Hoàn thành 3 trận game", icon: "/educational-games/task-game.svg", image: "/educational-games/task-game.svg", imageUrl: "/educational-games/task-game.svg", type: "play_game", target: 3, coinReward: 30, builtin: true, conditions: {} },
  { id: "answer_5_questions", name: "Trả lời 5 câu", desc: "Trả lời 5 câu hỏi bất kỳ", icon: "/educational-games/task-question.svg", image: "/educational-games/task-question.svg", imageUrl: "/educational-games/task-question.svg", type: "answer_question", target: 5, coinReward: 15, builtin: true, conditions: {} },
  { id: "answer_10_questions", name: "Trả lời 10 câu", desc: "Trả lời 10 câu hỏi", icon: "/educational-games/task-question.svg", image: "/educational-games/task-question.svg", imageUrl: "/educational-games/task-question.svg", type: "answer_question", target: 10, coinReward: 30, builtin: true, conditions: {} },
  { id: "answer_5_correct", name: "Trả lời đúng 5 câu", desc: "Trả lời đúng 5 câu hỏi", icon: "/educational-games/task-check.svg", image: "/educational-games/task-check.svg", imageUrl: "/educational-games/task-check.svg", type: "correct_answer", target: 5, coinReward: 25, builtin: true, conditions: {} },
  { id: "answer_10_correct", name: "Trả lời đúng 10 câu", desc: "Trả lời đúng 10 câu hỏi", icon: "/educational-games/task-check.svg", image: "/educational-games/task-check.svg", imageUrl: "/educational-games/task-check.svg", type: "correct_answer", target: 10, coinReward: 50, builtin: true, conditions: {} },
  { id: "earn_100_xp", name: "Kiếm 100 XP", desc: "Tích lũy 100 XP trong ngày", icon: "/educational-games/task-xp.svg", image: "/educational-games/task-xp.svg", imageUrl: "/educational-games/task-xp.svg", type: "earn_xp", target: 100, coinReward: 20, builtin: true, conditions: {} },
  { id: "earn_500_xp", name: "Kiếm 500 XP", desc: "Tích lũy 500 XP trong ngày", icon: "/educational-games/task-xp.svg", image: "/educational-games/task-xp.svg", imageUrl: "/educational-games/task-xp.svg", type: "earn_xp", target: 500, coinReward: 80, builtin: true, conditions: {} },
  { id: "win_1_game", name: "Thắng 1 trận", desc: "Thắng 1 trận game", icon: "/educational-games/task-trophy.svg", image: "/educational-games/task-trophy.svg", imageUrl: "/educational-games/task-trophy.svg", type: "win_game", target: 1, coinReward: 40, builtin: true, conditions: {} },
  { id: "login_today", name: "Đăng nhập hôm nay", desc: "Đăng nhập vào hệ thống", icon: "/educational-games/task-login.svg", image: "/educational-games/task-login.svg", imageUrl: "/educational-games/task-login.svg", type: "login", target: 1, coinReward: 5, builtin: true, conditions: {} },
];

function todayKey() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function matchConditions(task, eventData) {
  const conds = task.conditions || {};
  if (!Object.keys(conds).length) return true;
  if (conds.gameType && eventData.gameType !== conds.gameType) return false;
  if (conds.gameId && eventData.gameId !== conds.gameId) return false;
  if (conds.minScore && (eventData.score || 0) < conds.minScore) return false;
  if (conds.category && eventData.category !== conds.category) return false;
  if (conds.difficulty && eventData.difficulty !== conds.difficulty) return false;
  return true;
}

async function getAllTasks() {
  const col = getCollection(TASKS_COL);
  const dbTasks = await col.find({}).sort({ createdAt: 1 }).toArray();
  return [
    ...DEFAULT_TASKS.map((t) => ({ ...t })),
    ...dbTasks.map((t) => ({
      id: t._id.toString(),
      name: t.name,
      desc: t.desc,
      icon: taskImageFor(t), image: taskImageFor(t), imageUrl: taskImageFor(t),
      type: t.type,
      target: t.target,
      coinReward: t.coinReward,
      conditions: t.conditions || {},
      builtin: false,
    })),
  ];
}

export async function getDailyTasks() {
  const tasks = await getAllTasks();
  return tasks.map((t) => ({
    id: t.id,
    name: t.name,
    desc: t.desc,
    icon: taskImageFor(t), image: taskImageFor(t), imageUrl: taskImageFor(t),
    type: t.type,
    target: t.target,
    coinReward: t.coinReward,
    conditions: t.conditions || {},
    builtin: !!t.builtin,
  }));
}

export async function trackAction(userId, actionType, amount = 1, eventData = {}) {
  const col = getCollection(PROGRESS_COL);
  const date = todayKey();
  await col.updateOne(
    { userId, date },
    { $setOnInsert: { createdAt: new Date().toISOString() } },
    { upsert: true }
  );

  const tasks = await getAllTasks();
  const relevant = tasks.filter((t) => t.type === actionType && matchConditions(t, eventData));
  if (!relevant.length) return;

  for (const task of relevant) {
    const pDoc = await col.findOne({ userId, date });
    const p = (pDoc?.tasks || {})[task.id] || { count: 0, claimed: false };
    if (p.count >= task.target) continue;

    const newCount = Math.min(p.count + amount, task.target);
    const update = { [`tasks.${task.id}.count`]: newCount };
    if (newCount >= task.target && !p.completedAt) {
      update[`tasks.${task.id}.completedAt`] = new Date().toISOString();
    }
    await col.updateOne({ userId, date }, { $set: update });
  }
}

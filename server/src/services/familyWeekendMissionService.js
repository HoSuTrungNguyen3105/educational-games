import { getCollection } from "../db.js";
import { uid } from "../utils/id.js";
import { vietnamWeekRange } from "./rankService.js";

// Nhiệm vụ coop gia đình cuối tuần: bố/mẹ + con hoàn thành 3 ván coop
// trong thứ Bảy–Chủ nhật (giờ VN), nhận thưởng chung 50 xu cho con +
// 50 xu cho phụ huynh, mỗi tuần một lần cho mỗi cặp đã liên kết.
// Tiến độ đếm từ task_events GAME_PLAYED game coop thật của cả hai.
export const WEEKEND_TARGET = 3;
export const WEEKEND_REWARD_COINS = 50;

export function weekendRange(date = new Date()) {
  const { weekKey, startDay } = vietnamWeekRange(date);
  const mon = new Date(`${startDay}T00:00:00+07:00`);
  const sat = new Date(mon.getTime() + 5 * 86400000);
  const end = new Date(mon.getTime() + 7 * 86400000);
  return { weekKey, start: sat, end, isWeekend: date >= sat && date < end };
}

async function linkedChildren(parentId) {
  const links = await getCollection("parentLinks").find({ parentId }).project({ studentId: 1 }).toArray().catch(() => []);
  const ids = [...new Set(links.map((l) => l.studentId).filter(Boolean))];
  if (!ids.length) return [];
  return getCollection("users").find({ id: { $in: ids }, role: "student" })
    .project({ id: 1, name: 1, username: 1 }).toArray();
}

async function progressFor(parentId, studentId, range) {
  const events = await getCollection("task_events")
    .find({
      userId: { $in: [parentId, studentId] }, type: "GAME_PLAYED",
      createdAt: { $gte: range.start.toISOString(), $lt: range.end.toISOString() },
    })
    .project({ userId: 1, gameId: 1, createdAt: 1 }).toArray().catch(() => []);
  const coop = events.filter((e) => String(e.gameId || "").includes("coop"));
  return {
    played: coop.length,
    parentPlayed: coop.filter((e) => e.userId === parentId).length,
    childPlayed: coop.filter((e) => e.userId === studentId).length,
  };
}

export async function getFamilyWeekendMissions(parentId) {
  const range = weekendRange();
  const children = await linkedChildren(parentId);
  const missions = [];
  for (const child of children) {
    const [progress, claim] = await Promise.all([
      progressFor(parentId, child.id, range),
      getCollection("family_weekend_missions").findOne({ parentId, studentId: child.id, weekKey: range.weekKey }).catch(() => null),
    ]);
    missions.push({
      studentId: child.id, studentName: child.name || child.username || "Con",
      target: WEEKEND_TARGET, rewardCoins: WEEKEND_REWARD_COINS,
      ...progress, done: progress.played >= WEEKEND_TARGET,
      claimed: !!claim, claimedAt: claim?.claimedAt || null,
    });
  }
  return {
    weekKey: range.weekKey, isWeekend: range.isWeekend,
    startsAt: range.start.toISOString(), endsAt: range.end.toISOString(), missions,
  };
}

export async function claimFamilyWeekendMission(parentId, studentId) {
  const range = weekendRange();
  const children = await linkedChildren(parentId);
  if (!children.some((c) => c.id === studentId)) {
    throw Object.assign(new Error("Con chưa liên kết với tài khoản phụ huynh"), { status: 403 });
  }
  const progress = await progressFor(parentId, studentId, range);
  if (progress.played < WEEKEND_TARGET) {
    throw Object.assign(new Error(`Chưa đủ ${WEEKEND_TARGET} ván coop cuối tuần (${progress.played}/${WEEKEND_TARGET})`), { status: 400 });
  }
  const existing = await getCollection("family_weekend_missions")
    .findOne({ parentId, studentId, weekKey: range.weekKey }).catch(() => null);
  if (existing) return { claimed: true, alreadyClaimed: true, rewardCoins: WEEKEND_REWARD_COINS };
  await getCollection("family_weekend_missions").insertOne({
    id: uid("fwm"), parentId, studentId, weekKey: range.weekKey,
    played: progress.played, rewardCoins: WEEKEND_REWARD_COINS,
    claimedAt: new Date().toISOString(),
  });
  await Promise.all([
    getCollection("users").updateOne({ id: studentId }, { $inc: { coins: WEEKEND_REWARD_COINS } }),
    getCollection("users").updateOne({ id: parentId }, { $inc: { coins: WEEKEND_REWARD_COINS } }),
  ]);
  return { claimed: true, alreadyClaimed: false, rewardCoins: WEEKEND_REWARD_COINS };
}

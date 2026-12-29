// Seed 3 mùa sự kiện mẫu theo yêu cầu Nguyên 29/12/2026 để test logic:
// 1 đang diễn ra + 2 sắp tới. Seed ĐÚNG MỘT LẦN theo cờ seed_flags,
// mỗi doc có seedKey/seedSource để admin nhận diện và xoá sau; admin xoá
// rồi không tự tạo lại. Ngày tính tương đối lúc seed để mùa đầu luôn
// đang chạy khi deploy, hai mùa sau luôn sắp tới.
export const SEASONAL_EVENT_SEED_VERSION = 1;
const DAY = 24 * 60 * 60 * 1000;

export function buildSeasonalEventSeedDocs(now = new Date()) {
  const at = (days) => new Date(now.getTime() + days * DAY).toISOString();
  const base = {
    scope: { type: "all", grades: [] },
    enabled: true,
    finalizedAt: null,
    createdBy: "seed:seasonal-events-v1",
    seedSource: "seasonal-events-v1",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  return [
    {
      ...base,
      id: "event-seed-mua-hien-tai",
      seedKey: "seasonal-event-current-v1",
      name: "Mùa Học Vui — Chặng Đang Diễn Ra",
      description: "Chơi game học tập, tích XP và mở huy hiệu của mùa này.",
      startsAt: at(-2),
      endsAt: at(12),
      quests: [
        { id: "seed-current-plays-3", title: "Hoàn thành 3 ván chơi", type: "plays", target: 3, reward: { kind: "badge", name: "Ngôi Sao Mùa Học Vui", icon: "⭐" } },
        { id: "seed-current-xp-100", title: "Tích luỹ 100 XP trong mùa", type: "xp", target: 100, reward: { kind: "badge", name: "Chiến Binh XP", icon: "🏆" } },
      ],
    },
    {
      ...base,
      id: "event-seed-mua-sap-toi-1",
      seedKey: "seasonal-event-upcoming-1-v1",
      name: "Mùa Khám Phá — Sắp Mở",
      description: "Mùa tiếp theo sắp bắt đầu, bé chuẩn bị tinh thần khám phá nhé!",
      startsAt: at(14),
      endsAt: at(28),
      quests: [
        { id: "seed-upcoming1-plays-5", title: "Hoàn thành 5 ván chơi", type: "plays", target: 5, reward: { kind: "badge", name: "Nhà Khám Phá Nhí", icon: "🧭" } },
      ],
    },
    {
      ...base,
      id: "event-seed-mua-sap-toi-2",
      seedKey: "seasonal-event-upcoming-2-v1",
      name: "Mùa Sáng Tạo — Sắp Mở",
      description: "Chặng sáng tạo tiếp nối sau Mùa Khám Phá.",
      startsAt: at(35),
      endsAt: at(56),
      quests: [
        { id: "seed-upcoming2-xp-200", title: "Tích luỹ 200 XP trong mùa", type: "xp", target: 200, reward: { kind: "badge", name: "Ngôi Sao Sáng Tạo", icon: "🎨" } },
      ],
    },
  ];
}

export async function ensureSeasonalEvents(database, now = new Date()) {
  const flagId = `seasonal-events-v${SEASONAL_EVENT_SEED_VERSION}`;
  const flag = await database.collection("seed_flags").findOne({ _id: flagId });
  if (flag) return 0;
  let created = 0;
  for (const doc of buildSeasonalEventSeedDocs(now)) {
    const result = await database.collection("events").updateOne(
      { seedKey: doc.seedKey },
      { $setOnInsert: doc },
      { upsert: true },
    );
    if (result.upsertedCount) created += 1;
  }
  await database.collection("seed_flags").updateOne(
    { _id: flagId },
    { $set: { version: SEASONAL_EVENT_SEED_VERSION, ranAt: now.toISOString(), created } },
    { upsert: true },
  );
  return created;
}

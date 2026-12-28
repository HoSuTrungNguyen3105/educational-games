// learningPathLogic.js — logic thuần của lộ trình học (mục 1–3), tách
// riêng không import DB để scripts/check-learning-path.mjs test trực tiếp.
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14];
export const MASTERED_STREAK = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Mức xếp lớp từ điểm + độ khó cao nhất trả lời đúng. */
export function placementLevel(scorePct, hardestCorrectRank = -1) {
  if (scorePct >= 80 && hardestCorrectRank >= 2) return "proficient";
  if (scorePct >= 50) return "developing";
  return "beginner";
}

/** Lịch ôn kế tiếp: đúng → giãn theo streak, sai → về mốc 1 ngày. */
export function nextReviewSchedule({ correct, streak = 0, now = new Date() }) {
  if (!correct) return { streak: 0, intervalDays: REVIEW_INTERVALS_DAYS[0], dueAt: new Date(now.getTime() + DAY_MS), mastered: false };
  const nextStreak = streak + 1;
  if (nextStreak >= MASTERED_STREAK) return { streak: nextStreak, intervalDays: null, dueAt: null, mastered: true };
  const intervalDays = REVIEW_INTERVALS_DAYS[Math.min(nextStreak, REVIEW_INTERVALS_DAYS.length - 1)];
  return { streak: nextStreak, intervalDays, dueAt: new Date(now.getTime() + intervalDays * DAY_MS), mastered: false };
}

/** Điểm nghẽn: đủ dữ liệu mà chính xác thấp, hoặc sai lặp lại nhiều. */
export function isBottleneck({ attempts = 0, accuracy = null, wrongCount = 0 }) {
  return (attempts >= 3 && accuracy != null && accuracy < 0.6) || wrongCount >= 3;
}

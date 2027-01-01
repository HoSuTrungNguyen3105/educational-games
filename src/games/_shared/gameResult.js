/**
 * Chuẩn kết quả ván game học tập/coop (01/01/2027).
 * Game HTML tự sinh câu hỏi nên correct/total/score đến từ iframe:
 * chuẩn hoá tại một chỗ để điểm, xu, vé, tiến độ không lệch nhau
 * và giá trị lạ (âm, NaN, correct > total) không lọt vào hệ thống.
 */
const clampInt = (v, min, max) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
};

export function normalizeGameResult(data = {}, answersLength = 0) {
  const totalQuestions = clampInt(data.totalQuestions ?? answersLength, 0, 500);
  const correct = clampInt(data.correct, 0, totalQuestions || 500);
  const score = clampInt(data.score, 0, 100000);
  const timeUsed = clampInt(data.timeUsed, 0, 86400);
  // Xu thưởng suy từ điểm đã chuẩn hoá, trần 100/ván — iframe không tự khai xu.
  const coinReward = Math.min(100, Math.floor(score / 10));
  const accuracy = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;
  const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;
  const rawP = Number(data.progress);
  const progress = Number.isFinite(rawP) && data.progress != null
    ? Math.max(0, Math.min(1, rawP > 1 ? rawP / 100 : rawP))
    : 1;
  return { score, correct, totalQuestions, timeUsed, coinReward, accuracy, stars, progress };
}

/** Tiến độ giữa ván: tỉ lệ 0–1 từ correct/total hoặc progress game báo. */
export function normalizeGameProgress(data = {}) {
  const rawP = Number(data.progress);
  if (Number.isFinite(rawP) && data.progress != null) {
    return Math.max(0, Math.min(1, rawP > 1 ? rawP / 100 : rawP));
  }
  const total = clampInt(data.totalQuestions ?? data.total, 0, 500);
  const done = clampInt(data.answered ?? data.round ?? data.correct, 0, total || 500);
  return total > 0 ? Math.min(1, done / total) : 0;
}

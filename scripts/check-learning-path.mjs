// Kiểm tra logic thuần mục 1–3 (không cần DB): xếp lớp, lịch ôn cách
// quãng, cờ điểm nghẽn, suy kỹ năng từ câu ngân hàng.
import assert from "node:assert";
import {
  placementLevel, nextReviewSchedule, isBottleneck,
} from "../server/src/services/learningPathLogic.js";

assert.equal(placementLevel(90, 2), "proficient");
assert.equal(placementLevel(90, 1), "developing");
assert.equal(placementLevel(50, 0), "developing");
assert.equal(placementLevel(49, 2), "beginner");

const now = new Date("2026-12-28T00:00:00Z");
assert.deepEqual(
  (({ streak, intervalDays, mastered }) => ({ streak, intervalDays, mastered }))(nextReviewSchedule({ correct: false, streak: 2, now })),
  { streak: 0, intervalDays: 1, mastered: false },
);
assert.equal(nextReviewSchedule({ correct: true, streak: 0, now }).intervalDays, 3);
assert.equal(nextReviewSchedule({ correct: true, streak: 1, now }).intervalDays, 7);
assert.equal(nextReviewSchedule({ correct: true, streak: 2, now }).mastered, true);

assert.equal(isBottleneck({ attempts: 5, accuracy: 0.4, wrongCount: 0 }), true);
assert.equal(isBottleneck({ attempts: 2, accuracy: 0, wrongCount: 0 }), false);
assert.equal(isBottleneck({ attempts: 0, accuracy: null, wrongCount: 3 }), true);
assert.equal(isBottleneck({ attempts: 10, accuracy: 0.9, wrongCount: 1 }), false);


console.log("check-learning-path: OK");

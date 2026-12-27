import assert from "node:assert";
import fs from "node:fs";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/eduplay-check";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// ── 1. Coin/progress một nguồn (ví + XP chuẩn + loại sổ XP + orphan) ──
const { summarizeCoinProgress } = await import("../server/src/services/metricsDefinitions.js");
const coin = summarizeCoinProgress(
  [
    { id: "a", coins: 100, stars: 2, xp: 500 },
    { id: "b", coins: 50, stars: 1, xp: 10 },
  ],
  [
    { userId: "a", gameId: "math", experience: 120, gamesPlayed: 3, questsCompleted: 1 },
    { userId: "a", gameId: "__xp_ledger__", experience: 240, gamesPlayed: 0, questsCompleted: 0 },
    { userId: "b", gameId: "quiz", experience: 130, gamesPlayed: 2, questsCompleted: 4 },
    { userId: "gone", gameId: "quiz", experience: 999, gamesPlayed: 5, questsCompleted: 6 },
  ],
);
assert.equal(coin.totalCoins, 150);
assert.equal(coin.totalStars, 3);
assert.equal(coin.byUser.a.xp, 500); // max(progress 360, xp cũ 500) như /auth/me
assert.equal(coin.byUser.a.level, 5);
assert.equal(coin.byUser.b.xp, 130);
assert.equal(coin.totalXp, 630); // không cộng XP orphan
assert.equal(coin.progressRecords, 3); // loại sổ XP
assert.equal(coin.totalGamesPlayed, 10);
assert.equal(coin.orphanProgressRecords, 1);
assert.equal(coin.orphanUsers, 1);
assert.match(read("src/pages/teacher/CoinManagement.jsx"), /coinProgress\(\)/);
assert.match(read("src/pages/teacher/CoinManagement.jsx"), /Người dùng đã xoá/);
assert.doesNotMatch(read("src/pages/teacher/CoinManagement.jsx"), /getLevelProgress\(u\.coins/);

// ── 2. Dashboard orphan games label ──
const stats = read("server/src/services/statsService.js");
assert.match(stats, /orphan: true/);
assert.match(stats, /\(đã gỡ\)/);
const dash = read("src/pages/teacher/TeacherDashboard.jsx");
assert.match(dash, /Đã gỡ khỏi kho/);
assert.match(dash, /Mẫu đã gỡ/);
assert.match(dash, /!g\.orphan && <Button onClick=\{\(\) => onResults/);

// ── 3. Assignments due/class/%submitted ──
const { assignmentProgress } = await import("../server/src/services/metricsDefinitions.js");
const now = Date.parse("2026-12-27T00:00:00Z");
const prog = assignmentProgress(
  { id: "as1", classId: "c1", status: "ACTIVE", deadline: "2026-12-28T00:00:00Z", targetStudentIds: ["s1", "s2", "gone"] },
  {
    now,
    classes: [{ id: "c1", name: "2A5" }],
    students: [
      { id: "s1", role: "student", classId: "c1" },
      { id: "s2", role: "student", classId: "c1" },
      { id: "s3", role: "student", classId: "c1" },
    ],
    submissions: [
      { assignmentId: "as1", studentId: "s1", status: "SUBMITTED" },
      { assignmentId: "as1", studentId: "s1", status: "SUBMITTED" },
      { assignmentId: "as1", studentId: "s3", status: "SUBMITTED" },
      { assignmentId: "as1", studentId: "s2", status: "IN_PROGRESS" },
    ],
  },
);
assert.equal(prog.className, "2A5");
assert.equal(prog.targetCount, 2); // đích danh còn trong lớp
assert.equal(prog.submittedStudents, 1); // học sinh duy nhất, IN_PROGRESS không tính
assert.equal(prog.submittedPercent, 50);
assert.equal(prog.dueState, "due-soon");
const orphanClass = assignmentProgress(
  { id: "as2", classId: "gone", status: "ACTIVE", deadline: null },
  { now, classes: [], students: [], submissions: [] },
);
assert.equal(orphanClass.classMissing, true);
assert.equal(orphanClass.submittedPercent, null);
assert.equal(orphanClass.dueState, "no-deadline");
assert.match(read("src/pages/teacher/AssignmentList.jsx"), /submittedLabelOf/);
assert.match(read("src/pages/teacher/AssignmentList.jsx"), /Lọc theo hạn nộp/);

// ── 4. Student alerts threshold + pagination/search/filter ──
const { normalizeStudentAlertThresholds } = await import("../server/src/services/metricsDefinitions.js");
assert.deepEqual(normalizeStudentAlertThresholds({}), {
  inactiveDays: 7, overdueMin: 2, dropPoints: 20, minAnswered: 10,
});
assert.deepEqual(
  normalizeStudentAlertThresholds({ inactiveDays: 999, overdueMin: 0, dropPoints: "x", minAnswered: 5 }),
  { inactiveDays: 90, overdueMin: 2, dropPoints: 20, minAnswered: 5 },
);
const alertsPage = read("src/pages/teacher/StudentAlertsPage.jsx");
assert.match(alertsPage, /Áp dụng ngưỡng/);
assert.match(alertsPage, /usePagedList\(alerts, 12/);
assert.match(alertsPage, /Tìm học sinh \/ lớp \/ lý do/);
assert.match(alertsPage, /Lọc theo mức ưu tiên/);
assert.match(read("src/services/adminNotifyApi.js"), /inactiveDays/);

// ── 5. Curriculum link lessons/games/subjects ──
const { validateAgeCurriculum } = await import("../server/src/lib/ageCurriculum.js");
const topic = { icon: "⭐", name: "Cộng trừ", sub: "Toán", subjectId: "sub1", lessonId: "les1", gameId: "math" };
const grades = Object.fromEntries([1, 2, 3, 4, 5].map((g) => [g, { focus: "x", topics: [topic] }]));
const checked = validateAgeCurriculum({ grades });
assert.deepEqual(checked.errors, []);
assert.equal(checked.value.grades[2].topics[0].subjectId, "sub1");
assert.equal(checked.value.grades[2].topics[0].lessonId, "les1");
assert.match(read("server/src/routes/gameConfigs.js"), /validateCurriculumLinks/);
assert.match(read("server/src/routes/gameConfigs.js"), /chưa xuất bản/);
assert.match(read("src/pages/teacher/CurriculumManagement.jsx"), /Bài học đã xuất bản/);
assert.match(read("src/pages/teacher/CurriculumManagement.jsx"), /listPublished/);
assert.match(read("src/components/profile/KidSettingsCard.jsx"), /\/lessons\/\$\{t\.lessonId\}/);

console.log("PASS admin-p1: coin-one-source/orphan-label/assignments-due-class-submitted/alerts-threshold-paging/curriculum-links");

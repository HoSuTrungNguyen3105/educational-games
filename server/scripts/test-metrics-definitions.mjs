// test-metrics-definitions.mjs — kiểm chứng định nghĩa số liệu dùng chung
// (metricsService) + các sửa UI phần 8/12 bằng hàm thuần và rà tĩnh.
// Không cần DB: chỉ import hàm thuần, không gọi getCollection.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  countGames, countAccounts, validParentLinks, summarizeResults,
  countSubmissionsInWindow, summarizeAttendance, vnDayKey, vnDayStart, vnDayKeyOffset,
  TICKET_OPEN_STATUSES, METRIC_DEFINITIONS,
} from "../src/services/metricsDefinitions.js";

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

check("games: published/draft/other khớp tổng", () => {
  assert.deepEqual(
    countGames([{ status: "published" }, { status: "draft" }, { status: "archived" }, {}]),
    { total: 4, published: 1, drafts: 1, other: 2 },
  );
});

check("accounts: tổng gồm vai trò tuỳ chỉnh/không rõ", () => {
  const r = countAccounts([
    { role: "student" }, { role: "teacher" }, { role: "parent" },
    { role: "admin" }, { role: "librarian" }, {},
  ]);
  assert.equal(r.total, 6);
  assert.equal(r.otherRoles, 2);
  assert.equal(r.byRole.student + r.byRole.teacher + r.byRole.parent + r.byRole.admin + r.otherRoles, r.total);
});

check("parentLinks: chỉ cặp active duy nhất, đúng vai trò, còn tồn tại", () => {
  const users = [
    { id: "p1", _id: "64b64c2f4f1a2b3c4d5e6f70", role: "parent" },
    { id: "p2", role: "parent" },
    { id: "s1", _id: "64b64c2f4f1a2b3c4d5e6f71", role: "student" },
    { id: "t1", role: "teacher" },
  ];
  const links = [
    { parentId: "p1", studentId: "s1", status: "active" },
    { parentId: "64b64c2f4f1a2b3c4d5e6f70", studentId: "64b64c2f4f1a2b3c4d5e6f71" }, // trùng, dạng _id, thiếu status
    { parentId: "p2", studentId: "s1", status: "paused" }, // tạm dừng → không tính
    { parentId: "p2", studentId: "ghost", status: "active" }, // mồ côi
    { parentId: "t1", studentId: "s1", status: "active" }, // sai vai trò
  ];
  assert.deepEqual(validParentLinks(users, links), [{ parentId: "p1", studentId: "s1" }]);
});

check("results: chỉ ván verified, players khử trùng userId/playerId", () => {
  const r = summarizeResults([
    { verified: true, userId: "s1", accuracy: 80, score: 90 },
    { verified: true, playerId: "s1", accuracy: 100, score: 70 },
    { verified: false, userId: "s2", accuracy: 0, score: 0 },
    { userId: "s3", accuracy: 50, score: 50 },
  ]);
  assert.equal(r.verifiedPlays, 2);
  assert.equal(r.allResults, 4);
  assert.equal(r.unverifiedResults, 2);
  assert.equal(r.players, 1);
  assert.equal(r.avgAccuracy, 90);
  assert.equal(r.avgScore, 80);
});

check("submissions: chỉ SUBMITTED trong cửa sổ [from,to)", () => {
  const from = Date.parse("2026-12-25T00:00:00+07:00");
  const to = Date.parse("2026-12-26T00:00:00+07:00");
  const n = countSubmissionsInWindow([
    { status: "SUBMITTED", submittedAt: "2026-12-25T10:00:00+07:00" },
    { status: "IN_PROGRESS", submittedAt: "2026-12-25T10:00:00+07:00" },
    { status: "SUBMITTED", submittedAt: "2026-12-26T00:00:00+07:00" },
    { status: "SUBMITTED", submittedAt: "2026-12-24T23:59:59+07:00" },
  ], from, to);
  assert.equal(n, 1);
});

check("attendance: đếm học sinh duy nhất theo trạng thái của đúng ngày", () => {
  const r = summarizeAttendance([
    { userId: "s1", date: "2026-12-25", status: "present" },
    { userId: "s1", date: "2026-12-25", status: "present" },
    { userId: "s2", date: "2026-12-25", status: "late" },
    { userId: "s3", date: "2026-12-25", status: "absent" },
    { userId: "s4", date: "2026-12-24", status: "present" },
  ], "2026-12-25");
  assert.deepEqual(r, { date: "2026-12-25", present: 1, late: 1, absent: 1, attended: 2, recorded: 3 });
});

check("ngày VN: mốc UTC tối hôm trước vẫn là hôm nay ở Việt Nam", () => {
  assert.equal(vnDayKey("2026-12-24T17:30:00Z"), "2026-12-25");
  assert.equal(vnDayStart(0, new Date("2026-12-24T17:30:00Z")).toISOString(), "2026-12-24T17:00:00.000Z");
  assert.equal(vnDayKey("không-phải-ngày"), null);
  assert.equal(vnDayKeyOffset(0, new Date("2026-12-24T17:30:00Z")), "2026-12-25");
  assert.equal(vnDayKeyOffset(-6, new Date("2026-12-24T17:30:00Z")), "2026-12-19");
});

check("ticket chờ xử lý gồm open/processing/pending", () => {
  assert.deepEqual(TICKET_OPEN_STATUSES, ["open", "processing", "pending"]);
  assert.ok(METRIC_DEFINITIONS.verifiedPlays.includes("verified"));
});

// ── Rà tĩnh các sửa UI phần 12 ──────────────────────────────────────────
const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

check("Chương trình/Vườn Thủ Hộ: baseline là bản vừa nạp, không dirty giả", () => {
  const hooks = read("src/lib/hooks.js");
  assert.ok(hooks.includes("export function useDirtySnapshot"));
  for (const rel of ["src/pages/teacher/CurriculumManagement.jsx", "src/pages/teacher/VthConfigManagement.jsx"]) {
    const src = read(rel);
    assert.ok(src.includes("useDirtySnapshot"), rel);
    assert.ok(src.includes("snap.markLoaded"), rel);
    assert.ok(!src.includes("setBaseline"), rel);
    assert.ok(!/baseline[^\n]*\?\s*JSON\.stringify[^\n]*:\s*''/.test(src), rel);
  }
  assert.ok(read("src/pages/teacher/CurriculumManagement.jsx").includes("Lưu bản mặc định"));
});

check("Người dùng: loading ẩn list cũ + chặn response cũ", () => {
  const users = read("src/pages/teacher/UserManagement.jsx");
  assert.ok(users.includes("requestSeq"));
  assert.ok(users.includes("loading={loading}"));
  const table = read("src/components/ui/data/ManagementTable.jsx");
  assert.ok(table.includes("aria-busy"));
  assert.ok(table.includes("{!loading && !error && data && data.length > 0"));
});

check("Menu admin: tìm kiếm desktop + badge việc cần làm", () => {
  const sidebar = read("src/pages/teacher/DashboardSidebar.jsx");
  assert.ok(sidebar.includes("edu-menu-search__input"));
  assert.ok(sidebar.includes("badgeLabel"));
  assert.ok(sidebar.includes("edu-plus-badge"));
  const layout = read("src/pages/teacher/TeacherLayout.jsx");
  assert.ok(layout.includes("statsService.todoCounts()"));
  assert.ok(layout.includes("đơn xin nghỉ chờ duyệt"));
  assert.ok(layout.includes("ticket hỗ trợ chưa xong"));
  assert.ok(layout.includes("thông báo chưa đọc của bạn"));
});

check("Kho trò chơi: search không co icon, nhãn ván đã chấm/7 ngày", () => {
  const lib = read("src/pages/teacher/GameLibraryManagement.jsx");
  assert.ok(lib.includes("flex-[1_1_260px]"));
  assert.ok(lib.includes("shrink-0 absolute"));
  assert.ok(lib.includes("Ván đã chấm / 7 ngày"));
  assert.ok(!lib.includes("Lượt chơi / tuần"));
});

check("Một nguồn số liệu: stats/AI/game list cùng định nghĩa verified", () => {
  assert.ok(read("server/src/services/statsService.js").includes("summarizeResults(results)"));
  assert.ok(read("server/src/routes/ai.js").includes("summarizeResults(results).players"));
  assert.ok(read("server/src/services/gameService.js").includes('{ $match: { verified: true } }'));
  assert.ok(read("server/src/routes/stats.js").includes('"/todo-counts"'));
});

console.log(`\n${passed} checks passed`);

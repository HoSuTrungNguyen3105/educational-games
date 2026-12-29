// Hồi quy lỗi sơ đồ chỗ 0 học sinh (29/12/2026): projection roster trong
// classService thiếu `role` nên isEnrolledStudent lọc mất mọi học sinh,
// roster trả 0 dù sĩ số lớp đúng. Kiểm: projection dùng chung gồm đủ
// role/deletedAt/isDeleted/status, cả 3 sibling (getClassStudents,
// getUnassignedStudents, classReport) cùng dùng, và học sinh sau projection
// qua được isEnrolledStudent trong khi bản đã xoá vẫn bị loại.
import assert from "node:assert";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const svc = read("server/src/services/classService.js");

const projMatch = svc.match(/const STUDENT_ROSTER_PROJECTION = \{([\s\S]*?)\};/);
assert.ok(projMatch, "thiếu STUDENT_ROSTER_PROJECTION dùng chung");
const projBody = projMatch[1];
for (const field of ["role", "deletedAt", "isDeleted", "status"]) {
  assert.match(projBody, new RegExp(`\\b${field}: 1\\b`), `projection thiếu ${field}`);
}
const uses = svc.match(/\.project\(STUDENT_ROSTER_PROJECTION\)/g) || [];
assert.equal(uses.length, 3, `3 sibling phải cùng dùng projection, thấy ${uses.length}`);
assert.doesNotMatch(svc, /\.project\(\{ id:1,username:1/, "còn projection roster cũ thiếu role");

// Mô phỏng document sau projection: chỉ giữ field projection khai báo.
const fields = [...projBody.matchAll(/(\w+): 1/g)].map((m) => m[1]);
const project = (doc) => Object.fromEntries(fields.filter((f) => f in doc).map((f) => [f, doc[f]]));

const { isEnrolledStudent, countClassSizes } = await import(
  "../server/src/services/metricsDefinitions.js"
);
const raw = [
  { id: "hs1", name: "An", role: "student", classId: "cls-1", passwordHash: "x", tickets: [] },
  { id: "hs2", name: "Bình", role: "student", classId: "cls-1", suspendedAt: "2026-12-01" },
  { id: "hs3", name: "Đã xoá", role: "student", classId: "cls-1", deletedAt: "2026-12-01" },
  { id: "hs4", name: "Đã xoá 2", role: "student", classId: "cls-1", status: "deleted" },
  { id: "gv1", name: "Cô", role: "teacher", classId: "cls-1" },
];
const roster = raw.map(project).filter(isEnrolledStudent);
assert.deepEqual(roster.map((s) => s.id), ["hs1", "hs2"], "roster phải còn học sinh ghi danh (gồm bị khoá tạm), loại đã xoá/sai vai");
assert.ok(!("passwordHash" in roster[0]) && !("tickets" in roster[0]), "projection không được kéo field thừa");

// Sĩ số và roster cùng định nghĩa: countClassSizes khớp độ dài roster.
const { sizeByClass } = countClassSizes(raw.map(project), [{ id: "cls-1", status: "ACTIVE" }]);
assert.equal(sizeByClass.get("cls-1"), roster.length, "sĩ số phải khớp roster");

// View trả API vẫn whitelist: không lộ role/deletedAt/status nội bộ.
const { studentRosterView } = await import("../server/src/lib/userViews.js");
const view = studentRosterView(roster[0]);
for (const f of ["role", "deletedAt", "isDeleted", "status", "suspendedAt"]) {
  assert.ok(!(f in view), `studentRosterView lộ ${f}`);
}

console.log("check-roster-projection OK");

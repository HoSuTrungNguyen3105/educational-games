// Kiểm chứng chế độ "Thêm học sinh" vào sơ đồ chỗ ngồi:
// validate server (lớp khác/trùng chỗ/ô khoá/chỗ không tồn tại) chạy
// trực tiếp trên logic thuần; nối dây UI/hook/Trang bé kiểm tĩnh.
import assert from "node:assert";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const { normalizeSeating, validateSeatingPayload } = await import(
  "../server/src/services/classOrganizationLogic.js"
);

const roster = ["hs1", "hs2", "hs3"];
const base = {
  config: { cols: 3, rows: 6, perDesk: 3, numberFrom: "back" },
  seats: { c0r0s0: "hs1", c0r0s1: "hs2" },
  locked: ["c1r0s0"],
  pinned: {},
};

// Hợp lệ: thêm học sinh của lớp vào ô trống.
validateSeatingPayload({ ...base, seats: { ...base.seats, c0r0s2: "hs3" } }, roster);

// Học sinh lớp khác bị chặn với lỗi rõ.
assert.throws(
  () => validateSeatingPayload({ ...base, seats: { c0r0s0: "hs-lop-khac" } }, roster),
  /không thuộc lớp này/,
);
// Một học sinh hai chỗ bị chặn.
assert.throws(
  () => validateSeatingPayload({ ...base, seats: { c0r0s0: "hs1", c0r0s1: "hs1" } }, roster),
  /hai chỗ/,
);
// Xếp vào ô khoá bị chặn.
assert.throws(
  () => validateSeatingPayload({ ...base, seats: { c1r0s0: "hs1" } }, roster),
  /ô đang khoá/,
);
// Chỗ ngoài lưới bị chặn.
assert.throws(
  () => validateSeatingPayload({ ...base, seats: { c9r9s9: "hs1" } }, roster),
  /không tồn tại/,
);
// Chuẩn hoá khi đọc vẫn ép bất biến cũ.
const norm = normalizeSeating({ ...base, seats: { ...base.seats, c1r0s0: "hs3" } }, roster);
assert.equal(norm.seats.c1r0s0, undefined, "ô khoá không có người khi đọc");

// Service phải validate trước khi lưu.
const service = read("server/src/services/classOrganizationService.js");
assert.match(service, /validateSeatingPayload\(payload\.seating, ids\)/);

// Hook: thêm/đổi/gỡ, không nhân đôi học sinh đã có chỗ.
const hook = read("src/hooks/useClassSeating.js");
assert.match(hook, /assignStudentToSeat/);
assert.match(hook, /removeFromSeat/);
assert.match(hook, /Object\.values\(seats\)\.includes\(studentId\)/);

// UI: chế độ Thêm học sinh mặc định, bộ chọn chỉ học sinh chưa có chỗ
// của lớp đang chọn, tìm không dấu, gỡ khỏi chỗ, ô khoá báo rõ.
const tab = read("src/pages/teacher/class-tools/SeatingTab.jsx");
assert.match(tab, /useState\("add"\)/);
assert.match(tab, /Thêm học sinh/);
assert.match(tab, /unseatedStudents\.filter/);
assert.match(tab, /foldText\(st\.name\)/);
assert.match(tab, /assignStudentToSeat\(student\.id, pickerSeat\)/);
assert.match(tab, /removeFromSeat\(pickerSeat\)/);
assert.match(tab, /Ô này đang khoá — mở khoá ở chế độ “Khoá chỗ” trước khi thêm học sinh/);

// Trang bé: bạn cùng bàn + trạng thái chưa xếp/chưa có bạn cùng bàn.
const profile = read("src/pages/user/profile/ProfileSections.jsx");
assert.match(profile, /Bạn cùng bàn:/);
assert.match(profile, /Bàn của em chưa có bạn ngồi cùng/);
assert.match(profile, /Em chưa được xếp chỗ ngồi/);

console.log("check-seating-add-student OK");

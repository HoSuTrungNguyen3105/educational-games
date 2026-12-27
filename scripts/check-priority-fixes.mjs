import assert from "node:assert";
import fs from "node:fs";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/eduplay-check";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// Modal đổi lớp mặc định lớp hiện tại, confirm chỉ khi đổi
const cs = read("src/pages/teacher/ClassStudents.jsx");
assert.match(cs, /setMoveClassId\(String\(classId\)\)/);
assert.match(cs, /lớp hiện tại/);
assert.match(cs, /canMove/);

// Một nguồn sĩ số
const { countClassSizes, isEnrolledStudent } = await import("../server/src/services/metricsDefinitions.js");
const users = [
  { id: "a", role: "student", classId: "c1" },
  { id: "b", role: "student", classId: "c1", suspendedAt: "x" },
  { id: "c", role: "student", classId: "c2" },
  { id: "d", role: "student", classId: null },
  { id: "e", role: "student", classId: "gone" },
  { id: "f", role: "teacher", classId: "c1" },
  { id: "g", role: "student", classId: "c1", deletedAt: "x" },
];
const classes = [{ id: "c1", status: "ACTIVE" }, { id: "c2", status: "ARCHIVED" }];
const sizes = countClassSizes(users, classes);
assert.equal(sizes.sizeByClass.get("c1"), 2);
assert.equal(sizes.studentsWithoutClass, 3);
assert.equal(sizes.enrolledStudents, 5);
assert.equal(isEnrolledStudent(users[6]), false);
assert.match(read("src/pages/teacher/AttendanceManagement.jsx"), /getUnassignedStudents/);
assert.doesNotMatch(read("src/pages/teacher/AttendanceManagement.jsx"), /userService\.list\(\)/);
assert.match(read("src/hooks/useClassRoster.js"), /source.*api|isApiClass|api.*source/s);

// Retry 502 chỉ idempotent
const api = read("src/services/api.js");
assert.match(api, /502/); assert.match(api, /504/);
assert.match(api, /GET.*HEAD.*OPTIONS.*PUT.*DELETE|IDEMPOTENT/);

// Đếm bài học admin toàn bộ + counts
assert.match(read("server/src/services/lessonService.js"), /scope.*all|lessonCounts|counts/);
assert.match(read("src/pages/teacher/StudioLessons.jsx"), /Toàn hệ thống|đã xuất bản/);

// Chat bạn bè + deleted
assert.match(read("src/pages/user/FindFriendsScreen.jsx"), /100dvh/);
assert.match(read("src/pages/user/FindFriendsScreen.jsx"), /Người dùng đã bị xóa/);
assert.match(read("src/pages/user/DMChatScreen.jsx"), /aria-label="Quay lại"/);
assert.match(read("server/src/services/friendService.js"), /assertUserExists|đã bị xóa/);
assert.match(read("server/src/services/chatService.js"), /đã bị xóa|deleted/i);

// PLAY_23 + vòng quay admin
const { taskDisplayName, cappedTaskReward } = await import("../server/src/services/taskEngineService.js");
assert.match(taskDisplayName({ code: "PLAY_23", name: "PLAY_23" }), /Phần thưởng hiếm/);
assert.equal(cappedTaskReward({ code: "PLAY_23", rewardCoin: 1000000 }).rewardCoin, 100);
assert.match(read("src/pages/teacher/SpinWheelAdmin.jsx"), /HIẾM/);
assert.match(read("src/lib/sidebarMenu.js"), /spin-wheel|Vòng quay/);
assert.match(read("src/lib/spinWheel.js"), /weight: 0\.2|weight:0\.2/);

// Template cần dọn, khoá file://
const tpl = read("src/pages/teacher/TemplateStoragePage.jsx");
assert.match(tpl, /Cần dọn/);
assert.match(tpl, /file:\/\//);
console.log("PASS priority-fixes: modal/sĩ số/retry502/bài học/chat/deleted/PLAY_23/vòng quay/template");

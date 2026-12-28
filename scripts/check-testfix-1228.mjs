import assert from "node:assert";
import fs from "node:fs";
process.env.TZ = "UTC"; // mô phỏng server SSR chạy UTC — gốc lỗi lệch 7 giờ
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// 1. Múi giờ hạn nộp: instant ISO và chuỗi naive đều hiện 12:30 giờ VN.
const { formatDateTimeVN, formatTimeVN, parseDateVN, toDateTimeLocalVN } =
  await import("../src/lib/formatVi.js");
assert.equal(formatDateTimeVN("2026-12-27T05:30:00.000Z"), "27/12/2026 12:30");
assert.equal(formatDateTimeVN("2026-12-27T12:30"), "27/12/2026 12:30");
assert.equal(formatTimeVN("2026-12-27T05:30:00.000Z"), "12:30");
assert.equal(parseDateVN("2026-12-27T12:30").toISOString(), "2026-12-27T05:30:00.000Z");
assert.equal(toDateTimeLocalVN("2026-12-27T05:30:00.000Z"), "2026-12-27T12:30");

const { normalizeDeadline, formatDateTimeVn } = await import("../server/src/lib/dateTimeVn.js");
assert.equal(normalizeDeadline("2026-12-27T12:30"), "2026-12-27T05:30:00.000Z");
assert.equal(normalizeDeadline("2026-12-27T05:30:00.000Z"), "2026-12-27T05:30:00.000Z");
assert.equal(normalizeDeadline(""), null);
assert.throws(() => normalizeDeadline("khong-phai-ngay"));
assert.equal(formatDateTimeVn("2026-12-27T12:30"), "27/12/2026 12:30");

const { formatDeadlineVn, classifyAssignmentDue } =
  await import("../server/src/services/automationLogic.js");
assert.equal(formatDeadlineVn("2026-12-27T12:30"), "27/12 lúc 12:30");
assert.equal(classifyAssignmentDue("2026-12-27T12:30", new Date("2026-12-27T06:00:00Z")), "overdue");

// 2. Automation/n8n: panel không in object, có lý do bỏ qua; status không trả url.
const panel = read("src/pages/teacher/AutomationPanel.jsx");
assert.ok(!panel.includes("webhook: ${r.webhook}"), "panel còn in [object Object]");
assert.ok(panel.includes("SKIPPED_LABEL") && panel.includes("webhookText"));
const n8n = read("server/src/services/n8nService.js");
assert.ok(!/url, configured/.test(n8n), "getN8nStatus còn trả url");
const systemRoute = read("server/src/routes/system.js");
assert.ok(systemRoute.includes('n8nUrl: ""') && systemRoute.includes('webhookUrl: ""'),
  "non-admin phải bị redact địa chỉ n8n/webhook");

// 3. Dashboard: phiếu không gameId vẫn vào top/môn.
const stats = read("server/src/services/statsService.js");
assert.ok(stats.includes("__assignment__") && stats.includes("Bài kiểm tra / giao đề"));
assert.ok(stats.includes('"Chưa phân môn"'));

// 4. Header/chuông trang con + sự kiện chi tiết quay về danh sách.
const header = read("src/components/student/StudentPageHeader.jsx");
assert.ok(header.includes("StudentNotificationBell"));
const events = read("src/pages/user/StudentEventsPage.jsx");
assert.ok(events.includes('navigate(eventId ? "/events" : "/")'));

// 5. QR chi tiết bài tập, link không cứng /educational-games/.
const detail = read("src/pages/teacher/AssignmentDetail.jsx");
assert.ok(detail.includes("QrCodeImage") && detail.includes("assignmentUrl"));
assert.ok(!detail.includes("/educational-games/#/assignment"));

// 6. Lối vào Lộ trình/Portfolio theo vai + phụ huynh mở portfolio của con.
const menu = read("src/components/home/menuConfig.js");
assert.ok(menu.includes('"learning-path"') && menu.includes('["student", "admin"]'));
assert.ok(menu.includes("Portfolio của con"));
const parent = read("src/pages/user/ParentPage.jsx");
assert.ok(parent.includes("navigate(`/portfolio/${s.id}`)"));

console.log("check-testfix-1228 OK");

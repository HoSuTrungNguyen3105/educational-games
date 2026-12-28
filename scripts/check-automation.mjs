import assert from "node:assert";
import fs from "node:fs";
import { createHmac } from "node:crypto";
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/eduplay-check";
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// ── 1. Mặc định + chuẩn hoá cấu hình automation ──
const {
  AUTOMATION_DEFAULTS, normalizeAutomationConfig, clampAutomationValue,
  normalizeAutomationKind, isAutomationKindEnabled,
  classifyAssignmentDue, pendingStudents, isActiveParentLink,
  automationDedupeKey, cooldownDecision, weeklyReportSlot, weekKeyVn,
  formatDeadlineVn, signWebhookBody,
} = await import("../server/src/services/automationLogic.js");

assert.deepEqual(AUTOMATION_DEFAULTS, {
  deadlineEnabled: true,
  overdueEnabled: true,
  weeklyReportEnabled: true,
  weeklyReportDay: 0, // Chủ nhật
  weeklyReportHour: 19,
  dueSoonHours: 24,
  cooldownHours: 24,
  webhookEnabled: false,
  webhookUrl: "",
});
assert.deepEqual(normalizeAutomationConfig(null), AUTOMATION_DEFAULTS);
assert.deepEqual(normalizeAutomationConfig({}), AUTOMATION_DEFAULTS);
const clamped = normalizeAutomationConfig({
  deadlineEnabled: "false", overdueEnabled: 0, weeklyReportEnabled: "true",
  weeklyReportDay: 9, weeklyReportHour: -3, dueSoonHours: 9999,
  cooldownHours: "abc", webhookEnabled: 1,
  webhookUrl: " https://n8n.example/webhook/eduplay/ ",
});
assert.equal(clamped.deadlineEnabled, false);
assert.equal(clamped.overdueEnabled, false);
assert.equal(clamped.weeklyReportEnabled, true);
assert.equal(clamped.weeklyReportDay, 6);
assert.equal(clamped.weeklyReportHour, 0);
assert.equal(clamped.dueSoonHours, 168);
assert.equal(clamped.cooldownHours, 24); // hỏng → mặc định
assert.equal(clamped.webhookEnabled, true);
assert.equal(clamped.webhookUrl, "https://n8n.example/webhook/eduplay");
assert.equal(normalizeAutomationConfig({ webhookUrl: "javascript:alert(1)" }).webhookUrl, "");
assert.equal(clampAutomationValue("weeklyReportDay", 0), 0);
assert.equal(normalizeAutomationKind("weekly"), "weekly-report");
assert.equal(normalizeAutomationKind("due-soon"), "deadline");
assert.equal(normalizeAutomationKind("overdue"), "overdue");
assert.equal(normalizeAutomationKind("khong-co"), null);
assert.equal(isAutomationKindEnabled("deadline", AUTOMATION_DEFAULTS), true);
assert.equal(isAutomationKindEnabled("deadline", { ...AUTOMATION_DEFAULTS, deadlineEnabled: false }), false);

// ── 2. system_config: lá automation ghi được + coerce khi lưu ──
const { DEFAULTS, mergeConfig, CONFIG_LEAF_PATHS } = await import(
  "../server/src/services/systemConfigService.js"
);
for (const key of Object.keys(AUTOMATION_DEFAULTS)) {
  assert.ok(CONFIG_LEAF_PATHS.includes(`automation.${key}`), `thiếu lá automation.${key}`);
}
assert.equal(DEFAULTS.automation.n8nUrl, ""); // lá cũ giữ nguyên
const merged = mergeConfig(DEFAULTS, {
  automation: {
    weeklyReportDay: 0, weeklyReportHour: 25, dueSoonHours: 0,
    cooldownHours: 48, webhookEnabled: true, webhookUrl: "https://n8n.example/hook/",
    laLa: 1,
  },
});
assert.equal(merged.next.automation.weeklyReportHour, 23); // kẹp trần
assert.equal(merged.next.automation.dueSoonHours, 1); // kẹp sàn
assert.equal(merged.next.automation.cooldownHours, 48);
assert.equal(merged.next.automation.webhookUrl, "https://n8n.example/hook");
assert.ok(merged.ignored.includes("automation.laLa")); // ngoài whitelist bị bỏ
const mergedFlat = mergeConfig(DEFAULTS, { "automation.deadlineEnabled": false });
assert.equal(mergedFlat.next.automation.deadlineEnabled, false);

// ── 3. Phân loại hạn + học sinh còn phải nộp ──
const now = new Date("2026-12-28T03:00:00.000Z"); // 10:00 giờ VN
assert.equal(classifyAssignmentDue(null, now, 24), "none");
assert.equal(classifyAssignmentDue("", now, 24), "none");
assert.equal(classifyAssignmentDue("khong-phai-ngay", now, 24), "invalid");
assert.equal(classifyAssignmentDue("2026-12-28T03:00:00.000Z", now, 24), "overdue"); // đúng hạn = quá hạn
assert.equal(classifyAssignmentDue("2026-12-28T02:59:59.000Z", now, 24), "overdue");
assert.equal(classifyAssignmentDue("2026-12-29T03:00:00.000Z", now, 24), "due-soon"); // đúng biên 24h
assert.equal(classifyAssignmentDue("2026-12-29T03:00:01.000Z", now, 24), "future");
assert.equal(classifyAssignmentDue("2026-12-30T03:00:00.000Z", now, 72), "due-soon");

const roster = [
  { id: "s1", classId: "c1" }, { id: "s2", classId: "c1" },
  { id: "s3", classId: "c2" }, { id: "s4", classId: "c1" },
];
assert.deepEqual(
  pendingStudents({ classId: "c1" }, roster, new Set(["s2"])).map((s) => s.id),
  ["s1", "s4"], // sĩ số lớp trừ em đã nộp
);
assert.deepEqual(
  pendingStudents({ classId: "c1", targetStudentIds: ["s3", "s4"] }, roster, ["s4"]).map((s) => s.id),
  ["s3"], // đích danh thắng sĩ số lớp, kể cả em khác lớp
);

// ── 4. Liên kết phụ huynh paused ──
assert.equal(isActiveParentLink({ status: "active" }), true);
assert.equal(isActiveParentLink({ status: "paused" }), false);
assert.equal(isActiveParentLink({ status: " Paused " }), false);
assert.equal(isActiveParentLink({}), true); // bản ghi cũ thiếu status
assert.equal(isActiveParentLink(null), true);

// ── 5. dedupeKey ổn định + phân biệt người nhận/loại ──
const keyA = automationDedupeKey({ kind: "deadline", assignmentId: "a1", studentId: "s1", recipientId: "s1" });
assert.equal(keyA, "deadline:a1:s1:s1");
assert.equal(keyA, automationDedupeKey({ kind: "deadline", assignmentId: "a1", studentId: "s1", recipientId: "s1" }));
assert.notEqual(keyA, automationDedupeKey({ kind: "deadline", assignmentId: "a1", studentId: "s1", recipientId: "p1" }));
assert.notEqual(keyA, automationDedupeKey({ kind: "overdue", assignmentId: "a1", studentId: "s1", recipientId: "s1" }));
assert.equal(
  automationDedupeKey({ kind: "weekly-report", weekKey: "2026-12-21", recipientId: "p1" }),
  "weekly-report:2026-12-21:p1",
);

// ── 6. Cooldown ──
assert.equal(cooldownDecision({ lastSentAt: null, now, cooldownHours: 24 }).send, true);
const sentAt = "2026-12-27T03:00:00.000Z"; // 24h trước now
assert.equal(cooldownDecision({ lastSentAt: sentAt, now, cooldownHours: 24 }).send, true); // đúng mốc
const cooling = cooldownDecision({ lastSentAt: "2026-12-27T04:00:00.000Z", now, cooldownHours: 24 });
assert.equal(cooling.send, false);
assert.equal(cooling.reason, "cooldown");
assert.equal(cooling.nextEligibleAt, "2026-12-28T04:00:00.000Z");
assert.equal(cooldownDecision({ lastSentAt: sentAt, now, cooldownHours: 24, force: true }).send, true);
assert.equal(cooldownDecision({ lastSentAt: sentAt, now, cooldownHours: 0 }).send, true);
// Báo cáo tuần: cooldown vô hạn → cùng tuần không gửi lại dù qua 24h.
const weeklyCooling = cooldownDecision({
  lastSentAt: sentAt, now, cooldownHours: Number.POSITIVE_INFINITY,
});
assert.equal(weeklyCooling.send, false);
assert.equal(weeklyCooling.nextEligibleAt, null);

// ── 7. Mốc báo cáo tuần Chủ nhật 19:00 giờ VN + gửi bù ──
// 2026-12-27 là Chủ nhật, 2026-12-28 thứ Hai (giờ VN = UTC+7).
assert.equal(weekKeyVn(new Date("2026-12-27T12:00:00.000Z")), "2026-12-21");
let slot = weeklyReportSlot(new Date("2026-12-27T11:59:00.000Z"), 0, 19); // CN 18:59 VN
assert.equal(slot.due, false);
assert.equal(slot.weekKey, "2026-12-21");
slot = weeklyReportSlot(new Date("2026-12-27T12:00:00.000Z"), 0, 19); // CN 19:00 VN
assert.equal(slot.due, true);
assert.equal(slot.weekKey, "2026-12-21");
slot = weeklyReportSlot(new Date("2026-12-28T03:00:00.000Z"), 0, 19); // T2 10:00 VN — gửi bù
assert.equal(slot.due, true);
assert.equal(slot.weekKey, "2026-12-21"); // vẫn thuộc tuần vừa kết thúc
slot = weeklyReportSlot(new Date("2026-12-29T13:00:00.000Z"), 0, 19); // T3 20:00 VN — hết ân hạn 48h
assert.equal(slot.due, false);
assert.equal(slot.weekKey, "2026-12-28");
// Mốc cấu hình khác: thứ Hai 07:00.
slot = weeklyReportSlot(new Date("2026-12-27T23:59:00.000Z"), 1, 7); // T2 06:59 VN
assert.equal(slot.due, false);
slot = weeklyReportSlot(new Date("2026-12-28T00:00:00.000Z"), 1, 7); // T2 07:00 VN
assert.equal(slot.due, true);
assert.equal(slot.weekKey, "2026-12-28");
// Giá trị cấu hình hỏng bị kẹp thay vì vỡ.
slot = weeklyReportSlot(new Date("2026-12-28T03:00:00.000Z"), 99, 99);
assert.equal(typeof slot.due, "boolean");

assert.equal(formatDeadlineVn("2026-12-28T03:00:00.000Z"), "28/12 lúc 10:00");

// ── 8. Webhook: ký HMAC + thử lại 1 lần + 4xx không thử lại ──
const body = JSON.stringify({ event: "automation.run", sent: 3 });
assert.equal(
  signWebhookBody(body, "bi-mat"),
  createHmac("sha256", "bi-mat").update(body).digest("hex"),
);
assert.notEqual(signWebhookBody(body, "bi-mat"), signWebhookBody(body, "khac"));

const { sendAutomationWebhook } = await import("../server/src/services/automationService.js");
const calls = [];
const flakyFetch = async (url, init) => {
  calls.push({ url, init });
  return calls.length === 1
    ? { status: 500, text: async () => "err" }
    : { status: 200, text: async () => "ok" };
};
const hook = await sendAutomationWebhook(
  { event: "automation.run", sent: 3 },
  {
    cfg: { webhookUrl: "https://n8n.example/hook" },
    fetchImpl: flakyFetch, retryDelayMs: 0, secret: "bi-mat",
  },
);
assert.equal(hook.ok, true);
assert.equal(hook.attempts, 2); // 500 → thử lại đúng 1 lần rồi thành công
assert.equal(calls[0].init.method, "POST");
assert.equal(
  calls[0].init.headers["x-eduplay-signature"],
  `sha256=${signWebhookBody(calls[0].init.body, "bi-mat")}`,
);
assert.equal(calls[0].init.headers["x-eduplay-event"], "automation.run");

let count4xx = 0;
const hook4xx = await sendAutomationWebhook(
  { event: "automation.webhook.test" },
  {
    cfg: { webhookUrl: "https://n8n.example/hook" },
    fetchImpl: async () => { count4xx += 1; return { status: 404, text: async () => "" }; },
    retryDelayMs: 0, secret: "",
  },
);
assert.equal(hook4xx.ok, false);
assert.equal(count4xx, 1); // 4xx không thử lại
const hookNoUrl = await sendAutomationWebhook(
  { event: "automation.run" }, { cfg: { webhookUrl: "" }, fetchImpl: flakyFetch },
);
assert.equal(hookNoUrl.attempted, false);

// ── 9. Wiring: scheduler gộp một đường, route admin, paused filter ──
const app = read("server/src/app.js");
assert.match(app, /runDueAutomations/);
assert.match(app, /10 \* 60 \* 1000/);
assert.doesNotMatch(app, /processParentDeadlineReminders|processWeeklyReportDigests/);
const serverJs = read("server/src/server.js");
assert.doesNotMatch(serverJs, /checkDeadlineReminders/);
const routes = read("server/src/routes/automation.js");
for (const pattern of [
  /router\.get\("\/config", authenticate, requireRoles\("admin"\)/,
  /router\.get\("\/runs", authenticate, requireRoles\("admin"\)/,
  /router\.post\("\/run\/:kind", authenticate, requireRoles\("admin"\)/,
  /router\.post\("\/webhook\/test", authenticate, requireRoles\("admin"\)/,
]) assert.match(routes, pattern);
const notif = read("server/src/services/notificationService.js");
assert.match(notif, /getParentIdsOfStudent[\s\S]*?isActiveParentLink/);
const svc = read("server/src/services/automationService.js");
assert.match(svc, /automation_deliveries/);
assert.match(svc, /automation_runs/);
assert.match(svc, /AUTOMATION_WEBHOOK_SECRET/);
assert.match(svc, /export async function runAutomation\(kindInput, actor = null/);
assert.match(svc, /export async function runDueAutomations/);
const db = read("server/src/db.js");
assert.match(db, /\["automation_deliveries", \{ dedupeKey: 1 \}, \{ unique: true \}\]/);
assert.match(db, /\["automation_runs", \{ startedAt: -1 \}\]/);

console.log("check-automation: OK");

import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const api = read("src/services/api.js");
const notif = read("src/pages/user/parent/NotificationsSection.jsx");
const wrong = read("src/pages/user/WrongAnswersPage.jsx");
const parents = read("src/pages/teacher/ParentManagement.jsx");
const checks = [
  [api.includes('deleteBulk(ids)') && api.includes('"/api/notifications/bulk"'), "notification bulk service"],
  [notif.includes("notificationService.deleteBulk([...selected])"), "parent notifications bulk UI one request"],
  [wrong.includes("wrongAnswersService.bulkRemove(visible.map"), "wrong answers bulk UI one request"],
  [parents.includes("hubService.adminParentPrefs(parent.id)"), "admin parent prefs loaded"],
  [!api.includes("seedStudents()") && !api.includes("cleanupSampleStudents()"), "dead seed wrappers removed"],
];
for (const [ok, name] of checks) if (!ok) { console.error(`FAIL ${name}`); process.exit(1); }
console.log("check-api-frontend-wiring OK");

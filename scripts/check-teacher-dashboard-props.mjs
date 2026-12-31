import { readFileSync } from 'node:fs';
const src = readFileSync('src/pages/teacher/TeacherDashboard.jsx', 'utf8');
const checks = [
  ['TeacherAnalytics receives user/showToast/onCleaned', /function TeacherAnalytics\(\{[^}]*user[^}]*showToast[^}]*onCleaned[^}]*\}\)/],
  ['TeacherDashboard passes user/showToast/load', /<TeacherAnalytics[^>]*user=\{user\}[^>]*showToast=\{showToast\}[^>]*onCleaned=\{load\}/],
  ['TopGameActions uses onCleaned prop', /onCleaned=\{onCleaned\}/],
];
let ok = true;
for (const [name, re] of checks) { const pass = re.test(src); console.log(pass ? 'OK' : 'FAIL', name); ok &&= pass; }
if (!ok) process.exit(1);
console.log('check-teacher-dashboard-props OK');

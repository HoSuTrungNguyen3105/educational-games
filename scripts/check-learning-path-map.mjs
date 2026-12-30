import { readFileSync } from 'node:fs';
const lp = readFileSync('src/pages/user/LearningPathPage.jsx','utf8');
const hh = readFileSync('src/components/home/HomeHeader.jsx','utf8');
const must = [
 [hh, 'goTo("/learning-path")', 'desktop home nav learning-path'],
 [hh, '"student", "admin"', 'nav role gate'],
 [lp, 'Bản đồ kho báu tri thức', 'treasure map title'],
 [lp, 'DecoShip', 'ship svg'], [lp,'DecoChest','chest svg'], [lp,'DecoPalm','palm svg'], [lp,'DecoCompass','compass svg'],
 [lp, 'strokeDasharray', 'dashed route'],
 [lp, 'CHẶNG', 'stage nodes'], [lp,'Lock','locked state'], [lp,'masteredCount','real progress'],
 [lp, 'startQuiz("practice"', 'node opens real practice'],
 [lp, 'activeSubject', 'one subject route'],
];
for (const [src, needle, label] of must) if (!src.includes(needle)) { console.error('FAIL', label); process.exit(1); }
if (lp.includes('Tất cả môn')) { console.error('FAIL all-subject grid remains'); process.exit(1); }
console.log('check-learning-path-map OK');

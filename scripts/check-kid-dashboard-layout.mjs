import fs from 'node:fs';
const read=(p)=>fs.readFileSync(p,'utf8');
const checks=[
 ['layout identity',read('src/pages/user/kid/KidDashboardLayout.jsx').includes('KidIdentityCard')],
 ['iphone padding',read('src/pages/user/KidDashboard.jsx').includes('min-[390px]:px-4')],
 ['safe area var',read('src/styles/base.css').includes('--bottom-nav-total')],
 ['bottom nav var',read('src/components/BottomNav.jsx').includes('var(--bottom-nav-height)')],
 ['canonical coins level',read('src/pages/user/profile/useProfileVm.jsx').includes('getLevelProgress(canonicalCoins)')],
 ['class by id',read('src/pages/user/profile/ProfileSections.jsx').includes('rows.find((c) => String(c.id) === String(classId))')],
 ['shortcuts wrap mobile',read('src/pages/user/kid/KidHomePanel.jsx').includes('grid-cols-3')],
 ['no task truncate',!read('src/pages/user/kid/KidHomePanel.jsx').includes('truncate')],
 ['seating scroll',read('src/pages/user/profile/ProfileSections.jsx').includes('minmax(92px, 1fr)')],
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n).join(', '));process.exit(1)}
console.log('check-kid-dashboard-layout PASS',checks.length);

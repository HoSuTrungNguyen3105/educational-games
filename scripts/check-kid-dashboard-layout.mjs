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
 ['one identity only',!read('src/pages/user/profile/ProfileSections.jsx').includes('IdentitySummary') && (read('src/pages/user/KidDashboard.jsx').match(/<KidIdentityCard/g)||[]).length===1],
 ['profile form only',!read('src/pages/user/profile/ProfileSections.jsx').includes('@{user.username}')],
 ['identity before home panel',read('src/pages/user/KidDashboard.jsx').indexOf('<KidIdentityCard')<read('src/pages/user/KidDashboard.jsx').indexOf('<KidHomePanel')],
 ['natural document scroll',read('src/styles/base.css').includes('overflow-y:auto') && !read('src/styles/base.css').includes('html{ height:100%')],
 ['kid shell pan-y',read('src/styles/base.css').includes('.kid-dashboard-shell{ height:auto; overflow:visible; touch-action:pan-y;')],
 ['stale scroll lock reset',read('src/hooks/useScrollLock.js').includes('resetStaleScrollLock') && read('src/pages/user/KidDashboard.jsx').includes('resetStaleScrollLock();')],
 ['scroll padding bottom nav',read('src/styles/base.css').includes('scroll-padding-bottom: calc(var(--bottom-nav-total) + 24px)')],
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n).join(', '));process.exit(1)}
console.log('check-kid-dashboard-layout PASS',checks.length);

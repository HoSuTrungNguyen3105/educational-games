import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const page=read('src/pages/user/StudentEventsPage.jsx');
const lib=read('src/lib/eventBanner.js');
const menu=read('src/lib/sidebarMenu.js');
const seasons=['season-tet','season-summer','season-autumn','season-winter'];
const checks=[
 ['banner component + overlay name/countdown',page.includes('EventSeasonBanner')&&page.includes('timeLeftText(view.endsAt)')&&page.includes('view.name')],
 ['only current season image',lib.includes('seasonalHomeBackgroundId(date)')&&page.includes('eventBannerAssetPath(import.meta.env.BASE_URL')],
 ['progress/leaderboard kept',page.includes('QuestProgressList')&&page.includes('LeaderboardList')],
 ['badge update',menu.includes('update:2027-01-02-banner-su-kien-sao-vang')],
 ...seasons.map((s)=>{
   const p=new URL('../public/events-banner/'+s+'.svg',import.meta.url);
   const ok=fs.existsSync(p)&&fs.statSync(p).size>10000&&fs.statSync(p).size<200000&&read('public/events-banner/'+s+'.svg').includes('data:image/webp;base64,');
   return ['asset '+s+' light webp svg',ok];
 }),
];
const bad=checks.filter(([,ok])=>!ok);
if(bad.length){console.error('FAIL',bad.map(([n])=>n));process.exit(1)}
console.log('check-events-banner OK',checks.length);

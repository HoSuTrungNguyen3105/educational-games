import fs from 'node:fs';
const read=(p)=>fs.readFileSync(p,'utf8');
const assert=(c,m)=>{if(!c)throw new Error(m)};
for(const n of ['season-tet','season-summer','season-autumn','season-winter']){
 const s=read(`public/home-bg/${n}.svg`); assert(s.includes('data:image/webp;base64,'),n+' missing webp'); assert(s.length<400000,n+' too heavy');
}
const bg=read('src/lib/homeBackgrounds.js');
assert(bg.includes('season-auto')&&bg.includes('seasonalHomeBackgroundId')&&bg.includes('Asia/Ho_Chi_Minh'),'seasonal bg');
assert(read('src/screens/HomeScreen.jsx').includes('rel = "preload"'),'preload');
assert(read('src/pages/teacher/settings/sections/BannerSection.jsx').includes('Theo mùa (tự động)'),'admin seasonal option');
assert(read('src/pet/petApi.js').includes('petExpression'),'pet expression');
assert(read('src/components/pet/PetAvatar.jsx').includes('EXPRESSION_ICONS'),'pet badge');
const ach=read('src/pages/user/AchievementsPage.jsx');
assert(ach.includes('AchievementIcon')&&!ach.includes('>{a.icon}<'),'achievement vector icons');
assert(read('src/lib/sidebarMenu.js').includes('update-2027-01-02-seasonal-pet-icons'),'badge');
console.log('check-seasonal-pet-icons OK');

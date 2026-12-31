import { readFileSync } from 'node:fs';
const lp = readFileSync('src/pages/user/LearningPathPage.jsx','utf8');
const tm = readFileSync('src/pages/user/TreasureMap.jsx','utf8');
const hh = readFileSync('src/components/home/HomeHeader.jsx','utf8');
const must = [
 [hh,'goTo("/learning-path")','desktop nav'],[lp,'role="tablist"','tabs'],
 [lp,'tab === "review"','review tab'],[lp,'tab === "map"','map tab'],
 [lp,'widthClass="max-w-none"','full width'],[tm,'Bản đồ thế giới tri thức','world map'],
 [tm,'Rừng Xanh','forest region'],[tm,'Núi Tuyết','snow region'],[tm,'Sa Mạc Vàng','desert'],
 [tm,'Thành Phố Sách','city'],[tm,'Biển Ngọc','sea'],[tm,'Đảo Kho Báu','treasure island'],
 [tm,'WAYPOINT_X','winding waypoints'],[tm,'smoothRoute','curved dashed route'],[tm,'NGOẰN NGOÈO','winding comment'],[tm,'CHẶNG','stage'],[tm,'Lock','locked'],
 [tm,'onStart("practice"','real practice'],[tm,'masteredCount','real progress'],
 [tm,'maps/learning-path-world.svg','map image background'],[tm,'current-stage-dot','blinking current dot'],
 [tm,'current-stage-ping','current ping'],[tm,'animate-bounce','character marker'],[lp,'userGender','user gender marker'],
];
for (const [src,needle,label] of must) if(!src.includes(needle)){console.error('FAIL',label);process.exit(1)}
if (tm.includes('max-w-3xl')){console.error('FAIL narrow map');process.exit(1)}
if (tm.includes('COLS')||tm.includes('min-w-[880px]')){console.error('FAIL straight grid rows remain');process.exit(1)}
import { existsSync, statSync } from 'node:fs';
if(!existsSync('public/maps/learning-path-world.svg')||statSync('public/maps/learning-path-world.svg').size<50000){console.error('FAIL map image asset');process.exit(1)}
console.log('check-learning-path-map OK');

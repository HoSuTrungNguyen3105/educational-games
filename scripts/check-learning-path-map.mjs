import { readFileSync } from 'node:fs';
const lp = readFileSync('src/pages/user/LearningPathPage.jsx','utf8');
const tm = readFileSync('src/pages/user/TreasureMap.jsx','utf8');
const hh = readFileSync('src/components/home/HomeHeader.jsx','utf8');
const must = [
 [hh,'goTo("/learning-path")','desktop nav'],[lp,'role="tablist"','tabs'],
 [lp,'tab === "review"','review tab'],[lp,'tab === "map"','map tab'],
 [lp,'widthClass="max-w-none"','full width'],[tm,'Bản đồ thế giới tri thức','world map'],
 [tm,'Thung Lũng Số','math zone'],[tm,'Rừng Chữ Cái','viet zone'],[tm,'Cảng ABC','english zone'],
 [tm,'Rừng Sinh Thái','science zone'],[tm,'Đồng Bằng','geo zone'],[tm,'Biển Đảo','geo sea zone'],
 [tm,'zonesForSubject','subject zones'],[tm,'learning-path-world-v2.svg','single AI map image'],[tm,'backgroundSize: "100% 100%"','seamless cover no repeat'],[tm,'qua sông bằng cầu','river bridge in image'],
 [tm,'WAYPOINT_X','winding waypoints'],[tm,'smoothRoute','curved dashed route'],[tm,'NGOẰN NGOÈO','winding comment'],[tm,'CHẶNG','stage'],[tm,'Lock','locked'],
 [tm,'onStart("practice"','real practice'],[tm,'masteredCount','real progress'],
[tm,'current-stage-dot','blinking current dot'],
 [tm,'current-stage-ping','current ping'],[tm,'animate-bounce','character marker'],[lp,'userGender','user gender marker'],
];
for (const [src,needle,label] of must) if(!src.includes(needle)){console.error('FAIL',label);process.exit(1)}
if (tm.includes('max-w-3xl')){console.error('FAIL narrow map');process.exit(1)}
if (tm.includes('COLS')||tm.includes('min-w-[880px]')){console.error('FAIL straight grid rows remain');process.exit(1)}
if (tm.includes('repeat-y')||tm.includes('backgroundRepeat: "repeat')){console.error('FAIL repeated map image background');process.exit(1)}
if (tm.includes('const ART')||tm.includes('riverPts')){console.error('FAIL SVG scene art remains');process.exit(1)}
console.log('check-learning-path-map OK');

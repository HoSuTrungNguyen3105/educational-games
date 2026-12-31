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
 [tm,'zonesForSubject','subject zones'],[tm,'learning-path-world-v3.svg','landscape AI map'],[tm,'backgroundSize: "cover"','cover full frame'],[tm,'aspectRatio: aspect','landscape aspect'],[tm,'learning-map-landscape','landscape frame'],[tm,'qua sông bằng cầu','river bridge'],
 [tm,'layoutPoints','winding layout'],[tm,'smoothRoute','curved dashed route'],[tm,'NGOẰN NGOÈO','winding comment'],[tm,'CHẶNG','stage'],[tm,'Lock','locked'],
 [tm,'onStart("practice"','real practice'],[tm,'masteredCount','real progress'],
[tm,'current-stage-dot','blinking current dot'],
 [tm,'current-stage-ping','current ping'],[tm,'animate-bounce','character marker'],[lp,'userGender','user gender marker'],
];
for (const [src,needle,label] of must) if(!src.includes(needle)){console.error('FAIL',label);process.exit(1)}
if (tm.includes('max-w-3xl')){console.error('FAIL narrow map');process.exit(1)}
if (tm.includes('COLS')||tm.includes('min-w-[880px]')){console.error('FAIL straight grid rows remain');process.exit(1)}
if (tm.includes('repeat-y')||tm.includes('learning-path-world-v2')||tm.includes('const ART')){console.error('FAIL portrait/repeated/SVG scene map');process.exit(1)}
console.log('check-learning-path-map OK');

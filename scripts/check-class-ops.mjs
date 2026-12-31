import fs from "fs";
const read=p=>fs.readFileSync(p,"utf8");
const checks=[
 ["server/src/routes/classOps.js","lesson-plan"],["server/src/routes/classOps.js","photo-consent"],
 ["server/src/routes/classOps.js","makeup-plan"],["server/src/routes/classOps.js","parentLinks"],
 ["src/pages/teacher/ClassOpsPage.jsx","Giáo án"],["src/pages/teacher/ClassOpsPage.jsx","Mục tiêu gia đình"],
 ["src/pages/teacher/DashboardSidebar.jsx","edu-menu-new-badge"],["src/lib/sidebarMenu.js","'new'"],
 ["src/lib/parentSidebarMenu.js","class-ops"],["server/src/app.js","/api/class-ops"]];
for(const [p,s] of checks) if(!read(p).includes(s)) throw new Error(`${p} thiếu ${s}`);
console.log("check-class-ops OK");

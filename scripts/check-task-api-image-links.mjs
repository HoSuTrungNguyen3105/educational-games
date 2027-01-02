import fs from "node:fs";
const assert=(c,m)=>{if(!c)throw new Error(m)};
const read=(f)=>fs.readFileSync(f,"utf8");
for(const n of ["task-game","task-trophy","task-question","task-check","task-xp","task-login","task-spin","task-default"]){
  const f=`public/${n}.svg`; assert(fs.existsSync(f),`missing ${f}`);
  const svg=read(f); assert(!svg.includes("base64")&&!svg.includes("linearGradient")&&!svg.includes("radialGradient"),`${n} must be flat vector`);
}
const lib=read("server/src/lib/taskImages.js");
assert(lib.includes("icon: image, image, imageUrl: image"),"icon must be image link");
for(const f of ["server/src/services/taskEngineService.js","server/src/services/dailyTaskService.js","server/src/services/taskDefaults.js"]){
  const s=read(f); assert(!/icon:\s*"[^"/]/.test(s),`${f} still has emoji icon`); assert(s.includes("imageUrl"),`${f} missing imageUrl`);
}
assert(read("server/src/services/taskEngineService.js").includes("icon: taskImageFor(task)"),"stats/me tasks decorate icon link");
for(const f of ["src/lib/spinWheel.js","server/src/lib/spinWheelLogic.js"]){
  const s=read(f); assert(!/icon:\s*"[^"/]/.test(s),`${f} spin emoji icon`); assert(s.includes('icon:"/spin-')||s.includes('icon: "/spin-'),`${f} spin icon link`);
}
assert(!read("server/src/lib/gameConfigValidators.js").includes('|| "🪙"'),"validator emoji fallback");
assert(read("src/lib/sidebarMenu.js").includes("update:2027-01-02-task-api-image-link"),"badge daily");
assert(read("src/lib/sidebarMenu.js").includes("update:2027-01-02-spin-api-image-link"),"badge spin");
console.log("check-task-api-image-links OK 8");

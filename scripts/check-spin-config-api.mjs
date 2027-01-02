import { readFileSync } from "node:fs";
const read=(f)=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const route=read("server/src/routes/spinWheel.js");
const svc=read("server/src/services/spinWheelService.js");
const admin=read("src/pages/teacher/SpinWheelAdmin.jsx");
const daily=read("src/pages/teacher/DailyTaskManagement.jsx");
const checks=[
 [route.includes('"/config"')&&route.includes('requireRoles("admin")'),"PUT config admin"],
 [svc.includes("saveSpinConfig")&&svc.includes("validateSpinWheelConfig")&&svc.includes("withProbability"),"service validate+probability"],
 [admin.includes("spinWheelService.saveConfig")&&admin.includes("spinWheelService.getConfig"),"admin dung API config"],
 [admin.includes("Phần trăm ô")&&admin.includes("Lưu cấu hình ngay"),"sua % + thanh luu"],
 [!daily.includes("TaskIcon"),"admin nhiem vu bo icon"],
];
for(const [ok,name] of checks){if(!ok)throw new Error("FAIL "+name);}
console.log("check-spin-config-api OK",checks.length);

import fs from "node:fs";
const read=(f)=>fs.readFileSync(f,"utf8");
const svc=read("server/src/services/classAccessService.js");
const route=read("server/src/routes/classAccess.js");
const page=read("src/pages/teacher/ClassAccessPage.jsx");
const api=read("src/services/classAccessApi.js");
const checks=[
 [svc.includes("bcrypt.compare")&&svc.includes("reopenAccessCode"),"verify bcrypt"],
 [svc.includes("replacedFromId")&&svc.includes("remaining"),"hash-only cap ma moi luot con lai"],
 [route.includes("/codes/:id/reopen")&&route.includes("assertReopenAllowed"),"route+rate limit"],
 [page.includes("Nhập mật khẩu để hiện mã QR")&&page.includes("Mở lại QR"),"modal mat khau"],
 [!page.includes("revealCode(latest.id)"),"khong tu hien QR khi vao trang"],
 [api.includes("reopenCode"),"api client"],
];
let fail=0; for(const [ok,name] of checks){console.log(ok?"OK":"FAIL",name); if(!ok)fail++;}
process.exit(fail?1:0);

// Whitelist field user trả API — không spread document (tickets/avatar/pet/nội bộ).
const pick=(u,fields)=>Object.fromEntries(fields.filter(f=>u?.[f]!==undefined).map(f=>[f,u[f]]));
export const ADMIN_USER_FIELDS=["id","username","name","fullName","phone","email","role","studentCode","classId","ageCode","gender","coins","stars","suspendedAt","createdAt"];
export const adminUserView=(u,extra={})=>({...pick(u,ADMIN_USER_FIELDS),fullName:u.fullName||u.name||null,phone:u.phone||null,...extra});
export const studentRosterView=(u)=>pick(u,["id","username","name","fullName","studentCode","classId","ageCode","gender","coins","stars","avatar","createdAt"]);
export const USER_PROJECTION=Object.fromEntries(ADMIN_USER_FIELDS.map(f=>[f,1]));

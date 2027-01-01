
import { Router } from "express";
import crypto from "crypto";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { getCollection } from "../db.js";
import { sendSuccess, sendError } from "../utils/response.js";
import * as classService from "../services/classService.js";
import { createNotification } from "../services/notificationService.js";
import { getClassHeatmap, getStudentHeatmap } from "../services/heatmapService.js";
import * as assistantTasks from "../services/assistantTaskService.js";
import { updateConfig } from "../services/systemConfigService.js";

// classOps — một cô quản lí lớp trường + lớp học thêm (GV11/GV12/GV13/GV14,
// PH11/PH13/PH14/PH15/PH16/PH17). Một collection class_ops, phân biệt kind.
// Thanh toán: chưa có cổng nên QR là thông tin chuyển khoản cô nhập,
// biên lai = ghi nhận thủ công có mã, không giả lập đã thanh toán tự động.
export const CLASS_OPS_KINDS = ["lesson-plan","fee","expense","health-profile","health-log","menu","handover","makeup","meeting","photo-consent","family-goal","tutoring-session","teaching-resource","student-note"];
const PARENT_KINDS = new Set(["tutoring-session","fee","health-profile","health-log","menu","makeup","meeting","photo-consent","family-goal","student-note"]);
const PARENT_CREATE = new Set(["health-profile","meeting","photo-consent","family-goal","tutoring-session","student-note"]);
const r = Router();
r.use(authenticate, requireRoles("admin","teacher","parent"));
const col = () => getCollection("class_ops");
const clean = (v, n=2000) => String(v ?? "").trim().slice(0,n);
async function linkedChildIds(parentId){
  const links = await getCollection("parentLinks").find({ parentId }).project({ studentId:1 }).toArray().catch(()=>[]);
  return links.map(l=>String(l.studentId));
}
async function scopeQuery(user, q){
  if (user.role==="admin") return q;
  if (user.role==="teacher") return { ...q, ownerId: user.sub };
  const kids = await linkedChildIds(user.sub);
  return { ...q, studentId: q.studentId && kids.includes(q.studentId) ? q.studentId : { $in: kids } };
}
r.get("/", async (req,res)=>{
  try{
    const kind = clean(req.query.kind,40);
    if (kind && !CLASS_OPS_KINDS.includes(kind)) return sendError(res,"Loại không hợp lệ",400);
    if (req.user.role==="parent" && kind && !PARENT_KINDS.has(kind)) return sendError(res,"Không có quyền",403);
    const q={}; if(kind)q.kind=kind;
    if(req.query.classId)q.classId=clean(req.query.classId,80);
    if(req.query.studentId)q.studentId=clean(req.query.studentId,80);
    const items=await col().find(await scopeQuery(req.user,q)).sort({createdAt:-1}).limit(500).toArray();
    return sendSuccess(res,{items:items.map(({_id,...x})=>x)});
  }catch(e){ return sendError(res,e.message,500); }
});

const todayVn=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date());
// Tổng quan việc cần làm: học phí chưa thu/quá hạn, hẹn gặp + giáo án sắp tới,
// mục đang mở theo loại. Một request thay vì tải từng tab.
r.get("/overview", async (req,res)=>{
  try{
    const items=await col().find(await scopeQuery(req.user,{})).sort({createdAt:-1}).limit(2000).toArray();
    const today=todayVn();
    const fees=items.filter(i=>i.kind==="fee");
    const unpaid=fees.filter(i=>i.status!=="paid");
    const upcoming=items.filter(i=>["meeting","lesson-plan","menu"].includes(i.kind)&&i.status!=="done"&&String(i.data?.date||"")>=today)
      .sort((a,b)=>String(a.data.date).localeCompare(String(b.data.date))).slice(0,10)
      .map(i=>({id:i.id,kind:i.kind,title:i.title,date:i.data.date,status:i.status}));
    const byKind={}; for(const i of items){byKind[i.kind]=(byKind[i.kind]||0)+1;}
    return sendSuccess(res,{today,byKind,
      fees:{count:fees.length,due:fees.reduce((s,i)=>s+Number(i.data?.amount||0),0),
        paid:fees.filter(i=>i.status==="paid").reduce((s,i)=>s+Number(i.data?.amount||0),0),
        unpaidCount:unpaid.length,unpaidAmount:unpaid.reduce((s,i)=>s+Number(i.data?.amount||0),0),
        overdueCount:unpaid.filter(i=>i.data?.date&&String(i.data.date)<today).length},
      openMeetings:items.filter(i=>i.kind==="meeting"&&i.status!=="done").length,
      healthAlerts:items.filter(i=>i.kind==="health-log"&&i.status!=="done").length,
      upcoming});
  }catch(e){ return sendError(res,e.message,500); }
});
// Danh sách lớp + học sinh thật để cô chọn, không gõ mã tay.
r.get("/roster", async (req,res)=>{
  try{
    if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    const classes=req.user.role==="admin"?await classService.listClasses():await classService.getTeacherClasses(req.user.sub);
    const students=[];
    for(const c of classes.slice(0,100)){
      for(const st of await classService.getClassStudents(c.id))
        students.push({id:st.id,name:st.fullName||st.name||st.username,classId:c.id,classCode:c.code});
    }
    return sendSuccess(res,{classes:classes.map(c=>({id:c.id,name:c.name,code:c.code,schoolYear:c.schoolYear||"",status:c.status||"",studentCount:c.studentCount??null,teacherName:c.teacherName||null})),students});
  }catch(e){ return sendError(res,e.message,500); }
});
// Tạo học phí cho cả lớp trong MỘT request; bỏ qua em đã có cùng khoản
// (tiêu đề + lớp + số tiền) để bấm lại không nhân đôi.
r.post("/fees/bulk", async (req,res)=>{
  try{
    if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    const classId=clean(req.body?.classId,80), title=clean(req.body?.title,200);
    const amount=Number(req.body?.amount)||0;
    if(!classId||!title||amount<=0) return sendError(res,"Chọn lớp, nhập tiêu đề và số tiền",400);
    if(req.user.role==="teacher" && !(await classService.isClassTeacher(req.user.sub,classId)))
      return sendError(res,"Không phụ trách lớp này",403);
    const students=await classService.getClassStudents(classId);
    if(!students.length) return sendError(res,"Lớp chưa có học sinh",400);
    const existing=await col().find({kind:"fee",classId,title}).project({studentId:1,data:1}).toArray();
    const seen=new Set(existing.filter(i=>Number(i.data?.amount||0)===amount).map(i=>String(i.studentId)));
    const now=new Date().toISOString();
    const docs=students.filter(st=>!seen.has(String(st.id))).map(st=>({
      id:`ops-${crypto.randomUUID()}`,kind:"fee",ownerId:req.user.sub,createdBy:req.user.sub,
      classId,studentId:st.id,title,status:"open",
      data:{amount,note:clean(req.body?.note),date:clean(req.body?.date,20)},
      receiptCode:`BL-${Date.now().toString(36).toUpperCase()}-${String(st.id).slice(-4).toUpperCase()}`,
      createdAt:now,updatedAt:now}));
    if(docs.length) await col().insertMany(docs);
    return sendSuccess(res,{created:docs.length,skipped:students.length-docs.length,total:students.length},
      `Đã tạo ${docs.length} khoản, bỏ qua ${students.length-docs.length} em đã có`);
  }catch(e){ return sendError(res,e.message,500); }
});
// Nhắc phụ huynh đã liên kết về khoản chưa thu (thông báo thật trong app).
r.post("/:id/remind-fee", async (req,res)=>{
  try{
    if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    const item=await col().findOne(await scopeQuery(req.user,{id:req.params.id,kind:"fee"}));
    if(!item) return sendError(res,"Không tìm thấy khoản thu",404);
    if(item.status==="paid") return sendError(res,"Khoản này đã thu",400);
    if(!item.studentId) return sendError(res,"Khoản theo lớp chưa gắn học sinh, chưa nhắc riêng được",400);
    const links=await getCollection("parentLinks").find({studentId:item.studentId}).project({parentId:1}).toArray();
    const student=await getCollection("users").findOne({id:item.studentId},{projection:{name:1,fullName:1}});
    const name=student?.fullName||student?.name||"học sinh";
    let sent=0;
    for(const l of links){
      const n=await createNotification({fromUserId:req.user.sub,toUserId:l.parentId,type:"FEE_REMINDER",
        title:"Nhắc học phí / quỹ lớp",
        message:`${item.title} của ${name}: ${Number(item.data?.amount||0).toLocaleString("vi-VN")}đ${item.data?.date?`, hạn ${item.data.date}`:""}. Biên lai ${item.receiptCode||""}`,
        data:{classOpsId:item.id,studentId:item.studentId}}).catch(()=>null);
      if(n)sent++;
    }
    await col().updateOne({id:item.id},{$set:{updatedAt:new Date().toISOString(),"data.lastRemindedAt":new Date().toISOString()}});
    return sendSuccess(res,{sent,parents:links.length},
      links.length?`Đã nhắc ${sent}/${links.length} phụ huynh`:"Chưa có phụ huynh liên kết với em này");
  }catch(e){ return sendError(res,e.message,500); }
});
// Trợ lí sáng + cuối tháng: tổng hợp thật từ class_ops trong một request.
// Tên trợ lí AI lưu theo tài khoản; mặc định "Sao Nhỏ" hợp EduPlay.
export const DEFAULT_ASSISTANT_NAME="Sao Nhỏ";
r.put("/assistant-name", async (req,res)=>{
  try{
    const name=clean(req.body?.name,40);
    if(!name) return sendError(res,"Nhập tên trợ lí",400);
    const now=new Date().toISOString();
    await col().updateOne({kind:"assistant-profile",ownerId:req.user.sub},
      {$set:{title:name,updatedAt:now},$setOnInsert:{id:`ops-${crypto.randomUUID()}`,kind:"assistant-profile",ownerId:req.user.sub,createdBy:req.user.sub,classId:null,studentId:null,status:"done",data:{},createdAt:now}},{upsert:true});
    return sendSuccess(res,{assistantName:name},"Đã đổi tên trợ lí");
  }catch(e){ return sendError(res,e.message,500); }
});

// Giao việc cho AI trợ lí: nhập lệnh -> AI parse -> lịch -> tự nhắc đúng giờ.
r.get("/assistant-tasks", async (req,res)=>{
  try{ if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    return sendSuccess(res,{items:await assistantTasks.listAssistantTasks(req.user),
      model:await assistantTasks.assistantModelSettings(),
      memory:await assistantTasks.assistantMemoryStatus(req.user)});
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
r.post("/assistant-tasks", async (req,res)=>{
  try{ if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    const command=clean(req.body?.command,500);
    if(!command) return sendError(res,"Nhập lệnh giao việc cho trợ lí",400);
    const task=await assistantTasks.createAssistantTask(req.user,command,req.body?.override||{});
    return sendSuccess(res,{task},`Trợ lí đã nhận việc, sẽ nhắc lúc ${task.time} ngày ${task.date}`);
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
r.post("/assistant-tasks/:id/cancel", async (req,res)=>{
  try{ if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    return sendSuccess(res,await assistantTasks.cancelAssistantTask(req.user,req.params.id),"Đã huỷ việc");
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
// Chọn model cho trợ lí ngay tại trang Trợ lí sáng (cùng whitelist Cài đặt).
// Chat với trợ lí như nhắn tin: lịch sử theo tài khoản, giao việc qua chat.
r.get("/assistant-chat", async (req,res)=>{
  try{ if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    return sendSuccess(res,{items:await assistantTasks.listAssistantChat(req.user),
      memory:await assistantTasks.assistantMemoryStatus(req.user)});
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
r.post("/assistant-chat", async (req,res)=>{
  try{ if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    const profile=await col().findOne({kind:"assistant-profile",ownerId:req.user.sub});
    const out=await assistantTasks.sendAssistantChat(req.user,clean(req.body?.message,1000),profile?.title||DEFAULT_ASSISTANT_NAME);
    return sendSuccess(res,out);
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
r.delete("/assistant-chat", async (req,res)=>{
  try{ if(req.user.role==="parent") return sendError(res,"Không có quyền",403);
    return sendSuccess(res,await assistantTasks.clearAssistantChat(req.user),"Đã xoá lịch sử trò chuyện");
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
r.put("/assistant-model", async (req,res)=>{
  try{ if(req.user.role!=="admin") return sendError(res,"Chỉ admin chọn model",403);
    const model=clean(req.body?.model,80);
    if(model && !assistantTasks.isGroqModelAllowed(model)) return sendError(res,"Model không hợp lệ",400);
    // Đổi model CHỈ đổi cấu hình model: không chạm lịch sử chat, việc đã
    // giao hay tên trợ lí (bộ nhớ độc lập model, nạp lại mỗi lượt chat).
    await updateConfig({ai:{modelAssistant:model}},req.user);
    const memory=await assistantTasks.assistantMemoryStatus(req.user);
    return sendSuccess(res,{model:await assistantTasks.assistantModelSettings(),memory},
      `Đã đổi model, giữ nguyên ${memory.chatCount} tin nhắn và ${memory.scheduledCount} việc đang chờ`);
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
r.get("/morning", async (req,res)=>{
  try{
    const profile=await col().findOne({kind:"assistant-profile",ownerId:req.user.sub});
    const items=(await col().find(await scopeQuery(req.user,{})).sort({createdAt:-1}).limit(2000).toArray()).filter(i=>i.kind!=="assistant-profile");
    const today=todayVn(); const month=today.slice(0,7);
    const fees=items.filter(i=>i.kind==="fee"); const unpaid=fees.filter(i=>i.status!=="paid");
    const sessions=items.filter(i=>i.kind==="tutoring-session").sort((a,b)=>`${a.data?.date||""}${a.data?.time||""}`.localeCompare(`${b.data?.date||""}${b.data?.time||""}`));
    const monthFees=fees.filter(i=>String(i.data?.date||i.createdAt||"").startsWith(month));
    return sendSuccess(res,{today,month,assistantName:profile?.title||DEFAULT_ASSISTANT_NAME,
      todayItems:items.filter(i=>String(i.data?.date||"")===today&&i.status!=="done").map(i=>({id:i.id,kind:i.kind,title:i.title,date:i.data?.date,time:i.data?.time||""})),
      upcoming:sessions.filter(i=>String(i.data?.date||"")>=today).slice(0,10).map(i=>({id:i.id,title:i.title,date:i.data?.date,time:i.data?.time||"",status:i.status,studentId:i.studentId,classId:i.classId})),
      tasks:{unpaidCount:unpaid.length,unpaidAmount:unpaid.reduce((x,i)=>x+Number(i.data?.amount||0),0),
        overdueCount:unpaid.filter(i=>i.data?.date&&String(i.data.date)<today).length,
        openMeetings:items.filter(i=>i.kind==="meeting"&&i.status!=="done").length,
        healthAlerts:items.filter(i=>i.kind==="health-log"&&i.status!=="done").length,
        openMakeup:items.filter(i=>i.kind==="makeup"&&i.status!=="done").length},
      monthEnd:{month,due:monthFees.reduce((x,i)=>x+Number(i.data?.amount||0),0),
        paid:monthFees.filter(i=>i.status==="paid").reduce((x,i)=>x+Number(i.data?.amount||0),0),
        unpaidCount:monthFees.filter(i=>i.status!=="paid").length,
        expenses:items.filter(i=>i.kind==="expense"&&String(i.data?.date||i.createdAt||"").startsWith(month)).reduce((x,i)=>x+Number(i.data?.amount||0),0),
        sessionsDone:sessions.filter(i=>String(i.data?.date||"").startsWith(month)&&i.status==="done").length,
        sessionsTotal:sessions.filter(i=>String(i.data?.date||"").startsWith(month)).length,
        healthLogs:items.filter(i=>i.kind==="health-log"&&String(i.data?.date||i.createdAt||"").startsWith(month)).length},
      log:items.slice(0,8).map(i=>({id:i.id,kind:i.kind,title:i.title,status:i.status,updatedAt:i.updatedAt}))});
  }catch(e){ return sendError(res,e.message,500); }
});

// Kho bài dạy dùng chung kind teaching-resource (giáo án/đề/game/video theo
// lớp-môn, link thật cô nhập). Sổ tay 360° + Bản đồ điểm yếu tổng hợp dữ
// liệu thật, không seed/giả lập.
async function canAccessStudent(user, student){
  if(!student) return false;
  if(user.role==="admin") return true;
  if(user.role==="parent") return (await linkedChildIds(user.sub)).includes(String(student.id));
  if(user.role==="teacher") return !!student.classId && await classService.isClassTeacher(user.sub,student.classId);
  return false;
}
r.get("/student-360/:studentId", async (req,res)=>{
  try{
    const studentId=clean(req.params.studentId,80);
    const student=await getCollection("users").findOne({id:studentId,role:"student"},
      {projection:{id:1,name:1,fullName:1,username:1,classId:1,ageCode:1,gender:1,avatar:1,coins:1,xp:1,level:1}});
    if(!student) return sendError(res,"Không tìm thấy học sinh",404);
    if(!(await canAccessStudent(req.user,student))) return sendError(res,"Không có quyền xem học sinh này",403);
    const cls=student.classId?await getCollection("classes").findOne({id:student.classId},{projection:{id:1,name:1,code:1}}).catch(()=>null):null;
    const ops=(await col().find(await scopeQuery(req.user,{studentId})).sort({createdAt:-1}).limit(300).toArray())
      .filter(i=>i.kind!=="assistant-profile").map(({_id,...x})=>x);
    const fees=ops.filter(i=>i.kind==="fee");
    const wrong=await getCollection("wrong_answers").find({userId:studentId}).sort({lastAt:-1}).limit(100).toArray().catch(()=>[]);
    const results=await getCollection("results").find({userId:studentId}).sort({createdAt:-1}).limit(500).toArray().catch(()=>[]);
    const attendance=await getCollection("attendance").find({userId:studentId}).sort({date:-1}).limit(365).toArray().catch(()=>[]);
    const answered=results.reduce((s,x)=>s+(Number(x.totalQuestions)||0),0);
    const correct=results.reduce((s,x)=>s+(Number(x.correctAnswers ?? x.clientCorrectAnswers)||0),0);
    const bySubject={};
    for(const w of wrong){const k=w.subject||"Chưa phân môn";bySubject[k]=(bySubject[k]||0)+(Number(w.count)||1);}
    return sendSuccess(res,{
      student:{id:student.id,name:student.fullName||student.name||student.username,username:student.username||"",classId:student.classId||null,ageCode:student.ageCode||"",gender:student.gender||"",coins:Number(student.coins)||0,xp:Number(student.xp)||0,level:Number(student.level)||1},
      class:cls?{id:cls.id,name:cls.name,code:cls.code||""}:null,
      fees:{count:fees.length,due:fees.reduce((s,i)=>s+Number(i.data?.amount||0),0),
        paid:fees.filter(i=>i.status==="paid").reduce((s,i)=>s+Number(i.data?.amount||0),0),
        unpaidCount:fees.filter(i=>i.status!=="paid").length},
      attendance:{present:attendance.filter(a=>a.status==="present").length,absent:attendance.filter(a=>a.status==="absent").length,late:attendance.filter(a=>a.status==="late").length,recent:attendance.slice(0,10).map(a=>({date:a.date,status:a.status}))},
      learning:{games:results.length,answered,correct,accuracy:answered?Math.round(correct/answered*100):null,
        wrongCount:wrong.length,wrongBySubject:Object.entries(bySubject).map(([subject,count])=>({subject,count})).sort((a,b)=>b.count-a.count),
        recentWrong:wrong.slice(0,10).map(w=>({id:w.id,question:w.question,subject:w.subject||"",count:w.count||1,lastAt:w.lastAt}))},
      items:ops});
  }catch(e){ return sendError(res,e.message,500); }
});
r.get("/weakness-map", async (req,res)=>{
  try{
    let data;
    if(req.user.role==="parent"){
      const studentId=clean(req.query.studentId,80);
      if(!studentId||!(await linkedChildIds(req.user.sub)).includes(studentId)) return sendError(res,"Chỉ xem con đã liên kết",403);
      data=await getStudentHeatmap(studentId);
    }else{
      const classId=clean(req.query.classId,80);
      if(!classId) return sendError(res,"Chọn lớp trước đã",400);
      data=await getClassHeatmap({classId,requester:req.user});
    }
    const topics=(data.topics||[]).map(t=>{
      const cells=(data.cells||[]).filter(c=>c.topicKey===t.key&&c.answered>0);
      const answered=cells.reduce((s,c)=>s+c.answered,0), correct=cells.reduce((s,c)=>s+c.correct,0);
      return {key:t.key,label:t.label,answered,correct,accuracy:answered?Math.round(correct/answered*100):null,
        red:cells.filter(c=>c.level==="red").length,yellow:cells.filter(c=>c.level==="yellow").length,
        green:cells.filter(c=>c.level==="green").length,students:cells.length,
        suggestion:answered<3?"Chưa đủ dữ liệu, giao thêm bài ngắn để đo đúng.":correct/answered<0.5?"Ôn lại từ nền, chia nhóm nhỏ và giao game/bài dễ trước.":correct/answered<0.8?"Luyện thêm bài cùng chủ đề, ưu tiên câu sai lặp lại.":"Đang tốt, giao bài nâng cao/thử thách."};
    }).sort((a,b)=>(a.accuracy??999)-(b.accuracy??999));
    return sendSuccess(res,{class:data.class,students:data.students,topics,alerts:data.alerts||[],
      questionStats:(data.questionStats||[]).slice(0,10),hasData:!!data.hasData});
  }catch(e){ return sendError(res,e.message,e.status||500); }
});
// PH14: bài bù tự động từ bài tập lớp của con trong khoảng nghỉ.
r.get("/makeup-plan/:studentId", async (req,res)=>{
  try{
    const studentId=clean(req.params.studentId,80);
    if(req.user.role==="parent" && !(await linkedChildIds(req.user.sub)).includes(studentId)) return sendError(res,"Không có quyền",403);
    const student=await getCollection("users").findOne({id:studentId,role:"student"},{projection:{id:1,classId:1,name:1,fullName:1}});
    if(!student) return sendError(res,"Không tìm thấy học sinh",404);
    const from=clean(req.query.from,20), to=clean(req.query.to,20);
    const assignments=await getCollection("assignments").find({classId:student.classId}).project({id:1,title:1,deadline:1,subject:1}).limit(200).toArray().catch(()=>[]);
    const inRange=assignments.filter(a=>{const d=String(a.deadline||"").slice(0,10);return (!from||d>=from)&&(!to||d<=to);});
    return sendSuccess(res,{student:{id:student.id,name:student.fullName||student.name},from,to,items:inRange.map((a,i)=>({day:i+1,assignmentId:a.id,title:a.title,deadline:a.deadline,subject:a.subject||""}))});
  }catch(e){ return sendError(res,e.message,500); }
});
r.post("/", async (req,res)=>{
  try{
    const kind=clean(req.body?.kind,40);
    if(!CLASS_OPS_KINDS.includes(kind)) return sendError(res,"Loại không hợp lệ",400);
    if(req.user.role==="parent" && !PARENT_CREATE.has(kind)) return sendError(res,"Phụ huynh không tạo mục này",403);
    const studentId=clean(req.body?.studentId,80);
    if(req.user.role==="parent" && !(await linkedChildIds(req.user.sub)).includes(studentId)) return sendError(res,"Chỉ tạo cho con đã liên kết",403);
    const data=(req.body?.data && typeof req.body.data==="object")?req.body.data:{};
    const doc={id:`ops-${crypto.randomUUID()}`,kind,ownerId:req.user.role==="parent"?clean(req.body?.ownerId,80)||null:req.user.sub,
      createdBy:req.user.sub,classId:clean(req.body?.classId,80)||null,studentId:studentId||null,
      title:clean(req.body?.title,200),status:clean(req.body?.status,40)||"open",data,
      receiptCode: kind==="fee" ? `BL-${Date.now().toString(36).toUpperCase()}` : null,
      createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    if(!doc.title) return sendError(res,"Thiếu tiêu đề",400);
    if(kind==="tutoring-session"&&data.date&&data.time){
      const clash=await col().findOne({kind,ownerId:doc.ownerId,"data.date":data.date,"data.time":data.time,status:{$ne:"done"}});
      if(clash) return sendError(res,`Trùng giờ học thêm với "${clash.title}" lúc ${data.time} ngày ${data.date}`,409);
    }
    await col().insertOne(doc);
    const {_id,...out}=doc; return sendSuccess(res,{item:out},"Đã tạo");
  }catch(e){ return sendError(res,e.message,500); }
});
r.patch("/:id", async (req,res)=>{
  try{
    const cur=await col().findOne({id:req.params.id});
    if(!cur) return sendError(res,"Không tìm thấy",404);
    const q=await scopeQuery(req.user,{id:req.params.id});
    if(!(await col().findOne(q))) return sendError(res,"Không có quyền",403);
    const patch={updatedAt:new Date().toISOString()};
    if(req.body?.title!==undefined)patch.title=clean(req.body.title,200);
    if(req.body?.status!==undefined)patch.status=clean(req.body.status,40);
    if(req.body?.data && typeof req.body.data==="object")patch.data={...(cur.data||{}),...req.body.data};
    await col().updateOne({id:req.params.id},{$set:patch});
    const item=await col().findOne({id:req.params.id}); const {_id,...out}=item;
    return sendSuccess(res,{item:out},"Đã cập nhật");
  }catch(e){ return sendError(res,e.message,500); }
});
r.delete("/:id", async (req,res)=>{
  try{
    const q=await scopeQuery(req.user,{id:req.params.id});
    const out=await col().deleteOne(q);
    if(!out.deletedCount) return sendError(res,"Không tìm thấy hoặc không có quyền",404);
    return sendSuccess(res,{deleted:req.params.id},"Đã xoá");
  }catch(e){ return sendError(res,e.message,500); }
});
export default r;

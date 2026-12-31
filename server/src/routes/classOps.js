
import { Router } from "express";
import crypto from "crypto";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { getCollection } from "../db.js";
import { sendSuccess, sendError } from "../utils/response.js";

// classOps — một cô quản lí lớp trường + lớp học thêm (GV11/GV12/GV13/GV14,
// PH11/PH13/PH14/PH15/PH16/PH17). Một collection class_ops, phân biệt kind.
// Thanh toán: chưa có cổng nên QR là thông tin chuyển khoản cô nhập,
// biên lai = ghi nhận thủ công có mã, không giả lập đã thanh toán tự động.
export const CLASS_OPS_KINDS = ["lesson-plan","fee","expense","health-profile","health-log","menu","handover","makeup","meeting","photo-consent","family-goal"];
const PARENT_KINDS = new Set(["fee","health-profile","health-log","menu","makeup","meeting","photo-consent","family-goal"]);
const PARENT_CREATE = new Set(["health-profile","meeting","photo-consent","family-goal"]);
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

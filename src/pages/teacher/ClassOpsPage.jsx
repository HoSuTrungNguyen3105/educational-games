
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Loader, EmptyState } from "../../components/ui";
import { apiFetch } from "../../services/api.js";

// Một cô quản lí lớp trường + lớp học thêm: GV11 giáo án/báo giảng,
// GV12+PH11 quỹ/học phí, GV13+PH13 bán trú/y tế, GV14 hồ sơ/bàn giao,
// PH14 bài bù, PH15 đồng ý đăng ảnh, PH16 hẹn gặp, PH17 mục tiêu gia đình.
export const CLASS_OPS_TABS = [
  { kind:"lesson-plan", label:"Giáo án & báo giảng", hint:"Soạn kế hoạch bài dạy, đánh dấu đã dạy để thành báo giảng." },
  { kind:"fee", label:"Quỹ & học phí", hint:"Khoản thu theo học sinh; QR chuyển khoản cô nhập, biên lai ghi nhận thủ công có mã." },
  { kind:"expense", label:"Chi tiêu quỹ", hint:"Chi của lớp kèm ghi chú hoá đơn." },
  { kind:"health-profile", label:"Hồ sơ y tế", hint:"Dị ứng, thuốc, lưu ý sức khoẻ của từng em." },
  { kind:"health-log", label:"Ăn/ngủ/sốt", hint:"Ghi bán trú hằng ngày, bất thường báo phụ huynh." },
  { kind:"menu", label:"Thực đơn", hint:"Thực đơn tuần cho phụ huynh xem." },
  { kind:"handover", label:"Hồ sơ & bàn giao", hint:"Ghi chú học lực/điểm yếu/phụ huynh để bàn giao không mất thông tin." },
  { kind:"makeup", label:"Bài bù nghỉ ốm", hint:"Kế hoạch bù; phụ huynh xem thêm bài tự động theo khoảng nghỉ." },
  { kind:"meeting", label:"Hẹn gặp riêng", hint:"Phụ huynh hẹn, cô xác nhận/đổi giờ." },
  { kind:"photo-consent", label:"Đồng ý đăng ảnh", hint:"Chỉ đăng ảnh học sinh đã được phụ huynh đồng ý theo sự kiện." },
  { kind:"family-goal", label:"Mục tiêu gia đình", hint:"Mục tiêu ở nhà + phần thưởng ngoài đời phụ huynh hứa." },
];
const money=(n)=>`${Number(n||0).toLocaleString("vi-VN")}đ`;
export default function ClassOpsPage({ showToast, parentChild=null }) {
  const isParent=!!parentChild;
  const tabs=isParent?CLASS_OPS_TABS.filter(t=>!["lesson-plan","expense","handover"].includes(t.kind)):CLASS_OPS_TABS;
  const [kind,setKind]=useState(tabs[0].kind);
  const [items,setItems]=useState([]); const [loading,setLoading]=useState(true);
  const [form,setForm]=useState({title:"",studentId:"",classId:"",amount:"",note:"",date:""});
  const [makeup,setMakeup]=useState(null);
  const load=useCallback(async()=>{
    setLoading(true);
    try{ const q=new URLSearchParams({kind}); if(parentChild?.id)q.set("studentId",parentChild.id);
      const r=await apiFetch(`/api/class-ops?${q}`); setItems(r?.items||[]);
    }catch(e){ showToast?.(e.message||"Không tải được","error"); } finally{ setLoading(false); }
  },[kind,parentChild?.id]); // eslint-disable-line
  useEffect(()=>{load();},[load]);
  const totals=useMemo(()=>({due:items.reduce((s,i)=>s+Number(i.data?.amount||0),0),
    paid:items.filter(i=>i.status==="paid").reduce((s,i)=>s+Number(i.data?.amount||0),0)}),[items]);
  async function create(){
    if(!form.title.trim()){showToast?.("Nhập tiêu đề","error");return;}
    try{ await apiFetch("/api/class-ops",{method:"POST",body:{kind,title:form.title,
      studentId:parentChild?.id||form.studentId||undefined,classId:form.classId||undefined,
      data:{amount:Number(form.amount)||0,note:form.note,date:form.date}}});
      setForm({title:"",studentId:"",classId:"",amount:"",note:"",date:""}); showToast?.("Đã lưu"); load();
    }catch(e){showToast?.(e.message,"error");}
  }
  async function toggle(item){
    const next=item.status==="done"||item.status==="paid"?"open":(kind==="fee"?"paid":"done");
    await apiFetch(`/api/class-ops/${item.id}`,{method:"PATCH",body:{status:next}}).catch(e=>showToast?.(e.message,"error")); load();
  }
  async function remove(item){ await apiFetch(`/api/class-ops/${item.id}`,{method:"DELETE"}).catch(e=>showToast?.(e.message,"error")); load(); }
  async function loadMakeup(){
    if(!parentChild?.id)return;
    const r=await apiFetch(`/api/class-ops/makeup-plan/${parentChild.id}`).catch(e=>{showToast?.(e.message,"error");return null;});
    setMakeup(r);
  }
  const tab=tabs.find(t=>t.kind===kind);
  return (<div className="class-ops">
    <h2>{isParent?"Lớp học & gia đình":"Quản lí lớp trường + lớp học thêm"}</h2>
    <div className="class-ops__tabs">{tabs.map(t=>(
      <Button key={t.kind} onClick={()=>setKind(t.kind)} className={kind===t.kind?"is-active":""}>{t.label}</Button>))}</div>
    <p className="class-ops__hint">{tab?.hint}</p>
    {kind==="fee"&&<p className="class-ops__hint">Tổng phải thu {money(totals.due)} · Đã thu {money(totals.paid)} · Còn thiếu {money(totals.due-totals.paid)}</p>}
    {kind==="makeup"&&isParent&&<><Button onClick={loadMakeup}>Xem bài bù tự động của con</Button>
      {makeup&&<ul>{(makeup.items||[]).map(i=><li key={i.assignmentId}>Ngày {i.day}: {i.title} (hạn {String(i.deadline||"").slice(0,10)})</li>)}</ul>}</>}
    <div className="class-ops__form">
      <Input placeholder="Tiêu đề" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} />
      {!isParent&&<Input placeholder="Mã học sinh (nếu theo em)" value={form.studentId} onChange={e=>setForm({...form,studentId:e.target.value})} />}
      {!isParent&&<Input placeholder="Mã lớp (nếu theo lớp)" value={form.classId} onChange={e=>setForm({...form,classId:e.target.value})} />}
      {(kind==="fee"||kind==="expense")&&<Input placeholder="Số tiền" type="number" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} />}
      <Input placeholder="Ngày/giờ" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} />
      <Input placeholder="Ghi chú (QR chuyển khoản, dị ứng, hoá đơn...)" value={form.note} onChange={e=>setForm({...form,note:e.target.value})} />
      <Button onClick={create}>Thêm</Button>
    </div>
    {loading?<Loader label="Đang tải..."/>:items.length===0?<EmptyState title="Chưa có mục nào"/>:
    <ul className="class-ops__list">{items.map(i=>(<li key={i.id}>
      <div><strong>{i.title}</strong> <span>{i.status}</span>
      {i.data?.amount>0&&<span> · {money(i.data.amount)}</span>}
      {i.receiptCode&&<span> · Biên lai {i.receiptCode}</span>}
      {i.data?.date&&<span> · {i.data.date}</span>}
      {i.data?.note&&<p>{i.data.note}</p>}</div>
      <div><Button onClick={()=>toggle(i)}>{kind==="fee"?"Đánh dấu đã thu":"Xong/Mở lại"}</Button>
      <Button onClick={()=>remove(i)}>Xoá</Button></div></li>))}</ul>}
  </div>);
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Select, Loader, EmptyState } from "../../components/ui";
import { apiFetch } from "../../services/api.js";

// Một cô quản lí lớp trường + lớp học thêm: GV11 giáo án/báo giảng,
// GV12+PH11 quỹ/học phí, GV13+PH13 bán trú/y tế, GV14 hồ sơ/bàn giao,
// PH14 bài bù, PH15 đồng ý đăng ảnh, PH16 hẹn gặp, PH17 mục tiêu gia đình.
export const CLASS_OPS_TABS = [
  { kind:"lesson-plan", icon:"📚", label:"Giáo án & báo giảng", hint:"Soạn kế hoạch bài dạy, đánh dấu đã dạy để thành báo giảng." },
  { kind:"fee", icon:"💰", label:"Quỹ & học phí", hint:"Khoản thu theo học sinh; QR chuyển khoản cô nhập, biên lai ghi nhận thủ công có mã." },
  { kind:"expense", icon:"🧾", label:"Chi tiêu quỹ", hint:"Chi của lớp kèm ghi chú hoá đơn." },
  { kind:"health-profile", icon:"🩺", label:"Hồ sơ y tế", hint:"Dị ứng, thuốc, lưu ý sức khoẻ của từng em." },
  { kind:"health-log", icon:"🍚", label:"Ăn/ngủ/sốt", hint:"Ghi bán trú hằng ngày, bất thường báo phụ huynh." },
  { kind:"menu", icon:"🥗", label:"Thực đơn", hint:"Thực đơn tuần cho phụ huynh xem." },
  { kind:"handover", icon:"🗂️", label:"Hồ sơ & bàn giao", hint:"Ghi chú học lực/điểm yếu/phụ huynh để bàn giao không mất thông tin." },
  { kind:"makeup", icon:"📝", label:"Bài bù nghỉ ốm", hint:"Kế hoạch bù; phụ huynh xem thêm bài tự động theo khoảng nghỉ." },
  { kind:"meeting", icon:"🤝", label:"Hẹn gặp riêng", hint:"Phụ huynh hẹn, cô xác nhận/đổi giờ." },
  { kind:"photo-consent", icon:"📸", label:"Đồng ý đăng ảnh", hint:"Chỉ đăng ảnh học sinh đã được phụ huynh đồng ý theo sự kiện." },
  { kind:"family-goal", icon:"🏠", label:"Mục tiêu gia đình", hint:"Mục tiêu ở nhà + phần thưởng ngoài đời phụ huynh hứa." },
];
const money=(n)=>`${Number(n||0).toLocaleString("vi-VN")}đ`;
const STATUS_LABEL={open:"Đang mở",done:"Đã xong",paid:"Đã thu"};
const EMPTY_FORM={title:"",studentId:"",classId:"",amount:"",note:"",date:""};
export default function ClassOpsPage({ showToast, parentChild=null }) {
  const isParent=!!parentChild;
  const tabs=isParent?CLASS_OPS_TABS.filter(t=>!["lesson-plan","expense","handover"].includes(t.kind)):CLASS_OPS_TABS;
  const [kind,setKind]=useState(tabs[0].kind);
  const [items,setItems]=useState([]); const [loading,setLoading]=useState(true);
  const [error,setError]=useState(""); const [saving,setSaving]=useState(false);
  const [form,setForm]=useState(EMPTY_FORM);
  const [makeup,setMakeup]=useState(null);
  const [statusFilter,setStatusFilter]=useState("all"); const [search,setSearch]=useState("");
  const load=useCallback(async()=>{
    setLoading(true); setError("");
    try{ const q=new URLSearchParams({kind}); if(parentChild?.id)q.set("studentId",parentChild.id);
      const r=await apiFetch(`/api/class-ops?${q}`); setItems(r?.items||[]);
    }catch(e){ setError(e.message||"Không tải được dữ liệu"); } finally{ setLoading(false); }
  },[kind,parentChild?.id]); // eslint-disable-line
  useEffect(()=>{load();},[load]);
  const totals=useMemo(()=>({due:items.reduce((s,i)=>s+Number(i.data?.amount||0),0),
    paid:items.filter(i=>i.status==="paid").reduce((s,i)=>s+Number(i.data?.amount||0),0)}),[items]);
  const visible=useMemo(()=>items.filter(i=>
    (statusFilter==="all"||i.status===statusFilter)&&
    (!search.trim()||`${i.title} ${i.data?.note||""}`.toLowerCase().includes(search.trim().toLowerCase()))),
  [items,statusFilter,search]);
  const set=(k)=>(v)=>setForm(f=>({...f,[k]:v}));
  async function create(){
    if(!form.title.trim()){showToast?.("Nhập tiêu đề trước đã","error");return;}
    setSaving(true);
    try{ await apiFetch("/api/class-ops",{method:"POST",body:{kind,title:form.title.trim(),
      studentId:parentChild?.id||form.studentId||undefined,classId:form.classId||undefined,
      data:{amount:Number(form.amount)||0,note:form.note,date:form.date}}});
      setForm(EMPTY_FORM); showToast?.("Đã lưu"); load();
    }catch(e){showToast?.(e.message,"error");} finally{setSaving(false);}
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
  return (<section className="class-ops">
    <header className="class-ops__header">
      <div>
        <h2>{isParent?"Lớp học & gia đình":"Quản lí lớp trường + lớp học thêm"}</h2>
        <p>{isParent?`Theo dõi của ${parentChild?.name||"con"}: học phí, y tế, thực đơn, bài bù và mục tiêu gia đình.`:"Giáo án, học phí, bán trú, hồ sơ và liên lạc phụ huynh trong một chỗ."}</p>
      </div>
      <span className="class-ops__count">{items.length} mục</span>
    </header>
    <nav className="class-ops__tabs" aria-label="Nhóm quản lí">
      {tabs.map(t=>(
        <Button key={t.kind} onClick={()=>setKind(t.kind)} aria-pressed={kind===t.kind}
          className={`class-ops__tab${kind===t.kind?" is-active":""}`}>
          <span aria-hidden="true">{t.icon}</span> {t.label}
        </Button>))}
    </nav>
    <p className="class-ops__hint">{tab?.icon} {tab?.hint}</p>
    {kind==="fee"&&<div className="class-ops__stats">
      <div className="class-ops__stat"><span>Tổng phải thu</span><strong>{money(totals.due)}</strong></div>
      <div className="class-ops__stat is-paid"><span>Đã thu</span><strong>{money(totals.paid)}</strong></div>
      <div className="class-ops__stat is-due"><span>Còn thiếu</span><strong>{money(totals.due-totals.paid)}</strong></div>
    </div>}
    {kind==="makeup"&&isParent&&<div className="class-ops__panel">
      <Button variant="primary" onClick={loadMakeup}>Xem bài bù tự động của con</Button>
      {makeup&&((makeup.items||[]).length===0
        ?<p className="class-ops__hint">Chưa có bài bù tự động trong khoảng nghỉ đã ghi nhận.</p>
        :<ul className="class-ops__makeup">{makeup.items.map(i=><li key={i.assignmentId}>📅 Ngày {i.day}: <strong>{i.title}</strong> (hạn {String(i.deadline||"").slice(0,10)})</li>)}</ul>)}
    </div>}
    <div className="class-ops__panel">
      <h3>Thêm mục mới — {tab?.label}</h3>
      <div className="class-ops__form">
        <label className="class-ops__field is-wide"><span>Tiêu đề *</span>
          <Input placeholder="Ví dụ: Học phí tháng 1" value={form.title} onChange={set("title")} /></label>
        {!isParent&&<label className="class-ops__field"><span>Mã học sinh (nếu theo em)</span>
          <Input placeholder="Để trống nếu theo lớp" value={form.studentId} onChange={set("studentId")} /></label>}
        {!isParent&&<label className="class-ops__field"><span>Mã lớp (nếu theo lớp)</span>
          <Input placeholder="Ví dụ: 2A5" value={form.classId} onChange={set("classId")} /></label>}
        {(kind==="fee"||kind==="expense")&&<label className="class-ops__field"><span>Số tiền (đ)</span>
          <Input placeholder="0" type="number" value={form.amount} onChange={set("amount")} /></label>}
        <label className="class-ops__field"><span>Ngày/giờ</span>
          <Input type="date" value={form.date} onChange={set("date")} /></label>
        <label className="class-ops__field is-wide"><span>Ghi chú</span>
          <Input placeholder="QR chuyển khoản, dị ứng, hoá đơn..." value={form.note} onChange={set("note")} /></label>
      </div>
      <div className="class-ops__form-actions">
        <Button variant="primary" onClick={create} disabled={saving}>{saving?"Đang lưu...":"＋ Thêm mục"}</Button>
      </div>
    </div>
    <div className="class-ops__toolbar">
      <Input variant="search" placeholder="Tìm theo tiêu đề/ghi chú..." value={search} onChange={setSearch} />
      <Select value={statusFilter} onChange={setStatusFilter} options={[
        {value:"all",label:"Tất cả trạng thái"},{value:"open",label:"Đang mở"},
        {value:"done",label:"Đã xong"},{value:"paid",label:"Đã thu"}]} />
    </div>
    {loading?<Loader label="Đang tải..."/>
      :error?<div className="class-ops__error" role="alert"><p>⚠️ {error}</p>
        <Button variant="ghost" onClick={load}>Thử lại</Button></div>
      :visible.length===0?<EmptyState title={items.length?"Không có mục khớp bộ lọc":"Chưa có mục nào"}
        subtitle={items.length?"Thử đổi từ khoá hoặc trạng thái.":`Thêm mục đầu tiên ở khung phía trên cho ${tab?.label}.`} />
      :<ul className="class-ops__list">{visible.map(i=>(<li key={i.id} className="class-ops__card">
        <div className="class-ops__card-main">
          <div className="class-ops__card-title"><strong>{i.title}</strong>
            <span className={`class-ops__badge is-${i.status||"open"}`}>{STATUS_LABEL[i.status]||i.status}</span></div>
          <div className="class-ops__meta">
            {i.data?.amount>0&&<span>💰 {money(i.data.amount)}</span>}
            {i.receiptCode&&<span>🧾 Biên lai {i.receiptCode}</span>}
            {i.data?.date&&<span>📅 {i.data.date}</span>}
          </div>
          {i.data?.note&&<p className="class-ops__note">{i.data.note}</p>}
        </div>
        <div className="class-ops__card-actions">
          <Button variant="ghost" onClick={()=>toggle(i)}>
            {i.status==="done"||i.status==="paid"?"Mở lại":kind==="fee"?"Đánh dấu đã thu":"Đánh dấu xong"}</Button>
          <Button variant="danger" onClick={()=>remove(i)}>Xoá</Button>
        </div></li>))}</ul>}
  </section>);
}

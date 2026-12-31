import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Select, Loader, EmptyState } from "../../components/ui";
import { apiFetch } from "../../services/api.js";

// Một cô quản lí lớp trường + lớp học thêm: GV11 giáo án/báo giảng,
// GV12+PH11 quỹ/học phí, GV13+PH13 bán trú/y tế, GV14 hồ sơ/bàn giao,
// PH14 bài bù, PH15 đồng ý đăng ảnh, PH16 hẹn gặp, PH17 mục tiêu gia đình.
export const CLASS_OPS_TABS = [
  { kind:"morning", icon:"🌅", label:"Trợ lí sáng của cô", hint:"Việc hôm nay, lịch học thêm và cảnh báo trong một màn hình." },
  { kind:"tutoring-session", icon:"🕒", label:"Lịch học thêm", hint:"Buổi học thêm, chống trùng giờ, đánh dấu đã dạy để tính buổi." },
  { kind:"month-end", icon:"🗓️", label:"Chế độ cuối tháng", hint:"Tổng kết học phí, chi tiêu, buổi học và bán trú trong tháng." },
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
const EMPTY_FORM={title:"",studentId:"",classId:"",amount:"",note:"",date:"",time:""};
export default function ClassOpsPage({ showToast, parentChild=null }) {
  const isParent=!!parentChild;
  const tabs=isParent?CLASS_OPS_TABS.filter(t=>!["lesson-plan","expense","handover"].includes(t.kind)):CLASS_OPS_TABS;
  const [kind,setKind]=useState(tabs[0].kind);
  const [items,setItems]=useState([]); const [loading,setLoading]=useState(true);
  const [error,setError]=useState(""); const [saving,setSaving]=useState(false);
  const [form,setForm]=useState(EMPTY_FORM);
  const [makeup,setMakeup]=useState(null);
  const [statusFilter,setStatusFilter]=useState("all"); const [search,setSearch]=useState("");
  const [assistantOpen,setAssistantOpen]=useState(false); const [editingName,setEditingName]=useState(false); const [nameDraft,setNameDraft]=useState("");
  const [overview,setOverview]=useState(null); const [morning,setMorning]=useState(null); const [roster,setRoster]=useState({classes:[],students:[]});
  const load=useCallback(async()=>{
    setLoading(true); setError("");
    try{ if(kind==="morning"||kind==="month-end"){ setMorning(await apiFetch("/api/class-ops/morning")); setItems([]); return; }
      const q=new URLSearchParams({kind}); if(parentChild?.id)q.set("studentId",parentChild.id);
      const r=await apiFetch(`/api/class-ops?${q}`); setItems(r?.items||[]);
    }catch(e){ setError(e.message||"Không tải được dữ liệu"); } finally{ setLoading(false); }
  },[kind,parentChild?.id]); // eslint-disable-line
  useEffect(()=>{load();},[load]);
  useEffect(()=>{ apiFetch("/api/class-ops/overview").then(setOverview).catch(()=>{});
    if(!isParent) apiFetch("/api/class-ops/roster").then(r=>setRoster({classes:r?.classes||[],students:r?.students||[]})).catch(()=>{});
  },[]); // eslint-disable-line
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
      data:{amount:Number(form.amount)||0,note:form.note,date:form.date,time:form.time}}});
      setForm(EMPTY_FORM); showToast?.("Đã lưu"); load(); apiFetch("/api/class-ops/overview").then(setOverview).catch(()=>{});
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
  
  async function bulkFee(){
    if(!form.classId){showToast?.("Chọn lớp trước đã","error");return;}
    if(!form.title.trim()||!(Number(form.amount)>0)){showToast?.("Nhập tiêu đề và số tiền","error");return;}
    setSaving(true);
    try{ const r=await apiFetch("/api/class-ops/fees/bulk",{method:"POST",body:{classId:form.classId,title:form.title.trim(),amount:Number(form.amount),note:form.note,date:form.date}});
      showToast?.(`Đã tạo ${r.created} khoản, bỏ qua ${r.skipped} em đã có`); load();
      apiFetch("/api/class-ops/overview").then(setOverview).catch(()=>{});
    }catch(e){showToast?.(e.message,"error");} finally{setSaving(false);}
  }
  async function remind(item){
    try{ const r=await apiFetch(`/api/class-ops/${item.id}/remind-fee`,{method:"POST",body:{}});
      showToast?.(r.parents?`Đã nhắc ${r.sent}/${r.parents} phụ huynh`:"Chưa có phụ huynh liên kết với em này");
    }catch(e){showToast?.(e.message,"error");}
  }
  function exportCsv(){
    const esc=v=>`"${String(v??"").replaceAll('"','""')}"`;
    const rows=[["Tiêu đề","Trạng thái","Số tiền","Ngày","Biên lai","Ghi chú"],
      ...visible.map(i=>[i.title,STATUS_LABEL[i.status]||i.status,i.data?.amount||"",i.data?.date||"",i.receiptCode||"",i.data?.note||""])];
    const blob=new Blob(["\ufeff"+rows.map(r=>r.map(esc).join(",")).join("\n")],{type:"text/csv;charset=utf-8"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download=`lop-truong-hoc-them-${kind}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  const studentName=(id)=>roster.students.find(x=>x.id===id)?.name||"";
  const className=(id)=>{const c=roster.classes.find(x=>x.id===id);return c?`${c.code} · ${c.name}`:"";};
  const tab=tabs.find(t=>t.kind===kind);
  return (<section className="class-ops">
    <header className="class-ops__header">
      <div>
        <h2>{isParent?"Lớp học & gia đình":"Quản lí lớp trường + lớp học thêm"}</h2>
        <p>{isParent?`Theo dõi của ${parentChild?.name||"con"}: học phí, y tế, thực đơn, bài bù và mục tiêu gia đình.`:"Giáo án, học phí, bán trú, hồ sơ và liên lạc phụ huynh trong một chỗ."}</p>
      </div>
      <span className="class-ops__count">{items.length} mục</span>
    </header>
    {overview&&<div className="class-ops__overview" aria-label="Việc cần làm">
      <Button variant="ghost" onClick={()=>setKind("fee")}><span>💰 Chưa thu</span><strong>{overview.fees.unpaidCount} khoản · {money(overview.fees.unpaidAmount)}</strong>
        {overview.fees.overdueCount>0&&<em>{overview.fees.overdueCount} quá hạn</em>}</Button>
      <Button variant="ghost" onClick={()=>setKind("meeting")}><span>🤝 Hẹn gặp đang mở</span><strong>{overview.openMeetings}</strong></Button>
      <Button variant="ghost" onClick={()=>setKind("health-log")}><span>🍚 Ghi bán trú chưa xong</span><strong>{overview.healthAlerts}</strong></Button>
      <div><span>📅 Sắp tới</span><strong>{overview.upcoming?.[0]?`${overview.upcoming[0].date} · ${overview.upcoming[0].title}`:"Chưa có lịch"}</strong></div>
    </div>}
    <nav className="class-ops__tabs" aria-label="Nhóm quản lí">
      {tabs.map(t=>(
        <Button key={t.kind} onClick={()=>setKind(t.kind)} aria-pressed={kind===t.kind}
          className={`class-ops__tab${kind===t.kind?" is-active":""}`}>
          <span aria-hidden="true">{t.icon}</span> {t.label}
        </Button>))}
    </nav>
    <p className="class-ops__hint">{tab?.icon} {tab?.hint}</p>
    {(kind==="morning"||kind==="month-end")&&morning&&<div className="morning">
      <div className="morning-today" aria-label="TODAY">
        <span>TODAY · {morning.today}</span>
        <div><strong>{morning.todayItems.length}</strong><small>Việc hôm nay</small></div>
        <div><strong>{morning.tasks.unpaidCount}</strong><small>Khoản chưa thu</small></div>
        <div><strong>{morning.tasks.overdueCount}</strong><small>Quá hạn</small></div>
        <div><strong>{morning.tasks.openMeetings}</strong><small>Hẹn gặp mở</small></div>
      </div>
      <div className="morning-stage">
        <div className="morning-col"><h3>Việc cần xử lí</h3>
          <Button variant="ghost" onClick={()=>setKind("fee")}>💰 Chưa thu {money(morning.tasks.unpaidAmount)}</Button>
          <Button variant="ghost" onClick={()=>setKind("health-log")}>🍚 Bán trú chưa xong: {morning.tasks.healthAlerts}</Button>
          <Button variant="ghost" onClick={()=>setKind("makeup")}>📝 Bài bù đang mở: {morning.tasks.openMakeup}</Button>
          <Button variant="ghost" onClick={()=>setKind("meeting")}>🤝 Hẹn gặp: {morning.tasks.openMeetings}</Button></div>
        <div className="morning-assistant">
          <div role="button" tabIndex={0} className="morning-hub" aria-expanded={assistantOpen}
            aria-label={`Trợ lí ${morning.assistantName||"Sao Nhỏ"} — bấm xem tổng quan việc cần làm`}
            onClick={()=>setAssistantOpen(o=>!o)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setAssistantOpen(o=>!o);}}}>
            <span className="morning-hub__name">{morning.assistantName||"Sao Nhỏ"}</span>
            <span className="morning-hub__face" aria-hidden="true"><i/><i/></span>
            <strong>EDUPLAY ASSISTANT</strong>
          </div>
          <div className="morning-assistant__pills"><span>● ĐANG CHẠY</span><span>● DỮ LIỆU THẬT</span><span>● {morning.today}</span></div>
          <Button variant="ghost" onClick={()=>{setNameDraft(morning.assistantName||"Sao Nhỏ");setEditingName(true);}}>✏️ Đổi tên trợ lí</Button>
          {editingName&&<div className="morning-assistant__rename">
            <Input value={nameDraft} onChange={setNameDraft} placeholder="Tên trợ lí" aria-label="Tên trợ lí" maxLength={40}/>
            <Button variant="primary" disabled={saving} onClick={async()=>{ if(!nameDraft.trim()){showToast?.("Nhập tên trợ lí","error");return;}
              setSaving(true); try{ const r=await apiFetch("/api/class-ops/assistant-name",{method:"PUT",body:{name:nameDraft.trim()}});
                setMorning(m=>({...m,assistantName:r.assistantName})); setEditingName(false); showToast?.("Đã đổi tên trợ lí","success");
              }catch(e){showToast?.(e.message,"error");} finally{setSaving(false);} }}>Lưu tên</Button>
            <Button variant="ghost" onClick={()=>setEditingName(false)}>Huỷ</Button></div>}
          {assistantOpen&&<div className="morning-assistant__detail" role="status">
            <strong>{morning.assistantName||"Sao Nhỏ"} báo cáo:</strong>
            <p>Hôm nay có {morning.todayItems.length} việc, {morning.tasks.unpaidCount} khoản chưa thu ({money(morning.tasks.unpaidAmount)}), {morning.tasks.overdueCount} khoản quá hạn, {morning.tasks.openMeetings} hẹn gặp đang mở, {morning.tasks.healthAlerts} ghi bán trú chưa xong, {morning.tasks.openMakeup} bài bù đang mở.</p>
            <p>{morning.upcoming.length?`Buổi học thêm gần nhất: ${morning.upcoming[0].date} ${morning.upcoming[0].time} · ${morning.upcoming[0].title}`:"Chưa có buổi học thêm sắp tới."}</p>
          </div>}
        </div>
        <div className="morning-col"><h3>Lịch học thêm sắp tới</h3>
          {morning.upcoming.length?morning.upcoming.map(i=><p key={i.id}>🕒 {i.date} {i.time} · {i.title}</p>):<p>Chưa có buổi học thêm sắp tới.</p>}
          <Button variant="ghost" onClick={()=>setKind("tutoring-session")}>Mở lịch học thêm</Button></div>
      </div>
      {kind==="month-end"&&<div className="morning-month"><h3>Tổng kết tháng {morning.monthEnd.month}</h3>
        <div><span>Phải thu</span><strong>{money(morning.monthEnd.due)}</strong></div>
        <div><span>Đã thu</span><strong>{money(morning.monthEnd.paid)}</strong></div>
        <div><span>Chi tiêu</span><strong>{money(morning.monthEnd.expenses)}</strong></div>
        <div><span>Buổi học thêm</span><strong>{morning.monthEnd.sessionsDone}/{morning.monthEnd.sessionsTotal}</strong></div>
        <div><span>Ghi bán trú</span><strong>{morning.monthEnd.healthLogs}</strong></div></div>}
      <div className="morning-log"><span>● Đang đồng bộ dữ liệu thật</span>
        {morning.log.map(i=><p key={i.id}>{String(i.updatedAt||"").slice(0,16).replace("T"," ")} · {i.title} · {STATUS_LABEL[i.status]||i.status}</p>)}</div>
    </div>}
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
    {!["morning","month-end"].includes(kind)&&<><div className="class-ops__panel">
      <h3>Thêm mục mới — {tab?.label}</h3>
      <div className="class-ops__form">
        <label className="class-ops__field is-wide"><span>Tiêu đề *</span>
          <Input placeholder="Ví dụ: Học phí tháng 1" value={form.title} onChange={set("title")} /></label>
        {!isParent&&<label className="class-ops__field"><span>Lớp</span>
          <Select value={form.classId} onChange={v=>{set("classId")(v);set("studentId")("");}} options={[
            {value:"",label:"— Chọn lớp —"},
            ...roster.classes.map(c=>({value:c.id,label:`${c.code} · ${c.name}${c.studentCount!=null?` (${c.studentCount} em)`:""}`}))]} /></label>}
        {!isParent&&<label className="class-ops__field"><span>Học sinh (nếu theo em)</span>
          <Select value={form.studentId} onChange={set("studentId")} options={[
            {value:"",label:form.classId?"— Cả lớp / không theo em —":"— Chọn lớp trước —"},
            ...roster.students.filter(x=>!form.classId||x.classId===form.classId)
              .map(x=>({value:x.id,label:`${x.name} (${x.classCode})`}))]} /></label>}
        {(kind==="fee"||kind==="expense")&&<label className="class-ops__field"><span>Số tiền (đ)</span>
          <Input placeholder="0" type="number" value={form.amount} onChange={set("amount")} /></label>}
        <label className="class-ops__field"><span>Ngày/giờ</span>
          <Input type="date" value={form.date} onChange={set("date")} /></label>
        {kind==="tutoring-session"&&<label className="class-ops__field"><span>Giờ học</span>
          <Input type="time" value={form.time} onChange={set("time")} /></label>}
        <label className="class-ops__field is-wide"><span>Ghi chú</span>
          <Input placeholder="QR chuyển khoản, dị ứng, hoá đơn..." value={form.note} onChange={set("note")} /></label>
      </div>
      <div className="class-ops__form-actions">
        <Button variant="primary" onClick={create} disabled={saving}>{saving?"Đang lưu...":"＋ Thêm mục"}</Button>
        {!isParent&&kind==="fee"&&<Button variant="ghost" onClick={bulkFee} disabled={saving}>Tạo học phí cho cả lớp</Button>}
      </div>
    </div>
    <div className="class-ops__toolbar">
      <Input variant="search" placeholder="Tìm theo tiêu đề/ghi chú..." value={search} onChange={setSearch} />
      <Select value={statusFilter} onChange={setStatusFilter} options={[
        {value:"all",label:"Tất cả trạng thái"},{value:"open",label:"Đang mở"},
        {value:"done",label:"Đã xong"},{value:"paid",label:"Đã thu"}]} />
      <Button variant="ghost" onClick={exportCsv} disabled={!visible.length}>⬇ Xuất CSV</Button>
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
            {studentName(i.studentId)&&<span>👤 {studentName(i.studentId)}</span>}
            {className(i.classId)&&<span>🏫 {className(i.classId)}</span>}
            {i.data?.date&&<span>📅 {i.data.date}{i.data?.time?` ${i.data.time}`:""}{kind==="fee"&&i.status!=="paid"&&overview&&i.data.date<overview.today?" · Quá hạn":""}</span>}
          </div>
          {i.data?.note&&<p className="class-ops__note">{i.data.note}</p>}
        </div>
        <div className="class-ops__card-actions">
          <Button variant="ghost" onClick={()=>toggle(i)}>
            {i.status==="done"||i.status==="paid"?"Mở lại":kind==="fee"?"Đánh dấu đã thu":"Đánh dấu xong"}</Button>
          {!isParent&&kind==="fee"&&i.status!=="paid"&&i.studentId&&<Button variant="ghost" onClick={()=>remind(i)}>Nhắc phụ huynh</Button>}
          <Button variant="danger" onClick={()=>remove(i)}>Xoá</Button>
        </div></li>))}</ul>}</>}
  </section>);
}

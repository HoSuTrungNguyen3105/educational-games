import { useCallback, useEffect, useMemo, useState } from "react";
import { Backpack, RefreshCw, Save } from "lucide-react";
import { gardenService } from "../../services/api.js";
import { Button, Input, Select } from "../../components/ui";
import { INVENTORY_CATEGORIES, RARITY_LABEL } from "../../lib/inventoryCatalog.js";

export default function InventoryCatalogAdmin({ showToast }) {
  const [items,setItems]=useState(null); const [draft,setDraft]=useState({}); const [q,setQ]=useState(""); const [cat,setCat]=useState("all"); const [busy,setBusy]=useState(null); const [error,setError]=useState(null);
  const load=useCallback(async()=>{setError(null);try{const r=await gardenService.getCatalog();const list=r?.catalog||[];setItems(list);setDraft(Object.fromEntries(list.map(i=>[i.id,{price:i.price,active:i.active!==false}] )));}catch(e){setError(e?.message||"Không tải được catalog");setItems([]);}},[]);
  useEffect(()=>{load();},[load]);
  const shown=useMemo(()=>(items||[]).filter(i=>(cat==="all"||i.category===cat)&&(!q||`${i.name} ${i.id}`.toLowerCase().includes(q.toLowerCase()))),[items,cat,q]);
  async function save(item){setBusy(item.id);try{const r=await gardenService.updateCatalogItem(item.id,draft[item.id]);setItems(list=>list.map(i=>i.id===item.id?r.item:i));showToast?.(`Đã lưu ${item.name}`,"success");}catch(e){showToast?.(e?.message||"Lưu thất bại","error");}finally{setBusy(null);}}
  return <div className="inventory-catalog-admin">
    <header className="inventory-catalog-admin__header"><div><h1 className="inventory-catalog-admin__title"><Backpack className="inventory-catalog-admin__title-icon"/> Catalog Kho đồ</h1><p className="inventory-catalog-admin__subtitle">Chỉnh giá xu và bật/tắt bán phụ kiện. Học sinh đã sở hữu vẫn dùng được vật phẩm đã tắt bán.</p></div>
    <Button variant="ghost" onClick={load}><RefreshCw className="inventory-catalog-admin__button-icon"/> Tải lại</Button></header>
    <div className="inventory-catalog-admin__toolbar"><Input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm phụ kiện..." className="inventory-catalog-admin__field"/>
    <Select value={cat} onChange={e=>setCat(e.target.value)} className="inventory-catalog-admin__field" options={INVENTORY_CATEGORIES.map(c=>({value:c.id,label:c.label}))}/></div>
    {error&&<p className="inventory-catalog-admin__error">{error}</p>}
    {items===null?<p className="inventory-catalog-admin__muted">Đang tải catalog...</p>:<div className="inventory-catalog-admin__grid">{shown.map(item=>{const d=draft[item.id]||{price:item.price,active:true};const dirty=Number(d.price)!==item.price||d.active!==(item.active!==false);
      return <article key={item.id} className="inventory-catalog-admin__card"><div className="inventory-catalog-admin__card-head"><span className="inventory-catalog-admin__swatch" style={{background:item.tone}}/><div><h2 className="inventory-catalog-admin__name">{item.name}</h2><p className="inventory-catalog-admin__meta">{item.id} · {RARITY_LABEL[item.rarity]||item.rarity}</p></div></div>
      <p className="inventory-catalog-admin__desc">{item.desc}</p>
      <label className="inventory-catalog-admin__label">Giá xu<Input type="number" min="0" value={d.price} onChange={e=>setDraft(x=>({...x,[item.id]:{...d,price:e.target.value}}))} className="inventory-catalog-admin__field"/></label>
      <label className="inventory-catalog-admin__toggle"><Input type="checkbox" checked={d.active} onChange={e=>setDraft(x=>({...x,[item.id]:{...d,active:e.target.checked}}))}/> Đang bán trong Kho đồ</label>
      <Button disabled={!dirty||busy===item.id} onClick={()=>save(item)}><Save className="inventory-catalog-admin__button-icon"/> {busy===item.id?"Đang lưu...":"Lưu"}</Button>
      </article>;})}</div>}
  </div>;
}

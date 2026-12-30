import { useEffect, useMemo, useState, useCallback } from "react";
import { Backpack, Coins, Droplets, Package, Search, Shield, ShipWheel, Sparkles } from "lucide-react";
import { gardenService, walletService } from "../../services/api.js";
import { PrimaryButton, Loader, ErrorState } from "../../components/ui";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";
import { INVENTORY_CATEGORIES, INVENTORY_ITEMS, RARITY_LABEL } from "../../lib/inventoryCatalog.js";
import ItemArt from "../../components/garden/InventoryItemArt.jsx";

const noAccent = (s="") => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
export default function InventoryPage({ userAuth, onBack }) {
  const [data,setData]=useState(null); const [coins,setCoins]=useState(0); const [error,setError]=useState(null);
  const [busy,setBusy]=useState(null); const [toast,setToast]=useState(null);
  const [tab,setTab]=useState("owned"); const [cat,setCat]=useState("all"); const [q,setQ]=useState(""); const [sort,setSort]=useState("owned");
  const load=useCallback(async()=>{ setError(null); try{
    const [inv,wallet]=await Promise.all([gardenService.getInventory(),walletService.get()]);
    setData(inv?.inventory?inv:{inventory:inv||{},catalog:INVENTORY_ITEMS}); setCoins(wallet?.coins||0);
  }catch(e){ setError(e?.message||"Không tải được kho đồ"); setData(null);} },[]);
  useEffect(()=>{load();},[load]);
  const catalog=data?.catalog?.length?data.catalog:INVENTORY_ITEMS;
  const inventory=data?.inventory||{};
  const items=useMemo(()=>{ let list=catalog.filter(i=>i.active!==false||(inventory[i.id]||0)>0);
    if(tab==="owned") list=list.filter(i=>(inventory[i.id]||0)>0);
    if(cat!=="all") list=list.filter(i=>i.category===cat);
    if(q.trim()) list=list.filter(i=>noAccent(`${i.name} ${i.desc}`).includes(noAccent(q)));
    return [...list].sort((a,b)=> sort==="priceAsc"?a.price-b.price:sort==="priceDesc"?b.price-a.price:sort==="name"?a.name.localeCompare(b.name,"vi"):((inventory[b.id]||0)-(inventory[a.id]||0))||a.price-b.price);
  },[catalog,inventory,tab,cat,q,sort]);
  const ownedCount=catalog.filter(i=>(inventory[i.id]||0)>0).length;
  const totalQty=catalog.reduce((s,i)=>s+(inventory[i.id]||0),0);
  async function act(kind,item){ if(busy)return; setBusy(`${kind}:${item.id}`); setToast(null);
    try{ const res=kind==="use"?await gardenService.useItem(item.id):await gardenService.buyItem(item.id);
      setData(d=>({...d,inventory:res.inventory||d.inventory,bonusSpins:res.bonusSpins??d.bonusSpins,streakShields:res.streakShields??d.streakShields,waterDrops:res.waterDrops??d.waterDrops,seeds:res.seeds??d.seeds}));
      if(res.coins!==undefined)setCoins(res.coins); if(res.wallet?.coins!==undefined)setCoins(res.wallet.coins);
      setToast({type:"success",msg:res.message||(kind==="buy"?`Đã mua ${item.name}, vào Kho của em để dùng!`:`Đã dùng ${item.name}!`)});
      if(kind==="buy")setTab("owned");
    }catch(e){setToast({type:"error",msg:e?.message||"Thao tác thất bại"});} finally{setBusy(null);} }
  if(!userAuth?.user) return <div className="flex-1 flex items-center justify-center px-6 py-10"><div className="text-center"><Backpack className="mx-auto mb-4 h-14 w-14 text-emerald-600"/><h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2><PrimaryButton onClick={onBack}>Về trang chủ</PrimaryButton></div></div>;
  return <StudentPageLayout widthClass="max-w-6xl">
    <StudentPageHeader title="Kho đồ" subtitle="Phụ kiện vườn, học tập, thú cưng và phần thưởng đặc biệt" onBack={onBack} actions={<div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-extrabold text-amber-700"><Coins className="h-4 w-4"/>{coins.toLocaleString("vi-VN")} xu</div>}/>
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[[Package,`${ownedCount} loại · ${totalQty} món`,"Đang sở hữu"],[Droplets,`${data?.waterDrops??0}/50`,"Giọt nước"],[Shield,`${data?.streakShields||0} khiên`,"Giữ chuỗi điểm danh"],[ShipWheel,`${data?.bonusSpins||0} lượt`,"Quay thêm"]].map(([Icon,v,l])=><div key={l} className="rounded-3xl border border-emerald-100 bg-white/90 p-4 shadow-sm"><Icon className="mb-2 h-6 w-6 text-emerald-600"/><p className="font-display text-lg text-ink">{v}</p><p className="text-xs font-bold text-stone-500">{l}</p></div>)}
    </div>
    {toast&&<div className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-bold ${toast.type==="success"?"border-emerald-200 bg-emerald-50 text-emerald-700":"border-rose-200 bg-rose-50 text-rose-700"}`}>{toast.msg}</div>}
    <div className="mb-4 flex flex-wrap gap-2">
      {[["owned","Kho của em"],["shop","Cửa hàng phụ kiện"]].map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={`rounded-full px-4 py-2 text-sm font-extrabold transition ${tab===k?"bg-emerald-600 text-white shadow":"bg-white text-stone-600 border border-stone-200"}`}>{l}</button>)}
      <label className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm phụ kiện..." className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none focus:border-emerald-400"/></label>
      <select value={sort} onChange={e=>setSort(e.target.value)} className="rounded-full border border-stone-200 bg-white px-3 py-2.5 text-sm font-bold"><option value="owned">Nhiều nhất</option><option value="priceAsc">Giá thấp → cao</option><option value="priceDesc">Giá cao → thấp</option><option value="name">Tên A–Z</option></select>
    </div>
    <div className="mb-5 flex gap-2 overflow-x-auto pb-1">{INVENTORY_CATEGORIES.map(c=><button key={c.id} onClick={()=>setCat(c.id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${cat===c.id?"bg-ink text-white":"bg-white text-stone-600 border border-stone-200"}`}>{c.label}</button>)}</div>
    {error?<ErrorState title="Không tải được kho đồ" subtitle={error} onRetry={load}/>:data===null?<div className="flex justify-center py-10"><Loader label="Đang tải kho đồ..."/></div>:items.length===0?<div className="rounded-3xl bg-white py-12 text-center"><Package className="mx-auto mb-3 h-14 w-14 text-stone-300"/><h2 className="font-display text-lg text-ink">{tab==="owned"?"Chưa có phụ kiện ở mục này":"Không tìm thấy phụ kiện"}</h2><p className="mt-1 text-sm text-stone-500">Sang Cửa hàng phụ kiện để mua bằng xu nhé.</p>{tab==="owned"&&<button onClick={()=>setTab("shop")} className="mt-4 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-extrabold text-white">Xem cửa hàng</button>}</div>:
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map(item=>{const qty=inventory[item.id]||0;const useBusy=busy===`use:${item.id}`;const buyBusy=busy===`buy:${item.id}`;
      return <article key={item.id} className="group relative flex flex-col overflow-hidden rounded-[1.6rem] border border-white bg-white p-4 text-center shadow-[0_10px_30px_rgba(60,45,20,.08)] transition hover:-translate-y-1 hover:shadow-xl">
        <span className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${item.rarity==="epic"?"bg-purple-100 text-purple-700":item.rarity==="rare"?"bg-amber-100 text-amber-700":"bg-emerald-100 text-emerald-700"}`}>{RARITY_LABEL[item.rarity]||item.rarity}</span>
        {qty>0&&<span className="absolute right-3 top-3 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-black text-white">x{qty}</span>}
        <div className="mx-auto mt-5 flex h-28 w-28 items-center justify-center rounded-[2rem] transition group-hover:scale-105" style={{background:`radial-gradient(circle at 35% 25%, #fff 0, ${item.tone}22 55%, ${item.tone}33 100%)`}}><ItemArt item={item}/></div>
        <h3 className="mt-3 font-display text-[15px] leading-snug text-ink">{item.name}</h3><p className="mt-1 flex-1 text-xs leading-relaxed text-stone-500">{item.desc}</p>
        <p className="mt-3 inline-flex items-center justify-center gap-1 text-sm font-black text-amber-700"><Coins className="h-4 w-4"/>{item.price.toLocaleString("vi-VN")} xu</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button disabled={!qty||!!busy} onClick={()=>act("use",item)} className="rounded-full bg-gradient-to-r from-emerald-500 to-green-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-35">{useBusy?"Đang dùng...":"Dùng"}</button>
          <button disabled={!!busy||coins<item.price||item.active===false} onClick={()=>act("buy",item)} className="rounded-full bg-amber-400 px-3 py-2 text-xs font-extrabold text-amber-950 disabled:opacity-35">{buyBusy?"Đang mua...":coins<item.price?"Thiếu xu":"Mua thêm"}</button>
        </div>
      </article>;})}</div>}
    <p className="mt-5 flex items-center gap-2 text-xs font-bold text-stone-500"><Sparkles className="h-4 w-4 text-amber-500"/> Dùng phụ kiện sẽ áp hiệu ứng thật ngay: thúc cây, nhận nước/hạt/XP/sao, thêm lượt quay hoặc chăm thú cưng.</p>
  </StudentPageLayout>;
}

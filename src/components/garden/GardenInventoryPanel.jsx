import { useMemo, useState } from "react";
import { Backpack, Coins, Package, Shield } from "lucide-react";
import ItemArt from "./InventoryItemArt.jsx";
import { RARITY_LABEL } from "../../lib/inventoryCatalog.js";

// Kho vật phẩm ngay trong Khu vườn: mua bằng xu, dùng lên ô cây đã chọn.
// Dùng chung catalog/API Kho đồ (gardenService buy/use), không logic riêng.
export default function GardenInventoryPanel({ catalog = [], inventory = {}, coins = 0, slots = [], typeById = {}, busy, onBuy, onUse }) {
  const growing = slots.filter((s) => s.plant && !s.plant.isReady);
  const planted = slots.filter((s) => s.plant);
  const [target, setTarget] = useState(null);
  const [tab, setTab] = useState("owned");
  const targetSlot = growing.find((s) => s.index === target) || growing[0] || null;
  const protectSlot = planted.find((s) => s.index === target) || planted[0] || null;

  const items = useMemo(() => {
    const list = catalog.filter((i) => i.category === "garden" || i.effect?.type === "seeds");
    const shown = tab === "owned" ? list.filter((i) => (inventory[i.id] || 0) > 0) : list;
    return [...shown].sort((a, b) => (inventory[b.id] || 0) - (inventory[a.id] || 0) || a.price - b.price);
  }, [catalog, inventory, tab]);

  const needsTarget = (item) => ["boost", "lens", "protect"].includes(item.effect?.type);
  const slotFor = (item) => (item.effect?.type === "protect" ? protectSlot : targetSlot);

  return (
    <section className="note-card p-4 sm:p-5 mt-5" aria-label="Kho vật phẩm khu vườn">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-base text-ink inline-flex items-center gap-2">
          <Backpack className="w-5 h-5 text-emerald-600" /> Kho vật phẩm
        </h3>
        <div className="flex gap-2">
          {[["owned", "Kho của em"], ["shop", "Cửa hàng"]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${tab === k ? "bg-emerald-600 text-white" : "bg-white border border-stone-200 text-stone-600"}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-xs font-bold text-[#8A7C63]">Dùng lên cây:</span>
        {planted.length === 0 ? (
          <span className="text-xs text-[#8A7C63]">Chưa có cây nào — quay hạt giống trồng cây trước nhé. Vật phẩm nước/hạt vẫn dùng được.</span>
        ) : planted.map((s) => {
          const active = (targetSlot?.index ?? protectSlot?.index) === s.index || target === s.index;
          return (
            <button key={s.index} onClick={() => setTarget(s.index)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${active ? "bg-emerald-600 text-white" : "bg-emerald-50 border border-emerald-200 text-emerald-700"}`}>
              Ô {s.index + 1} · {typeById[s.plant.plantType]?.name || s.plant.plantType}{s.plant.isReady ? " (chín)" : ` ${s.plant.progress ?? 0}%`}
              {s.plant.protectedUntil && new Date(s.plant.protectedUntil) > new Date() ? " 🛡️" : ""}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="text-center py-8">
          <Package className="mx-auto mb-2 h-12 w-12 text-stone-300" />
          <p className="text-sm font-bold text-ink">{tab === "owned" ? "Kho vườn đang trống" : "Chưa có vật phẩm nào"}</p>
          <p className="text-xs text-[#8A7C63] mt-1">Sang Cửa hàng mua phân bón, bình tưới, nước, khiên bảo vệ cây bằng xu nhé.</p>
          {tab === "owned" && <button onClick={() => setTab("shop")} className="mt-3 rounded-full bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white">Xem cửa hàng</button>}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((item) => {
            const qty = inventory[item.id] || 0;
            const slot = slotFor(item);
            const useDisabled = busy || qty <= 0 || (needsTarget(item) && !slot);
            return (
              <article key={item.id} className="relative flex flex-col rounded-3xl border border-emerald-100 bg-white p-3 text-center">
                <span className={`absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${item.rarity === "epic" ? "bg-purple-100 text-purple-700" : item.rarity === "rare" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{RARITY_LABEL[item.rarity] || item.rarity}</span>
                {qty > 0 && <span className="absolute right-2.5 top-2.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-black text-white">x{qty}</span>}
                <div className="mx-auto mt-4 flex h-20 w-20 items-center justify-center rounded-3xl" style={{ background: `radial-gradient(circle at 35% 25%, #fff 0, ${item.tone}22 55%, ${item.tone}33 100%)` }}>
                  <ItemArt item={item} />
                </div>
                <h4 className="mt-2 text-sm font-bold text-ink leading-snug">{item.name}</h4>
                <p className="mt-1 flex-1 text-[11px] leading-relaxed text-[#8A7C63]">{item.desc}</p>
                <p className="mt-2 inline-flex items-center justify-center gap-1 text-sm font-black text-amber-700"><Coins className="h-4 w-4" />{item.price.toLocaleString("vi-VN")} xu</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button disabled={useDisabled} onClick={() => onUse(item, needsTarget(item) ? slot?.index : undefined)} title={needsTarget(item) && !slot ? "Chưa có cây đang lớn để dùng" : needsTarget(item) ? `Dùng lên ô ${slot.index + 1}` : "Dùng ngay"} className="inline-flex items-center justify-center gap-1 rounded-full bg-emerald-500 px-2 py-2 text-xs font-extrabold text-white disabled:opacity-35">
                    {item.effect?.type === "protect" && <Shield className="h-3.5 w-3.5" />}Dùng{needsTarget(item) && slot ? ` ô ${slot.index + 1}` : ""}
                  </button>
                  <button disabled={busy || coins < item.price || item.active === false} onClick={() => onBuy(item)} className="rounded-full bg-amber-400 px-2 py-2 text-xs font-extrabold text-amber-950 disabled:opacity-35">
                    {coins < item.price ? "Thiếu xu" : qty > 0 ? "Mua thêm" : "Mua"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="mt-3 text-[11px] text-[#8A7C63]">Phân bón/bình tưới/khiên dùng lên đúng ô cây đã chọn ở trên. Túi nước/mây mưa cộng giọt nước, giỏ hạt nhận hạt giống.</p>
    </section>
  );
}

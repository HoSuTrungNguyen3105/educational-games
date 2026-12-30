import { useCallback, useEffect, useState } from "react";
import { Sprout, Droplets, Coins, RefreshCw, Trash2, Wheat, X, Plus } from "lucide-react";
import { gardenService, walletService } from "../../services/api.js";
import { Loader, PrimaryButton, ConfirmModal } from "../../components/ui";
import PlantIcon from "../../components/garden/PlantIcon.jsx";
import SeedWheel, { wheelSegments } from "../../components/garden/SeedWheel.jsx";
import GardenInventoryPanel from "../../components/garden/GardenInventoryPanel.jsx";
import { useConfirm } from "../../hooks/useConfirm.js";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";

// Thời gian lớn của cây (ms) → chữ thân thiện cho bé: "5 phút", "1 giờ 30 phút".
function formatGrowth(ms) {
  const min = Math.round((Number(ms) || 0) / 60000);
  if (min < 1) return "dưới 1 phút";
  if (min < 60) return `${min} phút`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}

function Stat({ icon: Icon, className, children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>
      <Icon className="w-3.5 h-3.5" /> {children}
    </span>
  );
}

export default function GardenPage({ userAuth, onBack, embedded = false }) {
  const [garden, setGarden] = useState(null);
  const [plantTypes, setPlantTypes] = useState([]);
  const [coins, setCoins] = useState(0);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [plantingSlot, setPlantingSlot] = useState(null);
  const [toast, setToast] = useState(null);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);
  const [invCatalog, setInvCatalog] = useState([]);
  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(async () => {
    try {
      const [g, typesRes, wallet, inv] = await Promise.all([
        gardenService.get(),
        gardenService.getPlantTypes().catch(() => null),
        walletService.get().catch(() => null),
        gardenService.getInventory().catch(() => null),
      ]);
      if (inv?.catalog) setInvCatalog(inv.catalog);
      setGarden(g || { slots: [], inventory: {}, waterDrops: 0 });
      const list = typesRes?.types || (Array.isArray(typesRes) ? typesRes : []);
      setPlantTypes(list);
      if (wallet) setCoins(wallet.coins || 0);
      setError(null);
    } catch (e) {
      setError(e?.message || "Không tải được khu vườn");
      setGarden((prev) => prev ?? { slots: [], inventory: {}, waterDrops: 0 });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="text-center anim-pop">
          <Sprout className="mx-auto mb-2 w-12 h-12 text-emerald-500" />
          <h2 className="font-display text-xl text-ink mb-1">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-3">Bạn cần đăng nhập để xem khu vườn của mình</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  const typeById = Object.fromEntries(plantTypes.map((t) => [t.id, t]));
  const slots = garden?.slots || [];
  const waterDrops = garden?.waterDrops ?? 0;
  const readyCount = slots.filter((s) => s.plant?.isReady).length;
  const plantedCount = slots.filter((s) => s.plant).length;

  const runAction = async (fn, successMsg) => {
    if (busy) return;
    setBusy(true);
    setToast(null);
    try {
      const res = await fn();
      if (successMsg) {
        setToast({ type: "success", msg: typeof successMsg === "function" ? successMsg(res) : successMsg });
      }
      await load();
    } catch (e) {
      setToast({ type: "error", msg: e?.message || "Có lỗi xảy ra, thử lại sau nhé" });
    } finally {
      setBusy(false);
    }
  };

  // Quay vòng hạt giống cho ô đất đang chọn: server random theo % admin
  // set, đủ xu trừ giá + trồng ngay, thiếu xu mất cây trúng không trừ tiền.
  const handleSpin = async () => {
    if (spinning || busy || plantingSlot === null) return;
    setSpinning(true); setSpinResult(null); setToast(null);
    let res;
    try {
      const requestId = `spin_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      res = await gardenService.spinPlant(plantingSlot, requestId);
    } catch (e) {
      setToast({ type: "error", msg: e?.message || "Quay không được, thử lại nhé" });
      setSpinning(false);
      return;
    }
    const seg = wheelSegments(plantTypes).find((x) => x.type.id === res?.plantType?.id);
    const center = seg ? seg.center : 0;
    setWheelRotation((prev) => prev + 5 * 360 + ((360 - center - (prev % 360)) % 360 + 360) % 360);
    setTimeout(async () => {
      setSpinResult(res);
      setToast({ type: res.planted ? "success" : "error", msg: res.message });
      setSpinning(false);
      await load();
      if (res.planted) setPlantingSlot(null);
    }, 4100);
  };

  const handleWater = (slot) =>
    runAction(() => gardenService.water(slot.index), "Đã tưới nước cho cây!");

  const handleHarvest = (slot) =>
    runAction(
      () => gardenService.harvest(slot.index),
      (res) => `Thu hoạch thành công! +${res?.coinReward ?? 0} xu`,
    );

  const handleRemove = (slot) => {
    const type = typeById[slot.plant?.plantType];
    askConfirm({
      title: "Nhổ bỏ cây",
      message: `Nhổ bỏ cây "${type?.name || "này"}" ở ô ${slot.index + 1}? Cây sẽ mất và không được hoàn xu.`,
      confirmLabel: "Nhổ bỏ",
      onConfirm: () => runAction(() => gardenService.remove(slot.index), "Đã nhổ bỏ cây."),
    });
  };

  const mainBtn =
    "flex-1 inline-flex items-center justify-center gap-1 rounded-lg text-white text-xs font-bold py-1.5 transition disabled:opacity-50";

  const handleBuyItem = (item) =>
    runAction(() => gardenService.buyItem(item.id), `Đã mua ${item.name}! Vào Kho của em để dùng.`);
  const handleUseItem = (item, slotIndex) =>
    runAction(() => gardenService.useItem(item.id, slotIndex), (res) => res?.message || `Đã dùng ${item.name}!`);

  return (
    <StudentPageLayout embedded={embedded} widthClass="max-w-6xl">
      {!embedded && (
        <StudentPageHeader title="Khu vườn" subtitle="Trồng cây, tưới nước và thu hoạch xu thưởng!" onBack={onBack} className="mb-2" />
      )}

      {/* Thanh thông tin gọn */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-100 to-lime-50 px-2.5 py-2">
        <p className="mr-auto text-sm font-bold text-emerald-800">
          {readyCount > 0 ? `🌾 ${readyCount} cây thu hoạch được!` : `🌱 Đang trồng ${plantedCount}/${slots.length} ô`}
        </p>
        <Stat icon={Droplets} className="bg-white text-sky-700">{waterDrops}</Stat>
        <Stat icon={Coins} className="bg-white text-amber-700">{coins.toLocaleString()} xu</Stat>
        <button onClick={load} className="rounded-full bg-white p-1.5 text-emerald-700 hover:bg-emerald-50 transition" title="Tải lại tiến độ cây" aria-label="Làm mới">
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {toast && (
        <div
          className={`mb-2 px-3 py-2 rounded-xl text-sm font-semibold text-center anim-pop cursor-pointer ${
            toast.type === "success" ? "bg-teal/10 text-teal" : "bg-ticket/10 text-ticket"
          }`}
          onClick={() => setToast(null)}
        >
          {toast.msg}
        </div>
      )}

      {error && (
        <div className="mb-2 px-3 py-2 rounded-xl text-sm font-semibold text-center bg-ticket/10 text-ticket">{error}</div>
      )}

      {/* Vòng quay: máy tính chia 2 cột, điện thoại xếp dọc */}
      {plantingSlot !== null && (
        <div className="mb-2 rounded-2xl border border-emerald-200 bg-white p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display text-base text-ink">🎡 Vòng quay hạt giống · ô {plantingSlot + 1}</h3>
            <button onClick={() => !spinning && setPlantingSlot(null)} disabled={spinning} className="text-slate-400 hover:text-ink disabled:opacity-40" aria-label="Đóng">
              <X className="w-5 h-5" />
            </button>
          </div>
          {plantTypes.length === 0 ? (
            <p className="text-sm text-[#8A7C63]">Chưa có loại cây nào để quay. Thầy cô thêm loại cây ở trang quản trị nhé!</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex flex-col items-center gap-2">
                <SeedWheel types={plantTypes} rotation={wheelRotation} spinning={spinning} />
                <button
                  onClick={handleSpin}
                  disabled={spinning || busy}
                  className="rounded-full bg-emerald-500 text-white font-extrabold px-8 py-2.5 shadow hover:bg-emerald-600 transition disabled:opacity-50"
                >
                  {spinning ? "Đang quay…" : "🎡 Quay ngay"}
                </button>
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs text-[#8A7C63]">
                  Quay trúng cây nào, đủ xu thì mua và trồng ngay cây đó vào ô {plantingSlot + 1}.
                  Không đủ xu thì cây trúng bị mất, không trừ xu nào. Tỉ lệ % do thầy cô cài đặt.
                </p>
                {spinResult && !spinning && (
                  <div className={`flex items-center gap-2 rounded-xl p-2 ${spinResult.planted ? "bg-emerald-50" : "bg-rose-50"}`}>
                    <PlantIcon icon={spinResult.plantType?.icon || spinResult.plantType?.id} palette={spinResult.plantType?.palette} size={36} />
                    <div className="text-xs">
                      <p className="font-bold text-ink">{spinResult.planted ? "Đã trồng" : "Mất cây trúng"}: {spinResult.plantType?.name}</p>
                      <p className="text-[#8A7C63]">{spinResult.message}</p>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5 md:max-h-72 md:overflow-y-auto">
                  {plantTypes.map((t) => (
                    <div key={t.id} className="flex items-center gap-1.5 rounded-lg bg-emerald-50 p-1.5">
                      <PlantIcon icon={t.icon || t.id} palette={t.palette} size={28} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-ink truncate">{t.name}</span>
                        <span className="block text-[11px] leading-tight text-[#8A7C63]">{t.spinChancePercent ?? 0}% · {t.seedPrice ?? 0} xu · {formatGrowth(t.growthTime)}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lưới ô đất */}
      {garden === null ? (
        <Loader label="Đang tải khu vườn..." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {slots.map((slot) => {
            if (!slot.plant) {
              return (
                <button
                  key={slot.index}
                  onClick={() => setPlantingSlot(slot.index)}
                  disabled={busy || spinning}
                  className={`flex min-h-[132px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50 ${
                    plantingSlot === slot.index ? "border-emerald-500 bg-emerald-50" : "border-emerald-200"
                  }`}
                >
                  <Plus className="w-7 h-7" />
                  <span className="text-sm font-bold">Trồng cây</span>
                  <span className="text-[11px] text-[#8A7C63]">Ô {slot.index + 1}</span>
                </button>
              );
            }
            const type = typeById[slot.plant.plantType];
            const ready = slot.plant.isReady;
            const progress = Math.max(0, Math.min(100, slot.plant.progress ?? 0));
            return (
              <div
                key={slot.index}
                className={`flex min-h-[132px] flex-col rounded-2xl border p-2 ${ready ? "border-emerald-400 bg-emerald-50" : "border-ink/10 bg-white"}`}
              >
                <div className="flex items-center gap-2">
                  <PlantIcon icon={type?.icon || type?.id} palette={type?.palette} size={44} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">{type?.name || slot.plant.plantType}</p>
                    <p className={`text-[11px] font-bold ${ready ? "text-emerald-600" : "text-amber-600"}`}>
                      {ready ? "Thu hoạch được!" : `Đang lớn · ${progress}%`}
                    </p>
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/5">
                  <div className="h-full rounded-full bg-emerald-400 transition-all duration-700" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-[#8A7C63]">
                  💧 {slot.plant.waterCount ?? 0} lần{type ? ` · +${type.harvestCoin ?? 0} xu` : ""}
                  {slot.plant.protectedUntil && new Date(slot.plant.protectedUntil) > new Date() ? " · 🛡️ Đang bảo vệ" : ""}
                </p>
                <div className="mt-auto flex gap-1 pt-1.5">
                  {ready ? (
                    <button onClick={() => handleHarvest(slot)} disabled={busy} className={`${mainBtn} bg-emerald-500 hover:bg-emerald-600`}>
                      <Wheat className="w-3.5 h-3.5" /> Thu hoạch
                    </button>
                  ) : (
                    <button
                      onClick={() => handleWater(slot)}
                      disabled={busy || waterDrops <= 0}
                      className={`${mainBtn} bg-sky-500 hover:bg-sky-600`}
                      title={waterDrops <= 0 ? "Hết giọt nước — chờ hồi lại nhé" : "Tưới nước cho cây"}
                    >
                      <Droplets className="w-3.5 h-3.5" /> Tưới nước
                    </button>
                  )}
                  <button
                    onClick={() => handleRemove(slot)}
                    disabled={busy}
                    className="rounded-lg px-2 text-rose-400 hover:bg-rose-50 hover:text-rose-600 transition disabled:opacity-50"
                    title="Nhổ bỏ cây"
                    aria-label={`Nhổ bỏ cây ở ô ${slot.index + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <GardenInventoryPanel catalog={invCatalog} inventory={garden?.inventory || {}} coins={coins} slots={slots} typeById={typeById} busy={busy} onBuy={handleBuyItem} onUse={handleUseItem} />

      <p className="mt-2 text-center text-[11px] text-[#8A7C63]">
        Cây lớn dần theo thời gian · giọt nước tự hồi sau mỗi 5 phút (tối đa 50 giọt).
      </p>

      <ConfirmModal {...confirmProps} />
    </StudentPageLayout>
  );
}
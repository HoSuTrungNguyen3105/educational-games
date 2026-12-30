import { useCallback, useEffect, useState } from "react";
import { Sprout, Droplets, Coins, RefreshCw, Trash2, Wheat, X } from "lucide-react";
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
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center anim-pop">
          <div className="mb-4 flex justify-center text-emerald-500"><Sprout className="w-14 h-14" /></div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bạn cần đăng nhập để xem khu vườn của mình</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  const typeById = Object.fromEntries(plantTypes.map((t) => [t.id, t]));
  const slots = garden?.slots || [];
  const waterDrops = garden?.waterDrops ?? 0;
  const readyCount = slots.filter((s) => s.plant?.isReady).length;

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

  const handleBuyItem = (item) =>
    runAction(() => gardenService.buyItem(item.id), `Đã mua ${item.name}! Vào Kho của em để dùng.`);
  const handleUseItem = (item, slotIndex) =>
    runAction(() => gardenService.useItem(item.id, slotIndex), (res) => res?.message || `Đã dùng ${item.name}!`);

  return (
    <StudentPageLayout embedded={embedded} widthClass="max-w-6xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {!embedded ? (
          <StudentPageHeader title="Khu vườn" subtitle="Trồng cây, tưới nước và thu hoạch xu thưởng!" onBack={onBack} className="mb-0 flex-1" />
        ) : (
          <p className="text-sm font-semibold text-[#8A7C63]">
            {readyCount > 0 ? `🌾 ${readyCount} cây thu hoạch được!` : "Trồng cây · tưới nước · thu hoạch xu"}
          </p>
        )}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-200 text-sky-700 text-sm font-bold px-3 py-1.5 rounded-full">
            <Droplets className="w-4 h-4" /> {waterDrops} giọt nước
          </span>
          <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-sm font-bold px-3 py-1.5 rounded-full">
            <Coins className="w-4 h-4" /> {coins.toLocaleString()} xu
          </span>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 bg-white border border-ink/10 text-sm font-semibold px-3 py-1.5 rounded-full hover:bg-paper2 transition"
            title="Tải lại tiến độ cây"
          >
            <RefreshCw className="w-4 h-4" /> Làm mới
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`mb-4 px-4 py-3 rounded-2xl text-sm font-semibold text-center anim-pop ${
            toast.type === "success"
              ? "bg-teal/10 text-teal border border-teal/20"
              : "bg-ticket/10 text-ticket border border-ticket/20"
          }`}
          onClick={() => setToast(null)}
        >
          {toast.msg}
        </div>
      )}

      {error && (
        <div className="mb-4 px-4 py-3 rounded-2xl text-sm font-semibold text-center bg-ticket/10 text-ticket border border-ticket/20">
          {error}
        </div>
      )}

      {/* Vòng quay hạt giống khi bấm vào ô trống */}
      {plantingSlot !== null && (
        <div className="note-card p-4 sm:p-5 mb-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base text-ink">🎡 Vòng quay hạt giống — ô {plantingSlot + 1}</h3>
            <button onClick={() => !spinning && setPlantingSlot(null)} disabled={spinning} className="text-slate-400 hover:text-ink disabled:opacity-40" aria-label="Đóng">
              <X className="w-5 h-5" />
            </button>
          </div>
          {plantTypes.length === 0 ? (
            <p className="text-sm text-[#8A7C63]">Chưa có loại cây nào để quay. Thầy cô thêm loại cây ở trang quản trị nhé!</p>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <SeedWheel types={plantTypes} rotation={wheelRotation} spinning={spinning} />
              <p className="text-sm text-[#8A7C63] text-center max-w-md">
                Quay trúng cây nào, đủ xu thì mua và trồng ngay cây đó vào ô {plantingSlot + 1}.
                Không đủ xu thì cây trúng bị mất, không trừ xu nào. Tỉ lệ % do thầy cô cài đặt.
              </p>
              <button
                onClick={handleSpin}
                disabled={spinning || busy}
                className="rounded-full bg-emerald-500 text-white font-extrabold px-8 py-3 text-base shadow hover:bg-emerald-600 transition disabled:opacity-50"
              >
                {spinning ? "Đang quay…" : "🎡 Quay ngay"}
              </button>
              {spinResult && !spinning && (
                <div className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${spinResult.planted ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}>
                  <PlantIcon icon={spinResult.plantType?.icon || spinResult.plantType?.id} palette={spinResult.plantType?.palette} size={44} />
                  <div className="text-sm">
                    <p className="font-bold text-ink">{spinResult.planted ? "Đã trồng" : "Mất cây trúng"}: {spinResult.plantType?.name}</p>
                    <p className="text-[#8A7C63]">{spinResult.message}</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full">
                {plantTypes.map((t) => (
                  <div key={t.id} className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/50 px-2.5 py-2">
                    <PlantIcon icon={t.icon || t.id} palette={t.palette} size={30} className="shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs font-bold text-ink truncate">{t.name}</span>
                      <span className="block text-[11px] text-[#8A7C63]">{t.spinChancePercent ?? 0}% · {t.seedPrice ?? 0} xu · lớn {formatGrowth(t.growthTime)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#8A7C63]">Xu của bé: {coins.toLocaleString()} xu</p>
            </div>
          )}
        </div>
      )}

      {/* Lưới ô đất */}
      {garden === null ? (
        <Loader label="Đang tải khu vườn..." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {slots.map((slot) => {
            if (!slot.plant) {
              return (
                <div
                  key={slot.index}
                  className="rounded-3xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-3 flex flex-col items-center justify-center text-center min-h-[140px]"
                >
                  <Sprout className="w-8 h-8 text-emerald-300 mb-2" />
                  <p className="text-sm font-semibold text-[#8A7C63] mb-3">Ô đất trống {slot.index + 1}</p>
                  <button
                    onClick={() => setPlantingSlot(slot.index)}
                    disabled={busy}
                    className="rounded-full bg-emerald-500 text-white text-xs font-bold px-4 py-2 hover:bg-emerald-600 transition disabled:opacity-50"
                  >
                    Trồng cây
                  </button>
                </div>
              );
            }
            const type = typeById[slot.plant.plantType];
            const progress = Math.max(0, Math.min(100, slot.plant.progress ?? 0));
            return (
              <div key={slot.index} className="note-card p-3 flex flex-col min-h-[140px]">
                <div className="flex items-start justify-between">
                  <PlantIcon icon={type?.icon || type?.id} palette={type?.palette} size={52} />
                  {slot.plant.isReady ? (
                    <span className="text-[10px] font-extrabold uppercase bg-emerald-500 text-white px-2 py-0.5 rounded-full">Thu hoạch được!</span>
                  ) : (
                    <span className="text-[10px] font-extrabold uppercase bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Đang lớn</span>
                  )}
                </div>
                <p className="font-bold text-ink mt-2 truncate">{type?.name || slot.plant.plantType}</p>
                <div className="h-2.5 bg-ink/5 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${slot.plant.isReady ? "bg-emerald-500" : "bg-gradient-to-r from-lime-400 to-emerald-400"}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#8A7C63] mt-1">
                  {progress}% · Đã tưới {slot.plant.waterCount ?? 0} lần{slot.plant.protectedUntil && new Date(slot.plant.protectedUntil) > new Date() ? " · 🛡️ Đang bảo vệ" : ""}
                  {type ? ` · Thu hoạch +${type.harvestCoin ?? 0} xu` : ""}
                </p>
                <div className="flex items-center gap-1.5 mt-auto pt-3">
                  {slot.plant.isReady ? (
                    <button
                      onClick={() => handleHarvest(slot)}
                      disabled={busy}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-emerald-500 text-white text-xs font-bold px-3 py-2 hover:bg-emerald-600 transition disabled:opacity-50"
                    >
                      <Wheat className="w-3.5 h-3.5" /> Thu hoạch
                    </button>
                  ) : (
                    <button
                      onClick={() => handleWater(slot)}
                      disabled={busy || waterDrops <= 0}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-sky-500 text-white text-xs font-bold px-3 py-2 hover:bg-sky-600 transition disabled:opacity-50"
                      title={waterDrops <= 0 ? "Hết giọt nước — chờ hồi lại nhé" : "Tưới nước cho cây"}
                    >
                      <Droplets className="w-3.5 h-3.5" /> Tưới nước
                    </button>
                  )}
                  <button
                    onClick={() => handleRemove(slot)}
                    disabled={busy}
                    className="inline-flex items-center justify-center rounded-full bg-white border border-rose-200 text-rose-500 px-2.5 py-2 hover:bg-rose-50 transition disabled:opacity-50"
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

      <p className="mt-4 text-center text-xs text-[#8A7C63]">
        Cây lớn dần theo thời gian · giọt nước tự hồi sau mỗi 5 phút (tối đa 50 giọt).
      </p>

      <ConfirmModal {...confirmProps} />
    </StudentPageLayout>
  );
}
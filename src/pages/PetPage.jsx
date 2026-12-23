// pages/PetPage.jsx
//
// Trang "Thú Cưng Của Em" — nuôi thú cưng học tập theo giao diện mẫu:
//   • Trái : thẻ pet (tên sửa được, Lv + EXP), "Trạng thái hôm nay"
//            (Độ no / Vui vẻ / Năng lượng), tăng trưởng cân nặng.
//   • Giữa : sân khấu pet sống (PetLiveStage — vẽ đúng con pet trong hồ
//            sơ qua pet.look, tự đi dạo + có action) + bong bóng thoại,
//            3 nút to Cho ăn / Vuốt cằm / Vuốt lưng, bé chủ nhân
//            (AnimatedUserAvatar, to hơn pet) đứng cạnh pet.
//   • Phải : "Nhiệm vụ hằng ngày", "Kho thức ăn" (cuộn nội bộ desktop).
//            chu trình chăm sóc 4 mốc Sáng/Trưa/Chiều/Tối nằm ngay
//            dưới hàng nút trong cột giữa (không để dưới cùng trang
//            vì bố cục 1 màn hình không cuộn xuống xem được).
// Chỉ số chăm sóc (care) + kho + nhiệm vụ ngày lấy từ pet.care trong store
// pet (petApi) — cho ăn/vuốt/mua đều gọi feedPet/cuddlePet/buyPetFood và
// UI cập nhật từ state server trả về. Nhiệm vụ ngày chỉ HIỂN THỊ tiến độ
// theo careDay, không có nút nhận xu (server chưa có cơ chế thưởng nhiệm
// vụ chăm sóc — không tự cộng xu ở client).
//
// Diện mạo pet vẫn là `pet.look` (DressUp) — chỉnh ở /pet-wardrobe như cũ.

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, LoaderCircle, Shirt, X } from "lucide-react";
import { navigate } from "../lib/router.js";
import PetLiveStage from "../components/pet/PetLiveStage.jsx";
import AnimatedUserAvatar from "../components/avatar/AnimatedUserAvatar.jsx";
import {
  usePet, loadPet, updateLook, catalogView, randomPetTip, moodLabel,
  feedPet, cuddlePet, buyPetFood, FOODS,
} from "../pet/petService.js";
import { outfitName, describeOutfit } from "../lib/dressUpAvatar.js";
import { useUserAuthStore } from "../stores/userAuth.store.js";

function CareBar({ label, value, color }) {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-[12.5px] font-bold text-slate-600">{label}</span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="w-10 shrink-0 text-right text-[12px] font-extrabold text-slate-600">{v}%</span>
    </div>
  );
}

export default function PetPage() {
  const pet = usePet();
  const user = useUserAuthStore((s) => s.user);
  const patchUser = useUserAuthStore((s) => s.patchUser);
  const [busyKeys, setBusyKeys] = useState(() => new Set());
  const busyRef = useRef(new Set());
  const isBusy = (key) => busyKeys.has(key);
  const [msg, setMsg] = useState(null);
  const [nameDraft, setNameDraft] = useState(pet.name || "");
  const [action, setAction] = useState("idle");
  const [modal, setModal] = useState(null); // "foods" | "schedule" | null
  const actionTimer = useRef(null);

  useEffect(() => { loadPet(); }, []);
  useEffect(() => () => { if (actionTimer.current) window.clearTimeout(actionTimer.current); }, []);

  // Đồng bộ ô nhập tên theo pet từ store, nhưng không phá chữ đang gõ.
  const [lastName, setLastName] = useState(pet.name || "");
  if (pet.name && pet.name !== lastName) {
    setLastName(pet.name);
    setNameDraft(pet.name);
  }

  const wearing = useMemo(() => describeOutfit("pet", pet.look), [pet.look]);
  const animalName = useMemo(() => outfitName("pet", pet.look) || "Thú cưng", [pet.look]);
  const care = pet.care || {};
  const stock = care.foodStock || {};
  const day = care.careDay || { fed: 0, cuddled: 0 };
  const coins = typeof user?.coins === "number" ? user.coins : null;
  const weightDelta = Math.round(((care.weightKg || 0) - (care.weightYesterdayKg || 0)) * 10) / 10;

  const offline = typeof navigator !== "undefined" && navigator.onLine === false;

  function playAction(next, ms) {
    setAction(next);
    if (actionTimer.current) window.clearTimeout(actionTimer.current);
    actionTimer.current = window.setTimeout(() => setAction("idle"), ms);
  }

  function report(res, okText) {
    setMsg(res.ok ? { type: "ok", text: okText } : { type: "err", text: res.error || "Không làm được" });
    return res.ok;
  }

  async function runAction(key, task) {
    if (busyRef.current.has(key)) return null;
    busyRef.current.add(key);
    setBusyKeys(new Set(busyRef.current));
    setMsg(null);
    try {
      return await task();
    } catch {
      return { ok: false, error: "Không làm được, thử lại nhé!" };
    } finally {
      busyRef.current.delete(key);
      setBusyKeys(new Set(busyRef.current));
    }
  }

  async function saveName() {
    const n = nameDraft.trim();
    if (!n || n === pet.name) return;
    const res = await runAction("name", () => updateLook({ name: n }));
    if (res) report(res, `Đặt tên "${n}" xong!`);
  }

  async function doFeed(foodId) {
    // Pet cúi ăn ngay khi bấm để chuyển động nối tiếp, không chờ API
    // xong mới giật sang trạng thái ăn; lỗi thì trả về idle.
    playAction("eating", 2200);
    const res = await runAction(`feed:${foodId}`, () => feedPet(foodId));
    if (!res) return;
    if (report(res, `${pet.name} ăn ngon lành! Độ no tăng rồi.`)) {
      setModal(null);
      playAction("eating", 1700);
    } else {
      playAction("idle", 0);
    }
  }

  async function doCuddle(zone) {
    playAction(zone === "chin" ? "cuddle-chin" : "cuddle-back", 2200);
    const res = await runAction(`cuddle:${zone}`, () => cuddlePet(zone));
    if (!res) return;
    if (report(res, zone === "chin" ? `${pet.name} thích được vuốt cằm lắm!` : `${pet.name} kêu gừ gừ sung sướng!`)) {
      playAction(zone === "chin" ? "cuddle-chin" : "cuddle-back", 1700);
    } else {
      playAction("idle", 0);
    }
  }

  async function doBuy(foodId) {
    const res = await runAction(`buy:${foodId}`, () => buyPetFood(foodId, 1));
    if (!res) return;
    if (typeof res.coins === "number") patchUser?.({ coins: res.coins });
    if (report(res, "Đã mua thêm thức ăn vào kho!")) playAction("celebrate", 1400);
  }

  const spinner = <LoaderCircle className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />;

  // Chu trình chăm sóc theo 4 mốc trong ngày — trạng thái dựa dữ liệu
  // thật careDay (số lần cho ăn / vuốt ve hôm nay), không bịa theo giờ:
  // mốc cho ăn sáng xong khi fed>=1, tối khi fed>=2; vuốt ve khi cuddled>=1,
  // mốc chơi/học khi cuddled>=3 (đủ nhiệm vụ vuốt ve). Chưa đạt = hướng dẫn.
  const timeline = [
    { time: "Sáng", icon: "🌅", label: `Cho ${pet.name || "pet"} ăn`, sub: "Bữa sáng tăng Độ no", done: (day.fed || 0) >= 1, hint: `${Math.min(day.fed || 0, 1)}/1 lần` },
    { time: "Trưa", icon: "☀️", label: "Vuốt ve", sub: "Vuốt cằm & lưng tăng Vui vẻ", done: (day.cuddled || 0) >= 1, hint: `${Math.min(day.cuddled || 0, 3)}/3 lần` },
    { time: "Chiều", icon: "🎈", label: "Chơi cùng nhau", sub: "Vuốt đủ 3 lần trong ngày", done: (day.cuddled || 0) >= 3, hint: `${Math.min(day.cuddled || 0, 3)}/3 lần` },
    { time: "Tối", icon: "🌙", label: `Cho ${pet.name || "pet"} ăn`, sub: "Bữa tối trước khi ngủ", done: (day.fed || 0) >= 2, hint: `${Math.min(day.fed || 0, 2)}/2 lần` },
  ];

  return (
    <div className="pet-page min-h-full bg-paper pb-6 lg:h-[100dvh] lg:overflow-hidden lg:pb-2">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-paper/95 px-4 py-2 backdrop-blur shadow-[0_2px_10px_rgba(15,60,120,.06)]">
        <button
          onClick={() => navigate("/")}
          className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-600 shadow-sm hover:bg-slate-100"
          aria-label="Về trang chủ"
        >
          ←
        </button>
        <h1 className="font-display text-lg font-extrabold text-ink">Thú Cưng Của Em</h1>
        {coins != null && (
          <span className="ml-auto rounded-full bg-amber-100 px-3 py-1 text-[13px] font-extrabold text-amber-700">
            🪙 {coins.toLocaleString("vi-VN")} xu
          </span>
        )}
      </header>

      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4">
        <div className="mt-2 grid gap-2.5 lg:h-[calc(100dvh-72px)] lg:grid-cols-[280px_1fr_300px]">
          {/* ── Cột trái ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-2.5 lg:min-h-0 lg:overflow-y-auto lg:pr-0.5">
            <section className="rounded-3xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <div className="flex items-center gap-2">
                <p className="truncate font-display text-xl font-extrabold text-ink">{pet.name}</p>
                <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-700">
                  {moodLabel(pet.mood)} {catalogView().moods?.[pet.mood]?.emoji || "💛"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {animalName} · Cấp {pet.level} · Gắn kết {pet.bonded}% · Đúng {pet.totalCorrect || 0} / Sai {pet.totalWrong || 0}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-500 transition-[width] duration-700 ease-out"
                    style={{ width: `${Math.min(100, Math.round((pet.exp / (pet.expNeeded || 1)) * 100))}%` }}
                  />
                </div>
                <span className="shrink-0 text-[11px] font-bold text-slate-500">{pet.exp}/{pet.expNeeded} EXP</span>
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
                  onKeyDown={(e) => { if (e.key === "Enter") saveName(); }}
                  placeholder="Tên của bé (tối đa 24 ký tự)"
                  className="min-w-0 flex-1 rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-400"
                />
                <button
                  onClick={saveName}
                  disabled={isBusy("name") || !nameDraft.trim() || nameDraft.trim() === pet.name}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-amber-950 shadow-sm transition hover:bg-amber-300 disabled:opacity-40"
                >
                  {isBusy("name") ? spinner : null} Lưu
                </button>
              </div>
              <div className="mt-3 flex items-start justify-between gap-3">
                <p className="text-[12px] leading-relaxed text-slate-500">
                  {wearing.length ? `Đang mặc: ${wearing.join(" · ")}` : "Chưa mặc gì — vào tiệm thay đồ để chọn đồ cho bé."}
                </p>
                <button
                  onClick={() => navigate("/pet-wardrobe")}
                  className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-emerald-600 px-3.5 py-2 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Shirt className="w-3.5 h-3.5" /> Thay đồ
                </button>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">Trạng thái hôm nay</h2>
              <div className="mt-2 flex flex-col gap-2">
                <CareBar label="🍽️ Độ no" value={care.hunger} color="#4caf50" />
                <CareBar label="💗 Vui vẻ" value={care.happiness} color="#f472b6" />
                <CareBar label="⚡ Năng lượng" value={care.energy} color="#f7c948" />
              </div>
              <p className="mt-2 rounded-2xl bg-amber-50 px-3 py-1.5 text-[12.5px] italic text-amber-800">
                “{randomPetTip()}”
              </p>
            </section>

            <section className="rounded-3xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">⚖️ Tăng trưởng cân nặng</h2>
              <div className="mt-2 flex items-end gap-4">
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Hiện tại</p>
                  <p className="font-display text-xl font-extrabold text-ink">{(care.weightKg ?? 0).toFixed(1)} kg</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Hôm qua</p>
                  <p className="text-lg font-extrabold text-slate-500">{(care.weightYesterdayKg ?? 0).toFixed(1)} kg</p>
                </div>
                {weightDelta !== 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${weightDelta > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                    {weightDelta > 0 ? "+" : ""}{weightDelta.toFixed(1)} kg
                  </span>
                )}
              </div>
              <p className="mt-1 text-[12px] text-slate-500">
                {weightDelta > 0
                  ? `${pet.name} đã tăng ${weightDelta.toFixed(1)} kg — tiếp tục chăm sóc nhé!`
                  : `Cho ${pet.name || "pet"} ăn đều đặn để bé lớn khỏe nhé!`}
              </p>
            </section>
          </div>

          {/* ── Giữa: sân khấu ───────────────────────────────────── */}
          <section className="relative flex flex-col rounded-3xl bg-white p-2.5 shadow-[0_6px_18px_rgba(15,60,120,.08)] lg:min-h-0 lg:overflow-hidden">
            <div className="relative min-h-[340px] flex-1 lg:min-h-0">
              <PetLiveStage pet={pet} action={action} size={185} />
              <div className="absolute bottom-1 left-1 z-10 w-[46%] max-w-[300px]">
                <div className="relative">
                  <div aria-hidden="true" className="absolute bottom-[2%] left-1/2 h-[7%] w-[72%] -translate-x-1/2 rounded-[50%] bg-[#7a4a2b]/35 blur-[3px]" />
                  <AnimatedUserAvatar size={285} />
                </div>
              </div>
            </div>


            <div className="mt-2 grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                onClick={() => setModal("foods")}
                className="rounded-2xl bg-orange-500 px-3 py-2 font-display text-base [text-shadow:0_1px_2px_rgba(0,0,0,.25)] font-extrabold text-white shadow-sm transition hover:bg-orange-600 active:scale-[.98]"
              >
                🍽️ Cho ăn
              </button>
              <button
                onClick={() => doCuddle("chin")}
                disabled={isBusy("cuddle:chin")}
                aria-busy={isBusy("cuddle:chin")}
                className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-pink-600 px-3 py-2 font-display text-base [text-shadow:0_1px_2px_rgba(0,0,0,.35)] font-extrabold text-white shadow-sm transition hover:bg-pink-700 active:scale-[.98] ${isBusy("cuddle:chin") ? "cursor-wait" : ""}`}
              >
                {isBusy("cuddle:chin") ? spinner : null} 🐱 Vuốt cằm
              </button>
              <button
                onClick={() => doCuddle("back")}
                disabled={isBusy("cuddle:back")}
                aria-busy={isBusy("cuddle:back")}
                className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-500 px-3 py-2 font-display text-base [text-shadow:0_1px_2px_rgba(0,0,0,.25)] font-extrabold text-white shadow-sm transition hover:bg-violet-600 active:scale-[.98] ${isBusy("cuddle:back") ? "cursor-wait" : ""}`}
              >
                {isBusy("cuddle:back") ? spinner : null} 🖐️ Vuốt lưng
              </button>
              <button
                onClick={() => setModal("schedule")}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 px-3 py-2 font-display text-base [text-shadow:0_1px_2px_rgba(0,0,0,.25)] font-extrabold text-white shadow-sm transition hover:bg-teal-700 active:scale-[.98]"
              >
                <CalendarClock className="h-5 w-5" /> Chu trình
              </button>
            </div>

            {msg && (
              <div role="status" className={`pointer-events-none absolute bottom-[118px] sm:bottom-[62px] left-1/2 z-30 w-max max-w-[92%] -translate-x-1/2 rounded-full px-3 py-1.5 text-center text-[12.5px] font-bold leading-snug shadow-md ${
                msg.type === "ok" ? "bg-emerald-50/95 text-emerald-700" : "bg-rose-50/95 text-rose-700"
              }`}>
                {msg.text}
              </div>
            )}
          </section>

          {/* ── Cột phải ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-2.5 lg:min-h-0 lg:overflow-y-auto lg:pr-0.5">
            <section className="rounded-3xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">📋 Nhiệm vụ hằng ngày</h2>
              {[
                { key: "fed", label: `Cho ${pet.name || "pet"} ăn`, cur: Math.min(day.fed || 0, 1), max: 1 },
                { key: "cuddled", label: `Vuốt ve ${pet.name || "pet"}`, cur: Math.min(day.cuddled || 0, 3), max: 3 },
              ].map((t) => (
                <div key={t.key} className="mt-2.5">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-slate-700">
                    <span>{(day[t.key] || 0) >= t.max ? "✅" : "⬜"}</span>
                    <span className="flex-1">{t.label}</span>
                    <span className="text-slate-400">{t.cur} / {t.max}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-700 ease-out" style={{ width: `${(t.cur / t.max) * 100}%` }} />
                  </div>
                </div>
              ))}
              <button
                onClick={() => navigate("/daily-tasks")}
                className="mt-2.5 w-full rounded-2xl border border-slate-200 bg-slate-100 px-3 py-2 text-[13px] font-extrabold text-slate-700 hover:bg-slate-200"
              >
                📚 Nhiệm vụ học tập hôm nay ›
              </button>
            </section>

            <section className="rounded-3xl bg-white p-3.5 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">🎒 Kho thức ăn</h2>
              {FOODS.map((f) => (
                <div key={f.id} className="mt-2.5 rounded-2xl bg-amber-50/70 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-[13px] font-extrabold text-ink">{f.name}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-amber-700">x{stock[f.id] || 0}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-slate-500">+{f.hunger} Độ no · +{f.happiness} Vui vẻ</p>
                  <div className="mt-1.5 flex gap-2">
                    <button
                      onClick={() => doFeed(f.id)}
                      disabled={isBusy(`feed:${f.id}`) || (stock[f.id] || 0) <= 0}
                      aria-busy={isBusy(`feed:${f.id}`)}
                      className={`inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3 py-1.5 text-[13px] font-extrabold text-white transition hover:bg-orange-600 active:scale-[.98] ${isBusy(`feed:${f.id}`) ? "cursor-wait" : "disabled:opacity-40"}`}
                    >
                      {isBusy(`feed:${f.id}`) ? spinner : null} Cho ăn
                    </button>
                    <button
                      onClick={() => doBuy(f.id)}
                      disabled={isBusy(`buy:${f.id}`)}
                      aria-busy={isBusy(`buy:${f.id}`)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100 px-3 py-1.5 text-[13px] font-extrabold text-amber-900 shadow-sm transition hover:bg-amber-200 active:scale-[.98] ${isBusy(`buy:${f.id}`) ? "cursor-wait" : ""}`}
                    >
                      {isBusy(`buy:${f.id}`) ? spinner : null} Mua · 🪙 {f.price} xu
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-400 lg:hidden">
          Cấp, EXP, chỉ số chăm sóc và kho thức ăn lưu trên máy chủ nên đổi thiết bị vẫn giữ nguyên.
          {offline && " Đang offline nên thay đổi chỉ lưu trên máy này."}
        </p>
      </div>

      {modal && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/45 p-3" onClick={() => setModal(null)}>
          <div
            role="dialog" aria-modal="true"
            aria-label={modal === "foods" ? "Cho thú cưng ăn" : "Chu trình chăm sóc hằng ngày"}
            className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <h2 className="flex-1 font-display text-lg font-extrabold text-ink">
                {modal === "foods" ? "🍽️ Cho ăn" : "📅 Chu trình chăm sóc hằng ngày"}
              </h2>
              <button onClick={() => setModal(null)} aria-label="Đóng" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>
            {modal === "foods" ? (
              <div className="mt-3 flex flex-col gap-2">
                {FOODS.map((f) => (
                  <div key={f.id} className="rounded-2xl bg-amber-50/80 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex-1 text-sm font-extrabold text-ink">{f.name}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-amber-700">x{stock[f.id] || 0}</span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-500">+{f.hunger} Độ no · +{f.happiness} Vui vẻ</p>
                    <div className="mt-1.5 flex gap-2">
                      <button
                        onClick={() => doFeed(f.id)}
                        disabled={isBusy(`feed:${f.id}`) || (stock[f.id] || 0) <= 0}
                        aria-busy={isBusy(`feed:${f.id}`)}
                        className={`inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3 py-1.5 text-[13px] font-extrabold text-white transition hover:bg-orange-600 active:scale-[.98] ${isBusy(`feed:${f.id}`) ? "cursor-wait" : "disabled:opacity-40"}`}
                      >
                        {isBusy(`feed:${f.id}`) ? spinner : null} Cho ăn
                      </button>
                      <button
                        onClick={() => doBuy(f.id)}
                        disabled={isBusy(`buy:${f.id}`)}
                        aria-busy={isBusy(`buy:${f.id}`)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100 px-3 py-1.5 text-[13px] font-extrabold text-amber-900 shadow-sm transition hover:bg-amber-200 active:scale-[.98] ${isBusy(`buy:${f.id}`) ? "cursor-wait" : ""}`}
                      >
                        {isBusy(`buy:${f.id}`) ? spinner : null} Mua · 🪙 {f.price} xu
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3"><ol className="relative mt-2 grid grid-cols-2 gap-2">
              <span aria-hidden="true" className="absolute left-[12%] right-[12%] top-5 hidden h-1 rounded-full bg-white xl:block" />
              {timeline.map((s) => (
                <li key={s.time} className={`relative rounded-2xl px-3 py-2.5 ${s.done ? "bg-emerald-50" : "bg-white"}`}>
                  <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full text-lg shadow-sm ${s.done ? "bg-emerald-500" : "bg-white"}`}>
                    {s.done ? "✓" : s.icon}
                  </span>
                  <span className="mt-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-slate-400">{s.time}</span>
                  <span className="block text-[13.5px] font-extrabold text-ink">{s.label}</span>
                  <span className="block text-[11.5px] text-slate-500">{s.sub}</span>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold ${s.done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                    {s.done ? "Đã làm ✓" : `Chưa làm · ${s.hint}`}
                  </span>
                </li>
              ))}
            </ol></div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

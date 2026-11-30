// pages/PetPage.jsx
//
// Trang "Thú Cưng Của Em" — nuôi thú cưng học tập theo giao diện mẫu:
//   • Trái : thẻ pet (tên sửa được, Lv + EXP), "Trạng thái hôm nay"
//            (Độ no / Vui vẻ / Năng lượng), tăng trưởng cân nặng.
//   • Giữa : sân khấu pet sống (PetLiveStage — vẽ đúng con pet trong hồ
//            sơ qua pet.look, tự đi dạo + có action) + bong bóng thoại,
//            3 nút to Cho ăn / Vuốt cằm / Vuốt lưng, bé chủ nhân
//            (AnimatedUserAvatar, to hơn pet) đứng cạnh pet.
//   • Phải : "Học để nhận thưởng", "Nhiệm vụ hằng ngày", "Kho thức ăn".
//   • Dưới : chu trình chăm sóc 6 bước.
// Chỉ số chăm sóc (care) + kho + nhiệm vụ ngày lấy từ pet.care trong store
// pet (petApi) — cho ăn/vuốt/mua đều gọi feedPet/cuddlePet/buyPetFood và
// UI cập nhật từ state server trả về. Nhiệm vụ ngày chỉ HIỂN THỊ tiến độ
// theo careDay, không có nút nhận xu (server chưa có cơ chế thưởng nhiệm
// vụ chăm sóc — không tự cộng xu ở client).
//
// Diện mạo pet vẫn là `pet.look` (DressUp) — chỉnh ở /pet-wardrobe như cũ.

import { useEffect, useMemo, useRef, useState } from "react";
import { Shirt } from "lucide-react";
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
        <div className="h-full rounded-full transition-all" style={{ width: `${v}%`, background: color }} />
      </div>
      <span className="w-10 shrink-0 text-right text-[12px] font-extrabold text-slate-600">{v}%</span>
    </div>
  );
}

export default function PetPage() {
  const pet = usePet();
  const user = useUserAuthStore((s) => s.user);
  const patchUser = useUserAuthStore((s) => s.patchUser);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [nameDraft, setNameDraft] = useState(pet.name || "");
  const [action, setAction] = useState("idle");
  const [showFoods, setShowFoods] = useState(false);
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

  async function saveName() {
    const n = nameDraft.trim();
    if (!n || n === pet.name || busy) return;
    setBusy(true);
    setMsg(null);
    const res = await updateLook({ name: n });
    setBusy(false);
    report(res, `Đặt tên "${n}" xong!`);
  }

  async function doFeed(foodId) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const res = await feedPet(foodId);
    setBusy(false);
    if (report(res, `${pet.name} ăn ngon lành! Độ no tăng rồi.`)) {
      setShowFoods(false);
      playAction("eating", 1700);
    }
  }

  async function doCuddle(zone) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const res = await cuddlePet(zone);
    setBusy(false);
    if (report(res, zone === "chin" ? `${pet.name} thích được vuốt cằm lắm!` : `${pet.name} kêu gừ gừ sung sướng!`)) {
      playAction(zone === "chin" ? "cuddle-chin" : "cuddle-back", 1700);
    }
  }

  async function doBuy(foodId) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const res = await buyPetFood(foodId, 1);
    setBusy(false);
    if (typeof res.coins === "number") patchUser?.({ coins: res.coins });
    report(res, "Đã mua thêm thức ăn vào kho!");
  }

  // Chu trình chăm sóc 6 bước — bước gắn với careDay thì có dấu tích thật,
  // bước học tập chỉ là lối tắt ra ngoài (chưa có dữ liệu hoàn thành).
  const cycle = [
    { label: "Học Flashcard", sub: "Ôn từ vựng", done: false, go: "/english-b1/vocabulary" },
    { label: "Nghe Audio", sub: "Luyện nghe", done: false, go: "/english-b1/listening" },
    { label: "Nhận Xu", sub: "Kiếm thưởng", done: false, go: "/daily-tasks" },
    { label: "Mua đồ", sub: "Thức ăn / Trang phục", done: false, go: null },
    { label: `Cho ${pet.name || "pet"} ăn`, sub: "Tăng Độ no", done: (day.fed || 0) >= 1, go: null },
    { label: "Vuốt cằm & lưng", sub: "Tăng Vui vẻ", done: (day.cuddled || 0) >= 1, go: null },
  ];

  return (
    <div className="min-h-full bg-paper pb-24">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-paper/95 px-4 py-3 backdrop-blur shadow-[0_2px_10px_rgba(15,60,120,.06)]">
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

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mt-3 grid gap-3 lg:grid-cols-[290px_1fr_300px]">
          {/* ── Cột trái ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-3">
            <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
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
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-500 transition-all"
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
                  disabled={busy || !nameDraft.trim() || nameDraft.trim() === pet.name}
                  className="shrink-0 rounded-2xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-amber-950 shadow-sm hover:bg-amber-300 disabled:opacity-40"
                >
                  Lưu
                </button>
              </div>
              <div className="mt-3 flex items-start justify-between gap-3">
                <p className="text-[12px] leading-relaxed text-slate-500">
                  {wearing.length ? `Đang mặc: ${wearing.join(" · ")}` : "Chưa mặc gì — vào tiệm thay đồ để chọn đồ cho bé."}
                </p>
                <button
                  onClick={() => navigate("/pet-wardrobe")}
                  className="shrink-0 rounded-2xl bg-emerald-500 px-3.5 py-2 text-[13px] font-extrabold text-white shadow-sm hover:bg-emerald-400"
                >
                  <Shirt className="w-3.5 h-3.5" /> Thay đồ
                </button>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">Trạng thái hôm nay</h2>
              <div className="mt-3 flex flex-col gap-2.5">
                <CareBar label="🍽️ Độ no" value={care.hunger} color="#4caf50" />
                <CareBar label="💗 Vui vẻ" value={care.happiness} color="#f472b6" />
                <CareBar label="⚡ Năng lượng" value={care.energy} color="#f7c948" />
              </div>
              <p className="mt-3 rounded-2xl bg-amber-50 px-3 py-2 text-[12.5px] italic text-amber-800">
                “{randomPetTip()}”
              </p>
            </section>

            <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">⚖️ Tăng trưởng cân nặng</h2>
              <div className="mt-2 flex items-end gap-4">
                <div>
                  <p className="text-[11px] font-bold text-slate-400">Hiện tại</p>
                  <p className="font-display text-2xl font-extrabold text-ink">{(care.weightKg ?? 0).toFixed(1)} kg</p>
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
          <section className="rounded-3xl bg-white p-3 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
            <div className="relative">
              <PetLiveStage pet={pet} action={action} />
              <div className="absolute bottom-1 left-1 z-10 w-[44%] max-w-[235px]">
                <AnimatedUserAvatar size={225} />
              </div>
            </div>

            {showFoods && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {FOODS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => doFeed(f.id)}
                    disabled={busy || (stock[f.id] || 0) <= 0}
                    className="rounded-2xl bg-amber-50 px-2 py-2 text-[12px] font-bold text-amber-900 shadow-sm hover:bg-amber-100 disabled:opacity-40"
                  >
                    {f.name}
                    <span className="block text-[11px] text-amber-600">Còn {stock[f.id] || 0} · +{f.hunger} Độ no</span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                onClick={() => setShowFoods((v) => !v)}
                disabled={busy}
                className="rounded-2xl bg-orange-400 px-3 py-3 font-display text-[15px] font-extrabold text-white shadow-sm hover:bg-orange-300 disabled:opacity-40"
              >
                🍽️ Cho ăn
              </button>
              <button
                onClick={() => doCuddle("chin")}
                disabled={busy}
                className="rounded-2xl bg-pink-400 px-3 py-3 font-display text-[15px] font-extrabold text-white shadow-sm hover:bg-pink-300 disabled:opacity-40"
              >
                🐱 Vuốt cằm
              </button>
              <button
                onClick={() => doCuddle("back")}
                disabled={busy}
                className="rounded-2xl bg-violet-400 px-3 py-3 font-display text-[15px] font-extrabold text-white shadow-sm hover:bg-violet-300 disabled:opacity-40"
              >
                🖐️ Vuốt lưng
              </button>
            </div>
          </section>

          {/* ── Cột phải ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-3">
            <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
              <h2 className="font-display text-sm font-extrabold text-ink">🎓 Học để nhận thưởng</h2>
              <button
                onClick={() => navigate("/english-b1/vocabulary")}
                className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-sky-50 px-3 py-2.5 text-left hover:bg-sky-100"
              >
                <span className="text-2xl">🅰️</span>
                <span className="flex-1">
                  <span className="block text-sm font-extrabold text-ink">Flashcard</span>
                  <span className="block text-[12px] text-slate-500">Học từ vựng</span>
                </span>
                <span className="text-[12px] font-extrabold text-sky-600">Học ngay ›</span>
              </button>
              <button
                onClick={() => navigate("/english-b1/listening")}
                className="mt-2 flex w-full items-center gap-3 rounded-2xl bg-violet-50 px-3 py-2.5 text-left hover:bg-violet-100"
              >
                <span className="text-2xl">🎧</span>
                <span className="flex-1">
                  <span className="block text-sm font-extrabold text-ink">Luyện Nghe</span>
                  <span className="block text-[12px] text-slate-500">Nghe và trả lời</span>
                </span>
                <span className="text-[12px] font-extrabold text-violet-600">Bắt đầu ›</span>
              </button>
            </section>

            <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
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
                    <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(t.cur / t.max) * 100}%` }} />
                  </div>
                </div>
              ))}
              <button
                onClick={() => navigate("/daily-tasks")}
                className="mt-3 w-full rounded-2xl bg-slate-50 px-3 py-2 text-[12.5px] font-bold text-slate-600 hover:bg-slate-100"
              >
                📚 Nhiệm vụ học tập hôm nay ›
              </button>
            </section>

            <section className="rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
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
                      disabled={busy || (stock[f.id] || 0) <= 0}
                      className="rounded-xl bg-orange-400 px-3 py-1.5 text-[12px] font-extrabold text-white hover:bg-orange-300 disabled:opacity-40"
                    >
                      Cho ăn
                    </button>
                    <button
                      onClick={() => doBuy(f.id)}
                      disabled={busy}
                      className="rounded-xl bg-white px-3 py-1.5 text-[12px] font-extrabold text-amber-700 shadow-sm hover:bg-amber-100 disabled:opacity-40"
                    >
                      Mua · 🪙 {f.price} xu
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>

        {/* ── Chu trình chăm sóc 6 bước ─────────────────────────── */}
        <section className="mt-3 rounded-3xl bg-white p-4 shadow-[0_6px_18px_rgba(15,60,120,.08)]">
          <h2 className="font-display text-sm font-extrabold text-ink">📅 Chu trình chăm sóc hằng ngày</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {cycle.map((s, i) => (
              <button
                key={s.label}
                onClick={() => s.go && navigate(s.go)}
                className={`rounded-2xl px-3 py-2.5 text-left ${s.done ? "bg-emerald-50" : "bg-slate-50"} ${s.go ? "hover:bg-amber-50" : "cursor-default"}`}
              >
                <span className="flex items-center justify-between text-[12px] font-extrabold text-slate-500">
                  {i + 1}. {s.done && <span className="text-emerald-500">✓</span>}
                </span>
                <span className="mt-0.5 block text-[13px] font-extrabold text-ink">{s.label}</span>
                <span className="block text-[11px] text-slate-400">{s.sub}</span>
              </button>
            ))}
          </div>
        </section>

        {msg && (
          <div className={`mt-3 rounded-2xl px-4 py-2.5 text-sm font-bold ${
            msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}>
            {msg.text}
          </div>
        )}

        <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-400">
          Cấp, EXP, chỉ số chăm sóc và kho thức ăn lưu trên máy chủ nên đổi thiết bị vẫn giữ nguyên.
          {offline && " Đang offline nên thay đổi chỉ lưu trên máy này."}
        </p>
      </div>
    </div>
  );
}

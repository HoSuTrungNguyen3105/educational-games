import { useEffect, useRef, useState } from "react";
import { Dices, Volume2, VolumeX, Maximize2, Minimize2, Timer, Trash2, History } from "lucide-react";
import { randomInt } from "./randomUtils.js";

/**
 * DiceRoller (bản cho giáo viên)
 * - 1–6 viên, loại xúc xắc d6 (mặt chấm) / d10 / d12 / d20 (mặt số)
 * - THỜI GIAN RA SỐ: chọn 0,5s / 1s / 3s / 5s / 10s, có đếm ngược + thanh tiến trình,
 *   xúc xắc lăn nhanh rồi chậm dần để tạo hồi hộp. Bấm "Bỏ qua" để ra số ngay.
 * - Ô nhập tên học sinh / nhóm -> ghi vào lịch sử
 * - Lịch sử các lượt tung + số lượt + điểm trung bình, nút xoá
 * - Âm thanh tick / chuông (bật tắt được)
 * - Chế độ trình chiếu (phóng to cho cả lớp xem)
 * - Phím tắt: Space = tung / bỏ qua, Esc = thoát trình chiếu
 * - Báo "ĐÔI!" / "TAM!" khi các viên giống nhau
 */

const PIP_LAYOUT = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

const DURATIONS = [
  { ms: 500, label: "0,5s" },
  { ms: 1000, label: "1s" },
  { ms: 3000, label: "3s" },
  { ms: 5000, label: "5s" },
  { ms: 10000, label: "10s" },
];
const SIDES = [6, 10, 12, 20];
const MAX_HISTORY = 20;

function Die({ value, sides, rolling, sizeClass }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`${sizeClass} drop-shadow transition-transform ${rolling ? "animate-pulse scale-95" : ""}`}
      aria-label={`Xúc xắc ${value}`}
    >
      <rect x="4" y="4" width="92" height="92" rx="18" className="fill-white stroke-emerald-700" strokeWidth="3" />
      {sides === 6 ? (
        (PIP_LAYOUT[value] || []).map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="10" className="fill-emerald-700" />
        ))
      ) : (
        <text
          x="50" y="50" textAnchor="middle" dominantBaseline="central"
          className="fill-emerald-700 font-bold" style={{ fontSize: value >= 10 ? 46 : 56 }}
        >
          {value}
        </text>
      )}
    </svg>
  );
}

const makeDice = (count, sides) => Array.from({ length: count }, () => randomInt(1, sides));

export default function DiceRoller() {
  const [count, setCount] = useState(1);
  const [sides, setSides] = useState(6);
  const [dice, setDice] = useState([5]);
  const [rolling, setRolling] = useState(false);
  const [durationMs, setDurationMs] = useState(1000);
  const [remaining, setRemaining] = useState(0);
  const [who, setWho] = useState("");
  const [history, setHistory] = useState([]);
  const [sound, setSound] = useState(true);
  const [big, setBig] = useState(false);

  const shuffleRef = useRef(null);
  const countdownRef = useRef(null);
  const endRef = useRef(null);
  const audioRef = useRef(null);
  const rollFnRef = useRef(null);

  const clearTimers = () => {
    clearTimeout(shuffleRef.current);
    clearInterval(countdownRef.current);
    clearTimeout(endRef.current);
  };

  useEffect(() => clearTimers, []);

  // Đổi số viên / loại xúc xắc -> làm mới mặt hiển thị
  useEffect(() => {
    if (!rolling) setDice(makeDice(count, sides));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, sides]);

  // Âm thanh (WebAudio, không cần file)
  const beep = (freq = 600, dur = 0.05, vol = 0.06) => {
    if (!sound) return;
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* trình duyệt chặn âm thanh -> bỏ qua */ }
  };

  const finish = () => {
    clearTimers();
    const final = makeDice(count, sides);
    setDice(final);
    setRolling(false);
    setRemaining(0);
    const sum = final.reduce((a, b) => a + b, 0);
    setHistory((h) => [
      { id: Date.now() + Math.random(), who: who.trim(), dice: final, sides, total: sum },
      ...h,
    ].slice(0, MAX_HISTORY));
    beep(880, 0.15, 0.09);
    setTimeout(() => beep(1175, 0.25, 0.09), 130);
  };

  const roll = () => {
    if (rolling) { finish(); return; } // bấm lần nữa = bỏ qua, ra số ngay
    setRolling(true);
    setRemaining(durationMs);
    const start = Date.now();

    // Lăn nhanh -> chậm dần
    const step = () => {
      const progress = Math.min((Date.now() - start) / durationMs, 1);
      setDice(makeDice(count, sides));
      beep(350 + progress * 250, 0.03, 0.035);
      shuffleRef.current = setTimeout(step, 60 + 260 * progress * progress);
    };
    step();

    countdownRef.current = setInterval(() => {
      setRemaining(Math.max(durationMs - (Date.now() - start), 0));
    }, 100);

    endRef.current = setTimeout(finish, durationMs);
  };
  rollFnRef.current = roll;

  // Phím tắt
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.code === "Space") { e.preventDefault(); rollFnRef.current?.(); }
      if (e.key === "Escape") setBig(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const total = dice.reduce((a, b) => a + b, 0);
  const allSame = !rolling && dice.length >= 2 && dice.every((v) => v === dice[0]);
  const avg = history.length ? (history.reduce((a, h) => a + h.total, 0) / history.length).toFixed(1) : null;
  const progressPct = rolling ? Math.round(((durationMs - remaining) / durationMs) * 100) : 0;
  const dieSize = big ? "w-24 h-24 sm:w-36 sm:h-36" : "w-16 h-16 sm:w-20 sm:h-20";

  const card = (
    <section className={`min-w-0 bg-white rounded-3xl border border-ink/10 shadow-sm p-4 flex flex-col gap-3 ${big ? "w-full max-w-4xl" : ""}`}>
      {/* Tiêu đề + chọn số viên */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-ink flex items-center gap-2">
            <span className="w-7 h-7 grid place-items-center rounded-lg bg-emerald-600 text-white"><Dices className="w-4 h-4" /></span>
            Tung xúc xắc ngẫu nhiên
          </h3>
          <p className="text-xs text-ink/50 mt-1">Chọn số viên, loại xúc xắc và thời gian ra số · Phím Space để tung</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => setSound((s) => !s)} title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            className="w-8 h-8 grid place-items-center rounded-lg bg-ink/5 text-ink/60 hover:text-ink transition">
            {sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button type="button" onClick={() => setBig((b) => !b)} title={big ? "Thu nhỏ (Esc)" : "Chế độ trình chiếu"}
            className="w-8 h-8 grid place-items-center rounded-lg bg-ink/5 text-ink/60 hover:text-ink transition">
            {big ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Cài đặt */}
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        <div>
          <p className="text-[11px] font-semibold text-ink/50 mb-1">Số viên</p>
          <div className="flex max-w-full flex-wrap rounded-xl bg-ink/5 p-1 gap-0.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" disabled={rolling} onClick={() => setCount(n)}
                className={`w-7 h-7 text-xs font-bold rounded-lg transition disabled:opacity-40 ${count === n ? "bg-emerald-600 text-white shadow-sm" : "text-ink/50 hover:text-ink"}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold text-ink/50 mb-1">Loại xúc xắc</p>
          <div className="flex max-w-full flex-wrap rounded-xl bg-ink/5 p-1 gap-0.5">
            {SIDES.map((s) => (
              <button key={s} type="button" disabled={rolling} onClick={() => setSides(s)}
                className={`px-2 h-7 text-xs font-bold rounded-lg transition disabled:opacity-40 ${sides === s ? "bg-emerald-600 text-white shadow-sm" : "text-ink/50 hover:text-ink"}`}>
                {s === 6 ? "6 mặt" : `d${s}`}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold text-ink/50 mb-1 flex items-center gap-1"><Timer className="w-3 h-3" /> Thời gian ra số</p>
          <div className="flex max-w-full flex-wrap rounded-xl bg-ink/5 p-1 gap-0.5">
            {DURATIONS.map((d) => (
              <button key={d.ms} type="button" disabled={rolling} onClick={() => setDurationMs(d.ms)}
                className={`px-2 h-7 text-xs font-bold rounded-lg transition disabled:opacity-40 ${durationMs === d.ms ? "bg-emerald-600 text-white shadow-sm" : "text-ink/50 hover:text-ink"}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <input
        type="text" value={who} onChange={(e) => setWho(e.target.value)} disabled={rolling}
        placeholder="Tên học sinh / nhóm đang tung (không bắt buộc)"
        className="w-full rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />

      {/* Sân khấu xúc xắc */}
      <div className={`relative rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-900 flex flex-wrap items-center justify-center gap-3 py-4 px-2 ${big ? "min-h-[260px]" : "min-h-[120px]"}`}>
        {dice.map((v, i) => <Die key={i} value={v} sides={sides} rolling={rolling} sizeClass={dieSize} />)}
        {rolling && (
          <span className="absolute top-2 right-3 font-display font-bold text-white/90 text-sm tabular-nums">
            Ra số sau {(remaining / 1000).toFixed(1)}s
          </span>
        )}
        {allSame && (
          <span className="absolute top-2 left-3 rounded-full bg-yellow-300 text-emerald-900 text-xs font-bold px-2.5 py-1 animate-bounce">
            {dice.length === 2 ? "ĐÔI!" : `${dice.length} VIÊN GIỐNG NHAU!`}
          </span>
        )}
      </div>

      {/* Thanh tiến trình */}
      <div className="h-1.5 rounded-full bg-ink/10 overflow-hidden">
        <div className="h-full bg-emerald-500 transition-[width] duration-100" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Tổng điểm + nút tung */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink/60">
          TỔNG ĐIỂM{" "}
          <span className={`font-display font-bold text-ink ml-1 ${big ? "text-5xl" : "text-lg"}`}>{rolling ? "…" : total}</span>
        </p>
        <button type="button" onClick={roll}
          className="font-display font-semibold text-sm rounded-2xl px-4 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98] transition shadow-[0_3px_0_rgba(0,0,0,0.18)]">
          {rolling ? "Bỏ qua · ra số ngay" : "Tung xúc xắc"}
        </button>
      </div>

      {/* Lịch sử */}
      <div className="border-t border-ink/10 pt-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-ink/60 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> Lịch sử ({history.length} lượt{avg ? ` · TB ${avg} điểm` : ""})
          </p>
          {history.length > 0 && (
            <button type="button" onClick={() => setHistory([])}
              className="text-xs text-ink/40 hover:text-red-600 flex items-center gap-1 transition">
              <Trash2 className="w-3 h-3" /> Xoá
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-xs text-ink/40">Chưa có lượt tung nào.</p>
        ) : (
          <ul className={`flex flex-col gap-1 overflow-auto pr-1 ${big ? "max-h-56" : "max-h-32"}`}>
            {history.map((h, i) => (
              <li key={h.id} className="flex items-center justify-between gap-2 rounded-lg bg-ink/5 px-2.5 py-1.5 text-xs">
                <span className="text-ink/50 w-6 shrink-0">#{history.length - i}</span>
                <span className="flex-1 truncate font-semibold text-ink">{h.who || "—"}</span>
                <span className="text-ink/60 tabular-nums">{h.dice.join(" + ")}</span>
                <span className="font-display font-bold text-emerald-700 w-10 text-right tabular-nums">= {h.total}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );

  if (big) {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm grid place-items-center p-4 overflow-auto">
        {card}
      </div>
    );
  }
  return card;
}
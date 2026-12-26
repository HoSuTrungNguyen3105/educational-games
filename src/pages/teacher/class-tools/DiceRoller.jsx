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
      className={`${sizeClass} edu-drop-shadow edu-transition-transform ${rolling ? "edu-animate-pulse edu-scale-95" : ""}`}
      aria-label={`Xúc xắc ${value}`}
    >
      <rect x="4" y="4" width="92" height="92" rx="18" className="edu-fill-white edu-stroke-emerald-700" strokeWidth="3" />
      {sides === 6 ? (
        (PIP_LAYOUT[value] || []).map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="10" className="edu-fill-emerald-700" />
        ))
      ) : (
        <text
          x="50" y="50" textAnchor="middle" dominantBaseline="central"
          className="edu-fill-emerald-700 edu-font-bold" style={{ fontSize: value >= 10 ? 46 : 56 }}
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
  const dieSize = big ? "edu-w-24 edu-h-24 edu-sm-w-36 edu-sm-h-36" : "edu-w-16 edu-h-16 edu-sm-w-20 edu-sm-h-20";

  const card = (
    <section className={`edu-min-w-0-179d12 edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-flex edu-flex-col edu-gap-3 ${big ? "edu-w-full edu-max-w-4xl" : ""}`}>
      {/* Tiêu đề + chọn số viên */}
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
        <div>
          <h3 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
            <span className="edu-w-7 edu-h-7 edu-grid edu-place-items-center edu-rounded-lg edu-bg-emerald-600 edu-text-white"><Dices className="edu-w-4 edu-h-4" /></span>
            Tung xúc xắc ngẫu nhiên
          </h3>
          <p className="edu-text-xs edu-text-ink-50 edu-mt-1-cc2c9a">Chọn số viên, loại xúc xắc và thời gian ra số · Phím Space để tung</p>
        </div>
        <div className="edu-flex edu-items-center edu-gap-1 edu-shrink-0">
          <button type="button" onClick={() => setSound((s) => !s)} title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-bg-ink-5 edu-text-ink-60 edu-hover-text-ink edu-transition">
            {sound ? <Volume2 className="edu-w-4 edu-h-4" /> : <VolumeX className="edu-w-4 edu-h-4" />}
          </button>
          <button type="button" onClick={() => setBig((b) => !b)} title={big ? "Thu nhỏ (Esc)" : "Chế độ trình chiếu"}
            className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-lg edu-bg-ink-5 edu-text-ink-60 edu-hover-text-ink edu-transition">
            {big ? <Minimize2 className="edu-w-4 edu-h-4" /> : <Maximize2 className="edu-w-4 edu-h-4" />}
          </button>
        </div>
      </div>

      {/* Cài đặt */}
      <div className="edu-flex edu-flex-wrap edu-gap-x-4 edu-gap-y-3">
        <div>
          <p className="edu-text-11px edu-font-semibold edu-text-ink-50 edu-mb-1">Số viên</p>
          <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1 edu-gap-0-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" disabled={rolling} onClick={() => setCount(n)}
                className={`edu-w-7 edu-h-7 edu-text-xs edu-font-bold edu-rounded-lg edu-transition edu-disabled-opacity-40 ${count === n ? "edu-bg-emerald-600 edu-text-white edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="edu-text-11px edu-font-semibold edu-text-ink-50 edu-mb-1">Loại xúc xắc</p>
          <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1 edu-gap-0-5">
            {SIDES.map((s) => (
              <button key={s} type="button" disabled={rolling} onClick={() => setSides(s)}
                className={`edu-px-2 edu-h-7 edu-text-xs edu-font-bold edu-rounded-lg edu-transition edu-disabled-opacity-40 ${sides === s ? "edu-bg-emerald-600 edu-text-white edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
                {s === 6 ? "6 mặt" : `d${s}`}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="edu-text-11px edu-font-semibold edu-text-ink-50 edu-mb-1 edu-flex edu-items-center edu-gap-1"><Timer className="edu-w-3 edu-h-3" /> Thời gian ra số</p>
          <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1 edu-gap-0-5">
            {DURATIONS.map((d) => (
              <button key={d.ms} type="button" disabled={rolling} onClick={() => setDurationMs(d.ms)}
                className={`edu-px-2 edu-h-7 edu-text-xs edu-font-bold edu-rounded-lg edu-transition edu-disabled-opacity-40 ${durationMs === d.ms ? "edu-bg-emerald-600 edu-text-white edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <input
        type="text" value={who} onChange={(e) => setWho(e.target.value)} disabled={rolling}
        placeholder="Tên học sinh / nhóm đang tung (không bắt buộc)"
        className="edu-w-full edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-placeholder-text-ink-30 edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-emerald-500-40"
      />

      {/* Sân khấu xúc xắc */}
      <div className={`edu-relative edu-rounded-2xl edu-bg-gradient-to-br edu-from-emerald-700 edu-to-emerald-900 edu-flex edu-flex-wrap edu-items-center edu-justify-center edu-gap-3 edu-py-4 edu-px-2 ${big ? "edu-min-h-260px" : "edu-min-h-120px"}`}>
        {dice.map((v, i) => <Die key={i} value={v} sides={sides} rolling={rolling} sizeClass={dieSize} />)}
        {rolling && (
          <span className="edu-absolute edu-top-2 edu-right-3 edu-font-display edu-font-bold edu-text-white-90 edu-text-sm edu-tabular-nums">
            Ra số sau {(remaining / 1000).toFixed(1)}s
          </span>
        )}
        {allSame && (
          <span className="edu-absolute edu-top-2 edu-left-3 edu-rounded-full edu-bg-yellow-300 edu-text-emerald-900 edu-text-xs edu-font-bold edu-px-2-5 edu-py-1 edu-animate-bounce">
            {dice.length === 2 ? "ĐÔI!" : `${dice.length} VIÊN GIỐNG NHAU!`}
          </span>
        )}
      </div>

      {/* Thanh tiến trình */}
      <div className="edu-h-1-5 edu-rounded-full edu-bg-ink-10 edu-overflow-hidden">
        <div className="edu-h-full edu-bg-emerald-500 edu-transition-width edu-duration-100" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Tổng điểm + nút tung */}
      <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2">
        <p className="edu-text-sm edu-font-semibold edu-text-ink-60">
          TỔNG ĐIỂM{" "}
          <span className={`edu-font-display edu-font-bold edu-text-ink edu-ml-1 ${big ? "edu-text-5xl" : "edu-text-lg"}`}>{rolling ? "…" : total}</span>
        </p>
        <button type="button" onClick={roll}
          className="edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-0-98 edu-transition edu-shadow-0-3px-0-rgba-0-0-0-0-18">
          {rolling ? "Bỏ qua · ra số ngay" : "Tung xúc xắc"}
        </button>
      </div>

      {/* Lịch sử */}
      <div className="edu-border-t edu-border-ink-10 edu-pt-3">
        <div className="edu-flex edu-items-center edu-justify-between edu-mb-2">
          <p className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-flex edu-items-center edu-gap-1-5">
            <History className="edu-w-3-5 edu-h-3-5" /> Lịch sử ({history.length} lượt{avg ? ` · TB ${avg} điểm` : ""})
          </p>
          {history.length > 0 && (
            <button type="button" onClick={() => setHistory([])}
              className="edu-text-xs edu-text-ink-40 edu-hover-text-red-600 edu-flex edu-items-center edu-gap-1 edu-transition">
              <Trash2 className="edu-w-3 edu-h-3" /> Xoá
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="edu-text-xs edu-text-ink-40">Chưa có lượt tung nào.</p>
        ) : (
          <ul className={`edu-flex edu-flex-col edu-gap-1 edu-overflow-auto edu-pr-1 ${big ? "edu-max-h-56" : "edu-max-h-32"}`}>
            {history.map((h, i) => (
              <li key={h.id} className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-rounded-lg edu-bg-ink-5 edu-px-2-5 edu-py-1-5 edu-text-xs">
                <span className="edu-text-ink-50 edu-w-6 edu-shrink-0">#{history.length - i}</span>
                <span className="edu-flex-1 edu-truncate edu-font-semibold edu-text-ink">{h.who || "—"}</span>
                <span className="edu-text-ink-60 edu-tabular-nums">{h.dice.join(" + ")}</span>
                <span className="edu-font-display edu-font-bold edu-text-emerald-700 edu-w-10 edu-text-right edu-tabular-nums">= {h.total}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );

  if (big) {
    return (
      <div className="edu-fixed edu-inset-0 edu-z-50 edu-bg-black-70 edu-backdrop-blur-sm edu-grid edu-place-items-center edu-p-4 edu-overflow-auto">
        {card}
      </div>
    );
  }
  return card;
}
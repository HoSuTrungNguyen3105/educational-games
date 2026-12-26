import { useEffect, useRef, useState } from "react";
import { Coins, Volume2, VolumeX, Maximize2, Minimize2, Timer, Trash2, History, Check, X } from "lucide-react";

/**
 * CoinFlip (bản cho giáo viên) — tung 1–5 đồng xu với hiệu ứng lật 3D.
 * - THỜI GIAN RA KẾT QUẢ: 0,5s / 1s / 3s / 5s / 10s, có đếm ngược + thanh tiến trình,
 *   số vòng quay tăng theo thời gian. Bấm lần nữa để "Bỏ qua" ra kết quả ngay.
 * - Đổi tên 2 mặt (vd: Sấp/Ngửa -> Đúng/Sai, Nam/Nữ, Đội A/Đội B)
 * - "Đoán trước" (khi tung 1 xu): chọn mặt học sinh đoán -> báo ĐÚNG / SAI, đếm số lần đoán đúng
 * - Thống kê số lần + tỉ lệ % mỗi mặt (thanh tỉ lệ), chuỗi liên tiếp
 * - Ô nhập tên học sinh / nhóm, lịch sử 20 lượt, nút xoá
 * - Âm thanh (bật/tắt), chế độ trình chiếu, phím Space = tung/bỏ qua, Esc = thoát trình chiếu
 * State nội bộ, không liên quan danh sách lớp.
 */

const DURATIONS = [
  { ms: 500, label: "0,5s" },
  { ms: 1000, label: "1s" },
  { ms: 3000, label: "3s" },
  { ms: 5000, label: "5s" },
  { ms: 10000, label: "10s" },
];
const MAX_HISTORY = 20;
const flipOne = () => (Math.random() < 0.5 ? "sap" : "ngua");

function Coin({ face, pending, flipping, spinKey, durationMs, labels, sizeClass }) {
  // Góc nghỉ: mặt A = 0°, mặt B = 180°. Trong lúc lật, animation quay N vòng
  // (N*360°) cộng thêm 180° nếu mặt đích khác mặt hiện tại -> góc cuối của
  // animation ≡ góc nghỉ của mặt đích, chốt không bị giật hình.
  const restRotation = face === "sap" ? 0 : 180;
  const extraRotation = flipping && pending && pending !== face ? 180 : 0;
  const spins = Math.max(3, Math.round(durationMs / 350));
  const sides = [
    { key: "sap", label: labels.sap, rotate: 0, cls: "edu-from-amber-300 edu-to-yellow-500 edu-text-amber-900" },
    { key: "ngua", label: labels.ngua, rotate: 180, cls: "edu-from-rose-200 edu-to-rose-400 edu-text-rose-900" },
  ];
  return (
    <div style={{ perspective: "600px" }}>
      <div
        key={spinKey}
        className={`edu-relative ${sizeClass}`}
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateY(${restRotation}deg)`,
          animation: flipping ? `ct-coin-spin ${durationMs}ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards` : undefined,
          "--ct-from": `${restRotation}deg`,
          "--ct-extra": `${extraRotation}deg`,
          "--ct-spin": `${spins * 360}deg`,
        }}
      >
        {sides.map((side) => (
          <div
            key={side.key}
            className={`edu-absolute edu-inset-0 edu-rounded-full edu-bg-gradient-to-br ${side.cls} edu-border-4 edu-border-amber-600-50 edu-shadow-lg edu-grid edu-place-items-center edu-font-display edu-font-bold edu-text-xs edu-sm-text-base edu-tracking-wide edu-text-center edu-px-1 edu-leading-tight edu-break-words`}
            style={{ backfaceVisibility: "hidden", transform: `rotateY(${side.rotate}deg)` }}
          >
            {side.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CoinFlip() {
  const [count, setCount] = useState(1);
  const [faces, setFaces] = useState(["sap"]);
  const [pending, setPending] = useState(null); // mảng mặt đích của lượt đang lật
  const [flipping, setFlipping] = useState(false);
  const [spinKey, setSpinKey] = useState(0);
  const [durationMs, setDurationMs] = useState(1000);
  const [remaining, setRemaining] = useState(0);
  const [labels, setLabels] = useState({ sap: "SẤP", ngua: "NGỬA" });
  const [guess, setGuess] = useState(null); // "sap" | "ngua" | null (chỉ khi count = 1)
  const [who, setWho] = useState("");
  const [stats, setStats] = useState({ sap: 0, ngua: 0 });
  const [history, setHistory] = useState([]);
  const [sound, setSound] = useState(true);
  const [big, setBig] = useState(false);

  const countdownRef = useRef(null);
  const endRef = useRef(null);
  const audioRef = useRef(null);
  const pendingRef = useRef(null);
  const flipFnRef = useRef(null);

  const clearTimers = () => {
    clearInterval(countdownRef.current);
    clearTimeout(endRef.current);
  };
  useEffect(() => clearTimers, []);

  // Đổi số đồng xu
  useEffect(() => {
    if (flipping) return;
    setFaces((prev) => {
      const next = prev.slice(0, count);
      while (next.length < count) next.push(flipOne());
      return next;
    });
    if (count > 1) setGuess(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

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
    } catch { /* bị chặn âm thanh -> bỏ qua */ }
  };

  const finish = () => {
    clearTimers();
    const results = pendingRef.current || faces;
    setFaces(results);
    setPending(null);
    setFlipping(false);
    setRemaining(0);
    setStats((s) => ({
      sap: s.sap + results.filter((r) => r === "sap").length,
      ngua: s.ngua + results.filter((r) => r === "ngua").length,
    }));
    setHistory((h) => [
      {
        id: Date.now() + Math.random(),
        who: who.trim(),
        results,
        labels: { ...labels },
        guess: results.length === 1 ? guess : null,
      },
      ...h,
    ].slice(0, MAX_HISTORY));
    beep(880, 0.15, 0.09);
    setTimeout(() => beep(1175, 0.25, 0.09), 130);
  };

  const flip = () => {
    if (flipping) { finish(); return; } // bấm lần nữa = bỏ qua, ra kết quả ngay
    const results = Array.from({ length: count }, flipOne);
    pendingRef.current = results;
    setPending(results);
    setFlipping(true);
    setSpinKey((k) => k + 1);
    setRemaining(durationMs);
    const start = Date.now();
    countdownRef.current = setInterval(() => {
      const left = Math.max(durationMs - (Date.now() - start), 0);
      setRemaining(left);
      beep(300 + (1 - left / durationMs) * 300, 0.03, 0.03);
    }, 100);
    endRef.current = setTimeout(finish, durationMs);
  };
  flipFnRef.current = flip;

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.code === "Space") { e.preventDefault(); flipFnRef.current?.(); }
      if (e.key === "Escape") setBig(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const resetStats = () => { setStats({ sap: 0, ngua: 0 }); setHistory([]); };

  const totalFlips = stats.sap + stats.ngua;
  const pct = (n) => (totalFlips ? Math.round((n / totalFlips) * 100) : 0);
  const progressPct = flipping ? Math.round(((durationMs - remaining) / durationMs) * 100) : 0;
  const coinSize = big ? "edu-w-24 edu-h-24 edu-sm-w-36 edu-sm-h-36" : count > 3 ? "edu-w-14 edu-h-14 edu-sm-w-16 edu-sm-h-16" : "edu-w-20 edu-h-20 edu-sm-w-24 edu-sm-h-24";

  // Chuỗi liên tiếp (theo đồng xu đầu tiên của mỗi lượt)
  let streak = 0;
  if (history.length) {
    const first = history[0].results[0];
    for (const h of history) { if (h.results[0] === first) streak++; else break; }
  }
  const guessed = history.filter((h) => h.guess);
  const guessRight = guessed.filter((h) => h.results[0] === h.guess).length;
  const lastGuess = !flipping && history[0]?.guess ? history[0] : null;
  const lastCorrect = lastGuess ? lastGuess.results[0] === lastGuess.guess : null;

  const card = (
    <section className={`edu-min-w-0-179d12 edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-flex edu-flex-col edu-gap-3 ${big ? "edu-w-full edu-max-w-4xl" : ""}`}>
      <style>{`
        @keyframes ct-coin-spin {
          from { transform: rotateY(var(--ct-from, 0deg)); }
          to { transform: rotateY(calc(var(--ct-from, 0deg) + var(--ct-spin, 1080deg) + var(--ct-extra, 0deg))); }
        }
      `}</style>

      {/* Tiêu đề */}
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
        <div>
          <h3 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
            <span className="edu-w-7 edu-h-7 edu-grid edu-place-items-center edu-rounded-lg edu-bg-amber-500 edu-text-white"><Coins className="edu-w-4 edu-h-4" /></span>
            Tung đồng xu ({labels.sap} / {labels.ngua})
          </h3>
          <p className="edu-text-xs edu-text-ink-50 edu-mt-1-cc2c9a">Lật 3D, chọn thời gian ra kết quả · Phím Space để tung</p>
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
          <p className="edu-text-11px edu-font-semibold edu-text-ink-50 edu-mb-1">Số đồng xu</p>
          <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1 edu-gap-0-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" disabled={flipping} onClick={() => setCount(n)}
                className={`edu-w-7 edu-h-7 edu-text-xs edu-font-bold edu-rounded-lg edu-transition edu-disabled-opacity-40 ${count === n ? "edu-bg-amber-500 edu-text-white edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="edu-text-11px edu-font-semibold edu-text-ink-50 edu-mb-1 edu-flex edu-items-center edu-gap-1"><Timer className="edu-w-3 edu-h-3" /> Thời gian ra kết quả</p>
          <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1 edu-gap-0-5">
            {DURATIONS.map((d) => (
              <button key={d.ms} type="button" disabled={flipping} onClick={() => setDurationMs(d.ms)}
                className={`edu-px-2 edu-h-7 edu-text-xs edu-font-bold edu-rounded-lg edu-transition edu-disabled-opacity-40 ${durationMs === d.ms ? "edu-bg-amber-500 edu-text-white edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2">
        <input type="text" value={labels.sap} maxLength={8} disabled={flipping}
          onChange={(e) => setLabels((l) => ({ ...l, sap: e.target.value.toUpperCase() || "SẤP" }))}
          title="Tên mặt thứ nhất"
          className="edu-min-w-0-179d12 edu-flex-1-1-130px edu-rounded-xl edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-amber-500-40" />
        <input type="text" value={labels.ngua} maxLength={8} disabled={flipping}
          onChange={(e) => setLabels((l) => ({ ...l, ngua: e.target.value.toUpperCase() || "NGỬA" }))}
          title="Tên mặt thứ hai"
          className="edu-min-w-0-179d12 edu-flex-1-1-130px edu-rounded-xl edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-amber-500-40" />
        <input type="text" value={who} onChange={(e) => setWho(e.target.value)} disabled={flipping}
          placeholder="Tên học sinh / nhóm"
          className="edu-min-w-0-179d12 edu-flex-2-1-190px edu-rounded-xl edu-border edu-border-ink-10 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-placeholder-text-ink-30 edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-amber-500-40" />
      </div>

      {/* Đoán trước */}
      {count === 1 && (
        <div className="edu-flex edu-items-center edu-gap-2 edu-flex-wrap">
          <span className="edu-text-11px edu-font-semibold edu-text-ink-50">Học sinh đoán:</span>
          {[["sap", labels.sap], ["ngua", labels.ngua]].map(([k, lb]) => (
            <button key={k} type="button" disabled={flipping} onClick={() => setGuess((g) => (g === k ? null : k))}
              className={`edu-px-3 edu-h-7 edu-text-xs edu-font-bold edu-rounded-lg edu-border edu-transition edu-disabled-opacity-40 ${guess === k ? "edu-bg-amber-500 edu-border-amber-500 edu-text-white" : "edu-border-ink-15 edu-text-ink-60 edu-hover-text-ink"}`}>
              {lb}
            </button>
          ))}
          {guessed.length > 0 && (
            <span className="edu-text-xs edu-text-ink-50 edu-ml-auto">Đoán đúng <b className="edu-text-ink">{guessRight}/{guessed.length}</b></span>
          )}
        </div>
      )}

      {/* Sân khấu */}
      <div className={`edu-relative edu-rounded-2xl edu-bg-paper2-70 edu-flex edu-flex-wrap edu-items-center edu-justify-center edu-gap-4 edu-py-4 edu-px-2 ${big ? "edu-min-h-260px" : "edu-min-h-120px"}`}>
        {faces.map((f, i) => (
          <Coin key={i} face={f} pending={pending ? pending[i] : null} flipping={flipping}
            spinKey={spinKey} durationMs={durationMs} labels={labels} sizeClass={coinSize} />
        ))}
        {flipping && (
          <span className="edu-absolute edu-top-2 edu-right-3 edu-font-display edu-font-bold edu-text-ink-70 edu-text-sm edu-tabular-nums">
            Ra kết quả sau {(remaining / 1000).toFixed(1)}s
          </span>
        )}
        {lastGuess && (
          <span className={`edu-absolute edu-top-2 edu-left-3 edu-rounded-full edu-text-xs edu-font-bold edu-px-2-5 edu-py-1 edu-flex edu-items-center edu-gap-1 edu-text-white ${lastCorrect ? "edu-bg-emerald-600" : "edu-bg-rose-500"}`}>
            {lastCorrect ? <><Check className="edu-w-3 edu-h-3" /> ĐOÁN ĐÚNG!</> : <><X className="edu-w-3 edu-h-3" /> ĐOÁN SAI</>}
          </span>
        )}
      </div>

      {/* Tiến trình */}
      <div className="edu-h-1-5 edu-rounded-full edu-bg-ink-10 edu-overflow-hidden">
        <div className="edu-h-full edu-bg-amber-500 edu-transition-width edu-duration-100" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Thống kê + nút */}
      <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-flex-wrap">
        <div className="edu-text-sm edu-text-ink-60 edu-flex-1 edu-min-w-min-200px-100">
          <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
            <span><span className="edu-inline-block edu-w-2-5 edu-h-2-5 edu-rounded-full edu-bg-amber-500 edu-mr-1" />{labels.sap} <b className="edu-text-ink">{stats.sap}</b> <span className="edu-text-xs">({pct(stats.sap)}%)</span></span>
            <span><span className="edu-inline-block edu-w-2-5 edu-h-2-5 edu-rounded-full edu-bg-rose-400 edu-mr-1" />{labels.ngua} <b className="edu-text-ink">{stats.ngua}</b> <span className="edu-text-xs">({pct(stats.ngua)}%)</span></span>
            {streak >= 2 && <span className="edu-text-xs edu-font-semibold edu-text-amber-700">Chuỗi {streak} lần liên tiếp</span>}
          </div>
          <div className="edu-mt-1-5 edu-h-2 edu-rounded-full edu-bg-ink-10 edu-overflow-hidden edu-flex">
            <div className="edu-bg-amber-500 edu-transition-all" style={{ width: `${totalFlips ? pct(stats.sap) : 50}%`, opacity: totalFlips ? 1 : 0.25 }} />
            <div className="edu-bg-rose-400 edu-transition-all" style={{ width: `${totalFlips ? 100 - pct(stats.sap) : 50}%`, opacity: totalFlips ? 1 : 0.25 }} />
          </div>
        </div>
        <button type="button" onClick={flip}
          className="edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-amber-500 edu-text-white edu-hover-bg-amber-600 edu-active-scale-0-98 edu-transition edu-shadow-0-3px-0-rgba-0-0-0-0-18">
          {flipping ? "Bỏ qua · ra ngay" : "Tung đồng xu"}
        </button>
      </div>

      {/* Lịch sử */}
      <div className="edu-border-t edu-border-ink-10 edu-pt-3">
        <div className="edu-flex edu-items-center edu-justify-between edu-mb-2">
          <p className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-flex edu-items-center edu-gap-1-5">
            <History className="edu-w-3-5 edu-h-3-5" /> Lịch sử ({history.length} lượt · {totalFlips} lần tung)
          </p>
          {(history.length > 0 || totalFlips > 0) && (
            <button type="button" onClick={resetStats}
              className="edu-text-xs edu-text-ink-40 edu-hover-text-red-600 edu-flex edu-items-center edu-gap-1 edu-transition">
              <Trash2 className="edu-w-3 edu-h-3" /> Đặt lại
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
                <span className="edu-text-ink-70 edu-font-semibold">{h.results.map((r) => h.labels[r]).join(" · ")}</span>
                {h.guess && (
                  h.results[0] === h.guess
                    ? <Check className="edu-w-3-5 edu-h-3-5 edu-text-emerald-600" />
                    : <X className="edu-w-3-5 edu-h-3-5 edu-text-rose-500" />
                )}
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
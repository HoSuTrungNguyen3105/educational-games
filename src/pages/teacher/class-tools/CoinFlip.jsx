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
    { key: "sap", label: labels.sap, rotate: 0, cls: "from-amber-300 to-yellow-500 text-amber-900" },
    { key: "ngua", label: labels.ngua, rotate: 180, cls: "from-rose-200 to-rose-400 text-rose-900" },
  ];
  return (
    <div style={{ perspective: "600px" }}>
      <div
        key={spinKey}
        className={`relative ${sizeClass}`}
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
            className={`absolute inset-0 rounded-full bg-gradient-to-br ${side.cls} border-4 border-amber-600/50 shadow-lg grid place-items-center font-display font-bold text-xs sm:text-base tracking-wide text-center px-1 leading-tight break-words`}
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
  const coinSize = big ? "w-24 h-24 sm:w-36 sm:h-36" : count > 3 ? "w-14 h-14 sm:w-16 sm:h-16" : "w-20 h-20 sm:w-24 sm:h-24";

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
    <section className={`min-w-0 bg-white rounded-3xl border border-ink/10 shadow-sm p-4 flex flex-col gap-3 ${big ? "w-full max-w-4xl" : ""}`}>
      <style>{`
        @keyframes ct-coin-spin {
          from { transform: rotateY(var(--ct-from, 0deg)); }
          to { transform: rotateY(calc(var(--ct-from, 0deg) + var(--ct-spin, 1080deg) + var(--ct-extra, 0deg))); }
        }
      `}</style>

      {/* Tiêu đề */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-ink flex items-center gap-2">
            <span className="w-7 h-7 grid place-items-center rounded-lg bg-amber-500 text-white"><Coins className="w-4 h-4" /></span>
            Tung đồng xu ({labels.sap} / {labels.ngua})
          </h3>
          <p className="text-xs text-ink/50 mt-1">Lật 3D, chọn thời gian ra kết quả · Phím Space để tung</p>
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
          <p className="text-[11px] font-semibold text-ink/50 mb-1">Số đồng xu</p>
          <div className="flex max-w-full flex-wrap rounded-xl bg-ink/5 p-1 gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" disabled={flipping} onClick={() => setCount(n)}
                className={`w-7 h-7 text-xs font-bold rounded-lg transition disabled:opacity-40 ${count === n ? "bg-amber-500 text-white shadow-sm" : "text-ink/50 hover:text-ink"}`}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold text-ink/50 mb-1 flex items-center gap-1"><Timer className="w-3 h-3" /> Thời gian ra kết quả</p>
          <div className="flex max-w-full flex-wrap rounded-xl bg-ink/5 p-1 gap-0.5">
            {DURATIONS.map((d) => (
              <button key={d.ms} type="button" disabled={flipping} onClick={() => setDurationMs(d.ms)}
                className={`px-2 h-7 text-xs font-bold rounded-lg transition disabled:opacity-40 ${durationMs === d.ms ? "bg-amber-500 text-white shadow-sm" : "text-ink/50 hover:text-ink"}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input type="text" value={labels.sap} maxLength={8} disabled={flipping}
          onChange={(e) => setLabels((l) => ({ ...l, sap: e.target.value.toUpperCase() || "SẤP" }))}
          title="Tên mặt thứ nhất"
          className="min-w-0 flex-[1_1_130px] rounded-xl border border-ink/10 px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500/40" />
        <input type="text" value={labels.ngua} maxLength={8} disabled={flipping}
          onChange={(e) => setLabels((l) => ({ ...l, ngua: e.target.value.toUpperCase() || "NGỬA" }))}
          title="Tên mặt thứ hai"
          className="min-w-0 flex-[1_1_130px] rounded-xl border border-ink/10 px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-amber-500/40" />
        <input type="text" value={who} onChange={(e) => setWho(e.target.value)} disabled={flipping}
          placeholder="Tên học sinh / nhóm"
          className="min-w-0 flex-[2_1_190px] rounded-xl border border-ink/10 px-3 py-2 text-sm text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-amber-500/40" />
      </div>

      {/* Đoán trước */}
      {count === 1 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-ink/50">Học sinh đoán:</span>
          {[["sap", labels.sap], ["ngua", labels.ngua]].map(([k, lb]) => (
            <button key={k} type="button" disabled={flipping} onClick={() => setGuess((g) => (g === k ? null : k))}
              className={`px-3 h-7 text-xs font-bold rounded-lg border transition disabled:opacity-40 ${guess === k ? "bg-amber-500 border-amber-500 text-white" : "border-ink/15 text-ink/60 hover:text-ink"}`}>
              {lb}
            </button>
          ))}
          {guessed.length > 0 && (
            <span className="text-xs text-ink/50 ml-auto">Đoán đúng <b className="text-ink">{guessRight}/{guessed.length}</b></span>
          )}
        </div>
      )}

      {/* Sân khấu */}
      <div className={`relative rounded-2xl bg-paper2/70 flex flex-wrap items-center justify-center gap-4 py-4 px-2 ${big ? "min-h-[260px]" : "min-h-[120px]"}`}>
        {faces.map((f, i) => (
          <Coin key={i} face={f} pending={pending ? pending[i] : null} flipping={flipping}
            spinKey={spinKey} durationMs={durationMs} labels={labels} sizeClass={coinSize} />
        ))}
        {flipping && (
          <span className="absolute top-2 right-3 font-display font-bold text-ink/70 text-sm tabular-nums">
            Ra kết quả sau {(remaining / 1000).toFixed(1)}s
          </span>
        )}
        {lastGuess && (
          <span className={`absolute top-2 left-3 rounded-full text-xs font-bold px-2.5 py-1 flex items-center gap-1 text-white ${lastCorrect ? "bg-emerald-600" : "bg-rose-500"}`}>
            {lastCorrect ? <><Check className="w-3 h-3" /> ĐOÁN ĐÚNG!</> : <><X className="w-3 h-3" /> ĐOÁN SAI</>}
          </span>
        )}
      </div>

      {/* Tiến trình */}
      <div className="h-1.5 rounded-full bg-ink/10 overflow-hidden">
        <div className="h-full bg-amber-500 transition-[width] duration-100" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Thống kê + nút */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-sm text-ink/60 flex-1 min-w-[min(200px,100%)]">
          <div className="flex items-center gap-3 flex-wrap">
            <span><span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 mr-1" />{labels.sap} <b className="text-ink">{stats.sap}</b> <span className="text-xs">({pct(stats.sap)}%)</span></span>
            <span><span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-400 mr-1" />{labels.ngua} <b className="text-ink">{stats.ngua}</b> <span className="text-xs">({pct(stats.ngua)}%)</span></span>
            {streak >= 2 && <span className="text-xs font-semibold text-amber-700">Chuỗi {streak} lần liên tiếp</span>}
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-ink/10 overflow-hidden flex">
            <div className="bg-amber-500 transition-all" style={{ width: `${totalFlips ? pct(stats.sap) : 50}%`, opacity: totalFlips ? 1 : 0.25 }} />
            <div className="bg-rose-400 transition-all" style={{ width: `${totalFlips ? 100 - pct(stats.sap) : 50}%`, opacity: totalFlips ? 1 : 0.25 }} />
          </div>
        </div>
        <button type="button" onClick={flip}
          className="font-display font-semibold text-sm rounded-2xl px-4 py-2.5 bg-amber-500 text-white hover:bg-amber-600 active:scale-[0.98] transition shadow-[0_3px_0_rgba(0,0,0,0.18)]">
          {flipping ? "Bỏ qua · ra ngay" : "Tung đồng xu"}
        </button>
      </div>

      {/* Lịch sử */}
      <div className="border-t border-ink/10 pt-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-ink/60 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> Lịch sử ({history.length} lượt · {totalFlips} lần tung)
          </p>
          {(history.length > 0 || totalFlips > 0) && (
            <button type="button" onClick={resetStats}
              className="text-xs text-ink/40 hover:text-red-600 flex items-center gap-1 transition">
              <Trash2 className="w-3 h-3" /> Đặt lại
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
                <span className="text-ink/70 font-semibold">{h.results.map((r) => h.labels[r]).join(" · ")}</span>
                {h.guess && (
                  h.results[0] === h.guess
                    ? <Check className="w-3.5 h-3.5 text-emerald-600" />
                    : <X className="w-3.5 h-3.5 text-rose-500" />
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
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm grid place-items-center p-4 overflow-auto">
        {card}
      </div>
    );
  }
  return card;
}
import { useEffect, useRef, useState } from "react";
import { Coins, Volume2, VolumeX, Maximize2, Minimize2, Timer, Trash2, History, Check, X } from "lucide-react";

import { Button, Input } from "../../../components/ui";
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
    { key: "sap", label: labels.sap, rotate: 0, cls: "class-tools-coin-flip__cls" },
    { key: "ngua", label: labels.ngua, rotate: 180, cls: "class-tools-coin-flip__cls--2" },
  ];
  return (
    <div style={{ perspective: "600px" }}>
      <div
        key={spinKey}
        className={`class-tools-coin-flip__block admin-relative ${sizeClass}`}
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
            className={`class-tools-coin-flip__panel admin-gradient-surface admin-bg-surface admin-pill ${side.cls} class-tools-coin-flip__grid admin-flat-shadow`}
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
  const coinSize = big ? "class-tools-coin-flip__coin-size" : count > 3 ? "class-tools-coin-flip__coin-size--2" : "class-tools-coin-flip__coin-size--3";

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
    <section className={`class-tools-coin-flip__section admin-flat-shadow admin-flex-row admin-min-width-zero admin-bg-surface ${big ? "class-tools-coin-flip__section--2" : ""}`}>
      <style>{`
        @keyframes ct-coin-spin {
          from { transform: rotateY(var(--ct-from, 0deg)); }
          to { transform: rotateY(calc(var(--ct-from, 0deg) + var(--ct-spin, 1080deg) + var(--ct-extra, 0deg))); }
        }
      `}</style>

      {/* Tiêu đề */}
      <div className="class-tools-coin-flip__layout admin-flex-row">
        <div>
          <h3 className="class-tools-coin-flip__subsection-title admin-flex-row">
            <span className="class-tools-coin-flip__badge admin-white-text admin-bg-surface admin-accent-surface"><Coins className="class-tools-coin-flip__coins" /></span>
            Tung đồng xu ({labels.sap} / {labels.ngua})
          </h3>
          <p className="class-tools-coin-flip__text admin-muted-text">Lật 3D, chọn thời gian ra kết quả · Phím Space để tung</p>
        </div>
        <div className="class-tools-coin-flip__layout--2 admin-flex-row">
          <Button type="button" onClick={() => setSound((s) => !s)} title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            className="class-tools-coin-flip__button admin-muted-text admin-bg-surface admin-accent-surface">
            {sound ? <Volume2 className="class-tools-coin-flip__volume2" /> : <VolumeX className="class-tools-coin-flip__volume-x" />}
          </Button>
          <Button type="button" onClick={() => setBig((b) => !b)} title={big ? "Thu nhỏ (Esc)" : "Chế độ trình chiếu"}
            className="class-tools-coin-flip__button admin-muted-text admin-bg-surface admin-accent-surface">
            {big ? <Minimize2 className="class-tools-coin-flip__minimize2" /> : <Maximize2 className="class-tools-coin-flip__maximize2" />}
          </Button>
        </div>
      </div>

      {/* Cài đặt */}
      <div className="class-tools-coin-flip__layout--3 admin-flex-row">
        <div>
          <p className="class-tools-coin-flip__text--2 admin-muted-text">Số đồng xu</p>
          <div className="class-tools-coin-flip__layout--4 admin-flex-row admin-bg-surface admin-accent-surface">
            {[1, 2, 3, 4, 5].map((n) => (
              <Button key={n} type="button" disabled={flipping} onClick={() => setCount(n)}
                className={`class-tools-coin-flip__button--2 ${count === n ? "class-tools-coin-flip__button--3 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-coin-flip__button--4 admin-muted-text"}`}>
                {n}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="class-tools-coin-flip__text--3 admin-muted-text admin-flex-row"><Timer className="class-tools-coin-flip__timer" /> Thời gian ra kết quả</p>
          <div className="class-tools-coin-flip__layout--4 admin-flex-row admin-bg-surface admin-accent-surface">
            {DURATIONS.map((d) => (
              <Button key={d.ms} type="button" disabled={flipping} onClick={() => setDurationMs(d.ms)}
                className={`class-tools-coin-flip__button--5 ${durationMs === d.ms ? "class-tools-coin-flip__button--3 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-coin-flip__button--4 admin-muted-text"}`}>
                {d.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="class-tools-coin-flip__layout--5 admin-flex-row">
        <Input variant="plain" eventChange type="text" value={labels.sap} maxLength={8} disabled={flipping}
          onChange={(e) => setLabels((l) => ({ ...l, sap: e.target.value.toUpperCase() || "SẤP" }))}
          title="Tên mặt thứ nhất"
          className="class-tools-coin-flip__field admin-min-width-zero" />
        <Input variant="plain" eventChange type="text" value={labels.ngua} maxLength={8} disabled={flipping}
          onChange={(e) => setLabels((l) => ({ ...l, ngua: e.target.value.toUpperCase() || "NGỬA" }))}
          title="Tên mặt thứ hai"
          className="class-tools-coin-flip__field admin-min-width-zero" />
        <Input variant="plain" eventChange type="text" value={who} onChange={(e) => setWho(e.target.value)} disabled={flipping}
          placeholder="Tên học sinh / nhóm"
          className="class-tools-coin-flip__field--2 admin-min-width-zero" />
      </div>

      {/* Đoán trước */}
      {count === 1 && (
        <div className="class-tools-coin-flip__layout--6 admin-flex-row">
          <span className="class-tools-coin-flip__text--4 admin-muted-text">Học sinh đoán:</span>
          {[["sap", labels.sap], ["ngua", labels.ngua]].map(([k, lb]) => (
            <Button key={k} type="button" disabled={flipping} onClick={() => setGuess((g) => (g === k ? null : k))}
              className={`class-tools-coin-flip__button--6 ${guess === k ? "class-tools-coin-flip__button--7 admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-coin-flip__button--8 admin-muted-text"}`}>
              {lb}
            </Button>
          ))}
          {guessed.length > 0 && (
            <span className="class-tools-coin-flip__text--5 admin-muted-text">Đoán đúng <b className="class-tools-coin-flip__text--6">{guessRight}/{guessed.length}</b></span>
          )}
        </div>
      )}

      {/* Sân khấu */}
      <div className={`class-tools-coin-flip__layout--7 admin-flex-row admin-relative admin-bg-surface ${big ? "class-tools-coin-flip__block--2" : "class-tools-coin-flip__block--3"}`}>
        {faces.map((f, i) => (
          <Coin key={i} face={f} pending={pending ? pending[i] : null} flipping={flipping}
            spinKey={spinKey} durationMs={durationMs} labels={labels} sizeClass={coinSize} />
        ))}
        {flipping && (
          <span className="class-tools-coin-flip__text--7 admin-muted-text">
            Ra kết quả sau {(remaining / 1000).toFixed(1)}s
          </span>
        )}
        {lastGuess && (
          <span className={`class-tools-coin-flip__text--8 admin-flex-row admin-white-text admin-pill ${lastCorrect ? "class-tools-coin-flip__text--9 admin-bg-surface admin-accent-surface" : "class-tools-coin-flip__text--10 admin-bg-surface admin-accent-surface"}`}>
            {lastCorrect ? <><Check className="class-tools-coin-flip__check" /> ĐOÁN ĐÚNG!</> : <><X className="class-tools-coin-flip__x" /> ĐOÁN SAI</>}
          </span>
        )}
      </div>

      {/* Tiến trình */}
      <div className="class-tools-coin-flip__panel--2 admin-bg-surface admin-accent-surface admin-pill">
        <div className="class-tools-coin-flip__panel--3 admin-bg-surface admin-accent-surface" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Thống kê + nút */}
      <div className="class-tools-coin-flip__layout--8 admin-flex-row">
        <div className="class-tools-coin-flip__text--11 admin-muted-text admin-flex-grow">
          <div className="class-tools-coin-flip__layout--9 admin-flex-row">
            <span><span className="class-tools-coin-flip__badge--2 admin-bg-surface admin-accent-surface admin-pill" />{labels.sap} <b className="class-tools-coin-flip__text--6">{stats.sap}</b> <span className="class-tools-coin-flip__text--12">({pct(stats.sap)}%)</span></span>
            <span><span className="class-tools-coin-flip__badge--3 admin-bg-surface admin-accent-surface admin-pill" />{labels.ngua} <b className="class-tools-coin-flip__text--6">{stats.ngua}</b> <span className="class-tools-coin-flip__text--12">({pct(stats.ngua)}%)</span></span>
            {streak >= 2 && <span className="class-tools-coin-flip__text--13">Chuỗi {streak} lần liên tiếp</span>}
          </div>
          <div className="class-tools-coin-flip__layout--10 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
            <div className="class-tools-coin-flip__panel--4 admin-bg-surface admin-accent-surface" style={{ width: `${totalFlips ? pct(stats.sap) : 50}%`, opacity: totalFlips ? 1 : 0.25 }} />
            <div className="class-tools-coin-flip__panel--5 admin-bg-surface admin-accent-surface" style={{ width: `${totalFlips ? 100 - pct(stats.sap) : 50}%`, opacity: totalFlips ? 1 : 0.25 }} />
          </div>
        </div>
        <Button type="button" onClick={flip}
          className="class-tools-coin-flip__button--9 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface">
          {flipping ? "Bỏ qua · ra ngay" : "Tung đồng xu"}
        </Button>
      </div>

      {/* Lịch sử */}
      <div className="class-tools-coin-flip__panel--6">
        <div className="class-tools-coin-flip__layout--11 admin-flex-row">
          <p className="class-tools-coin-flip__text--14 admin-muted-text admin-flex-row">
            <History className="class-tools-coin-flip__history" /> Lịch sử ({history.length} lượt · {totalFlips} lần tung)
          </p>
          {(history.length > 0 || totalFlips > 0) && (
            <Button type="button" onClick={resetStats}
              className="class-tools-coin-flip__button--10 admin-muted-text admin-flex-row">
              <Trash2 className="class-tools-coin-flip__trash2" /> Đặt lại
            </Button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="class-tools-coin-flip__text--15 admin-muted-text">Chưa có lượt tung nào.</p>
        ) : (
          <ul className={`class-tools-coin-flip__list admin-flex-row ${big ? "class-tools-coin-flip__list--2" : "class-tools-coin-flip__list--3"}`}>
            {history.map((h, i) => (
              <li key={h.id} className="class-tools-coin-flip__list-item admin-flex-row admin-bg-surface admin-accent-surface">
                <span className="class-tools-coin-flip__text--16 admin-muted-text">#{history.length - i}</span>
                <span className="class-tools-coin-flip__text--17 admin-flex-grow">{h.who || "—"}</span>
                <span className="class-tools-coin-flip__text--18 admin-muted-text">{h.results.map((r) => h.labels[r]).join(" · ")}</span>
                {h.guess && (
                  h.results[0] === h.guess
                    ? <Check className="class-tools-coin-flip__check--2" />
                    : <X className="class-tools-coin-flip__x--2" />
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
      <div className="class-tools-coin-flip__grid--2 admin-bg-surface admin-accent-surface">
        {card}
      </div>
    );
  }
  return card;
}
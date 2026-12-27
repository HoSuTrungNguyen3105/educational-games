import { useEffect, useRef, useState } from "react";
import { Dices, Volume2, VolumeX, Maximize2, Minimize2, Timer, Trash2, History } from "lucide-react";
import { randomInt } from "./randomUtils.js";

import { Button, Input } from "../../../components/ui";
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
      className={`${sizeClass} class-tools-dice-roller__icon ${rolling ? "class-tools-dice-roller__icon--2" : ""}`}
      aria-label={`Xúc xắc ${value}`}
    >
      <rect x="4" y="4" width="92" height="92" rx="18" className="class-tools-dice-roller__block" strokeWidth="3" />
      {sides === 6 ? (
        (PIP_LAYOUT[value] || []).map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="10" className="class-tools-dice-roller__block--2" />
        ))
      ) : (
        <text
          x="50" y="50" textAnchor="middle" dominantBaseline="central"
          className="class-tools-dice-roller__block--3" style={{ fontSize: value >= 10 ? 46 : 56 }}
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
  const dieSize = big ? "class-tools-dice-roller__die-size" : "class-tools-dice-roller__die-size--2";

  const card = (
    <section className={`class-tools-dice-roller__section admin-flat-shadow admin-flex-row admin-min-width-zero admin-bg-surface ${big ? "class-tools-dice-roller__section--2" : ""}`}>
      {/* Tiêu đề + chọn số viên */}
      <div className="class-tools-dice-roller__layout admin-flex-row">
        <div>
          <h3 className="class-tools-dice-roller__subsection-title admin-flex-row">
            <span className="class-tools-dice-roller__badge admin-white-text admin-bg-surface admin-accent-surface"><Dices className="class-tools-dice-roller__dices" /></span>
            Tung xúc xắc ngẫu nhiên
          </h3>
          <p className="class-tools-dice-roller__text admin-muted-text">Chọn số viên, loại xúc xắc và thời gian ra số · Phím Space để tung</p>
        </div>
        <div className="class-tools-dice-roller__layout--2 admin-flex-row">
          <Button type="button" onClick={() => setSound((s) => !s)} title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            className="class-tools-dice-roller__button admin-muted-text admin-bg-surface admin-accent-surface">
            {sound ? <Volume2 className="class-tools-dice-roller__volume2" /> : <VolumeX className="class-tools-dice-roller__volume-x" />}
          </Button>
          <Button type="button" onClick={() => setBig((b) => !b)} title={big ? "Thu nhỏ (Esc)" : "Chế độ trình chiếu"}
            className="class-tools-dice-roller__button admin-muted-text admin-bg-surface admin-accent-surface">
            {big ? <Minimize2 className="class-tools-dice-roller__minimize2" /> : <Maximize2 className="class-tools-dice-roller__maximize2" />}
          </Button>
        </div>
      </div>

      {/* Cài đặt */}
      <div className="class-tools-dice-roller__layout--3 admin-flex-row">
        <div>
          <p className="class-tools-dice-roller__text--2 admin-muted-text">Số viên</p>
          <div className="class-tools-dice-roller__layout--4 admin-flex-row admin-bg-surface admin-accent-surface">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Button key={n} type="button" disabled={rolling} onClick={() => setCount(n)}
                className={`class-tools-dice-roller__button--2 ${count === n ? "class-tools-dice-roller__button--3 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-dice-roller__button--4 admin-muted-text"}`}>
                {n}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="class-tools-dice-roller__text--2 admin-muted-text">Loại xúc xắc</p>
          <div className="class-tools-dice-roller__layout--4 admin-flex-row admin-bg-surface admin-accent-surface">
            {SIDES.map((s) => (
              <Button key={s} type="button" disabled={rolling} onClick={() => setSides(s)}
                className={`class-tools-dice-roller__button--5 ${sides === s ? "class-tools-dice-roller__button--3 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-dice-roller__button--4 admin-muted-text"}`}>
                {s === 6 ? "6 mặt" : `d${s}`}
              </Button>
            ))}
          </div>
        </div>
        <div>
          <p className="class-tools-dice-roller__text--3 admin-muted-text admin-flex-row"><Timer className="class-tools-dice-roller__timer" /> Thời gian ra số</p>
          <div className="class-tools-dice-roller__layout--4 admin-flex-row admin-bg-surface admin-accent-surface">
            {DURATIONS.map((d) => (
              <Button key={d.ms} type="button" disabled={rolling} onClick={() => setDurationMs(d.ms)}
                className={`class-tools-dice-roller__button--5 ${durationMs === d.ms ? "class-tools-dice-roller__button--3 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-dice-roller__button--4 admin-muted-text"}`}>
                {d.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <Input variant="plain" eventChange
        type="text" value={who} onChange={(e) => setWho(e.target.value)} disabled={rolling}
        placeholder="Tên học sinh / nhóm đang tung (không bắt buộc)"
        className="class-tools-dice-roller__field admin-bg-surface"
      />

      {/* Sân khấu xúc xắc */}
      <div className={`class-tools-dice-roller__layout--5 admin-gradient-surface admin-flex-row admin-relative admin-bg-surface ${big ? "class-tools-dice-roller__block--4" : "class-tools-dice-roller__block--5"}`}>
        {dice.map((v, i) => <Die key={i} value={v} sides={sides} rolling={rolling} sizeClass={dieSize} />)}
        {rolling && (
          <span className="class-tools-dice-roller__text--4">
            Ra số sau {(remaining / 1000).toFixed(1)}s
          </span>
        )}
        {allSame && (
          <span className="class-tools-dice-roller__badge--2 admin-bg-surface admin-pill">
            {dice.length === 2 ? "ĐÔI!" : `${dice.length} VIÊN GIỐNG NHAU!`}
          </span>
        )}
      </div>

      {/* Thanh tiến trình */}
      <div className="class-tools-dice-roller__panel admin-bg-surface admin-accent-surface admin-pill">
        <div className="class-tools-dice-roller__panel--2 admin-bg-surface admin-accent-surface" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Tổng điểm + nút tung */}
      <div className="class-tools-dice-roller__layout--6 admin-flex-row">
        <p className="class-tools-dice-roller__text--5 admin-muted-text">
          TỔNG ĐIỂM{" "}
          <span className={`class-tools-dice-roller__text--6 ${big ? "class-tools-dice-roller__text--7" : "class-tools-dice-roller__text--8"}`}>{rolling ? "…" : total}</span>
        </p>
        <Button type="button" onClick={roll}
          className="class-tools-dice-roller__button--6 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface">
          {rolling ? "Bỏ qua · ra số ngay" : "Tung xúc xắc"}
        </Button>
      </div>

      {/* Lịch sử */}
      <div className="class-tools-dice-roller__panel--3">
        <div className="class-tools-dice-roller__layout--7 admin-flex-row">
          <p className="class-tools-dice-roller__text--9 admin-muted-text admin-flex-row">
            <History className="class-tools-dice-roller__history" /> Lịch sử ({history.length} lượt{avg ? ` · TB ${avg} điểm` : ""})
          </p>
          {history.length > 0 && (
            <Button type="button" onClick={() => setHistory([])}
              className="class-tools-dice-roller__button--7 admin-muted-text admin-flex-row">
              <Trash2 className="class-tools-dice-roller__trash2" /> Xoá
            </Button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="class-tools-dice-roller__text--10 admin-muted-text">Chưa có lượt tung nào.</p>
        ) : (
          <ul className={`class-tools-dice-roller__list admin-flex-row ${big ? "class-tools-dice-roller__list--2" : "class-tools-dice-roller__list--3"}`}>
            {history.map((h, i) => (
              <li key={h.id} className="class-tools-dice-roller__list-item admin-flex-row admin-bg-surface admin-accent-surface">
                <span className="class-tools-dice-roller__text--11 admin-muted-text">#{history.length - i}</span>
                <span className="class-tools-dice-roller__text--12 admin-flex-grow">{h.who || "—"}</span>
                <span className="class-tools-dice-roller__text--13 admin-muted-text">{h.dice.join(" + ")}</span>
                <span className="class-tools-dice-roller__text--14">= {h.total}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );

  if (big) {
    return (
      <div className="class-tools-dice-roller__grid admin-bg-surface admin-accent-surface">
        {card}
      </div>
    );
  }
  return card;
}
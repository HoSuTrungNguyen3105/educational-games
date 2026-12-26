import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Hash, Maximize2, X, Undo2, Copy, Volume2, VolumeX, ChevronDown } from "lucide-react";
import { Checkbox, Input } from "../../../components/ui";
import { randomInt } from "./randomUtils.js";
import { formatNumberVN } from "../../../lib/formatVi.js";

/**
 * NumberDraw — bốc thăm số ngẫu nhiên cho lớp học.
 *
 * Tính năng:
 *  - Khoảng Từ–Đến, "Không lặp lại", hiện số còn lại.
 *  - Thời gian quay số tuỳ chỉnh (0–15 giây), quay chậm dần về cuối cho hồi hộp.
 *  - Bốc nhiều số cùng lúc (chia nhóm, gọi nhiều bạn lên bảng).
 *  - Loại trừ số (vắng mặt): "3, 7, 10-12".
 *  - Danh sách tên học sinh (mỗi dòng 1 tên, dòng n = số n) → hiện tên bên dưới số.
 *  - Hoàn tác lượt bốc gần nhất, sao chép lịch sử.
 *  - Chế độ trình chiếu toàn màn hình (cho máy chiếu), phím Space/Enter để bốc, Esc để thoát.
 *  - Âm thanh tick (bật/tắt). Cài đặt lưu lại trong trình duyệt.
 */

const STORAGE_KEY = "numberDraw.settings.v2";
const MAX_RANGE = 100000;
const DEFAULTS = {
  from: 1,
  to: 50,
  noRepeat: true,
  count: 1,
  duration: 3,
  excludeText: "",
  names: "",
  sound: true,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

// "3, 7, 10-12" → Set {3, 7, 10, 11, 12}
function parseExcluded(text) {
  const set = new Set();
  String(text || "")
    .split(/[,;\s]+/)
    .filter(Boolean)
    .forEach((tok) => {
      const m = tok.match(/^(-?\d+)\s*[-–]\s*(-?\d+)$/);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        const [s, e] = a <= b ? [a, b] : [b, a];
        if (e - s <= MAX_RANGE) for (let v = s; v <= e; v += 1) set.add(v);
      } else if (/^-?\d+$/.test(tok)) {
        set.add(Number(tok));
      }
    });
  return set;
}

function toInt(v) {
  return v !== "" && Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : null;
}

export default function NumberDraw() {
  const init = useRef(loadSettings()).current;
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [noRepeat, setNoRepeat] = useState(init.noRepeat);
  const [count, setCount] = useState(init.count);
  const [duration, setDuration] = useState(init.duration);
  const [excludeText, setExcludeText] = useState(init.excludeText);
  const [names, setNames] = useState(init.names);
  const [sound, setSound] = useState(init.sound);

  const [rounds, setRounds] = useState([]); // [{ nums: number[] }]
  const [current, setCurrent] = useState(null); // number[] | null
  const [rolling, setRolling] = useState(false);
  const [present, setPresent] = useState(false);
  const [showAdv, setShowAdv] = useState(false);
  const [copied, setCopied] = useState(false);

  const timerRef = useRef(null);
  const audioRef = useRef(null);

  // ---------- lưu cài đặt ----------
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ from, to, noRepeat, count, duration, excludeText, names, sound })
      );
    } catch {
      /* bỏ qua nếu trình duyệt chặn lưu trữ */
    }
  }, [from, to, noRepeat, count, duration, excludeText, names, sound]);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  // ---------- tính toán khoảng số ----------
  const lo = toInt(from);
  const hi = toInt(to);
  const rangeValid = lo !== null && hi !== null && hi >= lo && hi - lo + 1 <= MAX_RANGE;
  const tooBig = lo !== null && hi !== null && hi >= lo && hi - lo + 1 > MAX_RANGE;

  const excluded = useMemo(() => parseExcluded(excludeText), [excludeText]);
  const drawnSet = useMemo(() => new Set(rounds.flatMap((r) => r.nums)), [rounds]);

  // các số hợp lệ ngoài danh sách loại trừ
  const basePool = useMemo(() => {
    if (!rangeValid) return [];
    const arr = [];
    for (let v = lo; v <= hi; v += 1) if (!excluded.has(v)) arr.push(v);
    return arr;
  }, [rangeValid, lo, hi, excluded]);

  // các số còn có thể bốc
  const pool = useMemo(
    () => (noRepeat ? basePool.filter((v) => !drawnSet.has(v)) : basePool),
    [basePool, noRepeat, drawnSet]
  );

  const remaining = pool.length;
  const exhausted = rangeValid && remaining === 0;
  const nameList = useMemo(() => names.split("\n").map((s) => s.trim()), [names]);
  const hasNames = nameList.some(Boolean);
  const nameOf = (n) => (hasNames && n >= 1 ? nameList[n - 1] || "" : "");

  const safeCount = Math.max(1, Math.min(30, toInt(count) || 1));
  const k = noRepeat ? Math.min(safeCount, remaining) : safeCount;
  const canDraw = rangeValid && !rolling && remaining > 0;

  // ---------- âm thanh ----------
  const beep = useCallback(
    (freq = 660, ms = 50, vol = 0.06) => {
      if (!sound) return;
      try {
        if (!audioRef.current) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          audioRef.current = new Ctx();
        }
        const ctx = audioRef.current;
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = freq;
        osc.type = "sine";
        gain.gain.value = vol;
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + ms / 1000);
      } catch {
        /* bỏ qua lỗi âm thanh */
      }
    },
    [sound]
  );

  // ---------- bốc số ----------
  const draw = useCallback(() => {
    if (!canDraw) return;

    // chọn kết quả trước (Fisher–Yates một phần, không trùng nhau nếu noRepeat)
    let result;
    if (noRepeat) {
      const copy = pool.slice();
      result = [];
      for (let i = 0; i < k; i += 1) {
        const j = randomInt(i, copy.length - 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
        result.push(copy[i]);
      }
    } else {
      result = Array.from({ length: k }, () => pool[randomInt(0, pool.length - 1)]);
    }

    const finish = () => {
      setCurrent(result);
      setRounds((r) => [...r, { nums: result }]);
      setRolling(false);
      beep(880, 140, 0.09);
      setTimeout(() => beep(1175, 220, 0.09), 130);
    };

    const total = Math.max(0, Number(duration) || 0) * 1000;
    if (total === 0) {
      finish();
      return;
    }

    setRolling(true);
    const start = performance.now();
    const tick = () => {
      const p = (performance.now() - start) / total;
      if (p >= 1) {
        finish();
        return;
      }
      setCurrent(Array.from({ length: k }, () => pool[randomInt(0, pool.length - 1)]));
      beep(420 + 380 * p, 35, 0.04);
      // quay chậm dần: 40ms → ~300ms
      timerRef.current = setTimeout(tick, 40 + 260 * p * p);
    };
    tick();
  }, [canDraw, noRepeat, pool, k, duration, beep]);

  const undo = () => {
    if (rolling || rounds.length === 0) return;
    const next = rounds.slice(0, -1);
    setRounds(next);
    setCurrent(next.length ? next[next.length - 1].nums : null);
  };

  const reset = () => {
    if (rolling) return;
    setRounds([]);
    setCurrent(null);
  };

  const copyHistory = async () => {
    const lines = rounds.map((r, i) => {
      const body = r.nums.map((n) => (nameOf(n) ? `${n} (${nameOf(n)})` : String(n))).join(", ");
      return `Lượt ${i + 1}: ${body}`;
    });
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* bỏ qua nếu không có quyền clipboard */
    }
  };

  const fitRangeToNames = () => {
    const n = nameList.length
      ? nameList.map((s, i) => (s ? i + 1 : 0)).reduce((a, b) => Math.max(a, b), 0)
      : 0;
    if (n > 0) { setFrom(1); setTo(n); }
  };

  // ---------- phím tắt ----------
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") { setPresent(false); return; }
      const tag = (e.target && e.target.tagName) || "";
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
      if (e.key === " " || e.key === "Enter") {
        // chỉ nhận phím khi đang trình chiếu, tránh bốc nhầm lúc cuộn trang
        if (present) { e.preventDefault(); drawRef.current(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [present]);

  // ---------- phần hiển thị kết quả (dùng chung cho thường & trình chiếu) ----------
  const Result = ({ big }) => {
    const nums = current;
    const numCls = big ? "edu-text-clamp-5rem-22vw-16rem edu-leading-none" : "edu-text-5xl";
    const chipNum = big ? "edu-text-clamp-2-5rem-8vw-6rem" : "edu-text-2xl";
    const dim = rolling ? "edu-opacity-70" : "";

    if (!nums) {
      return (
        <span className={`edu-font-display edu-font-bold edu-tracking-widest ${big ? "edu-text-clamp-4rem-16vw-12rem edu-text-white-60" : "edu-text-4xl edu-text-rose-300"}`}>
          - -
        </span>
      );
    }
    if (nums.length === 1) {
      const nm = nameOf(nums[0]);
      return (
        <div className={`edu-flex edu-flex-col edu-items-center ${dim}`}>
          <span className={`edu-font-display edu-font-bold ${big ? "edu-text-white" : "edu-text-rose-500"} ${numCls}`}>{nums[0]}</span>
          {nm && !rolling && (
            <span className={`edu-font-display edu-font-semibold edu-mt-2-2c9310 ${big ? "edu-text-white edu-text-clamp-1-5rem-5vw-3-5rem" : "edu-text-ink-70 edu-text-lg"}`}>{nm}</span>
          )}
        </div>
      );
    }
    return (
      <div className={`edu-flex edu-flex-wrap edu-justify-center edu-gap-2 ${big ? "edu-gap-4" : ""} ${dim}`}>
        {nums.map((n, i) => (
          <div
            key={i}
            className={`edu-rounded-2xl edu-px-3 edu-py-1-5 edu-flex edu-flex-col edu-items-center edu-min-w-3-2rem ${big ? "edu-bg-white-15 edu-px-6 edu-py-3" : "edu-bg-white edu-border edu-border-ink-10"}`}
          >
            <span className={`edu-font-display edu-font-bold ${big ? "edu-text-white" : "edu-text-rose-500"} ${chipNum}`}>{n}</span>
            {!rolling && nameOf(n) && (
              <span className={`${big ? "edu-text-white edu-text-xl" : "edu-text-ink-60 edu-text-11px"} edu-font-semibold`}>{nameOf(n)}</span>
            )}
          </div>
        ))}
      </div>
    );
  };

  const statusLine = () => {
    if (!rangeValid) return null;
    if (noRepeat) return `Còn ${remaining}/${basePool.length} số`;
    return `${basePool.length} số trong khoảng`;
  };

  const drawLabel = rolling ? "Đang bốc…" : k > 1 ? `Bốc ${k} số` : "Bốc số";

  return (
    <>
      <section className="edu-min-w-0-179d12 edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-flex edu-flex-col edu-gap-3">
        <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
          <div>
            <h3 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
              <span className="edu-w-7 edu-h-7 edu-grid edu-place-items-center edu-rounded-lg edu-bg-rose-500 edu-text-white"><Hash className="edu-w-4 edu-h-4" /></span>
              Bốc thăm số ngẫu nhiên
            </h3>
            <p className="edu-text-xs edu-text-ink-50 edu-mt-1-cc2c9a">Gọi học sinh, chia nhóm, chọn thứ tự — có thể chiếu lên màn hình lớp</p>
          </div>
          <div className="edu-flex edu-items-center edu-gap-1">
            <button type="button" onClick={() => setSound((s) => !s)} aria-label={sound ? "Tắt âm thanh" : "Bật âm thanh"}
              className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-xl edu-text-ink-50 edu-hover-text-ink edu-hover-bg-paper2-70 edu-transition">
              {sound ? <Volume2 className="edu-w-4 edu-h-4" /> : <VolumeX className="edu-w-4 edu-h-4" />}
            </button>
            <button type="button" onClick={() => setPresent(true)} aria-label="Trình chiếu toàn màn hình"
              className="edu-w-8 edu-h-8 edu-grid edu-place-items-center edu-rounded-xl edu-text-ink-50 edu-hover-text-ink edu-hover-bg-paper2-70 edu-transition">
              <Maximize2 className="edu-w-4 edu-h-4" />
            </button>
          </div>
        </div>

        {/* Khoảng số */}
        <div className="edu-flex edu-items-end edu-gap-2">
          <div className="edu-min-w-0-179d12 edu-flex-1">
            <Input type="number" label="Từ số" value={from} onChange={setFrom} />
          </div>
          <span className="edu-pb-2-5 edu-text-ink-40 edu-font-bold">→</span>
          <div className="edu-min-w-0-179d12 edu-flex-1">
            <Input type="number" label="Đến số" value={to} onChange={setTo} />
          </div>
        </div>

        {/* Số lượng + thời gian */}
        <div className="edu-grid edu-gap-3 edu-min-430px-grid-cols-2">
          <div>
            <label className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-block edu-mb-1">Số lượng mỗi lần bốc</label>
            <div className="edu-flex edu-items-center edu-gap-1-5">
              <button type="button" onClick={() => setCount(Math.max(1, safeCount - 1))}
                className="edu-w-9 edu-h-9 edu-rounded-xl edu-border edu-border-ink-10 edu-font-bold edu-text-ink-70 edu-hover-bg-paper2-70 edu-transition">−</button>
              <span className="edu-w-8 edu-text-center edu-font-display edu-font-bold edu-text-ink">{safeCount}</span>
              <button type="button" onClick={() => setCount(Math.min(30, safeCount + 1))}
                className="edu-w-9 edu-h-9 edu-rounded-xl edu-border edu-border-ink-10 edu-font-bold edu-text-ink-70 edu-hover-bg-paper2-70 edu-transition">+</button>
            </div>
          </div>
          <div>
            <label htmlFor="nd-duration" className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-block edu-mb-1">
              Thời gian quay: <span className="edu-text-rose-500">{Number(duration) === 0 ? "ra ngay" : `${duration} giây`}</span>
            </label>
            <input id="nd-duration" type="range" min={0} max={15} step={1} value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="edu-w-full edu-min-w-0-179d12 edu-accent-rose-500 edu-h-9" />
          </div>
        </div>
        <div className="edu-flex edu-flex-wrap edu-gap-1-5 edu-mt-1">
          {[0, 3, 5, 10].map((s) => (
            <button key={s} type="button" onClick={() => setDuration(s)}
              className={`edu-text-11px edu-font-semibold edu-rounded-lg edu-px-2 edu-py-1 edu-transition ${Number(duration) === s ? "edu-bg-rose-500 edu-text-white" : "edu-bg-paper2-70 edu-text-ink-60 edu-hover-text-ink"}`}>
              {s === 0 ? "Ngay" : `${s}s`}
            </button>
          ))}
        </div>

        {/* Màn hình kết quả */}
        <div className="edu-rounded-2xl edu-bg-paper2-70 edu-min-h-110px edu-flex edu-flex-col edu-items-center edu-justify-center edu-py-3 edu-px-3">
          <Result big={false} />
          {statusLine() && <p className="edu-text-11px edu-text-ink-50 edu-mt-2-2c9310">{statusLine()}</p>}
          {exhausted && (
            <p className="edu-text-xs edu-font-semibold edu-text-rose-500 edu-mt-1-cc2c9a edu-text-center">
              Đã bốc hết các số — bấm “Làm mới” để bốc lại.
            </p>
          )}
          {!rangeValid && (
            <p className="edu-text-xs edu-font-semibold edu-text-rose-500 edu-mt-1-cc2c9a edu-text-center">
              {tooBig
                ? `Khoảng quá lớn (tối đa ${formatNumberVN(MAX_RANGE)} số).`
                : "Khoảng số chưa hợp lệ (số cuối phải lớn hơn hoặc bằng số đầu)."}
            </p>
          )}
        </div>

        {/* Điều khiển */}
        <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-flex-wrap">
          <div className="edu-flex edu-items-center edu-gap-3 edu-flex-wrap">
            <Checkbox checked={noRepeat} onChange={setNoRepeat} label="Không lặp lại" />
            <button type="button" onClick={undo} disabled={rolling || rounds.length === 0}
              className="edu-text-xs edu-font-semibold edu-text-ink-45 edu-hover-text-ink edu-disabled-opacity-30 edu-flex edu-items-center edu-gap-1">
              <Undo2 className="edu-w-3-5 edu-h-3-5" /> Hoàn tác
            </button>
            <button type="button" onClick={reset} disabled={rolling}
              className="edu-text-xs edu-font-semibold edu-text-ink-45 edu-underline edu-hover-text-ink edu-disabled-opacity-30">Làm mới</button>
          </div>
          <button type="button" onClick={draw} disabled={!canDraw}
            className="edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-rose-500 edu-text-white edu-hover-bg-rose-600 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40 edu-shadow-0-3px-0-rgba-0-0-0-0-18">
            {drawLabel}
          </button>
        </div>

        {/* Tuỳ chọn nâng cao */}
        <button type="button" onClick={() => setShowAdv((s) => !s)} aria-expanded={showAdv}
          className="edu-text-xs edu-font-semibold edu-text-ink-55 edu-hover-text-ink edu-flex edu-items-center edu-gap-1 edu-self-start">
          <ChevronDown className={`edu-w-4 edu-h-4 edu-transition-transform ${showAdv ? "edu-rotate-180" : ""}`} />
          Loại trừ số vắng &amp; danh sách tên
        </button>

        {showAdv && (
          <div className="edu-flex edu-flex-col edu-gap-3 edu-rounded-2xl edu-border edu-border-ink-10 edu-p-3">
            <div>
              <label htmlFor="nd-exclude" className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-block edu-mb-1">
                Số không bốc (học sinh vắng…)
              </label>
              <input id="nd-exclude" type="text" value={excludeText} onChange={(e) => setExcludeText(e.target.value)}
                placeholder="Ví dụ: 3, 7, 10-12"
                className="edu-w-full edu-rounded-xl edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-bg-white edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-rose-300" />
              {excluded.size > 0 && (
                <p className="edu-text-11px edu-text-ink-50 edu-mt-1-cc2c9a">Đang loại {excluded.size} số.</p>
              )}
            </div>
            <div>
              <div className="edu-flex edu-items-center edu-justify-between edu-mb-1">
                <label htmlFor="nd-names" className="edu-text-xs edu-font-semibold edu-text-ink-60">
                  Danh sách tên (mỗi dòng 1 em, dòng n = số n)
                </label>
                {hasNames && (
                  <button type="button" onClick={fitRangeToNames}
                    className="edu-text-11px edu-font-semibold edu-text-rose-500 edu-hover-text-rose-600">Đặt khoảng theo sĩ số</button>
                )}
              </div>
              <textarea id="nd-names" rows={5} value={names} onChange={(e) => setNames(e.target.value)}
                placeholder={"Nguyễn Văn An\nTrần Thị Bình\nLê Hoàng Cường"}
                className="edu-w-full edu-rounded-xl edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-bg-white edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-rose-300 edu-resize-y" />
            </div>
          </div>
        )}

        {/* Lịch sử */}
        {rounds.length > 0 && (
          <div className="edu-rounded-2xl edu-border edu-border-ink-10 edu-p-3">
            <div className="edu-flex edu-items-center edu-justify-between edu-mb-1-5">
              <span className="edu-text-xs edu-font-semibold edu-text-ink-60">Lịch sử ({rounds.length} lượt)</span>
              <button type="button" onClick={copyHistory}
                className="edu-text-11px edu-font-semibold edu-text-ink-50 edu-hover-text-ink edu-flex edu-items-center edu-gap-1">
                <Copy className="edu-w-3-5 edu-h-3-5" /> {copied ? "Đã sao chép" : "Sao chép"}
              </button>
            </div>
            <ol className="edu-max-h-32 edu-overflow-y-auto edu-flex edu-flex-col edu-gap-1 edu-text-xs edu-text-ink-70">
              {rounds.map((r, i) => (
                <li key={i} className="edu-flex edu-gap-2">
                  <span className="edu-text-ink-40 edu-w-14 edu-shrink-0">Lượt {i + 1}</span>
                  <span className="edu-font-semibold">
                    {r.nums.map((n) => (nameOf(n) ? `${n} (${nameOf(n)})` : n)).join(", ")}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* Chế độ trình chiếu */}
      {present && (
        <div className="edu-fixed edu-inset-0 edu-z-50 edu-bg-rose-500 edu-flex edu-flex-col edu-items-center edu-justify-center edu-gap-8 edu-p-6" role="dialog" aria-label="Trình chiếu bốc thăm">
          <button type="button" onClick={() => setPresent(false)} aria-label="Đóng trình chiếu"
            className="edu-absolute edu-top-4 edu-right-4 edu-w-11 edu-h-11 edu-grid edu-place-items-center edu-rounded-2xl edu-bg-white-15 edu-text-white edu-hover-bg-white-25 edu-transition">
            <X className="edu-w-6 edu-h-6" />
          </button>
          <div className="edu-flex-1 edu-flex edu-items-center edu-justify-center edu-w-full">
            <Result big />
          </div>
          <div className="edu-flex edu-flex-col edu-items-center edu-gap-3">
            {statusLine() && <p className="edu-text-white-80 edu-text-sm">{statusLine()}</p>}
            {exhausted && <p className="edu-text-white edu-font-semibold">Đã bốc hết các số — thoát để bấm “Làm mới”.</p>}
            <button type="button" onClick={draw} disabled={!canDraw}
              className="edu-font-display edu-font-bold edu-text-xl edu-rounded-3xl edu-px-10 edu-py-4 edu-bg-white edu-text-rose-600 edu-hover-bg-rose-50 edu-active-scale-0-98 edu-transition edu-disabled-opacity-50 edu-shadow-0-5px-0-rgba-0-0-0-0-2">
              {drawLabel}
            </button>
            <p className="edu-text-white-70 edu-text-xs">Nhấn Space hoặc Enter để bốc · Esc để thoát</p>
          </div>
        </div>
      )}
    </>
  );
}
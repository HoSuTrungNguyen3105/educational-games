import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Hash, Maximize2, X, Undo2, Copy, Volume2, VolumeX, ChevronDown } from "lucide-react";
import { Checkbox, Input, Button } from "../../../components/ui";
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
    const numCls = big ? "class-tools-number-draw__num" : "class-tools-number-draw__num--2";
    const chipNum = big ? "class-tools-number-draw__chip-num" : "class-tools-number-draw__chip-num--2";
    const dim = rolling ? "class-tools-number-draw__dim" : "";

    if (!nums) {
      return (
        <span className={`class-tools-number-draw__text ${big ? "class-tools-number-draw__text--2" : "class-tools-number-draw__text--3"}`}>
          - -
        </span>
      );
    }
    if (nums.length === 1) {
      const nm = nameOf(nums[0]);
      return (
        <div className={`class-tools-number-draw__layout admin-flex-row ${dim}`}>
          <span className={`class-tools-number-draw__text--4 ${big ? "class-tools-number-draw__text--5 admin-white-text" : "class-tools-number-draw__text--6"} ${numCls}`}>{nums[0]}</span>
          {nm && !rolling && (
            <span className={`class-tools-number-draw__text--7 ${big ? "class-tools-number-draw__text--8 admin-white-text" : "class-tools-number-draw__text--9 admin-muted-text"}`}>{nm}</span>
          )}
        </div>
      );
    }
    return (
      <div className={`class-tools-number-draw__layout--2 admin-flex-row ${big ? "class-tools-number-draw__block" : ""} ${dim}`}>
        {nums.map((n, i) => (
          <div
            key={i}
            className={`class-tools-number-draw__layout--3 admin-flex-row ${big ? "class-tools-number-draw__panel admin-bg-surface" : "class-tools-number-draw__panel--2 admin-bg-surface"}`}
          >
            <span className={`class-tools-number-draw__text--4 ${big ? "class-tools-number-draw__text--5 admin-white-text" : "class-tools-number-draw__text--6"} ${chipNum}`}>{n}</span>
            {!rolling && nameOf(n) && (
              <span className={`${big ? "class-tools-number-draw__text--11 admin-white-text" : "class-tools-number-draw__text--12 admin-muted-text"} class-tools-number-draw__text--10`}>{nameOf(n)}</span>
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
      <section className="class-tools-number-draw__section admin-flat-shadow admin-flex-row admin-min-width-zero admin-bg-surface">
        <div className="class-tools-number-draw__layout--4 admin-flex-row">
          <div>
            <h3 className="class-tools-number-draw__subsection-title admin-flex-row">
              <span className="class-tools-number-draw__badge admin-white-text admin-bg-surface admin-accent-surface"><Hash className="class-tools-number-draw__hash" /></span>
              Bốc thăm số ngẫu nhiên
            </h3>
            <p className="class-tools-number-draw__text--13 admin-muted-text">Gọi học sinh, chia nhóm, chọn thứ tự — có thể chiếu lên màn hình lớp</p>
          </div>
          <div className="class-tools-number-draw__layout--5 admin-flex-row">
            <Button type="button" onClick={() => setSound((s) => !s)} aria-label={sound ? "Tắt âm thanh" : "Bật âm thanh"}
              className="class-tools-number-draw__button admin-muted-text">
              {sound ? <Volume2 className="class-tools-number-draw__volume2" /> : <VolumeX className="class-tools-number-draw__volume-x" />}
            </Button>
            <Button type="button" onClick={() => setPresent(true)} aria-label="Trình chiếu toàn màn hình"
              className="class-tools-number-draw__button admin-muted-text">
              <Maximize2 className="class-tools-number-draw__maximize2" />
            </Button>
          </div>
        </div>

        {/* Khoảng số */}
        <div className="class-tools-number-draw__layout--6 admin-flex-row">
          <div className="class-tools-number-draw__block--2 admin-flex-grow admin-min-width-zero">
            <Input type="number" label="Từ số" value={from} onChange={setFrom} />
          </div>
          <span className="class-tools-number-draw__text--14 admin-muted-text">→</span>
          <div className="class-tools-number-draw__block--2 admin-flex-grow admin-min-width-zero">
            <Input type="number" label="Đến số" value={to} onChange={setTo} />
          </div>
        </div>

        {/* Số lượng + thời gian */}
        <div className="class-tools-number-draw__grid">
          <div>
            <label className="class-tools-number-draw__label admin-muted-text">Số lượng mỗi lần bốc</label>
            <div className="class-tools-number-draw__layout--7 admin-flex-row">
              <Button type="button" onClick={() => setCount(Math.max(1, safeCount - 1))}
                className="class-tools-number-draw__button--2 admin-muted-text">−</Button>
              <span className="class-tools-number-draw__text--15">{safeCount}</span>
              <Button type="button" onClick={() => setCount(Math.min(30, safeCount + 1))}
                className="class-tools-number-draw__button--2 admin-muted-text">+</Button>
            </div>
          </div>
          <div>
            <label htmlFor="nd-duration" className="class-tools-number-draw__label admin-muted-text">
              Thời gian quay: <span className="class-tools-number-draw__text--6">{Number(duration) === 0 ? "ra ngay" : `${duration} giây`}</span>
            </label>
            <Input variant="plain" eventChange id="nd-duration" type="range" min={0} max={15} step={1} value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="class-tools-number-draw__field admin-min-width-zero" />
          </div>
        </div>
        <div className="class-tools-number-draw__layout--8 admin-flex-row">
          {[0, 3, 5, 10].map((s) => (
            <Button key={s} type="button" onClick={() => setDuration(s)}
              className={`class-tools-number-draw__button--3 ${Number(duration) === s ? "class-tools-number-draw__button--4 admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-number-draw__button--5 admin-muted-text admin-bg-surface"}`}>
              {s === 0 ? "Ngay" : `${s}s`}
            </Button>
          ))}
        </div>

        {/* Màn hình kết quả */}
        <div className="class-tools-number-draw__layout--9 admin-flex-row admin-bg-surface">
          <Result big={false} />
          {statusLine() && <p className="class-tools-number-draw__text--16 admin-muted-text">{statusLine()}</p>}
          {exhausted && (
            <p className="class-tools-number-draw__text--17">
              Đã bốc hết các số — bấm “Làm mới” để bốc lại.
            </p>
          )}
          {!rangeValid && (
            <p className="class-tools-number-draw__text--17">
              {tooBig
                ? `Khoảng quá lớn (tối đa ${formatNumberVN(MAX_RANGE)} số).`
                : "Khoảng số chưa hợp lệ (số cuối phải lớn hơn hoặc bằng số đầu)."}
            </p>
          )}
        </div>

        {/* Điều khiển */}
        <div className="class-tools-number-draw__layout--10 admin-flex-row">
          <div className="class-tools-number-draw__layout--11 admin-flex-row">
            <Checkbox checked={noRepeat} onChange={setNoRepeat} label="Không lặp lại" />
            <Button type="button" onClick={undo} disabled={rolling || rounds.length === 0}
              className="class-tools-number-draw__button--6 admin-muted-text admin-flex-row">
              <Undo2 className="class-tools-number-draw__undo2" /> Hoàn tác
            </Button>
            <Button type="button" onClick={reset} disabled={rolling}
              className="class-tools-number-draw__button--7 admin-muted-text">Làm mới</Button>
          </div>
          <Button type="button" onClick={draw} disabled={!canDraw}
            className="class-tools-number-draw__button--8 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface">
            {drawLabel}
          </Button>
        </div>

        {/* Tuỳ chọn nâng cao */}
        <Button type="button" onClick={() => setShowAdv((s) => !s)} aria-expanded={showAdv}
          className="class-tools-number-draw__button--9 admin-muted-text admin-flex-row">
          <ChevronDown className={`class-tools-number-draw__chevron-down ${showAdv ? "class-tools-number-draw__chevron-down--2" : ""}`} />
          Loại trừ số vắng &amp; danh sách tên
        </Button>

        {showAdv && (
          <div className="class-tools-number-draw__layout--12 admin-flex-row">
            <div>
              <label htmlFor="nd-exclude" className="class-tools-number-draw__label admin-muted-text">
                Số không bốc (học sinh vắng…)
              </label>
              <Input variant="plain" eventChange id="nd-exclude" type="text" value={excludeText} onChange={(e) => setExcludeText(e.target.value)}
                placeholder="Ví dụ: 3, 7, 10-12"
                className="class-tools-number-draw__field--2 admin-bg-surface" />
              {excluded.size > 0 && (
                <p className="class-tools-number-draw__text--18 admin-muted-text">Đang loại {excluded.size} số.</p>
              )}
            </div>
            <div>
              <div className="class-tools-number-draw__layout--13 admin-flex-row">
                <label htmlFor="nd-names" className="class-tools-number-draw__label--2 admin-muted-text">
                  Danh sách tên (mỗi dòng 1 em, dòng n = số n)
                </label>
                {hasNames && (
                  <Button type="button" onClick={fitRangeToNames}
                    className="class-tools-number-draw__button--10">Đặt khoảng theo sĩ số</Button>
                )}
              </div>
              <Input type="textarea" variant="plain" eventChange id="nd-names" rows={5} value={names} onChange={(e) => setNames(e.target.value)}
                placeholder={"Nguyễn Văn An\nTrần Thị Bình\nLê Hoàng Cường"}
                className="class-tools-number-draw__textarea admin-bg-surface" />
            </div>
          </div>
        )}

        {/* Lịch sử */}
        {rounds.length > 0 && (
          <div className="class-tools-number-draw__panel--3">
            <div className="class-tools-number-draw__layout--14 admin-flex-row">
              <span className="class-tools-number-draw__text--19 admin-muted-text">Lịch sử ({rounds.length} lượt)</span>
              <Button type="button" onClick={copyHistory}
                className="class-tools-number-draw__button--11 admin-muted-text admin-flex-row">
                <Copy className="class-tools-number-draw__copy" /> {copied ? "Đã sao chép" : "Sao chép"}
              </Button>
            </div>
            <ol className="class-tools-number-draw__list admin-muted-text admin-flex-row">
              {rounds.map((r, i) => (
                <li key={i} className="class-tools-number-draw__list-item admin-flex-row">
                  <span className="class-tools-number-draw__text--20 admin-muted-text">Lượt {i + 1}</span>
                  <span className="class-tools-number-draw__text--10">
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
        <div className="class-tools-number-draw__layout--15 admin-flex-row admin-bg-surface admin-accent-surface" role="dialog" aria-label="Trình chiếu bốc thăm">
          <Button type="button" onClick={() => setPresent(false)} aria-label="Đóng trình chiếu"
            className="class-tools-number-draw__button--12 admin-white-text admin-bg-surface">
            <X className="class-tools-number-draw__x" />
          </Button>
          <div className="class-tools-number-draw__layout--16 admin-flex-row admin-flex-grow">
            <Result big />
          </div>
          <div className="class-tools-number-draw__layout--17 admin-flex-row">
            {statusLine() && <p className="class-tools-number-draw__text--21">{statusLine()}</p>}
            {exhausted && <p className="class-tools-number-draw__text--22 admin-white-text">Đã bốc hết các số — thoát để bấm “Làm mới”.</p>}
            <Button type="button" onClick={draw} disabled={!canDraw}
              className="class-tools-number-draw__button--13 admin-flat-shadow admin-bg-surface">
              {drawLabel}
            </Button>
            <p className="class-tools-number-draw__text--23">Nhấn Space hoặc Enter để bốc · Esc để thoát</p>
          </div>
        </div>
      )}
    </>
  );
}
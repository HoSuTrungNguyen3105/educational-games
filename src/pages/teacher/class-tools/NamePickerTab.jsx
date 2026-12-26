import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Expand, History, Shrink, Sparkles, Star } from "lucide-react";
import { Checkbox } from "../../../components/ui";
import { SERIES_COLORS } from "../../../components/charts/palette.js";
import RosterPanel from "./RosterPanel.jsx";
import DiceRoller from "./DiceRoller.jsx";
import CoinFlip from "./CoinFlip.jsx";
import NumberDraw from "./NumberDraw.jsx";
import { computeTargetRotation, pickOne, pickRandom } from "./randomUtils.js";

/**
 * NamePickerTab — tab "Gọi tên" của trang Công cụ lớp học.
 *
 * Bố cục như ảnh mẫu: trái là RosterPanel (danh sách lớp dùng chung),
 * phải là khu gọi tên, dưới là 3 tiện ích ngẫu nhiên (xúc xắc / đồng xu /
 * bốc số). Khu gọi tên có 2 chế độ:
 *  - "Vòng quay": vòng quay SVG tự vẽ; chọn người trúng NGẪU NHIÊN THẬT
 *    trước rồi tính góc quay để lát của người trúng dừng đúng kim.
 *  - "Bốc thăm": chạy tên nhanh ~700ms rồi chốt, hiện tên cỡ lớn.
 * Cả hai dùng chung: phạm vi (tất cả / chỉ đặc biệt), số lượng gọi 1–5
 * (không trùng trong một lượt), "Không gọi lại người đã gọi" + lịch sử
 * gọi của phiên (theo từng lớp). Phím tắt R để quay/bốc. Nút toàn màn
 * hình phóng to khu gọi tên khi trình chiếu.
 *
 * Học sinh được gọi KHÔNG tự cộng điểm — điểm chỉ sửa tay ở panel
 * danh sách (+1/−1), đúng như ảnh mẫu.
 */

const SPIN_MS = 4600;
const DRAW_MS = 700;

function polar(cx, cy, r, degFromTop) {
  const rad = (degFromTop * Math.PI) / 180;
  return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
}

function slicePath(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const largeArc = a1 - a0 > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

const DARK_TEXT_ON = new Set(["#F4B942", "#38BDF8"]);

function SpinWheel({ pool, rotation, spinning, numberById }) {
  const size = 320;
  const c = size / 2;
  const r = c - 4;
  const n = pool.length;
  const seg = 360 / n;
  // Ô vòng quay chỉ hiện SỐ THỨ TỰ gốc trong danh sách lớp (tên dài chồng
  // chữ không đọc được khi lớp đông) — tên tra ở bảng bên cạnh. Số giữ
  // nguyên theo danh sách lớp kể cả khi phạm vi quay là "Chỉ đặc biệt".
  const fontSize = n <= 10 ? 21 : n <= 16 ? 18 : n <= 24 ? 15.5 : n <= 36 ? 13.5 : 11.5;

  return (
    <div
      className="edu-w-full edu-h-full"
      style={{
        transform: `rotate(${rotation}deg)`,
        transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.8, 0.08, 1)` : "none",
      }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="edu-w-full edu-h-full edu-block">
        {n === 1 ? (
          <circle cx={c} cy={c} r={r} fill={SERIES_COLORS[0]} stroke="#fff" strokeWidth="2" />
        ) : (
          pool.map((s, i) => (
            <path key={s.id} d={slicePath(c, c, r, i * seg, (i + 1) * seg)}
              fill={SERIES_COLORS[i % SERIES_COLORS.length]} stroke="#fff" strokeWidth="2" />
          ))
        )}
        {pool.map((s, i) => {
          const mid = i * seg + seg / 2;
          const [tx, ty] = polar(c, c, r * 0.68, mid);
          const color = SERIES_COLORS[i % SERIES_COLORS.length];
          return (
            <text key={s.id} x={tx} y={ty} textAnchor="middle" dominantBaseline="middle"
              transform={`rotate(${mid} ${tx} ${ty})`}
              fontSize={fontSize} fontWeight="800"
              fill={DARK_TEXT_ON.has(color) ? "#1D2E4A" : "#FFFFFF"}
              stroke={DARK_TEXT_ON.has(color) ? "rgba(255,255,255,0.55)" : "rgba(29,46,74,0.35)"}
              strokeWidth="0.6" paintOrder="stroke">
              {numberById.get(s.id) ?? "?"}
            </text>
          );
        })}
        <circle cx={c} cy={c} r="17" fill="#fff" stroke="rgba(29,46,74,0.15)" />
        <circle cx={c} cy={c} r="6" fill="#1D2E4A" />
      </svg>
    </div>
  );
}

export default function NamePickerTab({ roster, showToast }) {
  const { activeClass } = roster;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);
  const starCount = useMemo(() => students.filter((s) => s.star).length, [students]);

  const [mode, setMode] = useState("wheel"); // "wheel" | "draw"
  const [scope, setScope] = useState("all"); // "all" | "star"
  const [count, setCount] = useState(1);
  const [noRepeat, setNoRepeat] = useState(false);
  const [calledByClass, setCalledByClass] = useState({}); // { classId: [studentId] }
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinPool, setSpinPool] = useState(null);
  const [winners, setWinners] = useState([]);
  const [drawDisplay, setDrawDisplay] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const zoneRef = useRef(null);
  const tableRowRefs = useRef(new Map());
  const timersRef = useRef([]);

  // Số thứ tự gốc theo danh sách lớp (1..N như panel bên trái đánh số).
  const numberById = useMemo(
    () => new Map(students.map((s, i) => [s.id, i + 1])),
    [students],
  );
  const numberLabel = useCallback(
    (s) => `Số ${numberById.get(s.id) ?? "?"} — ${s.name}`,
    [numberById],
  );

  const classId = activeClass?.id;
  const calledIds = useMemo(() => calledByClass[classId] || [], [calledByClass, classId]);
  const basePool = useMemo(
    () => (scope === "star" ? students.filter((s) => s.star) : students),
    [students, scope],
  );
  const eligiblePool = useMemo(
    () => (noRepeat ? basePool.filter((s) => !calledIds.includes(s.id)) : basePool),
    [basePool, noRepeat, calledIds],
  );
  const wheelPool = spinPool ?? eligiblePool;
  const allCalled = noRepeat && basePool.length > 0 && eligiblePool.length === 0;

  const later = useCallback((fn, ms) => {
    const t = setTimeout(fn, ms);
    timersRef.current.push(t);
    return t;
  }, []);

  useEffect(() => () => { timersRef.current.forEach(clearTimeout); }, []);

  // Đổi lớp / phạm vi / chế độ chống lặp → vòng quay vẽ lại theo pool mới
  // (chỉnh state ngay trong render theo pattern React khuyến nghị thay cho
  // effect, tránh render dây chuyền).
  const poolKey = `${classId}|${scope}|${noRepeat}`;
  const [lastPoolKey, setLastPoolKey] = useState(poolKey);
  if (poolKey !== lastPoolKey) {
    setLastPoolKey(poolKey);
    setSpinPool(null);
    setWinners([]);
  }

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const finalize = useCallback((picked) => {
    setWinners(picked);
    setSpinning(false);
    setDrawDisplay(null);
    if (classId && picked.length) {
      setCalledByClass((prev) => ({
        ...prev,
        [classId]: [...(prev[classId] || []), ...picked.map((s) => s.id)],
      }));
    }
  }, [classId]);

  const trigger = useCallback(() => {
    if (spinning || !eligiblePool.length) return;
    const picked = pickRandom(eligiblePool, Math.min(count, eligiblePool.length));
    setWinners([]);
    if (mode === "wheel") {
      const pool = eligiblePool;
      const winnerIdx = pool.indexOf(picked[0]);
      const seg = 360 / pool.length;
      const jitter = pool.length > 45 ? 0 : (Math.random() * 2 - 1) * seg * 0.3;
      setSpinPool(pool);
      setRotation((cur) => computeTargetRotation(cur, winnerIdx, pool.length, jitter));
      setSpinning(true);
      later(() => finalize(picked), SPIN_MS + 80);
    } else {
      setSpinning(true);
      const interval = setInterval(() => {
        const one = pickOne(eligiblePool);
        if (one) setDrawDisplay(numberLabel(one));
      }, 65);
      timersRef.current.push(interval);
      later(() => {
        clearInterval(interval);
        finalize(picked);
      }, DRAW_MS);
    }
  }, [spinning, eligiblePool, count, mode, finalize, later, numberLabel]);

  // Phím tắt R: quay/bốc khi không đang gõ trong ô nhập liệu.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "r" && e.key !== "R") return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      trigger();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [trigger]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else zoneRef.current?.requestFullscreen?.();
  };

  const clearHistory = () => {
    if (!classId) return;
    setCalledByClass((prev) => ({ ...prev, [classId]: [] }));
    setWinners([]);
    setSpinPool(null);
  };

  // Quay/bốc xong: bảng số -> tên tự cuộn tới dòng người trúng đầu tiên.
  useEffect(() => {
    if (spinning || !winners.length) return;
    const row = tableRowRefs.current.get(winners[0].id);
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [winners, spinning]);

  const calledStudents = calledIds
    .map((id) => students.find((s) => s.id === id))
    .filter(Boolean);

  const winnerIds = new Set(winners.map((w) => w.id));
  const numberTable = (
    <aside className="edu-rounded-2xl edu-border edu-border-ink-10 edu-bg-paper2-50 edu-overflow-hidden edu-flex edu-flex-col edu-min-h-0">
      <p className="edu-px-3 edu-py-2-5 edu-text-xs edu-font-display edu-font-bold edu-text-ink-70 edu-border-b edu-border-ink-10 edu-bg-white-70">
        Bảng số thứ tự ({students.length} học sinh)
      </p>
      <div className="edu-overflow-y-auto edu-max-h-320px edu-lg-max-h-440px">
        {students.map((s, i) => {
          const isWinner = winnerIds.has(s.id) && !spinning;
          const wasCalled = calledIds.includes(s.id);
          const inScope = scope === "all" || s.star;
          return (
            <div key={s.id}
              ref={(el) => {
                if (el) tableRowRefs.current.set(s.id, el);
                else tableRowRefs.current.delete(s.id);
              }}
              className={`edu-flex edu-items-center edu-gap-2-5 edu-px-3 edu-py-1-5 edu-text-sm edu-border-b edu-border-ink-5 edu-last-border-0 edu-transition ${
                isWinner ? "edu-bg-emerald-100 edu-font-bold edu-text-ink" : inScope ? "edu-text-ink-80" : "edu-text-ink-35"
              }`}>
              <span className={`edu-shrink-0 edu-w-8 edu-h-6 edu-grid edu-place-items-center edu-rounded-md edu-text-xs edu-font-display edu-font-extrabold ${
                isWinner ? "edu-bg-emerald-600 edu-text-white" : "edu-bg-white edu-border edu-border-ink-10 edu-text-ink-60"
              }`}>
                {i + 1}
              </span>
              <span className="edu-flex-1 edu-min-w-0-179d12 edu-truncate">{s.name}</span>
              {s.star && <Star className="edu-w-3-5 edu-h-3-5 edu-shrink-0 edu-text-amber-500 edu-fill-amber-400" aria-label="Đặc biệt" />}
              {s.gender && (
                <span className="edu-shrink-0 edu-text-10px edu-font-semibold edu-text-ink-40">
                  {s.gender === "female" ? "Nữ" : "Nam"}
                </span>
              )}
              {wasCalled && !isWinner && (
                <span className="edu-shrink-0 edu-text-10px edu-font-semibold edu-text-ink-35">đã gọi</span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );

  return (
    <div>
      <div className="edu-grid edu-gap-4 edu-xl-grid-cols-minmax-300px-380px-minmax-0-1fr edu-items-start">
        <RosterPanel roster={roster} showToast={showToast} />

        <section ref={zoneRef}
          className={`edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-sm-p-5 edu-flex edu-flex-col edu-gap-4 ${isFullscreen ? "edu-overflow-y-auto edu-imp-rounded-none" : ""}`}>
          <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-flex-wrap">
            <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1">
              {[
                { key: "wheel", label: "Vòng quay" },
                { key: "draw", label: "Bốc thăm" },
              ].map((t) => (
                <button key={t.key} type="button" disabled={spinning} onClick={() => setMode(t.key)}
                  className={`edu-text-sm edu-font-display edu-font-semibold edu-rounded-lg edu-px-4 edu-py-2 edu-transition ${mode === t.key ? "edu-bg-emerald-600 edu-text-white edu-shadow-sm" : "edu-text-ink-55 edu-hover-text-ink"}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={toggleFullscreen}
              className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-border edu-border-ink-15 edu-text-ink-70 edu-hover-bg-ink-5 edu-transition">
              {isFullscreen ? <Shrink className="edu-w-4 edu-h-4" /> : <Expand className="edu-w-4 edu-h-4" />}
              {isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
            </button>
          </div>

          <div className="edu-flex edu-items-center edu-gap-x-5 edu-gap-y-2 edu-flex-wrap edu-text-sm">
            <div className="edu-flex edu-items-center edu-gap-2">
              <span className="edu-font-semibold edu-text-ink-60">Phạm vi quay:</span>
              <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-2xl edu-bg-ink-5 edu-p-1 edu-sm-rounded-full">
                <button type="button" disabled={spinning} onClick={() => setScope("all")}
                  className={`edu-text-xs edu-font-display edu-font-semibold edu-rounded-full edu-px-3 edu-py-1-5 edu-transition ${scope === "all" ? "edu-bg-white edu-text-ink edu-shadow-sm" : "edu-text-ink-50"}`}>
                  Tất cả ({students.length})
                </button>
                <button type="button" disabled={spinning || starCount === 0} onClick={() => setScope("star")}
                  title={starCount === 0 ? "Chưa có học sinh nào được đánh dấu sao đặc biệt" : ""}
                  className={`edu-text-xs edu-font-display edu-font-semibold edu-rounded-full edu-px-3 edu-py-1-5 edu-transition edu-disabled-opacity-40 ${scope === "star" ? "edu-bg-white edu-text-ink edu-shadow-sm" : "edu-text-ink-50"}`}>
                  Chỉ đặc biệt ({starCount})
                </button>
              </div>
            </div>
            <div className="edu-flex edu-items-center edu-gap-2">
              <span className="edu-font-semibold edu-text-ink-60">Số lượng gọi:</span>
              <div className="edu-inline-flex edu-items-center edu-rounded-full edu-bg-ink-5 edu-p-1">
                <button type="button" disabled={spinning} onClick={() => setCount((c) => Math.max(1, c - 1))}
                  className="edu-w-7 edu-h-7 edu-grid edu-place-items-center edu-rounded-full edu-font-bold edu-text-ink-60 edu-hover-bg-white edu-disabled-opacity-40">−</button>
                <span className="edu-w-7 edu-text-center edu-font-display edu-font-bold edu-text-ink">{count}</span>
                <button type="button" disabled={spinning} onClick={() => setCount((c) => Math.min(5, c + 1))}
                  className="edu-w-7 edu-h-7 edu-grid edu-place-items-center edu-rounded-full edu-font-bold edu-text-ink-60 edu-hover-bg-white edu-disabled-opacity-40">+</button>
              </div>
            </div>
            <Checkbox checked={noRepeat} onChange={setNoRepeat} label="Không gọi lại người đã gọi" />
          </div>

          {students.length === 0 ? (
            <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-ink-20 edu-bg-paper2-60 edu-px-4 edu-py-10 edu-text-center">
              <p className="edu-font-display edu-font-bold edu-text-ink">Chưa có danh sách để gọi tên</p>
              <p className="edu-text-sm edu-text-ink-55 edu-mt-1-cc2c9a">Nạp danh sách học sinh ở panel bên trái trước, rồi quay gọi tên tại đây.</p>
            </div>
          ) : allCalled ? (
            <div className="edu-rounded-2xl edu-border edu-border-amber-200 edu-bg-amber-50 edu-px-4 edu-py-10 edu-text-center">
              <p className="edu-font-display edu-font-bold edu-text-ink">Đã gọi hết học sinh trong phạm vi này</p>
              <p className="edu-text-sm edu-text-ink-55 edu-mt-1-cc2c9a">Bỏ chọn “Không gọi lại người đã gọi” hoặc đặt lại lịch sử để gọi tiếp.</p>
              <button type="button" onClick={clearHistory}
                className="edu-mt-3 edu-font-display edu-font-semibold edu-text-sm edu-rounded-2xl edu-px-4 edu-py-2-5 edu-bg-ink edu-text-paper edu-hover-bg-ink2 edu-active-scale-0-98 edu-transition">
                Đặt lại lịch sử gọi
              </button>
            </div>
          ) : mode === "wheel" ? (
            wheelPool.length === 0 ? (
              <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-ink-20 edu-bg-paper2-60 edu-px-4 edu-py-10 edu-text-center">
                <p className="edu-font-display edu-font-bold edu-text-ink">Phạm vi này chưa có học sinh nào</p>
                <p className="edu-text-sm edu-text-ink-55 edu-mt-1-cc2c9a">Đánh dấu sao “đặc biệt” cho học sinh ở panel danh sách, hoặc chuyển phạm vi về “Tất cả”.</p>
              </div>
            ) : (
            <div className="edu-grid edu-gap-4 edu-xl-grid-cols-minmax-0-1fr-250px edu-items-start">
              <div className="edu-relative edu-mx-auto edu-w-full edu-max-w-440px edu-aspect-square">
                <div className="edu-absolute edu-left-1-2 edu-translate-x-1-2 edu-top-1 edu-z-10 edu-pointer-events-none">
                  <svg width="34" height="30" viewBox="0 0 34 30">
                    <polygon points="17,28 3,4 31,4" fill="#E4572E" stroke="#fff" strokeWidth="2" />
                  </svg>
                </div>
                <SpinWheel pool={wheelPool} rotation={rotation} spinning={spinning} numberById={numberById} />
              </div>
              {numberTable}
            </div>
            )
          ) : (
            <div className="edu-grid edu-gap-4 edu-xl-grid-cols-minmax-0-1fr-250px edu-items-start">
            <div className="edu-rounded-2xl edu-bg-gradient-to-br edu-from-emerald-700 edu-to-emerald-900 edu-min-h-300px edu-flex edu-flex-col edu-items-center edu-justify-center edu-px-4 edu-py-10 edu-text-center">
              {spinning && drawDisplay ? (
                <p className="edu-font-display edu-font-bold edu-text-4xl edu-sm-text-5xl edu-text-white-90">{drawDisplay}</p>
              ) : winners.length ? (
                <>
                  <p className="edu-text-emerald-100-80 edu-text-sm edu-font-semibold edu-mb-2">Học sinh được bốc trúng</p>
                  <p className="edu-font-display edu-font-bold edu-text-4xl edu-sm-text-5xl edu-text-white edu-leading-tight">
                    {winners.map((w) => numberLabel(w)).join("  •  ")}
                  </p>
                </>
              ) : (
                <p className="edu-font-display edu-font-bold edu-text-3xl edu-text-white-70">Bấm “BỐC THĂM NGAY” để bắt đầu</p>
              )}
            </div>
            {numberTable}
            </div>
          )}

          {students.length > 0 && !allCalled && (
            <button type="button" onClick={trigger} disabled={spinning || !eligiblePool.length}
              className="edu-mx-auto edu-font-display edu-font-bold edu-text-base edu-rounded-2xl edu-px-8 edu-py-3-5 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40 edu-shadow-0-4px-0-rgba-0-0-0-0-2">
              {spinning
                ? mode === "wheel" ? "Đang quay…" : "Đang bốc…"
                : mode === "wheel" ? "QUAY NGAY (Phím R)" : "BỐC THĂM NGAY (Phím R)"}
            </button>
          )}

          {winners.length > 0 && !spinning && mode === "wheel" && (
            <div className="edu-rounded-2xl edu-border edu-border-emerald-200 edu-bg-emerald-50 edu-px-4 edu-py-3 edu-text-center">
              <p className="edu-text-xs edu-font-semibold edu-text-emerald-700 edu-flex edu-items-center edu-justify-center edu-gap-1-5">
                <Sparkles className="edu-w-4 edu-h-4" /> Học sinh được gọi
              </p>
              <p className="edu-font-display edu-font-bold edu-text-2xl edu-text-ink edu-mt-1-cc2c9a">
                {winners.map((w) => numberLabel(w)).join("  •  ")}
              </p>
            </div>
          )}

          <div className="edu-border-t edu-border-ink-10 edu-pt-3">
            <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
              <p className="edu-text-xs edu-font-semibold edu-text-ink-50 edu-flex edu-items-center edu-gap-1-5">
                <History className="edu-w-3-5 edu-h-3-5" />
                Đã được gọi gần đây ({calledStudents.length}):
              </p>
              {calledStudents.length > 0 && (
                <button type="button" onClick={clearHistory}
                  className="edu-text-xs edu-font-semibold edu-text-rose-500 edu-hover-text-rose-600">Xoá lịch sử</button>
              )}
            </div>
            {calledStudents.length === 0 ? (
              <p className="edu-text-xs edu-text-ink-40 edu-mt-1-5">Chưa ai được gọi trong phiên này.</p>
            ) : (
              <div className="edu-flex edu-gap-1-5 edu-flex-wrap edu-mt-2-2c9310">
                {[...calledStudents].reverse().slice(0, 15).map((s, i) => (
                  <span key={`${s.id}-${i}`} className="edu-text-xs edu-font-semibold edu-bg-paper2 edu-border edu-border-ink-10 edu-text-ink-70 edu-rounded-full edu-px-2-5 edu-py-1">
                    {numberById.get(s.id) ?? "?"} · {s.name}
                  </span>
                ))}
                {calledStudents.length > 15 && (
                  <span className="edu-text-xs edu-text-ink-40 edu-px-1 edu-py-1">… và {calledStudents.length - 15} bạn nữa</span>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="edu-mt-4 edu-grid edu-gap-4 edu-md-grid-cols-2 edu-2xl-grid-cols-3">
        <DiceRoller />
        <CoinFlip />
        <NumberDraw />
      </div>
    </div>
  );
}

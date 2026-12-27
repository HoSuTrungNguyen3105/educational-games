import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Expand, History, Shrink, Sparkles, Star } from "lucide-react";
import { Checkbox, Button } from "../../../components/ui";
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
      className="class-tools-name-picker-tab__block"
      style={{
        transform: `rotate(${rotation}deg)`,
        transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.8, 0.08, 1)` : "none",
      }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="class-tools-name-picker-tab__icon">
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
    <aside className="class-tools-name-picker-tab__sidebar admin-flex-row admin-bg-surface">
      <p className="class-tools-name-picker-tab__text admin-muted-text admin-bg-surface">
        Bảng số thứ tự ({students.length} học sinh)
      </p>
      <div className="class-tools-name-picker-tab__block--2">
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
              className={`class-tools-name-picker-tab__layout admin-flex-row ${
                isWinner ? "class-tools-name-picker-tab__panel admin-bg-surface admin-accent-surface" : inScope ? "class-tools-name-picker-tab__text--2 admin-muted-text" : "class-tools-name-picker-tab__text--3 admin-muted-text"
              }`}>
              <span className={`class-tools-name-picker-tab__text--4 ${
                isWinner ? "class-tools-name-picker-tab__text--5 admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-name-picker-tab__text--6 admin-muted-text admin-bg-surface"
              }`}>
                {i + 1}
              </span>
              <span className="class-tools-name-picker-tab__text--7 admin-flex-grow admin-min-width-zero">{s.name}</span>
              {s.star && <Star className="class-tools-name-picker-tab__star" aria-label="Đặc biệt" />}
              {s.gender && (
                <span className="class-tools-name-picker-tab__text--8 admin-muted-text">
                  {s.gender === "female" ? "Nữ" : "Nam"}
                </span>
              )}
              {wasCalled && !isWinner && (
                <span className="class-tools-name-picker-tab__text--9 admin-muted-text">đã gọi</span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );

  return (
    <div>
      <div className="class-tools-name-picker-tab__grid">
        <RosterPanel roster={roster} showToast={showToast} />

        <section ref={zoneRef}
          className={`class-tools-name-picker-tab__section admin-flat-shadow admin-flex-row admin-bg-surface ${isFullscreen ? "class-tools-name-picker-tab__section--2" : ""}`}>
          <div className="class-tools-name-picker-tab__layout--2 admin-flex-row">
            <div className="class-tools-name-picker-tab__layout--3 admin-flex-row admin-bg-surface admin-accent-surface">
              {[
                { key: "wheel", label: "Vòng quay" },
                { key: "draw", label: "Bốc thăm" },
              ].map((t) => (
                <Button key={t.key} type="button" disabled={spinning} onClick={() => setMode(t.key)}
                  className={`class-tools-name-picker-tab__button ${mode === t.key ? "class-tools-name-picker-tab__button--2 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface" : "class-tools-name-picker-tab__button--3 admin-muted-text"}`}>
                  {t.label}
                </Button>
              ))}
            </div>
            <Button type="button" onClick={toggleFullscreen}
              className="class-tools-name-picker-tab__button--4 admin-muted-text">
              {isFullscreen ? <Shrink className="class-tools-name-picker-tab__shrink" /> : <Expand className="class-tools-name-picker-tab__expand" />}
              {isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
            </Button>
          </div>

          <div className="class-tools-name-picker-tab__layout--4 admin-flex-row">
            <div className="class-tools-name-picker-tab__layout--5 admin-flex-row">
              <span className="class-tools-name-picker-tab__text--10 admin-muted-text">Phạm vi quay:</span>
              <div className="class-tools-name-picker-tab__layout--6 admin-flex-row admin-bg-surface admin-accent-surface">
                <Button type="button" disabled={spinning} onClick={() => setScope("all")}
                  className={`class-tools-name-picker-tab__button--5 admin-pill ${scope === "all" ? "class-tools-name-picker-tab__button--6 admin-flat-shadow admin-bg-surface" : "class-tools-name-picker-tab__button--7 admin-muted-text"}`}>
                  Tất cả ({students.length})
                </Button>
                <Button type="button" disabled={spinning || starCount === 0} onClick={() => setScope("star")}
                  title={starCount === 0 ? "Chưa có học sinh nào được đánh dấu sao đặc biệt" : ""}
                  className={`class-tools-name-picker-tab__button--8 admin-pill ${scope === "star" ? "class-tools-name-picker-tab__button--6 admin-flat-shadow admin-bg-surface" : "class-tools-name-picker-tab__button--7 admin-muted-text"}`}>
                  Chỉ đặc biệt ({starCount})
                </Button>
              </div>
            </div>
            <div className="class-tools-name-picker-tab__layout--5 admin-flex-row">
              <span className="class-tools-name-picker-tab__text--10 admin-muted-text">Số lượng gọi:</span>
              <div className="class-tools-name-picker-tab__layout--7 admin-bg-surface admin-accent-surface admin-pill">
                <Button type="button" disabled={spinning} onClick={() => setCount((c) => Math.max(1, c - 1))}
                  className="class-tools-name-picker-tab__button--9 admin-muted-text admin-pill">−</Button>
                <span className="class-tools-name-picker-tab__text--11">{count}</span>
                <Button type="button" disabled={spinning} onClick={() => setCount((c) => Math.min(5, c + 1))}
                  className="class-tools-name-picker-tab__button--9 admin-muted-text admin-pill">+</Button>
              </div>
            </div>
            <Checkbox checked={noRepeat} onChange={setNoRepeat} label="Không gọi lại người đã gọi" />
          </div>

          {students.length === 0 ? (
            <div className="class-tools-name-picker-tab__panel--2 admin-bg-surface">
              <p className="class-tools-name-picker-tab__text--12">Chưa có danh sách để gọi tên</p>
              <p className="class-tools-name-picker-tab__text--13 admin-muted-text">Nạp danh sách học sinh ở panel bên trái trước, rồi quay gọi tên tại đây.</p>
            </div>
          ) : allCalled ? (
            <div className="class-tools-name-picker-tab__panel--3 admin-bg-surface admin-accent-surface">
              <p className="class-tools-name-picker-tab__text--12">Đã gọi hết học sinh trong phạm vi này</p>
              <p className="class-tools-name-picker-tab__text--13 admin-muted-text">Bỏ chọn “Không gọi lại người đã gọi” hoặc đặt lại lịch sử để gọi tiếp.</p>
              <Button type="button" onClick={clearHistory}
                className="class-tools-name-picker-tab__button--10 admin-ink-surface admin-bg-surface admin-accent-surface">
                Đặt lại lịch sử gọi
              </Button>
            </div>
          ) : mode === "wheel" ? (
            wheelPool.length === 0 ? (
              <div className="class-tools-name-picker-tab__panel--2 admin-bg-surface">
                <p className="class-tools-name-picker-tab__text--12">Phạm vi này chưa có học sinh nào</p>
                <p className="class-tools-name-picker-tab__text--13 admin-muted-text">Đánh dấu sao “đặc biệt” cho học sinh ở panel danh sách, hoặc chuyển phạm vi về “Tất cả”.</p>
              </div>
            ) : (
            <div className="class-tools-name-picker-tab__grid--2">
              <div className="class-tools-name-picker-tab__block--3 admin-relative">
                <div className="class-tools-name-picker-tab__block--4">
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
            <div className="class-tools-name-picker-tab__grid--2">
            <div className="class-tools-name-picker-tab__layout--8 admin-gradient-surface admin-flex-row admin-bg-surface">
              {spinning && drawDisplay ? (
                <p className="class-tools-name-picker-tab__text--14">{drawDisplay}</p>
              ) : winners.length ? (
                <>
                  <p className="class-tools-name-picker-tab__text--15">Học sinh được bốc trúng</p>
                  <p className="class-tools-name-picker-tab__text--16 admin-white-text">
                    {winners.map((w) => numberLabel(w)).join("  •  ")}
                  </p>
                </>
              ) : (
                <p className="class-tools-name-picker-tab__text--17">Bấm “BỐC THĂM NGAY” để bắt đầu</p>
              )}
            </div>
            {numberTable}
            </div>
          )}

          {students.length > 0 && !allCalled && (
            <Button type="button" onClick={trigger} disabled={spinning || !eligiblePool.length}
              className="class-tools-name-picker-tab__button--11 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface">
              {spinning
                ? mode === "wheel" ? "Đang quay…" : "Đang bốc…"
                : mode === "wheel" ? "QUAY NGAY (Phím R)" : "BỐC THĂM NGAY (Phím R)"}
            </Button>
          )}

          {winners.length > 0 && !spinning && mode === "wheel" && (
            <div className="class-tools-name-picker-tab__panel--4 admin-bg-surface admin-accent-surface">
              <p className="class-tools-name-picker-tab__text--18 admin-flex-row">
                <Sparkles className="class-tools-name-picker-tab__sparkles" /> Học sinh được gọi
              </p>
              <p className="class-tools-name-picker-tab__text--19">
                {winners.map((w) => numberLabel(w)).join("  •  ")}
              </p>
            </div>
          )}

          <div className="class-tools-name-picker-tab__panel--5">
            <div className="class-tools-name-picker-tab__layout--9 admin-flex-row">
              <p className="class-tools-name-picker-tab__text--20 admin-muted-text admin-flex-row">
                <History className="class-tools-name-picker-tab__history" />
                Đã được gọi gần đây ({calledStudents.length}):
              </p>
              {calledStudents.length > 0 && (
                <Button type="button" onClick={clearHistory}
                  className="class-tools-name-picker-tab__button--12">Xoá lịch sử</Button>
              )}
            </div>
            {calledStudents.length === 0 ? (
              <p className="class-tools-name-picker-tab__text--21 admin-muted-text">Chưa ai được gọi trong phiên này.</p>
            ) : (
              <div className="class-tools-name-picker-tab__layout--10 admin-flex-row">
                {[...calledStudents].reverse().slice(0, 15).map((s, i) => (
                  <span key={`${s.id}-${i}`} className="class-tools-name-picker-tab__badge admin-muted-text admin-panel-surface admin-bg-surface admin-pill">
                    {numberById.get(s.id) ?? "?"} · {s.name}
                  </span>
                ))}
                {calledStudents.length > 15 && (
                  <span className="class-tools-name-picker-tab__text--22 admin-muted-text">… và {calledStudents.length - 15} bạn nữa</span>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="class-tools-name-picker-tab__grid--3">
        <DiceRoller />
        <CoinFlip />
        <NumberDraw />
      </div>
    </div>
  );
}

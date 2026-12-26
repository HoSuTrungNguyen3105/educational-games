/**
 * SpriteCharacterStudio.jsx — sân khấu mô phỏng & kiểm tra nhân vật 2D
 * (sprite của agent-sprite-forge, đăng ký ở lib/pixelCharacters.js).
 *
 * Hai nơi dùng:
 *   • Avatar → tab "Mô phỏng & kiểm tra" (variant="admin"): giáo viên/admin
 *     chạy thử từng nhân vật, xem mã số/clip, và bấm kiểm tra toàn bộ kho
 *     (metadata + sprite sheet của mọi clip có tải được không).
 *   • Công cụ lớp học → tab "Nhân vật" (variant="class"): trình chiếu nhân
 *     vật trên lớp — đổi hành động, cho đi qua sân khấu, toàn màn hình.
 *
 * Chỉ đọc: trang này không sửa lựa chọn của học sinh, không ghi dữ liệu.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Pause, Play, RotateCcw, Search, Shuffle } from "lucide-react";
import PixelSprite from "../../components/avatar/PixelSprite.jsx";
import {
  PIXEL_CHARACTERS,
  PIXEL_CHARACTER_CODES,
  loadPixelCharacter,
} from "../../lib/pixelCharacters.js";

const CLIP_LABELS = { idle: "Đứng yên", walk: "Đi bộ", jump: "Nhảy" };
const SPEEDS = [0.5, 1, 1.5, 2];
const BACKGROUNDS = [
  { key: "class", label: "Lớp học", css: "linear-gradient(180deg,#bae6fd 0%,#e0f2fe 62%,#fde68a 62%,#fcd34d 100%)" },
  { key: "yard", label: "Sân trường", css: "linear-gradient(180deg,#7dd3fc 0%,#e0f2fe 58%,#86efac 58%,#4ade80 100%)" },
  { key: "space", label: "Vũ trụ", css: "radial-gradient(circle at 30% 20%,#312e81,#0f172a 70%)" },
  { key: "plain", label: "Nền trắng", css: "#ffffff" },
];
const PAGE_SIZE = 24;

function kindOf(character) {
  return character.kind || "mascot";
}
const KIND_LABELS = { all: "Tất cả", avatar: "Avatar", pet: "Thú cưng", mascot: "Mascot" };

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export default function SpriteCharacterStudio({ showToast, variant = "admin" }) {
  const [kindFilter, setKindFilter] = useState("avatar");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState("01_v3");
  const [clip, setClip] = useState("idle");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [flip, setFlip] = useState(false);
  const [bg, setBg] = useState(BACKGROUNDS[0]);
  const [size, setSize] = useState(260);
  const [walkAcross, setWalkAcross] = useState(false);
  const [jumpKey, setJumpKey] = useState(0);
  const [meta, setMeta] = useState(null);
  const [health, setHealth] = useState({ checking: false, done: 0, results: {} });
  const stageRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PIXEL_CHARACTERS.filter((c) => {
      if (kindFilter !== "all" && kindOf(c) !== kindFilter) return false;
      return !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
    });
  }, [kindFilter, query]);

  const selected = PIXEL_CHARACTERS.find((c) => c.id === selectedId) || PIXEL_CHARACTERS[0];

  useEffect(() => {
    let alive = true;
    setMeta(null);
    loadPixelCharacter(selected.id).then((m) => {
      if (alive) setMeta(m);
    });
    return () => {
      alive = false;
    };
  }, [selected.id]);

  const clipNames = meta ? Object.keys(meta.clips) : ["idle", "walk", "jump"];

  function pick(id) {
    setSelectedId(id);
    setClip("idle");
    setPlaying(true);
    setWalkAcross(false);
  }

  function playClip(name) {
    setClip(name);
    setPlaying(true);
    if (name === "jump") setJumpKey((k) => k + 1);
    if (name !== "walk") setWalkAcross(false);
  }

  function randomCharacter() {
    const pool = filtered.length ? filtered : PIXEL_CHARACTERS;
    pick(pool[Math.floor(Math.random() * pool.length)].id);
  }

  async function checkAll() {
    setHealth({ checking: true, done: 0, results: {} });
    const results = {};
    let done = 0;
    const queue = [...PIXEL_CHARACTERS];
    async function worker() {
      while (queue.length) {
        const c = queue.shift();
        const m = await loadPixelCharacter(c.id);
        let ok = !!m;
        if (m) {
          for (const clipData of Object.values(m.clips)) {
            if (!(await loadImage(clipData.sheetUrl))) ok = false;
          }
        }
        results[c.id] = ok;
        done += 1;
        setHealth({ checking: true, done, results: { ...results } });
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker));
    setHealth({ checking: false, done, results });
    const failed = Object.values(results).filter((ok) => !ok).length;
    showToast?.(
      failed
        ? `Kiểm tra xong: ${failed} nhân vật lỗi tải`
        : `Kiểm tra xong: cả ${done} nhân vật tải tốt`,
      failed ? "error" : "success"
    );
  }

  const healthEntries = Object.entries(health.results);
  const failedIds = healthEntries.filter(([, ok]) => !ok).map(([id]) => id);

  return (
    <div className="edu-flex edu-flex-col edu-gap-4">
      <style>{`
        @keyframes sprite-studio-walk {
          from { transform: translateX(-38vw); }
          to { transform: translateX(38vw); }
        }
        .sprite-studio-walking { animation: sprite-studio-walk 7s linear infinite alternate; }
      `}</style>

      {/* ── Sân khấu ─────────────────────────────────────────────── */}
      <div
        ref={stageRef}
        className="edu-relative edu-overflow-hidden edu-rounded-3xl edu-border edu-border-ink-10"
        style={{ background: bg.css, minHeight: variant === "class" ? 420 : 340 }}
      >
        <div className="edu-absolute edu-inset-x-0 edu-bottom-6 edu-flex edu-justify-center">
          <div className={walkAcross ? "sprite-studio-walking" : undefined}>
            <PixelSprite
              key={`${selected.id}-${clip}-${jumpKey}`}
              character={selected.id}
              clip={clip}
              height={size}
              playing={playing}
              speed={speed}
              flip={flip}
              prefetchClips
              label={selected.name}
              fallback={
                <div className="edu-grid edu-place-items-center edu-text-center edu-text-sm edu-text-ink-50" style={{ height: size }}>
                  Không tải được nhân vật {selected.name}
                </div>
              }
            />
          </div>
        </div>
        <div className="edu-absolute edu-left-3 edu-top-3 edu-flex edu-max-w-calc-100-4rem edu-items-center edu-gap-1-5 edu-truncate edu-rounded-2xl edu-bg-white-85 edu-px-2-5 edu-py-1-5 edu-text-xs edu-font-display edu-font-bold edu-text-ink edu-shadow-sm edu-sm-left-4 edu-sm-top-4 edu-sm-max-w-calc-100-13rem edu-sm-px-3 edu-sm-py-2 edu-sm-text-sm">
          <span className="edu-truncate">{selected.name}</span>
          <span className="edu-hidden edu-truncate edu-font-normal edu-text-ink-50 edu-sm-inline">
            {KIND_LABELS[kindOf(selected)]}
            {variant === "admin" && PIXEL_CHARACTER_CODES[selected.id]
              ? ` · mã ${PIXEL_CHARACTER_CODES[selected.id]}`
              : ""}
          </span>
        </div>
        <button
          type="button"
          title="Toàn màn hình"
          aria-label="Toàn màn hình"
          onClick={() => stageRef.current?.requestFullscreen?.()}
          className="edu-absolute edu-right-3 edu-top-3 edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-bg-white-85 edu-p-2 edu-text-xs edu-font-semibold edu-text-ink edu-shadow-sm edu-hover-bg-white edu-sm-right-4 edu-sm-top-4 edu-sm-px-3 edu-sm-py-2 edu-sm-text-sm"
        >
          <Maximize2 className="edu-h-4 edu-w-4" /> <span className="edu-hidden edu-sm-inline">Toàn màn hình</span>
        </button>
      </div>

      {/* ── Điều khiển mô phỏng ──────────────────────────────────── */}
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        {clipNames.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => playClip(name)}
            className={`edu-rounded-full edu-px-4 edu-py-2 edu-text-sm edu-font-display edu-font-semibold edu-transition ${
              clip === name ? "edu-bg-emerald-600 edu-text-white" : "edu-bg-ink-5 edu-text-ink-70 edu-hover-bg-ink-10"
            }`}
          >
            {CLIP_LABELS[name] || name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-bg-ink-5 edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-text-ink-70 edu-hover-bg-ink-10"
        >
          {playing ? <Pause className="edu-h-4 edu-w-4" /> : <Play className="edu-h-4 edu-w-4" />}
          {playing ? "Tạm dừng" : "Chạy tiếp"}
        </button>
        <button
          type="button"
          onClick={() => {
            setWalkAcross((w) => !w);
            if (!walkAcross) playClip("walk");
          }}
          className={`edu-rounded-full edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-transition ${
            walkAcross ? "edu-bg-emerald-600 edu-text-white" : "edu-bg-ink-5 edu-text-ink-70 edu-hover-bg-ink-10"
          }`}
        >
          Đi qua sân khấu
        </button>
        <button
          type="button"
          onClick={() => setFlip((f) => !f)}
          className="edu-rounded-full edu-bg-ink-5 edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-text-ink-70 edu-hover-bg-ink-10"
        >
          Đảo hướng
        </button>
        <button
          type="button"
          onClick={randomCharacter}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-bg-ink-5 edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-text-ink-70 edu-hover-bg-ink-10"
        >
          <Shuffle className="edu-h-4 edu-w-4" /> Nhân vật ngẫu nhiên
        </button>
        <span className="edu-ml-2 edu-text-sm edu-text-ink-50">Tốc độ</span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSpeed(s)}
            className={`edu-rounded-full edu-px-3 edu-py-2 edu-text-sm edu-font-semibold edu-transition ${
              speed === s ? "edu-bg-ink edu-text-white" : "edu-bg-ink-5 edu-text-ink-70 edu-hover-bg-ink-10"
            }`}
          >
            {s}×
          </button>
        ))}
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <span className="edu-text-sm edu-text-ink-50">Nền</span>
        {BACKGROUNDS.map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={() => setBg(b)}
            className={`edu-rounded-full edu-px-3 edu-py-1-5 edu-text-sm edu-font-semibold edu-transition ${
              bg.key === b.key ? "edu-bg-ink edu-text-white" : "edu-bg-ink-5 edu-text-ink-70 edu-hover-bg-ink-10"
            }`}
          >
            {b.label}
          </button>
        ))}
        <label className="edu-ml-2 edu-flex edu-items-center edu-gap-2 edu-text-sm edu-text-ink-50">
          Kích thước
          <input
            type="range"
            min="140"
            max="380"
            step="20"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </label>
      </div>

      {/* ── Thông tin + kiểm tra (chỉ phía quản lí) ──────────────── */}
      {variant === "admin" && (
        <div className="edu-rounded-2xl edu-bg-ink-5 edu-p-4 edu-text-sm edu-text-ink-70">
          {meta ? (
            <p>
              <b className="edu-text-ink">{selected.id}</b>
              {meta.canvas ? ` · khung ${meta.canvas[0]}×${meta.canvas[1]}` : ""} ·{" "}
              {Object.entries(meta.clips)
                .map(([name, c]) => `${name}: ${c.count} frame${c.loop ? " (lặp)" : ""}`)
                .join(" · ")}
            </p>
          ) : (
            <p>Đang nạp thông tin nhân vật… (không nạp được thì nhân vật này đang lỗi file)</p>
          )}
          <div className="edu-mt-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
            <button
              type="button"
              disabled={health.checking}
              onClick={checkAll}
              className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-bg-emerald-600 edu-px-4 edu-py-2 edu-font-semibold edu-text-white edu-disabled-opacity-50"
            >
              <RotateCcw className="edu-h-4 edu-w-4" />
              {health.checking
                ? `Đang kiểm tra ${health.done}/${PIXEL_CHARACTERS.length}…`
                : `Kiểm tra toàn bộ ${PIXEL_CHARACTERS.length} nhân vật`}
            </button>
            {healthEntries.length > 0 && !health.checking && (
              <span>
                {healthEntries.length - failedIds.length}/{healthEntries.length} tải tốt
                {failedIds.length ? ` · lỗi: ${failedIds.join(", ")}` : ""}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Kho nhân vật ─────────────────────────────────────────── */}
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        {Object.entries(KIND_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setKindFilter(key);
              setVisible(PAGE_SIZE);
            }}
            className={`edu-rounded-full edu-px-4 edu-py-2 edu-text-sm edu-font-display edu-font-semibold edu-transition ${
              kindFilter === key ? "edu-bg-ink edu-text-white" : "edu-bg-ink-5 edu-text-ink-60 edu-hover-bg-ink-10"
            }`}
          >
            {label}
          </button>
        ))}
        <label className="edu-ml-auto edu-flex edu-items-center edu-gap-2 edu-rounded-full edu-bg-ink-5 edu-px-3 edu-py-2">
          <Search className="edu-h-4 edu-w-4 edu-text-ink-40" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder="Tìm nhân vật…"
            className="edu-w-40 edu-bg-transparent edu-text-sm edu-outline-none"
          />
        </label>
      </div>

      <div className="edu-grid edu-grid-cols-3 edu-gap-3 edu-sm-grid-cols-4 edu-md-grid-cols-6">
        {filtered.slice(0, visible).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => pick(c.id)}
            className={`edu-flex edu-flex-col edu-items-center edu-gap-1 edu-rounded-2xl edu-border edu-p-3 edu-transition ${
              c.id === selected.id
                ? "edu-border-emerald-500 edu-bg-emerald-50"
                : "edu-border-ink-10 edu-bg-white edu-hover-border-ink-25"
            }`}
          >
            <PixelSprite character={c.id} clip="idle" height={72} label={c.name}
              fallback={<span className="edu-grid edu-h-72px edu-place-items-center edu-text-2xl">⭐</span>} />
            <span className="edu-text-xs edu-font-semibold edu-text-ink">{c.name}</span>
            {health.results[c.id] !== undefined && (
              <span className={`edu-text-11px ${health.results[c.id] ? "edu-text-emerald-600" : "edu-text-red-500"}`}>
                {health.results[c.id] ? "✓ tải tốt" : "✗ lỗi tải"}
              </span>
            )}
          </button>
        ))}
      </div>
      {filtered.length > visible && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="edu-self-center edu-rounded-full edu-bg-ink-5 edu-px-5 edu-py-2 edu-text-sm edu-font-semibold edu-text-ink-70 edu-hover-bg-ink-10"
        >
          Hiện thêm ({filtered.length - visible} nhân vật nữa)
        </button>
      )}
      {!filtered.length && <p className="edu-text-sm edu-text-ink-50">Không có nhân vật nào khớp.</p>}
    </div>
  );
}

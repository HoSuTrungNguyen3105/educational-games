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

import { Button, Input } from "../../components/ui";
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
    <div className="sprite-character-studio__layout admin-flex-row">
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
        className="sprite-character-studio__panel admin-relative"
        style={{ background: bg.css, minHeight: variant === "class" ? 420 : 340 }}
      >
        <div className="sprite-character-studio__layout--2 admin-flex-row">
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
                <div className="sprite-character-studio__pixel-sprite admin-muted-text" style={{ height: size }}>
                  Không tải được nhân vật {selected.name}
                </div>
              }
            />
          </div>
        </div>
        <div className="sprite-character-studio__layout--3 admin-flat-shadow admin-flex-row admin-bg-surface">
          <span className="sprite-character-studio__text">{selected.name}</span>
          <span className="sprite-character-studio__text--2 admin-muted-text">
            {KIND_LABELS[kindOf(selected)]}
            {variant === "admin" && PIXEL_CHARACTER_CODES[selected.id]
              ? ` · mã ${PIXEL_CHARACTER_CODES[selected.id]}`
              : ""}
          </span>
        </div>
        <Button
          type="button"
          title="Toàn màn hình"
          aria-label="Toàn màn hình"
          onClick={() => stageRef.current?.requestFullscreen?.()}
          className="sprite-character-studio__button admin-flat-shadow admin-bg-surface admin-pill"
        >
          <Maximize2 className="sprite-character-studio__maximize2" /> <span className="sprite-character-studio__text--3">Toàn màn hình</span>
        </Button>
      </div>

      {/* ── Điều khiển mô phỏng ──────────────────────────────────── */}
      <div className="sprite-character-studio__layout--4 admin-flex-row">
        {clipNames.map((name) => (
          <Button
            key={name}
            type="button"
            onClick={() => playClip(name)}
            className={`sprite-character-studio__button--2 admin-pill ${
              clip === name ? "sprite-character-studio__button--3 admin-white-text admin-bg-surface admin-accent-surface" : "sprite-character-studio__button--4 admin-muted-text admin-bg-surface admin-accent-surface"
            }`}
          >
            {CLIP_LABELS[name] || name}
          </Button>
        ))}
        <Button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="sprite-character-studio__button--5 admin-muted-text admin-bg-surface admin-accent-surface admin-pill"
        >
          {playing ? <Pause className="sprite-character-studio__pause" /> : <Play className="sprite-character-studio__play" />}
          {playing ? "Tạm dừng" : "Chạy tiếp"}
        </Button>
        <Button
          type="button"
          onClick={() => {
            setWalkAcross((w) => !w);
            if (!walkAcross) playClip("walk");
          }}
          className={`sprite-character-studio__button--6 admin-pill ${
            walkAcross ? "sprite-character-studio__button--3 admin-white-text admin-bg-surface admin-accent-surface" : "sprite-character-studio__button--4 admin-muted-text admin-bg-surface admin-accent-surface"
          }`}
        >
          Đi qua sân khấu
        </Button>
        <Button
          type="button"
          onClick={() => setFlip((f) => !f)}
          className="sprite-character-studio__button--7 admin-muted-text admin-bg-surface admin-accent-surface admin-pill"
        >
          Đảo hướng
        </Button>
        <Button
          type="button"
          onClick={randomCharacter}
          className="sprite-character-studio__button--5 admin-muted-text admin-bg-surface admin-accent-surface admin-pill"
        >
          <Shuffle className="sprite-character-studio__shuffle" /> Nhân vật ngẫu nhiên
        </Button>
        <span className="sprite-character-studio__text--4 admin-muted-text">Tốc độ</span>
        {SPEEDS.map((s) => (
          <Button
            key={s}
            type="button"
            onClick={() => setSpeed(s)}
            className={`sprite-character-studio__button--8 admin-pill ${
              speed === s ? "sprite-character-studio__button--9 admin-ink-surface admin-white-text admin-bg-surface admin-accent-surface" : "sprite-character-studio__button--4 admin-muted-text admin-bg-surface admin-accent-surface"
            }`}
          >
            {s}×
          </Button>
        ))}
      </div>

      <div className="sprite-character-studio__layout--4 admin-flex-row">
        <span className="sprite-character-studio__text--5 admin-muted-text">Nền</span>
        {BACKGROUNDS.map((b) => (
          <Button
            key={b.key}
            type="button"
            onClick={() => setBg(b)}
            className={`sprite-character-studio__button--10 admin-pill ${
              bg.key === b.key ? "sprite-character-studio__button--9 admin-ink-surface admin-white-text admin-bg-surface admin-accent-surface" : "sprite-character-studio__button--4 admin-muted-text admin-bg-surface admin-accent-surface"
            }`}
          >
            {b.label}
          </Button>
        ))}
        <label className="sprite-character-studio__label admin-muted-text admin-flex-row">
          Kích thước
          <Input variant="plain" eventChange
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
        <div className="sprite-character-studio__panel--2 admin-muted-text admin-bg-surface admin-accent-surface">
          {meta ? (
            <p>
              <b className="sprite-character-studio__text--6">{selected.id}</b>
              {meta.canvas ? ` · khung ${meta.canvas[0]}×${meta.canvas[1]}` : ""} ·{" "}
              {Object.entries(meta.clips)
                .map(([name, c]) => `${name}: ${c.count} frame${c.loop ? " (lặp)" : ""}`)
                .join(" · ")}
            </p>
          ) : (
            <p>Đang nạp thông tin nhân vật… (không nạp được thì nhân vật này đang lỗi file)</p>
          )}
          <div className="sprite-character-studio__layout--5 admin-flex-row">
            <Button
              type="button"
              disabled={health.checking}
              onClick={checkAll}
              className="sprite-character-studio__button--11 admin-white-text admin-bg-surface admin-accent-surface admin-pill"
            >
              <RotateCcw className="sprite-character-studio__rotate-ccw" />
              {health.checking
                ? `Đang kiểm tra ${health.done}/${PIXEL_CHARACTERS.length}…`
                : `Kiểm tra toàn bộ ${PIXEL_CHARACTERS.length} nhân vật`}
            </Button>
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
      <div className="sprite-character-studio__layout--4 admin-flex-row">
        {Object.entries(KIND_LABELS).map(([key, label]) => (
          <Button
            key={key}
            type="button"
            onClick={() => {
              setKindFilter(key);
              setVisible(PAGE_SIZE);
            }}
            className={`sprite-character-studio__button--2 admin-pill ${
              kindFilter === key ? "sprite-character-studio__button--9 admin-ink-surface admin-white-text admin-bg-surface admin-accent-surface" : "sprite-character-studio__button--12 admin-muted-text admin-bg-surface admin-accent-surface"
            }`}
          >
            {label}
          </Button>
        ))}
        <label className="sprite-character-studio__label--2 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
          <Search className="sprite-character-studio__search admin-muted-text" />
          <Input variant="plain" eventChange
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder="Tìm nhân vật…"
            className="sprite-character-studio__field admin-bg-surface"
          />
        </label>
      </div>

      <div className="sprite-character-studio__grid">
        {filtered.slice(0, visible).map((c) => (
          <Button
            key={c.id}
            type="button"
            onClick={() => pick(c.id)}
            className={`sprite-character-studio__button--13 admin-flex-row ${
              c.id === selected.id
                ? "sprite-character-studio__button--14 admin-bg-surface admin-accent-surface"
                : "sprite-character-studio__button--15 admin-bg-surface"
            }`}
          >
            <PixelSprite character={c.id} clip="idle" height={72} label={c.name}
              fallback={<span className="sprite-character-studio__pixel-sprite--2">⭐</span>} />
            <span className="sprite-character-studio__text--7">{c.name}</span>
            {health.results[c.id] !== undefined && (
              <span className={`sprite-character-studio__text--8 ${health.results[c.id] ? "sprite-character-studio__text--9" : "sprite-character-studio__text--10"}`}>
                {health.results[c.id] ? "✓ tải tốt" : "✗ lỗi tải"}
              </span>
            )}
          </Button>
        ))}
      </div>
      {filtered.length > visible && (
        <Button
          type="button"
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="sprite-character-studio__button--16 admin-muted-text admin-bg-surface admin-accent-surface admin-pill"
        >
          Hiện thêm ({filtered.length - visible} nhân vật nữa)
        </Button>
      )}
      {!filtered.length && <p className="sprite-character-studio__text--5 admin-muted-text">Không có nhân vật nào khớp.</p>}
    </div>
  );
}

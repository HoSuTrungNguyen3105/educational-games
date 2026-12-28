/**
 * DressUpCustomizer.jsx — modal tùy chỉnh avatar + thú cưng ngay trong profile.
 *
 * Dùng chung data với 2 game "Tiệm thời trang cho Bé" / "Tiệm thay đồ thú cưng"
 * (EG_DRESSUP, nạp qua `src/lib/dressUpAvatar.js`) nên bộ đồ chọn ở đây và trong
 * game là một.
 *
 * Lưu: ghi localStorage (để mở app không cần mạng vẫn thấy đúng) rồi PUT
 * `/api/auth/me` với `{ avatar }` hoặc `{ pet }`.
 */

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import {
  getDressUp, sanitizeFor, renderDressUpSvg,
  itemLabel, outfitKey, ensureDressUpCss, kidDefaultOutfit, defaultPixelCharacterId,
  AVATAR_ITEMS_CONFIG_KEY, setAvatarItemOverrides, isAvatarItemHidden,
} from "../../lib/dressUpAvatar.js";
import { gameConfigStore } from "../../services/api.js";
import { PrimaryButton, GhostButton } from "../ui";
import { Ban, Check, Dices, Eye, Rotate3d, RotateCcw, Save, X } from "lucide-react";
import CharacterStage from "../character/CharacterStage.jsx";
import MovableSvgAvatar from "./MovableSvgAvatar.jsx";
import MovableBean3D from "../character/MovableBean3D.jsx";
import PixelSprite from "./PixelSprite.jsx";
import { PIXEL_CHARACTERS } from "../../lib/pixelCharacters.js";
import { CHARACTERS_3D, glbSlugForBodyId } from "../../config/character3d.js";
import { characterPublicUrl } from "../../config/characterBodies.js";

/* Mô hình bé trai 3D (body/boy-character.glb) — nạp lười, chỉ tải khi
 * bé bấm nút 3D trên sân khấu. */
const BoyCharacter3D = lazy(() => import("../character/BoyCharacter3D.jsx"));

const SCOPES = {
  avatar: {
    title: "Tùy chỉnh Avatar",
    defaultState: () => kidDefaultOutfit(),
    sanitize: (v) => sanitizeFor("avatar", v),
    tabs: (st) => [...getDressUp().kidTabs(st), { k: "pixel", l: "🎨 2D" }],
    cfg: (k, st) => (k === "pixel" ? { kind: "pixel", ids: [], nullable: true } : getDressUp().kidTabCfg(k, st)),
  },
  pet: {
    title: "Tùy chỉnh Thú cưng",
    defaultState: () => getDressUp().pet.defaults,
    sanitize: (v) => sanitizeFor("pet", v),
    tabs: () => [{ k: "animal", l: "Loài" }, ...getDressUp().pet.tabs, { k: "pixel", l: "🎨 2D" }],
    // `pet.opts[k]` là { map, ids, colors?, vb } → chuẩn hoá về cùng shape với
    // `kidTabCfg()` để phần render dùng chung một nhánh.
    cfg: (k) => {
      if (k === "pixel") return { kind: "pixel", ids: [], nullable: true };
      if (k === "animal") {
        const api = getDressUp();
        return {
          kind: "svg",
          ids: Object.keys(api.pet.animals),
          vb: "0 0 200 200",
          nullable: false,
          pv: (id) => api.pet.preview({ animal: id }),
        };
      }
      const o = getDressUp().pet.opts[k];
      return {
        kind: o.colors ? "dot" : "svg",
        ids: o.ids,
        vb: o.vb,
        nullable: true,
        dot: (id) => (id === "stripe" ? "linear-gradient(#5aa9e6 50%,#fff 50%)" : o.map[id]),
        pv: (id) => o.map[id] || "",
      };
    },
  },
};

/* Các lớp tạo nên "nhân vật": thân + da + mặt + tóc (hoặc loài thú cưng).
 * 🎲 Ngẫu nhiên không đụng tới — bé trai ra bé trai, bé gái ra bé gái, đã chọn
 * mèo thì vẫn là mèo — chỉ thay áo/váy/quần/giày/kính/mũ/phụ kiện. */
const IDENTITY_FIELDS = {
  avatar: ["body", "skin", "face", "hair", "hairColor"],
  pet: ["animal"],
};

const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* Sân khấu nhân vật Bản 3: chạy clip idle/walk/jump của sprite +
 * nút Trái/Phải (đi từng bước), Nhảy, và Tự đi dạo (đi qua lại tự
 * động, chạm mép là quay đầu) — như trang index của gói
 * sprites-overnight. Thuần trình diễn, không đụng vào draft. */
function SpriteStage({ character }) {
  const [clip, setClip] = useState("idle");
  const [dir, setDir] = useState(1);
  const [x, setX] = useState(0);
  const [auto, setAuto] = useState(false);
  const walkTimer = useRef(null);

  useEffect(() => {
    setClip("idle");
    setDir(1);
    setX(0);
    setAuto(false);
  }, [character]);

  useEffect(() => {
    if (!auto) return undefined;
    const t = setInterval(() => {
      setX((prev) => {
        const next = prev + dir * 4;
        if (next > 120) { setDir(-1); return 120; }
        if (next < -120) { setDir(1); return -120; }
        return next;
      });
    }, 50);
    return () => clearInterval(t);
  }, [auto, dir]);

  function step(d) {
    setAuto(false);
    setDir(d);
    setX((prev) => Math.max(-130, Math.min(130, prev + d * 28)));
    setClip("walk");
    clearTimeout(walkTimer.current);
    walkTimer.current = setTimeout(() => setClip("idle"), 650);
  }
  function jump() {
    setClip("jump");
  }
  function toggleAuto() {
    setAuto((a) => !a);
    setClip(auto ? "idle" : "walk");
  }

  /* Anos cao hơn hẳn các nhân vật Bản 3 trong cùng khung 900×900 nên
   * sân khấu thu riêng xuống 0.78 (nhân vật khác giữ 1.15 như cũ). */
  const stageScale = character === "anos_base_v3" || character === "anos_demon_v3" ? 0.78
    : character === "ghost_v3" || character === "ghost_halloween_v3" ? 0.92 : 1.15;
  const btn = "h-9 rounded-full px-3 grid place-items-center text-white text-xs font-extrabold shadow-lg transition active:scale-95";
  const btnStyle = { background: "rgba(29,43,82,0.85)" };
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[min(100%,30vh)] sm:w-[min(100%,36vh)] md:w-[min(100%,68vh)] px-1" style={{ transform: `translateX(${x}px) scaleX(${dir}) scale(${stageScale})`, transition: "transform 60ms linear" }}>
          {/* fluid: sprite nở theo bề ngang sân khấu; scale 1.15 phóng
            * thêm một cỡ cho nhân vật bự (Nguyên chốt 2026-12-09) —
            * nhân với scaleX(dir) nên lật hướng vẫn đều hai trục.
            * prefetchClips: nạp sẵn sheet walk/jump để bấm nút là chạy
            * ngay, không chờ tải. */}
          <PixelSprite
            character={character}
            clip={clip}
            fluid
            prefetchClips
            onEnd={() => setClip(auto ? "walk" : "idle")}
          />
        </div>
      </div>
      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
        <button type="button" className={btn} style={btnStyle} onClick={() => step(-1)} title="Đi sang trái">⬅ Đi</button>
        <button type="button" className={btn} style={btnStyle} onClick={() => step(1)} title="Đi sang phải">Đi ➡</button>
        <button type="button" className={btn} style={btnStyle} onClick={jump} title="Nhảy lên">⬆ Nhảy</button>
        <button type="button" className={btn} style={{ ...btnStyle, ...(auto ? { background: "var(--accent)" } : {}) }} onClick={toggleAuto} aria-pressed={auto} title="Tự đi dạo qua lại">🚶 Đi dạo</button>
      </div>
    </div>
  );
}

const ANOS_CHARACTER_IDS = new Set(["anos_base_v3", "anos_demon_v3"]);

export default function DressUpCustomizer({ kind = "avatar", initial, onClose, onSave, canViewAnos = false }) {
  const cfg = SCOPES[kind];
  const [draft, setDraft] = useState(() => {
    const clean = cfg.sanitize(initial) || cfg.defaultState();
    // Không có avatar_anos.view thì không hiện sân khấu/thẻ Anos kể cả khi
    // hồ sơ cũ từng lưu Anos; draft lùi về Bé Trai để vẫn lưu lựa chọn khác.
    if (kind === "avatar" && !canViewAnos && ANOS_CHARACTER_IDS.has(clean.pixelCharacter)) {
      return cfg.sanitize({ ...clean, pixelCharacter: defaultPixelCharacterId(clean), characterMode: "v3" });
    }
    return clean;
  });
  const [tab, setTab] = useState(() => {
    const list = cfg.tabs(cfg.sanitize(initial) || cfg.defaultState());
    return list[0]?.k;
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  /* Modal toàn màn hình (fixed inset-0): khoá cuộn trang nền /profile
   * trong lúc mở — không khoá thì thanh cuộn của trang nền vẫn hiện ở
   * mép phải cạnh thanh cuộn của lưới nhân vật (2 thanh cuộn, Nguyên
   * báo 2026-12-10) và lăn chuột trên modal còn cuộn cả nền phía sau. */
  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, []);

  /* ── Sân khấu nhân vật (chỉ avatar): mở modal thì vẫy chào rồi về
   * idle; chọn Thân mới thì nhảy ăn mừng một nhịp; xoay giả 3D bằng
   * nút xoay hoặc kéo ngang trên nhân vật (nhả ra là tự về chính diện). ── */
  const [stageMood, setStageMood] = useState("wave");
  /* Chế độ nhân vật (Nguyên chốt 2026-12-09): "svg" = 2D hiện tại (SVG,
   * chọn + lưu được), "v3" = 2D Bản 3 sprites-overnight (chọn + lưu
   * được), "3d" = 3D BETA DEMO (chỉ xem thử, KHÔNG chọn/lưu). Đổi giữa
   * svg và v3 thì trang chủ/hồ sơ đổi theo sau khi Lưu. */
  const [mode, setMode] = useState(() => (draft.characterMode === "v3" || draft.pixelCharacter ? "v3" : "svg")); // svg | v3 | 3d
  /* Thân 3D đang XEM THỬ ở chế độ BETA (null = thân hiện tại của bé).
   * Chỉ đổi hình trên sân khấu, không ghi vào draft, không lưu. */
  const [previewBodyId, setPreviewBodyId] = useState(null);
  const [turnX, setTurnX] = useState(0);
  /* Góc xoay RIÊNG cho chế độ 3D (radian, không tự về 0 khi nhả tay —
   * bé kéo tới đâu nhân vật đứng yên tới đó để xem được mặt sau). */
  const [rotY3d, setRotY3d] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);
  /* Nhảy nhẹ mỗi lần chọn đồ / tung ngẫu nhiên / lưu xong — MovableSvgAvatar
   * nhận tín hiệu này (chỉ nhánh avatar). */
  const [jumpKey, setJumpKey] = useState(0);
  const dragRef = useRef(null);
  useEffect(() => {
    if (kind !== "avatar") return undefined;
    const t = setTimeout(() => setStageMood("idle"), 1900);
    return () => clearTimeout(t);
  }, [kind]);

  function stagePointerDown(e) {
    /* Bấm trúng nút trên sân khấu (xoay, 2D/3D…) thì KHÔNG bắt đầu kéo:
     * setPointerCapture sẽ chiếm luôn pointerup về phía sân khấu, nút
     * không bao giờ nhận được click → bấm mà không có tác dụng. */
    if (e.target.closest("button")) return;
    dragRef.current = { x: e.clientX, turn: mode === "3d" ? rotY3d : turnX };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function stagePointerMove(e) {
    const d = dragRef.current;
    if (!d) return;
    if (mode === "3d") {
      setRotY3d(d.turn + (e.clientX - d.x) * 0.012);
      return;
    }
    const next = Math.max(-1, Math.min(1, d.turn + (e.clientX - d.x) / 130));
    setTurnX(next);
  }
  function stagePointerUp() {
    dragRef.current = null;
    /* 2D: nhả tay là về chính diện (giả lập 3D). 3D: giữ nguyên góc
     * đang xoay để bé ngắm mặt sau bao lâu tùy thích. */
    if (mode !== "3d") setTurnX(0);
  }

  /* Modal vẽ SVG trực tiếp (không qua DressUpAvatar) → tự nạp CSS .eg-du svg. */
  useEffect(() => {
    ensureDressUpCss();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const [, setOverridesVersion] = useState(0);
  useEffect(() => {
    if (kind !== "avatar") return undefined;
    let alive = true;
    gameConfigStore.get(AVATAR_ITEMS_CONFIG_KEY)
      .then((r) => {
        if (!alive) return;
        setAvatarItemOverrides(r?.config?.values?.overrides);
        setOverridesVersion((v) => v + 1);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [kind]);

  const tabs = useMemo(() => cfg.tabs(draft), [cfg, draft]);
  /* Hàng tab của chế độ 2D hiện tại — tab 🎨 2D đã thành chế độ riêng. */
  const svgTabs = useMemo(() => tabs.filter((t) => t.k !== "pixel"), [tabs]);

  /* Đổi chế độ: sang "svg" thì xoá pixelCharacter (Lưu xong là về avatar
   * thường ở mọi nơi); sang "v3" thì panel hiện lưới nhân vật Bản 3;
   * "3d" chỉ xem, không đụng vào draft. */
  function switchMode(next) {
    setMode(next);
    /* Ghi `characterMode` vào draft để khi Lưu, API (PUT /auth/me) lưu
     * lại đúng chế độ đã chọn — vào lại là nhận đúng model đó. Chế độ
     * 3d BETA chỉ xem nên không ghi. */
    if (next === "svg") {
      setDraft(cfg.sanitize({ ...draft, pixelCharacter: null, characterMode: "svg" }));
      if (tab === "pixel") setTab(svgTabs[0]?.k);
    } else if (next === "v3") {
      setDraft(cfg.sanitize({ ...draft, characterMode: "v3" }));
    }
  }
  // Tab đang chọn có thể biến mất (đổi sang rồng, mặc váy…) → rơi về tab đầu.
  const activeTab = svgTabs.find((t) => t.k === tab) || svgTabs[0];
  const field = activeTab?.k;
  const activeCfg = field ? cfg.cfg(field, draft) : null;

  // Nhân vật 3D của sân khấu: ở BETA thì là thân đang xem thử (mặc định
  // thân hiện tại của bé), slug suy từ body id.
  const slug3d = kind === "avatar" ? glbSlugForBodyId(previewBodyId || draft.body) : "body";

  function pick(id) {
    if (!field) return;
    /* Chọn Thân = chọn trai/gái → kèm "diện" chuẩn của thân đó (tóc + áo quần),
     * giống nút preset bên admin; các lớp khác vẫn giữ đồ bé đang mặc. */
    if (kind === "avatar" && field === "body") {
      setDraft(getDressUp().applyBody(draft, id));
      setCelebrateKey((k) => k + 1);
      return;
    }
    setDraft(cfg.sanitize({ ...draft, [field]: id || null }));
    setJumpKey((k) => k + 1);
  }

  /* Chọn nhân vật pixel (tab ⭐ Pixel): ghi vào field `pixelCharacter`
   * — sanitize ở cả client (dressUpAvatarData) lẫn server
   * (outfitCatalog) đều đã cho phép field này. */
  function setPixel(id) {
    if (!canViewAnos && ANOS_CHARACTER_IDS.has(id)) return;
    setDraft(cfg.sanitize({ ...draft, pixelCharacter: id || null, characterMode: "v3" }));
    if (kind === "avatar") setJumpKey((k) => k + 1);
  }

  function randomize() {
    const keep = IDENTITY_FIELDS[kind];
    const next = { ...draft };
    for (const t of cfg.tabs(draft)) {
      if (keep.includes(t.k) || t.k === "pixel") continue;
      const c = cfg.cfg(t.k, draft);
      const visibleIds = kind === "avatar"
        ? c.ids.filter((id) => !isAvatarItemHidden(t.k, id) || draft[t.k] === id)
        : c.ids;
      next[t.k] = pickOne(c.nullable ? [null, ...visibleIds] : visibleIds);
    }
    setDraft(cfg.sanitize(next));
    setJumpKey((k) => k + 1);
  }

  function reset() {
    setDraft(cfg.sanitize(cfg.defaultState()));
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      /* Đang ở 2D Bản 3 mà chưa bấm chọn nhân vật nào (sân khấu đang
       * xem trước nhân vật mặc định) → Lưu là chốt luôn nhân vật mặc
       * định đó, để hồ sơ khớp đúng hình bé vừa thấy. */
      const finalDraft = mode === "v3" && !draft.pixelCharacter
        ? cfg.sanitize({ ...draft, pixelCharacter: kind === "pet" ? "cat" : defaultPixelCharacterId(draft), characterMode: "v3" })
        : draft;
      // 1) ghi cache máy trước → mở app khi offline vẫn thấy bộ đồ mới
      try {
        localStorage.setItem(
          outfitKey(kind),
          JSON.stringify({ v: 1, value: finalDraft, updatedAt: new Date().toISOString() })
        );
      } catch { /* localStorage bị chặn */ }
      // 2) đẩy lên hồ sơ
      await onSave(kind, finalDraft);
      setSaving(false);
      setJumpKey((k) => k + 1);
      setMessage({ ok: true, text: "Đã lưu vào hồ sơ" });
      setTimeout(onClose, 650);
    } catch {
      setSaving(false);
      setMessage({ ok: false, text: "Đã lưu trên máy, chưa lên được hồ sơ" });
    }
  }

  const ids = (activeCfg?.ids || []).filter(
    (id) => kind !== "avatar" || !isAvatarItemHidden(field, id) || draft[field] === id,
  );
  const svg = useMemo(() => renderDressUpSvg(kind, draft), [kind, draft]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "var(--stage)", paddingTop: "var(--sat)", paddingBottom: "var(--sab)" }}
    >
      <div
        className="w-full flex-1 min-h-0 flex flex-col overflow-hidden"
        style={{ border: "1px solid var(--line)" }}
      >
        {/* đầu */}
        <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ background: "var(--card)", borderBottom: "1px solid var(--line)" }}>
          <h3 className="font-display text-base font-bold text-ink">{cfg.title}</h3>
          <button onClick={onClose} aria-label="Đóng" className="text-ink/40 hover:text-ink px-1"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* sân khấu — avatar dùng CharacterStage (nhân vật giả 3D: vẫy
              chào khi mở, nhảy khi đổi Thân, xoay bằng nút/kéo ngang);
              thú cưng giữ cách vẽ SVG trực tiếp như cũ. */}
          {kind === "avatar" ? (
            <div
              className="relative shrink-0 h-[30vh] sm:h-[36vh] md:h-auto md:w-[48%] md:max-w-lg p-3 md:p-5 md:border-r md:border-black/10 select-none"
              style={{ background: "var(--bg)", borderBottom: "1px solid var(--line)", touchAction: "pan-y" }}
              onPointerDown={stagePointerDown}
              onPointerMove={stagePointerMove}
              onPointerUp={stagePointerUp}
              onPointerCancel={stagePointerUp}
            >
              {/* MovableSvgAvatar (#SVG-2D): nhân vật đi lại/nhảy ngay
                  trên sân khấu này; CharacterStage vẫn giữ nguyên wave
                  khi mở, celebrate khi đổi Thân và xoay kéo/nút. Cụm nút
                  di chuyển nằm góc phải dưới, nút xoay #160 ở góc trái. */}
              {mode === "v3" ? (
                <SpriteStage character={draft.pixelCharacter || defaultPixelCharacterId(draft)} />
              ) : mode === "3d" ? (
                <MovableBean3D
                  key={slug3d}
                  Bean={BoyCharacter3D}
                  slug={slug3d}
                  rotY={rotY3d}
                  jumpSignal={jumpKey + celebrateKey}
                  onError={() => switchMode("svg")}
                />
              ) : (
                <MovableSvgAvatar className="du-stage-movable h-full w-full" jumpSignal={jumpKey}>
                  <CharacterStage
                    bodyId={draft.body}
                    accessories={draft}
                    mood={stageMood}
                    turnX={turnX}
                    celebrateKey={celebrateKey}
                    label={cfg.title}
                  />
                </MovableSvgAvatar>
              )}
              {mode === "3d" && (
                <span className="absolute left-3 top-3 z-20 rounded-full px-3 py-1 text-[11px] font-extrabold text-white shadow" style={{ background: "#e8590c" }}>
                  3D · BETA DEMO
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (mode === "3d") {
                    /* Mỗi lần bấm: quay thêm nửa vòng (trước ↔ sau). */
                    setRotY3d((t) => Math.round(t / Math.PI) * Math.PI + Math.PI);
                  } else {
                    setTurnX((t) => (t === 0 ? 0.85 : 0));
                  }
                }}
                aria-label="Xoay nhân vật"
                aria-pressed={mode === "3d" ? Math.round(rotY3d / Math.PI) % 2 !== 0 : turnX !== 0}
                title="Xoay nhân vật (hoặc kéo ngang trên nhân vật)"
                className={"absolute left-3 bottom-3 w-11 h-11 rounded-2xl grid place-items-center text-white shadow-lg transition active:scale-95" + (mode === "v3" ? " hidden" : "")}
                style={{ background: "rgba(29,43,82,0.85)" }}
              >
                <Rotate3d className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div
              className="relative shrink-0 h-[30vh] sm:h-[36vh] md:h-auto md:w-[48%] md:max-w-lg flex items-center justify-center p-3 md:p-5 md:border-r md:border-black/10"
              style={{ background: "var(--bg)", borderBottom: "1px solid var(--line)" }}
            >
              {mode === "v3" || draft.pixelCharacter ? (
                <SpriteStage character={draft.pixelCharacter || "cat"} />
              ) : (
                <MovableSvgAvatar
                  className="du-stage-movable h-full w-full"
                  jumpSignal={jumpKey}
                  controlsLabel="Điều khiển thú cưng"
                >
                  <div
                    className="eg-du w-full h-full"
                    role="img"
                    aria-label={cfg.title}
                    dangerouslySetInnerHTML={{ __html: svg }}
                  />
                </MovableSvgAvatar>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0 flex flex-col">
            {/* Bộ chọn 3 chế độ nhân vật: 2D hiện tại | 2D Bản 3 | 3D BETA */}
            <div className="flex gap-1.5 px-3 py-2 shrink-0" style={{ background: "var(--card)", borderBottom: "1px solid var(--line)" }}>
              {/* Thú cưng KHÔNG có 3D BETA (chưa có mô hình 3D cho pet) — chỉ 2 chế độ 2D. */}
              {(kind === "pet"
                ? [{ k: "svg", l: "🎨 2D hiện tại" }, { k: "v3", l: "🖼️ 2D · Bản 3" }]
                : [{ k: "svg", l: "🎨 2D hiện tại" }, { k: "v3", l: "🖼️ 2D · Bản 3" }, { k: "3d", l: "🧊 3D · BETA" }]).map((m) => (
                <button
                  key={m.k}
                  type="button"
                  onClick={() => switchMode(m.k)}
                  aria-pressed={mode === m.k}
                  className={`flex-1 rounded-full px-2 py-1.5 text-[13px] font-bold transition ${mode === m.k ? "text-white" : "text-ink/60 hover:text-ink"}`}
                  style={mode === m.k ? { background: "var(--accent)" } : { background: "var(--bg)" }}
                >
                  {m.l}
                </button>
              ))}
            </div>
            {mode === "3d" ? (
              <>
                <div className="px-3 py-2 shrink-0" style={{ background: "var(--card)", borderBottom: "1px solid var(--line)" }}>
                  <p className="text-sm font-bold text-ink">🧊 Nhân vật 3D — BETA DEMO</p>
                  <p className="text-xs text-ink/50">Bấm vào một nhân vật để XEM THỬ trên sân khấu — bản thử nghiệm, chưa chọn và lưu được.</p>
                </div>
                {kind === "avatar" ? (
                  <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3" style={{ background: "var(--card)" }}>
                    <div className="grid grid-cols-3 min-[420px]:grid-cols-4 lg:grid-cols-5 gap-2">
                      {CHARACTERS_3D.map((c) => {
                        const viewing = (previewBodyId || draft.body) === c.bodyId;
                        return (
                          <button
                            key={c.bodyId}
                            type="button"
                            onClick={() => setPreviewBodyId(c.bodyId)}
                            aria-pressed={viewing}
                            title={`Xem thử ${c.name} (không lưu)`}
                            className="du-card"
                            style={{
                              background: "var(--stage)",
                              borderColor: viewing ? "#e8590c" : "var(--line)",
                              borderStyle: viewing ? "dashed" : "solid",
                              boxShadow: viewing ? "0 0 0 2px #e8590c" : "0 1px 2px rgba(30,20,10,.08)",
                            }}
                          >
                            <span className="du-card__pv">
                              <img src={characterPublicUrl(c.thumb)} alt={c.name} className="h-full w-full object-contain" draggable={false} />
                            </span>
                            <span className="du-card__name">{c.name}</span>
                            {viewing && (
                              <span className="du-card__badge" style={{ background: "#e8590c" }}><Eye className="w-3 h-3" /></span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-ink/50 mt-3 leading-relaxed">
                      Đang xem thử 3D (BETA DEMO): kéo ngang trên nhân vật để xoay.
                      Lựa chọn ở đây không được lưu — muốn đổi nhân vật thật thì
                      quay lại một trong hai chế độ 2D.
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 flex flex-col items-center justify-center text-center gap-2" style={{ background: "var(--card)" }}>
                    <p className="text-4xl">🧊</p>
                    <p className="text-sm font-bold text-ink">Thú cưng 3D đang thử nghiệm</p>
                    <p className="text-xs text-ink/50 leading-relaxed" style={{ maxWidth: 280 }}>
                      Chưa có mô hình 3D cho thú cưng — quay lại một trong hai
                      chế độ 2D để thay thú cưng nhé.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
            {/* Hàng tab LINH KIỆN chỉ thuộc chế độ 2D hiện tại — ở 2D
              * Bản 3 ẩn hẳn (Bản 3 không có linh kiện), cả avatar lẫn pet. */}
            {mode === "svg" && (
            <div className="flex gap-1.5 px-3 py-2 overflow-x-auto shrink-0" style={{ background: "var(--card)", borderBottom: "1px solid var(--line)" }}>
              {svgTabs.map((t) => (
                <button
                  key={t.k}
                  onClick={() => setTab(t.k)}
                  className={`flex-none rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    t.k === activeTab?.k ? "text-white" : "text-ink/60 hover:text-ink"
                  }`}
                  style={t.k === activeTab?.k ? { background: "var(--accent)" } : { background: "var(--bg)" }}
                >
                  {t.l}
                </button>
              ))}
            </div>
            )}

            {/* lựa chọn */}
            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3" style={{ background: "var(--card)" }}>
              {mode === "v3" ? (
                <div>
                  <div className="grid grid-cols-3 min-[420px]:grid-cols-4 lg:grid-cols-5 gap-2">
                    <button
                      onClick={() => switchMode("svg")}
                      className="du-card"
                      style={{
                        background: "var(--stage)",
                        borderColor: "var(--line)",
                        boxShadow: "0 1px 2px rgba(30,20,10,.08)",
                      }}
                      title="Quay về avatar 2D hiện tại"
                    >
                      <span className="du-card__pv">
                        <Ban className="w-6 h-6 text-ink/35" />
                      </span>
                      <span className="du-card__name">2D thường</span>
                    </button>
                    {PIXEL_CHARACTERS.filter((c) => c.kind === kind && (canViewAnos || !ANOS_CHARACTER_IDS.has(c.id))).map((c) => {
                      const selected = draft.pixelCharacter === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => setPixel(c.id)}
                          aria-pressed={selected}
                          title={c.name}
                          className="du-card"
                          style={{
                            background: "var(--stage)",
                            borderColor: selected ? "var(--accent)" : "var(--line)",
                            boxShadow: selected ? "0 0 0 2px var(--accent)" : "0 1px 2px rgba(30,20,10,.08)",
                          }}
                        >
                          <span className="du-card__pv">
                            {/* fluid: nhân vật lấp đầy ô vuông xem trước
                                (frame 900×900) — trước đây height cố định
                                104px nên nhân vật bé tí giữa ô to, Nguyên
                                yêu cầu bự gần bung ra khỏi ô 2026-12-10. */}
                            <PixelSprite character={c.id} clip="idle" fluid fallback={<span className="text-6xl">⭐</span>} />
                          </span>
                          <span className="du-card__name">{c.name}</span>
                          {selected && (
                            <span className="du-card__badge"><Check className="w-3 h-3" /></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-ink/50 mt-3 leading-relaxed">
                    Chế độ 2D · Bản 3 (gói sprites-overnight): chọn nhân vật ở đây rồi
                    bấm Lưu — nhân vật hiện ở trang chủ, hồ sơ và trang thú cưng.
                    Tạm thời không thay trang phục cho nhân vật Bản 3;
                    muốn về avatar thường thì chọn thẻ “2D thường” hoặc chế độ 2D hiện tại.
                  </p>
                </div>
              ) : (
              <div className="grid grid-cols-3 min-[420px]:grid-cols-4 lg:grid-cols-5 gap-2">
                {activeCfg?.nullable && (
                  <button
                    onClick={() => pick(null)}
                    aria-pressed={!draft[field]}
                    className="du-card"
                    style={{
                      background: "var(--stage)",
                      borderColor: !draft[field] ? "var(--accent)" : "var(--line)",
                      boxShadow: !draft[field] ? "0 0 0 2px var(--accent)" : "0 1px 2px rgba(30,20,10,.08)",
                    }}
                    title="Không dùng"
                  >
                    <span className="du-card__pv">
                      <Ban className="w-6 h-6 text-ink/35" />
                    </span>
                    <span className="du-card__name">Không dùng</span>
                    {!draft[field] && (
                      <span className="du-card__badge"><Check className="w-3 h-3" /></span>
                    )}
                  </button>
                )}
                {ids.map((id) => {
                  const selected = draft[field] === id;
                  const name = activeCfg.label ? activeCfg.label(id) : itemLabel(kind, field, id);
                  return (
                    <button
                      key={String(id)}
                      onClick={() => pick(id)}
                      aria-pressed={selected}
                      title={name}
                      className="du-card"
                      style={{
                        background: "var(--stage)",
                        borderColor: selected ? "var(--accent)" : "var(--line)",
                        boxShadow: selected ? "0 0 0 2px var(--accent)" : "0 1px 2px rgba(30,20,10,.08)",
                      }}
                    >
                      <span className="du-card__pv">
                        {activeCfg.kind === "dot" ? (
                          <span className="w-[52%] aspect-square rounded-full border border-black/10" style={{ background: activeCfg.dot(id) }} />
                        ) : (
                          <svg viewBox={activeCfg.vbFor ? activeCfg.vbFor(id) : activeCfg.vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
                            <g dangerouslySetInnerHTML={{ __html: activeCfg.pv(id) }} />
                          </svg>
                        )}
                      </span>
                      <span className="du-card__name">{name}</span>
                      {selected && (
                        <span className="du-card__badge"><Check className="w-3 h-3" /></span>
                      )}
                    </button>
                  );
                })}
              </div>
              )}
            </div>

              </>
            )}

            {/* chân */}
            <div className="px-4 py-3 shrink-0 space-y-2" style={{ background: "var(--card)", borderTop: "1px solid var(--line)" }}>
              {message && (
                <p className={`text-center text-xs font-semibold ${message.ok ? "text-green-600" : "text-red-500"}`}>{message.text}</p>
              )}
              {mode === "3d" && (
                <p className="text-center text-xs font-semibold text-ink/50">Đang xem thử 3D (BETA DEMO) — chọn một chế độ 2D để thay và lưu nhân vật.</p>
              )}
              {/* Ngẫu nhiên / Mặc lại là thao tác LINH KIỆN (áo mũ tóc…) —
                * 2D Bản 3 không có linh kiện nên ẩn hẳn hai nút này ngoài
                * chế độ 2D hiện tại, ở cả avatar lẫn thú cưng. */}
              {mode === "svg" && (
                <div className="flex gap-2">
                  <GhostButton onClick={randomize} className="flex-1 inline-flex items-center justify-center gap-1.5"><Dices className="w-4 h-4" /> Ngẫu nhiên</GhostButton>
                  <GhostButton onClick={reset} className="flex-1 inline-flex items-center justify-center gap-1.5"><RotateCcw className="w-4 h-4" /> Mặc lại</GhostButton>
                </div>
              )}
              <PrimaryButton onClick={save} disabled={saving || mode === "3d"} className="w-full justify-center inline-flex items-center gap-1.5">
                {saving ? "Đang lưu..." : <><Save className="w-4 h-4" /> Lưu vào hồ sơ</>}
              </PrimaryButton>
              <style>{`
                .du-card {
                  position: relative;
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  gap: 2px;
                  padding: 6px 4px 5px;
                  border: 2px solid var(--line);
                  border-radius: 16px;
                  cursor: pointer;
                  transition: transform 130ms ease, box-shadow 130ms ease, border-color 130ms ease;
                }
                .du-card:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(30,20,10,.14) !important; }
                .du-card__pv svg { filter: drop-shadow(0 5px 5px rgba(60,35,15,.18)); }
                .du-card__pv {
                  width: 100%;
                  aspect-ratio: 1 / 1;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  overflow: hidden;
                  border-radius: 10px;
                  pointer-events: none;
                }
                .du-card__name {
                  font-size: 11px;
                  font-weight: 600;
                  line-height: 1.15;
                  text-align: center;
                  color: var(--ink, #333);
                  display: -webkit-box;
                  -webkit-line-clamp: 2;
                  -webkit-box-orient: vertical;
                  overflow: hidden;
                  pointer-events: none;
                }
                .du-card__badge {
                  position: absolute;
                  top: -7px;
                  right: -7px;
                  width: 20px;
                  height: 20px;
                  border-radius: 999px;
                  display: grid;
                  place-items: center;
                  background: var(--accent);
                  color: #fff;
                  box-shadow: 0 2px 6px rgba(30,20,10,.25);
                  pointer-events: none;
                }
              `}</style>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
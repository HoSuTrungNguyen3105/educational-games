import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import SandboxFrame from "./SandboxFrame.jsx";
import { buildSlidesScrollSrcDoc } from "../../../lib/documents/modelRender.js";
import { fitScale, useContainerWidth } from "./useContainerWidth.js";
import { useFrameReveal } from "./frameReveal.js";
import { SLIDE_TYPE_OPTIONS } from "../../../lib/documents/slideOps.js";

// PowerPointPreview — xem trước bài PowerPoint:
//   • Chế độ JSON: render từng slide theo `type` từ mô hình trung gian —
//     1 slide lớn (16:9 hoặc 4:3) + dải thumbnail + nút trước/sau/chọn
//     slide. Hai KIỂU XEM: "Từng slide" (mặc định, như mô tả trên) và
//     "Cuộn xuống" — mọi slide xếp dọc trong một khung cuộn, bấm vào
//     slide nào thì slide đó thành slide hiện tại. Đợt 2 thêm: TỰ VỪA KHUNG (slide tự thu nhỏ theo bề rộng
//     khung, zoom +/- nhân thêm trên mức đó) và THAO TÁC SLIDE BẰNG NÚT
//     (thêm/nhân bản/xoá/lên/xuống) — các nút chỉ HIỆN yêu cầu qua
//     onSlideOp, phía editor mới là nơi sửa bản nháp JSON thật.
//   • Chế độ HTML: hiển thị như tài liệu cuộn trong iframe sandbox
//     (chia slide đầy đủ + thao tác slide chỉ áp dụng cho JSON — ghi rõ
//     trong giao diện).
// Vị trí slide hiện tại do editor quản (index/onIndexChange) vì thao
// tác slide cần biết đang đứng ở slide nào; không truyền thì component
// tự giữ state nội bộ như đợt 1.

const SLIDE_W = 920;

const DEFAULT_PPT_THEME = {
  accent: "#2563eb", accent2: "#f59e0b", soft: "#eff6ff", line: "#bfdbfe",
  ink: "#1f2937", muted: "#64748b", bg: "#ffffff",
  heroBg: "#1d4ed8", heroText: "#ffffff",
  font: "Arial", displayFont: "Arial",
};

function SlideView({ slide, ratio, theme }) {
  const t = { ...DEFAULT_PPT_THEME, ...(theme || {}) };
  const font = `${t.font || "Arial"}, Arial, sans-serif`;
  const displayFont = `${t.displayFont || t.font || "Arial"}, Arial, sans-serif`;
  const style = {
    width: SLIDE_W,
    aspectRatio: ratio === "4:3" ? "4 / 3" : "16 / 9",
    background: t.bg,
    color: t.ink,
    fontFamily: font,
  };
  const shell = "edu-border edu-border-d1d5db edu-shadow-0-1px-4px-rgba-0-0-0-12 edu-overflow-hidden edu-flex edu-flex-col edu-relative";
  if (!slide) {
    return (
      <div style={style} className={`${shell} edu-items-center edu-justify-center edu-text-ink-40 edu-font-body`}>
        Chưa có slide nào — thêm slide trong mã nguồn JSON.
      </div>
    );
  }
  const title = slide.title
    ? <h2 style={{ color: t.accent, fontFamily: displayFont }} className="edu-text-30px edu-leading-tight edu-mb-4">{slide.title}</h2>
    : null;
  const bullets = (items, marker = t.accent2) => (
    <ul className="edu-space-y-2 edu-font-body edu-text-20px edu-leading-relaxed" style={{ color: t.ink }}>
      {(items || []).map((c, i) => (
        <li key={i} className="edu-flex edu-gap-2-5">
          <span className="edu-mt-10px edu-h-1-5 edu-w-1-5 edu-shrink-0" style={{ background: marker }} />
          <span>{c}</span>
        </li>
      ))}
    </ul>
  );
  const table = (rows) => (
    <table className="edu-w-full edu-border-collapse edu-font-body edu-text-18px" style={{ color: t.ink }}>
      <tbody>
        {(rows || []).map((row, ri) => (
          <tr key={ri}>
            {row.map((c, ci) => ri === 0
              ? <th key={ci} className="edu-px-3 edu-py-2 edu-text-left edu-font-semibold" style={{ border: `1px solid ${t.line}`, background: "#f3f4f6", color: t.ink }}>{c}</th>
              : <td key={ci} className="edu-px-3 edu-py-2" style={{ border: `1px solid ${t.line}` }}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
  const accentBar = <span className="edu-absolute edu-left-0 edu-top-0 edu-h-1-5 edu-w-full" style={{ background: t.accent }} />;

  switch (slide.type) {
    case "title":
      return (
        <div style={{ ...style, background: t.heroBg, color: t.heroText }} className={`${shell} edu-justify-center edu-px-16`}>
          <span className="edu-absolute edu-left-0 edu-top-0 edu-h-1-5 edu-w-full" style={{ background: t.accent2 }} />
          <span className="edu-absolute edu-left-16 edu-top-12-8f1640 edu-text-13px edu-font-bold edu-tracking-0-16em edu-uppercase" style={{ color: t.heroText, opacity: 0.8 }}>
            EduPlay · Bài giảng
          </span>
          <h1 className="edu-relative edu-text-44px edu-leading-tight edu-font-bold" style={{ color: t.heroText, fontFamily: displayFont }}>{slide.title}</h1>
          {slide.subtitle ? <p className="edu-relative edu-text-22px edu-mt-4" style={{ color: t.heroText, opacity: 0.82 }}>{slide.subtitle}</p> : null}
          <span className="edu-absolute edu-right-16-0a0fcd edu-bottom-10 edu-h-1 edu-w-24" style={{ background: t.accent2 }} />
        </div>
      );
    case "image":
      return (
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {title}
          {slide.src
            ? <img src={slide.src} alt={slide.alt || ""} className="edu-max-h-62 edu-max-w-full edu-object-contain edu-mx-auto edu-border" style={{ borderColor: t.line }} />
            : <div className="edu-flex-1 edu-grid edu-place-items-center edu-text-ink-40 edu-font-body">Slide hình ảnh chưa có đường dẫn ảnh (src)</div>}
          {slide.caption ? <p className="edu-font-body edu-text-center edu-mt-3 edu-text-15px" style={{ color: t.muted }}>{slide.caption}</p> : null}
        </div>
      );
    case "two-column":
      return (
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {title}
          <div className="edu-grid edu-grid-cols-2 edu-gap-8 edu-flex-1">
            <div className="edu-p-4" style={{ background: "#f8fafc", borderTop: `3px solid ${t.accent}` }}>{bullets(slide.left, t.accent)}</div>
            <div className="edu-p-4" style={{ background: "#f8fafc", borderTop: `3px solid ${t.accent2}` }}>{bullets(slide.right, t.accent2)}</div>
          </div>
        </div>
      );
    case "table":
      return (
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {title}
          {table(slide.rows)}
        </div>
      );
    case "summary":
      return (
        <div style={{ ...style, background: t.soft }} className={`${shell} edu-px-12 edu-py-9`}>
          <span className="edu-absolute edu-left-0 edu-top-0 edu-h-full edu-w-1-5" style={{ background: t.accent }} />
          {title}
          {bullets(slide.content, t.accent)}
        </div>
      );
    default:
      return (
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {title}
          {bullets(slide.content)}
        </div>
      );
  }
}

const opBtn = "edu-flex edu-items-center edu-gap-1 edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-semibold edu-border edu-border-ink-15 edu-bg-white edu-hover-bg-ink-5 edu-disabled-opacity-30 edu-disabled-hover-bg-white";

export default function PowerPointPreview({
  model, bodyHtml, cssText = "", zoom = 1, ratio, onRatioChange,
  index: controlledIndex, onIndexChange, editable = false, onSlideOp, reveal = null,
}) {
  const slides = model?.slides || [];
  const theme = model?.theme;
  const [innerIndex, setInnerIndex] = useState(0);
  const [newSlideType, setNewSlideType] = useState("content");
  const [slidePulse, setSlidePulse] = useState(false);
  // Kéo thả sắp xếp trên dải thumbnail: vị trí đang kéo qua (để viền
  // đích) — index nguồn đọc từ dataTransfer lúc thả.
  const [dragOverIndex, setDragOverIndex] = useState(null);
  // Kiểu xem trước slide: "single" = 1 slide lớn + thumbnail (mặc định,
  // như cũ); "scroll" = mọi slide xếp dọc trong một khung cuộn.
  const [viewMode, setViewMode] = useState("single");
  const slideRefs = useRef([]);
  const stageRef = useRef(null);
  const htmlScrollRef = useRef(null);
  const htmlFrameRef = useRef(null);
  const stageWidth = useContainerWidth(stageRef);
  const index = controlledIndex ?? innerIndex;
  const setIndex = onIndexChange ?? setInnerIndex;
  const safeIndex = Math.min(Math.max(0, index), Math.max(0, slides.length - 1));
  const slide = slides[safeIndex];

  // Click editor → cuộn tới slide/đoạn tương ứng. Nhánh HTML cuộn iframe;
  // nhánh JSON chuyển slide + nháy xanh khung slide hiện tại.
  useFrameReveal(htmlScrollRef, htmlFrameRef, reveal && !model ? reveal : null);
  useEffect(() => {
    if (!reveal || model == null || reveal.kind !== "slide") return undefined;
    if (typeof reveal.index === "number") setIndex(reveal.index);
    setSlidePulse(true);
    const t = setTimeout(() => setSlidePulse(false), 1700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal?.token]);

  // Chế độ cuộn: slide hiện tại thay đổi từ nơi khác (thumbnail, nút
  // trước/sau, click trong editor…) → cuộn slide đó vào tầm nhìn.
  useEffect(() => {
    if (viewMode !== "scroll") return;
    slideRefs.current[safeIndex]?.scrollIntoView({ block: "nearest" });
  }, [viewMode, safeIndex]);

  // Chế độ HTML: không có model slide (bodyHtml được truyền) → tài liệu cuộn.
  if (!model) {
    const srcDoc = buildSlidesScrollSrcDoc({ bodyHtml: bodyHtml || "", cssText });
    return (
      <div className="edu-h-full edu-flex edu-flex-col">
        <p className="edu-px-4 edu-py-2 edu-text-xs edu-font-body edu-text-ink-60 edu-bg-paper2 edu-border-b edu-border-ink-10">
          Chế độ HTML: xem trước dạng tài liệu cuộn. Xem theo từng slide và thao tác slide
          bằng nút (thêm/nhân bản/xoá/sắp xếp) áp dụng ở chế độ JSON.
        </p>
        <div ref={htmlScrollRef} className="edu-flex-1 edu-overflow-auto edu-bg-ece7db edu-p-4">
          <SandboxFrame ref={htmlFrameRef} srcDoc={srcDoc} width={920} minHeight={560} zoom={zoom} />
        </div>
      </div>
    );
  }

  // Tự vừa khung: thu nhỏ slide 920px cho vừa bề rộng khung xem trước,
  // zoom thủ công của giáo viên nhân thêm trên mức tự vừa này.
  const fit = fitScale(stageWidth, SLIDE_W);
  const effZoom = zoom * fit;
  const stageH = SLIDE_W * (ratio === "4:3" ? 3 / 4 : 9 / 16);
  const thumbScale = 168 / SLIDE_W;

  const segBtn = (active) => `edu-px-3 edu-py-1 edu-rounded-full edu-text-xs edu-font-body edu-font-semibold edu-transition ${active ? "edu-bg-white edu-text-ink edu-shadow" : "edu-text-ink-50 edu-hover-text-ink"}`;

  return (
    <div className="edu-h-full edu-flex edu-flex-col edu-bg-ece7db">
      <div className="edu-flex edu-items-center edu-gap-2 edu-px-3 edu-py-1-5 edu-bg-paper2 edu-border-b edu-border-ink-10">
        <span className="edu-font-body edu-text-xs edu-font-semibold edu-text-ink-60">Kiểu xem:</span>
        <div className="edu-flex edu-gap-1 edu-p-0-5 edu-rounded-full edu-bg-ink-5" role="tablist" aria-label="Chế độ xem trước slide">
          <button type="button" role="tab" aria-selected={viewMode === "single"}
            className={segBtn(viewMode === "single")} onClick={() => setViewMode("single")}>
            Từng slide
          </button>
          <button type="button" role="tab" aria-selected={viewMode === "scroll"}
            className={segBtn(viewMode === "scroll")} onClick={() => setViewMode("scroll")}>
            Cuộn xuống
          </button>
        </div>
      </div>
      <div ref={stageRef} className="edu-flex-1 edu-overflow-auto edu-p-4">
        {viewMode === "scroll" ? (
          <div className="edu-flex edu-flex-col edu-items-center edu-gap-7 edu-pt-6">
            {slides.length ? slides.map((s, i) => (
              <div key={i}
                ref={(el) => { slideRefs.current[i] = el; }}
                onClick={() => setIndex(i)}
                title={`Slide ${i + 1}: ${s.title || s.type}`}
                className={`edu-relative edu-shrink-0 edu-cursor-pointer ${slidePulse && i === safeIndex ? "docstudio-slide-stage is-reveal-pulse" : ""}`}
                style={{
                  width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom),
                  boxShadow: i === safeIndex ? `0 0 0 3px ${theme?.accent || "#2563eb"}` : "0 0 0 3px transparent",
                  borderRadius: 8,
                }}>
                <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W, pointerEvents: "none" }}>
                  <SlideView slide={s} ratio={ratio} theme={theme} />
                </div>
                <span className="edu-absolute edu-top-6 edu-left-0 edu-font-body edu-text-xs edu-font-semibold edu-text-ink-50">Slide {i + 1}</span>
              </div>
            )) : (
              <div style={{ width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom) }}>
                <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W }}>
                  <SlideView slide={undefined} ratio={ratio} theme={theme} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className={`edu-mx-auto docstudio-slide-stage ${slidePulse ? "is-reveal-pulse" : ""}`} style={{ width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom) }}>
            <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W }}>
              <SlideView slide={slide} ratio={ratio} theme={theme} />
            </div>
          </div>
        )}
      </div>
      <div className="edu-border-t edu-border-ink-10 edu-bg-paper2 edu-px-3 edu-py-2 edu-flex edu-flex-col edu-gap-2">
        {editable && (
          <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-1-5" aria-label="Thao tác slide">
            <span className="edu-font-body edu-text-xs edu-font-semibold edu-text-ink-60 edu-mr-0-5">Slide hiện tại:</span>
            <select value={newSlideType} onChange={(e) => setNewSlideType(e.target.value)}
              className="note-card edu-px-2 edu-py-1-5 edu-text-xs edu-border-ink-10 edu-bg-white edu-font-body" aria-label="Loại slide mới">
              {SLIDE_TYPE_OPTIONS.map((o) => <option key={o.type} value={o.type}>{o.label}</option>)}
            </select>
            <button type="button" className={opBtn} onClick={() => onSlideOp?.("add", newSlideType)}>
              <Plus className="edu-w-3-5 edu-h-3-5" /> Thêm slide
            </button>
            <button type="button" className={opBtn} disabled={!slides.length}
              onClick={() => onSlideOp?.("duplicate")} title="Nhân bản slide hiện tại">
              <Copy className="edu-w-3-5 edu-h-3-5" /> Nhân bản
            </button>
            <button type="button" className={opBtn} disabled={safeIndex <= 0}
              onClick={() => onSlideOp?.("move", -1)} title="Di chuyển slide lên trước">
              <ArrowUp className="edu-w-3-5 edu-h-3-5" /> Lên
            </button>
            <button type="button" className={opBtn} disabled={safeIndex >= slides.length - 1}
              onClick={() => onSlideOp?.("move", 1)} title="Di chuyển slide xuống sau">
              <ArrowDown className="edu-w-3-5 edu-h-3-5" /> Xuống
            </button>
            <button type="button" className={`${opBtn} edu-text-red-700 edu-border-red-200 edu-hover-bg-red-50 edu-disabled-hover-bg-white`}
              disabled={slides.length <= 1} onClick={() => onSlideOp?.("delete")}
              title={slides.length <= 1 ? "Không xoá được slide cuối cùng" : "Xoá slide hiện tại"}>
              <Trash2 className="edu-w-3-5 edu-h-3-5" /> Xoá slide
            </button>
          </div>
        )}
        <div className="edu-flex edu-items-center edu-gap-3">
          <button type="button" aria-label="Slide trước" disabled={safeIndex <= 0}
            onClick={() => setIndex(Math.max(0, safeIndex - 1))}
            className="edu-p-1-5 edu-rounded-full edu-hover-bg-ink-5 edu-disabled-opacity-30"><ChevronLeft className="edu-w-5 edu-h-5" /></button>
          <span className="edu-font-body edu-text-sm edu-text-ink-70 edu-whitespace-nowrap">
            {slides.length ? `Slide ${safeIndex + 1} / ${slides.length}` : "0 slide"}
          </span>
          <button type="button" aria-label="Slide sau" disabled={safeIndex >= slides.length - 1}
            onClick={() => setIndex(Math.min(slides.length - 1, safeIndex + 1))}
            className="edu-p-1-5 edu-rounded-full edu-hover-bg-ink-5 edu-disabled-opacity-30"><ChevronRight className="edu-w-5 edu-h-5" /></button>
          <div className="edu-flex edu-gap-2 edu-overflow-x-auto edu-py-1 edu-flex-1">
            {slides.map((s, i) => (
              <button key={i} type="button" onClick={() => setIndex(i)}
                title={editable ? `Slide ${i + 1}: ${s.title || s.type} — kéo thả để sắp xếp lại` : `Slide ${i + 1}: ${s.title || s.type}`}
                draggable={editable}
                onDragStart={editable ? (e) => {
                  e.dataTransfer.setData("text/plain", String(i));
                  e.dataTransfer.effectAllowed = "move";
                  setIndex(i);
                } : undefined}
                onDragOver={editable ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setDragOverIndex(i); } : undefined}
                onDragLeave={editable ? () => setDragOverIndex((cur) => (cur === i ? null : cur)) : undefined}
                onDrop={editable ? (e) => {
                  e.preventDefault();
                  const from = Number(e.dataTransfer.getData("text/plain"));
                  setDragOverIndex(null);
                  if (Number.isInteger(from) && from !== i) onSlideOp?.("moveTo", i, from);
                } : undefined}
                onDragEnd={editable ? () => setDragOverIndex(null) : undefined}
                className={`edu-relative edu-shrink-0 edu-overflow-hidden edu-rounded ${i === safeIndex ? "edu-opacity-100" : "edu-opacity-70 edu-hover-opacity-100"} ${editable ? "edu-cursor-grab edu-active-cursor-grabbing" : ""}`}
                style={{
                  width: 168, height: Math.round(168 * (ratio === "4:3" ? 3 / 4 : 9 / 16)),
                  boxShadow: dragOverIndex === i && i !== safeIndex
                    ? "0 0 0 2px #f59e0b"
                    : i === safeIndex ? `0 0 0 2px ${theme?.accent || "#2563eb"}` : "0 0 0 2px transparent",
                }}>
                <div style={{ transform: `scale(${thumbScale})`, transformOrigin: "top left", width: SLIDE_W, pointerEvents: "none" }}>
                  <SlideView slide={s} ratio={ratio} theme={theme} />
                </div>
              </button>
            ))}
          </div>
          <select value={ratio} onChange={(e) => onRatioChange?.(e.target.value)}
            className="note-card edu-px-2 edu-py-1-5 edu-text-sm edu-border-ink-10 edu-bg-white edu-font-body" aria-label="Tỷ lệ slide">
            <option value="16:9">16:9</option>
            <option value="4:3">4:3</option>
          </select>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import SandboxFrame from "./SandboxFrame.jsx";
import { buildSlidesScrollSrcDoc } from "../../../lib/documents/modelRender.js";
import { fitScale, useContainerWidth } from "./useContainerWidth.js";
import { useFrameReveal } from "./frameReveal.js";
import { SLIDE_TYPE_OPTIONS } from "../../../lib/documents/slideOps.js";

import { Button, Select } from "../../../components/ui";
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
  const shell = "documents-power-point-preview__shell admin-flat-shadow admin-flex-row admin-relative";
  if (!slide) {
    return (
      <div style={style} className={`${shell} documents-power-point-preview__text admin-muted-text`}>
        Chưa có slide nào — thêm slide trong mã nguồn JSON.
      </div>
    );
  }
  const title = slide.title
    ? <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-preview__section-title">{slide.title}</h2>
    : null;
  const bullets = (items, marker = t.accent2) => (
    <ul className="documents-power-point-preview__list" style={{ color: t.ink }}>
      {(items || []).map((c, i) => (
        <li key={i} className="documents-power-point-preview__list-item admin-flex-row">
          <span className="documents-power-point-preview__text--2" style={{ background: marker }} />
          <span>{c}</span>
        </li>
      ))}
    </ul>
  );
  const table = (rows) => (
    <table className="documents-power-point-preview__table" style={{ color: t.ink }}>
      <tbody>
        {(rows || []).map((row, ri) => (
          <tr key={ri}>
            {row.map((c, ci) => ri === 0
              ? <th key={ci} className="documents-power-point-preview__header-cell" style={{ border: `1px solid ${t.line}`, background: "#f3f4f6", color: t.ink }}>{c}</th>
              : <td key={ci} className="documents-power-point-preview__cell" style={{ border: `1px solid ${t.line}` }}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
  const accentBar = <span className="documents-power-point-preview__text--3" style={{ background: t.accent }} />;

  switch (slide.type) {
    case "title":
      return (
        <div style={{ ...style, background: t.heroBg, color: t.heroText }} className={`${shell} documents-power-point-preview__block`}>
          <span className="documents-power-point-preview__text--3" style={{ background: t.accent2 }} />
          <span className="documents-power-point-preview__text--4" style={{ color: t.heroText, opacity: 0.8 }}>
            EduPlay · Bài giảng
          </span>
          <h1 className="documents-power-point-preview__title admin-relative" style={{ color: t.heroText, fontFamily: displayFont }}>{slide.title}</h1>
          {slide.subtitle ? <p className="documents-power-point-preview__text--5 admin-relative" style={{ color: t.heroText, opacity: 0.82 }}>{slide.subtitle}</p> : null}
          <span className="documents-power-point-preview__text--6" style={{ background: t.accent2 }} />
        </div>
      );
    case "image":
      return (
        <div style={style} className={`${shell} documents-power-point-preview__block--2`}>
          {accentBar}
          {title}
          {slide.src
            ? <img src={slide.src} alt={slide.alt || ""} className="documents-power-point-preview__image" style={{ borderColor: t.line }} />
            : <div className="documents-power-point-preview__grid admin-muted-text admin-flex-grow">Slide hình ảnh chưa có đường dẫn ảnh (src)</div>}
          {slide.caption ? <p className="documents-power-point-preview__text--7" style={{ color: t.muted }}>{slide.caption}</p> : null}
        </div>
      );
    case "two-column":
      return (
        <div style={style} className={`${shell} documents-power-point-preview__block--2`}>
          {accentBar}
          {title}
          <div className="documents-power-point-preview__grid--2 admin-flex-grow">
            <div className="documents-power-point-preview__block--3" style={{ background: "#f8fafc", borderTop: `3px solid ${t.accent}` }}>{bullets(slide.left, t.accent)}</div>
            <div className="documents-power-point-preview__block--3" style={{ background: "#f8fafc", borderTop: `3px solid ${t.accent2}` }}>{bullets(slide.right, t.accent2)}</div>
          </div>
        </div>
      );
    case "table":
      return (
        <div style={style} className={`${shell} documents-power-point-preview__block--2`}>
          {accentBar}
          {title}
          {table(slide.rows)}
        </div>
      );
    case "summary":
      return (
        <div style={{ ...style, background: t.soft }} className={`${shell} documents-power-point-preview__block--2`}>
          <span className="documents-power-point-preview__text--8" style={{ background: t.accent }} />
          {title}
          {bullets(slide.content, t.accent)}
        </div>
      );
    default:
      return (
        <div style={style} className={`${shell} documents-power-point-preview__block--2`}>
          {accentBar}
          {title}
          {bullets(slide.content)}
        </div>
      );
  }
}

const opBtn = "documents-power-point-preview__op-button admin-flex-row admin-bg-surface admin-pill";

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
      <div className="documents-power-point-preview__layout admin-flex-row">
        <p className="documents-power-point-preview__text--9 admin-muted-text admin-panel-surface admin-bg-surface">
          Chế độ HTML: xem trước dạng tài liệu cuộn. Xem theo từng slide và thao tác slide
          bằng nút (thêm/nhân bản/xoá/sắp xếp) áp dụng ở chế độ JSON.
        </p>
        <div ref={htmlScrollRef} className="documents-power-point-preview__panel admin-flex-grow admin-bg-surface">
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

  const segBtn = (active) => `documents-power-point-preview__seg-button admin-pill ${active ? "documents-power-point-preview__seg-button--2 admin-flat-shadow admin-bg-surface" : "documents-power-point-preview__seg-button--3 admin-muted-text"}`;

  return (
    <div className="documents-power-point-preview__layout--2 admin-flex-row admin-bg-surface">
      <div className="documents-power-point-preview__layout--3 admin-panel-surface admin-flex-row admin-bg-surface">
        <span className="documents-power-point-preview__text--10 admin-muted-text">Kiểu xem:</span>
        <div className="documents-power-point-preview__layout--4 admin-flex-row admin-bg-surface admin-accent-surface admin-pill" role="tablist" aria-label="Chế độ xem trước slide">
          <Button type="button" role="tab" aria-selected={viewMode === "single"}
            className={segBtn(viewMode === "single")} onClick={() => setViewMode("single")}>
            Từng slide
          </Button>
          <Button type="button" role="tab" aria-selected={viewMode === "scroll"}
            className={segBtn(viewMode === "scroll")} onClick={() => setViewMode("scroll")}>
            Cuộn xuống
          </Button>
        </div>
      </div>
      <div ref={stageRef} className="documents-power-point-preview__block--4 admin-flex-grow">
        {viewMode === "scroll" ? (
          <div className="documents-power-point-preview__layout--5 admin-flex-row">
            {slides.length ? slides.map((s, i) => (
              <div key={i}
                ref={(el) => { slideRefs.current[i] = el; }}
                onClick={() => setIndex(i)}
                title={`Slide ${i + 1}: ${s.title || s.type}`}
                className={`documents-power-point-preview__block--5 admin-relative ${slidePulse && i === safeIndex ? "docstudio-slide-stage is-reveal-pulse" : ""}`}
                style={{
                  width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom),
                  boxShadow: i === safeIndex ? `0 0 0 3px ${theme?.accent || "#2563eb"}` : "0 0 0 3px transparent",
                  borderRadius: 8,
                }}>
                <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W, pointerEvents: "none" }}>
                  <SlideView slide={s} ratio={ratio} theme={theme} />
                </div>
                <span className="documents-power-point-preview__text--11 admin-muted-text">Slide {i + 1}</span>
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
          <div className={`documents-power-point-preview__block--6 docstudio-slide-stage ${slidePulse ? "is-reveal-pulse" : ""}`} style={{ width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom) }}>
            <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W }}>
              <SlideView slide={slide} ratio={ratio} theme={theme} />
            </div>
          </div>
        )}
      </div>
      <div className="documents-power-point-preview__layout--6 admin-panel-surface admin-flex-row admin-bg-surface">
        {editable && (
          <div className="documents-power-point-preview__layout--7 admin-flex-row" aria-label="Thao tác slide">
            <span className="documents-power-point-preview__text--12 admin-muted-text">Slide hiện tại:</span>
            <Select variant="plain" eventChange value={newSlideType} onChange={(e) => setNewSlideType(e.target.value)}
              className="documents-power-point-preview__select admin-bg-surface note-card" aria-label="Loại slide mới">
              {SLIDE_TYPE_OPTIONS.map((o) => <option key={o.type} value={o.type}>{o.label}</option>)}
            </Select>
            <Button type="button" className={opBtn} onClick={() => onSlideOp?.("add", newSlideType)}>
              <Plus className="documents-power-point-preview__plus" /> Thêm slide
            </Button>
            <Button type="button" className={opBtn} disabled={!slides.length}
              onClick={() => onSlideOp?.("duplicate")} title="Nhân bản slide hiện tại">
              <Copy className="documents-power-point-preview__copy" /> Nhân bản
            </Button>
            <Button type="button" className={opBtn} disabled={safeIndex <= 0}
              onClick={() => onSlideOp?.("move", -1)} title="Di chuyển slide lên trước">
              <ArrowUp className="documents-power-point-preview__arrow-up" /> Lên
            </Button>
            <Button type="button" className={opBtn} disabled={safeIndex >= slides.length - 1}
              onClick={() => onSlideOp?.("move", 1)} title="Di chuyển slide xuống sau">
              <ArrowDown className="documents-power-point-preview__arrow-down" /> Xuống
            </Button>
            <Button type="button" className={`${opBtn} documents-power-point-preview__button admin-border-danger`}
              disabled={slides.length <= 1} onClick={() => onSlideOp?.("delete")}
              title={slides.length <= 1 ? "Không xoá được slide cuối cùng" : "Xoá slide hiện tại"}>
              <Trash2 className="documents-power-point-preview__trash2" /> Xoá slide
            </Button>
          </div>
        )}
        <div className="documents-power-point-preview__layout--8 admin-flex-row">
          <Button type="button" aria-label="Slide trước" disabled={safeIndex <= 0}
            onClick={() => setIndex(Math.max(0, safeIndex - 1))}
            className="documents-power-point-preview__button--2 admin-pill"><ChevronLeft className="documents-power-point-preview__chevron-left" /></Button>
          <span className="documents-power-point-preview__text--13 admin-muted-text">
            {slides.length ? `Slide ${safeIndex + 1} / ${slides.length}` : "0 slide"}
          </span>
          <Button type="button" aria-label="Slide sau" disabled={safeIndex >= slides.length - 1}
            onClick={() => setIndex(Math.min(slides.length - 1, safeIndex + 1))}
            className="documents-power-point-preview__button--2 admin-pill"><ChevronRight className="documents-power-point-preview__chevron-right" /></Button>
          <div className="documents-power-point-preview__layout--9 admin-flex-row admin-flex-grow">
            {slides.map((s, i) => (
              <Button key={i} type="button" onClick={() => setIndex(i)}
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
                className={`documents-power-point-preview__button--3 admin-relative ${i === safeIndex ? "documents-power-point-preview__button--4" : "documents-power-point-preview__button--5"} ${editable ? "documents-power-point-preview__button--6" : ""}`}
                style={{
                  width: 168, height: Math.round(168 * (ratio === "4:3" ? 3 / 4 : 9 / 16)),
                  boxShadow: dragOverIndex === i && i !== safeIndex
                    ? "0 0 0 2px #f59e0b"
                    : i === safeIndex ? `0 0 0 2px ${theme?.accent || "#2563eb"}` : "0 0 0 2px transparent",
                }}>
                <div style={{ transform: `scale(${thumbScale})`, transformOrigin: "top left", width: SLIDE_W, pointerEvents: "none" }}>
                  <SlideView slide={s} ratio={ratio} theme={theme} />
                </div>
              </Button>
            ))}
          </div>
          <Select variant="plain" eventChange value={ratio} onChange={(e) => onRatioChange?.(e.target.value)}
            className="documents-power-point-preview__select--2 admin-bg-surface note-card" aria-label="Tỷ lệ slide">
            <option value="16:9">16:9</option>
            <option value="4:3">4:3</option>
          </Select>
        </div>
      </div>
    </div>
  );
}

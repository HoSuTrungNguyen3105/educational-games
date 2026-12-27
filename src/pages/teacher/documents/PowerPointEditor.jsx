import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, Plus, Trash2, Type, Image as ImageIcon, Square, Circle, Table, LayoutGrid, Move, RotateCw, Minimize2, Maximize2, AlignLeft, AlignCenter, AlignRight, Bold, Italic, Underline, Strikethrough, List, ListOrdered, Palette, Highlighter, Text, Delete, Copy as DuplicateIcon, Grid, Columns, Table as TableIcon } from "lucide-react";
import { SLIDE_TYPE_OPTIONS, emptySlide, insertSlideAfter, duplicateSlide, removeSlide, moveSlide, moveSlideTo } from "../../../lib/documents/slideOps.js";
import ImagePickerModal from "../studio/ImagePicker.jsx";

import { Button, Input, Select } from "../../../components/ui";
const SLIDE_W = 920;

const DEFAULT_PPT_THEME = {
  accent: "#2563eb", accent2: "#f59e0b", soft: "#eff6ff", line: "#bfdbfe",
  ink: "#1f2937", muted: "#64748b", bg: "#ffffff",
  heroBg: "#1d4ed8", heroText: "#ffffff",
  font: "Arial", displayFont: "Arial",
};

/** Editable text field - click to edit inline */
function EditableText({ value, onChange, placeholder, style, className, multiline = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value || "");
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    if (onChange && editValue !== value) {
      onChange(editValue);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !multiline) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditValue(value || "");
    }
  };

  if (isEditing) {
    return multiline ? (
      <Input type="textarea" variant="plain" eventChange
        ref={inputRef}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={`${className} documents-power-point-editor__textarea admin-bg-surface`}
        style={{ ...style, minHeight: '60px', boxSizing: 'border-box' }}
        placeholder={placeholder}
        spellCheck={false}
      />
    ) : (
      <Input variant="plain" eventChange
        ref={inputRef}
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={`${className} documents-power-point-editor__field admin-bg-surface`}
        style={style}
        placeholder={placeholder}
        spellCheck={false}
      />
    );
  }

  return (
    <span
      className={`${className} documents-power-point-editor__text`}
      style={style}
      onClick={() => setIsEditing(true)}
      title="Nhấp để chỉnh sửa"
    >
      {value || <span style={{color: '#9ca3af'}}>{placeholder}</span>}
    </span>
  );
}

/** Editable bullet list */
function EditableBulletList({ items, onChange, placeholder, markerColor, style }) {
  const [editItems, setEditItems] = useState(items || []);
  const [editingIndex, setEditingIndex] = useState(null);

  useEffect(() => {
    setEditItems(items || []);
  }, [items]);

  const updateItem = (index, value) => {
    const newItems = [...editItems];
    newItems[index] = value;
    setEditItems(newItems);
    onChange?.(newItems);
  };

  const addItem = () => {
    const newItems = [...editItems, ""];
    setEditItems(newItems);
    setEditingIndex(newItems.length - 1);
    onChange?.(newItems);
  };

  const removeItem = (index) => {
    if (editItems.length <= 1) return;
    const newItems = editItems.filter((_, i) => i !== index);
    setEditItems(newItems);
    onChange?.(newItems);
  };

  return (
    <ul className="documents-power-point-editor__list" style={style}>
      {editItems.map((item, i) => (
        <li key={i} className="documents-power-point-editor__list-item admin-hover-group admin-flex-row">
          <span className="documents-power-point-editor__text--2" style={{ background: markerColor }} />
          <EditableText
            value={item}
            onChange={(v) => updateItem(i, v)}
            placeholder={`${placeholder} ${i + 1}`}
            multiline={true}
            className="documents-power-point-editor__editable-text admin-flex-grow"
          />
          <Button
            type="button"
            className="documents-power-point-editor__button"
            onClick={() => removeItem(i)}
            title="Xóa mục này"
          >
            <Trash2 className="documents-power-point-editor__trash2" />
          </Button>
        </li>
      ))}
      <Button
        type="button"
        className="documents-power-point-editor__button--2 admin-flex-row"
        onClick={addItem}
      >
        <Plus className="documents-power-point-editor__plus" /> Thêm mục
      </Button>
    </ul>
  );
}

/** Editable two-column list */
function EditableTwoColumn({ left, right, onLeftChange, onRightChange, markerColorLeft, markerColorRight }) {
  return (
    <div className="documents-power-point-editor__grid">
      <div className="documents-power-point-editor__block" style={{ background: "#f8fafc", borderTop: `3px solid ${markerColorLeft}` }}>
        <EditableBulletList
          items={left}
          onChange={onLeftChange}
          placeholder="Ý cột trái"
          markerColor={markerColorLeft}
        />
      </div>
      <div className="documents-power-point-editor__block" style={{ background: "#f8fafc", borderTop: `3px solid ${markerColorRight}` }}>
        <EditableBulletList
          items={right}
          onChange={onRightChange}
          placeholder="Ý cột phải"
          markerColor={markerColorRight}
        />
      </div>
    </div>
  );
}

/** Editable table */
function EditableTable({ rows, onChange, style }) {
  const [editRows, setEditRows] = useState(rows || [["", ""]]);

  useEffect(() => {
    setEditRows(rows || [["", ""]]);
  }, [rows]);

  const updateCell = (r, c, value) => {
    const newRows = editRows.map((row, ri) => ri === r ? row.map((v, ci) => ci === c ? value : v) : row);
    setEditRows(newRows);
    onChange?.(newRows);
  };

  const addRow = () => {
    const newRows = [...editRows, editRows[0].map(() => "")];
    setEditRows(newRows);
    onChange?.(newRows);
  };

  const addCol = () => {
    const newRows = editRows.map(row => [...row, ""]);
    setEditRows(newRows);
    onChange?.(newRows);
  };

  const removeRow = (r) => {
    if (editRows.length <= 1) return;
    const newRows = editRows.filter((_, i) => i !== r);
    setEditRows(newRows);
    onChange?.(newRows);
  };

  const removeCol = (c) => {
    if (editRows[0].length <= 1) return;
    const newRows = editRows.map(row => row.filter((_, i) => i !== c));
    setEditRows(newRows);
    onChange?.(newRows);
  };

  return (
    <div className="documents-power-point-editor__block--2">
      <table className="documents-power-point-editor__table">
        <tbody>
          {editRows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  style={{
                    border: `1px solid #d1d5db`,
                    padding: '8px 12px',
                    background: ri === 0 ? '#eff6ff' : 'transparent',
                    fontWeight: ri === 0 ? 'bold' : 'normal',
                    minWidth: '120px',
                  }}
                >
                  <div
                    contentEditable
                    onBlur={(e) => updateCell(ri, ci, e.target.textContent)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }}}
                    style={{ minHeight: '28px', outline: 'none', whiteSpace: 'pre-wrap' }}
                  >
                    {cell}
                  </div>
                </td>
              ))}
              <td style={{ border: 'none', padding: '0 8px', width: '40px' }}>
                <Button onClick={() => removeRow(ri)} className="documents-power-point-editor__button--3" title="Xóa hàng"><Trash2 className="documents-power-point-editor__trash2" /></Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="documents-power-point-editor__layout admin-flex-row">
        <Button onClick={addRow} className="documents-power-point-editor__button--4"><Plus className="documents-power-point-editor__plus--2" /> Thêm hàng</Button>
        <Button onClick={addCol} className="documents-power-point-editor__button--4"><Plus className="documents-power-point-editor__plus--2" /> Thêm cột</Button>
      </div>
    </div>
  );
}

/** Image input with preview — chọn ảnh qua hộp thoại DÙNG CHUNG
 * ImagePickerModal (thư viện ảnh qua API /images, dán link có kiểm tra,
 * tải lên qua POST /images/upload), cùng một đường với panel Chèn hình
 * ảnh của Document Studio. Hộp thoại render qua portal ra document.body
 * vì slide đang nằm trong khung transform scale — modal fixed ở trong
 * sẽ bị lệch vị trí. */
function ImageInput({ src, onChange, alt, onAltChange, style }) {
  // Trạng thái tải gắn với CHÍNH src đã sinh ra nó — đổi sang ảnh khác
  // (hoặc xoá) là tự về "đang tải", không cần effect reset.
  const [loadState, setLoadState] = useState({ src: null, loaded: false, error: false });
  const [pickerOpen, setPickerOpen] = useState(false);
  const imgLoaded = loadState.src === src && loadState.loaded;
  const imgError = loadState.src === src && loadState.error;

  const picker = createPortal(
    <ImagePickerModal
      open={pickerOpen}
      onClose={() => setPickerOpen(false)}
      onPick={(url) => { onChange(url); setPickerOpen(false); }}
    />,
    document.body
  );

  return (
    <div style={style}>
      {!imgLoaded && !imgError && src && <div className="img-loading" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af'}}>Đang tải...</div>}
      {imgError && <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fef2f2', color: '#ef4444'}}>Lỗi tải ảnh</div>}
      {src && !imgError && (
        <img
          src={src}
          alt={alt || ""}
          onLoad={() => setLoadState({ src, loaded: true, error: false })}
          onError={() => setLoadState({ src, loaded: false, error: true })}
          style={{ width: '100%', height: '100%', objectFit: 'contain', maxHeight: '62%' }}
        />
      )}
      {!src && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#f3f4f6', border: '2px dashed #d1d5db', borderRadius: '8px', color: '#9ca3af', gap: '8px' }}>
          <ImageIcon className="documents-power-point-editor__image-icon" />
          <span>Chưa có hình ảnh</span>
          <Button type="button" onClick={() => setPickerOpen(true)} className="documents-power-point-editor__button--5 admin-white-text admin-bg-surface admin-accent-surface">Chọn ảnh</Button>
          <span style={{ fontSize: '11px' }}>Thư viện ảnh · dán link · tải lên</span>
        </div>
      )}
      {src && (
        <>
          <Input variant="plain" eventChange
            type="text"
            value={alt || ""}
            onChange={(e) => onAltChange(e.target.value)}
            placeholder="Chú thích ảnh (alt)"
            className="documents-power-point-editor__field--2"
            style={{ marginLeft: 'auto', marginRight: 'auto', display: 'block' }}
          />
          <div className="documents-power-point-editor__layout--2 admin-flex-row">
            <Button type="button" onClick={() => setPickerOpen(true)} className="documents-power-point-editor__button--5 admin-white-text admin-bg-surface admin-accent-surface">Đổi ảnh</Button>
            <Button type="button" onClick={() => onChange("")} className="documents-power-point-editor__button--6">Xoá ảnh</Button>
          </div>
        </>
      )}
      {picker}
    </div>
  );
}

/** Slide editor component */
function SlideEditor({ slide, ratio, theme, onUpdate }) {
  if (!slide) {
    return (
      <div className="documents-power-point-editor__layout--3 admin-flex-row">
        Chưa có slide nào — bấm "Thêm slide" để bắt đầu
      </div>
    );
  }

  const t = { ...DEFAULT_PPT_THEME, ...(theme || {}) };
  const font = `${t.font || "Arial"}, Arial, sans-serif`;
  const displayFont = `${t.displayFont || t.font || "Arial"}, Arial, sans-serif`;
  const style = {
    width: SLIDE_W,
    aspectRatio: ratio === "4:3" ? "4 / 3" : "16 / 9",
    background: slide.background || t.bg,
    color: t.ink,
    fontFamily: font,
  };
  const shell = "documents-power-point-editor__shell admin-flat-shadow admin-relative";
  const accentBar = <span className="documents-power-point-editor__text--3" style={{ background: t.accent }} />;

  const handleTitleChange = (newTitle) => onUpdate({ ...slide, title: newTitle });
  const handleSubtitleChange = (newSubtitle) => onUpdate({ ...slide, subtitle: newSubtitle });
  const handleCaptionChange = (newCaption) => onUpdate({ ...slide, caption: newCaption });
  const handleSrcChange = (newSrc) => onUpdate({ ...slide, src: newSrc });
  const handleAltChange = (newAlt) => onUpdate({ ...slide, alt: newAlt });
  const handleContentChange = (newContent) => onUpdate({ ...slide, content: newContent });
  const handleLeftChange = (newLeft) => onUpdate({ ...slide, left: newLeft });
  const handleRightChange = (newRight) => onUpdate({ ...slide, right: newRight });
  const handleRowsChange = (newRows) => onUpdate({ ...slide, rows: newRows });

  switch (slide.type) {
    case "title":
      return (
        <div style={{ ...style, background: t.heroBg, color: t.heroText }} className={`${shell} documents-power-point-editor__block--3`}>
          <span className="documents-power-point-editor__text--3" style={{ background: t.accent2 }} />
          <span className="documents-power-point-editor__text--4" style={{ color: t.heroText, opacity: 0.8 }}>
            EduPlay · Bài giảng
          </span>
          <h1 className="documents-power-point-editor__title admin-relative" style={{ color: t.heroText, fontFamily: displayFont }}>
            <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề slide" className="documents-power-point-editor__editable-text--2" style={{fontFamily: displayFont}} />
          </h1>
          {slide.subtitle && (
            <p className="documents-power-point-editor__text--5 admin-relative" style={{ color: t.heroText, opacity: 0.82 }}>
              <EditableText value={slide.subtitle} onChange={handleSubtitleChange} placeholder="Phụ đề" className="documents-power-point-editor__editable-text--2" />
            </p>
          )}
          <span className="documents-power-point-editor__text--6" style={{ background: t.accent2 }} />
        </div>
      );

    case "image":
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-editor__section-title">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề ảnh" className="documents-power-point-editor__editable-text--2" />
            </h2>
          )}
          <div className="documents-power-point-editor__grid--2 admin-flex-grow">
            <ImageInput
              src={slide.src}
              onChange={handleSrcChange}
              alt={slide.alt}
              onAltChange={handleAltChange}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
          {slide.caption && (
            <p className="documents-power-point-editor__text--7" style={{ color: t.muted }}>
              <EditableText value={slide.caption} onChange={handleCaptionChange} placeholder="Chú thích ảnh" className="documents-power-point-editor__editable-text--2" />
            </p>
          )}
        </div>
      );

    case "two-column":
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-editor__section-title">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề" className="documents-power-point-editor__editable-text--2" />
            </h2>
          )}
          <EditableTwoColumn
            left={slide.left || []}
            right={slide.right || []}
            onLeftChange={handleLeftChange}
            onRightChange={handleRightChange}
            markerColorLeft={t.accent}
            markerColorRight={t.accent2}
          />
        </div>
      );

    case "table":
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-editor__section-title">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề bảng" className="documents-power-point-editor__editable-text--2" />
            </h2>
          )}
          <EditableTable rows={slide.rows || [["", ""]]} onChange={handleRowsChange} />
        </div>
      );

    case "summary":
      return (
        <div style={{ ...style, background: t.soft }} className={`${shell} documents-power-point-editor__block--4`}>
          <span className="documents-power-point-editor__text--8" style={{ background: t.accent }} />
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-editor__section-title">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề" className="documents-power-point-editor__editable-text--2" />
            </h2>
          )}
          <EditableBulletList
            items={slide.content || []}
            onChange={handleContentChange}
            placeholder="Ý chính"
            markerColor={t.accent}
          />
        </div>
      );

    default: // content
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-editor__section-title">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề" className="documents-power-point-editor__editable-text--2" />
            </h2>
          )}
          <EditableBulletList
            items={slide.content || []}
            onChange={handleContentChange}
            placeholder="Mục"
            markerColor={t.accent2}
          />
        </div>
      );
  }
}

export default function PowerPointEditor({
  model, onModelUpdate, zoom = 1, ratio, onRatioChange,
  index, onIndexChange, editable = true, onSlideOp
}) {
  const slides = model?.slides || [];
  const theme = model?.theme;
  const [viewMode, setViewMode] = useState("single");
  const [newSlideType, setNewSlideType] = useState("content");
  const [slidePulse, setSlidePulse] = useState(false);
  const stageRef = useRef(null);
  const stageWidth = useRef(0);
  
  const safeIndex = Math.min(Math.max(0, index), Math.max(0, slides.length - 1));
  const slide = slides[safeIndex];

  const handleSlideOp = useCallback((op, ...args) => {
    if (!onModelUpdate || !model || !onSlideOp) return;
    
    let result = null;
    switch (op) {
      case "add":
        result = insertSlideAfter(model, safeIndex, args[0]);
        break;
      case "duplicate":
        result = duplicateSlide(model, safeIndex);
        break;
      case "delete":
        result = removeSlide(model, safeIndex);
        break;
      case "move":
        result = moveSlide(model, safeIndex, args[0]);
        break;
      case "moveTo":
        result = moveSlideTo(model, args[1], args[0]);
        break;
    }
    
    if (result) {
      onModelUpdate(result.json);
      if (typeof result.index === "number") {
        onIndexChange?.(result.index);
        setSlidePulse(true);
        setTimeout(() => setSlidePulse(false), 1700);
      }
    }
  }, [model, onModelUpdate, onSlideOp, safeIndex, onIndexChange]);

  // Tự vừa khung
  useEffect(() => {
    if (stageRef.current) {
      stageWidth.current = stageRef.current.clientWidth;
    }
  });

  const fit = stageWidth.current > 0 ? Math.min(1, stageWidth.current / (SLIDE_W * zoom)) : 1;
  const effZoom = zoom * fit;
  const stageH = SLIDE_W * (ratio === "4:3" ? 3 / 4 : 9 / 16);

  const t = { ...DEFAULT_PPT_THEME, ...(theme || {}) };

  return (
    <div className="documents-power-point-editor__layout--4 admin-flex-row admin-bg-surface">
      {/* Top toolbar */}
      <div className="documents-power-point-editor__layout--5 admin-flex-row admin-bg-surface">
        <div className="documents-power-point-editor__layout--6 admin-flex-row">
          <span className="documents-power-point-editor__text--9 admin-muted-text">Kiểu xem:</span>
          <div className="documents-power-point-editor__layout--7 admin-flex-row admin-bg-surface admin-accent-surface admin-pill" role="tablist">
            <Button type="button" role="tab" aria-selected={viewMode === "single"}
              className={`documents-power-point-editor__button--7 admin-pill ${viewMode === "single" ? "documents-power-point-editor__button--8 admin-flat-shadow admin-bg-surface" : "documents-power-point-editor__button--9 admin-muted-text"}`}
              onClick={() => setViewMode("single")}>
              Từng slide
            </Button>
            <Button type="button" role="tab" aria-selected={viewMode === "scroll"}
              className={`documents-power-point-editor__button--7 admin-pill ${viewMode === "scroll" ? "documents-power-point-editor__button--8 admin-flat-shadow admin-bg-surface" : "documents-power-point-editor__button--9 admin-muted-text"}`}
              onClick={() => setViewMode("scroll")}>
              Cuộn xuống
            </Button>
          </div>
        </div>

        <div className="documents-power-point-editor__layout--8 admin-flex-row admin-flex-grow">
          <span className="documents-power-point-editor__text--10">
            Slide {safeIndex + 1} / {slides.length}
          </span>
          <Button
            type="button"
            disabled={safeIndex <= 0}
            onClick={() => onIndexChange?.(Math.max(0, safeIndex - 1))}
            className="documents-power-point-editor__button--10"
          >
            <ChevronLeft className="documents-power-point-editor__chevron-left" />
          </Button>
          <Button
            type="button"
            disabled={safeIndex >= slides.length - 1}
            onClick={() => onIndexChange?.(Math.min(slides.length - 1, safeIndex + 1))}
            className="documents-power-point-editor__button--10"
          >
            <ChevronRight className="documents-power-point-editor__chevron-right" />
          </Button>
        </div>

        <div className="documents-power-point-editor__layout--9 admin-flex-row">
          <Select variant="plain" eventChange value={ratio} onChange={(e) => onRatioChange?.(e.target.value)} className="documents-power-point-editor__select" style={{minWidth: '60px'}}>
            <option value="16:9">16:9</option>
            <option value="4:3">4:3</option>
          </Select>
        </div>
      </div>

      {/* Main editing area */}
      <div ref={stageRef} className="documents-power-point-editor__block--5 admin-flex-grow">
        {viewMode === "scroll" ? (
          <div className="documents-power-point-editor__layout--10 admin-flex-row">
            {slides.length ? slides.map((s, i) => (
              <div key={i}
                onClick={() => onIndexChange?.(i)}
                title={`Slide ${i + 1}: ${s.title || s.type}`}
                className={`documents-power-point-editor__block--6 admin-relative ${slidePulse && i === safeIndex ? "docstudio-slide-stage is-reveal-pulse" : ""}`}
                style={{
                  width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom),
                  boxShadow: i === safeIndex ? `0 0 0 3px ${t.accent}` : "0 0 0 3px transparent",
                  borderRadius: 8,
                }}>
                <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W, pointerEvents: "none" }}>
                  <SlideView slide={s} ratio={ratio} theme={theme} />
                </div>
                <span className="documents-power-point-editor__text--11 admin-muted-text">Slide {i + 1}</span>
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
          <div className={`documents-power-point-editor__block--7 docstudio-slide-stage ${slidePulse ? "is-reveal-pulse" : ""}`} style={{ width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom) }}>
            <div style={{ transform: `scale(${effZoom})`, transformOrigin: "top left", width: SLIDE_W }}>
              <SlideEditor
                slide={slide}
                ratio={ratio}
                theme={theme}
                onUpdate={(updatedSlide) => {
                  if (!onModelUpdate || !model) return;
                  const updatedSlides = [...slides];
                  updatedSlides[safeIndex] = updatedSlide;
                  onModelUpdate({ ...model, slides: updatedSlides });
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom slide navigator & operations */}
      <div className="documents-power-point-editor__layout--11 admin-flex-row admin-bg-surface">
        {editable && (
          <div className="documents-power-point-editor__layout--12 admin-flex-row" aria-label="Thao tác slide">
            <span className="documents-power-point-editor__text--12 admin-muted-text">Thêm slide:</span>
            <Select variant="plain" eventChange value={newSlideType} onChange={(e) => setNewSlideType(e.target.value)}
              className="documents-power-point-editor__select--2 admin-bg-surface" aria-label="Loại slide mới" style={{minWidth: '160px'}}>
              {SLIDE_TYPE_OPTIONS.map((o) => <option key={o.type} value={o.type}>{o.label}</option>)}
            </Select>
            <Button type="button" className="documents-power-point-editor__button--11 admin-bg-surface admin-pill" onClick={() => handleSlideOp("add", newSlideType)}>
              <Plus className="documents-power-point-editor__plus--3" /> Thêm
            </Button>
            <Button type="button" className="documents-power-point-editor__button--11 admin-bg-surface admin-pill" disabled={!slides.length}
              onClick={() => handleSlideOp("duplicate")} title="Nhân bản slide hiện tại">
              <DuplicateIcon className="documents-power-point-editor__duplicate-icon" /> Nhân bản
            </Button>
            <Button type="button" className="documents-power-point-editor__button--11 admin-bg-surface admin-pill" disabled={safeIndex <= 0}
              onClick={() => handleSlideOp("move", -1)} title="Di chuyển slide lên trước">
              <ArrowUp className="documents-power-point-editor__arrow-up" /> Lên
            </Button>
            <Button type="button" className="documents-power-point-editor__button--11 admin-bg-surface admin-pill" disabled={safeIndex >= slides.length - 1}
              onClick={() => handleSlideOp("move", 1)} title="Di chuyển slide xuống sau">
              <ArrowDown className="documents-power-point-editor__arrow-down" /> Xuống
            </Button>
            <Button type="button" className="documents-power-point-editor__button--12 admin-border-danger admin-bg-surface admin-accent-surface admin-pill" disabled={slides.length <= 1}
              onClick={() => handleSlideOp("delete")}
              title={slides.length <= 1 ? "Không xoá được slide cuối cùng" : "Xoá slide hiện tại"}>
              <Trash2 className="documents-power-point-editor__trash2--2" /> Xoá
            </Button>
          </div>
        )}
        <div className="documents-power-point-editor__layout--13 admin-flex-row">
          <Button type="button" aria-label="Slide trước" disabled={safeIndex <= 0}
            onClick={() => onIndexChange?.(Math.max(0, safeIndex - 1))}
            className="documents-power-point-editor__button--13 admin-pill"><ChevronLeft className="documents-power-point-editor__chevron-left" /></Button>
          <span className="documents-power-point-editor__text--13 admin-muted-text">
            {slides.length ? `Slide ${safeIndex + 1} / ${slides.length}` : "0 slide"}
          </span>
          <Button type="button" aria-label="Slide sau" disabled={safeIndex >= slides.length - 1}
            onClick={() => onIndexChange?.(Math.min(slides.length - 1, safeIndex + 1))}
            className="documents-power-point-editor__button--13 admin-pill"><ChevronRight className="documents-power-point-editor__chevron-right" /></Button>
          <div className="documents-power-point-editor__layout--14 admin-flex-row admin-flex-grow">
            {slides.map((s, i) => (
              <Button key={i} type="button" onClick={() => onIndexChange?.(i)}
                title={`Slide ${i + 1}: ${s.title || s.type}`}
                draggable={editable}
                onDragStart={editable ? (e) => {
                  e.dataTransfer.setData("text/plain", String(i));
                  e.dataTransfer.effectAllowed = "move";
                  onIndexChange?.(i);
                } : undefined}
                onDragOver={editable ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; } : undefined}
                onDrop={editable ? (e) => {
                  e.preventDefault();
                  const from = Number(e.dataTransfer.getData("text/plain"));
                  if (Number.isInteger(from) && from !== i) handleSlideOp("moveTo", i, from);
                } : undefined}
                className={`documents-power-point-editor__button--14 admin-relative ${i === safeIndex ? "documents-power-point-editor__button--15" : "documents-power-point-editor__button--16"} ${editable ? "documents-power-point-editor__button--17" : ""}`}
                style={{
                  width: 120,
                  height: Math.round(120 * (ratio === "4:3" ? 3/4 : 9/16)),
                }}>
                <div style={{ 
                  transform: `scale(${120/SLIDE_W})`, 
                  transformOrigin: "top left", 
                  width: SLIDE_W 
                }}>
                  <SlideView slide={s} ratio={ratio} theme={theme} />
                </div>
                <span className="documents-power-point-editor__text--14">{i + 1}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** SlideView - shared with PowerPointPreview for thumbnail rendering */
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
  const shell = "documents-power-point-editor__shell--2 admin-flat-shadow admin-flex-row admin-relative";
  if (!slide) {
    return (
      <div style={style} className={`${shell} documents-power-point-editor__text--15 admin-muted-text`}>
        Chưa có slide nào
      </div>
    );
  }
  const title = slide.title
    ? <h2 style={{ color: t.accent, fontFamily: displayFont }} className="documents-power-point-editor__section-title">{slide.title}</h2>
    : null;
  const bullets = (items, marker = t.accent2) => (
    <ul className="documents-power-point-editor__list--2" style={{ color: t.ink }}>
      {(items || []).map((c, i) => (
        <li key={i} className="documents-power-point-editor__list-item--2 admin-flex-row">
          <span className="documents-power-point-editor__text--2" style={{ background: marker }} />
          <span>{c}</span>
        </li>
      ))}
    </ul>
  );
  const table = (rows) => (
    <table className="documents-power-point-editor__table" style={{ color: t.ink }}>
      <tbody>
        {(rows || []).map((row, ri) => (
          <tr key={ri}>
            {row.map((c, ci) => ri === 0
              ? <th key={ci} className="documents-power-point-editor__header-cell" style={{ border: `1px solid ${t.line}`, background: "#f3f4f6", color: t.ink }}>{c}</th>
              : <td key={ci} className="documents-power-point-editor__cell" style={{ border: `1px solid ${t.line}` }}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
  const accentBar = <span className="documents-power-point-editor__text--3" style={{ background: t.accent }} />;

  switch (slide.type) {
    case "title":
      return (
        <div style={{ ...style, background: t.heroBg, color: t.heroText }} className={`${shell} documents-power-point-editor__block--3`}>
          <span className="documents-power-point-editor__text--3" style={{ background: t.accent2 }} />
          <span className="documents-power-point-editor__text--4" style={{ color: t.heroText, opacity: 0.8 }}>
            EduPlay · Bài giảng
          </span>
          <h1 className="documents-power-point-editor__title admin-relative" style={{ color: t.heroText, fontFamily: displayFont }}>{slide.title}</h1>
          {slide.subtitle ? <p className="documents-power-point-editor__text--5 admin-relative" style={{ color: t.heroText, opacity: 0.82 }}>{slide.subtitle}</p> : null}
          <span className="documents-power-point-editor__text--6" style={{ background: t.accent2 }} />
        </div>
      );
    case "image":
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {title}
          {slide.src
            ? <img src={slide.src} alt={slide.alt || ""} className="documents-power-point-editor__image" style={{ borderColor: t.line }} />
            : <div className="documents-power-point-editor__grid--3 admin-muted-text admin-flex-grow">Chưa có đường dẫn ảnh (src)</div>}
          {slide.caption ? <p className="documents-power-point-editor__text--7" style={{ color: t.muted }}>{slide.caption}</p> : null}
        </div>
      );
    case "two-column":
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {title}
          <div className="documents-power-point-editor__grid--4 admin-flex-grow">
            <div className="documents-power-point-editor__block" style={{ background: "#f8fafc", borderTop: `3px solid ${t.accent}` }}>{bullets(slide.left, t.accent)}</div>
            <div className="documents-power-point-editor__block" style={{ background: "#f8fafc", borderTop: `3px solid ${t.accent2}` }}>{bullets(slide.right, t.accent2)}</div>
          </div>
        </div>
      );
    case "table":
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {title}
          {table(slide.rows)}
        </div>
      );
    case "summary":
      return (
        <div style={{ ...style, background: t.soft }} className={`${shell} documents-power-point-editor__block--4`}>
          <span className="documents-power-point-editor__text--8" style={{ background: t.accent }} />
          {title}
          {bullets(slide.content, t.accent)}
        </div>
      );
    default:
      return (
        <div style={style} className={`${shell} documents-power-point-editor__block--4`}>
          {accentBar}
          {title}
          {bullets(slide.content)}
        </div>
      );
  }
}
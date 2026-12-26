import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, Plus, Trash2, Type, Image as ImageIcon, Square, Circle, Table, LayoutGrid, Move, RotateCw, Minimize2, Maximize2, AlignLeft, AlignCenter, AlignRight, Bold, Italic, Underline, Strikethrough, List, ListOrdered, Palette, Highlighter, Text, Delete, Copy as DuplicateIcon, Grid, Columns, Table as TableIcon } from "lucide-react";
import { SLIDE_TYPE_OPTIONS, emptySlide, insertSlideAfter, duplicateSlide, removeSlide, moveSlide, moveSlideTo } from "../../../lib/documents/slideOps.js";
import ImagePickerModal from "../studio/ImagePicker.jsx";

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
      <textarea
        ref={inputRef}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={`${className} edu-bg-white edu-border edu-border-blue-500 edu-outline-none edu-px-2 edu-py-1 edu-resize-none`}
        style={{ ...style, minHeight: '60px', boxSizing: 'border-box' }}
        placeholder={placeholder}
        spellCheck={false}
      />
    ) : (
      <input
        ref={inputRef}
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={`${className} edu-bg-white edu-border edu-border-blue-500 edu-outline-none edu-px-2 edu-py-1`}
        style={style}
        placeholder={placeholder}
        spellCheck={false}
      />
    );
  }

  return (
    <span
      className={`${className} edu-cursor-text edu-hover-bg-blue-50 edu-hover-outline edu-hover-outline-1 edu-hover-outline-blue-300 edu-rounded edu-px-1 edu-py-0-5 edu-transition-all`}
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
    <ul className="edu-space-y-2" style={style}>
      {editItems.map((item, i) => (
        <li key={i} className="edu-flex edu-items-start edu-gap-2-5 edu-group">
          <span className="edu-mt-10px edu-h-1-5 edu-w-1-5 edu-shrink-0" style={{ background: markerColor }} />
          <EditableText
            value={item}
            onChange={(v) => updateItem(i, v)}
            placeholder={`${placeholder} ${i + 1}`}
            multiline={true}
            className="edu-flex-1 edu-text-20px edu-leading-relaxed edu-font-body"
          />
          <button
            type="button"
            className="edu-opacity-0 edu-group-hover-opacity-100 edu-text-red-500 edu-hover-text-red-700 edu-p-1 edu-ml-2"
            onClick={() => removeItem(i)}
            title="Xóa mục này"
          >
            <Trash2 className="edu-w-4 edu-h-4" />
          </button>
        </li>
      ))}
      <button
        type="button"
        className="edu-flex edu-items-center edu-gap-2 edu-mt-2-2c9310 edu-px-3 edu-py-2 edu-text-sm edu-border edu-border-dashed edu-border-gray-300 edu-rounded edu-hover-border-gray-400 edu-hover-bg-gray-50"
        onClick={addItem}
      >
        <Plus className="edu-w-4 edu-h-4" /> Thêm mục
      </button>
    </ul>
  );
}

/** Editable two-column list */
function EditableTwoColumn({ left, right, onLeftChange, onRightChange, markerColorLeft, markerColorRight }) {
  return (
    <div className="edu-grid edu-grid-cols-2 edu-gap-8">
      <div className="edu-p-4" style={{ background: "#f8fafc", borderTop: `3px solid ${markerColorLeft}` }}>
        <EditableBulletList
          items={left}
          onChange={onLeftChange}
          placeholder="Ý cột trái"
          markerColor={markerColorLeft}
        />
      </div>
      <div className="edu-p-4" style={{ background: "#f8fafc", borderTop: `3px solid ${markerColorRight}` }}>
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
    <div className="edu-overflow-x-auto">
      <table className="edu-w-full edu-border-collapse edu-font-body edu-text-18px">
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
                <button onClick={() => removeRow(ri)} className="edu-text-red-500 edu-hover-text-red-700 edu-p-1" title="Xóa hàng"><Trash2 className="edu-w-4 edu-h-4" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="edu-flex edu-gap-2 edu-mt-2-2c9310">
        <button onClick={addRow} className="edu-px-3 edu-py-1-5 edu-text-sm edu-border edu-rounded edu-hover-bg-gray-50"><Plus className="edu-w-4 edu-h-4 edu-inline edu-mr-1" /> Thêm hàng</button>
        <button onClick={addCol} className="edu-px-3 edu-py-1-5 edu-text-sm edu-border edu-rounded edu-hover-bg-gray-50"><Plus className="edu-w-4 edu-h-4 edu-inline edu-mr-1" /> Thêm cột</button>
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
          <ImageIcon className="edu-w-10 edu-h-10" />
          <span>Chưa có hình ảnh</span>
          <button type="button" onClick={() => setPickerOpen(true)} className="edu-px-3 edu-py-1 edu-text-xs edu-bg-blue-600 edu-text-white edu-rounded edu-hover-bg-blue-700">Chọn ảnh</button>
          <span style={{ fontSize: '11px' }}>Thư viện ảnh · dán link · tải lên</span>
        </div>
      )}
      {src && (
        <>
          <input
            type="text"
            value={alt || ""}
            onChange={(e) => onAltChange(e.target.value)}
            placeholder="Chú thích ảnh (alt)"
            className="edu-mt-2-2c9310 edu-px-2 edu-py-1 edu-text-sm edu-border edu-rounded edu-w-full edu-max-w-xs"
            style={{ marginLeft: 'auto', marginRight: 'auto', display: 'block' }}
          />
          <div className="edu-flex edu-gap-2 edu-justify-center edu-mt-2-2c9310">
            <button type="button" onClick={() => setPickerOpen(true)} className="edu-px-3 edu-py-1 edu-text-xs edu-bg-blue-600 edu-text-white edu-rounded edu-hover-bg-blue-700">Đổi ảnh</button>
            <button type="button" onClick={() => onChange("")} className="edu-px-3 edu-py-1 edu-text-xs edu-border edu-rounded edu-hover-bg-gray-50">Xoá ảnh</button>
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
      <div className="edu-flex edu-items-center edu-justify-center edu-h-full edu-p-8 edu-text-gray-400">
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
  const shell = "edu-border edu-border-d1d5db edu-shadow-0-1px-4px-rgba-0-0-0-12 edu-overflow-hidden edu-relative";
  const accentBar = <span className="edu-absolute edu-left-0 edu-top-0 edu-h-1-5 edu-w-full" style={{ background: t.accent }} />;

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
        <div style={{ ...style, background: t.heroBg, color: t.heroText }} className={`${shell} edu-justify-center edu-px-16`}>
          <span className="edu-absolute edu-left-0 edu-top-0 edu-h-1-5 edu-w-full" style={{ background: t.accent2 }} />
          <span className="edu-absolute edu-left-16 edu-top-12-8f1640 edu-text-13px edu-font-bold edu-tracking-0-16em edu-uppercase" style={{ color: t.heroText, opacity: 0.8 }}>
            EduPlay · Bài giảng
          </span>
          <h1 className="edu-relative edu-text-44px edu-leading-tight edu-font-bold" style={{ color: t.heroText, fontFamily: displayFont }}>
            <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề slide" className="edu-inline-block" style={{fontFamily: displayFont}} />
          </h1>
          {slide.subtitle && (
            <p className="edu-relative edu-text-22px edu-mt-4" style={{ color: t.heroText, opacity: 0.82 }}>
              <EditableText value={slide.subtitle} onChange={handleSubtitleChange} placeholder="Phụ đề" className="edu-inline-block" />
            </p>
          )}
          <span className="edu-absolute edu-right-16-0a0fcd edu-bottom-10 edu-h-1 edu-w-24" style={{ background: t.accent2 }} />
        </div>
      );

    case "image":
      return (
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="edu-text-30px edu-leading-tight edu-mb-4">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề ảnh" className="edu-inline-block" />
            </h2>
          )}
          <div className="edu-flex-1 edu-grid edu-place-items-center">
            <ImageInput
              src={slide.src}
              onChange={handleSrcChange}
              alt={slide.alt}
              onAltChange={handleAltChange}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
          {slide.caption && (
            <p className="edu-font-body edu-text-center edu-mt-3 edu-text-15px" style={{ color: t.muted }}>
              <EditableText value={slide.caption} onChange={handleCaptionChange} placeholder="Chú thích ảnh" className="edu-inline-block" />
            </p>
          )}
        </div>
      );

    case "two-column":
      return (
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="edu-text-30px edu-leading-tight edu-mb-4">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề" className="edu-inline-block" />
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
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="edu-text-30px edu-leading-tight edu-mb-4">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề bảng" className="edu-inline-block" />
            </h2>
          )}
          <EditableTable rows={slide.rows || [["", ""]]} onChange={handleRowsChange} />
        </div>
      );

    case "summary":
      return (
        <div style={{ ...style, background: t.soft }} className={`${shell} edu-px-12 edu-py-9`}>
          <span className="edu-absolute edu-left-0 edu-top-0 edu-h-full edu-w-1-5" style={{ background: t.accent }} />
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="edu-text-30px edu-leading-tight edu-mb-4">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề" className="edu-inline-block" />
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
        <div style={style} className={`${shell} edu-px-12 edu-py-9`}>
          {accentBar}
          {slide.title && (
            <h2 style={{ color: t.accent, fontFamily: displayFont }} className="edu-text-30px edu-leading-tight edu-mb-4">
              <EditableText value={slide.title} onChange={handleTitleChange} placeholder="Tiêu đề" className="edu-inline-block" />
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
    <div className="edu-h-full edu-flex edu-flex-col edu-bg-ece7db">
      {/* Top toolbar */}
      <div className="edu-flex edu-items-center edu-gap-2 edu-px-3 edu-py-1-5 edu-bg-white edu-border-b edu-border-ink-10 edu-flex-wrap">
        <div className="edu-flex edu-items-center edu-gap-1 edu-mr-3">
          <span className="edu-font-body edu-text-xs edu-font-semibold edu-text-ink-60">Kiểu xem:</span>
          <div className="edu-flex edu-gap-1 edu-p-0-5 edu-rounded-full edu-bg-ink-5" role="tablist">
            <button type="button" role="tab" aria-selected={viewMode === "single"}
              className={`edu-px-3 edu-py-1 edu-rounded-full edu-text-xs edu-font-body edu-font-semibold edu-transition ${viewMode === "single" ? "edu-bg-white edu-text-ink edu-shadow" : "edu-text-ink-50 edu-hover-text-ink"}`}
              onClick={() => setViewMode("single")}>
              Từng slide
            </button>
            <button type="button" role="tab" aria-selected={viewMode === "scroll"}
              className={`edu-px-3 edu-py-1 edu-rounded-full edu-text-xs edu-font-body edu-font-semibold edu-transition ${viewMode === "scroll" ? "edu-bg-white edu-text-ink edu-shadow" : "edu-text-ink-50 edu-hover-text-ink"}`}
              onClick={() => setViewMode("scroll")}>
              Cuộn xuống
            </button>
          </div>
        </div>

        <div className="edu-flex-1 edu-flex edu-items-center edu-justify-center edu-gap-2">
          <span className="edu-text-sm edu-text-gray-600">
            Slide {safeIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            disabled={safeIndex <= 0}
            onClick={() => onIndexChange?.(Math.max(0, safeIndex - 1))}
            className="edu-p-1-5 edu-rounded edu-hover-bg-gray-100 edu-disabled-opacity-30"
          >
            <ChevronLeft className="edu-w-5 edu-h-5" />
          </button>
          <button
            type="button"
            disabled={safeIndex >= slides.length - 1}
            onClick={() => onIndexChange?.(Math.min(slides.length - 1, safeIndex + 1))}
            className="edu-p-1-5 edu-rounded edu-hover-bg-gray-100 edu-disabled-opacity-30"
          >
            <ChevronRight className="edu-w-5 edu-h-5" />
          </button>
        </div>

        <div className="edu-flex edu-items-center edu-gap-1 edu-ml-3">
          <select value={ratio} onChange={(e) => onRatioChange?.(e.target.value)} className="edu-px-2 edu-py-1 edu-text-sm edu-border edu-rounded edu-text-xs" style={{minWidth: '60px'}}>
            <option value="16:9">16:9</option>
            <option value="4:3">4:3</option>
          </select>
        </div>
      </div>

      {/* Main editing area */}
      <div ref={stageRef} className="edu-flex-1 edu-overflow-auto edu-p-4">
        {viewMode === "scroll" ? (
          <div className="edu-flex edu-flex-col edu-items-center edu-gap-7 edu-pt-6">
            {slides.length ? slides.map((s, i) => (
              <div key={i}
                onClick={() => onIndexChange?.(i)}
                title={`Slide ${i + 1}: ${s.title || s.type}`}
                className={`edu-relative edu-shrink-0 edu-cursor-pointer ${slidePulse && i === safeIndex ? "docstudio-slide-stage is-reveal-pulse" : ""}`}
                style={{
                  width: Math.round(SLIDE_W * effZoom), height: Math.round(stageH * effZoom),
                  boxShadow: i === safeIndex ? `0 0 0 3px ${t.accent}` : "0 0 0 3px transparent",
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
      <div className="edu-border-t edu-border-ink-10 edu-bg-white edu-px-3 edu-py-2 edu-flex edu-flex-col edu-gap-2">
        {editable && (
          <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-1-5" aria-label="Thao tác slide">
            <span className="edu-font-body edu-text-xs edu-font-semibold edu-text-ink-60 edu-mr-0-5">Thêm slide:</span>
            <select value={newSlideType} onChange={(e) => setNewSlideType(e.target.value)}
              className="edu-px-2 edu-py-1-5 edu-text-xs edu-border edu-border-ink-10 edu-bg-white edu-font-body edu-rounded" aria-label="Loại slide mới" style={{minWidth: '160px'}}>
              {SLIDE_TYPE_OPTIONS.map((o) => <option key={o.type} value={o.type}>{o.label}</option>)}
            </select>
            <button type="button" className="edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-semibold edu-border edu-border-ink-15 edu-bg-white edu-hover-bg-ink-5" onClick={() => handleSlideOp("add", newSlideType)}>
              <Plus className="edu-w-3-5 edu-h-3-5" /> Thêm
            </button>
            <button type="button" className="edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-semibold edu-border edu-border-ink-15 edu-bg-white edu-hover-bg-ink-5" disabled={!slides.length}
              onClick={() => handleSlideOp("duplicate")} title="Nhân bản slide hiện tại">
              <DuplicateIcon className="edu-w-3-5 edu-h-3-5" /> Nhân bản
            </button>
            <button type="button" className="edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-semibold edu-border edu-border-ink-15 edu-bg-white edu-hover-bg-ink-5" disabled={safeIndex <= 0}
              onClick={() => handleSlideOp("move", -1)} title="Di chuyển slide lên trước">
              <ArrowUp className="edu-w-3-5 edu-h-3-5" /> Lên
            </button>
            <button type="button" className="edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-semibold edu-border edu-border-ink-15 edu-bg-white edu-hover-bg-ink-5" disabled={safeIndex >= slides.length - 1}
              onClick={() => handleSlideOp("move", 1)} title="Di chuyển slide xuống sau">
              <ArrowDown className="edu-w-3-5 edu-h-3-5" /> Xuống
            </button>
            <button type="button" className="edu-px-2-5 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-semibold edu-border edu-border-red-200 edu-bg-red-50 edu-text-red-700 edu-hover-bg-red-100" disabled={slides.length <= 1}
              onClick={() => handleSlideOp("delete")}
              title={slides.length <= 1 ? "Không xoá được slide cuối cùng" : "Xoá slide hiện tại"}>
              <Trash2 className="edu-w-3-5 edu-h-3-5" /> Xoá
            </button>
          </div>
        )}
        <div className="edu-flex edu-items-center edu-gap-3">
          <button type="button" aria-label="Slide trước" disabled={safeIndex <= 0}
            onClick={() => onIndexChange?.(Math.max(0, safeIndex - 1))}
            className="edu-p-1-5 edu-rounded-full edu-hover-bg-ink-5 edu-disabled-opacity-30"><ChevronLeft className="edu-w-5 edu-h-5" /></button>
          <span className="edu-font-body edu-text-sm edu-text-ink-70 edu-whitespace-nowrap">
            {slides.length ? `Slide ${safeIndex + 1} / ${slides.length}` : "0 slide"}
          </span>
          <button type="button" aria-label="Slide sau" disabled={safeIndex >= slides.length - 1}
            onClick={() => onIndexChange?.(Math.min(slides.length - 1, safeIndex + 1))}
            className="edu-p-1-5 edu-rounded-full edu-hover-bg-ink-5 edu-disabled-opacity-30"><ChevronRight className="edu-w-5 edu-h-5" /></button>
          <div className="edu-flex edu-gap-2 edu-overflow-x-auto edu-py-1 edu-flex-1">
            {slides.map((s, i) => (
              <button key={i} type="button" onClick={() => onIndexChange?.(i)}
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
                className={`edu-relative edu-shrink-0 edu-overflow-hidden edu-rounded ${i === safeIndex ? "edu-opacity-100 edu-ring-2 edu-ring-blue-500" : "edu-opacity-70 edu-hover-opacity-100"} ${editable ? "edu-cursor-grab edu-active-cursor-grabbing" : ""}`}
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
                <span className="edu-absolute edu-top-5 edu-left-0 edu-text-xs edu-font-medium">{i + 1}</span>
              </button>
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
  const shell = "edu-border edu-border-d1d5db edu-shadow-0-1px-4px-rgba-0-0-0-12 edu-overflow-hidden edu-flex edu-flex-col edu-relative";
  if (!slide) {
    return (
      <div style={style} className={`${shell} edu-items-center edu-justify-center edu-text-ink-40 edu-font-body`}>
        Chưa có slide nào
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
            : <div className="edu-flex-1 edu-grid edu-place-items-center edu-text-ink-40 edu-font-body">Chưa có đường dẫn ảnh (src)</div>}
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
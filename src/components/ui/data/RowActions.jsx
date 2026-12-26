import { useEffect, useRef, useState } from "react";
import { MoreVertical } from "lucide-react";

/**
 * RowActions — hàng hành động dùng chung cho thẻ/bảng admin.
 *
 * Mẫu Nguyên chốt 21/12/2026: hàng nút chỉ hiện 2 nút đầu (giữ nguyên
 * thứ tự/icon/text), nút thứ 3 là dấu ba chấm dọc (⋮); bấm mở menu
 * dropdown chứa các option còn lại (icon + text, tone "red" = đỏ).
 * Hàng ≤ 3 nút giữ nguyên như cũ, không thu vào menu.
 *
 * actions: [{ label, icon, onClick, tone: "blue"|"red"|"muted", title?, disabled? }]
 * variant:
 *   "foot" — chân thẻ GridCard (nút chia đều, icon + text)
 *   "row"  — cột hành động bảng dạng text + icon
 *   "icon" — cột hành động bảng/thẻ dạng nút tròn icon (title = tooltip)
 *
 * Menu dùng position:fixed tính từ nút ⋮ nên không bị cắt bởi
 * overflow:hidden của thẻ/bảng; tự lật lên trên khi gần đáy màn hình,
 * đóng khi bấm ngoài / Esc / cuộn trang / chọn xong.
 */
export function RowActions({ actions, variant = "row", className = "" }) {
  const list = (actions || []).filter(Boolean);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const collapsed = list.length > 3;
  const visible = collapsed ? list.slice(0, 2) : list;
  const overflow = collapsed ? list.slice(2) : [];

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    const onPointer = (e) => {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      close();
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  if (list.length === 0) return null;

  const toggleMenu = (e) => {
    e.stopPropagation();
    if (open) { setOpen(false); return; }
    const r = btnRef.current.getBoundingClientRect();
    const menuW = 220;
    const estH = overflow.length * 40 + 12;
    const flipUp = r.bottom + estH > window.innerHeight - 8 && r.top > estH;
    setPos({
      left: Math.max(8, Math.min(r.right - menuW, window.innerWidth - menuW - 8)),
      top: flipUp ? undefined : r.bottom + 6,
      bottom: flipUp ? window.innerHeight - r.top + 6 : undefined,
    });
    setOpen(true);
  };

  const run = (a) => (e) => {
    e.stopPropagation();
    setOpen(false);
    if (!a.disabled) a.onClick?.(e);
  };

  const toneCls = (a) => (a.tone === "red" ? "red" : a.tone === "blue" ? "blue" : "muted");

  const renderVisible = (a, i) => {
    if (variant === "foot") {
      return (
        <button key={i} type="button" disabled={a.disabled} title={a.title}
          onClick={run(a)} className={`edu-grid-foot--${toneCls(a)}`}>
          {a.icon}
          <span>{a.label}</span>
        </button>
      );
    }
    if (variant === "icon") {
      return (
        <button key={i} type="button" disabled={a.disabled} title={a.title || a.label} aria-label={a.title || a.label}
          onClick={run(a)}
          className={`edu-icon-btn edu-w-9 edu-h-9 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-border edu-border-ink-15 edu-text-ink edu-hover-bg-ink-5 edu-transition ${a.tone === "red" ? "edu-icon-danger" : ""}`}>
          {a.icon}
        </button>
      );
    }
    return (
      <button key={i} type="button" disabled={a.disabled} title={a.title}
        onClick={run(a)}
        className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-semibold edu-hover-underline ${a.tone === "blue" ? "edu-text-2271b1" : a.tone === "red" ? "edu-text-red-500" : "edu-text-ink-60"}`}>
        {a.icon}
        <span>{a.label}</span>
      </button>
    );
  };

  const moreBtn = collapsed && (
    <button
      ref={btnRef}
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-label="Thêm hành động"
      title="Thêm hành động"
      onClick={toggleMenu}
      className={
        variant === "foot"
          ? "edu-grid-foot--muted edu-row-more"
          : variant === "icon"
            ? "edu-icon-btn edu-w-9 edu-h-9 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-border edu-border-ink-15 edu-text-ink edu-hover-bg-ink-5 edu-transition"
            : "edu-inline-flex edu-items-center edu-justify-center edu-w-7 edu-h-7 edu-rounded-lg edu-text-ink-60 edu-hover-bg-ink-5 edu-transition"
      }
    >
      <MoreVertical className={variant === "foot" ? undefined : "edu-w-4 edu-h-4"} />
    </button>
  );

  const menu = open && collapsed && pos && (
    <div
      ref={menuRef}
      role="menu"
      className="edu-action-menu"
      style={{ left: pos.left, top: pos.top, bottom: pos.bottom }}
      onClick={(e) => e.stopPropagation()}
    >
      {overflow.map((a, i) => (
        <button
          key={i}
          type="button"
          role="menuitem"
          disabled={a.disabled}
          onClick={run(a)}
          className={`edu-action-menu-item edu-action-menu-item--${toneCls(a)}`}
        >
          {a.icon}
          <span>{a.label}</span>
        </button>
      ))}
    </div>
  );

  if (variant === "foot") {
    return (
      <div className={`edu-grid-card-foot ${className}`}>
        {visible.map(renderVisible)}
        {moreBtn}
        {menu}
      </div>
    );
  }
  return (
    <div className={`edu-flex edu-items-center edu-justify-end ${variant === "icon" ? "edu-gap-1" : "edu-gap-3"} ${className}`}>
      {visible.map(renderVisible)}
      {moreBtn}
      {menu}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";

/** Trạng thái popover Menu: hover, click, ESC, bấm ra ngoài. */
export default function useHoverMenu(onOpen) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuNotifOpen, setMenuNotifOpen] = useState(false);

  // Sheet menu ⚙️ đóng bằng ESC như các modal khác của app (trước đây chỉ
  // đóng được bằng nút X hoặc bấm ra ngoài nền).
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Popover khong con lop phu bat click nua nen dong bang listener ngoai:
  // mousedown ngoai vung .gq-menu-root (nut Menu + chinh popover) thi dong.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => { if (!e.target.closest('.gq-menu-root')) setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  // Bảo đảm dữ liệu nạp được ngay khi mở sheet (nếu chưa từng nạp).
  const openMenu = () => {
    setMenuOpen(true);
    setMenuNotifOpen(false);
    onOpen?.();
  };

  // Menu dang POPOVER duoi header (Nguyen yeu cau 2026-12-07): re chuot
  // vao nut Menu tren header la popover bu hien ngay ben duoi; chuot roi
  // ca nut lan popover thi dong sau 250ms (kip cho chuot chay qua khe ho
  // giua header va popover). Thiet bi cam ung van bam de bat/tat nhu cu.
  const menuCloseTimer = useRef(null);
  const cancelMenuClose = () => {
    if (menuCloseTimer.current) { clearTimeout(menuCloseTimer.current); menuCloseTimer.current = null; }
  };
  const scheduleMenuClose = () => {
    cancelMenuClose();
    menuCloseTimer.current = setTimeout(() => setMenuOpen(false), 250);
  };
  const openMenuHover = () => { cancelMenuClose(); openMenu(); };
  // FIX 2026-12-07 (lan 2): ban #224 con lop phu .gq-scrim phu toan man
  // hinh - vua mo popover, scrim da de len nut Menu nen trinh duyet ban
  // mouseleave gia vao nut -> dong ngay sau 250ms (ca hover lan click).
  // Nay BO HAN lop phu: popover la panel fixed doc lap, dong bang
  // mouseleave that cua nut/panel, click ra ngoai (effect duoi), Esc
  // hoac bam vao mot muc. Click vao nut chi MO (khong toggle) de cham
  // cam ung (vua mouseenter vua click) khong bi tat ngay.

  return { menuOpen, setMenuOpen, menuNotifOpen, setMenuNotifOpen, openMenu, openMenuHover, cancelMenuClose, scheduleMenuClose };
}

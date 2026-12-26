import { useEffect, useRef } from "react";
import { useScrollLock } from "../../../hooks/useScrollLock.js";

/* Ngăn xếp các Modal đang mở: ESC chỉ đóng modal TRÊN CÙNG (ví dụ hộp xác
 * nhận xoá mở đè lên modal sửa) — không đóng tất cả cùng lúc. */
const modalStack = [];

export function Modal({
  children,
  onClose,
  wide,
  /**
   * - "center": modal dạng card (mặc định)
   * - "bottom": giống bottom-sheet (dùng cho mobile)
   */
  align = "center",
  overlayClassName = "",
  contentClassName = "",
  overlayStyle,
  contentStyle,
  contentRef,
  unstyled = false,
  closeOnBackdrop = true,
  /**
   * Cho phép người dùng TỰ đóng modal bằng ESC / bấm ra ngoài nền (mặc định
   * có). Đặt `false` cho các modal bắt buộc phải chọn một hành động rõ ràng
   * mới thoát được (vd onboarding đầu vào: chỉ nút "Bỏ qua" hoặc hoàn thành
   * form mới qua — Nguyên chốt 2026-11-04). Khoá cuộn nền không đổi.
   */
  dismissible = true,
  /**
   * Trên mobile (dưới sm) hiển thị modal tràn viền như một trang mới:
   * không bo góc, không đệm ngoài, cao đúng 100dvh. Từ sm trở lên giữ
   * nguyên dạng card như cũ. Nội dung bên trong tự bố cục header + vùng cuộn.
   */
  mobileFullscreen = false,
}) {
  // Chuẩn chung cho MỌI modal của app: khoá cuộn trang nền khi mở và ESC để
  // đóng (trước đây chỉ có bấm ra ngoài nền; từng modal tự lo nên chỗ có
  // khoá cuộn chỗ không). Modal chỉ mount khi đang mở nên hook chạy vô điều kiện.
  useScrollLock();
  const stackEntryRef = useRef(null);
  useEffect(() => {
    const entry = {};
    stackEntryRef.current = entry;
    modalStack.push(entry);
    return () => {
      const i = modalStack.indexOf(entry);
      if (i >= 0) modalStack.splice(i, 1);
    };
  }, []);
  useEffect(() => {
    if (!onClose || !dismissible) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && modalStack[modalStack.length - 1] === stackEntryRef.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, dismissible]);

  // z-[70]: cao hơn các panel/modal khác trong app (z-40, z-50, z-[60]) để
  // luôn nổi lên trên, nhưng vẫn dưới Toast (z-[100]) để thông báo không bị che.
  // Mobile có BottomNav fixed cao 60px (+ safe-area) ở z-40. Modal vẫn
  // z-[70], nhưng nếu chỉ max-h-[90vh] thì đáy card lọt xuống vùng nav và
  // phần cuối (vd modal Truyện tương tác) bị che/khó bấm. Chừa hẳn
  // 76px + safe-area ở đáy dưới breakpoint lg; desktop không có nav nên
  // giữ nguyên khoảng đệm và 90dvh như cũ.
  const overlayBase = mobileFullscreen
    ? "fixed inset-0 z-[70] flex items-stretch justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:px-4 sm:py-4"
    : `fixed inset-0 z-[70] flex ${align === "bottom" ? "items-end justify-center" : "items-center justify-center"} ` +
      `${align === "center" ? "px-2 pt-3 pb-[calc(76px+env(safe-area-inset-bottom,0px))] sm:px-4 lg:py-4" : "pb-[calc(76px+env(safe-area-inset-bottom,0px))] lg:pb-0"} bg-ink/40 backdrop-blur-sm`;

  const contentBase = unstyled
    ? "w-full"
    : mobileFullscreen
      ? `note-card w-full anim-pop flex flex-col overflow-hidden !rounded-none h-[100dvh] max-h-none p-0 sm:!rounded-[20px] sm:h-auto sm:max-h-[90dvh] sm:p-4 md:p-6 ${wide ? "sm:max-w-[95vw]" : "sm:max-w-md"}`
      : `note-card w-full p-4 sm:p-6 anim-pop max-h-[calc(100dvh-92px-env(safe-area-inset-bottom,0px))] lg:max-h-[90dvh] overflow-y-auto overscroll-contain ${wide ? "max-w-[95vw]" : "max-w-md"}`;

  return (
    <div
      className={`${overlayBase} ${overlayClassName}`}
      onClick={dismissible && closeOnBackdrop ? onClose : undefined}
      style={{ marginTop: 0, ...(overlayStyle || {}) }}
    >
      <div
        ref={contentRef}
        role="dialog"
        aria-modal="true"
        className={`${contentBase} ${contentClassName}`}
        style={contentStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

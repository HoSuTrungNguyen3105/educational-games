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
    ? "edu-fixed edu-inset-0 edu-z-70 edu-flex edu-justify-center edu-bg-ink-40 edu-backdrop-blur-sm edu-modal-fullscreen-overlay"
    : `edu-fixed edu-inset-0 edu-z-70 edu-flex ${align === "bottom" ? "edu-items-end edu-justify-center" : "edu-items-center edu-justify-center"} ` +
      `${align === "center" ? "edu-px-2 edu-pt-3 edu-pb-calc-76px-env-safe-area-inset-bottom-0px edu-sm-px-4 edu-lg-py-4" : "edu-pb-calc-76px-env-safe-area-inset-bottom-0px edu-lg-pb-0"} edu-bg-ink-40 edu-backdrop-blur-sm`;

  const contentBase = unstyled
    ? "edu-w-full"
    : mobileFullscreen
      ? `note-card anim-pop edu-modal-fullscreen ${wide ? "edu-modal-fullscreen--wide" : ""}`
      : `note-card edu-w-full edu-p-4 edu-sm-p-6 anim-pop edu-max-h-calc-100dvh-92px-env-safe-area-inset-bottom-0px edu-lg-max-h-90dvh edu-overflow-y-auto edu-overscroll-contain ${wide ? "edu-max-w-95vw" : "edu-max-w-md"}`;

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

import { forwardRef, useCallback, useEffect, useRef, useState } from "react";

// SandboxFrame — iframe xem trước MÃ HTML CỦA GIÁO VIÊN, an toàn:
//   • sandbox KHÔNG có allow-scripts → JavaScript trong mã nguồn không
//     bao giờ chạy (đúng §7/§11 đặc tả). Chỉ có allow-same-origin để
//     trang cha đo được chiều cao nội dung mà tự co giãn khung (srcDoc
//     không chạy script nên việc này không tạo lối thoát sandbox).
//   • allow-modals: để TRANG CHA gọi được contentWindow.print() mở hộp
//     thoại in cho chính tài liệu trong khung (nút In / lưu PDF). Thiếu
//     cờ này Chrome âm thầm bỏ qua lệnh print() trên iframe sandbox.
//     An toàn vì tài liệu trong khung không chạy script nên tự nó không
//     thể bật alert/confirm/print — chỉ trang cha mới gọi được.
//   • Nội dung luôn qua srcDoc (không nạp URL ngoài vào khung chính).
//   • scrolling="no": iframe KHÔNG bao giờ tự hiện thanh cuộn bên trong
//     trang tài liệu — chiều cao khung luôn được đo đủ theo toàn bộ nội
//     dung (fit bên dưới) nên không cần cuộn nội bộ; thanh cuộn duy nhất
//     là của vùng xem trước bên ngoài (docstudio-preview-body). Trước đây
//     khi phép đo hụt vài pixel (ảnh/font nạp muộn) iframe tự bật thanh
//     cuộn riêng nằm giữa trang A4, tạo cảm giác hai thanh cuộn lồng nhau.
// Zoom bằng transform scale trên khung có kích thước logic cố định.
// Ref (forwardRef) trả về chính DOM iframe để trang cha cuộn tới + bôi
// xanh phần tử tương ứng vị trí con trỏ (frameReveal.js).
const SandboxFrame = forwardRef(function SandboxFrame({ srcDoc, width = 794, minHeight = 600, zoom = 1 }, ref) {
  const frameRef = useRef(null);
  // Callback ref ổn định: gả cả ref nội bộ lẫn ref của trang cha ngay khi
  // iframe mount (useImperativeHandle với [] sẽ bắt null ở pha layout).
  const setFrame = useCallback((node) => {
    frameRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }, [ref]);
  const [height, setHeight] = useState(minHeight);
  // Nội dung mới → đo lại từ chiều cao tối thiểu (chỉnh state trong
  // render theo pattern React khuyến nghị, không setState trong effect).
  const [lastSrcDoc, setLastSrcDoc] = useState(srcDoc);
  if (srcDoc !== lastSrcDoc) { setLastSrcDoc(srcDoc); setHeight(minHeight); }

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    let observer;
    let timer;
    const fit = () => {
      try {
        const doc = frame.contentDocument;
        if (doc?.documentElement) {
          const h = Math.max(minHeight, doc.documentElement.scrollHeight, doc.body?.scrollHeight || 0);
          setHeight(h);
        }
      } catch { /* sandbox chặn truy cập — giữ chiều cao tối thiểu */ }
    };
    const onLoad = () => {
      fit();
      try {
        const doc = frame.contentDocument;
        if (doc?.body && typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(fit);
          observer.observe(doc.body);
        }
      } catch { /* bỏ qua */ }
      timer = setTimeout(fit, 350);
    };
    frame.addEventListener("load", onLoad);
    return () => {
      frame.removeEventListener("load", onLoad);
      if (observer) observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [srcDoc, minHeight]);

  return (
    <div style={{ width: Math.round(width * zoom), height: Math.round(height * zoom) }} className="documents-sandbox-frame__block">
      <iframe
        ref={setFrame}
        title="Xem trước tài liệu"
        srcDoc={srcDoc}
        scrolling="no"
        sandbox="allow-same-origin allow-modals"
        style={{
          width, height, border: 0, display: "block",
          transform: `scale(${zoom})`, transformOrigin: "top left",
          background: "transparent",
        }}
      />
    </div>
  );
});

export default SandboxFrame;

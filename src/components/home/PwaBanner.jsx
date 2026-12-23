import { useState } from "react";
import { X } from "lucide-react";

/** Banner cài app — đang tạm ẩn ở HomeScreen. */
export default function PwaBanner({ onHint }) {
  const [visible, setVisible] = useState(() => {
    try { return localStorage.getItem("gq_pwa_closed") !== "1"; } catch { return true; }
  });
  if (!visible) return null;
  const close = () => {
    setVisible(false);
    try { localStorage.setItem("gq_pwa_closed", "1"); } catch { /* ignore */ }
  };
  return (
    <div className="gq-pwa">
      <button className="gq-pwa__x" onClick={close} aria-label="Đóng"><X className="w-4 h-4" /></button>
      <p className="gq-pwa__t">Có app Lớp Học Vui cho điện thoại</p>
      <p className="gq-pwa__s">Tải về để bé chơi mượt hơn trên điện thoại và máy tính bảng.</p>
      <div className="gq-pwa__row">
        <button className="gq-store" onClick={() => onHint("Trên iPhone: dùng Safari → Chia sẻ → Thêm vào Màn hình chính")}>
          <small>↓ Tải trên</small><b>App Store</b>
        </button>
        <button className="gq-store" onClick={() => onHint("Trên Android: dùng Chrome → ⋮ → Thêm vào Màn hình chính")}>
          <small>↓ Tải trên</small><b>Google Play</b>
        </button>
      </div>
    </div>
  );
}

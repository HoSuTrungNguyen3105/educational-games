import { useEffect } from "react";
import { useScrollLock } from "../hooks/useScrollLock.js";

/* Lớp phủ đăng nhập/đăng ký: hiện ĐÈ lên màn hình hiện tại thay vì thay thế
 * nó. Trước đây renderScreen trả về màn hình đăng nhập thay cho route đang
 * mở → trang chủ bị unmount, mất vị trí cuộn + bộ lọc, số liệu nạp lại từ
 * đầu (chớp "Xu: 0, Sao: 0"). Nay màn hình nền giữ nguyên trạng thái: đóng
 * lớp phủ — hoặc đăng nhập xong — là quay lại đúng chỗ cũ, không tải lại.
 * Chuẩn lớp phủ như các modal khác của app: khoá cuộn nền, bấm ra ngoài
 * hoặc ESC để đóng. z-[80] nằm dưới Toast (z-[100]). */
export default function AuthOverlay({ onClose, children }) {
  useScrollLock();
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[80] overflow-y-auto bg-[#16233c]/50 backdrop-blur-[2px]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {children}
    </div>
  );
}

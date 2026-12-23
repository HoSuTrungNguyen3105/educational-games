import { ChevronRight } from "lucide-react";

/** Nút lớn dưới bong bóng chào (Bài học / Đăng nhập / Nhập mã / Chơi ngay). */
export default function PlayButton({ variant, icon, label, chevron = true, onClick }) {
  return (
    <button className={`gq-play gq-play--${variant}`} onClick={onClick}>
      <span className="gq-play__ico" aria-hidden="true">{icon}</span>
      <span className="gq-play__lbl">{label}</span>
      {chevron && <span className="gq-play__chev" aria-hidden="true"><ChevronRight className="w-5 h-5" /></span>}
    </button>
  );
}

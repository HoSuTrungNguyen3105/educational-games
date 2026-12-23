// components/avatar/AnimatedUserAvatar.jsx
//
// Avatar bé chủ nhân CÓ CHUYỂN ĐỘNG, để đứng cạnh mèo ở trang /pet.
//
// Vì sao KHÔNG bọc bằng MovableSvgAvatar (#160/#161)?
//   MovableSvgAvatar sinh ra cho sân khấu lớn ở trang Profile: nó luôn vẽ
//   hàng nút điều khiển (Trái/Phải/Nhảy/Tự đi dạo), chiếm height:100% của
//   khung cha và bắt focus bàn phím. Nhúng nguyên vào ô nhỏ cạnh mèo ở
//   /pet thì nút điều khiển đè lên mèo và khung sập chiều cao. Nên ở đây
//   dùng DressUpAvatar kind="avatar" (đúng bộ đồ trong hồ sơ, nạp tươi
//   /api/auth/me qua useCurrentAvatarOutfit — phiên BFF không có avatar,
//   đọc user.avatar là rơi về cache Rider cũ) + bọc bằng
//   chính các lớp khớp chuyển động của svgAvatarMotion.css:
//     .av-state-idle → thân thở, đầu lắc nhẹ, tay đung đưa (chạy sẵn)
//     bấm vào bé    → .av-state-jump một nhịp 680ms (nhảy + vẫy tay phải
//                     theo keyframes av-jump-arm-r) rồi tự về idle.
// Tôn trọng prefers-reduced-motion qua chính file CSS đó.

import { useEffect, useRef, useState } from "react";
import DressUpAvatar from "./DressUpAvatar.jsx";
import { outfitAspect } from "../../lib/dressUpAvatar.js";
import useCurrentAvatarOutfit from "../../hooks/useCurrentAvatarOutfit.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import "../../styles/svgAvatarMotion.css";

export default function AnimatedUserAvatar({ size = 120, className = "" }) {
  const user = useUserAuthStore((s) => s.user);
  const [jumping, setJumping] = useState(false);
  const timer = useRef(null);

  // Avatar nạp tươi từ /api/auth/me (nguồn sự thật chung với Home/Hồ sơ).
  // Đang chờ API thì skeleton đúng khung — không vẽ cache Rider cũ.
  const { avatarState, ready } = useCurrentAvatarOutfit();

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  function wave() {
    setJumping(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setJumping(false), 700);
  }

  return (
    <button
      type="button"
      onClick={wave}
      className={`aua ${jumping ? "av-state-jump" : "av-state-idle"} ${className}`}
      style={{ width: size }}
      aria-label="Bé chủ nhân — bấm để vẫy tay chào mèo"
      title="Bấm để vẫy tay chào mèo"
    >
      {ready ? (
        <DressUpAvatar kind="avatar" state={avatarState} size={size} label={user?.name || "Bé chủ nhân"} />
      ) : (
        <div
          aria-hidden
          className="animate-pulse rounded-3xl bg-ink/10"
          style={{ width: size, height: Math.round(size * outfitAspect("avatar")) }}
        />
      )}
      <style>{`
        .aua {
          background: none; border: none; padding: 0; cursor: pointer;
          line-height: 0; border-radius: 24px;
          animation: aua-bob 3.4s ease-in-out infinite;
        }
        .aua:hover { animation-play-state: paused; transform: translateY(-2px); }
        .aua:focus-visible { outline: 3px solid rgba(240,124,168,.6); outline-offset: 2px; }
        @keyframes aua-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @media (prefers-reduced-motion: reduce) { .aua { animation: none; } }
      `}</style>
    </button>
  );
}

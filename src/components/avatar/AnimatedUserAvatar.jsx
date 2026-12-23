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

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import DressUpAvatar from "./DressUpAvatar.jsx";
import useCurrentAvatarOutfit from "../../hooks/useCurrentAvatarOutfit.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import "../../styles/svgAvatarMotion.css";

export default function AnimatedUserAvatar({ size = 120, className = "" }) {
  const wrapRef = useRef(null);
  const [renderSize, setRenderSize] = useState(size);
  useLayoutEffect(() => {
    const el = wrapRef.current?.parentElement;
    if (el?.clientWidth > 0) setRenderSize(Math.max(120, Math.min(size, el.clientWidth)));
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (w > 0) setRenderSize(Math.max(120, Math.min(size, w)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);
  const user = useUserAuthStore((s) => s.user);
  const [jumping, setJumping] = useState(false);
  const timer = useRef(null);

  // Hiện ngay diện mạo đã lưu trên máy, không gọi API ở trang Pet nên
  // không còn khung trống skeleton lúc mới load (Nguyên chốt 23/12/2026).
  const { avatarState } = useCurrentAvatarOutfit({ localOnly: true });

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  function wave() {
    setJumping(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setJumping(false), 700);
  }

  return (
    <button
      ref={wrapRef}
      type="button"
      onClick={wave}
      className={`aua ${jumping ? "av-state-jump" : "av-state-idle"} ${className}`}
      style={{ width: renderSize }}
      aria-label="Bé chủ nhân — bấm để vẫy tay chào mèo"
      title="Bấm để vẫy tay chào mèo"
    >
      <DressUpAvatar kind="avatar" state={avatarState} size={renderSize} label={user?.name || "Bé chủ nhân"} />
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

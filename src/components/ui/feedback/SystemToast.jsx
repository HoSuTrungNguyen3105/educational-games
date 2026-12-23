import { useState } from "react";

/**
 * SystemToast — thông báo hệ thống phong cách anime (lấy từ component
 * SystemToast trong repo anime-theme-studio, nhóm controls) dùng cho khu
 * quản trị thay cho Toast thường. Giữ nguyên hợp đồng cũ: nhận
 * `toast = { message, type }` từ useToast (tự ẩn sau 2,6 giây), chỉ đổi
 * diện mạo: thẻ tối viền sáng trượt từ phải vào, thanh đếm ngược ở đáy.
 * Màu theo loại: success xanh ngọc, error đỏ, còn lại xanh hệ thống.
 */
const KIND = {
  success: { icon: "完", title: "THÀNH CÔNG", hue: 146 },
  error: { icon: "警", title: "CÓ LỖI XẢY RA", hue: 350 },
  info: { icon: "任", title: "THÔNG BÁO HỆ THỐNG", hue: 200 },
};

export function SystemToast({ toast }) {
  // Đổi khoá mỗi lần toast mới để animation trượt/đếm ngược chạy lại từ đầu
  // kể cả khi hai thông báo liên tiếp giống hệt nhau.
  const [seen, setSeen] = useState({ toast: null, tick: 0 });
  if (toast && toast !== seen.toast) setSeen({ toast, tick: seen.tick + 1 });
  const tick = seen.tick;
  if (!toast) return null;
  const kind = KIND[toast.type] || KIND.info;
  const h = kind.hue;
  return (
    <div
      key={tick}
      role="status"
      aria-live="polite"
      className="edu-system-toast"
      style={{ "--st-hue": h }}
    >
      <style>{`
        .edu-system-toast {
          position: fixed;
          top: 18px;
          right: 18px;
          z-index: 120;
          width: min(340px, calc(100vw - 36px));
          display: grid;
          grid-template-columns: 38px 1fr;
          gap: 11px;
          align-items: center;
          padding: 12px 14px;
          border-radius: 6px;
          background: linear-gradient(100deg,
            hsl(var(--st-hue) 66% 16% / 0.95),
            hsl(var(--st-hue) 64% 11% / 0.95));
          border: 1px solid hsl(var(--st-hue) 100% 65% / 0.35);
          box-shadow: 0 0 28px hsl(var(--st-hue) 100% 65% / 0.18),
            inset 0 0 18px hsl(var(--st-hue) 100% 65% / 0.08);
          font-family: 'Be Vietnam Pro', sans-serif;
          overflow: hidden;
          animation: edu-system-toast-slide 2.6s cubic-bezier(.2, 1, .3, 1) both;
        }
        .edu-system-toast::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          height: 2px;
          width: 100%;
          background: linear-gradient(90deg, hsl(var(--st-hue) 100% 65%), transparent);
          transform-origin: left;
          animation: edu-system-toast-timer 2.6s linear both;
        }
        .edu-system-toast-icon {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border-radius: 5px;
          background: hsl(var(--st-hue) 100% 65% / 0.12);
          border: 1px solid hsl(var(--st-hue) 100% 65% / 0.35);
          color: hsl(var(--st-hue) 100% 86%);
          font: 700 15px/1 'Zen Kaku Gothic New', 'Be Vietnam Pro', sans-serif;
        }
        .edu-system-toast-title {
          display: block;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 1.2px;
          color: hsl(var(--st-hue) 100% 90%);
        }
        .edu-system-toast-text {
          display: block;
          margin-top: 2px;
          font-size: 13px;
          line-height: 1.45;
          color: hsl(var(--st-hue) 40% 82%);
          overflow-wrap: anywhere;
        }
        @keyframes edu-system-toast-slide {
          0% { translate: 120% 0; opacity: 0; }
          12%, 88% { translate: 0 0; opacity: 1; }
          100% { translate: 120% 0; opacity: 0; }
        }
        @keyframes edu-system-toast-timer {
          0% { scale: 1 1; }
          88%, 100% { scale: 0 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .edu-system-toast, .edu-system-toast::after { animation: none; }
        }
      `}</style>
      <span className="edu-system-toast-icon" aria-hidden="true">{kind.icon}</span>
      <span>
        <span className="edu-system-toast-title">{kind.title}</span>
        <span className="edu-system-toast-text">{toast.message}</span>
      </span>
    </div>
  );
}

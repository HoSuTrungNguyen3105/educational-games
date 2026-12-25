import { useLayoutEffect, useRef, useState } from "react";
import { useSiteConfig } from "../../../hooks/useSiteConfig.js";
import { normalizeAnimeTheme } from "../../../lib/animeTheme.js";

/**
 * SystemToast — thông báo hệ thống phong cách anime (lấy từ component
 * SystemToast trong repo anime-theme-studio, nhóm controls) dùng cho khu
 * quản trị thay cho Toast thường. Giữ nguyên hợp đồng cũ: nhận
 * `toast.items` tối đa 3 thông báo từ useToast (mỗi thẻ tự ẩn sau 2,6 giây), chỉ đổi
 * diện mạo: thẻ tối viền sáng trượt từ phải vào, thanh đếm ngược ở đáy.
 * Màu theo loại: success xanh ngọc, error đỏ, còn lại xanh hệ thống.
 */
const KIND = {
  success: { icon: "完", title: "THÀNH CÔNG", hue: 146 },
  error: { icon: "警", title: "CÓ LỖI XẢY RA", hue: 350 },
  info: { icon: "任", title: "THÔNG BÁO HỆ THỐNG", hue: 200 },
};

export function SystemToast({ toast }) {
  const { animeTheme: savedTheme } = useSiteConfig();
  const items = Array.isArray(toast?.items) && toast.items.length ? toast.items.slice(-3) : toast ? [toast] : [];
  const hasItems = items.length > 0;
  const stackRef = useRef(null);
  const [topPx, setTopPx] = useState(null);

  // Đặt chồng thông báo NGAY DƯỚI header đang hiển thị (đo động theo chiều
  // cao header: `.edu-admin-bar` khu quản trị, `.gq-top` trang chủ, header
  // trình soạn thảo…) để header không bị che. Không thấy header thì về 18px.
  useLayoutEffect(() => {
    if (!hasItems) return undefined;
    const measure = () => {
      let bottom = 0;
      document.querySelectorAll("header, [role='banner']").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && rect.top <= 1 && rect.bottom > 0) {
          bottom = Math.max(bottom, rect.bottom);
        }
      });
      setTopPx(bottom > 0 ? Math.ceil(bottom) + 12 : 18);
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro) document.querySelectorAll("header, [role='banner']").forEach((node) => ro.observe(node));
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      ro?.disconnect();
    };
  }, [hasItems]);

  if (!hasItems) return null;
  return (
    <div
      ref={stackRef}
      className="edu-system-toast-stack"
      style={topPx == null ? undefined : { "--st-top": `${topPx}px` }}
      aria-live="polite"
    >
      {items.map((item, index) => {
        // Nút "Thử thông báo" gửi kèm bản nháp: xem đúng màu đang chỉnh kể cả
        // chưa lưu/chưa bật, thay vì đọc cấu hình cũ rồi tưởng theme không đổi.
        const animeTheme = item?.animeTheme ? normalizeAnimeTheme(item.animeTheme) : savedTheme;
        const themed = Boolean(item?.animeTheme) || (animeTheme?.enabled && animeTheme?.applyToast);
        const kind = KIND[item.type] || KIND.info;
        const h = kind.hue + (themed ? Number(animeTheme.hue) || 0 : 0);
        const sat = themed ? animeTheme.sat : 1;
        const light = themed ? animeTheme.light : 1;
        const duration = 2.6 * (themed ? animeTheme.speed : 1);
        return (
          <div
            key={item.id || `${index}-${item.message}`}
            role="status"
            className="edu-system-toast"
            style={{ "--st-hue": h, "--st-sat": sat, "--st-light": light, "--st-duration": `${duration}s` }}
          >
            <span className="edu-system-toast-icon" aria-hidden="true">{kind.icon}</span>
            <span>
              <span className="edu-system-toast-title">{kind.title}</span>
              <span className="edu-system-toast-text">{item.message}</span>
            </span>
          </div>
        );
      })}
      <style>{`
        .edu-system-toast-stack {
          position: fixed;
          top: var(--st-top, 18px);
          right: 18px;
          z-index: 120;
          width: min(340px, calc(100vw - 36px));
          display: flex;
          flex-direction: column;
          gap: 8px;
          pointer-events: none;
        }
        .edu-system-toast {
          position: relative;
          width: 100%;
          display: grid;
          grid-template-columns: 38px 1fr;
          gap: 11px;
          align-items: center;
          padding: 12px 14px;
          border-radius: 6px;
          background: linear-gradient(100deg,
            hsl(var(--st-hue) calc(66% * var(--st-sat, 1)) calc(16% * var(--st-light, 1)) / 0.95),
            hsl(var(--st-hue) calc(64% * var(--st-sat, 1)) calc(11% * var(--st-light, 1)) / 0.95));
          border: 1px solid hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(65% * var(--st-light, 1)) / 0.35);
          box-shadow: 0 0 28px hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(65% * var(--st-light, 1)) / 0.18),
            inset 0 0 18px hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(65% * var(--st-light, 1)) / 0.08);
          font-family: 'Be Vietnam Pro', sans-serif;
          overflow: hidden;
          animation: edu-system-toast-slide var(--st-duration, 2.6s) cubic-bezier(.2, 1, .3, 1) both;
        }
        .edu-system-toast::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          height: 2px;
          width: 100%;
          background: linear-gradient(90deg, hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(65% * var(--st-light, 1))), transparent);
          transform-origin: left;
          animation: edu-system-toast-timer var(--st-duration, 2.6s) linear both;
        }
        .edu-system-toast-icon {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border-radius: 5px;
          background: hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(65% * var(--st-light, 1)) / 0.12);
          border: 1px solid hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(65% * var(--st-light, 1)) / 0.35);
          color: hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(86% * var(--st-light, 1)));
          font: 700 15px/1 'Zen Kaku Gothic New', 'Be Vietnam Pro', sans-serif;
        }
        .edu-system-toast-title {
          display: block;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 1.2px;
          color: hsl(var(--st-hue) calc(100% * var(--st-sat, 1)) calc(90% * var(--st-light, 1)));
        }
        .edu-system-toast-text {
          display: block;
          margin-top: 2px;
          font-size: 13px;
          line-height: 1.45;
          color: hsl(var(--st-hue) calc(40% * var(--st-sat, 1)) calc(82% * var(--st-light, 1)));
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
        @media (max-width: 767px) {
          .edu-system-toast-stack {
            top: calc(var(--st-top, 50px) + env(safe-area-inset-top, 0px));
            left: 12px;
            right: 12px;
            width: auto;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .edu-system-toast, .edu-system-toast::after { animation: none; }
        }
      `}</style>
    </div>
  );
}

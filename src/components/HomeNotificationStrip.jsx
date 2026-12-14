import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/* Banner thông báo ngang trên cùng trang chủ, kiểu thanh thông báo
 * GitHub (Nguyên yêu cầu 2026-12-14, thay dải nhỏ dưới header của
 * PR #304): nền tối full-width trên header, chữ thông báo ở giữa +
 * link "Xem chi tiết" + nút X đóng. Vào home có thông báo chưa đọc
 * là hiện luôn; nhiều thông báo lướt x/y gọn trong thanh; X chỉ ẩn
 * trong phiên, "Đã đọc" đánh dấu thật. */
export default function HomeNotificationStrip({ notifications, onOpen, onMarkRead, dismissed, onDismiss }) {
  const [index, setIndex] = useState(0);
  const unread = (notifications || []).filter((n) => !n.read && !dismissed?.has(n.id));
  if (!unread.length) return null;
  const safeIndex = Math.min(index, unread.length - 1);
  const n = unread[safeIndex];
  const move = (delta) => setIndex((safeIndex + delta + unread.length) % unread.length);
  const text = [n.data?.selfPreview ? "(Bản xem trước)" : "", n.title || "Thông báo", n.message || n.body || ""].filter(Boolean).join(" — ");
  return (
    <div
      role="status"
      aria-label={`Thông báo chưa đọc ${safeIndex + 1} trên ${unread.length}`}
      className="relative z-[2] flex w-full items-center justify-center gap-2 bg-slate-900 px-10 py-2.5 text-center text-white sm:px-12"
    >
      {unread.length > 1 && (
        <span className="flex shrink-0 items-center gap-0.5 text-slate-300">
          <button type="button" aria-label="Thông báo trước" onClick={() => move(-1)} className="rounded-full p-0.5 hover:bg-white/10 hover:text-white">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-[11px] font-bold tabular-nums">{safeIndex + 1}/{unread.length}</span>
          <button type="button" aria-label="Thông báo tiếp" onClick={() => move(1)} className="rounded-full p-0.5 hover:bg-white/10 hover:text-white">
            <ChevronRight className="h-4 w-4" />
          </button>
        </span>
      )}
      <p className="min-w-0 text-[13px] font-semibold leading-snug sm:text-sm">
        <span className="break-words">{text}</span>{" "}
        <button
          type="button"
          onClick={() => onOpen(n)}
          className="whitespace-nowrap font-extrabold text-white underline decoration-2 underline-offset-2 hover:text-amber-200"
        >
          Xem chi tiết
        </button>{" "}
        <button
          type="button"
          onClick={() => onMarkRead(n.id)}
          className="whitespace-nowrap text-[12px] font-bold text-slate-300 underline underline-offset-2 hover:text-white"
        >
          Đã đọc
        </button>
      </p>
      <button
        type="button"
        aria-label="Ẩn thông báo này"
        onClick={() => onDismiss(n.id)}
        className="absolute right-2 top-1/2 shrink-0 -translate-y-1/2 rounded-full p-1 text-slate-300 hover:bg-white/10 hover:text-white sm:right-3"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

import { useState } from "react";
import { Bell, ChevronLeft, ChevronRight, X } from "lucide-react";

/* Dải thông báo nhỏ ngay dưới header trang chủ (Nguyên yêu cầu
 * 2026-12-14): vào home là thấy thông báo chưa đọc luôn, không phải
 * bấm chuông/menu/tin nhắn nữa. Nhiều thông báo thì lướt qua lại
 * trong cùng một dải gọn; bấm vào mở đích + đánh dấu đã đọc, nút X
 * chỉ ẩn trong phiên này, nút "Đã đọc" đánh dấu thật. */
export default function HomeNotificationStrip({ notifications, onOpen, onMarkRead, dismissed, onDismiss }) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const unread = (notifications || []).filter((n) => !n.read && !dismissed?.has(n.id));
  if (!unread.length) return null;
  const safeIndex = Math.min(index, unread.length - 1);
  const n = unread[safeIndex];
  const move = (delta) => {
    setExpanded(false);
    setIndex((safeIndex + delta + unread.length) % unread.length);
  };
  return (
    <div
      role="status"
      aria-label={`Thông báo chưa đọc ${safeIndex + 1} trên ${unread.length}`}
      className="mx-auto mt-2 flex w-full max-w-3xl items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/95 px-3 py-2 text-left shadow-sm"
      style={{ maxWidth: "min(48rem, calc(100% - 1rem))" }}
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
        <Bell className="h-4 w-4" aria-hidden="true" />
      </span>
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={() => (expanded ? onOpen(n) : setExpanded(true))}
        title="Bấm để xem chi tiết, bấm nữa để mở"
      >
        <span className="block truncate text-sm font-extrabold text-slate-800">
          {n.title || "Thông báo"}
          {unread.length > 1 ? <span className="ml-2 text-[11px] font-bold text-amber-700">{safeIndex + 1}/{unread.length} chưa đọc</span> : null}
        </span>
        <span className={`block text-xs font-semibold text-slate-500 ${expanded ? "" : "truncate"}`}>
          {n.message || n.body || ""}
        </span>
      </button>
      {unread.length > 1 && (
        <>
          <button type="button" aria-label="Thông báo trước" onClick={() => move(-1)} className="shrink-0 rounded-full p-1 text-slate-500 hover:bg-amber-100">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Thông báo tiếp" onClick={() => move(1)} className="shrink-0 rounded-full p-1 text-slate-500 hover:bg-amber-100">
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => onMarkRead(n.id)}
        className="shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-amber-600"
      >
        Đã đọc
      </button>
      <button type="button" aria-label="Ẩn thông báo này" onClick={() => onDismiss(n.id)} className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-amber-100">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

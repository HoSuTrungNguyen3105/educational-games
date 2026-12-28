import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { notificationService } from "../../services/api.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import { navigate } from "../../lib/router.js";
import { fmtNotifTime, openNotifTarget } from "../../lib/homeUtils.js";

/**
 * Chuông thông báo dùng chung cho header trang con học sinh
 * (Sự kiện/Bài học/AI Gia Sư…): cùng dữ liệu/badge/điều hướng như chuông
 * trang chủ, tự chứa để StudentPageHeader gắn mặc định khi đã đăng nhập.
 */
export default function StudentNotificationBell() {
  const user = useUserAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const rootRef = useRef(null);

  const load = async () => {
    if (!user) return;
    try {
      const list = await notificationService.list();
      setItems(Array.isArray(list) ? list : []);
    } catch { /* giữ danh sách cũ */ }
  };

  useEffect(() => { load(); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  if (!user) return null;
  const unread = items.filter((n) => !n.read).length;

  const openItem = (n) => {
    if (!n.read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      notificationService.markRead(n.id).catch(() => {});
    }
    const opened = openNotifTarget(n, {
      onPath: (dest) => { setOpen(false); navigate(dest); },
      onExternal: () => setOpen(false),
    });
    if (!opened) setSelected(n);
  };

  const markAll = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    try { await notificationService.markAllRead(); } catch { /* giữ nguyên */ }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); load(); }}
        aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Thông báo"
        className="relative grid h-10 w-10 place-items-center rounded-full border border-violet-100 bg-white text-ink shadow-sm transition hover:bg-violet-50"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-extrabold text-white" aria-hidden="true">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Thông báo" className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] rounded-3xl border border-violet-100 bg-white p-3 shadow-2xl">
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="font-display text-base font-bold text-ink">
              Thông báo{unread > 0 ? ` · ${unread} chưa đọc` : ""}
            </span>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-sm font-bold text-violet-600 hover:text-violet-800">
                Đọc hết
              </button>
            )}
          </div>
          {selected ? (
            <div className="px-1 pb-1">
              <p className="font-bold text-ink">{selected.title || "Thông báo"}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{selected.message || selected.body || ""}</p>
              <button type="button" onClick={() => setSelected(null)} className="mt-3 text-sm font-bold text-violet-600">
                ← Danh sách thông báo
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="px-1 py-6 text-center text-sm text-slate-500">Chưa có thông báo nào.</p>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto">
              {items.slice(0, 12).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openItem(n)}
                  className={`flex w-full items-start gap-2 rounded-2xl px-2 py-2 text-left hover:bg-violet-50 ${n.read ? "" : "bg-violet-50/70"}`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-violet-500"}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{n.title || "Thông báo"}</span>
                    {(n.message || n.body) && (
                      <span className="block truncate text-sm text-slate-500">{n.message || n.body}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">{fmtNotifTime(n)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

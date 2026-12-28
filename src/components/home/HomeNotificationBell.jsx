import { Bell } from "lucide-react";

/** Chuông thông báo trên header trang chủ (desktop + mobile dùng chung).
 * Panel danh sách render một lần ở HomeScreen để không trùng panel ẩn. */
export default function HomeNotificationBell({ className, unreadCount, open, onToggle }) {
  return (
    <button
      type="button"
      className={`${className} gq-notif-bell${open ? " gq-notif-bell--on" : ""}`}
      onClick={onToggle}
      aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"}
      aria-expanded={open}
      aria-haspopup="dialog"
      title="Thông báo"
    >
      <Bell className="w-5 h-5" aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="gq-notif-bell__n" aria-hidden="true">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}

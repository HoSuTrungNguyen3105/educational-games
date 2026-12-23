import { fmtNotifTime } from "../../lib/homeUtils.js";

export default function MenuNotifications({ notifications, unreadCount, onOpen, onMarkAll }) {
  return (
    <section className="gq-menu-notifs" aria-label="Thông báo">
      <div className="gq-menu-notifs__head">
        <span className="gq-menu-notifs__t">Thông báo{unreadCount > 0 ? ` · ${unreadCount} chưa đọc` : ""}</span>
        {unreadCount > 0 && (
          <button type="button" className="gq-menu-notifs__all" onClick={onMarkAll}>Đọc hết</button>
        )}
      </div>
      {notifications.length === 0 ? (
        <p className="gq-menu-notifs__empty">Chưa có thông báo nào.</p>
      ) : (
        <div className="gq-menu-notifs__list">
          {notifications.slice(0, 8).map((n) => (
            <button key={n.id} type="button" className={`gq-menu-notif${n.read ? "" : " gq-menu-notif--unread"}`} onClick={() => onOpen(n)}>
              <span className="gq-menu-notif__dot" aria-hidden="true" />
              <span className="gq-menu-notif__txt">
                <span className="gq-menu-notif__title">{n.title || "Thông báo"}</span>
                {(n.message || n.body) && <span className="gq-menu-notif__body">{n.message || n.body}</span>}
              </span>
              <span className="gq-menu-notif__time">{fmtNotifTime(n)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

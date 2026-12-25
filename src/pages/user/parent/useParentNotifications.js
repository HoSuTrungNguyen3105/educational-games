import { useCallback, useEffect, useState } from "react";
import { notificationService } from "../../../services/api.js";
import { normalizeNotifDest } from "../../../components/HomeNotificationStrip.jsx";
import { navigate } from "../../../lib/router.js";

/** Thông báo của khung phụ huynh: số chưa đọc cho sidebar + banner trên cùng
 *  (phụ huynh vào home bị chuyển #/parent nên banner hiện tại đây). */
export function useParentNotifications(section) {
  const [bannerNotifs, setBannerNotifs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let alive = true;
    notificationService.unreadCount()
      .then((r) => { if (alive) setUnreadCount(Number(r?.count ?? r?.unread ?? r ?? 0) || 0); })
      .catch(() => {});
    return () => { alive = false; };
  }, [section]);

  useEffect(() => {
    let alive = true;
    notificationService.listBanner()
      .then((items) => { if (alive) setBannerNotifs(Array.isArray(items) ? items : []); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  function openBannerNotif(n) {
    const dest = normalizeNotifDest(n?.data?.link || n?.link);
    if (!dest) return;
    if (/^https?:\/\//.test(dest)) window.open(dest, "_blank", "noopener");
    else navigate(dest);
  }

  const markAllBanner = useCallback(async () => {
    try {
      await notificationService.markAllBannerRead();
      setBannerNotifs((prev) => prev.map((x) => ({ ...x, read: true })));
    } catch { /* giữ nguyên */ }
  }, []);

  return { bannerNotifs, unreadCount, openBannerNotif, markAllBanner };
}

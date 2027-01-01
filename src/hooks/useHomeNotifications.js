import { useEffect, useState } from "react";
import { notificationService } from "../services/api.js";
import { socket } from "../socket/socket.js";
import { SOCKET_EVENTS } from "../socket/socket.events.js";
import useForegroundPush from "./useForegroundPush.js";

export default function useHomeNotifications(userAuth) {
  const [notifications, setNotifications] = useState([]);
  // Banner trên cùng CHỈ thông báo Trung tâm admin gửi (toàn web/lớp/cá
  // nhân) — tách khỏi danh sách chung của chuông (kết bạn/mời chơi/tin nhắn).
  const [bannerNotifications, setBannerNotifications] = useState([]);

  const loadNotifications = async () => {
    if (!userAuth?.user) return;
    try {
      // Tối ưu home: một API duy nhất, banner lọc từ cùng danh sách
      // theo đúng dấu nguồn admin-broadcast (không gọi ?source=broadcast nữa).
      const all = await notificationService.list();
      const list = Array.isArray(all) ? all : [];
      setNotifications(list);
      setBannerNotifications(list.filter((n) =>
        n?.source === "admin-broadcast" || n?.data?.source === "admin-broadcast"
        || n?.type === "BROADCAST" || n?.data?.selfPreview
        || ["class-students","class-parents","all-students","all-parents","all-teachers","everyone","user"].includes(n?.data?.audience)));
    } catch { /* ignore */ }
  };

  // Vào home là tải thông báo ngay để dải dưới header hiện lập tức,
  // không chờ /api/home xong hay bấm menu/chuông (Nguyên 2026-12-14).
  useEffect(() => { if (userAuth?.user) loadNotifications(); }, [userAuth?.user?.id]);

  // Refresh notifications when receiving game invite or any new notification via socket (realtime)
  useEffect(() => {
    if (!userAuth?.user) return;
    const onInvite = () => loadNotifications();
    const onNotificationNew = () => loadNotifications();
    socket.on(SOCKET_EVENTS.GAME_INVITE_RECEIVED, onInvite);
    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
    return () => {
      socket.off(SOCKET_EVENTS.GAME_INVITE_RECEIVED, onInvite);
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
    };
  }, [userAuth?.user]);

  useForegroundPush(userAuth, setNotifications);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationService.markRead(id);
      loadNotifications();
    } catch { /* ignore */ }
  };

  const markRead = (n) => {
    if (n.read) return;
    setNotifications((prev) => (prev || []).map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    notificationService.markRead(n.id).catch(() => {});
  };

  const markAllRead = async () => {
    setNotifications((prev) => (prev || []).map((x) => ({ ...x, read: true })));
    try { await notificationService.markAllRead(); } catch { /* giữ nguyên */ }
  };

  const markAllBannerRead = async () => {
    try {
      await notificationService.markAllBannerRead();
      setBannerNotifications((prev) => (prev || []).map((x) => ({ ...x, read: true })));
    } catch { /* giữ nguyên */ }
  };

  return {
    notifications, setNotifications, bannerNotifications, setBannerNotifications,
    unreadCount: notifications.filter((n) => !n.read).length,
    loadNotifications, handleMarkAsRead, markRead, markAllRead, markAllBannerRead,
  };
}

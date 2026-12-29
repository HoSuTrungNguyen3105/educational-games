import { create } from "zustand";

/* Toast toàn app nằm ở store riêng thay vì state trong App: trước đây
 * useToast giữ items trong App nên mỗi thông báo làm App và trang đang mở
 * render lại. Nay chỉ nơi thật sự hiện toast (RouteShell, StudentApp,
 * TeacherApp) mới subscribe items; showToast ổn định nên truyền xuống
 * làm prop không gây render lại. Hành vi giữ nguyên như useToast cũ:
 * tối đa 3 thông báo xếp chồng, mỗi thẻ tự ẩn sau 2,6 giây. */
export const useToastStore = create((set, get) => ({
  items: [],
  showToast: (message, type = "info", options = {}) => {
    const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, message, type, ...options };
    const prev = get().items;
    for (const dropped of prev.slice(0, Math.max(0, prev.length + 1 - 3))) {
      window.clearTimeout(dropped._timer);
    }
    set({ items: [...prev, item].slice(-3) });
    item._timer = window.setTimeout(() => {
      set({ items: get().items.filter((toast) => toast.id !== item.id) });
    }, 2600);
  },
}));

/* Dạng toast mà SystemToast/Toast đang nhận: thẻ mới nhất kèm mảng items. */
export function toastFromItems(items) {
  const latest = items[items.length - 1] || null;
  return latest ? { ...latest, items } : null;
}

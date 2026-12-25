import { LogOut } from "lucide-react";
import { ThemeToggle } from "../../../components/ui";
import { HomeNotificationTicker } from "../../../components/HomeNotificationStrip.jsx";

// Thanh trên cùng khung phụ huynh (kiểu admin) + ticker thông báo bên trong.
export default function ParentHeader({
  user,
  bannerNotifs,
  onOpenNotif,
  onMarkAllNotif,
  onLogout,
}) {
  return (
    <header className="edu-admin-bar">
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span className="font-semibold whitespace-nowrap">EduPlay</span>
        <span className="hidden sm:inline text-[#a7aaad] text-xs">Phụ huynh</span>
      </div>
      <HomeNotificationTicker
        notifications={bannerNotifs}
        onOpen={onOpenNotif}
        onMarkAll={onMarkAllNotif}
      />
      <div className="ml-auto flex items-center gap-0.5 sm:gap-1 min-w-0 shrink-0">
        <span className="hidden lg:inline text-[#a7aaad] px-1">|</span>
        <span className="hidden lg:inline edu-bar-user">
          Xin chào, <b>{user?.name || "bạn"}</b>
        </span>
        <ThemeToggle className="edu-bar-btn" />
        <button onClick={onLogout} title="Đăng xuất" className="edu-bar-btn">
          <LogOut />
          <span className="hidden md:inline">Đăng xuất</span>
        </button>
      </div>
    </header>
  );
}

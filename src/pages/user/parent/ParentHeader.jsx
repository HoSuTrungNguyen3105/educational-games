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
      <div className="edu-flex edu-items-center edu-gap-2 edu-min-w-0-179d12 edu-shrink-0">
        <span className="edu-font-semibold edu-whitespace-nowrap">EduPlay</span>
        <span className="edu-hidden edu-sm-inline edu-text-a7aaad edu-text-xs">Phụ huynh</span>
      </div>
      <HomeNotificationTicker
        notifications={bannerNotifs}
        onOpen={onOpenNotif}
        onMarkAll={onMarkAllNotif}
      />
      <div className="edu-ml-auto edu-flex edu-items-center edu-gap-0-5 edu-sm-gap-1 edu-min-w-0-179d12 edu-shrink-0">
        <span className="edu-hidden edu-lg-inline edu-text-a7aaad edu-px-1">|</span>
        <span className="edu-hidden edu-lg-inline edu-bar-user">
          Xin chào, <b>{user?.name || "bạn"}</b>
        </span>
        <ThemeToggle className="edu-bar-btn" />
        <button onClick={onLogout} title="Đăng xuất" className="edu-bar-btn">
          <LogOut />
          <span className="edu-hidden edu-md-inline">Đăng xuất</span>
        </button>
      </div>
    </header>
  );
}

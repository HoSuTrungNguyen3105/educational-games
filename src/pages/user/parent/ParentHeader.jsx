import { LogOut } from "lucide-react";
import { ThemeToggle, Button } from "../../../components/ui";
import { HomeNotificationTicker } from "../../../components/HomeNotificationStrip.jsx";
import { SidebarHeaderToggle } from "../../teacher/DashboardSidebar.jsx";

// Thanh trên cùng khung phụ huynh (kiểu admin) + ticker thông báo bên trong.
export default function ParentHeader({
  user,
  bannerNotifs,
  onOpenNotif,
  onMarkAllNotif,
  onLogout,
  mini = false,
  onToggleMini,
}) {
  return (
    <header className="edu-admin-bar">
      <div className="parent-header__layout admin-flex-row admin-min-width-zero">
        <span className="parent-header__text">EduPlay</span>
        <span className="parent-header__text--2">Phụ huynh</span>
        <SidebarHeaderToggle mini={mini} onToggle={onToggleMini} />
      </div>
      <HomeNotificationTicker
        notifications={bannerNotifs}
        onOpen={onOpenNotif}
        onMarkAll={onMarkAllNotif}
      />
      <div className="parent-header__layout--2 admin-flex-row admin-min-width-zero">
        <span className="parent-header__text--3">|</span>
        <span className="parent-header__text--4 edu-bar-user">
          Xin chào, <b>{user?.name || "bạn"}</b>
        </span>
        <ThemeToggle className="edu-bar-btn" />
        <Button onClick={onLogout} title="Đăng xuất" className="edu-bar-btn">
          <LogOut />
          <span className="parent-header__text--5">Đăng xuất</span>
        </Button>
      </div>
    </header>
  );
}

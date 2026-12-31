import { useCallback, useEffect, useMemo } from "react";
import { Users } from "lucide-react";
import { Loader, EmptyState, ErrorState, Button } from "../../components/ui";
import { navigate } from "../../lib/router.js";
import { ParentHome } from "./ParentPage.jsx";
import DashboardSidebar, { useSidebarMini } from "../teacher/DashboardSidebar.jsx";
import { PARENT_SECTIONS, PARENT_MOBILE_MAIN } from "../../lib/parentSidebarMenu.js";
import { SECTIONS } from "./parent/parentSections.js";
import { btnPrimary } from "./parent/parentStyles.js";
import { useParentChildren } from "./parent/useParentChildren.js";
import { useParentNotifications } from "./parent/useParentNotifications.js";
import ParentHeader from "./parent/ParentHeader.jsx";
import ChildScopeBar from "./parent/ChildScopeBar.jsx";
import OverviewSection from "./parent/OverviewSection.jsx";
import WeeklyReportSection from "./parent/WeeklyReportSection.jsx";
import ControlsSection from "./parent/ControlsSection.jsx";
import HeatmapSection from "./parent/HeatmapSection.jsx";
import ScheduleSection from "./parent/ScheduleSection.jsx";
import AssignmentsSection from "./parent/AssignmentsSection.jsx";
import DailyTasksSection from "./parent/DailyTasksSection.jsx";
import EnglishB1Section from "./parent/EnglishB1Section.jsx";
import AttendanceSection from "./parent/AttendanceSection.jsx";
import LeaveSection from "./parent/LeaveSection.jsx";
import CommentsSection from "./parent/CommentsSection.jsx";
import MessagesSection from "./parent/MessagesSection.jsx";
import GoalsSection from "./parent/GoalsSection.jsx";
import LoginHistorySection from "./parent/LoginHistorySection.jsx";
import NotificationsSection from "./parent/NotificationsSection.jsx";
import PlayTogetherSection from "./parent/PlayTogetherSection.jsx";
import SettingsSection from "./parent/SettingsSection.jsx";
import ParentTodaySection from "./parent/ParentTodaySection.jsx";
import ClassOpsPage from "../teacher/ClassOpsPage.jsx";
import { hubService } from "../../services/api.js";

// Trang phụ huynh style admin (Nguyên giao 2026-12-11): khung quản trị
// (thanh trên tối + sidebar tối + nội dung xám, dùng chung class .edu-admin*
// của TeacherLayout). Các mục được tách riêng trong ./parent/ — file này chỉ
// còn phần khung, chọn con và điều hướng mục.
export default function ParentDashboard({ user, section, onLogout, showToast }) {
  const active = SECTIONS.some((s) => s.id === String(section || "").split("/")[0]) ? String(section).split("/")[0] : "overview";
  const go = useCallback((id) => navigate(id === "overview" ? "/parent" : `/parent/${id}`), []);
  const { bannerNotifs, unreadCount, openBannerNotif, markAllBanner } = useParentNotifications(section);
  const { children, child, childrenLoading, childrenError, loadChildren, pickChild } = useParentChildren(active);
  const activeMeta = SECTIONS.find((s) => s.id === active);
  const [mini, toggleMini] = useSidebarMini();
  // PH7: cỡ chữ riêng từng phụ huynh, mặc định lớn (1.15) từ server.
  useEffect(() => {
    hubService.parentPrefs().then((r) => {
      document.documentElement.style.setProperty("--parent-font-scale", r?.prefs?.fontScale || 1.15);
    }).catch(() => document.documentElement.style.setProperty("--parent-font-scale", 1.15));
  }, []);

  // JSON menu phụ huynh (/parent/...) truyền vào DashboardSidebar; gắn thêm
  // huy hiệu số thông báo chưa đọc cho mục "Thông báo".
  const sidebarSections = useMemo(() => PARENT_SECTIONS.map((group) => ({
    ...group,
    items: group.items.map((item) => (
      item.id === "notifications" ? { ...item, badge: unreadCount } : item
    )),
  })), [unreadCount]);

  const noChildYet = (
    <EmptyState
      icon={<Users className="parent-dashboard__empty-state" />}
      title="Chưa liên kết với con nào"
      subtitle="Liên kết với con bằng mã 6 số ở mục Quản lí con để xem dữ liệu học tập của con tại đây."
    />
  );

  return (
    <div className="parent-dashboard__layout admin-flex-row edu-admin edu-parent-shell">
      <ParentHeader
        user={user}
        bannerNotifs={bannerNotifs}
        onOpenNotif={openBannerNotif}
        onMarkAllNotif={markAllBanner}
        onLogout={onLogout}
        mini={mini}
        onToggleMini={toggleMini}
      />

      <div className="edu-admin-body">
        <DashboardSidebar
          screen={active}
          user={user}
          onLogout={onLogout}
          sections={sidebarSections}
          mobileMain={PARENT_MOBILE_MAIN}
          profile={null}
          title="Quản lí phụ huynh"
          searchPlaceholder="Tìm mục phụ huynh…"
          homeItem={null}
          mini={mini}
        />

        <main className="edu-admin-content">
          {section === "images" && (
            <p className="parent-dashboard__badge admin-bg-surface admin-accent-surface">
              Mục Thư viện ảnh đã được bỏ khỏi khu phụ huynh. Bố/mẹ đang xem Tổng quan của con.
            </p>
          )}
          {activeMeta?.childScoped && (
            <ChildScopeBar children={children} child={child} onPick={pickChild} />
          )}

          {active === "children" && (
            <ParentHome user={user} showToast={showToast} onLogout={onLogout} embedded />
          )}
          {active === "notifications" && <NotificationsSection showToast={showToast} />}
          {active === "play" && <PlayTogetherSection user={user} showToast={showToast} />}
          {active === "settings" && <SettingsSection user={user} showToast={showToast} />}
          {active === "today" && <ParentTodaySection showToast={showToast} onPickChild={pickChild} />}

          {activeMeta?.childScoped && (
            childrenLoading ? (
              <div className="parent-dashboard__layout--2 admin-flex-row"><Loader label="Đang tải danh sách con..." /></div>
            ) : childrenError ? (
              <ErrorState title="Không tải được danh sách con" subtitle={childrenError} onRetry={loadChildren} />
            ) : !child ? (
              <div className="parent-dashboard__block">
                {noChildYet}
                <div className="parent-dashboard__layout--3 admin-flex-row">
                  <Button onClick={() => go("children")} className={btnPrimary}>Tới mục Quản lí con</Button>
                </div>
              </div>
            ) : (
              <>
                {active === "overview" && <OverviewSection child={child} showToast={showToast} go={go} />}
                {active === "weekly-report" && <WeeklyReportSection child={child} />}
                {active === "controls" && <ControlsSection child={child} showToast={showToast} />}
                {active === "heatmap" && <HeatmapSection child={child} />}
                {active === "schedule" && <ScheduleSection child={child} showToast={showToast} />}
                {active === "assignments" && <AssignmentsSection child={child} showToast={showToast} />}
                {active === "daily-tasks" && <DailyTasksSection child={child} showToast={showToast} />}
                {active === "english-b1" && <EnglishB1Section child={child} />}
                {active === "attendance" && <AttendanceSection child={child} />}
                {active === "leave" && <LeaveSection child={child} showToast={showToast} />}
                {active === "comments" && <CommentsSection child={child} />}
                {active === "messages" && <MessagesSection child={child} showToast={showToast} />}
                {active === "goals" && <GoalsSection child={child} showToast={showToast} />}
                {active === "class-ops" && <ClassOpsPage parentChild={child} showToast={showToast} />}
                {active === "login-history" && <LoginHistorySection child={child} showToast={showToast} />}
              </>
            )
          )}
        </main>
      </div>
    </div>
  );
}

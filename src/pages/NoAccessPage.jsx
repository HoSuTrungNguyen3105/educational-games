import { ShieldAlert, Home, LayoutDashboard, LogOut, Users } from "lucide-react";
import { PrimaryButton, GhostButton } from "../components/ui";
import { navigate } from "../lib/router.js";
import { getRoleLabel } from "../config/roles.js";

/**
 * Trang "Không có quyền vào trang này" — hiện khi tài khoản đã đăng nhập
 * nhưng không đủ quyền mở khu quản trị (học sinh/phụ huynh mở link
 * #/dashboard/...) hoặc một trang admin cụ thể (giáo viên thiếu quyền
 * menu tương ứng). Trước đây trường hợp đầu âm thầm render trang chủ
 * trong khi URL vẫn là dashboard nên người dùng không hiểu chuyện gì,
 * trường hợp sau render trang rồi API mới báo lỗi bên trong.
 * Backend vẫn chặn thật bằng 403 — đây là guard trải nghiệm phía client.
 *
 * Props:
 *  - user: tài khoản hiện tại (để nêu vai trò + nút về đúng cổng)
 *  - pageLabel / permission: tên trang + quyền còn thiếu (nếu biết)
 *  - inDashboard: đang ở trong TeacherLayout (đã vào được dashboard,
 *    chỉ thiếu quyền trang này) → nút chính về Dashboard
 *  - onLogoutAdmin: đăng xuất rồi về cổng đăng nhập quản trị
 */
export default function NoAccessPage({ user, pageLabel, permission, inDashboard = false, onLogoutAdmin }) {
  const role = user?.role;
  const homeTarget = role === "parent"
    ? { route: "/parent", label: "Về Góc phụ huynh", Icon: Users }
    : { route: "/", label: "Về trang chủ", Icon: Home };

  return (
    <div className="no-access__layout admin-flex-row">
      <div className="no-access__layout--2 admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
        <ShieldAlert className="no-access__shield-alert" />
      </div>
      <h1 className="no-access__title">Không có quyền vào trang này</h1>
      <p className="no-access__text admin-muted-text">
        {pageLabel
          ? <>Trang <strong className="no-access__emphasis">{pageLabel}</strong> cần quyền mà tài khoản của bạn chưa được cấp.</>
          : <>Khu quản trị chỉ dành cho quản trị viên và giáo viên.</>}
        {role && <> Bạn đang đăng nhập với vai trò <strong className="no-access__emphasis">{getRoleLabel(role)}</strong>.</>}
        {permission && <> Quyền cần có: <code className="no-access__panel admin-bg-surface admin-accent-surface">{permission}</code>.</>}
        {" "}Hãy nhờ quản trị viên cấp quyền ở trang Quyền hạn / Vai trò nếu bạn cần vào trang này.
      </p>
      <div className="no-access__layout--3 admin-flex-row">
        {inDashboard ? (
          <>
            <PrimaryButton onClick={() => navigate("/dashboard")}>
              <LayoutDashboard className="no-access__layout-dashboard" /> Về Dashboard
            </PrimaryButton>
            <GhostButton onClick={() => navigate("/")}>
              <Home className="no-access__home" /> Về trang chủ
            </GhostButton>
          </>
        ) : (
          <>
            <PrimaryButton onClick={() => navigate(homeTarget.route)}>
              <homeTarget.Icon className="no-access__block" /> {homeTarget.label}
            </PrimaryButton>
            {onLogoutAdmin && (
              <GhostButton onClick={onLogoutAdmin}>
                <LogOut className="no-access__log-out" /> Đăng xuất để đăng nhập quản trị
              </GhostButton>
            )}
          </>
        )}
      </div>
    </div>
  );
}

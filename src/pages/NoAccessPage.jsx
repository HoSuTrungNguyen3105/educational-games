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
    <div className="edu-flex edu-min-h-70vh edu-flex-col edu-items-center edu-justify-center edu-px-4 edu-py-16 edu-text-center">
      <div className="edu-mb-5 edu-flex edu-h-20 edu-w-20 edu-items-center edu-justify-center edu-rounded-full edu-bg-rose-100">
        <ShieldAlert className="edu-h-10 edu-w-10 edu-text-rose-500" />
      </div>
      <h1 className="edu-font-display edu-mb-2 edu-text-2xl edu-text-ink">Không có quyền vào trang này</h1>
      <p className="edu-mb-6 edu-max-w-md edu-text-sm edu-text-8a7c63">
        {pageLabel
          ? <>Trang <strong className="edu-text-ink">{pageLabel}</strong> cần quyền mà tài khoản của bạn chưa được cấp.</>
          : <>Khu quản trị chỉ dành cho quản trị viên và giáo viên.</>}
        {role && <> Bạn đang đăng nhập với vai trò <strong className="edu-text-ink">{getRoleLabel(role)}</strong>.</>}
        {permission && <> Quyền cần có: <code className="edu-rounded edu-bg-black-5 edu-px-1-5 edu-py-0-5 edu-font-mono edu-text-xs edu-text-ink">{permission}</code>.</>}
        {" "}Hãy nhờ quản trị viên cấp quyền ở trang Quyền hạn / Vai trò nếu bạn cần vào trang này.
      </p>
      <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-center edu-gap-3">
        {inDashboard ? (
          <>
            <PrimaryButton onClick={() => navigate("/dashboard")}>
              <LayoutDashboard className="edu-mr-1-5 edu-h-4 edu-w-4" /> Về Dashboard
            </PrimaryButton>
            <GhostButton onClick={() => navigate("/")}>
              <Home className="edu-mr-1-5 edu-h-4 edu-w-4" /> Về trang chủ
            </GhostButton>
          </>
        ) : (
          <>
            <PrimaryButton onClick={() => navigate(homeTarget.route)}>
              <homeTarget.Icon className="edu-mr-1-5 edu-h-4 edu-w-4" /> {homeTarget.label}
            </PrimaryButton>
            {onLogoutAdmin && (
              <GhostButton onClick={onLogoutAdmin}>
                <LogOut className="edu-mr-1-5 edu-h-4 edu-w-4" /> Đăng xuất để đăng nhập quản trị
              </GhostButton>
            )}
          </>
        )}
      </div>
    </div>
  );
}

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
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-rose-100">
        <ShieldAlert className="h-10 w-10 text-rose-500" />
      </div>
      <h1 className="font-display mb-2 text-2xl text-ink">Không có quyền vào trang này</h1>
      <p className="mb-6 max-w-md text-sm text-[#8A7C63]">
        {pageLabel
          ? <>Trang <strong className="text-ink">{pageLabel}</strong> cần quyền mà tài khoản của bạn chưa được cấp.</>
          : <>Khu quản trị chỉ dành cho quản trị viên và giáo viên.</>}
        {role && <> Bạn đang đăng nhập với vai trò <strong className="text-ink">{getRoleLabel(role)}</strong>.</>}
        {permission && <> Quyền cần có: <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs text-ink">{permission}</code>.</>}
        {" "}Hãy nhờ quản trị viên cấp quyền ở trang Quyền hạn / Vai trò nếu bạn cần vào trang này.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {inDashboard ? (
          <>
            <PrimaryButton onClick={() => navigate("/dashboard")}>
              <LayoutDashboard className="mr-1.5 h-4 w-4" /> Về Dashboard
            </PrimaryButton>
            <GhostButton onClick={() => navigate("/")}>
              <Home className="mr-1.5 h-4 w-4" /> Về trang chủ
            </GhostButton>
          </>
        ) : (
          <>
            <PrimaryButton onClick={() => navigate(homeTarget.route)}>
              <homeTarget.Icon className="mr-1.5 h-4 w-4" /> {homeTarget.label}
            </PrimaryButton>
            {onLogoutAdmin && (
              <GhostButton onClick={onLogoutAdmin}>
                <LogOut className="mr-1.5 h-4 w-4" /> Đăng xuất để đăng nhập quản trị
              </GhostButton>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import { ArrowLeft } from "lucide-react";
import { navigate } from "../../lib/router.js";
import StudentNotificationBell from "./StudentNotificationBell.jsx";

/**
 * Chuẩn đầu trang học sinh, lấy trang /daily-tasks làm mẫu:
 * nút quay về tròn 40px bên trái, tiêu đề font-display 24px mobile /
 * 30px từ sm, mô tả 14px màu #8A7C63, khoảng dưới header 20px.
 * Mọi trang học sinh dùng component này thay vì tự dựng header riêng.
 */
export default function StudentPageHeader({
  title,
  subtitle,
  onBack,
  backLabel = "Về trang chủ",
  showBack = true,
  actions,
  showBell = true,
  className = "",
  tone = "light",
}) {
  const dark = tone === "dark";
  return (
    <header className={`flex items-center gap-3 mb-5 ${className}`}>
      {showBack && (
        <button
          type="button"
          onClick={onBack || (() => navigate("/"))}
          aria-label={backLabel}
          className="w-10 h-10 shrink-0 rounded-full bg-white border border-violet-100 text-ink flex items-center justify-center shadow-sm hover:bg-violet-50 transition"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className={`font-display text-2xl sm:text-3xl truncate ${dark ? "text-white" : "text-ink"}`}>{title}</h1>
        {subtitle ? (
          <p className={`text-sm truncate ${dark ? "text-white/70" : "text-[#8A7C63]"}`}>{subtitle}</p>
        ) : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {actions}
        {showBell ? <StudentNotificationBell /> : null}
      </div>
    </header>
  );
}

/**
 * Khung nội dung chuẩn /daily-tasks: px-4 mobile, py-5 mobile.
 * widthClass cho phép trang rộng (Lịch học, Bài học) giữ bề ngang desktop,
 * nhưng padding mobile vẫn đồng bộ. embedded = nhúng trong trang Bé,
 * không thêm padding/max-width chồng lên khung cha.
 */
export function StudentPageLayout({ children, embedded = false, widthClass = "max-w-4xl", className = "" }) {
  if (embedded) return <div className={`w-full ${className}`}>{children}</div>;
  return (
    <div className={`flex-1 w-full ${widthClass} mx-auto px-4 sm:px-6 py-5 sm:py-8 ${className}`}>
      {children}
    </div>
  );
}

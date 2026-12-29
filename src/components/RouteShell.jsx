import { navigate } from "../lib/router.js";
import { Toast } from "../components/ui";
import { useToastStore, toastFromItems } from "../stores/toast.store.js";

/**
 * Layout wrapper cho các user-facing screens.
 * - Nút "← Về trang chủ" ở trên cùng
 * - Toast notification: tự lấy từ toast store (App không còn giữ state
 *   toast nên không render lại cả trang khi có thông báo); prop `toast`
 *   vẫn nhận được nếu nơi gọi muốn tự cấp.
 */
export default function RouteShell({ children, toast, showBack = true, fullHeight = false }) {
  const items = useToastStore((s) => s.items);
  return (
    <>
      <div className={`${fullHeight ? "h-screen" : "min-h-screen"} bg-paper flex flex-col ${fullHeight ? "overflow-hidden" : ""}`}>
        {showBack && (
          <div className="flex items-center px-5 md:px-8 py-4 shrink-0">
            <button
              onClick={() => navigate("/")}
              className="text-sm text-[#8A7C63] hover:text-ink"
            >
              ← Về trang chủ
            </button>
          </div>
        )}
        <div className={`${fullHeight ? "h-0 flex-1 min-h-0" : "flex-1"} flex flex-col`}>
          {children}
        </div>
      </div>
      <Toast toast={toast ?? toastFromItems(items)} />
    </>
  );
}

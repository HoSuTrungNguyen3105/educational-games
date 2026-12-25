import { useState } from "react";
import { LogOut } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import { formatDateTimeVN } from "../../../lib/formatVi.js";

export default function LoginHistorySection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childLoginHistory(id));
  const [busy, setBusy] = useState(false);
  async function revoke() {
    setBusy(true);
    try {
      await parentApi.revokeChildSessions(child.id);
      showToast?.(`Đã đăng xuất ${child.name} khỏi mọi thiết bị`, "success");
    } catch (err) {
      showToast?.(err.message || "Đăng xuất từ xa thất bại", "error");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold text-[#1E293B]">Lịch sử đăng nhập của con</h1>
        <button onClick={revoke} disabled={busy}
          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 disabled:opacity-50">
          <LogOut className="w-4 h-4" /> {busy ? "Đang xử lý..." : "Đăng xuất mọi thiết bị"}
        </button>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có lịch sử đăng nhập" subtitle="Từ lần đăng nhập tiếp theo, thời gian và thiết bị của con sẽ hiện ở đây." />
          ) : (
            <div className="divide-y divide-slate-100">
              {data.map((r, i) => (
                <div key={r.id || i} className="py-2.5">
                  <p className="font-semibold text-sm text-[#1E293B]">{formatDateTimeVN(r.at)}</p>
                  <p className="text-xs text-slate-400 truncate">{r.ua || "Thiết bị không rõ"}{r.ip ? ` · IP ${r.ip}` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

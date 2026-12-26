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
    <div className="edu-space-y-4 edu-max-w-3xl">
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Lịch sử đăng nhập của con</h1>
        <button onClick={revoke} disabled={busy}
          className="edu-ml-auto edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-full edu-bg-red-50 edu-text-red-600 edu-text-sm edu-font-bold edu-hover-bg-red-100 edu-disabled-opacity-50">
          <LogOut className="edu-w-4 edu-h-4" /> {busy ? "Đang xử lý..." : "Đăng xuất mọi thiết bị"}
        </button>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} edu-p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có lịch sử đăng nhập" subtitle="Từ lần đăng nhập tiếp theo, thời gian và thiết bị của con sẽ hiện ở đây." />
          ) : (
            <div className="edu-divide-y edu-divide-slate-100">
              {data.map((r, i) => (
                <div key={r.id || i} className="edu-py-2-5">
                  <p className="edu-font-semibold edu-text-sm edu-text-1e293b">{formatDateTimeVN(r.at)}</p>
                  <p className="edu-text-xs edu-text-slate-400 edu-truncate">{r.ua || "Thiết bị không rõ"}{r.ip ? ` · IP ${r.ip}` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

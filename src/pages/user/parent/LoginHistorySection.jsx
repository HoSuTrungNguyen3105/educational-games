import { useState } from "react";
import { LogOut } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState, Button } from "../../../components/ui";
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
    <div className="login-history-section__block">
      <div className="login-history-section__layout admin-flex-row">
        <h1 className="login-history-section__title">Lịch sử đăng nhập của con</h1>
        <Button onClick={revoke} disabled={busy}
          className="login-history-section__button admin-bg-surface admin-accent-surface admin-pill">
          <LogOut className="login-history-section__log-out" /> {busy ? "Đang xử lý..." : "Đăng xuất mọi thiết bị"}
        </Button>
      </div>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} login-history-section__block--2`}>
          {!data?.length ? (
            <EmptyState title="Chưa có lịch sử đăng nhập" subtitle="Từ lần đăng nhập tiếp theo, thời gian và thiết bị của con sẽ hiện ở đây." />
          ) : (
            <div className="login-history-section__block--3">
              {data.map((r, i) => (
                <div key={r.id || i} className="login-history-section__block--4">
                  <p className="login-history-section__text">{formatDateTimeVN(r.at)}</p>
                  <p className="login-history-section__text--2">{r.ua || "Thiết bị không rõ"}{r.ip ? ` · IP ${r.ip}` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

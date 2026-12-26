import { useEffect, useState } from "react";
import { parentApi } from "../../../services/parentApi.js";
import { cardCls } from "./parentStyles.js";

/** Công tắc nhận báo cáo tuần tự động (thông báo + email mỗi thứ Hai). */
export default function WeeklyReportToggle() {
  const [pref, setPref] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    parentApi.weeklyReportPreference()
      .then((p) => { if (alive) setPref(p); })
      .catch(() => { if (alive) setPref({ enabled: true, email: null }); });
    return () => { alive = false; };
  }, []);
  const toggle = async () => {
    if (!pref || busy) return;
    setBusy(true);
    try {
      setPref(await parentApi.setWeeklyReportPreference(!pref.enabled));
    } catch { /* giữ nguyên trạng thái cũ */ } finally {
      setBusy(false);
    }
  };
  if (!pref) return null;
  return (
    <div className={`${cardCls} edu-flex edu-flex-wrap edu-items-center edu-gap-3 edu-p-4`}>
      <div className="edu-min-w-0-179d12 edu-flex-1">
        <p className="edu-font-bold edu-text-1e293b">Nhận báo cáo tuần tự động</p>
        <p className="edu-text-xs edu-text-64748b">
          Mỗi thứ Hai, EduPlay gửi tóm tắt tuần của con qua thông báo
          {pref.email ? ` và email ${pref.email}` : " (thêm email ở Cài đặt tài khoản để nhận qua email)"}.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={pref.enabled}
        aria-label="Nhận báo cáo tuần tự động"
        disabled={busy}
        onClick={toggle}
        className={`edu-relative edu-h-7 edu-w-12 edu-shrink-0 edu-rounded-full edu-transition edu-disabled-opacity-50 ${pref.enabled ? "edu-bg-3b82f6" : "edu-bg-slate-300"}`}
      >
        <span className={`edu-absolute edu-top-0-5 edu-h-6 edu-w-6 edu-rounded-full edu-bg-white edu-shadow edu-transition-all ${pref.enabled ? "edu-left-22px" : "edu-left-0-5"}`} />
      </button>
      <span className="edu-text-sm edu-font-bold edu-text-1e293b">{pref.enabled ? "Đang bật" : "Đã tắt"}</span>
    </div>
  );
}

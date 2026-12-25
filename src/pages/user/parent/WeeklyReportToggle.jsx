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
    <div className={`${cardCls} flex flex-wrap items-center gap-3 p-4`}>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-[#1E293B]">Nhận báo cáo tuần tự động</p>
        <p className="text-xs text-[#64748B]">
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
        className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${pref.enabled ? "bg-[#3B82F6]" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${pref.enabled ? "left-[22px]" : "left-0.5"}`} />
      </button>
      <span className="text-sm font-bold text-[#1E293B]">{pref.enabled ? "Đang bật" : "Đã tắt"}</span>
    </div>
  );
}

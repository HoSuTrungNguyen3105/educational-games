import { useEffect, useState } from "react";
import { parentApi } from "../../../services/parentApi.js";
import { cardCls } from "./parentStyles.js";

import { Button } from "../../../components/ui";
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
    <div className={`${cardCls} weekly-report-toggle__layout admin-flex-row`}>
      <div className="weekly-report-toggle__block admin-flex-grow admin-min-width-zero">
        <p className="weekly-report-toggle__text">Nhận báo cáo tuần tự động</p>
        <p className="weekly-report-toggle__text--2">
          Mỗi thứ Hai, EduPlay gửi tóm tắt tuần của con qua thông báo
          {pref.email ? ` và email ${pref.email}` : " (thêm email ở Cài đặt tài khoản để nhận qua email)"}.
        </p>
      </div>
      <Button
        type="button"
        role="switch"
        aria-checked={pref.enabled}
        aria-label="Nhận báo cáo tuần tự động"
        disabled={busy}
        onClick={toggle}
        className={`weekly-report-toggle__button admin-relative admin-pill ${pref.enabled ? "weekly-report-toggle__button--2 admin-bg-surface" : "weekly-report-toggle__button--3 admin-bg-surface"}`}
      >
        <span className={`weekly-report-toggle__badge admin-flat-shadow admin-bg-surface admin-pill ${pref.enabled ? "weekly-report-toggle__text--3" : "weekly-report-toggle__text--4"}`} />
      </Button>
      <span className="weekly-report-toggle__text--5">{pref.enabled ? "Đang bật" : "Đã tắt"}</span>
    </div>
  );
}

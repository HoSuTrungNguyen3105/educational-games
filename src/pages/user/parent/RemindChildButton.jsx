import { useEffect, useState } from "react";
import { BellRing, Check } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { fmtDateTime } from "./fmtDateTime.js";

import { Button } from "../../../components/ui";
/** Nút phụ huynh nhắc con; backend chốt liên kết + cooldown 6 giờ. */
export default function RemindChildButton({ childId, kind, refId, reminder, showToast, label = "Nhắc con" }) {
  const [state, setState] = useState(reminder || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setState(reminder || null), [reminder?.lastRemindedAt, reminder?.nextAvailableAt]);
  const waiting = state?.nextAvailableAt && new Date(state.nextAvailableAt).getTime() > Date.now();

  async function remind() {
    setBusy(true); setError("");
    try {
      const result = await parentApi.remindChild(childId, kind, refId);
      setState(result.reminder);
      showToast?.("Đã gửi lời nhắc cho con", "success");
    } catch (e) {
      setError(e.message || "Không gửi được lời nhắc");
      showToast?.(e.message || "Không gửi được lời nhắc", "error");
    } finally { setBusy(false); }
  }

  return (
    <span className="parent-remind">
      <Button type="button" onClick={remind} disabled={busy || waiting} className="parent-remind__button">
        {waiting ? <Check className="parent-remind__icon" /> : <BellRing className="parent-remind__icon" />}
        {busy ? "Đang nhắc…" : waiting ? "Đã nhắc" : label}
      </Button>
      {state?.lastRemindedAt && (
        <span className="parent-remind__status">
          Đã nhắc lúc {fmtDateTime(state.lastRemindedAt)}
          {waiting ? ` · nhắc lại sau ${fmtDateTime(state.nextAvailableAt)}` : ""}
        </span>
      )}
      {error && <span className="parent-remind__error">{error}</span>}
    </span>
  );
}

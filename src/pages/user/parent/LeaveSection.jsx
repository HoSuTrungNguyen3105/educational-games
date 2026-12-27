import { useState } from "react";
import { Send } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState, Button, Input } from "../../../components/ui";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

const fmtDate = (v) => {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
};

const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "leave-section__cls admin-bg-surface admin-accent-surface" },
  approved: { label: "Đã duyệt", cls: "leave-section__cls--2 admin-bg-surface admin-accent-surface" },
  rejected: { label: "Từ chối", cls: "leave-section__cls--3 admin-bg-surface admin-accent-surface" },
};

export default function LeaveSection({ child, showToast }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ dateFrom: today, dateTo: today, reason: "" });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const { data, loading, error, reload } = useChildData(child.id, () => parentApi.myLeaveRequests());
  const mine = (data || []).filter((r) => r.studentId === child.id);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setFormError("");
    try {
      await parentApi.createLeaveRequest(child.id, form);
      showToast?.("Đã gửi đơn xin nghỉ tới giáo viên", "success");
      setForm({ dateFrom: today, dateTo: today, reason: "" });
      reload();
    } catch (err) {
      setFormError(err.message || "Gửi đơn thất bại");
    } finally { setBusy(false); }
  }
  return (
    <div className="leave-section__block">
      <h1 className="leave-section__title">Xin nghỉ học cho con</h1>
      <form onSubmit={submit} className={`${cardCls} leave-section__form`}>
        <div className="leave-section__grid">
          <div>
            <label className="leave-section__label">Từ ngày</label>
            <Input variant="plain" eventChange type="date" required value={form.dateFrom}
              onChange={(e) => setForm({ ...form, dateFrom: e.target.value, dateTo: form.dateTo < e.target.value ? e.target.value : form.dateTo })}
              className={inputCls} />
          </div>
          <div>
            <label className="leave-section__label">Đến ngày</label>
            <Input variant="plain" eventChange type="date" required value={form.dateTo} min={form.dateFrom}
              onChange={(e) => setForm({ ...form, dateTo: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="leave-section__label">Lý do</label>
          <Input type="textarea" variant="plain" eventChange required rows={3} maxLength={500} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Ví dụ: Con bị sốt, gia đình xin cho con nghỉ 1 ngày..."
            className={`${inputCls} leave-section__textarea`} />
        </div>
        {formError && <p className="leave-section__badge admin-border-danger admin-bg-surface admin-accent-surface">{formError}</p>}
        <Button type="submit" disabled={busy} className={btnPrimary}>
          <Send className="leave-section__send" /> {busy ? "Đang gửi..." : "Gửi đơn xin nghỉ"}
        </Button>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} leave-section__block--2`}>
          <h2 className="leave-section__section-title">Đơn đã gửi</h2>
          {mine.length === 0 ? (
            <EmptyState title="Chưa gửi đơn nào" subtitle="Đơn xin nghỉ của con sẽ hiện ở đây kèm kết quả duyệt của giáo viên." />
          ) : (
            <div className="leave-section__block--3">
              {mine.map((r) => (
                <div key={r.id} className="leave-section__block--4">
                  <div className="leave-section__layout admin-flex-row">
                    <span className="leave-section__text">
                      {r.dateFrom === r.dateTo ? fmtDate(r.dateFrom) : `${fmtDate(r.dateFrom)} → ${fmtDate(r.dateTo)}`}
                    </span>
                    <span className={`leave-section__text--2 admin-pill ${LEAVE_META[r.status]?.cls}`}>
                      {LEAVE_META[r.status]?.label || r.status}
                    </span>
                    {r.decidedByName && <span className="leave-section__text--3">bởi {r.decidedByName}</span>}
                  </div>
                  <p className="leave-section__text--4">{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

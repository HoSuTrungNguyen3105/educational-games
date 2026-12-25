import { useState } from "react";
import { Send } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

const fmtDate = (v) => {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
};

const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Đã duyệt", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Từ chối", cls: "bg-red-100 text-red-700" },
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
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-xl font-bold text-[#1E293B]">Xin nghỉ học cho con</h1>
      <form onSubmit={submit} className={`${cardCls} p-5 space-y-4`}>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Từ ngày</label>
            <input type="date" required value={form.dateFrom}
              onChange={(e) => setForm({ ...form, dateFrom: e.target.value, dateTo: form.dateTo < e.target.value ? e.target.value : form.dateTo })}
              className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Đến ngày</label>
            <input type="date" required value={form.dateTo} min={form.dateFrom}
              onChange={(e) => setForm({ ...form, dateTo: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Lý do</label>
          <textarea required rows={3} maxLength={500} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Ví dụ: Con bị sốt, gia đình xin cho con nghỉ 1 ngày..."
            className={`${inputCls} resize-y`} />
        </div>
        {formError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{formError}</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>
          <Send className="w-4 h-4" /> {busy ? "Đang gửi..." : "Gửi đơn xin nghỉ"}
        </button>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          <h2 className="font-bold text-[#1E293B] mb-3">Đơn đã gửi</h2>
          {mine.length === 0 ? (
            <EmptyState title="Chưa gửi đơn nào" subtitle="Đơn xin nghỉ của con sẽ hiện ở đây kèm kết quả duyệt của giáo viên." />
          ) : (
            <div className="divide-y divide-slate-100">
              {mine.map((r) => (
                <div key={r.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#1E293B]">
                      {r.dateFrom === r.dateTo ? fmtDate(r.dateFrom) : `${fmtDate(r.dateFrom)} → ${fmtDate(r.dateTo)}`}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${LEAVE_META[r.status]?.cls}`}>
                      {LEAVE_META[r.status]?.label || r.status}
                    </span>
                    {r.decidedByName && <span className="text-xs text-slate-400">bởi {r.decidedByName}</span>}
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

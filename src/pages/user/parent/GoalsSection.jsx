import { useEffect, useState } from "react";
import { Target, Trash2 } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { setupService } from "../../../services/setupService.js";
import { EmptyState } from "../../../components/ui";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import { formatDateVN, formatNumberVN } from "../../../lib/formatVi.js";

const GOAL_META = {
  active: { label: "Đang thực hiện", cls: "edu-bg-blue-100 edu-text-blue-700" },
  achieved: { label: "Đã đạt 🎉", cls: "edu-bg-emerald-100 edu-text-emerald-700" },
  expired: { label: "Hết tuần", cls: "edu-bg-slate-100 edu-text-slate-500" },
};

const GOAL_METRIC_LABEL = {
  assignments: (g) => `Làm xong ${g.target} bài tập`,
  games: (g) => `Chơi ${g.target} ván game`,
  subject_assignments: (g) => `Nộp ${g.target} bài môn ${g.subject || ""}`,
  subject_avg: (g) => `Điểm TB môn ${g.subject || ""} ≥ ${g.target}`,
};

export default function GoalsSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, (id) => parentApi.childGoals(id));
  const [form, setForm] = useState({ metric: "assignments", subject: "", target: 5, rewardCoins: 100 });
  const [subjects, setSubjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    setupService.listSubjects()
      .then((list) => {
        const names = (Array.isArray(list) ? list : list?.subjects || [])
          .map((s) => (typeof s === "string" ? s : s?.name)).filter(Boolean);
        setSubjects(names);
        setForm((f) => (f.subject ? f : { ...f, subject: names[0] || "" }));
      })
      .catch(() => {});
  }, []);

  const isSubjectMetric = form.metric.startsWith("subject_");
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setFormError("");
    const payload = {
      metric: form.metric,
      target: Number(form.target),
      rewardCoins: Number(form.rewardCoins),
      subject: isSubjectMetric ? form.subject : null,
    };
    try {
      if (editing) {
        await parentApi.updateGoal(editing, payload);
        showToast?.("Đã cập nhật mục tiêu", "success");
        setEditing(null);
      } else {
        await parentApi.createGoal(child.id, payload);
        showToast?.("Đã đặt mục tiêu tuần cho con", "success");
      }
      reload();
    } catch (err) {
      setFormError(err.message || "Lưu mục tiêu thất bại");
    } finally { setBusy(false); }
  }
  function startEdit(g) {
    setEditing(g.id);
    setForm({
      metric: g.metric,
      subject: g.subject || subjects[0] || "",
      target: g.target,
      rewardCoins: g.rewardCoins,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function remove(goal) {
    try {
      await parentApi.deleteGoal(goal.id);
      if (editing === goal.id) setEditing(null);
      reload();
    } catch (err) {
      showToast?.(err.message || "Xoá mục tiêu thất bại", "error");
    }
  }
  return (
    <div className="edu-space-y-4 edu-max-w-3xl">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Mục tiêu & thưởng của con</h1>
        <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">
          Đặt mục tiêu chung hoặc riêng từng môn cho tuần này (thứ 2 đến chủ nhật);
          con đạt mục tiêu sẽ tự nhận xu thưởng. Mục tiêu điểm TB môn cần ít nhất 3 bài nộp trong tuần.
        </p>
      </div>
      <form onSubmit={submit} className={`${cardCls} edu-p-5 edu-space-y-4`}>
        <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-4 edu-gap-4">
          <div>
            <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">Loại mục tiêu</label>
            <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className={inputCls}>
              <option value="assignments">Bài tập làm xong (chung)</option>
              <option value="games">Ván game đã chơi</option>
              <option value="subject_assignments">Số bài nộp theo môn</option>
              <option value="subject_avg">Điểm trung bình theo môn</option>
            </select>
          </div>
          {isSubjectMetric && (
            <div>
              <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">Môn học</label>
              <select value={form.subject} required onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputCls}>
                {subjects.length === 0 && <option value="">Chưa có môn nào</option>}
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">
              {form.metric === "subject_avg" ? "Điểm TB cần đạt" : "Số lượng cần đạt"}
            </label>
            <input type="number" min="1" max={form.metric === "subject_avg" ? 100 : 200} required value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">Thưởng (xu, tối đa 5.000)</label>
            <input type="number" min="0" max="5000" step="10" required value={form.rewardCoins}
              onChange={(e) => setForm({ ...form, rewardCoins: e.target.value })} className={inputCls} />
          </div>
        </div>
        {formError && <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">{formError}</p>}
        <div className="edu-flex edu-gap-2">
          <button type="submit" disabled={busy} className={btnPrimary}>
            <Target className="edu-w-4 edu-h-4" /> {busy ? "Đang lưu..." : editing ? "Lưu mục tiêu" : "Đặt mục tiêu tuần này"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)}
              className="edu-rounded-xl edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-text-slate-500 edu-hover-text-slate-800">
              Huỷ sửa
            </button>
          )}
        </div>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} edu-p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có mục tiêu nào" subtitle="Đặt mục tiêu đầu tiên cho con ở form bên trên." />
          ) : (
            <div className="edu-space-y-3">
              {data.map((g) => {
                const pct = Math.min(100, Math.round(((g.progress || 0) / g.target) * 100));
                const label = (GOAL_METRIC_LABEL[g.metric] || GOAL_METRIC_LABEL.assignments)(g);
                return (
                  <div key={g.id} className="edu-rounded-2xl edu-border edu-border-slate-100 edu-bg-slate-50 edu-p-4">
                    <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                      <span className="edu-font-semibold edu-text-sm edu-text-1e293b">{label}</span>
                      {g.subject && (
                        <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-violet-100 edu-text-violet-700 edu-text-xs edu-font-bold">{g.subject}</span>
                      )}
                      <span className={`edu-px-2-5 edu-py-0-5 edu-rounded-full edu-text-xs edu-font-bold ${GOAL_META[g.status]?.cls}`}>
                        {GOAL_META[g.status]?.label || g.status}
                      </span>
                      <span className="edu-text-xs edu-font-bold edu-text-amber-600">Thưởng {formatNumberVN(Number(g.rewardCoins || 0))} xu{g.rewardCoins > 5000 ? " · vượt trần, khi đạt chỉ phát 5.000 xu" : ""}</span>
                      <span className="edu-ml-auto edu-flex edu-gap-1">
                        {g.status === "active" && (
                          <button onClick={() => startEdit(g)} aria-label="Sửa mục tiêu"
                            className="edu-px-2-5 edu-py-1 edu-rounded-lg edu-text-xs edu-font-bold edu-text-slate-500 edu-hover-text-blue-600 edu-hover-bg-blue-50">
                            Sửa
                          </button>
                        )}
                        <button onClick={() => remove(g)} aria-label="Xoá mục tiêu"
                          className="edu-p-1-5 edu-rounded-lg edu-text-slate-400 edu-hover-text-red-600 edu-hover-bg-red-50">
                          <Trash2 className="edu-w-4 edu-h-4" />
                        </button>
                      </span>
                    </div>
                    <div className="edu-h-2-5 edu-rounded-full edu-bg-slate-200 edu-mt-3 edu-overflow-hidden">
                      <div className={`edu-h-full edu-rounded-full edu-transition-all ${g.status === "achieved" ? "edu-bg-emerald-500" : "edu-bg-3b82f6"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="edu-text-xs edu-text-slate-500 edu-mt-1-5">
                      {g.metric === "subject_avg"
                        ? `Điểm TB hiện tại ${g.progress || 0}/${g.target}`
                        : `Đã đạt ${Math.min(g.progress || 0, g.target)}/${g.target}`}
                      {" "}· tuần {formatDateVN(g.weekStart)} – {formatDateVN(g.weekEnd)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SectionState>
    </div>
  );
}

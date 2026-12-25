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
  active: { label: "Đang thực hiện", cls: "bg-blue-100 text-blue-700" },
  achieved: { label: "Đã đạt 🎉", cls: "bg-emerald-100 text-emerald-700" },
  expired: { label: "Hết tuần", cls: "bg-slate-100 text-slate-500" },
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
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Mục tiêu & thưởng của con</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Đặt mục tiêu chung hoặc riêng từng môn cho tuần này (thứ 2 đến chủ nhật);
          con đạt mục tiêu sẽ tự nhận xu thưởng. Mục tiêu điểm TB môn cần ít nhất 3 bài nộp trong tuần.
        </p>
      </div>
      <form onSubmit={submit} className={`${cardCls} p-5 space-y-4`}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Loại mục tiêu</label>
            <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className={inputCls}>
              <option value="assignments">Bài tập làm xong (chung)</option>
              <option value="games">Ván game đã chơi</option>
              <option value="subject_assignments">Số bài nộp theo môn</option>
              <option value="subject_avg">Điểm trung bình theo môn</option>
            </select>
          </div>
          {isSubjectMetric && (
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Môn học</label>
              <select value={form.subject} required onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputCls}>
                {subjects.length === 0 && <option value="">Chưa có môn nào</option>}
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              {form.metric === "subject_avg" ? "Điểm TB cần đạt" : "Số lượng cần đạt"}
            </label>
            <input type="number" min="1" max={form.metric === "subject_avg" ? 100 : 200} required value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Thưởng (xu, tối đa 5.000)</label>
            <input type="number" min="0" max="5000" step="10" required value={form.rewardCoins}
              onChange={(e) => setForm({ ...form, rewardCoins: e.target.value })} className={inputCls} />
          </div>
        </div>
        {formError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{formError}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className={btnPrimary}>
            <Target className="w-4 h-4" /> {busy ? "Đang lưu..." : editing ? "Lưu mục tiêu" : "Đặt mục tiêu tuần này"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800">
              Huỷ sửa
            </button>
          )}
        </div>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} p-5`}>
          {!data?.length ? (
            <EmptyState title="Chưa có mục tiêu nào" subtitle="Đặt mục tiêu đầu tiên cho con ở form bên trên." />
          ) : (
            <div className="space-y-3">
              {data.map((g) => {
                const pct = Math.min(100, Math.round(((g.progress || 0) / g.target) * 100));
                const label = (GOAL_METRIC_LABEL[g.metric] || GOAL_METRIC_LABEL.assignments)(g);
                return (
                  <div key={g.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#1E293B]">{label}</span>
                      {g.subject && (
                        <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-xs font-bold">{g.subject}</span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${GOAL_META[g.status]?.cls}`}>
                        {GOAL_META[g.status]?.label || g.status}
                      </span>
                      <span className="text-xs font-bold text-amber-600">Thưởng {formatNumberVN(Number(g.rewardCoins || 0))} xu{g.rewardCoins > 5000 ? " · vượt trần, khi đạt chỉ phát 5.000 xu" : ""}</span>
                      <span className="ml-auto flex gap-1">
                        {g.status === "active" && (
                          <button onClick={() => startEdit(g)} aria-label="Sửa mục tiêu"
                            className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-500 hover:text-blue-600 hover:bg-blue-50">
                            Sửa
                          </button>
                        )}
                        <button onClick={() => remove(g)} aria-label="Xoá mục tiêu"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 mt-3 overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${g.status === "achieved" ? "bg-emerald-500" : "bg-[#3B82F6]"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5">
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

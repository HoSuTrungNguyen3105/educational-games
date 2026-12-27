import { useEffect, useState } from "react";
import { Target, Trash2 } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { setupService } from "../../../services/setupService.js";
import { EmptyState, Button, Input, Select } from "../../../components/ui";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import RemindChildButton from "./RemindChildButton.jsx";
import { formatDateVN, formatNumberVN } from "../../../lib/formatVi.js";

const GOAL_META = {
  active: { label: "Đang thực hiện", cls: "goals-section__cls admin-bg-surface admin-accent-surface" },
  achieved: { label: "Đã đạt 🎉", cls: "goals-section__cls--2 admin-bg-surface admin-accent-surface" },
  expired: { label: "Hết tuần", cls: "goals-section__cls--3 admin-bg-surface" },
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
    <div className="goals-section__block">
      <div>
        <h1 className="goals-section__title">Mục tiêu & thưởng của con</h1>
        <p className="goals-section__text">
          Đặt mục tiêu chung hoặc riêng từng môn cho tuần này (thứ 2 đến chủ nhật);
          con đạt mục tiêu sẽ tự nhận xu thưởng. Mục tiêu điểm TB môn cần ít nhất 3 bài nộp trong tuần.
        </p>
      </div>
      <form onSubmit={submit} className={`${cardCls} goals-section__form`}>
        <div className="goals-section__grid">
          <div>
            <label className="goals-section__label">Loại mục tiêu</label>
            <Select variant="plain" eventChange value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className={inputCls}>
              <option value="assignments">Bài tập làm xong (chung)</option>
              <option value="games">Ván game đã chơi</option>
              <option value="subject_assignments">Số bài nộp theo môn</option>
              <option value="subject_avg">Điểm trung bình theo môn</option>
            </Select>
          </div>
          {isSubjectMetric && (
            <div>
              <label className="goals-section__label">Môn học</label>
              <Select variant="plain" eventChange value={form.subject} required onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputCls}>
                {subjects.length === 0 && <option value="">Chưa có môn nào</option>}
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
          )}
          <div>
            <label className="goals-section__label">
              {form.metric === "subject_avg" ? "Điểm TB cần đạt" : "Số lượng cần đạt"}
            </label>
            <Input variant="plain" eventChange type="number" min="1" max={form.metric === "subject_avg" ? 100 : 200} required value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="goals-section__label">Thưởng (xu, tối đa 5.000)</label>
            <Input variant="plain" eventChange type="number" min="0" max="5000" step="10" required value={form.rewardCoins}
              onChange={(e) => setForm({ ...form, rewardCoins: e.target.value })} className={inputCls} />
          </div>
        </div>
        {formError && <p className="goals-section__badge admin-border-danger admin-bg-surface admin-accent-surface">{formError}</p>}
        <div className="goals-section__layout admin-flex-row">
          <Button type="submit" disabled={busy} className={btnPrimary}>
            <Target className="goals-section__target" /> {busy ? "Đang lưu..." : editing ? "Lưu mục tiêu" : "Đặt mục tiêu tuần này"}
          </Button>
          {editing && (
            <Button type="button" onClick={() => setEditing(null)}
              className="goals-section__button">
              Huỷ sửa
            </Button>
          )}
        </div>
      </form>
      <SectionState loading={loading} error={error} onRetry={reload}>
        <div className={`${cardCls} goals-section__block--2`}>
          {!data?.length ? (
            <EmptyState title="Chưa có mục tiêu nào" subtitle="Đặt mục tiêu đầu tiên cho con ở form bên trên." />
          ) : (
            <div className="goals-section__block--3">
              {data.map((g) => {
                const pct = Math.min(100, Math.round(((g.progress || 0) / g.target) * 100));
                const label = (GOAL_METRIC_LABEL[g.metric] || GOAL_METRIC_LABEL.assignments)(g);
                return (
                  <div key={g.id} className="goals-section__panel admin-bg-surface">
                    <div className="goals-section__layout--2 admin-flex-row">
                      <span className="goals-section__text--2">{label}</span>
                      {g.subject && (
                        <span className="goals-section__badge--2 admin-bg-surface admin-accent-surface admin-pill">{g.subject}</span>
                      )}
                      <span className={`goals-section__text--3 admin-pill ${GOAL_META[g.status]?.cls}`}>
                        {GOAL_META[g.status]?.label || g.status}
                      </span>
                      <span className="goals-section__text--4">Thưởng {formatNumberVN(Number(g.rewardCoins || 0))} xu{g.rewardCoins > 5000 ? " · vượt trần, khi đạt chỉ phát 5.000 xu" : ""}</span>
                      {g.status === "active" && (
                        <RemindChildButton childId={child.id} kind="goal" refId={g.id} reminder={g.reminder} showToast={showToast} />
                      )}
                      <span className="goals-section__text--5 admin-flex-row">
                        {g.status === "active" && (
                          <Button onClick={() => startEdit(g)} aria-label="Sửa mục tiêu"
                            className="goals-section__button--2">
                            Sửa
                          </Button>
                        )}
                        <Button onClick={() => remove(g)} aria-label="Xoá mục tiêu"
                          className="goals-section__button--3">
                          <Trash2 className="goals-section__trash2" />
                        </Button>
                      </span>
                    </div>
                    <div className="goals-section__panel--2 admin-bg-surface admin-pill">
                      <div className={`goals-section__panel--3 admin-pill ${g.status === "achieved" ? "goals-section__panel--4 admin-bg-surface admin-accent-surface" : "goals-section__panel--5 admin-bg-surface"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="goals-section__text--6">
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

import { Check, ListChecks } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import RemindChildButton from "./RemindChildButton.jsx";

// ── Nhiệm vụ ngày của con ─────────────────────────────────────────────────
export default function DailyTasksSection({ child, showToast }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childDailyTasks);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="daily-tasks-section__block">
          <div>
            <h1 className="daily-tasks-section__title">Nhiệm vụ ngày của {child.name}</h1>
            <p className="daily-tasks-section__text">
              Hôm nay con đã hoàn thành {data.completedCount}/{data.totalCount} nhiệm vụ.
            </p>
          </div>
          {data.tasks.length === 0 && (
            <EmptyState
              icon={<ListChecks className="daily-tasks-section__empty-state" />}
              title="Chưa có nhiệm vụ ngày"
              subtitle="Hệ thống chưa mở nhiệm vụ ngày nào."
            />
          )}
          <div className="daily-tasks-section__grid">
            {data.tasks.map((t) => {
              const pct = t.target > 0 ? Math.min(100, Math.round((t.progress / t.target) * 100)) : 0;
              return (
                <div key={t.id} className={`${cardCls} daily-tasks-section__block--2`}>
                  <div className="daily-tasks-section__layout admin-flex-row">
                    <span className="daily-tasks-section__text--2" aria-hidden>{t.icon || "⭐"}</span>
                    <div className="daily-tasks-section__block--3 admin-flex-grow admin-min-width-zero">
                      <p className="daily-tasks-section__text--3">{t.name}</p>
                      {t.description && <p className="daily-tasks-section__text--4">{t.description}</p>}
                      <p className="daily-tasks-section__text--5">
                        Thưởng {t.rewardCoin ? `${t.rewardCoin} xu` : ""}{t.rewardCoin && t.rewardXp ? " · " : ""}{t.rewardXp ? `${t.rewardXp} XP` : ""}
                      </p>
                    </div>
                    {t.claimed ? (
                      <span className="daily-tasks-section__badge admin-flex-row admin-bg-surface admin-accent-surface admin-pill">
                        <Check className="daily-tasks-section__check" /> Đã nhận thưởng
                      </span>
                    ) : t.completed ? (
                      <span className="daily-tasks-section__badge--2 admin-bg-surface admin-accent-surface admin-pill">
                        Xong, chờ nhận thưởng
                      </span>
                    ) : (
                      <RemindChildButton childId={child.id} kind="task" refId={t.id} reminder={t.reminder} showToast={showToast} />
                    )}
                  </div>
                  <div className="daily-tasks-section__layout--2 admin-flex-row">
                    <div className="daily-tasks-section__panel admin-flex-grow admin-bg-surface admin-pill">
                      <div
                        className="daily-tasks-section__panel--2 admin-pill"
                        style={{ width: `${pct}%`, background: t.completed ? "#059669" : "#3B82F6" }}
                      />
                    </div>
                    <span className="daily-tasks-section__text--6">{t.progress}/{t.target}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </SectionState>
  );
}

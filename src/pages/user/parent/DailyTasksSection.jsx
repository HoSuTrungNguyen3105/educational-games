import { Check, ListChecks } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Nhiệm vụ ngày của con ─────────────────────────────────────────────────
export default function DailyTasksSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childDailyTasks);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="edu-space-y-4">
          <div>
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Nhiệm vụ ngày của {child.name}</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">
              Hôm nay con đã hoàn thành {data.completedCount}/{data.totalCount} nhiệm vụ.
            </p>
          </div>
          {data.tasks.length === 0 && (
            <EmptyState
              icon={<ListChecks className="edu-w-10 edu-h-10 edu-text-3b82f6" />}
              title="Chưa có nhiệm vụ ngày"
              subtitle="Hệ thống chưa mở nhiệm vụ ngày nào."
            />
          )}
          <div className="edu-grid edu-md-grid-cols-2 edu-gap-3">
            {data.tasks.map((t) => {
              const pct = t.target > 0 ? Math.min(100, Math.round((t.progress / t.target) * 100)) : 0;
              return (
                <div key={t.id} className={`${cardCls} edu-p-4`}>
                  <div className="edu-flex edu-items-start edu-gap-3">
                    <span className="edu-text-2xl edu-leading-none" aria-hidden>{t.icon || "⭐"}</span>
                    <div className="edu-flex-1 edu-min-w-0-179d12">
                      <p className="edu-font-bold edu-text-sm edu-text-1e293b edu-leading-snug">{t.name}</p>
                      {t.description && <p className="edu-text-xs edu-text-64748b edu-mt-0-5-f8e47d">{t.description}</p>}
                      <p className="edu-text-11px edu-text-64748b edu-mt-1-cc2c9a">
                        Thưởng {t.rewardCoin ? `${t.rewardCoin} xu` : ""}{t.rewardCoin && t.rewardXp ? " · " : ""}{t.rewardXp ? `${t.rewardXp} XP` : ""}
                      </p>
                    </div>
                    {t.claimed ? (
                      <span className="edu-px-2-5 edu-py-1 edu-rounded-full edu-bg-emerald-100 edu-text-emerald-700 edu-text-11px edu-font-bold edu-shrink-0 edu-flex edu-items-center edu-gap-1">
                        <Check className="edu-w-3 edu-h-3" /> Đã nhận thưởng
                      </span>
                    ) : t.completed ? (
                      <span className="edu-px-2-5 edu-py-1 edu-rounded-full edu-bg-amber-100 edu-text-amber-700 edu-text-11px edu-font-bold edu-shrink-0">
                        Xong, chờ nhận thưởng
                      </span>
                    ) : null}
                  </div>
                  <div className="edu-flex edu-items-center edu-gap-2-5 edu-mt-3">
                    <div className="edu-flex-1 edu-h-2-5 edu-rounded-full edu-bg-slate-100 edu-overflow-hidden">
                      <div
                        className="edu-h-full edu-rounded-full edu-transition-all"
                        style={{ width: `${pct}%`, background: t.completed ? "#059669" : "#3B82F6" }}
                      />
                    </div>
                    <span className="edu-text-xs edu-font-bold edu-text-1e293b edu-shrink-0">{t.progress}/{t.target}</span>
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

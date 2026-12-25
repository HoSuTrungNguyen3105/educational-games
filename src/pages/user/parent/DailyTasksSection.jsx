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
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Nhiệm vụ ngày của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Hôm nay con đã hoàn thành {data.completedCount}/{data.totalCount} nhiệm vụ.
            </p>
          </div>
          {data.tasks.length === 0 && (
            <EmptyState
              icon={<ListChecks className="w-10 h-10 text-[#3B82F6]" />}
              title="Chưa có nhiệm vụ ngày"
              subtitle="Hệ thống chưa mở nhiệm vụ ngày nào."
            />
          )}
          <div className="grid md:grid-cols-2 gap-3">
            {data.tasks.map((t) => {
              const pct = t.target > 0 ? Math.min(100, Math.round((t.progress / t.target) * 100)) : 0;
              return (
                <div key={t.id} className={`${cardCls} p-4`}>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl leading-none" aria-hidden>{t.icon || "⭐"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-[#1E293B] leading-snug">{t.name}</p>
                      {t.description && <p className="text-xs text-[#64748B] mt-0.5">{t.description}</p>}
                      <p className="text-[11px] text-[#64748B] mt-1">
                        Thưởng {t.rewardCoin ? `${t.rewardCoin} xu` : ""}{t.rewardCoin && t.rewardXp ? " · " : ""}{t.rewardXp ? `${t.rewardXp} XP` : ""}
                      </p>
                    </div>
                    {t.claimed ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold shrink-0 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Đã nhận thưởng
                      </span>
                    ) : t.completed ? (
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-[11px] font-bold shrink-0">
                        Xong, chờ nhận thưởng
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2.5 mt-3">
                    <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: t.completed ? "#059669" : "#3B82F6" }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#1E293B] shrink-0">{t.progress}/{t.target}</span>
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

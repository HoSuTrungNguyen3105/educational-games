import { parentApi } from "../../../services/parentApi.js";
import { cardCls } from "./parentStyles.js";
import DeltaChip from "./DeltaChip.jsx";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import WeeklyReportToggle from "./WeeklyReportToggle.jsx";

export default function WeeklyReportSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childWeeklyReport);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="edu-space-y-4">
          <div>
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Báo cáo tuần của {child.name}</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">7 ngày gần nhất, so với 7 ngày trước đó.</p>
          </div>

          <WeeklyReportToggle />

          <div className="edu-grid edu-grid-cols-2 edu-lg-grid-cols-4 edu-gap-3">
            {[
              { label: "Ván game đã chơi", value: data.thisWeek.plays, delta: <DeltaChip current={data.thisWeek.plays} prev={data.prevWeek.plays} /> },
              { label: "Độ chính xác", value: data.thisWeek.accuracy != null ? `${data.thisWeek.accuracy}%` : "—", delta: <DeltaChip current={data.thisWeek.accuracy} prev={data.prevWeek.accuracy} suffix="%" /> },
              { label: "Phút chơi game", value: data.thisWeek.playMinutes, delta: <DeltaChip current={data.thisWeek.playMinutes} prev={data.prevWeek.playMinutes} suffix=" phút" invert /> },
              { label: "XP nhận được", value: data.thisWeek.xpGained, delta: <DeltaChip current={data.thisWeek.xpGained} prev={data.prevWeek.xpGained} /> },
              { label: "Bài tập đã nộp", value: data.thisWeek.assignmentsSubmitted, delta: <DeltaChip current={data.thisWeek.assignmentsSubmitted} prev={data.prevWeek.assignmentsSubmitted} /> },
              { label: "Điểm bài tập TB", value: data.thisWeek.avgScore != null ? data.thisWeek.avgScore : "—", delta: <DeltaChip current={data.thisWeek.avgScore} prev={data.prevWeek.avgScore} /> },
              { label: "Bài tới hạn đã nộp", value: `${data.thisWeek.assignmentsDone}/${data.thisWeek.assignmentsDue}`, delta: null },
              { label: "Nhiệm vụ đã nhận thưởng", value: data.thisWeek.tasksClaimed, delta: <DeltaChip current={data.thisWeek.tasksClaimed} prev={data.prevWeek.tasksClaimed} /> },
            ].map((c) => (
              <div key={c.label} className={`${cardCls} edu-p-4`}>
                <p className="edu-text-11px edu-font-bold edu-uppercase edu-tracking-wide edu-text-64748b">{c.label}</p>
                <p className="edu-font-display edu-text-3xl edu-text-1e293b edu-mt-1-cc2c9a">{c.value}</p>
                <div className="edu-mt-1-cc2c9a edu-min-h-16px">{c.delta}</div>
              </div>
            ))}
          </div>

          <div className={`${cardCls} edu-p-5`}>
            <h2 className="edu-font-bold edu-text-1e293b edu-mb-3">Hoạt động từng ngày</h2>
            <div className="edu-flex edu-items-end edu-gap-2 edu-h-32">
              {data.daily.map((d) => {
                const max = Math.max(1, ...data.daily.map((x) => x.plays));
                const weekday = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(`${d.date}T00:00:00Z`).getUTCDay()];
                return (
                  <div key={d.date} className="edu-flex-1 edu-flex edu-flex-col edu-items-center edu-gap-1-5 edu-min-w-0-179d12">
                    <span className="edu-text-11px edu-font-bold edu-text-1e293b">{d.plays || ""}</span>
                    <div
                      className="edu-w-full edu-max-w-44px edu-rounded-t-lg edu-bg-3b82f6 edu-transition-all"
                      style={{ height: `${Math.max(4, (d.plays / max) * 84)}px`, opacity: d.plays ? 1 : 0.15 }}
                      title={`${d.date}: ${d.plays} ván, ${d.playMinutes} phút`}
                    />
                    <span className="edu-text-11px edu-font-semibold edu-text-64748b">{weekday}</span>
                  </div>
                );
              })}
            </div>
            <p className="edu-text-11px edu-text-slate-400 edu-mt-2-2c9310">Số ván game mỗi ngày trong 7 ngày gần nhất.</p>
          </div>

          <div className="edu-grid edu-md-grid-cols-2 edu-gap-3">
            <div className={`${cardCls} edu-p-5`}>
              <h2 className="edu-font-bold edu-text-1e293b edu-mb-3">Chủ đề cần ôn thêm</h2>
              {data.weakest.length === 0 && <p className="edu-text-sm edu-text-64748b">Chưa đủ dữ liệu làm bài để kết luận.</p>}
              <div className="edu-space-y-2">
                {data.weakest.map((t) => (
                  <div key={t.label} className="edu-flex edu-items-center edu-gap-2-5 edu-text-sm">
                    <span className="edu-flex-1 edu-min-w-0-179d12 edu-truncate edu-font-semibold edu-text-1e293b">{t.label}</span>
                    <span className="edu-text-xs edu-text-64748b">{t.answered} câu</span>
                    <span className="edu-font-bold edu-text-red-500 edu-w-12 edu-text-right">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className={`${cardCls} edu-p-5`}>
              <h2 className="edu-font-bold edu-text-1e293b edu-mb-3">Chủ đề con làm tốt nhất</h2>
              {data.strongest.length === 0 && <p className="edu-text-sm edu-text-64748b">Chưa đủ dữ liệu làm bài để kết luận.</p>}
              <div className="edu-space-y-2">
                {data.strongest.map((t) => (
                  <div key={t.label} className="edu-flex edu-items-center edu-gap-2-5 edu-text-sm">
                    <span className="edu-flex-1 edu-min-w-0-179d12 edu-truncate edu-font-semibold edu-text-1e293b">{t.label}</span>
                    <span className="edu-text-xs edu-text-64748b">{t.answered} câu</span>
                    <span className="edu-font-bold edu-text-emerald-600 edu-w-12 edu-text-right">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </SectionState>
  );
}

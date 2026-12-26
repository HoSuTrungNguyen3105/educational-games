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
        <div className="weekly-report-section__block">
          <div>
            <h1 className="weekly-report-section__title">Báo cáo tuần của {child.name}</h1>
            <p className="weekly-report-section__text">7 ngày gần nhất, so với 7 ngày trước đó.</p>
          </div>

          <WeeklyReportToggle />

          <div className="weekly-report-section__grid">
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
              <div key={c.label} className={`${cardCls} weekly-report-section__block--2`}>
                <p className="weekly-report-section__text--2">{c.label}</p>
                <p className="weekly-report-section__text--3">{c.value}</p>
                <div className="weekly-report-section__block--3">{c.delta}</div>
              </div>
            ))}
          </div>

          <div className={`${cardCls} weekly-report-section__block--4`}>
            <h2 className="weekly-report-section__section-title">Hoạt động từng ngày</h2>
            <div className="weekly-report-section__layout admin-flex-row">
              {data.daily.map((d) => {
                const max = Math.max(1, ...data.daily.map((x) => x.plays));
                const weekday = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(`${d.date}T00:00:00Z`).getUTCDay()];
                return (
                  <div key={d.date} className="weekly-report-section__layout--2 admin-flex-row admin-flex-grow admin-min-width-zero">
                    <span className="weekly-report-section__text--4">{d.plays || ""}</span>
                    <div
                      className="weekly-report-section__panel admin-bg-surface"
                      style={{ height: `${Math.max(4, (d.plays / max) * 84)}px`, opacity: d.plays ? 1 : 0.15 }}
                      title={`${d.date}: ${d.plays} ván, ${d.playMinutes} phút`}
                    />
                    <span className="weekly-report-section__text--5">{weekday}</span>
                  </div>
                );
              })}
            </div>
            <p className="weekly-report-section__text--6">Số ván game mỗi ngày trong 7 ngày gần nhất.</p>
          </div>

          <div className="weekly-report-section__grid--2">
            <div className={`${cardCls} weekly-report-section__block--4`}>
              <h2 className="weekly-report-section__section-title">Chủ đề cần ôn thêm</h2>
              {data.weakest.length === 0 && <p className="weekly-report-section__text--7">Chưa đủ dữ liệu làm bài để kết luận.</p>}
              <div className="weekly-report-section__block--5">
                {data.weakest.map((t) => (
                  <div key={t.label} className="weekly-report-section__layout--3 admin-flex-row">
                    <span className="weekly-report-section__text--8 admin-flex-grow admin-min-width-zero">{t.label}</span>
                    <span className="weekly-report-section__text--9">{t.answered} câu</span>
                    <span className="weekly-report-section__text--10">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className={`${cardCls} weekly-report-section__block--4`}>
              <h2 className="weekly-report-section__section-title">Chủ đề con làm tốt nhất</h2>
              {data.strongest.length === 0 && <p className="weekly-report-section__text--7">Chưa đủ dữ liệu làm bài để kết luận.</p>}
              <div className="weekly-report-section__block--5">
                {data.strongest.map((t) => (
                  <div key={t.label} className="weekly-report-section__layout--3 admin-flex-row">
                    <span className="weekly-report-section__text--8 admin-flex-grow admin-min-width-zero">{t.label}</span>
                    <span className="weekly-report-section__text--9">{t.answered} câu</span>
                    <span className="weekly-report-section__text--11">{t.accuracy}%</span>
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

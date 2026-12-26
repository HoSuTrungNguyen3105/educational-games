import { AlertTriangle, Flame } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Bản đồ nhiệt điểm mù của con ──────────────────────────────────────────
const LEVEL_META = {
  red: { label: "Điểm mù", chip: "heatmap-section__chip admin-bg-surface admin-accent-surface", bar: "#DC2626" },
  yellow: { label: "Cần lưu ý", chip: "heatmap-section__chip--2 admin-bg-surface admin-accent-surface", bar: "#D97706" },
  green: { label: "Thành thạo", chip: "heatmap-section__chip--3 admin-bg-surface admin-accent-surface", bar: "#059669" },
  insufficient: { label: "Chưa đủ dữ liệu", chip: "heatmap-section__chip--4 admin-bg-surface", bar: "#94A3B8" },
  none: { label: "Chưa làm", chip: "heatmap-section__chip--5 admin-bg-surface", bar: "#CBD5E1" },
};
const LEVEL_ORDER = { red: 0, yellow: 1, insufficient: 2, green: 3, none: 4 };

export default function HeatmapSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childHeatmap);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="heatmap-section__block">
          <div>
            <h1 className="heatmap-section__title">Bản đồ nhiệt điểm mù của {child.name}</h1>
            <p className="heatmap-section__text">
              Mức thành thạo theo chủ đề/kỹ năng từ bài tập và ván game thật của con
              {data.class?.name ? ` · Lớp ${data.class.name}` : ""}.
            </p>
          </div>

          {!data.hasData && (
            <EmptyState
              icon={<Flame className="heatmap-section__empty-state" />}
              title="Chưa có dữ liệu làm bài"
              subtitle="Khi con làm bài tập hoặc chơi game học tập, bản đồ nhiệt sẽ hiện mức thành thạo từng chủ đề tại đây."
            />
          )}

          {data.alerts?.length > 0 && (
            <div className="heatmap-section__block--2">
              {data.alerts.map((a, i) => (
                <div
                  key={i}
                  className={`heatmap-section__layout admin-flex-row ${
                    a.type === "red"
                      ? "heatmap-section__panel admin-border-danger admin-bg-surface admin-accent-surface"
                      : "heatmap-section__panel--2 admin-bg-surface admin-accent-surface"
                  }`}
                >
                  <AlertTriangle className="heatmap-section__alert-triangle" /> {a.text}
                </div>
              ))}
            </div>
          )}

          {data.hasData && (
            <div className={`${cardCls} heatmap-section__block--3`}>
              <h2 className="heatmap-section__section-title">Theo chủ đề / kỹ năng</h2>
              <div className="heatmap-section__block--4">
                {[...(data.topics || [])]
                  .map((t) => ({
                    topic: t,
                    cell: (data.cells || []).find((c) => c.topicKey === t.key && c.studentId === child.id) || null,
                  }))
                  .sort((a, b) =>
                    (LEVEL_ORDER[a.cell?.level || "none"] - LEVEL_ORDER[b.cell?.level || "none"]) ||
                    ((a.cell?.accuracy ?? 0) - (b.cell?.accuracy ?? 0))
                  )
                  .map(({ topic, cell }) => {
                    const meta = LEVEL_META[cell?.level || "none"];
                    return (
                      <div key={topic.key} className="heatmap-section__layout--2 admin-flex-row">
                        <div className="heatmap-section__block--5 admin-flex-grow">
                          <p className="heatmap-section__text--2">{topic.label}</p>
                          <p className="heatmap-section__text--3">
                            {cell
                              ? `${cell.correct}/${cell.answered} câu đúng · ${cell.sessions} lượt làm${cell.avgResponseSec != null ? ` · TB ${cell.avgResponseSec}s/câu` : ""}`
                              : "Chưa làm câu nào ở chủ đề này"}
                          </p>
                        </div>
                        <div className="heatmap-section__panel--3 admin-bg-surface admin-pill">
                          <div
                            className="heatmap-section__panel--4 admin-pill"
                            style={{ width: `${cell?.accuracy || 0}%`, background: meta.bar }}
                          />
                        </div>
                        <span className="heatmap-section__text--4">
                          {cell ? `${cell.accuracy}%` : "—"}
                        </span>
                        <span className={`heatmap-section__text--5 admin-pill ${meta.chip}`}>
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {data.questionStats?.length > 0 && (
            <div className={`${cardCls} heatmap-section__block--3`}>
              <h2 className="heatmap-section__section-title--2">Câu con hay sai nhất</h2>
              <p className="heatmap-section__text--6">Để bố/mẹ ôn lại cùng con đúng những câu này.</p>
              <div className="heatmap-section__block--2">
                {data.questionStats.slice(0, 10).map((q) => (
                  <div key={q.questionId} className="heatmap-section__layout--3 admin-flex-row admin-bg-surface">
                    <div className="heatmap-section__block--6 admin-flex-grow admin-min-width-zero">
                      <p className="heatmap-section__text--7">{q.content || "(Câu hỏi không có nội dung chữ)"}</p>
                      <p className="heatmap-section__text--8">{q.topicKey}</p>
                    </div>
                    <span className="heatmap-section__text--9">
                      Sai {q.wrongCount}/{q.attempts} lần
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </SectionState>
  );
}

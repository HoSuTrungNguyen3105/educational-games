import { AlertTriangle, Flame } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Bản đồ nhiệt điểm mù của con ──────────────────────────────────────────
const LEVEL_META = {
  red: { label: "Điểm mù", chip: "edu-bg-red-100 edu-text-red-700", bar: "#DC2626" },
  yellow: { label: "Cần lưu ý", chip: "edu-bg-amber-100 edu-text-amber-700", bar: "#D97706" },
  green: { label: "Thành thạo", chip: "edu-bg-emerald-100 edu-text-emerald-700", bar: "#059669" },
  insufficient: { label: "Chưa đủ dữ liệu", chip: "edu-bg-slate-100 edu-text-slate-600", bar: "#94A3B8" },
  none: { label: "Chưa làm", chip: "edu-bg-slate-100 edu-text-slate-500", bar: "#CBD5E1" },
};
const LEVEL_ORDER = { red: 0, yellow: 1, insufficient: 2, green: 3, none: 4 };

export default function HeatmapSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childHeatmap);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="edu-space-y-4">
          <div>
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Bản đồ nhiệt điểm mù của {child.name}</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">
              Mức thành thạo theo chủ đề/kỹ năng từ bài tập và ván game thật của con
              {data.class?.name ? ` · Lớp ${data.class.name}` : ""}.
            </p>
          </div>

          {!data.hasData && (
            <EmptyState
              icon={<Flame className="edu-w-10 edu-h-10 edu-text-d97706" />}
              title="Chưa có dữ liệu làm bài"
              subtitle="Khi con làm bài tập hoặc chơi game học tập, bản đồ nhiệt sẽ hiện mức thành thạo từng chủ đề tại đây."
            />
          )}

          {data.alerts?.length > 0 && (
            <div className="edu-space-y-2">
              {data.alerts.map((a, i) => (
                <div
                  key={i}
                  className={`edu-flex edu-items-center edu-gap-2-5 edu-rounded-2xl edu-border edu-px-4 edu-py-3 edu-text-sm edu-font-semibold ${
                    a.type === "red"
                      ? "edu-bg-red-50 edu-border-red-200 edu-text-red-700"
                      : "edu-bg-amber-50 edu-border-amber-200 edu-text-amber-800"
                  }`}
                >
                  <AlertTriangle className="edu-w-4 edu-h-4 edu-shrink-0" /> {a.text}
                </div>
              ))}
            </div>
          )}

          {data.hasData && (
            <div className={`${cardCls} edu-p-5`}>
              <h2 className="edu-font-bold edu-text-1e293b edu-mb-3">Theo chủ đề / kỹ năng</h2>
              <div className="edu-space-y-3">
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
                      <div key={topic.key} className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
                        <div className="edu-flex-1 edu-min-w-180px">
                          <p className="edu-font-semibold edu-text-sm edu-text-1e293b">{topic.label}</p>
                          <p className="edu-text-xs edu-text-64748b">
                            {cell
                              ? `${cell.correct}/${cell.answered} câu đúng · ${cell.sessions} lượt làm${cell.avgResponseSec != null ? ` · TB ${cell.avgResponseSec}s/câu` : ""}`
                              : "Chưa làm câu nào ở chủ đề này"}
                          </p>
                        </div>
                        <div className="edu-w-36 edu-h-2-5 edu-rounded-full edu-bg-slate-100 edu-overflow-hidden edu-shrink-0">
                          <div
                            className="edu-h-full edu-rounded-full"
                            style={{ width: `${cell?.accuracy || 0}%`, background: meta.bar }}
                          />
                        </div>
                        <span className="edu-text-sm edu-font-bold edu-text-1e293b edu-w-12 edu-text-right edu-shrink-0">
                          {cell ? `${cell.accuracy}%` : "—"}
                        </span>
                        <span className={`edu-px-2-5 edu-py-1 edu-rounded-full edu-text-11px edu-font-bold edu-shrink-0 ${meta.chip}`}>
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {data.questionStats?.length > 0 && (
            <div className={`${cardCls} edu-p-5`}>
              <h2 className="edu-font-bold edu-text-1e293b edu-mb-1">Câu con hay sai nhất</h2>
              <p className="edu-text-xs edu-text-64748b edu-mb-3">Để bố/mẹ ôn lại cùng con đúng những câu này.</p>
              <div className="edu-space-y-2">
                {data.questionStats.slice(0, 10).map((q) => (
                  <div key={q.questionId} className="edu-flex edu-items-start edu-gap-3 edu-rounded-xl edu-bg-slate-50 edu-border edu-border-slate-100 edu-px-3-5 edu-py-2-5">
                    <div className="edu-flex-1 edu-min-w-0-179d12">
                      <p className="edu-text-sm edu-text-1e293b edu-leading-snug">{q.content || "(Câu hỏi không có nội dung chữ)"}</p>
                      <p className="edu-text-11px edu-text-64748b edu-mt-0-5-f8e47d">{q.topicKey}</p>
                    </div>
                    <span className="edu-text-xs edu-font-bold edu-text-red-600 edu-shrink-0">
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

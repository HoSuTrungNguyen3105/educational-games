import { AlertTriangle, Flame } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { cardCls } from "./parentStyles.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";

// ── Bản đồ nhiệt điểm mù của con ──────────────────────────────────────────
const LEVEL_META = {
  red: { label: "Điểm mù", chip: "bg-red-100 text-red-700", bar: "#DC2626" },
  yellow: { label: "Cần lưu ý", chip: "bg-amber-100 text-amber-700", bar: "#D97706" },
  green: { label: "Thành thạo", chip: "bg-emerald-100 text-emerald-700", bar: "#059669" },
  insufficient: { label: "Chưa đủ dữ liệu", chip: "bg-slate-100 text-slate-600", bar: "#94A3B8" },
  none: { label: "Chưa làm", chip: "bg-slate-100 text-slate-500", bar: "#CBD5E1" },
};
const LEVEL_ORDER = { red: 0, yellow: 1, insufficient: 2, green: 3, none: 4 };

export default function HeatmapSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childHeatmap);
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Bản đồ nhiệt điểm mù của {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Mức thành thạo theo chủ đề/kỹ năng từ bài tập và ván game thật của con
              {data.class?.name ? ` · Lớp ${data.class.name}` : ""}.
            </p>
          </div>

          {!data.hasData && (
            <EmptyState
              icon={<Flame className="w-10 h-10 text-[#D97706]" />}
              title="Chưa có dữ liệu làm bài"
              subtitle="Khi con làm bài tập hoặc chơi game học tập, bản đồ nhiệt sẽ hiện mức thành thạo từng chủ đề tại đây."
            />
          )}

          {data.alerts?.length > 0 && (
            <div className="space-y-2">
              {data.alerts.map((a, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
                    a.type === "red"
                      ? "bg-red-50 border-red-200 text-red-700"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {a.text}
                </div>
              ))}
            </div>
          )}

          {data.hasData && (
            <div className={`${cardCls} p-5`}>
              <h2 className="font-bold text-[#1E293B] mb-3">Theo chủ đề / kỹ năng</h2>
              <div className="space-y-3">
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
                      <div key={topic.key} className="flex flex-wrap items-center gap-3">
                        <div className="flex-1 min-w-[180px]">
                          <p className="font-semibold text-sm text-[#1E293B]">{topic.label}</p>
                          <p className="text-xs text-[#64748B]">
                            {cell
                              ? `${cell.correct}/${cell.answered} câu đúng · ${cell.sessions} lượt làm${cell.avgResponseSec != null ? ` · TB ${cell.avgResponseSec}s/câu` : ""}`
                              : "Chưa làm câu nào ở chủ đề này"}
                          </p>
                        </div>
                        <div className="w-36 h-2.5 rounded-full bg-slate-100 overflow-hidden shrink-0">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${cell?.accuracy || 0}%`, background: meta.bar }}
                          />
                        </div>
                        <span className="text-sm font-bold text-[#1E293B] w-12 text-right shrink-0">
                          {cell ? `${cell.accuracy}%` : "—"}
                        </span>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${meta.chip}`}>
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {data.questionStats?.length > 0 && (
            <div className={`${cardCls} p-5`}>
              <h2 className="font-bold text-[#1E293B] mb-1">Câu con hay sai nhất</h2>
              <p className="text-xs text-[#64748B] mb-3">Để bố/mẹ ôn lại cùng con đúng những câu này.</p>
              <div className="space-y-2">
                {data.questionStats.slice(0, 10).map((q) => (
                  <div key={q.questionId} className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[#1E293B] leading-snug">{q.content || "(Câu hỏi không có nội dung chữ)"}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{q.topicKey}</p>
                    </div>
                    <span className="text-xs font-bold text-red-600 shrink-0">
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

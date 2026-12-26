import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState } from "../../../components/ui";
import { gradeForAgeCode } from "../../../lib/ageCodes.js";
import { cardCls } from "./parentStyles.js";
import { fmtDateTime } from "./fmtDateTime.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import AssignmentDetailModal from "./AssignmentDetailModal.jsx";

// ── Bài tập cô giáo đã giao cho con ───────────────────────────────────────
export default function AssignmentsSection({ child }) {
  const { data, loading, error, reload } = useChildData(child.id, parentApi.childAssignments);
  const [filter, setFilter] = useState("all");
  const [detailFor, setDetailFor] = useState(null); // bài đã nộp đang xem chi tiết
  const rows = data?.assignments || [];
  const counts = {
    all: rows.length,
    todo: rows.filter((a) => !a.submission && !a.overdue && a.status !== "CLOSED").length,
    overdue: rows.filter((a) => !a.submission && a.overdue).length,
    done: rows.filter((a) => a.submission).length,
  };
  const visible = rows.filter((a) => filter === "all" || (filter === "done" ? a.submission : filter === "overdue" ? (!a.submission && a.overdue) : (!a.submission && !a.overdue && a.status !== "CLOSED")));
  return (
    <SectionState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div className="edu-space-y-4">
          <div>
            <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Bài tập đã giao cho {child.name}</h1>
            <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">
              Bài cô giáo giao cho lớp{data.class?.name ? ` ${data.class.name}` : ""} và trạng thái nộp của con.
            </p>
          </div>
          {!data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="edu-w-10 edu-h-10 edu-text-3b82f6" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Bài tập giao theo lớp học cụ thể sẽ hiện khi con được xếp lớp; bài giao riêng cho con vẫn hiện ở dưới."
            />
          )}
          {data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="edu-w-10 edu-h-10 edu-text-3b82f6" />}
              title="Chưa có bài tập nào được giao"
              subtitle="Khi cô giáo giao bài cho lớp, bài sẽ hiện tại đây kèm hạn nộp."
            />
          )}
          {rows.length > 0 && (
            <div className="edu-flex edu-flex-wrap edu-gap-2" role="tablist" aria-label="Lọc bài tập">
              {[["all","Tất cả"],["todo","Chưa nộp"],["overdue","Quá hạn"],["done","Đã nộp"]].map(([id,label]) => (
                <button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                  className={`edu-px-3-5 edu-py-2 edu-rounded-full edu-text-xs edu-font-bold edu-border ${filter===id ? "edu-bg-3b82f6 edu-text-white edu-border-3b82f6" : "edu-bg-white edu-text-1e293b edu-border-slate-200"}`}>
                  {label} ({counts[id]})
                </button>
              ))}
            </div>
          )}
          {rows.length > 0 && visible.length === 0 && <p className="edu-text-sm edu-text-64748b">Không có bài tập nào ở mục này.</p>}
          <div className="edu-space-y-2-5">
            {visible.map((a) => {
              const sub = a.submission;
              const chip = sub
                ? { label: `Đã nộp · ${sub.score ?? "—"} điểm`, cls: "edu-bg-emerald-100 edu-text-emerald-700" }
                : a.overdue
                  ? { label: "Quá hạn, chưa nộp", cls: "edu-bg-red-100 edu-text-red-700" }
                  : a.status === "CLOSED"
                    ? { label: "Đã đóng, chưa nộp", cls: "edu-bg-slate-100 edu-text-slate-600" }
                    : { label: "Chưa nộp", cls: "edu-bg-amber-100 edu-text-amber-700" };
              return (
                <div key={a.id} className={`${cardCls} edu-p-4 edu-flex edu-flex-wrap edu-items-center edu-gap-3`}>
                  <div className="edu-flex-1 edu-min-w-220px">
                    <p className="edu-font-bold edu-text-15px edu-text-1e293b edu-leading-snug">
                      {a.title}
                      {a.isExam && <span className="edu-ml-2 edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-violet-100 edu-text-violet-700 edu-text-10px edu-font-bold edu-uppercase">Bài kiểm tra</span>}
                    </p>
                    <p className="edu-text-xs edu-text-64748b edu-mt-0-5-f8e47d">
                      {a.subject ? `${a.subject} · ` : ""}{a.questionCount} câu
                      {a.deadline ? ` · Hạn nộp ${fmtDateTime(a.deadline)}` : " · Không có hạn nộp"}
                      {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · Đúng ${sub.correctCount}/${sub.totalQuestions} câu${sub.attempts > 1 ? ` · ${sub.attempts} lượt nộp` : ""}` : ""}
                    </p>
                  </div>
                  <span className={`edu-px-3 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-bold edu-shrink-0 ${chip.cls}`}>{chip.label}</span>
                  {sub && (
                    <button
                      onClick={() => setDetailFor(a)}
                      className="edu-px-3-5 edu-py-2 edu-rounded-full edu-text-xs edu-font-bold edu-bg-3b82f6 edu-text-white edu-shrink-0 edu-hover-bg-2563eb edu-active-scale-95 edu-transition"
                    >
                      Xem bài làm
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {detailFor && (
        <AssignmentDetailModal child={child} assignment={detailFor} onClose={() => setDetailFor(null)} />
      )}
    </SectionState>
  );
}

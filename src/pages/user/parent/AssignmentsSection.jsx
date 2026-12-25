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
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Bài tập đã giao cho {child.name}</h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Bài cô giáo giao cho lớp{data.class?.name ? ` ${data.class.name}` : ""} và trạng thái nộp của con.
            </p>
          </div>
          {!data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="w-10 h-10 text-[#3B82F6]" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Bài tập giao theo lớp học cụ thể sẽ hiện khi con được xếp lớp; bài giao riêng cho con vẫn hiện ở dưới."
            />
          )}
          {data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="w-10 h-10 text-[#3B82F6]" />}
              title="Chưa có bài tập nào được giao"
              subtitle="Khi cô giáo giao bài cho lớp, bài sẽ hiện tại đây kèm hạn nộp."
            />
          )}
          {rows.length > 0 && (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc bài tập">
              {[["all","Tất cả"],["todo","Chưa nộp"],["overdue","Quá hạn"],["done","Đã nộp"]].map(([id,label]) => (
                <button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold border ${filter===id ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}>
                  {label} ({counts[id]})
                </button>
              ))}
            </div>
          )}
          {rows.length > 0 && visible.length === 0 && <p className="text-sm text-[#64748B]">Không có bài tập nào ở mục này.</p>}
          <div className="space-y-2.5">
            {visible.map((a) => {
              const sub = a.submission;
              const chip = sub
                ? { label: `Đã nộp · ${sub.score ?? "—"} điểm`, cls: "bg-emerald-100 text-emerald-700" }
                : a.overdue
                  ? { label: "Quá hạn, chưa nộp", cls: "bg-red-100 text-red-700" }
                  : a.status === "CLOSED"
                    ? { label: "Đã đóng, chưa nộp", cls: "bg-slate-100 text-slate-600" }
                    : { label: "Chưa nộp", cls: "bg-amber-100 text-amber-700" };
              return (
                <div key={a.id} className={`${cardCls} p-4 flex flex-wrap items-center gap-3`}>
                  <div className="flex-1 min-w-[220px]">
                    <p className="font-bold text-[15px] text-[#1E293B] leading-snug">
                      {a.title}
                      {a.isExam && <span className="ml-2 px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold uppercase">Bài kiểm tra</span>}
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {a.subject ? `${a.subject} · ` : ""}{a.questionCount} câu
                      {a.deadline ? ` · Hạn nộp ${fmtDateTime(a.deadline)}` : " · Không có hạn nộp"}
                      {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · Đúng ${sub.correctCount}/${sub.totalQuestions} câu${sub.attempts > 1 ? ` · ${sub.attempts} lượt nộp` : ""}` : ""}
                    </p>
                  </div>
                  <span className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${chip.cls}`}>{chip.label}</span>
                  {sub && (
                    <button
                      onClick={() => setDetailFor(a)}
                      className="px-3.5 py-2 rounded-full text-xs font-bold bg-[#3B82F6] text-white shrink-0 hover:bg-[#2563EB] active:scale-95 transition"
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

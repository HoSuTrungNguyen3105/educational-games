import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { fmtDateTime } from "./fmtDateTime.js";

/** Modal chi tiết từng câu bài con đã nộp: câu hỏi, đáp án của con,
 * đáp án đúng, đúng/sai. Nhiều lượt nộp thì chọn lượt để xem. */
export default function AssignmentDetailModal({ child, assignment, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    let alive = true;
    parentApi.childAssignmentDetail(child.id, assignment.id)
      .then((r) => { if (alive) setData(r); })
      .catch((e) => { if (alive) setError(e.message || "Không tải được bài làm của con"); });
    return () => { alive = false; };
  }, [child.id, assignment.id]);

  const attempts = data?.submissions?.length ? data.submissions : null;
  const current = attempts ? attempts[Math.min(attemptIdx, attempts.length - 1)] : null;
  const detail = current?.detail || data?.detail || [];
  const sub = current?.submission || data?.submission;
  const correctCount = detail.filter((d) => d.isCorrect).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Bài làm: ${assignment.title}`}
      >
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg text-[#1E293B] leading-snug">{assignment.title}</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Bài làm của {child.name}
              {assignment.subject ? ` · ${assignment.subject}` : ""}
              {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · ${sub.score ?? "—"} điểm · Đúng ${correctCount}/${detail.length} câu` : ""}
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        {attempts && attempts.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {attempts.map((s, i) => (
              <button
                key={i}
                onClick={() => setAttemptIdx(i)}
                aria-pressed={attemptIdx === i}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${attemptIdx === i ? "bg-[#3B82F6] text-white border-[#3B82F6]" : "bg-white text-[#1E293B] border-slate-200"}`}
              >
                Lượt {attempts.length - i} · {s.submission?.score ?? "—"} điểm
              </button>
            ))}
          </div>
        )}

        {!data && !error && <p className="py-10 text-center text-sm text-[#64748B] animate-pulse">Đang tải bài làm của con…</p>}
        {error && <p className="py-8 text-center text-sm font-semibold text-red-500">{error}</p>}
        {data && detail.length === 0 && (
          <p className="py-8 text-center text-sm text-[#64748B]">Bài này không có câu hỏi chi tiết để hiển thị.</p>
        )}

        <ol className="mt-4 space-y-2.5">
          {detail.map((d, i) => (
            <li
              key={d.questionId || i}
              className={`rounded-2xl border p-3.5 ${d.isCorrect ? "border-emerald-200 bg-emerald-50/60" : "border-red-200 bg-red-50/60"}`}
            >
              <div className="flex items-start gap-2">
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white ${d.isCorrect ? "bg-emerald-500" : "bg-red-500"}`}>
                  {i + 1}
                </span>
                <p className="flex-1 font-semibold text-sm text-[#1E293B] leading-snug">{d.question || `Câu ${i + 1}`}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${d.isCorrect ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                  {d.isCorrect ? "Đúng" : "Sai"}
                </span>
              </div>
              <div className="mt-2 pl-8 text-sm space-y-0.5">
                <p className="text-[#334155]">
                  <span className="font-semibold">Con trả lời:</span>{" "}
                  {d.userAnswer != null && d.userAnswer !== "" ? String(d.userAnswer) : <em className="text-slate-400">chưa trả lời</em>}
                </p>
                {!d.isCorrect && d.correctAnswer != null && (
                  <p className="text-emerald-700">
                    <span className="font-semibold">Đáp án đúng:</span> {String(d.correctAnswer)}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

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
    <div className="edu-fixed edu-inset-0 edu-z-50 edu-flex edu-items-end edu-sm-items-center edu-justify-center edu-bg-black-45 edu-p-0 edu-sm-p-4" onClick={onClose}>
      <div
        className="edu-w-full edu-max-w-2xl edu-max-h-92vh edu-overflow-y-auto edu-rounded-t-3xl edu-sm-rounded-3xl edu-bg-white edu-p-5 edu-shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Bài làm: ${assignment.title}`}
      >
        <div className="edu-flex edu-items-start edu-gap-3">
          <div className="edu-flex-1 edu-min-w-0-179d12">
            <h2 className="edu-font-bold edu-text-lg edu-text-1e293b edu-leading-snug">{assignment.title}</h2>
            <p className="edu-text-xs edu-text-64748b edu-mt-0-5-f8e47d">
              Bài làm của {child.name}
              {assignment.subject ? ` · ${assignment.subject}` : ""}
              {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · ${sub.score ?? "—"} điểm · Đúng ${correctCount}/${detail.length} câu` : ""}
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="edu-grid edu-h-9 edu-w-9 edu-shrink-0 edu-place-items-center edu-rounded-full edu-bg-slate-100 edu-text-slate-500 edu-hover-text-slate-800">
            <X className="edu-w-4 edu-h-4" />
          </button>
        </div>

        {attempts && attempts.length > 1 && (
          <div className="edu-mt-3 edu-flex edu-flex-wrap edu-gap-2">
            {attempts.map((s, i) => (
              <button
                key={i}
                onClick={() => setAttemptIdx(i)}
                aria-pressed={attemptIdx === i}
                className={`edu-px-3 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-bold edu-border ${attemptIdx === i ? "edu-bg-3b82f6 edu-text-white edu-border-3b82f6" : "edu-bg-white edu-text-1e293b edu-border-slate-200"}`}
              >
                Lượt {attempts.length - i} · {s.submission?.score ?? "—"} điểm
              </button>
            ))}
          </div>
        )}

        {!data && !error && <p className="edu-py-10 edu-text-center edu-text-sm edu-text-64748b edu-animate-pulse">Đang tải bài làm của con…</p>}
        {error && <p className="edu-py-8 edu-text-center edu-text-sm edu-font-semibold edu-text-red-500">{error}</p>}
        {data && detail.length === 0 && (
          <p className="edu-py-8 edu-text-center edu-text-sm edu-text-64748b">Bài này không có câu hỏi chi tiết để hiển thị.</p>
        )}

        <ol className="edu-mt-4 edu-space-y-2-5">
          {detail.map((d, i) => (
            <li
              key={d.questionId || i}
              className={`edu-rounded-2xl edu-border edu-p-3-5 ${d.isCorrect ? "edu-border-emerald-200 edu-bg-emerald-50-60" : "edu-border-red-200 edu-bg-red-50-60"}`}
            >
              <div className="edu-flex edu-items-start edu-gap-2">
                <span className={`edu-mt-0-5-f8e47d edu-grid edu-h-6 edu-w-6 edu-shrink-0 edu-place-items-center edu-rounded-full edu-text-11px edu-font-extrabold edu-text-white ${d.isCorrect ? "edu-bg-emerald-500" : "edu-bg-red-500"}`}>
                  {i + 1}
                </span>
                <p className="edu-flex-1 edu-font-semibold edu-text-sm edu-text-1e293b edu-leading-snug">{d.question || `Câu ${i + 1}`}</p>
                <span className={`edu-shrink-0 edu-rounded-full edu-px-2-5 edu-py-1 edu-text-11px edu-font-bold ${d.isCorrect ? "edu-bg-emerald-100 edu-text-emerald-700" : "edu-bg-red-100 edu-text-red-700"}`}>
                  {d.isCorrect ? "Đúng" : "Sai"}
                </span>
              </div>
              <div className="edu-mt-2-2c9310 edu-pl-8 edu-text-sm edu-space-y-0-5">
                <p className="edu-text-334155">
                  <span className="edu-font-semibold">Con trả lời:</span>{" "}
                  {d.userAnswer != null && d.userAnswer !== "" ? String(d.userAnswer) : <em className="edu-text-slate-400">chưa trả lời</em>}
                </p>
                {!d.isCorrect && d.correctAnswer != null && (
                  <p className="edu-text-emerald-700">
                    <span className="edu-font-semibold">Đáp án đúng:</span> {String(d.correctAnswer)}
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

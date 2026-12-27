import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { fmtDateTime } from "./fmtDateTime.js";

import { Button } from "../../../components/ui";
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
  const submitted = data?.submitted !== false && !!sub;
  const correctCount = detail.filter((d) => d.isCorrect).length;

  return (
    <div className="assignment-detail-modal__layout admin-flex-row admin-bg-surface admin-accent-surface" onClick={onClose}>
      <div
        className="assignment-detail-modal__panel admin-flat-shadow admin-bg-surface"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết bài tập: ${assignment.title}`}
      >
        <div className="assignment-detail-modal__layout--2 admin-flex-row">
          <div className="assignment-detail-modal__block admin-flex-grow admin-min-width-zero">
            <h2 className="assignment-detail-modal__section-title">{assignment.title}</h2>
            <p className="assignment-detail-modal__text">
              {submitted ? `Bài làm của ${child.name}` : `Xem trước chỉ đọc · ${child.name} chưa nộp`}
              {assignment.subject ? ` · ${assignment.subject}` : ""}
              {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · ${sub.score ?? "—"} điểm · Đúng ${correctCount}/${detail.length} câu` : " · Đáp án đúng chỉ hiện sau khi con nộp"}
            </p>
          </div>
          <Button onClick={onClose} aria-label="Đóng" className="assignment-detail-modal__button admin-bg-surface admin-pill">
            <X className="assignment-detail-modal__x" />
          </Button>
        </div>

        {attempts && attempts.length > 1 && (
          <div className="assignment-detail-modal__layout--3 admin-flex-row">
            {attempts.map((s, i) => (
              <Button
                key={i}
                onClick={() => setAttemptIdx(i)}
                aria-pressed={attemptIdx === i}
                className={`assignment-detail-modal__button--2 admin-pill ${attemptIdx === i ? "assignment-detail-modal__button--3 admin-white-text admin-bg-surface" : "assignment-detail-modal__button--4 admin-bg-surface"}`}
              >
                Lượt {attempts.length - i} · {s.submission?.score ?? "—"} điểm
              </Button>
            ))}
          </div>
        )}

        {!data && !error && <p className="assignment-detail-modal__text--2">Đang tải chi tiết bài tập…</p>}
        {error && <p className="assignment-detail-modal__text--3">{error}</p>}
        {data && detail.length === 0 && (
          <p className="assignment-detail-modal__text--4">Bài này không có câu hỏi chi tiết để hiển thị.</p>
        )}

        <ol className="assignment-detail-modal__list">
          {detail.map((d, i) => (
            <li
              key={d.questionId || i}
              className={`assignment-detail-modal__list-item ${!submitted ? "assignment-detail-modal__list-item--preview" : d.isCorrect ? "assignment-detail-modal__list-item--2 admin-bg-surface admin-accent-surface" : "assignment-detail-modal__list-item--3 admin-border-danger admin-bg-surface admin-accent-surface"}`}
            >
              <div className="assignment-detail-modal__layout--4 admin-flex-row">
                <span className={`assignment-detail-modal__text--5 admin-white-text admin-pill ${!submitted ? "assignment-detail-modal__text--preview" : d.isCorrect ? "assignment-detail-modal__text--6 admin-bg-surface admin-accent-surface" : "assignment-detail-modal__text--7 admin-bg-surface admin-accent-surface"}`}>
                  {i + 1}
                </span>
                <p className="assignment-detail-modal__text--8 admin-flex-grow">{d.question || `Câu ${i + 1}`}</p>
                <span className={`assignment-detail-modal__text--9 admin-pill ${!submitted ? "assignment-detail-modal__text--preview" : d.isCorrect ? "assignment-detail-modal__text--10 admin-bg-surface admin-accent-surface" : "assignment-detail-modal__text--11 admin-bg-surface admin-accent-surface"}`}>
                  {!submitted ? "Chưa nộp" : d.isCorrect ? "Đúng" : "Sai"}
                </span>
              </div>
              {!!d.options?.length && (
                <ul className="assignment-detail-modal__options">
                  {d.options.map((option, optionIndex) => <li key={optionIndex}>{String(option)}</li>)}
                </ul>
              )}
              {submitted && <div className="assignment-detail-modal__text--12">
                <p className="assignment-detail-modal__text--13">
                  <span className="assignment-detail-modal__text--14">Con trả lời:</span>{" "}
                  {d.userAnswer != null && d.userAnswer !== "" ? String(d.userAnswer) : <em className="assignment-detail-modal__emphasis">chưa trả lời</em>}
                </p>
                {!d.isCorrect && d.correctAnswer != null && (
                  <p className="assignment-detail-modal__text--15">
                    <span className="assignment-detail-modal__text--14">Đáp án đúng:</span> {String(d.correctAnswer)}
                  </p>
                )}
              </div>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

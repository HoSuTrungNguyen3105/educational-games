import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { parentApi } from "../../../services/parentApi.js";
import { EmptyState, Button } from "../../../components/ui";
import { gradeForAgeCode } from "../../../lib/ageCodes.js";
import { cardCls } from "./parentStyles.js";
import { fmtDateTime } from "./fmtDateTime.js";
import SectionState from "./SectionState.jsx";
import { useChildData } from "./useChildData.js";
import AssignmentDetailModal from "./AssignmentDetailModal.jsx";
import RemindChildButton from "./RemindChildButton.jsx";

// ── Bài tập cô giáo đã giao cho con ───────────────────────────────────────
export default function AssignmentsSection({ child, showToast }) {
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
        <div className="assignments-section__block">
          <div>
            <h1 className="assignments-section__title">Bài tập đã giao cho {child.name}</h1>
            <p className="assignments-section__text">
              Bài cô giáo giao cho lớp{data.class?.name ? ` ${data.class.name}` : ""} và trạng thái nộp của con.
            </p>
          </div>
          {!data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="assignments-section__empty-state" />}
              title={gradeForAgeCode(child.ageCode) ? `Con đang học Lớp ${gradeForAgeCode(child.ageCode)}, chưa xếp lớp học cụ thể` : "Con chưa vào lớp nào"}
              subtitle="Bài tập giao theo lớp học cụ thể sẽ hiện khi con được xếp lớp; bài giao riêng cho con vẫn hiện ở dưới."
            />
          )}
          {data.class && data.assignments.length === 0 && (
            <EmptyState
              icon={<ClipboardList className="assignments-section__empty-state" />}
              title="Chưa có bài tập nào được giao"
              subtitle="Khi cô giáo giao bài cho lớp, bài sẽ hiện tại đây kèm hạn nộp."
            />
          )}
          {rows.length > 0 && (
            <div className="assignments-section__layout admin-flex-row" role="tablist" aria-label="Lọc bài tập">
              {[["all","Tất cả"],["todo","Chưa nộp"],["overdue","Quá hạn"],["done","Đã nộp"]].map(([id,label]) => (
                <Button key={id} onClick={() => setFilter(id)} aria-pressed={filter===id}
                  className={`assignments-section__button admin-pill ${filter===id ? "assignments-section__button--2 admin-white-text admin-bg-surface" : "assignments-section__button--3 admin-bg-surface"}`}>
                  {label} ({counts[id]})
                </Button>
              ))}
            </div>
          )}
          {rows.length > 0 && visible.length === 0 && <p className="assignments-section__text--2">Không có bài tập nào ở mục này.</p>}
          <div className="assignments-section__block--2">
            {visible.map((a) => {
              const sub = a.submission;
              const chip = sub
                ? { label: `Đã nộp · ${sub.score ?? "—"} điểm`, cls: "assignments-section__cls admin-bg-surface admin-accent-surface" }
                : a.overdue
                  ? { label: "Quá hạn, chưa nộp", cls: "assignments-section__cls--2 admin-bg-surface admin-accent-surface" }
                  : a.status === "CLOSED"
                    ? { label: "Đã đóng, chưa nộp", cls: "assignments-section__cls--3 admin-bg-surface" }
                    : { label: "Chưa nộp", cls: "assignments-section__cls--4 admin-bg-surface admin-accent-surface" };
              return (
                <div key={a.id} className={`${cardCls} assignments-section__layout--2 admin-flex-row`}>
                  <div className="assignments-section__block--3 admin-flex-grow">
                    <p className="assignments-section__text--3">
                      {a.title}
                      {a.isExam && <span className="assignments-section__badge admin-bg-surface admin-accent-surface admin-pill">Bài kiểm tra</span>}
                    </p>
                    <p className="assignments-section__text--4">
                      {a.subject ? `${a.subject} · ` : ""}{a.questionCount} câu
                      {a.deadline ? ` · Hạn nộp ${fmtDateTime(a.deadline)}` : " · Không có hạn nộp"}
                      {sub ? ` · Nộp lúc ${fmtDateTime(sub.submittedAt)} · Đúng ${sub.correctCount}/${sub.totalQuestions} câu${sub.attempts > 1 ? ` · ${sub.attempts} lượt nộp` : ""}` : ""}
                    </p>
                  </div>
                  <span className={`assignments-section__text--5 admin-pill ${chip.cls}`}>{chip.label}</span>
                  <Button
                    onClick={() => setDetailFor(a)}
                    className="assignments-section__button--4 admin-white-text admin-bg-surface admin-pill"
                  >
                    {sub ? "Xem bài làm" : "Xem chi tiết"}
                  </Button>
                  {!sub && a.status !== "CLOSED" && (
                    <RemindChildButton childId={child.id} kind="assignment" refId={a.id} reminder={a.reminder} showToast={showToast} label="Nhắc con làm" />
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

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, Gamepad2, Users } from "lucide-react";
import { ErrorState, Loader, Modal, Button } from "../../../components/ui";
import { lessonService } from "../../../services/lessonService.js";
import { formatDateTimeVN } from "../../../lib/formatVi.js";

// LessonProgressModal — tiến độ học sinh theo bài cho giáo viên (đợt nâng
// cấp AI Studio, mục (e) trong phân tích khoảng thiếu). Mở từ danh sách
// bài học; dữ liệu từ GET /api/lessons/:id/progress (chỉ chủ sở hữu/admin
// đọc được — server kiểm tra qua loadOwnedLesson). Collection
// lessonProgress vốn đã ghi từ đợt 3 (check/complete/played) nhưng trước
// đợt này giáo viên không có màn hình nào để xem.

function fmtDate(iso) {
  return formatDateTimeVN(iso);
}

export default function LessonProgressModal({ lesson, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await lessonService.getStudentProgress(lesson.id);
      setData(res);
      setError("");
    } catch (e) {
      setError(e?.message || "Không tải được tiến độ học sinh");
    }
  }, [lesson.id]);

  // Nạp dữ liệu khi mở modal — pattern chuẩn của codebase (xem
  // StudioLessons.jsx); tắt rule cho effect nạp dữ liệu này.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load, reloadKey]);

  const students = data?.students || [];

  return (
    <Modal onClose={onClose} wide>
      <h3 className="studio-lesson-progress-modal__subsection-title">Tiến độ học sinh</h3>
      <p className="studio-lesson-progress-modal__text admin-muted-text">
        Bài học: <b className="studio-lesson-progress-modal__text--2">{lesson.title || "(Chưa có tên)"}</b>
      </p>

      {error ? (
        <ErrorState subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !data ? (
        <div className="studio-lesson-progress-modal__layout admin-flex-row"><Loader label="Đang tải tiến độ..." /></div>
      ) : (
        <>
          <div className="studio-lesson-progress-modal__layout--2 admin-flex-row">
            <span className="studio-lesson-progress-modal__badge admin-bg-surface admin-pill">
              <Users className="studio-lesson-progress-modal__users" /> {data.studentCount} học sinh đã học
            </span>
            <span className="studio-lesson-progress-modal__badge--2 admin-bg-surface admin-pill">
              <CheckCircle2 className="studio-lesson-progress-modal__check-circle2" /> {data.completedCount} đã hoàn thành
            </span>
            <span className="studio-lesson-progress-modal__badge--3 admin-bg-surface admin-pill">
              {data.totalQuestions} câu hỏi{data.totalGames > 0 ? ` · ${data.totalGames} trò chơi` : ""}
            </span>
          </div>

          {students.length === 0 ? (
            <div className="studio-lesson-progress-modal__text--3">
              <CircleDashed className="studio-lesson-progress-modal__circle-dashed" />
              <p className="studio-lesson-progress-modal__text--4 admin-muted-text">
                Chưa có học sinh nào học bài này.
                {lesson.status !== "published" && " Bài đang là bản nháp — xuất bản để học sinh nhìn thấy bài."}
              </p>
            </div>
          ) : (
            <div className="studio-lesson-progress-modal__panel">
              <table className="studio-lesson-progress-modal__table">
                <thead>
                  <tr className="studio-lesson-progress-modal__table-row admin-muted-text admin-bg-surface">
                    <th className="studio-lesson-progress-modal__header-cell">Học sinh</th>
                    <th className="studio-lesson-progress-modal__header-cell">Đúng</th>
                    <th className="studio-lesson-progress-modal__header-cell">Lượt thử</th>
                    <th className="studio-lesson-progress-modal__header-cell">Đã chơi game</th>
                    <th className="studio-lesson-progress-modal__header-cell">Trạng thái</th>
                    <th className="studio-lesson-progress-modal__header-cell">Học gần nhất</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.userId} className="studio-lesson-progress-modal__table-row--2">
                      <td className="studio-lesson-progress-modal__cell">
                        <span className="studio-lesson-progress-modal__text--5">
                          {s.student?.name || s.student?.username || s.userId}
                        </span>
                        {s.student?.username && s.student?.name && (
                          <span className="studio-lesson-progress-modal__text--6 admin-muted-text">@{s.student.username}</span>
                        )}
                      </td>
                      <td className="studio-lesson-progress-modal__cell--2">
                        {data.totalQuestions > 0 ? `${s.correctCount}/${data.totalQuestions} câu` : "—"}
                      </td>
                      <td className="studio-lesson-progress-modal__cell--2">{s.attempts}</td>
                      <td className="studio-lesson-progress-modal__cell--2">
                        {data.totalGames > 0 ? (
                          <span className="studio-lesson-progress-modal__text--7">
                            <Gamepad2 className="studio-lesson-progress-modal__gamepad2 admin-muted-text" /> {s.playedGameCount}/{data.totalGames}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="studio-lesson-progress-modal__cell">
                        {s.completed ? (
                          <span className="studio-lesson-progress-modal__badge--4 admin-bg-surface admin-pill">
                            <CheckCircle2 className="studio-lesson-progress-modal__check-circle2--2" /> Đã hoàn thành
                          </span>
                        ) : (
                          <span className="studio-lesson-progress-modal__badge--5 admin-bg-surface admin-pill">
                            Đang học
                          </span>
                        )}
                      </td>
                      <td className="studio-lesson-progress-modal__cell--3">{fmtDate(s.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="studio-lesson-progress-modal__layout--3 admin-flex-row">
            <Button type="button" onClick={onClose}
              className="studio-lesson-progress-modal__button admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">Đóng</Button>
          </div>
        </>
      )}
    </Modal>
  );
}

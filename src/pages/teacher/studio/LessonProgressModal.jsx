import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, Gamepad2, Users } from "lucide-react";
import { ErrorState, Loader, Modal } from "../../../components/ui";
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
      <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-1">Tiến độ học sinh</h3>
      <p className="edu-text-sm edu-text-8a7c63 edu-mb-4 edu-truncate">
        Bài học: <b className="edu-text-ink">{lesson.title || "(Chưa có tên)"}</b>
      </p>

      {error ? (
        <ErrorState subtitle={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !data ? (
        <div className="edu-py-10 edu-flex edu-justify-center"><Loader label="Đang tải tiến độ..." /></div>
      ) : (
        <>
          <div className="edu-flex edu-flex-wrap edu-gap-2 edu-mb-4">
            <span className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-px-3 edu-py-1-5 edu-text-13px edu-font-semibold edu-bg-eaf1fe edu-text-1d4ed8">
              <Users className="edu-w-4 edu-h-4" /> {data.studentCount} học sinh đã học
            </span>
            <span className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-px-3 edu-py-1-5 edu-text-13px edu-font-semibold edu-bg-dbf1ee edu-text-0c5b52">
              <CheckCircle2 className="edu-w-4 edu-h-4" /> {data.completedCount} đã hoàn thành
            </span>
            <span className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-px-3 edu-py-1-5 edu-text-13px edu-font-semibold edu-bg-efe6d2 edu-text-5b4a12">
              {data.totalQuestions} câu hỏi{data.totalGames > 0 ? ` · ${data.totalGames} trò chơi` : ""}
            </span>
          </div>

          {students.length === 0 ? (
            <div className="edu-text-center edu-py-10">
              <CircleDashed className="edu-w-10 edu-h-10 edu-mx-auto edu-text-c9bba0 edu-mb-2" />
              <p className="edu-text-sm edu-text-8a7c63">
                Chưa có học sinh nào học bài này.
                {lesson.status !== "published" && " Bài đang là bản nháp — xuất bản để học sinh nhìn thấy bài."}
              </p>
            </div>
          ) : (
            <div className="edu-overflow-x-auto edu-max-h-55vh edu-overflow-y-auto edu-rounded-10px edu-border edu-border-e7d9be">
              <table className="edu-w-full edu-text-13-5px edu-min-w-560px">
                <thead>
                  <tr className="edu-bg-fffbf2 edu-text-left edu-text-8a7c63">
                    <th className="edu-px-3 edu-py-2 edu-font-semibold">Học sinh</th>
                    <th className="edu-px-3 edu-py-2 edu-font-semibold">Đúng</th>
                    <th className="edu-px-3 edu-py-2 edu-font-semibold">Lượt thử</th>
                    <th className="edu-px-3 edu-py-2 edu-font-semibold">Đã chơi game</th>
                    <th className="edu-px-3 edu-py-2 edu-font-semibold">Trạng thái</th>
                    <th className="edu-px-3 edu-py-2 edu-font-semibold">Học gần nhất</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.userId} className="edu-border-t edu-border-e7d9be-70">
                      <td className="edu-px-3 edu-py-2-5">
                        <span className="edu-block edu-font-semibold edu-text-ink">
                          {s.student?.name || s.student?.username || s.userId}
                        </span>
                        {s.student?.username && s.student?.name && (
                          <span className="edu-block edu-text-12px edu-text-8a7c63">@{s.student.username}</span>
                        )}
                      </td>
                      <td className="edu-px-3 edu-py-2-5 edu-text-ink">
                        {data.totalQuestions > 0 ? `${s.correctCount}/${data.totalQuestions} câu` : "—"}
                      </td>
                      <td className="edu-px-3 edu-py-2-5 edu-text-ink">{s.attempts}</td>
                      <td className="edu-px-3 edu-py-2-5 edu-text-ink">
                        {data.totalGames > 0 ? (
                          <span className="edu-inline-flex edu-items-center edu-gap-1">
                            <Gamepad2 className="edu-w-4 edu-h-4 edu-text-8a7c63" /> {s.playedGameCount}/{data.totalGames}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="edu-px-3 edu-py-2-5">
                        {s.completed ? (
                          <span className="edu-inline-flex edu-items-center edu-gap-1 edu-rounded-full edu-px-2-5 edu-py-1 edu-text-12px edu-font-semibold edu-bg-dbf1ee edu-text-0c5b52">
                            <CheckCircle2 className="edu-w-3-5 edu-h-3-5" /> Đã hoàn thành
                          </span>
                        ) : (
                          <span className="edu-inline-flex edu-items-center edu-gap-1 edu-rounded-full edu-px-2-5 edu-py-1 edu-text-12px edu-font-semibold edu-bg-eaf1fe edu-text-1d4ed8">
                            Đang học
                          </span>
                        )}
                      </td>
                      <td className="edu-px-3 edu-py-2-5 edu-text-5b4a12">{fmtDate(s.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="edu-mt-4 edu-flex edu-justify-end">
            <button type="button" onClick={onClose}
              className="edu-px-4 edu-py-2 edu-rounded-full edu-text-sm edu-font-semibold edu-bg-ink edu-text-paper">Đóng</button>
          </div>
        </>
      )}
    </Modal>
  );
}

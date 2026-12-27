// pages/teacher/RemediationPackModal.jsx
//
// Hộp "Tạo gói ôn tập 1 chạm" (Đợt 2 — Gói can thiệp) mở từ trang Bản
// đồ nhiệt điểm mù. Giáo viên CHỌN NGUỒN câu hỏi cho gói:
//   · Bài học (Nguyên yêu cầu): danh sách bài học đã xuất bản từ
//     preview — bài liên quan chủ đề xếp trước, mỗi bài hiện số câu
//     trắc nghiệm trích được. Chọn một bài → gói lấy câu hỏi của bài
//     đó (server đưa vào ngân hàng theo chủ đề rồi giao bài đích danh).
//   · Hoặc câu hỏi ngân hàng: không chọn bài học nào → server trích
//     câu CƠ BẢN cùng chủ đề như trước (tối đa 10 câu).
// Cả hai nguồn đều trống/không dùng được → cảnh báo rõ và KHOÁ nút tạo
// (server cũng từ chối — không tạo gói rỗng).
// Tạo thành công → onCreated(result) để trang cha báo toast + hiện link
// mở bài; lỗi tạo → hiện ngay trong modal, không đóng modal.

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, PackagePlus, Search } from "lucide-react";
import { Loader, Modal, Button, Input } from "../../components/ui";
import { remediationService } from "../../services/api.js";

export default function RemediationPackModal({ classId, topic, students, onClose, onCreated }) {
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [lessonId, setLessonId] = useState(null);
  const [lessonQuery, setLessonQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    remediationService
      .preview(classId, topic)
      .then((d) => { if (!cancelled) setPreview(d); })
      .catch((e) => { if (!cancelled) setPreviewError(e?.message || "Không tải được dữ liệu tạo gói."); });
    return () => { cancelled = true; }
  }, [classId, topic]);

  const lessons = useMemo(() => preview?.lessons || [], [preview]);
  const shownLessons = useMemo(() => {
    const q = lessonQuery.trim().toLowerCase();
    if (!q) return lessons;
    return lessons.filter((l) =>
      String(l.title || "").toLowerCase().includes(q) ||
      String(l.subjectName || "").toLowerCase().includes(q));
  }, [lessons, lessonQuery]);
  const selectedLesson = lessons.find((l) => l.id === lessonId) || null;

  const noBankQuestions = !!preview && preview.willUse === 0;
  const lessonUnusable = !!selectedLesson && selectedLesson.questionCount === 0;
  const canCreate = !!preview && !creating &&
    (selectedLesson ? !lessonUnusable : !noBankQuestions);

  const create = async () => {
    setCreating(true);
    setCreateError("");
    try {
      const result = await remediationService.createPack({
        classId,
        topic,
        studentIds: students.map((s) => s.id),
        lessonId: selectedLesson ? selectedLesson.id : undefined,
      });
      onCreated(result);
    } catch (e) {
      setCreateError(e?.message || "Không tạo được gói ôn tập.");
      setCreating(false);
    }
  };

  return (
    <Modal onClose={creating ? undefined : onClose} dismissible={!creating}>
      <div className="remediation-pack-modal__layout admin-flex-row">
        <h2 className="remediation-pack-modal__section-title admin-flex-row">
          <span className="remediation-pack-modal__badge admin-white-text admin-bg-surface admin-accent-surface">
            <PackagePlus className="remediation-pack-modal__package-plus" />
          </span>
          Tạo gói ôn tập 1 chạm
        </h2>

        <dl className="remediation-pack-modal__layout--2 admin-flex-row">
          <div className="remediation-pack-modal__layout--3 admin-flex-row">
            <dt className="remediation-pack-modal__text">Chủ đề:</dt>
            <dd className="remediation-pack-modal__text--2">{topic}</dd>
          </div>
          <div className="remediation-pack-modal__layout--3 admin-flex-row">
            <dt className="remediation-pack-modal__text">Học sinh ({students.length}):</dt>
            <dd className="remediation-pack-modal__text--3">{students.map((s) => s.name).join(", ")}</dd>
          </div>
        </dl>

        {/* ── Chọn bài học cho học sinh ôn lại ─────────────────────── */}
        <div className="remediation-pack-modal__layout--4 admin-flex-row">
          <p className="remediation-pack-modal__text--4 admin-flex-row">
            <BookOpen className="remediation-pack-modal__book-open" />
            Chọn bài học cho học sinh ôn lại
          </p>
          <label className="remediation-pack-modal__label admin-flex-row admin-bg-surface">
            <Search className="remediation-pack-modal__search" />
            <Input variant="plain" eventChange
              type="text"
              value={lessonQuery}
              onChange={(e) => setLessonQuery(e.target.value)}
              placeholder="Tìm bài học theo tên hoặc môn…"
              className="remediation-pack-modal__field admin-bg-surface placeholder:edu-text-ink-soft"
            />
          </label>
          <div className="remediation-pack-modal__layout--5 admin-flex-row">
            <Button
              type="button"
              onClick={() => setLessonId(null)}
              className={`remediation-pack-modal__button ${
                lessonId === null
                  ? "remediation-pack-modal__button--2 admin-bg-surface admin-accent-surface"
                  : "remediation-pack-modal__button--3 admin-bg-surface"
              }`}
            >
              <span className="remediation-pack-modal__text--5">Không chọn bài học — dùng câu hỏi ngân hàng</span>
              <span className="remediation-pack-modal__text--6">
                {previewError
                  ? previewError
                  : !preview
                    ? "Đang đếm câu cơ bản cùng chủ đề…"
                    : preview.totalFound === 0
                      ? "Ngân hàng chưa có câu cơ bản nào cho chủ đề này"
                      : `Sẽ trích ${preview.willUse} câu cơ bản cùng chủ đề${preview.totalFound > preview.willUse ? ` (ngân hàng có ${preview.totalFound} câu)` : ""}`}
              </span>
            </Button>
            {preview && shownLessons.length === 0 && (
              <p className="remediation-pack-modal__text--7">
                {lessons.length === 0
                  ? "Chưa có bài học nào đã xuất bản."
                  : "Không có bài học nào khớp ô tìm kiếm."}
              </p>
            )}
            {shownLessons.map((l) => {
              const active = lessonId === l.id;
              return (
                <Button
                  key={l.id}
                  type="button"
                  onClick={() => setLessonId(l.id)}
                  className={`remediation-pack-modal__button ${
                    active
                      ? "remediation-pack-modal__button--2 admin-bg-surface admin-accent-surface"
                      : "remediation-pack-modal__button--3 admin-bg-surface"
                  }`}
                >
                  <span className="remediation-pack-modal__text--8 admin-flex-row">
                    <span className="remediation-pack-modal__text--9">{l.title || "(chưa đặt tên)"}</span>
                    {l.relevant && (
                      <span className="remediation-pack-modal__badge--2 admin-bg-surface admin-accent-surface admin-pill">
                        Liên quan chủ đề
                      </span>
                    )}
                  </span>
                  <span className="remediation-pack-modal__text--6">
                    {[l.subjectName, l.grade != null ? `Lớp ${l.grade}` : null].filter(Boolean).join(" · ")}
                    {" · "}
                    {l.questionCount > 0
                      ? `${l.questionCount} câu trắc nghiệm`
                      : "chưa có câu trắc nghiệm"}
                  </span>
                </Button>
              );
            })}
          </div>
          {lessonUnusable && (
            <p className="remediation-pack-modal__badge--3 admin-flex-row admin-bg-surface admin-accent-surface">
              <AlertTriangle className="remediation-pack-modal__alert-triangle" />
              Bài học này chưa có câu hỏi trắc nghiệm hợp lệ nào nên chưa tạo gói từ bài này được —
              hãy chọn bài học khác, hoặc bỏ chọn bài học để dùng câu hỏi ngân hàng.
            </p>
          )}
        </div>

        {/* ── Câu ngân hàng sẽ dùng (khi không chọn bài học) ───────── */}
        {!selectedLesson && preview && preview.questions.length > 0 && (
          <ul className="remediation-pack-modal__list admin-flex-row admin-bg-surface">
            {preview.questions.map((q) => (
              <li key={q.id} className="remediation-pack-modal__list-item">• {q.content || "(không có nội dung)"}</li>
            ))}
          </ul>
        )}

        {!selectedLesson && noBankQuestions && (
          <p className="remediation-pack-modal__badge--3 admin-flex-row admin-bg-surface admin-accent-surface">
            <AlertTriangle className="remediation-pack-modal__alert-triangle" />
            Ngân hàng chưa có câu hỏi cơ bản (độ khó dễ) nào cho chủ đề này.
            Hãy chọn một bài học ở trên để tạo gói từ câu hỏi của bài học,
            hoặc thêm câu hỏi cơ bản cho chủ đề này trong Ngân hàng câu hỏi rồi thử lại.
          </p>
        )}

        <p className="remediation-pack-modal__text--10">
          {selectedLesson
            ? <>Gói sẽ lấy tối đa {Math.min(selectedLesson.questionCount, 10)} câu trắc nghiệm từ bài
              “{selectedLesson.title}”, giao đích danh cho nhóm học sinh trên (làm lại tự do,
              không hạn nộp), kèm thông báo ngay và nhắc ôn lại sau 3 ngày và 7 ngày.</>
            : <>Gói sẽ được giao đích danh cho nhóm học sinh trên (làm lại tự do, không hạn nộp),
              kèm thông báo ngay và nhắc ôn lại sau 3 ngày và 7 ngày.</>}
        </p>

        {createError && (
          <p className="remediation-pack-modal__badge--4 admin-bg-surface admin-accent-surface">{createError}</p>
        )}

        <div className="remediation-pack-modal__layout--6 admin-flex-row">
          <Button
            type="button"
            className="remediation-pack-modal__button--4"
            onClick={onClose}
            disabled={creating}
          >
            Huỷ
          </Button>
          <Button
            type="button"
            className="remediation-pack-modal__button--5 admin-white-text admin-bg-surface admin-accent-surface"
            onClick={create}
            disabled={!canCreate}
          >
            {creating ? <Loader /> : null}
            {creating ? "Đang tạo gói…" : "Tạo gói ôn tập"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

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
import { Loader, Modal } from "../../components/ui";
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
      <div className="edu-flex edu-flex-col edu-gap-4">
        <h2 className="edu-font-display edu-font-bold edu-text-xl edu-text-ink edu-flex edu-items-center edu-gap-2">
          <span className="edu-w-9 edu-h-9 edu-grid edu-place-items-center edu-rounded-xl edu-bg-rose-600 edu-text-white">
            <PackagePlus className="edu-w-5 edu-h-5" />
          </span>
          Tạo gói ôn tập 1 chạm
        </h2>

        <dl className="edu-flex edu-flex-col edu-gap-2 edu-text-sm">
          <div className="edu-flex edu-gap-2">
            <dt className="edu-text-ink-soft edu-shrink-0">Chủ đề:</dt>
            <dd className="edu-font-semibold edu-text-ink">{topic}</dd>
          </div>
          <div className="edu-flex edu-gap-2">
            <dt className="edu-text-ink-soft edu-shrink-0">Học sinh ({students.length}):</dt>
            <dd className="edu-text-ink">{students.map((s) => s.name).join(", ")}</dd>
          </div>
        </dl>

        {/* ── Chọn bài học cho học sinh ôn lại ─────────────────────── */}
        <div className="edu-flex edu-flex-col edu-gap-2">
          <p className="edu-text-sm edu-font-semibold edu-text-ink edu-flex edu-items-center edu-gap-2">
            <BookOpen className="edu-w-4 edu-h-4 edu-text-rose-600" />
            Chọn bài học cho học sinh ôn lại
          </p>
          <label className="edu-flex edu-items-center edu-gap-2 edu-rounded-xl edu-border edu-border-line edu-bg-panel edu-px-3 edu-py-2">
            <Search className="edu-w-4 edu-h-4 edu-text-ink-soft edu-shrink-0" />
            <input
              type="text"
              value={lessonQuery}
              onChange={(e) => setLessonQuery(e.target.value)}
              placeholder="Tìm bài học theo tên hoặc môn…"
              className="edu-w-full edu-bg-transparent edu-text-sm edu-text-ink edu-outline-none placeholder:edu-text-ink-soft"
            />
          </label>
          <div className="edu-flex edu-flex-col edu-gap-1 edu-max-h-56 edu-overflow-y-auto edu-pr-1">
            <button
              type="button"
              onClick={() => setLessonId(null)}
              className={`edu-text-left edu-rounded-xl edu-border edu-px-3 edu-py-2 edu-text-sm edu-transition-colors ${
                lessonId === null
                  ? "edu-border-rose-400 edu-bg-rose-50"
                  : "edu-border-line edu-bg-panel edu-hover-bg-slate-50"
              }`}
            >
              <span className="edu-font-medium edu-text-ink">Không chọn bài học — dùng câu hỏi ngân hàng</span>
              <span className="edu-block edu-text-xs edu-text-ink-soft edu-mt-0-5-f8e47d">
                {previewError
                  ? previewError
                  : !preview
                    ? "Đang đếm câu cơ bản cùng chủ đề…"
                    : preview.totalFound === 0
                      ? "Ngân hàng chưa có câu cơ bản nào cho chủ đề này"
                      : `Sẽ trích ${preview.willUse} câu cơ bản cùng chủ đề${preview.totalFound > preview.willUse ? ` (ngân hàng có ${preview.totalFound} câu)` : ""}`}
              </span>
            </button>
            {preview && shownLessons.length === 0 && (
              <p className="edu-text-sm edu-text-ink-soft edu-px-1 edu-py-2">
                {lessons.length === 0
                  ? "Chưa có bài học nào đã xuất bản."
                  : "Không có bài học nào khớp ô tìm kiếm."}
              </p>
            )}
            {shownLessons.map((l) => {
              const active = lessonId === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLessonId(l.id)}
                  className={`edu-text-left edu-rounded-xl edu-border edu-px-3 edu-py-2 edu-text-sm edu-transition-colors ${
                    active
                      ? "edu-border-rose-400 edu-bg-rose-50"
                      : "edu-border-line edu-bg-panel edu-hover-bg-slate-50"
                  }`}
                >
                  <span className="edu-flex edu-items-center edu-gap-2">
                    <span className="edu-font-medium edu-text-ink edu-truncate">{l.title || "(chưa đặt tên)"}</span>
                    {l.relevant && (
                      <span className="edu-shrink-0 edu-rounded-full edu-bg-emerald-100 edu-text-emerald-800 edu-px-2 edu-py-0-5 edu-text-11px edu-font-semibold">
                        Liên quan chủ đề
                      </span>
                    )}
                  </span>
                  <span className="edu-block edu-text-xs edu-text-ink-soft edu-mt-0-5-f8e47d">
                    {[l.subjectName, l.grade != null ? `Lớp ${l.grade}` : null].filter(Boolean).join(" · ")}
                    {" · "}
                    {l.questionCount > 0
                      ? `${l.questionCount} câu trắc nghiệm`
                      : "chưa có câu trắc nghiệm"}
                  </span>
                </button>
              );
            })}
          </div>
          {lessonUnusable && (
            <p className="edu-flex edu-items-start edu-gap-2 edu-rounded-xl edu-border edu-border-amber-200 edu-bg-amber-50 edu-p-3 edu-text-sm edu-text-amber-900">
              <AlertTriangle className="edu-w-4 edu-h-4 edu-shrink-0 edu-mt-0-5-f8e47d" />
              Bài học này chưa có câu hỏi trắc nghiệm hợp lệ nào nên chưa tạo gói từ bài này được —
              hãy chọn bài học khác, hoặc bỏ chọn bài học để dùng câu hỏi ngân hàng.
            </p>
          )}
        </div>

        {/* ── Câu ngân hàng sẽ dùng (khi không chọn bài học) ───────── */}
        {!selectedLesson && preview && preview.questions.length > 0 && (
          <ul className="edu-flex edu-flex-col edu-gap-1 edu-rounded-xl edu-border edu-border-line edu-bg-panel edu-px-3 edu-py-2 edu-text-sm edu-text-ink-soft edu-max-h-40 edu-overflow-y-auto">
            {preview.questions.map((q) => (
              <li key={q.id} className="edu-truncate">• {q.content || "(không có nội dung)"}</li>
            ))}
          </ul>
        )}

        {!selectedLesson && noBankQuestions && (
          <p className="edu-flex edu-items-start edu-gap-2 edu-rounded-xl edu-border edu-border-amber-200 edu-bg-amber-50 edu-p-3 edu-text-sm edu-text-amber-900">
            <AlertTriangle className="edu-w-4 edu-h-4 edu-shrink-0 edu-mt-0-5-f8e47d" />
            Ngân hàng chưa có câu hỏi cơ bản (độ khó dễ) nào cho chủ đề này.
            Hãy chọn một bài học ở trên để tạo gói từ câu hỏi của bài học,
            hoặc thêm câu hỏi cơ bản cho chủ đề này trong Ngân hàng câu hỏi rồi thử lại.
          </p>
        )}

        <p className="edu-text-sm edu-text-ink-soft">
          {selectedLesson
            ? <>Gói sẽ lấy tối đa {Math.min(selectedLesson.questionCount, 10)} câu trắc nghiệm từ bài
              “{selectedLesson.title}”, giao đích danh cho nhóm học sinh trên (làm lại tự do,
              không hạn nộp), kèm thông báo ngay và nhắc ôn lại sau 3 ngày và 7 ngày.</>
            : <>Gói sẽ được giao đích danh cho nhóm học sinh trên (làm lại tự do, không hạn nộp),
              kèm thông báo ngay và nhắc ôn lại sau 3 ngày và 7 ngày.</>}
        </p>

        {createError && (
          <p className="edu-rounded-xl edu-border edu-border-rose-200 edu-bg-rose-50 edu-p-3 edu-text-sm edu-text-rose-800">{createError}</p>
        )}

        <div className="edu-flex edu-items-center edu-justify-end edu-gap-2">
          <button
            type="button"
            className="edu-rounded-xl edu-border edu-border-line edu-px-4 edu-py-2 edu-text-sm edu-font-medium edu-text-ink edu-hover-bg-slate-50 edu-disabled-opacity-50"
            onClick={onClose}
            disabled={creating}
          >
            Huỷ
          </button>
          <button
            type="button"
            className="edu-rounded-xl edu-bg-rose-600 edu-px-4 edu-py-2 edu-text-sm edu-font-semibold edu-text-white edu-hover-bg-rose-700 edu-disabled-opacity-50 edu-inline-flex edu-items-center edu-gap-2"
            onClick={create}
            disabled={!canCreate}
          >
            {creating ? <Loader /> : null}
            {creating ? "Đang tạo gói…" : "Tạo gói ôn tập"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

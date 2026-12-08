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
      <div className="flex flex-col gap-4">
        <h2 className="font-display font-bold text-xl text-ink flex items-center gap-2">
          <span className="w-9 h-9 grid place-items-center rounded-xl bg-rose-600 text-white">
            <PackagePlus className="w-5 h-5" />
          </span>
          Tạo gói ôn tập 1 chạm
        </h2>

        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex gap-2">
            <dt className="text-ink-soft shrink-0">Chủ đề:</dt>
            <dd className="font-semibold text-ink">{topic}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-soft shrink-0">Học sinh ({students.length}):</dt>
            <dd className="text-ink">{students.map((s) => s.name).join(", ")}</dd>
          </div>
        </dl>

        {/* ── Chọn bài học cho học sinh ôn lại ─────────────────────── */}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-rose-600" />
            Chọn bài học cho học sinh ôn lại
          </p>
          <label className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2">
            <Search className="w-4 h-4 text-ink-soft shrink-0" />
            <input
              type="text"
              value={lessonQuery}
              onChange={(e) => setLessonQuery(e.target.value)}
              placeholder="Tìm bài học theo tên hoặc môn…"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
            />
          </label>
          <div className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setLessonId(null)}
              className={`text-left rounded-xl border px-3 py-2 text-sm transition-colors ${
                lessonId === null
                  ? "border-rose-400 bg-rose-50"
                  : "border-line bg-panel hover:bg-slate-50"
              }`}
            >
              <span className="font-medium text-ink">Không chọn bài học — dùng câu hỏi ngân hàng</span>
              <span className="block text-xs text-ink-soft mt-0.5">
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
              <p className="text-sm text-ink-soft px-1 py-2">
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
                  className={`text-left rounded-xl border px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-rose-400 bg-rose-50"
                      : "border-line bg-panel hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-ink truncate">{l.title || "(chưa đặt tên)"}</span>
                    {l.relevant && (
                      <span className="shrink-0 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-semibold">
                        Liên quan chủ đề
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-ink-soft mt-0.5">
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
            <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              Bài học này chưa có câu hỏi trắc nghiệm hợp lệ nào nên chưa tạo gói từ bài này được —
              hãy chọn bài học khác, hoặc bỏ chọn bài học để dùng câu hỏi ngân hàng.
            </p>
          )}
        </div>

        {/* ── Câu ngân hàng sẽ dùng (khi không chọn bài học) ───────── */}
        {!selectedLesson && preview && preview.questions.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-xl border border-line bg-panel px-3 py-2 text-sm text-ink-soft max-h-40 overflow-y-auto">
            {preview.questions.map((q) => (
              <li key={q.id} className="truncate">• {q.content || "(không có nội dung)"}</li>
            ))}
          </ul>
        )}

        {!selectedLesson && noBankQuestions && (
          <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            Ngân hàng chưa có câu hỏi cơ bản (độ khó dễ) nào cho chủ đề này.
            Hãy chọn một bài học ở trên để tạo gói từ câu hỏi của bài học,
            hoặc thêm câu hỏi cơ bản cho chủ đề này trong Ngân hàng câu hỏi rồi thử lại.
          </p>
        )}

        <p className="text-sm text-ink-soft">
          {selectedLesson
            ? <>Gói sẽ lấy tối đa {Math.min(selectedLesson.questionCount, 10)} câu trắc nghiệm từ bài
              “{selectedLesson.title}”, giao đích danh cho nhóm học sinh trên (làm lại tự do,
              không hạn nộp), kèm thông báo ngay và nhắc ôn lại sau 3 ngày và 7 ngày.</>
            : <>Gói sẽ được giao đích danh cho nhóm học sinh trên (làm lại tự do, không hạn nộp),
              kèm thông báo ngay và nhắc ôn lại sau 3 ngày và 7 ngày.</>}
        </p>

        {createError && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{createError}</p>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-slate-50 disabled:opacity-50"
            onClick={onClose}
            disabled={creating}
          >
            Huỷ
          </button>
          <button
            type="button"
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 inline-flex items-center gap-2"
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

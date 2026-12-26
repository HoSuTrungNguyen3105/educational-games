import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import './worksheet-print.css';

/** So ban in hop le: 0..200, khong phai so thi coi nhu 0. */
function clampCopies(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(200, Math.max(0, n)) : 0;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

/** Khóa của một lựa chọn — cùng quy ước với AssignmentTake và server chấm bài. */
function optionKey(opt) {
  if (opt && typeof opt === 'object') return opt.id ?? opt.key ?? opt;
  return opt;
}

function optionText(opt) {
  if (opt && typeof opt === 'object') {
    return opt.content || opt.text || opt.label || opt.value || String(optionKey(opt));
  }
  return String(opt);
}

function questionType(q) {
  return q.questionType || q.type || 'multiple_choice';
}

function questionText(q) {
  return q.content || q.question || '';
}

function questionOptions(q) {
  return q.options || q.answers || [];
}

function isFillIn(q) {
  const t = questionType(q);
  return t === 'fill-in' || t === 'text';
}

/**
 * Đáp án đúng dạng hiển thị cho trang đáp án của giáo viên.
 * Trắc nghiệm: tra theo khóa lựa chọn (đúng cách server chấm — value === correctAnswer),
 * dự phòng khớp theo nội dung lựa chọn hoặc chỉ số số học ở dữ liệu cũ.
 * Điền từ/tự luận: đáp án là chính văn bản correctAnswer.
 */
function resolveCorrectAnswer(q) {
  const raw = q.correctAnswer ?? q.answer;
  if (raw == null || raw === '') return '—';
  if (isFillIn(q)) return String(raw);
  const options = questionOptions(q);
  if (typeof raw === 'number' && options[raw]) {
    return `${LETTERS[raw]}. ${optionText(options[raw])}`;
  }
  for (let i = 0; i < options.length; i++) {
    if (String(optionKey(options[i])).toLowerCase() === String(raw).toLowerCase()) {
      return `${LETTERS[i]}. ${optionText(options[i])}`;
    }
  }
  for (let i = 0; i < options.length; i++) {
    if (optionText(options[i]).trim().toLowerCase() === String(raw).trim().toLowerCase()) {
      return `${LETTERS[i]}. ${optionText(options[i])}`;
    }
  }
  return String(raw);
}

/**
 * Phiếu bài tập để in ra giấy (kèm trang đáp án riêng cho giáo viên).
 * Render qua portal ra body để CSS @media print ẩn toàn bộ app và chỉ in vùng phiếu.
 */
export default function AssignmentWorksheet({ assignment, questions, totalQuestions, loadError, onClose }) {
  const missing = (totalQuestions ?? questions.length) - questions.length;
  // So ban in: hoc sinh (khong dap an) va giao vien (co dap an) — Nguyen chon
  // ngay tren thanh cong cu truoc khi bam In. Xem truoc chi hien 1 ban mau
  // moi loai; cac ban con lai chi xuat hien khi in (class ws-copy-extra).
  const [studentCopies, setStudentCopies] = useState(1);
  const [teacherCopies, setTeacherCopies] = useState(1);
  const totalCopies = clampCopies(studentCopies) + clampCopies(teacherCopies);

  return createPortal(
    <div className="ws-overlay edu-fixed edu-inset-0 edu-z-50 edu-overflow-y-auto edu-bg-black-60">
      {/* Thanh công cụ — chỉ hiện trên màn hình, không in */}
      <div className="ws-noprint edu-sticky edu-top-0 edu-z-10 edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-3 edu-bg-white-95 edu-backdrop-blur edu-px-4 edu-sm-px-6 edu-py-3 edu-shadow">
        <div className="edu-min-w-0-179d12">
          <p className="edu-font-display edu-text-base edu-text-ink edu-truncate">Phiếu bài tập — {assignment.title}</p>
          <p className="edu-text-xs edu-font-body edu-text-ink-50">
            Nhập số bản cần in cho học sinh và cho giáo viên (bản của giáo viên có kèm đáp án). Bên dưới chỉ là 1 bản mẫu xem trước của mỗi loại — khi in sẽ ra đủ số bản đã nhập.
          </p>
          {missing > 0 && (
            <p className="edu-text-xs edu-font-body edu-text-red-600 edu-mt-0-5-f8e47d">
              Lưu ý: {missing}/{totalQuestions} câu hỏi không còn trong ngân hàng nên không in được.
            </p>
          )}
        </div>
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-shrink-0">
          <label className="edu-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-body edu-text-ink-60">
            Bản cho học sinh
            <input
              type="number" min={0} max={200} value={studentCopies}
              onChange={(e) => setStudentCopies(e.target.value)}
              className="edu-w-16 edu-px-2 edu-py-2 edu-rounded-xl edu-border edu-border-ink-15 edu-text-sm edu-font-body edu-text-ink edu-text-center edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
            />
          </label>
          <label className="edu-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-body edu-text-ink-60">
            Bản cho tôi (có đáp án)
            <input
              type="number" min={0} max={200} value={teacherCopies}
              onChange={(e) => setTeacherCopies(e.target.value)}
              className="edu-w-16 edu-px-2 edu-py-2 edu-rounded-xl edu-border edu-border-ink-15 edu-text-sm edu-font-body edu-text-ink edu-text-center edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
            />
          </label>
          <button
            onClick={() => window.print()}
            disabled={loadError || questions.length === 0 || totalCopies === 0}
            className="edu-px-4 edu-py-2 edu-bg-ink edu-text-white edu-rounded-xl edu-text-sm edu-font-body edu-font-semibold edu-hover-opacity-85 edu-transition edu-flex edu-items-center edu-gap-1-5 edu-disabled-opacity-40"
          >
            <Printer className="edu-w-4 edu-h-4" /> In phiếu ({totalCopies} bản)
          </button>
          <button
            onClick={onClose}
            className="edu-px-3-5 edu-py-2 edu-bg-ink-5 edu-text-ink-70 edu-rounded-xl edu-text-sm edu-font-body edu-hover-bg-ink-10 edu-transition edu-flex edu-items-center edu-gap-1-5"
          >
            <X className="edu-w-4 edu-h-4" /> Đóng
          </button>
        </div>
      </div>

      {/* Vùng phiếu — hai trang cạnh nhau: giáo viên (có đáp án) | học sinh (không đáp án) */}
      <div className="ws-grid">
        {loadError ? (
          <p className="ws-empty">Không tải được câu hỏi của bài tập. Vui lòng thử lại.</p>
        ) : questions.length === 0 ? (
          <p className="ws-empty">Bài tập này chưa có câu hỏi nào để in.</p>
        ) : (
          <>
            {/* BẢN GIÁO VIÊN — có đáp án: ban mau hien tren man hinh, cac ban
                con lai (ws-copy-extra) chi hien khi in */}
            {Array.from({ length: clampCopies(teacherCopies) }).map((_, i) => (
              <WorksheetSheet
                key={`teacher-${i}`}
                variant="teacher"
                assignment={assignment}
                questions={questions}
                extraClass={i > 0 ? 'ws-copy-extra' : ''}
              />
            ))}

            {/* BẢN HỌC SINH — không có đáp án */}
            {Array.from({ length: clampCopies(studentCopies) }).map((_, i) => (
              <WorksheetSheet
                key={`student-${i}`}
                variant="student"
                assignment={assignment}
                questions={questions}
                extraClass={i > 0 ? 'ws-copy-extra' : ''}
              />
            ))}
            {totalCopies === 0 && (
              <p className="ws-empty">Đang chọn 0 bản cho cả hai loại — hãy nhập số bản cần in ở thanh công cụ phía trên.</p>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

function WorksheetSheet({ variant, assignment, questions, extraClass = '' }) {
  const showAnswers = variant === 'teacher';

  return (
    <section className={`${showAnswers ? 'ws-sheet ws-sheet-teacher' : 'ws-sheet ws-sheet-student'} ${extraClass}`.trim()}>
      <div className="ws-ribbon">
        {showAnswers ? 'GIÁO VIÊN — CÓ ĐÁP ÁN' : 'HỌC SINH — KHÔNG ĐÁP ÁN'}
      </div>
      <header className="ws-head">
        <h1 className="ws-title">{assignment.title}</h1>
        <p className="ws-meta">
          Mã bài: {assignment.code || '—'} · {questions.length} câu
          {assignment.isExam && assignment.examDuration ? ` · Thời gian làm bài: ${assignment.examDuration} phút` : ''}
        </p>
        <div className="ws-info">
          <span className="ws-info-item ws-info-grow">Họ và tên: <i className="ws-blank" /></span>
          <span className="ws-info-item">Lớp: <i className="ws-blank ws-blank-sm" /></span>
          <span className="ws-info-item">Ngày: <i className="ws-blank ws-blank-sm" /></span>
        </div>
        <p className="ws-guide">
          Hướng dẫn: Em đọc kĩ từng câu hỏi. Câu trắc nghiệm: em tô hoặc khoanh tròn vào chữ cái của đáp án đúng nhất.
          Câu điền từ: em viết đáp án ngắn gọn vào dòng kẻ.
        </p>
      </header>

      <div className="ws-questions">
        {questions.map((q, i) => (
          <div key={q.id || i} className="ws-q">
            <p className="ws-q-text">
              <strong>Câu {i + 1}.</strong>{' '}
              {q.icon ? `${q.icon} ` : ''}{questionText(q)}
            </p>
            {isFillIn(q) ? (
              <div className="ws-write" aria-hidden="true">
                <span className="ws-write-line" />
                <span className="ws-write-line" />
              </div>
            ) : (
              <ul className="ws-opts">
                {questionOptions(q).map((opt, j) => (
                  <li key={j} className="ws-opt">
                    <span className="ws-circle" aria-hidden="true" />
                    <span><strong>{LETTERS[j] || j + 1}.</strong> {optionText(opt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Đáp án — chỉ hiện ở trang giáo viên */}
      {showAnswers && (
        <section className="ws-answer-key">
          <h2 className="ws-answer-title">ĐÁP ÁN</h2>
          <p className="ws-answer-note">
            Trang đáp án — chỉ dành cho giáo viên, không phát cho học sinh. Bài tập: {assignment.title}
            {assignment.code ? ` (mã ${assignment.code})` : ''}
          </p>
          <ol className="ws-answer-list">
            {questions.map((q, i) => (
              <li key={q.id || i} className="ws-answer-item">
                <strong>Câu {i + 1}:</strong> {resolveCorrectAnswer(q)}
                {q.explanation && (
                  <span className="ws-answer-explain"> — Giải thích: {q.explanation}</span>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}

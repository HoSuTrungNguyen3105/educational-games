import { IconFile } from '../../components/ui/index.js';
import { useState, useEffect, useMemo } from 'react';
import { classService, assignmentService, questionBankService } from '../../services/api.js';
import { navigate } from '../../lib/router.js';
import { CircleAlert, Clock, SquareCheck, Square, Search, ChevronDown } from 'lucide-react';
import TemplatePicker from '../../components/exam/TemplatePicker.jsx';
import { templateLabel } from '../../components/exam/templateLabel.js';
import { rangeAll } from '../../lib/rangePagination.js';
import { useSubjectOptions } from '../../lib/hooks.js';

const TIME_OPTIONS = [
  { value: 30, label: '30 phút' },
  { value: 45, label: '45 phút' },
  { value: 60, label: '60 phút' },
  { value: 90, label: '1 tiếng rưỡi' },
];

const ATTEMPT_OPTIONS = [
  { value: 1, label: '1 lần (Mặc định)' },
  { value: 2, label: '2 lần' },
  { value: 3, label: '3 lần' },
  { value: 5, label: '5 lần' },
  { value: 0, label: 'Không giới hạn' },
];

export default function AssignmentCreate() {
  const [classes, setClasses] = useState([]);
  const [allQuestions, setAllQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [questionsError, setQuestionsError] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [rangeInput, setRangeInput] = useState('');
  const [rangeError, setRangeError] = useState('');
  const [form, setForm] = useState({
    classId: '',
    title: '',
    description: '',
    isExam: true,
    templateId: null,
    subjectId: '',
    subject: '',
    examDuration: 30,
    deadline: '',
    maxAttempts: 1,
  });
  // Môn học từ API /subjects: select theo _id (subjectId), gửi kèm tên.
  const subjectOptions = useSubjectOptions();
  const pickedSubject = subjectOptions.find(s => s.id === form.subjectId)
    || subjectOptions.find(s => s.name === form.subject);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadClasses();
    loadQuestions();
  }, []);

  async function loadClasses() {
    try { setClasses((await classService.list()) || []); } catch { setClasses([]); }
  }

  // Nguồn câu hỏi chuẩn là Ngân hàng câu hỏi (GET /question-banks) — cùng lời
  // gọi trang QuestionBankManagement dùng. KHÔNG lấy câu hỏi theo game nữa:
  // bài giao không còn gắn với game, câu hỏi game chỉ là pool riêng của từng game.
  async function loadQuestions() {
    setQuestionsLoading(true);
    setQuestionsError('');
    try {
      const qs = await questionBankService.list(rangeAll());
      setAllQuestions(Array.isArray(qs) ? qs.filter(q => q && q.id) : []);
    } catch (err) {
      setAllQuestions([]);
      setQuestionsError(err.message || 'Không tải được câu hỏi từ Ngân hàng câu hỏi');
    }
    setQuestionsLoading(false);
  }

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter(q => {
      const text = `${q.content || q.question || ''} ${q.subject || ''} ${q.category || ''}`.toLowerCase();
      return !searchQuery || text.includes(searchQuery.toLowerCase());
    });
  }, [allQuestions, searchQuery]);

  function toggleQuestion(qId) {
    setSelectedQuestions(prev => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
  }

  function toggleAll() {
    if (selectedQuestions.size === filteredQuestions.length) {
      setSelectedQuestions(new Set());
    } else {
      setSelectedQuestions(new Set(filteredQuestions.map(q => q.id)));
    }
  }

  // Xử lý chọn theo khoảng (1-index)
  function handleRangeSelect() {
    setRangeError('');
    if (!rangeInput.trim()) {
      setRangeError('Vui lòng nhập khoảng cần chọn');
      return;
    }
    const parts = rangeInput.split(',').map(s => s.trim());
    const indices = new Set();
    for (const part of parts) {
      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-').map(s => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (isNaN(start) || isNaN(end) || start < 1 || end > filteredQuestions.length || start > end) {
          setRangeError(`Khoảng "${part}" không hợp lệ (1-${filteredQuestions.length})`);
          return;
        }
        for (let i = start; i <= end; i++) {
          indices.add(i - 1); // chuyển sang 0-index
        }
      } else {
        const num = parseInt(part, 10);
        if (isNaN(num) || num < 1 || num > filteredQuestions.length) {
          setRangeError(`Số "${part}" không hợp lệ (1-${filteredQuestions.length})`);
          return;
        }
        indices.add(num - 1);
      }
    }
    const idsToSelect = Array.from(indices).map(idx => filteredQuestions[idx].id);
    setSelectedQuestions(prev => {
      const next = new Set(prev);
      for (const id of idsToSelect) {
        next.add(id);
      }
      return next;
    });
    setRangeInput('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.classId || !form.title) {
      setError('Vui lòng chọn lớp và nhập tiêu đề');
      return;
    }
    if (selectedQuestions.size === 0) {
      setError('Vui lòng chọn ít nhất 1 câu hỏi');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const data = {
        ...form,
        questionIds: Array.from(selectedQuestions),
      };
      data.subjectId = pickedSubject ? pickedSubject.id : null;
      data.subject = pickedSubject ? pickedSubject.name : null;
      if (!data.deadline) delete data.deadline;
      const assignment = await assignmentService.create(data);
      navigate(`/dashboard/assignments/${assignment.id}`);
    } catch (err) { setError(err.message); }
    setSubmitting(false);
  }

  return (
    <div className="edu-w-full edu-space-y-6">
      <div className="edu-flex edu-items-center edu-gap-3">
        <div className="edu-w-10 edu-h-10 edu-rounded-xl edu-bg-gold-10 edu-flex edu-items-center edu-justify-center">
          <IconFile className="edu-w-5 edu-h-5 edu-text-gold" />
        </div>
        <div>
          <h1 className="edu-font-display edu-text-2xl edu-text-ink">Tạo bài thi mới</h1>
          <p className="edu-text-sm edu-font-body edu-text-ink-40">Chọn câu hỏi từ Question Bank</p>
        </div>
      </div>

      {error && (
        <div className="edu-flex edu-items-center edu-gap-2 edu-p-3 edu-bg-red-50 edu-border edu-border-red-200 edu-rounded-xl edu-text-sm edu-text-red-600">
          <CircleAlert className="edu-w-4 edu-h-4 edu-shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="edu-space-y-5">
        <div>
          <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-1">Tiêu đề bài thi *</label>
          <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            className="edu-w-full edu-px-3 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-text-ink edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
            placeholder="VD: Bài kiểm tra Toán chương 1" required />
        </div>

        <div>
          <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-1">Mô tả</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            className="edu-w-full edu-px-3 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-text-ink edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40"
            rows={2} placeholder="Mô tả bài thi (không bắt buộc)" />
        </div>

        <div>
          <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-1">Lớp *</label>
          <select value={form.classId} onChange={e => setForm({ ...form, classId: e.target.value })}
            className="edu-w-full edu-px-3 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-paper2 edu-text-ink edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40">
            <option value="">Chọn lớp</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="edu-p-4 edu-bg-paper2 edu-rounded-xl edu-border edu-border-ink-8 edu-space-y-4">
          <div className="edu-flex edu-items-center edu-justify-between">
            <div className="edu-flex edu-items-center edu-gap-2">
              <SquareCheck className="edu-w-4 edu-h-4 edu-text-gold" />
              <span className="edu-font-display edu-text-sm edu-text-ink">Chọn câu hỏi</span>
            </div>
            <span className="edu-text-xs edu-font-mono edu-text-ink-40">
              {selectedQuestions.size}/{filteredQuestions.length} câu đã chọn
            </span>
          </div>

          <div className="edu-relative">
            <Search className="edu-absolute edu-left-3 edu-top-1-2 edu-translate-y-1-2 edu-w-4 edu-h-4 edu-text-ink-30" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm câu hỏi..."
              className="edu-w-full edu-pl-9 edu-pr-3 edu-py-2 edu-rounded-xl edu-bg-white edu-border edu-border-ink-10 edu-text-sm edu-font-body edu-text-ink edu-placeholder-text-ink-30 edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-30" />
          </div>

          {/* Phần chọn nhanh theo khoảng */}
          <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
            <input
              value={rangeInput}
              onChange={e => setRangeInput(e.target.value)}
              placeholder="VD: 1-20, 30-56"
              className="edu-flex-1 edu-min-w-180px edu-px-3 edu-py-2 edu-rounded-xl edu-bg-white edu-border edu-border-ink-10 edu-text-sm edu-font-body edu-text-ink edu-placeholder-text-ink-30 edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-30"
            />
            <button
              type="button"
              onClick={handleRangeSelect}
              className="edu-px-4 edu-py-2 edu-bg-gold-10 edu-text-gold edu-font-body edu-text-sm edu-font-semibold edu-rounded-xl edu-hover-bg-gold-20 edu-transition"
            >
              Chọn khoảng
            </button>
            <button
              type="button"
              onClick={toggleAll}
              className="edu-flex edu-items-center edu-gap-1 edu-px-3 edu-py-2 edu-text-xs edu-font-body edu-text-ink-60 edu-hover-text-ink-80 edu-transition"
            >
              {selectedQuestions.size === filteredQuestions.length ? (
                <SquareCheck className="edu-w-4 edu-h-4" />
              ) : (
                <Square className="edu-w-4 edu-h-4" />
              )}
              {selectedQuestions.size === filteredQuestions.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </button>
          </div>
          {rangeError && (
            <p className="edu-text-xs edu-text-red-500 edu-mt-1-cc2c9a">{rangeError}</p>
          )}
          <p className="edu-text-10px edu-text-ink-30 edu-font-mono">
            * Nhập số thứ tự hiển thị (1-based), cách nhau bằng dấu phẩy. Ví dụ: 1-5, 10, 15-20
          </p>

          <div className="edu-max-h-400px edu-overflow-y-auto edu-space-y-2">
            {questionsLoading ? (
              <p className="edu-text-sm edu-text-ink-40 edu-text-center edu-py-4">Đang tải câu hỏi từ Ngân hàng câu hỏi...</p>
            ) : questionsError ? (
              <div className="edu-text-center edu-py-4 edu-space-y-2">
                <p className="edu-text-sm edu-text-red-500">Không tải được câu hỏi từ Ngân hàng câu hỏi: {questionsError}</p>
                <button type="button" onClick={loadQuestions}
                  className="edu-px-4 edu-py-2 edu-bg-gold-10 edu-text-gold edu-font-body edu-text-sm edu-font-semibold edu-rounded-xl edu-hover-bg-gold-20 edu-transition">
                  Thử lại
                </button>
              </div>
            ) : filteredQuestions.length === 0 ? (
              <p className="edu-text-sm edu-text-ink-40 edu-text-center edu-py-4">
                {allQuestions.length === 0
                  ? 'Ngân hàng câu hỏi đang trống — hãy thêm câu hỏi ở trang Ngân hàng câu hỏi trước.'
                  : 'Không tìm thấy câu hỏi khớp từ khóa.'}
              </p>
            ) : (
              filteredQuestions.map((q, index) => (
                <button key={q.id} type="button" onClick={() => toggleQuestion(q.id)}
                  className={`edu-w-full edu-text-left edu-p-3 edu-rounded-xl edu-border edu-transition ${selectedQuestions.has(q.id)
                    ? "edu-border-gold edu-bg-gold-5"
                    : "edu-border-ink-8 edu-bg-white edu-hover-border-ink-20"
                    }`}>
                  <div className="edu-flex edu-items-start edu-gap-2">
                    {selectedQuestions.has(q.id) ? (
                      <SquareCheck className="edu-w-4 edu-h-4 edu-text-gold edu-shrink-0 edu-mt-0-5-f8e47d" />
                    ) : (
                      <Square className="edu-w-4 edu-h-4 edu-text-ink-30 edu-shrink-0 edu-mt-0-5-f8e47d" />
                    )}
                    <div className="edu-flex-1 edu-min-w-0-179d12">
                      <p className="edu-text-sm edu-font-body edu-text-ink edu-truncate">
                        <span className="edu-text-ink-30 edu-font-mono edu-mr-1">#{index + 1}</span>
                        {q.content || q.question}
                      </p>
                      <div className="edu-flex edu-items-center edu-gap-2 edu-mt-1-cc2c9a">
                        {q.subject && (
                          <span className="edu-text-10px edu-font-mono edu-text-gold-80">{q.subject}</span>
                        )}
                        {q.grade && (
                          <span className="edu-text-10px edu-font-mono edu-text-ink-30">Lớp {q.grade}</span>
                        )}
                        {q.points != null && (
                          <span className="edu-text-10px edu-font-mono edu-text-ink-30">{q.points} điểm</span>
                        )}
                        <span className="edu-text-10px edu-font-mono edu-text-ink-30">{q.options?.length || 0} đáp án</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="edu-p-4 edu-bg-paper2 edu-rounded-xl edu-border edu-border-ink-8 edu-space-y-4">
          <div className="edu-flex edu-items-center edu-gap-2">
            <Clock className="edu-w-4 edu-h-4 edu-text-gold" />
            <span className="edu-font-display edu-text-sm edu-text-ink">Cài đặt bài thi</span>
          </div>

          <TemplatePicker value={form.templateId} onChange={templateId => setForm({ ...form, templateId })} />
          <div>
            <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-1">Môn học</label>
            <select value={form.subjectId} onChange={e => {
              const opt = subjectOptions.find(s => s.id === e.target.value);
              setForm({ ...form, subjectId: e.target.value, subject: opt ? opt.name : form.subject });
            }}
              className="edu-w-full edu-px-3 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-text-ink edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40">
              <option value="">— Chọn môn học —</option>
              {subjectOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-2">Thời gian làm bài *</label>
            <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-2">
              {TIME_OPTIONS.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, examDuration: opt.value })}
                  className={`edu-py-2-5 edu-rounded-xl edu-text-sm edu-font-body edu-font-semibold edu-transition ${form.examDuration === opt.value
                    ? "edu-bg-gold edu-text-white edu-shadow-sm"
                    : "edu-bg-white edu-border edu-border-ink-10 edu-text-ink edu-hover-border-gold-40"
                    }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-1">Hạn nộp (tùy chọn)</label>
            <input type="datetime-local" value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              className="edu-w-full edu-px-3 edu-py-2-5 edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-text-ink edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40" />
          </div>

          <div>
            <label className="edu-block edu-text-sm edu-font-body edu-text-ink-60 edu-mb-2">Số lần làm bài</label>
            <div className="edu-grid edu-grid-cols-3 edu-gap-2">
              {ATTEMPT_OPTIONS.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, maxAttempts: opt.value })}
                  className={`edu-py-2-5 edu-rounded-xl edu-text-sm edu-font-body edu-font-semibold edu-transition ${form.maxAttempts === opt.value
                    ? "edu-bg-gold edu-text-white edu-shadow-sm"
                    : "edu-bg-white edu-border edu-border-ink-10 edu-text-ink edu-hover-border-gold-40"
                    }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {selectedQuestions.size > 0 && (
          <div className="edu-p-4 edu-bg-green-50 edu-border edu-border-green-100 edu-rounded-xl">
            <p className="edu-text-sm edu-font-body edu-text-green-700">
              <span className="edu-font-semibold">Tóm tắt:</span> {form.title || '(chưa nhập tiêu đề)'} — {selectedQuestions.size} câu hỏi, {form.templateId ? `mẫu ${templateLabel(form.templateId)}` : 'danh sách câu hỏi'}, {pickedSubject ? `môn ${pickedSubject.name}, ` : ''}{form.examDuration} phút, {form.maxAttempts === 0 ? 'không giới hạn' : `${form.maxAttempts} lần`} làm bài
            </p>
          </div>
        )}

        <div className="edu-flex edu-gap-3 edu-pt-2">
          <button type="submit" disabled={submitting || !form.classId || !form.title || selectedQuestions.size === 0}
            className="edu-px-6 edu-py-2-5 edu-bg-gold edu-text-white edu-rounded-xl edu-font-body edu-font-semibold edu-hover-bg-gold-80 edu-transition edu-disabled-opacity-50 edu-disabled-cursor-not-allowed">
            {submitting ? 'Đang tạo...' : 'Tạo bài thi'}
          </button>
          <button type="button" onClick={() => navigate('/dashboard/assignments')}
            className="edu-px-6 edu-py-2-5 edu-bg-ink-5 edu-text-ink-60 edu-rounded-xl edu-font-body edu-font-semibold edu-hover-bg-ink-10 edu-transition">
            Hủy
          </button>
        </div>
      </form>
    </div>
  );
}
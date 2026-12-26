import { IconBack, IconFile } from '../../components/ui/index.js';
import { useState, useEffect, useMemo } from 'react';
import { classService, assignmentService } from '../../services/api.js';
import { loadMergedQuestionPool } from '../../lib/questionPool.js';
import { navigate } from '../../lib/router.js';
import { CircleAlert, Clock, SquareCheck, Square, Search} from 'lucide-react';
import TemplatePicker from '../../components/exam/TemplatePicker.jsx';
import { templateLabel } from '../../components/exam/templateLabel.js';
import { useSubjectOptions } from '../../lib/hooks.js';

const TIME_OPTIONS = [
  { value: 30, label: '30 phút' },
  { value: 45, label: '45 phút' },
  { value: 60, label: '60 phút' },
  { value: 90, label: '1 tiếng rưỡi' },
];

const ATTEMPT_OPTIONS = [
  { value: 1, label: '1 lần' },
  { value: 2, label: '2 lần' },
  { value: 3, label: '3 lần' },
  { value: 5, label: '5 lần' },
  { value: 0, label: 'Không giới hạn' },
];

export default function AssignmentEdit({ assignmentId }) {
  const [classes, setClasses] = useState([]);
  const [allQuestions, setAllQuestions] = useState([]);
  const [selectedQuestions, setSelectedQuestions] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!assignmentId) return;
    init();
  }, [assignmentId]);

  async function init() {
    setLoading(true);
    try {
      const [a, cls, qs] = await Promise.all([
        assignmentService.get(assignmentId),
        classService.list().catch(() => []),
        // Pool gộp: Ngân hàng câu hỏi (nguồn chuẩn khi tạo bài) + câu hỏi game
        // của các bài cũ — thiếu phía nào thì câu đã chọn của phía đó không hiện.
        loadMergedQuestionPool().catch(() => []),
      ]);
      if (!a) { setError('Không tìm thấy bài giao'); setLoading(false); return; }

      setClasses(cls || []);
      setAllQuestions(qs || []);

      setForm({
        classId: a.classId || '',
        title: a.title || '',
        description: a.description || '',
        isExam: !!a.isExam,
        templateId: a.templateId || null,
        subjectId: a.subjectId || '',
        subject: a.subject || '',
        examDuration: a.examDuration || 30,
        deadline: a.deadline ? new Date(a.deadline).toISOString().slice(0, 16) : '',
        maxAttempts: a.maxAttempts != null ? a.maxAttempts : 1,
      });

      if (a.questionIds?.length) {
        setSelectedQuestions(new Set(a.questionIds));
      }
    } catch (err) { setError(err.message); }
    setLoading(false);
  }

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter(q => {
      const text = (q.content || q.question || '').toLowerCase();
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
        title: form.title,
        description: form.description,
        classId: form.classId,
        isExam: form.isExam,
        templateId: form.templateId || null,
        examDuration: form.isExam ? form.examDuration : null,
        deadline: form.deadline || null,
        questionIds: Array.from(selectedQuestions),
        maxAttempts: form.maxAttempts,
        subjectId: pickedSubject ? pickedSubject.id : null,
        subject: pickedSubject ? pickedSubject.name : null,
      };
      await assignmentService.update(assignmentId, data);
      navigate(`/dashboard/assignments/${assignmentId}`);
    } catch (err) { setError(err.message); }
    setSubmitting(false);
  }

  if (loading) return <div className="edu-text-center edu-py-12 edu-text-ink-40 edu-font-body">Đang tải...</div>;

  return (
    <div className="edu-max-w-3xl edu-mx-auto edu-space-y-6">
      <div className="edu-flex edu-items-center edu-gap-3">
        <button onClick={() => navigate(`/dashboard/assignments/${assignmentId}`)}
          className="edu-w-10 edu-h-10 edu-rounded-xl edu-bg-ink-5 edu-flex edu-items-center edu-justify-center edu-hover-bg-ink-10 edu-transition">
          <IconBack className="edu-w-5 edu-h-5 edu-text-ink-60" />
        </button>
        <div className="edu-w-10 edu-h-10 edu-rounded-xl edu-bg-gold-10 edu-flex edu-items-center edu-justify-center">
          <IconFile className="edu-w-5 edu-h-5 edu-text-gold" />
        </div>
        <div>
          <h1 className="edu-font-display edu-text-2xl edu-text-ink">Chỉnh sửa bài tập</h1>
          <p className="edu-text-sm edu-font-body edu-text-ink-40">Cập nhật thông tin bài tập</p>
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

          <button type="button" onClick={toggleAll}
            className="edu-flex edu-items-center edu-gap-2 edu-text-xs edu-font-body edu-text-gold edu-hover-text-gold-80 edu-transition">
            {selectedQuestions.size === filteredQuestions.length ? (
              <SquareCheck className="edu-w-4 edu-h-4" />
            ) : (
              <Square className="edu-w-4 edu-h-4" />
            )}
            {selectedQuestions.size === filteredQuestions.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>

          <div className="edu-max-h-400px edu-overflow-y-auto edu-space-y-2">
            {filteredQuestions.length === 0 ? (
              <p className="edu-text-sm edu-text-ink-40 edu-text-center edu-py-4">Không có câu hỏi nào</p>
            ) : (
              filteredQuestions.map(q => (
                <button key={q.id} type="button" onClick={() => toggleQuestion(q.id)}
                  className={`edu-w-full edu-text-left edu-p-3 edu-rounded-xl edu-border edu-transition ${
                    selectedQuestions.has(q.id)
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
                      <p className="edu-text-sm edu-font-body edu-text-ink edu-truncate">{q.content || q.question}</p>
                      <div className="edu-flex edu-items-center edu-gap-2 edu-mt-1-cc2c9a">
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
            <select value={form.subjectId || subjectOptions.find(s => s.name === form.subject)?.id || ''} onChange={e => {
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
                  className={`edu-py-2-5 edu-rounded-xl edu-text-sm edu-font-body edu-font-semibold edu-transition ${
                    form.examDuration === opt.value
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
              <span className="edu-font-semibold">Tóm tắt:</span> {form.title || '(chưa nhập tiêu đề)'} — {selectedQuestions.size} câu hỏi, {form.templateId ? `mẫu ${templateLabel(form.templateId)}` : 'danh sách câu hỏi'}, {form.examDuration} phút, {form.maxAttempts === 0 ? 'không giới hạn' : `${form.maxAttempts} lần`} làm bài
            </p>
          </div>
        )}

        <div className="edu-flex edu-gap-3 edu-pt-2">
          <button type="submit" disabled={submitting || !form.classId || !form.title || selectedQuestions.size === 0}
            className="edu-px-6 edu-py-2-5 edu-bg-gold edu-text-white edu-rounded-xl edu-font-body edu-font-semibold edu-hover-bg-gold-80 edu-transition edu-disabled-opacity-50 edu-disabled-cursor-not-allowed">
            {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
          <button type="button" onClick={() => navigate(`/dashboard/assignments/${assignmentId}`)}
            className="edu-px-6 edu-py-2-5 edu-bg-ink-5 edu-text-ink-60 edu-rounded-xl edu-font-body edu-font-semibold edu-hover-bg-ink-10 edu-transition">
            Hủy
          </button>
        </div>
      </form>
    </div>
  );
}

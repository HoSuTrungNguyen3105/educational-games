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

  if (loading) return <div className="text-center py-12 text-ink/40 font-body">Đang tải...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(`/dashboard/assignments/${assignmentId}`)}
          className="w-10 h-10 rounded-xl bg-ink/5 flex items-center justify-center hover:bg-ink/10 transition">
          <IconBack className="w-5 h-5 text-ink/60" />
        </button>
        <div className="w-10 h-10 rounded-xl bg-gold/10 flex items-center justify-center">
          <IconFile className="w-5 h-5 text-gold" />
        </div>
        <div>
          <h1 className="font-display text-2xl text-ink">Chỉnh sửa bài tập</h1>
          <p className="text-sm font-body text-ink/40">Cập nhật thông tin bài tập</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
          <CircleAlert className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-body text-ink/60 mb-1">Tiêu đề bài thi *</label>
          <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-ink/10 bg-paper2 text-ink font-body focus:outline-none focus:ring-2 focus:ring-gold/40"
            placeholder="VD: Bài kiểm tra Toán chương 1" required />
        </div>

        <div>
          <label className="block text-sm font-body text-ink/60 mb-1">Mô tả</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-ink/10 bg-paper2 text-ink font-body focus:outline-none focus:ring-2 focus:ring-gold/40"
            rows={2} placeholder="Mô tả bài thi (không bắt buộc)" />
        </div>

        <div>
          <label className="block text-sm font-body text-ink/60 mb-1">Lớp *</label>
          <select value={form.classId} onChange={e => setForm({ ...form, classId: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-ink/10 bg-paper2 text-ink font-body focus:outline-none focus:ring-2 focus:ring-gold/40">
            <option value="">Chọn lớp</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="p-4 bg-paper2 rounded-xl border border-ink/8 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SquareCheck className="w-4 h-4 text-gold" />
              <span className="font-display text-sm text-ink">Chọn câu hỏi</span>
            </div>
            <span className="text-xs font-mono text-ink/40">
              {selectedQuestions.size}/{filteredQuestions.length} câu đã chọn
            </span>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/30" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm câu hỏi..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-ink/10 text-sm font-body text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-gold/30" />
          </div>

          <button type="button" onClick={toggleAll}
            className="flex items-center gap-2 text-xs font-body text-gold hover:text-gold/80 transition">
            {selectedQuestions.size === filteredQuestions.length ? (
              <SquareCheck className="w-4 h-4" />
            ) : (
              <Square className="w-4 h-4" />
            )}
            {selectedQuestions.size === filteredQuestions.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>

          <div className="max-h-[400px] overflow-y-auto space-y-2">
            {filteredQuestions.length === 0 ? (
              <p className="text-sm text-ink/40 text-center py-4">Không có câu hỏi nào</p>
            ) : (
              filteredQuestions.map(q => (
                <button key={q.id} type="button" onClick={() => toggleQuestion(q.id)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    selectedQuestions.has(q.id)
                      ? 'border-gold bg-gold/5'
                      : 'border-ink/8 bg-white hover:border-ink/20'
                  }`}>
                  <div className="flex items-start gap-2">
                    {selectedQuestions.has(q.id) ? (
                      <SquareCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-ink/30 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-body text-ink truncate">{q.content || q.question}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {q.points != null && (
                          <span className="text-[10px] font-mono text-ink/30">{q.points} điểm</span>
                        )}
                        <span className="text-[10px] font-mono text-ink/30">{q.options?.length || 0} đáp án</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="p-4 bg-paper2 rounded-xl border border-ink/8 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gold" />
            <span className="font-display text-sm text-ink">Cài đặt bài thi</span>
          </div>

          <TemplatePicker value={form.templateId} onChange={templateId => setForm({ ...form, templateId })} />
          <div>
            <label className="block text-sm font-body text-ink/60 mb-1">Môn học</label>
            <select value={form.subjectId || subjectOptions.find(s => s.name === form.subject)?.id || ''} onChange={e => {
              const opt = subjectOptions.find(s => s.id === e.target.value);
              setForm({ ...form, subjectId: e.target.value, subject: opt ? opt.name : form.subject });
            }}
              className="w-full px-3 py-2.5 rounded-xl border border-ink/10 bg-white text-ink font-body focus:outline-none focus:ring-2 focus:ring-gold/40">
              <option value="">— Chọn môn học —</option>
              {subjectOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-body text-ink/60 mb-2">Thời gian làm bài *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TIME_OPTIONS.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, examDuration: opt.value })}
                  className={`py-2.5 rounded-xl text-sm font-body font-semibold transition ${
                    form.examDuration === opt.value
                      ? 'bg-gold text-white shadow-sm'
                      : 'bg-white border border-ink/10 text-ink hover:border-gold/40'
                  }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-body text-ink/60 mb-1">Hạn nộp (tùy chọn)</label>
            <input type="datetime-local" value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-ink/10 bg-white text-ink font-body focus:outline-none focus:ring-2 focus:ring-gold/40" />
          </div>

          <div>
            <label className="block text-sm font-body text-ink/60 mb-2">Số lần làm bài</label>
            <div className="grid grid-cols-3 gap-2">
              {ATTEMPT_OPTIONS.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, maxAttempts: opt.value })}
                  className={`py-2.5 rounded-xl text-sm font-body font-semibold transition ${form.maxAttempts === opt.value
                    ? 'bg-gold text-white shadow-sm'
                    : 'bg-white border border-ink/10 text-ink hover:border-gold/40'
                    }`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {selectedQuestions.size > 0 && (
          <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
            <p className="text-sm font-body text-green-700">
              <span className="font-semibold">Tóm tắt:</span> {form.title || '(chưa nhập tiêu đề)'} — {selectedQuestions.size} câu hỏi, {form.templateId ? `mẫu ${templateLabel(form.templateId)}` : 'danh sách câu hỏi'}, {form.examDuration} phút, {form.maxAttempts === 0 ? 'không giới hạn' : `${form.maxAttempts} lần`} làm bài
            </p>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting || !form.classId || !form.title || selectedQuestions.size === 0}
            className="px-6 py-2.5 bg-gold text-white rounded-xl font-body font-semibold hover:bg-gold/80 transition disabled:opacity-50 disabled:cursor-not-allowed">
            {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
          <button type="button" onClick={() => navigate(`/dashboard/assignments/${assignmentId}`)}
            className="px-6 py-2.5 bg-ink/5 text-ink/60 rounded-xl font-body font-semibold hover:bg-ink/10 transition">
            Hủy
          </button>
        </div>
      </form>
    </div>
  );
}

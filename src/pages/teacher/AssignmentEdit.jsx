import { IconBack, IconFile, Button, Input, Select } from '../../components/ui/index.js';
import { useState, useEffect, useMemo } from 'react';
import { classService, assignmentService } from '../../services/api.js';
import { loadMergedQuestionPool } from '../../lib/questionPool.js';
import { navigate } from '../../lib/router.js';
import { CircleAlert, Clock, SquareCheck, Square, Search} from 'lucide-react';
import TemplatePicker from '../../components/exam/TemplatePicker.jsx';
import { templateLabel } from '../../components/exam/templateLabel.js';
import { useSubjectOptions } from '../../lib/hooks.js';
import { toDateTimeLocalVN } from '../../lib/formatVi.js';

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
        deadline: toDateTimeLocalVN(a.deadline),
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

  if (loading) return <div className="assignment-edit__text admin-muted-text">Đang tải...</div>;

  return (
    <div className="assignment-edit__block">
      <div className="assignment-edit__layout admin-flex-row">
        <Button onClick={() => navigate(`/dashboard/assignments/${assignmentId}`)}
          className="assignment-edit__button admin-flex-row admin-bg-surface admin-accent-surface">
          <IconBack className="assignment-edit__icon-back admin-muted-text" />
        </Button>
        <div className="assignment-edit__layout--2 admin-flex-row admin-bg-surface admin-accent-surface">
          <IconFile className="assignment-edit__icon-file" />
        </div>
        <div>
          <h1 className="assignment-edit__title">Chỉnh sửa bài tập</h1>
          <p className="assignment-edit__text--2 admin-muted-text">Cập nhật thông tin bài tập</p>
        </div>
      </div>

      {error && (
        <div className="assignment-edit__layout--3 admin-border-danger admin-flex-row admin-bg-surface admin-accent-surface">
          <CircleAlert className="assignment-edit__circle-alert" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="assignment-edit__form">
        <div>
          <label className="assignment-edit__label admin-muted-text">Tiêu đề bài thi *</label>
          <Input variant="plain" eventChange value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            className="assignment-edit__field admin-panel-surface admin-bg-surface"
            placeholder="VD: Bài kiểm tra Toán chương 1" required />
        </div>

        <div>
          <label className="assignment-edit__label admin-muted-text">Mô tả</label>
          <Input type="textarea" variant="plain" eventChange value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            className="assignment-edit__textarea admin-panel-surface admin-bg-surface"
            rows={2} placeholder="Mô tả bài thi (không bắt buộc)" />
        </div>

        <div>
          <label className="assignment-edit__label admin-muted-text">Lớp *</label>
          <Select variant="plain" eventChange value={form.classId} onChange={e => setForm({ ...form, classId: e.target.value })}
            className="assignment-edit__select admin-panel-surface admin-bg-surface">
            <option value="">Chọn lớp</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>

        <div className="assignment-edit__panel admin-panel-surface admin-bg-surface">
          <div className="assignment-edit__layout--4 admin-flex-row">
            <div className="assignment-edit__layout--5 admin-flex-row">
              <SquareCheck className="assignment-edit__square-check" />
              <span className="assignment-edit__text--3">Chọn câu hỏi</span>
            </div>
            <span className="assignment-edit__text--4 admin-muted-text">
              {selectedQuestions.size}/{filteredQuestions.length} câu đã chọn
            </span>
          </div>

          <div className="assignment-edit__block--2 admin-relative">
            <Search className="assignment-edit__search admin-muted-text" />
            <Input variant="plain" eventChange value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm câu hỏi..."
              className="assignment-edit__field--2 admin-bg-surface" />
          </div>

          <Button type="button" onClick={toggleAll}
            className="assignment-edit__button--2 admin-flex-row">
            {selectedQuestions.size === filteredQuestions.length ? (
              <SquareCheck className="assignment-edit__square-check--2" />
            ) : (
              <Square className="assignment-edit__square" />
            )}
            {selectedQuestions.size === filteredQuestions.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </Button>

          <div className="assignment-edit__block--3">
            {filteredQuestions.length === 0 ? (
              <p className="assignment-edit__text--5 admin-muted-text">Không có câu hỏi nào</p>
            ) : (
              filteredQuestions.map(q => (
                <Button key={q.id} type="button" onClick={() => toggleQuestion(q.id)}
                  className={`assignment-edit__button--3 ${
                    selectedQuestions.has(q.id)
                      ? "assignment-edit__button--4 admin-bg-surface admin-accent-surface"
                      : "assignment-edit__button--5 admin-bg-surface"
                  }`}>
                  <div className="assignment-edit__layout--6 admin-flex-row">
                    {selectedQuestions.has(q.id) ? (
                      <SquareCheck className="assignment-edit__square-check--3" />
                    ) : (
                      <Square className="assignment-edit__square--2 admin-muted-text" />
                    )}
                    <div className="assignment-edit__block--4 admin-flex-grow admin-min-width-zero">
                      <p className="assignment-edit__text--6">{q.content || q.question}</p>
                      <div className="assignment-edit__layout--7 admin-flex-row">
                        {q.points != null && (
                          <span className="assignment-edit__text--7 admin-muted-text">{q.points} điểm</span>
                        )}
                        <span className="assignment-edit__text--7 admin-muted-text">{q.options?.length || 0} đáp án</span>
                      </div>
                    </div>
                  </div>
                </Button>
              ))
            )}
          </div>
        </div>

        <div className="assignment-edit__panel admin-panel-surface admin-bg-surface">
          <div className="assignment-edit__layout--5 admin-flex-row">
            <Clock className="assignment-edit__clock" />
            <span className="assignment-edit__text--3">Cài đặt bài thi</span>
          </div>

          <TemplatePicker value={form.templateId} onChange={templateId => setForm({ ...form, templateId })} />
          <div>
            <label className="assignment-edit__label admin-muted-text">Môn học</label>
            <Select variant="plain" eventChange value={form.subjectId || subjectOptions.find(s => s.name === form.subject)?.id || ''} onChange={e => {
              const opt = subjectOptions.find(s => s.id === e.target.value);
              setForm({ ...form, subjectId: e.target.value, subject: opt ? opt.name : form.subject });
            }}
              className="assignment-edit__select--2 admin-bg-surface">
              <option value="">— Chọn môn học —</option>
              {subjectOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>

          <div>
            <label className="assignment-edit__label--2 admin-muted-text">Thời gian làm bài *</label>
            <div className="assignment-edit__grid">
              {TIME_OPTIONS.map(opt => (
                <Button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, examDuration: opt.value })}
                  className={`assignment-edit__button--6 ${
                    form.examDuration === opt.value
                      ? "assignment-edit__button--7 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                      : "assignment-edit__button--8 admin-bg-surface"
                  }`}>
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="assignment-edit__label admin-muted-text">Hạn nộp (tùy chọn)</label>
            <Input variant="plain" eventChange type="datetime-local" value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              className="assignment-edit__field--3 admin-bg-surface" />
          </div>

          <div>
            <label className="assignment-edit__label--2 admin-muted-text">Số lần làm bài</label>
            <div className="assignment-edit__grid--2">
              {ATTEMPT_OPTIONS.map(opt => (
                <Button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, maxAttempts: opt.value })}
                  className={`assignment-edit__button--6 ${form.maxAttempts === opt.value
                    ? "assignment-edit__button--7 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                    : "assignment-edit__button--8 admin-bg-surface"
                    }`}>
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {selectedQuestions.size > 0 && (
          <div className="assignment-edit__panel--2 admin-bg-surface admin-accent-surface">
            <p className="assignment-edit__text--8">
              <span className="assignment-edit__text--9">Tóm tắt:</span> {form.title || '(chưa nhập tiêu đề)'} — {selectedQuestions.size} câu hỏi, {form.templateId ? `mẫu ${templateLabel(form.templateId)}` : 'danh sách câu hỏi'}, {form.examDuration} phút, {form.maxAttempts === 0 ? 'không giới hạn' : `${form.maxAttempts} lần`} làm bài
            </p>
          </div>
        )}

        <div className="assignment-edit__layout--8 admin-flex-row">
          <Button type="submit" disabled={submitting || !form.classId || !form.title || selectedQuestions.size === 0}
            className="assignment-edit__button--9 admin-white-text admin-bg-surface admin-accent-surface">
            {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </Button>
          <Button type="button" onClick={() => navigate(`/dashboard/assignments/${assignmentId}`)}
            className="assignment-edit__button--10 admin-muted-text admin-bg-surface admin-accent-surface">
            Hủy
          </Button>
        </div>
      </form>
    </div>
  );
}

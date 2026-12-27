import { IconFile, Button, Input, Select } from '../../components/ui/index.js';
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
    <div className="assignment-create__block">
      <div className="assignment-create__layout admin-flex-row">
        <div className="assignment-create__layout--2 admin-flex-row admin-bg-surface admin-accent-surface">
          <IconFile className="assignment-create__icon-file" />
        </div>
        <div>
          <h1 className="assignment-create__title">Tạo bài thi mới</h1>
          <p className="assignment-create__text admin-muted-text">Chọn câu hỏi từ Question Bank</p>
        </div>
      </div>

      {error && (
        <div className="assignment-create__layout--3 admin-border-danger admin-flex-row admin-bg-surface admin-accent-surface">
          <CircleAlert className="assignment-create__circle-alert" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="assignment-create__form">
        <div>
          <label className="assignment-create__label admin-muted-text">Tiêu đề bài thi *</label>
          <Input variant="plain" eventChange value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            className="assignment-create__field admin-panel-surface admin-bg-surface"
            placeholder="VD: Bài kiểm tra Toán chương 1" required />
        </div>

        <div>
          <label className="assignment-create__label admin-muted-text">Mô tả</label>
          <Input type="textarea" variant="plain" eventChange value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            className="assignment-create__textarea admin-panel-surface admin-bg-surface"
            rows={2} placeholder="Mô tả bài thi (không bắt buộc)" />
        </div>

        <div>
          <label className="assignment-create__label admin-muted-text">Lớp *</label>
          <Select variant="plain" eventChange value={form.classId} onChange={e => setForm({ ...form, classId: e.target.value })}
            className="assignment-create__select admin-panel-surface admin-bg-surface">
            <option value="">Chọn lớp</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>

        <div className="assignment-create__panel admin-panel-surface admin-bg-surface">
          <div className="assignment-create__layout--4 admin-flex-row">
            <div className="assignment-create__layout--5 admin-flex-row">
              <SquareCheck className="assignment-create__square-check" />
              <span className="assignment-create__text--2">Chọn câu hỏi</span>
            </div>
            <span className="assignment-create__text--3 admin-muted-text">
              {selectedQuestions.size}/{filteredQuestions.length} câu đã chọn
            </span>
          </div>

          <div className="assignment-create__block--2 admin-relative">
            <Search className="assignment-create__search admin-muted-text" />
            <Input variant="plain" eventChange value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm câu hỏi..."
              className="assignment-create__field--2 admin-bg-surface" />
          </div>

          {/* Phần chọn nhanh theo khoảng */}
          <div className="assignment-create__layout--6 admin-flex-row">
            <Input variant="plain" eventChange
              value={rangeInput}
              onChange={e => setRangeInput(e.target.value)}
              placeholder="VD: 1-20, 30-56"
              className="assignment-create__field--3 admin-flex-grow admin-bg-surface"
            />
            <Button
              type="button"
              onClick={handleRangeSelect}
              className="assignment-create__button admin-bg-surface admin-accent-surface"
            >
              Chọn khoảng
            </Button>
            <Button
              type="button"
              onClick={toggleAll}
              className="assignment-create__button--2 admin-muted-text admin-flex-row"
            >
              {selectedQuestions.size === filteredQuestions.length ? (
                <SquareCheck className="assignment-create__square-check--2" />
              ) : (
                <Square className="assignment-create__square" />
              )}
              {selectedQuestions.size === filteredQuestions.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </Button>
          </div>
          {rangeError && (
            <p className="assignment-create__text--4">{rangeError}</p>
          )}
          <p className="assignment-create__text--5 admin-muted-text">
            * Nhập số thứ tự hiển thị (1-based), cách nhau bằng dấu phẩy. Ví dụ: 1-5, 10, 15-20
          </p>

          <div className="assignment-create__block--3">
            {questionsLoading ? (
              <p className="assignment-create__text--6 admin-muted-text">Đang tải câu hỏi từ Ngân hàng câu hỏi...</p>
            ) : questionsError ? (
              <div className="assignment-create__text--7">
                <p className="assignment-create__text--8">Không tải được câu hỏi từ Ngân hàng câu hỏi: {questionsError}</p>
                <Button type="button" onClick={loadQuestions}
                  className="assignment-create__button admin-bg-surface admin-accent-surface">
                  Thử lại
                </Button>
              </div>
            ) : filteredQuestions.length === 0 ? (
              <p className="assignment-create__text--6 admin-muted-text">
                {allQuestions.length === 0
                  ? 'Ngân hàng câu hỏi đang trống — hãy thêm câu hỏi ở trang Ngân hàng câu hỏi trước.'
                  : 'Không tìm thấy câu hỏi khớp từ khóa.'}
              </p>
            ) : (
              filteredQuestions.map((q, index) => (
                <Button key={q.id} type="button" onClick={() => toggleQuestion(q.id)}
                  className={`assignment-create__button--3 ${selectedQuestions.has(q.id)
                    ? "assignment-create__button--4 admin-bg-surface admin-accent-surface"
                    : "assignment-create__button--5 admin-bg-surface"
                    }`}>
                  <div className="assignment-create__layout--7 admin-flex-row">
                    {selectedQuestions.has(q.id) ? (
                      <SquareCheck className="assignment-create__square-check--3" />
                    ) : (
                      <Square className="assignment-create__square--2 admin-muted-text" />
                    )}
                    <div className="assignment-create__block--4 admin-flex-grow admin-min-width-zero">
                      <p className="assignment-create__text--9">
                        <span className="assignment-create__text--10 admin-muted-text">#{index + 1}</span>
                        {q.content || q.question}
                      </p>
                      <div className="assignment-create__layout--8 admin-flex-row">
                        {q.subject && (
                          <span className="assignment-create__text--11">{q.subject}</span>
                        )}
                        {q.grade && (
                          <span className="assignment-create__text--12 admin-muted-text">Lớp {q.grade}</span>
                        )}
                        {q.points != null && (
                          <span className="assignment-create__text--12 admin-muted-text">{q.points} điểm</span>
                        )}
                        <span className="assignment-create__text--12 admin-muted-text">{q.options?.length || 0} đáp án</span>
                      </div>
                    </div>
                  </div>
                </Button>
              ))
            )}
          </div>
        </div>

        <div className="assignment-create__panel admin-panel-surface admin-bg-surface">
          <div className="assignment-create__layout--5 admin-flex-row">
            <Clock className="assignment-create__clock" />
            <span className="assignment-create__text--2">Cài đặt bài thi</span>
          </div>

          <TemplatePicker value={form.templateId} onChange={templateId => setForm({ ...form, templateId })} />
          <div>
            <label className="assignment-create__label admin-muted-text">Môn học</label>
            <Select variant="plain" eventChange value={form.subjectId} onChange={e => {
              const opt = subjectOptions.find(s => s.id === e.target.value);
              setForm({ ...form, subjectId: e.target.value, subject: opt ? opt.name : form.subject });
            }}
              className="assignment-create__select--2 admin-bg-surface">
              <option value="">— Chọn môn học —</option>
              {subjectOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>

          <div>
            <label className="assignment-create__label--2 admin-muted-text">Thời gian làm bài *</label>
            <div className="assignment-create__grid">
              {TIME_OPTIONS.map(opt => (
                <Button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, examDuration: opt.value })}
                  className={`assignment-create__button--6 ${form.examDuration === opt.value
                    ? "assignment-create__button--7 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                    : "assignment-create__button--8 admin-bg-surface"
                    }`}>
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="assignment-create__label admin-muted-text">Hạn nộp (tùy chọn)</label>
            <Input variant="plain" eventChange type="datetime-local" value={form.deadline}
              onChange={e => setForm({ ...form, deadline: e.target.value })}
              className="assignment-create__field--4 admin-bg-surface" />
          </div>

          <div>
            <label className="assignment-create__label--2 admin-muted-text">Số lần làm bài</label>
            <div className="assignment-create__grid--2">
              {ATTEMPT_OPTIONS.map(opt => (
                <Button key={opt.value} type="button"
                  onClick={() => setForm({ ...form, maxAttempts: opt.value })}
                  className={`assignment-create__button--6 ${form.maxAttempts === opt.value
                    ? "assignment-create__button--7 admin-flat-shadow admin-white-text admin-bg-surface admin-accent-surface"
                    : "assignment-create__button--8 admin-bg-surface"
                    }`}>
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {selectedQuestions.size > 0 && (
          <div className="assignment-create__panel--2 admin-bg-surface admin-accent-surface">
            <p className="assignment-create__text--13">
              <span className="assignment-create__text--14">Tóm tắt:</span> {form.title || '(chưa nhập tiêu đề)'} — {selectedQuestions.size} câu hỏi, {form.templateId ? `mẫu ${templateLabel(form.templateId)}` : 'danh sách câu hỏi'}, {pickedSubject ? `môn ${pickedSubject.name}, ` : ''}{form.examDuration} phút, {form.maxAttempts === 0 ? 'không giới hạn' : `${form.maxAttempts} lần`} làm bài
            </p>
          </div>
        )}

        <div className="assignment-create__layout--9 admin-flex-row">
          <Button type="submit" disabled={submitting || !form.classId || !form.title || selectedQuestions.size === 0}
            className="assignment-create__button--9 admin-white-text admin-bg-surface admin-accent-surface">
            {submitting ? 'Đang tạo...' : 'Tạo bài thi'}
          </Button>
          <Button type="button" onClick={() => navigate('/dashboard/assignments')}
            className="assignment-create__button--10 admin-muted-text admin-bg-surface admin-accent-surface">
            Hủy
          </Button>
        </div>
      </form>
    </div>
  );
}
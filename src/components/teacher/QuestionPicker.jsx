import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Select } from '../ui/index.js';
import { ChevronLeft, ChevronRight, Search, Square, SquareCheck, X } from 'lucide-react';
import { GRADES, SK_KEYS, subjKey, subjLabel } from '../../lib/questionBankMeta.js';
import '../../styles/components/question-picker.css';

const subjectOf = (q) => subjKey({ subject: q.subject || q.category || '' });
const gradeOf = (q) => Number(q.grade) || 0;

/**
 * Bộ chọn câu hỏi dùng chung cho Tạo/Sửa bài tập.
 * Gói gọn như Ngân hàng câu hỏi: ma trận môn × lớp bấm để lọc, chip môn,
 * tìm kiếm, chỉ câu đã chọn, chọn khoảng/tất cả theo bộ lọc và phân trang.
 * Lựa chọn ngoài bộ lọc hiện tại luôn được giữ nguyên.
 */
export default function QuestionPicker({ questions = [], selected, onChange, loading = false, error = '', onRetry, emptyText }) {
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('all');
  const [grade, setGrade] = useState(0);
  const [onlySelected, setOnlySelected] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [rangeInput, setRangeInput] = useState('');
  const [rangeError, setRangeError] = useState('');

  const subjects = useMemo(() => {
    const found = [...new Set(questions.map(subjectOf))];
    return [...SK_KEYS.filter((k) => found.includes(k)), ...found.filter((k) => !SK_KEYS.includes(k)).sort((a, b) => subjLabel(a).localeCompare(subjLabel(b), 'vi'))];
  }, [questions]);
  const grades = useMemo(() => [...new Set([...GRADES, ...questions.map(gradeOf).filter(Boolean)])].sort((a, b) => a - b), [questions]);
  const count = (s, g = 0) => questions.filter((q) => subjectOf(q) === s && (!g || gradeOf(q) === g)).length;
  const selectedCount = (s) => questions.filter((q) => subjectOf(q) === s && selected.has(q.id)).length;

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return questions
      .filter((q) => (subject === 'all' || subjectOf(q) === subject)
        && (!grade || gradeOf(q) === grade)
        && (!onlySelected || selected.has(q.id))
        && (!needle || `${q.content || q.question || ''} ${subjLabel(subjectOf(q))} ${q.category || ''}`.toLowerCase().includes(needle)))
      .sort((a, b) => subjLabel(subjectOf(a)).localeCompare(subjLabel(subjectOf(b)), 'vi') || gradeOf(a) - gradeOf(b));
  }, [questions, search, subject, grade, onlySelected, selected]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  useEffect(() => { setPage(1); }, [search, subject, grade, onlySelected, pageSize]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const filtering = subject !== 'all' || grade || onlySelected || search.trim();
  const reset = () => { setSubject('all'); setGrade(0); setOnlySelected(false); setSearch(''); };
  const pickCell = (s, g) => {
    if (subject === s && grade === g) { setSubject('all'); setGrade(0); }
    else { setSubject(s); setGrade(g); }
  };
  const toggle = (id) => { const next = new Set(selected); next.has(id) ? next.delete(id) : next.add(id); onChange(next); };
  const allFilteredSelected = filtered.length > 0 && filtered.every((q) => selected.has(q.id));
  const toggleFiltered = () => {
    const next = new Set(selected);
    filtered.forEach((q) => allFilteredSelected ? next.delete(q.id) : next.add(q.id));
    onChange(next);
  };
  const selectRange = () => {
    setRangeError('');
    if (!rangeInput.trim()) { setRangeError('Vui lòng nhập khoảng cần chọn'); return; }
    const indices = new Set();
    for (const part of rangeInput.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [a, b] = part.split('-').map((s) => parseInt(s, 10));
      const end = part.includes('-') ? b : a;
      if (!a || !end || a < 1 || end > filtered.length || a > end) {
        setRangeError(`Khoảng "${part}" không hợp lệ (1-${filtered.length})`); return;
      }
      for (let i = a; i <= end; i++) indices.add(i - 1);
    }
    const next = new Set(selected);
    indices.forEach((i) => next.add(filtered[i].id));
    onChange(next); setRangeInput('');
  };
  const pageNumbers = [...new Set([1, safePage - 1, safePage, safePage + 1, totalPages].filter((p) => p >= 1 && p <= totalPages))];

  if (loading) return <p className="question-picker__state">Đang tải câu hỏi từ Ngân hàng câu hỏi...</p>;
  if (error) return (
    <div className="question-picker__state">
      <p>Không tải được câu hỏi: {error}</p>
      {onRetry && <Button type="button" onClick={onRetry}>Thử lại</Button>}
    </div>
  );
  if (!questions.length) return <p className="question-picker__state">{emptyText || 'Ngân hàng câu hỏi đang trống.'}</p>;

  return (
    <div className="question-picker">
      <div className="question-picker__matrix-wrap">
        <div className="question-picker__matrix-head">
          <strong>Số câu theo môn và lớp</strong>
          <span>Bấm ô để lọc · đã chọn {selected.size}/{questions.length} câu</span>
        </div>
        <table className="question-picker__matrix">
          <thead><tr><th>Môn</th>{grades.map((g) => <th key={g}>Lớp {g}</th>)}<th>Tổng</th><th>Đã chọn</th></tr></thead>
          <tbody>
            {subjects.map((s) => (
              <tr key={s} className={subject === s ? 'is-active' : ''}>
                <td><Button type="button" onClick={() => pickCell(s, 0)} aria-pressed={subject === s && !grade}>{subjLabel(s)}</Button></td>
                {grades.map((g) => {
                  const n = count(s, g); const on = subject === s && grade === g;
                  return <td key={g}><Button type="button" disabled={!n} onClick={() => pickCell(s, g)} aria-pressed={on}
                    className={`question-picker__cell ${n ? 'has' : 'empty'} ${on ? 'on' : ''}`}
                    aria-label={`${subjLabel(s)}, lớp ${g}: ${n} câu`}>{n}</Button></td>;
                })}
                <td><strong>{count(s)}</strong></td>
                <td>{selectedCount(s) ? <span className="question-picker__picked">{selectedCount(s)}</span> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="question-picker__chips">
        <Button type="button" onClick={() => { setSubject('all'); setGrade(0); }} aria-pressed={subject === 'all'} className={subject === 'all' ? 'on' : ''}>Tất cả <b>{questions.length}</b></Button>
        {subjects.map((s) => (
          <Button key={s} type="button" onClick={() => pickCell(s, 0)} aria-pressed={subject === s} className={subject === s ? 'on' : ''}>
            {subjLabel(s)} <b>{count(s)}</b>{selectedCount(s) > 0 && <em>✓ {selectedCount(s)}</em>}
          </Button>
        ))}
      </div>

      <div className="question-picker__tools">
        <label className="question-picker__search"><Search aria-hidden="true" />
          <Input variant="plain" eventChange value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm câu hỏi..." aria-label="Tìm câu hỏi" />
        </label>
        <Select variant="plain" eventChange value={grade} onChange={(e) => setGrade(Number(e.target.value))} aria-label="Lọc theo lớp">
          <option value={0}>Mọi lớp</option>{grades.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
        </Select>
        <Button type="button" onClick={() => setOnlySelected((v) => !v)} aria-pressed={onlySelected} className={onlySelected ? 'on' : ''}>Chỉ câu đã chọn ({selected.size})</Button>
        {filtering && <Button type="button" onClick={reset}><X aria-hidden="true" /> Xóa lọc</Button>}
      </div>

      <div className="question-picker__tools">
        <Input variant="plain" eventChange value={rangeInput} onChange={(e) => setRangeInput(e.target.value)}
          placeholder="Chọn khoảng theo danh sách đang lọc: 1-20, 30-56" aria-label="Khoảng câu cần chọn" />
        <Button type="button" onClick={selectRange}>Chọn khoảng</Button>
        <Button type="button" onClick={toggleFiltered} disabled={!filtered.length}>
          {allFilteredSelected ? <SquareCheck aria-hidden="true" /> : <Square aria-hidden="true" />}
          {allFilteredSelected ? 'Bỏ chọn phần đang lọc' : `Chọn tất cả ${filtered.length} câu đang lọc`}
        </Button>
      </div>
      {rangeError && <p className="question-picker__error">{rangeError}</p>}

      <div className="question-picker__summary">
        <span><strong>{filtered.length}</strong> câu phù hợp{subject !== 'all' && <> · {subjLabel(subject)}</>}{grade > 0 && <> · Lớp {grade}</>}</span>
        <label>Hiển thị <Select variant="plain" eventChange value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Số câu mỗi trang">
          {[10, 20, 50].map((n) => <option key={n} value={n}>{n}/trang</option>)}
        </Select></label>
      </div>

      {!pageItems.length ? <p className="question-picker__state">Không có câu hỏi phù hợp bộ lọc.</p> : (
        <div className="question-picker__list">
          {pageItems.map((q, i) => {
            const index = (safePage - 1) * pageSize + i; const on = selected.has(q.id);
            const prev = pageItems[i - 1];
            return (
              <div key={q.id}>
                {(!prev || subjectOf(prev) !== subjectOf(q)) && <h3 className="question-picker__group">{subjLabel(subjectOf(q))}</h3>}
                <Button type="button" onClick={() => toggle(q.id)} aria-pressed={on} className={`question-picker__item ${on ? 'on' : ''}`}>
                  {on ? <SquareCheck aria-hidden="true" /> : <Square aria-hidden="true" />}
                  <span className="question-picker__body">
                    <span><small>#{index + 1}</small> {q.content || q.question}</span>
                    <small>{subjLabel(subjectOf(q))}{gradeOf(q) ? ` · Lớp ${gradeOf(q)}` : ''}{q.points != null ? ` · ${q.points} điểm` : ''} · {q.options?.length || 0} đáp án</small>
                  </span>
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="question-picker__pager" aria-label="Chuyển trang câu hỏi">
          <Button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} aria-label="Trang trước"><ChevronLeft aria-hidden="true" /></Button>
          {pageNumbers.map((p, i) => (
            <span key={p}>{i > 0 && p - pageNumbers[i - 1] > 1 && <em>…</em>}
              <Button type="button" onClick={() => setPage(p)} aria-current={p === safePage ? 'page' : undefined} className={p === safePage ? 'on' : ''}>{p}</Button>
            </span>
          ))}
          <Button type="button" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} aria-label="Trang sau"><ChevronRight aria-hidden="true" /></Button>
          <span>Trang {safePage}/{totalPages} · câu {filtered.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(filtered.length, safePage * pageSize)}</span>
        </nav>
      )}
    </div>
  );
}

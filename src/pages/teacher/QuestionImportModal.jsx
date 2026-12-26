import { useState, useRef, useEffect } from 'react';
import { Check, FolderOpen, X } from 'lucide-react';
import { useQuestionImportStore } from '../../stores/questionImportStore';
import { parseExcel } from '../../services/question-import/excel.parser';
import { parseWord } from '../../services/question-import/word.parser';
import { validateQuestion } from '../../services/question-import/question.validator';
import { Modal, PrimaryButton, GhostButton } from '../../components/ui';

export default function QuestionImportModal({ onClose, onImport, onSaveSingle, gameId }) {
  const fileInputRef = useRef(null);
  const { 
    file, fileType, questions, isParsing, isValid, 
    setFile, setQuestions, setIsParsing, updateQuestion, 
    removeQuestion, clearImport 
  } = useQuestionImportStore();

  const [editIdx, setEditIdx] = useState(null);
  const [editForm, setEditForm] = useState(null);

  useEffect(() => {
    return () => clearImport();
  }, []);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("File vượt quá dung lượng cho phép. Dung lượng tối đa: 10MB");
      return;
    }

    const name = selectedFile.name.toLowerCase();
    let type = null;
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) type = 'xlsx';
    else if (name.endsWith('.docx')) type = 'docx';

    if (!type) {
      alert("File không được hỗ trợ. Vui lòng chọn .xlsx, .xls hoặc .docx");
      return;
    }

    setFile(selectedFile, type);
    setIsParsing(true);

    try {
      let parsed = [];
      if (type === 'xlsx') {
        parsed = await parseExcel(selectedFile);
      } else {
        parsed = await parseWord(selectedFile);
      }
      setQuestions(parsed);
    } catch (err) {
      alert("Lỗi khi parse file: " + err.message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dt = new DataTransfer();
      dt.items.add(e.dataTransfer.files[0]);
      if (fileInputRef.current) {
        fileInputRef.current.files = dt.files;
        handleFileChange({ target: fileInputRef.current });
      }
    }
  };

  const startEdit = (idx) => {
    setEditIdx(idx);
    setEditForm(JSON.parse(JSON.stringify(questions[idx]))); // deep copy
  };

  const saveEdit = async () => {
    const validated = validateQuestion(editForm);
    updateQuestion(editIdx, validated);
    if (onSaveSingle && gameId) {
      await onSaveSingle(gameId, questions[editIdx]?.id, validated);
    }
    setEditIdx(null);
    setEditForm(null);
  };

  const handleConfirm = () => {
    if (!isValid) return;
    onImport(questions);
    onClose();
  };

  if (editIdx !== null) {
    return (
      <Modal onClose={() => setEditIdx(null)}>
        <h2 className="edu-font-display edu-text-xl edu-mb-4">Chỉnh sửa câu hỏi</h2>
        <div className="edu-space-y-3 edu-max-h-60vh edu-overflow-y-auto edu-pr-2">
          <div>
            <label className="edu-text-sm edu-font-semibold">Nội dung câu hỏi</label>
            <textarea 
              className="edu-w-full note-card edu-px-3 edu-py-2 edu-text-sm edu-border-ink-10 edu-mt-1-cc2c9a" 
              value={editForm.question} 
              onChange={e => setEditForm({...editForm, question: e.target.value})} 
            />
          </div>
          {editForm.answers.map((ans, i) => (
            <div key={i}>
              <label className="edu-text-sm edu-font-semibold">Đáp án {ans.key}</label>
              <input 
                className="edu-w-full note-card edu-px-3 edu-py-2 edu-text-sm edu-border-ink-10 edu-mt-1-cc2c9a" 
                value={ans.content} 
                onChange={e => {
                  const newAnswers = [...editForm.answers];
                  newAnswers[i].content = e.target.value;
                  setEditForm({...editForm, answers: newAnswers});
                }} 
              />
            </div>
          ))}
          <div>
            <label className="edu-text-sm edu-font-semibold">Đáp án đúng</label>
            <select 
              className="edu-w-full note-card edu-px-3 edu-py-2 edu-text-sm edu-border-ink-10 edu-mt-1-cc2c9a"
              value={editForm.correctAnswer || ""}
              onChange={e => setEditForm({...editForm, correctAnswer: e.target.value})}
            >
              <option value="">-- Chọn đáp án đúng --</option>
              {editForm.answers.map(a => <option key={a.key} value={a.key}>{a.key}</option>)}
            </select>
          </div>
          <div className="edu-grid edu-grid-cols-2 edu-gap-2">
            <div>
              <label className="edu-text-sm edu-font-semibold">Thời gian</label>
              <input type="number" className="edu-w-full note-card edu-px-3 edu-py-2 edu-text-sm edu-border-ink-10 edu-mt-1-cc2c9a" value={editForm.time || ""} onChange={e => setEditForm({...editForm, time: Number(e.target.value)})} />
            </div>
            <div>
              <label className="edu-text-sm edu-font-semibold">Điểm</label>
              <input type="number" className="edu-w-full note-card edu-px-3 edu-py-2 edu-text-sm edu-border-ink-10 edu-mt-1-cc2c9a" value={editForm.score || ""} onChange={e => setEditForm({...editForm, score: Number(e.target.value)})} />
            </div>
          </div>
        </div>
        <div className="edu-flex edu-gap-2 edu-mt-4 edu-justify-end">
          <GhostButton onClick={() => setEditIdx(null)}>Hủy</GhostButton>
          <PrimaryButton onClick={saveEdit}>Lưu</PrimaryButton>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      <h2 className="edu-font-display edu-text-2xl edu-mb-4 edu-text-center">Import câu hỏi</h2>
      
      {!file && !isParsing && (
        <>
          <div 
            className="edu-border-2 edu-border-dashed edu-border-ink-20 edu-rounded-2xl edu-p-10 edu-text-center edu-hover-bg-ink-5 edu-transition edu-cursor-pointer"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderOpen className="edu-w-9 edu-h-9 edu-mx-auto edu-mb-2 edu-text-ink-30" />
            <p className="edu-font-semibold edu-text-ink">Kéo file vào đây</p>
            <p className="edu-text-sm edu-text-8a7c63">hoặc click để chọn file</p>
            <p className="edu-text-xs edu-text-8a7c63 edu-mt-2-2c9310">Hỗ trợ .xlsx, .xls, .docx (Max: 10MB)</p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="edu-hidden" 
            accept=".xlsx, .xls, .docx" 
            onChange={handleFileChange} 
          />
          <div className="edu-flex edu-justify-between edu-mt-6 edu-text-sm">
            <a href="/sample.xlsx" download className="edu-text-teal edu-hover-underline edu-font-semibold">Tải file Excel mẫu</a>
            <a href="/sample.docx" download className="edu-text-teal edu-hover-underline edu-font-semibold">Tải file Word mẫu</a>
          </div>
        </>
      )}

      {isParsing && (
        <div className="edu-py-10 edu-text-center">
          <p className="edu-font-semibold edu-text-ink edu-animate-pulse">Đang xử lý file...</p>
        </div>
      )}

      {file && !isParsing && questions.length > 0 && (
        <>
          <div className="edu-flex edu-justify-between edu-items-center edu-mb-2">
            <h3 className="edu-font-semibold">Kết quả: {questions.length} câu</h3>
            <div className="edu-text-sm">
              <span className="edu-text-teal edu-mr-3 edu-inline-flex edu-items-center edu-gap-1"><Check className="edu-w-3-5 edu-h-3-5" /> {questions.filter(q => q.status === 'valid').length} hợp lệ</span>
              <span className="edu-text-ticket edu-inline-flex edu-items-center edu-gap-1"><X className="edu-w-3-5 edu-h-3-5" /> {questions.filter(q => q.status === 'invalid').length} lỗi</span>
            </div>
          </div>
          
          <div className="edu-max-h-50vh edu-overflow-y-auto edu-pr-2 edu-space-y-2 edu-mb-4">
            {questions.map((q, i) => (
              <div key={i} className={`edu-p-3 edu-rounded-xl edu-border ${q.status === 'valid' ? "edu-border-teal-30 edu-bg-teal-5" : "edu-border-ticket-30 edu-bg-ticket-5"}`}>
                <div className="edu-flex edu-justify-between edu-items-start edu-gap-2">
                  <div className="edu-flex-1 edu-min-w-0-179d12">
                    <p className="edu-font-semibold edu-text-sm edu-truncate">{q.question || "(Trống)"}</p>
                    <p className="edu-text-xs edu-text-8a7c63 edu-mt-1-cc2c9a">Đúng: {q.correctAnswer || "?"} | {q.time || 10}s</p>
                    {q.errors.map((e, ei) => <p key={ei} className="edu-text-xs edu-text-ticket edu-mt-1-cc2c9a">- {e.message}</p>)}
                  </div>
                  <div className="edu-flex edu-gap-2">
                    <button onClick={() => startEdit(i)} className="edu-text-xs edu-font-semibold edu-text-teal edu-hover-underline">Sửa</button>
                    <button onClick={() => removeQuestion(i)} className="edu-text-xs edu-font-semibold edu-text-ticket edu-hover-underline">Xóa</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="edu-flex edu-justify-between edu-gap-3">
            <GhostButton onClick={clearImport} className="edu-flex-1">Hủy bỏ</GhostButton>
            <PrimaryButton onClick={handleConfirm} disabled={!isValid} className="edu-flex-1">
              Confirm Import
            </PrimaryButton>
          </div>
        </>
      )}
    </Modal>
  );
}

import { useState, useRef, useEffect } from 'react';
import { Button, Input, Select, Modal } from "../../components/ui";
import { Check, FolderOpen, X } from 'lucide-react';
import { useQuestionImportStore } from '../../stores/questionImportStore';
import { parseExcel } from '../../services/question-import/excel.parser';
import { parseWord } from '../../services/question-import/word.parser';
import { validateQuestion } from '../../services/question-import/question.validator';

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
        <h2 className="question-import-modal__section-title">Chỉnh sửa câu hỏi</h2>
        <div className="question-import-modal__block">
          <div>
            <label className="question-import-modal__label">Nội dung câu hỏi</label>
            <Input type="textarea" variant="plain" eventChange 
              className="question-import-modal__textarea note-card" 
              value={editForm.question} 
              onChange={e => setEditForm({...editForm, question: e.target.value})} 
            />
          </div>
          {editForm.answers.map((ans, i) => (
            <div key={i}>
              <label className="question-import-modal__label">Đáp án {ans.key}</label>
              <Input variant="plain" eventChange 
                className="question-import-modal__field note-card" 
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
            <label className="question-import-modal__label">Đáp án đúng</label>
            <Select variant="plain" eventChange 
              className="question-import-modal__select note-card"
              value={editForm.correctAnswer || ""}
              onChange={e => setEditForm({...editForm, correctAnswer: e.target.value})}
            >
              <option value="">-- Chọn đáp án đúng --</option>
              {editForm.answers.map(a => <option key={a.key} value={a.key}>{a.key}</option>)}
            </Select>
          </div>
          <div className="question-import-modal__grid">
            <div>
              <label className="question-import-modal__label">Thời gian</label>
              <Input variant="plain" eventChange type="number" className="question-import-modal__field note-card" value={editForm.time || ""} onChange={e => setEditForm({...editForm, time: Number(e.target.value)})} />
            </div>
            <div>
              <label className="question-import-modal__label">Điểm</label>
              <Input variant="plain" eventChange type="number" className="question-import-modal__field note-card" value={editForm.score || ""} onChange={e => setEditForm({...editForm, score: Number(e.target.value)})} />
            </div>
          </div>
        </div>
        <div className="question-import-modal__layout admin-flex-row">
          <Button variant="ghost" onClick={() => setEditIdx(null)}>Hủy</Button>
          <Button variant="primary" onClick={saveEdit}>Lưu</Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose}>
      <h2 className="question-import-modal__section-title--2">Import câu hỏi</h2>
      
      {!file && !isParsing && (
        <>
          <div 
            className="question-import-modal__panel admin-outline-button"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderOpen className="question-import-modal__folder-open admin-muted-text" />
            <p className="question-import-modal__text">Kéo file vào đây</p>
            <p className="question-import-modal__text--2 admin-muted-text">hoặc click để chọn file</p>
            <p className="question-import-modal__text--3 admin-muted-text">Hỗ trợ .xlsx, .xls, .docx (Max: 10MB)</p>
          </div>
          <Input variant="plain" eventChange 
            type="file" 
            ref={fileInputRef} 
            className="question-import-modal__field--2" 
            accept=".xlsx, .xls, .docx" 
            onChange={handleFileChange} 
          />
          <div className="question-import-modal__layout--2 admin-flex-row">
            <a href="/sample.xlsx" download className="question-import-modal__link">Tải file Excel mẫu</a>
            <a href="/sample.docx" download className="question-import-modal__link">Tải file Word mẫu</a>
          </div>
        </>
      )}

      {isParsing && (
        <div className="question-import-modal__text--4">
          <p className="question-import-modal__text--5">Đang xử lý file...</p>
        </div>
      )}

      {file && !isParsing && questions.length > 0 && (
        <>
          <div className="question-import-modal__layout--3 admin-flex-row">
            <h3 className="question-import-modal__subsection-title">Kết quả: {questions.length} câu</h3>
            <div className="question-import-modal__text--6">
              <span className="question-import-modal__text--7"><Check className="question-import-modal__check" /> {questions.filter(q => q.status === 'valid').length} hợp lệ</span>
              <span className="question-import-modal__text--8"><X className="question-import-modal__x" /> {questions.filter(q => q.status === 'invalid').length} lỗi</span>
            </div>
          </div>
          
          <div className="question-import-modal__block--2">
            {questions.map((q, i) => (
              <div key={i} className={`question-import-modal__panel--2 ${q.status === 'valid' ? "question-import-modal__panel--3 admin-bg-surface admin-accent-surface" : "question-import-modal__panel--4 admin-border-ticket admin-bg-surface admin-accent-surface"}`}>
                <div className="question-import-modal__layout--4 admin-flex-row">
                  <div className="question-import-modal__block--3 admin-flex-grow admin-min-width-zero">
                    <p className="question-import-modal__text--9">{q.question || "(Trống)"}</p>
                    <p className="question-import-modal__text--10 admin-muted-text">Đúng: {q.correctAnswer || "?"} | {q.time || 10}s</p>
                    {q.errors.map((e, ei) => <p key={ei} className="question-import-modal__text--11">- {e.message}</p>)}
                  </div>
                  <div className="question-import-modal__layout--5 admin-flex-row">
                    <Button onClick={() => startEdit(i)} className="question-import-modal__button">Sửa</Button>
                    <Button onClick={() => removeQuestion(i)} className="question-import-modal__button--2">Xóa</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="question-import-modal__layout--6 admin-flex-row">
            <Button variant="ghost" onClick={clearImport} className="question-import-modal__ghost-button admin-flex-grow">Hủy bỏ</Button>
            <Button variant="primary" onClick={handleConfirm} disabled={!isValid} className="question-import-modal__primary-button admin-flex-grow">
              Confirm Import
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}

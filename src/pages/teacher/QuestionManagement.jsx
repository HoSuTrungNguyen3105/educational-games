import { useCallback, useEffect, useState } from 'react'
import { Button, Input, Select, GridCard, ManagementHeader, ManagementTable, ConfirmModal, Modal, EmptyState, ErrorState } from "../../components/ui";
import { FileText, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import { gameService, questionService } from '../../services/api.js'
import { rangeAll } from '../../lib/rangePagination.js'
import { gameLabel } from '../../lib/gameLabel.js'
import QuestionImportModal from './QuestionImportModal.jsx'
import BankQuestionPickerModal from './BankQuestionPickerModal.jsx'
import AiQuestionGenerateModal from './AiQuestionGenerateModal.jsx'

const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

const EMPTY_Q = { content: "", options: [{ id: "", content: "" }, { id: "", content: "" }, { id: "", content: "" }], correctAnswer: "", explanation: "", timeLimit: 15, points: 100 };

export default function QuestionManagement({ showToast, bankDocs = [], bankSubjects = [] }) {
  const [games, setGames] = useState(null);
  const [selectedGame, setSelectedGame] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_Q, options: EMPTY_Q.options.map(o => ({ ...o })) });
  const [editingIdx, setEditingIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, item: null });
  const [importOpen, setImportOpen] = useState(false);
  const [bankPickerOpen, setBankPickerOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const loadGames = useCallback(() => {
    setGames(null); setError(null);
    gameService.list().then(setGames).catch(e => setError(e.message));
  }, []);
  useEffect(() => { loadGames(); }, [loadGames]);

  const loadQuestions = useCallback(() => {
    if (!selectedGame) { setQuestions(null); return; }
    setQuestions(null); setError(null);
    // Trang sửa/lưu CẢ bộ câu hỏi của game nên cần toàn bộ → from/to "lấy tất cả".
    questionService.listByGame(selectedGame, rangeAll()).then((res) => setQuestions(res.items)).catch(e => setError(e.message));
  }, [selectedGame]);
  useEffect(() => { loadQuestions(); }, [loadQuestions]);

  const selectGame = (gameId) => {
    setSelectedGame(gameId || null);
    setQuestions(null);
    setModalOpen(false);
    setBankPickerOpen(false);
    setAiOpen(false);
    setEditingIdx(null);
  };

  const openCreate = () => {
    setForm({ content: "", options: [{ id: uid("ans"), content: "" }, { id: uid("ans"), content: "" }, { id: uid("ans"), content: "" }], correctAnswer: "", explanation: "", timeLimit: 15, points: 100 });
    setEditingIdx(null); setError(null); setModalOpen(true);
  };
  const openEdit = (q, idx) => {
    setForm({
      content: q.content || "",
      options: (q.options || []).map(o => ({ id: o.id || uid("ans"), content: o.content || "" })),
      correctAnswer: q.correctAnswer || "",
      explanation: q.explanation || "",
      timeLimit: q.timeLimit || 15,
      points: q.points || 100,
    });
    setEditingIdx(idx); setError(null); setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setError(null); };

  const updateOption = (idx, key, val) => {
    setForm(f => {
      const opts = [...f.options];
      opts[idx] = { ...opts[idx], [key]: val };
      return { ...f, options: opts };
    });
    setError(null);
  };
  const addOption = () => setForm(f => ({ ...f, options: [...f.options, { id: uid("ans"), content: "" }] }));
  const removeOption = (idx) => setForm(f => {
    const opts = f.options.filter((_, i) => i !== idx);
    const correctAnswer = f.correctAnswer === f.options[idx]?.id ? "" : f.correctAnswer;
    return { ...f, options: opts, correctAnswer };
  });

  const submit = async () => {
    if (!form.content.trim()) { setError("Nhập nội dung câu hỏi"); return; }
    const validOpts = form.options.filter(o => o.content.trim());
    if (validOpts.length < 2) { setError("Cần ít nhất 2 đáp án"); return; }
    if (!form.correctAnswer) { setError("Chọn đáp án đúng"); return; }

    setSaving(true); setError(null);
    try {
      const q = {
        content: form.content.trim(),
        options: validOpts,
        correctAnswer: form.correctAnswer,
        timeLimit: Number(form.timeLimit) || 15,
        points: Number(form.points) || 100,
        explanation: (form.explanation || "").trim(),
      };
      let updated;
      if (editingIdx !== null) {
        updated = [...questions];
        updated[editingIdx] = { ...updated[editingIdx], ...q };
        showToast("Đã cập nhật câu hỏi");
      } else {
        updated = [...(questions || []), { id: uid("question"), ...q }];
        showToast("Đã thêm câu hỏi mới");
      }
      await questionService.save(selectedGame, updated);
      closeModal(); loadQuestions();
    } catch (err) {
      setError(err.message || "Lỗi lưu");
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = (q, idx) => setConfirm({ open: true, item: { q, idx } });
  const doRemove = async () => {
    try {
      const updated = questions.filter((_, i) => i !== confirm.item.idx);
      await questionService.save(selectedGame, updated);
      showToast("Đã xóa câu hỏi");
      setConfirm({ open: false, item: null }); loadQuestions();
    } catch (err) { showToast(err.message || "Lỗi xóa", "error"); }
  };

  const confirmRemoveAll = () => setConfirm({ open: true, item: { _all: true } });
  const doRemoveAll = async () => {
    try {
      await questionService.save(selectedGame, []);
      showToast("Đã xóa tất cả câu hỏi của game này");
      setConfirm({ open: false, item: null }); loadQuestions();
    } catch (err) { showToast(err.message || "Lỗi xóa", "error"); }
  };

  const selectedGameObj = games?.find(g => g._id === selectedGame);

  const handleImport = async (importedQuestions) => {
    if (!selectedGame) return;
    try {
      const normalized = importedQuestions.map(q => {
        const options = (q.answers || q.options || []).map((a) => ({
          id: a.id || uid("ans"),
          content: a.content || a.text || "",
        }));

        let correctAnswer = q.correctAnswer || "";
        if (correctAnswer && correctAnswer.length <= 2) {
          const match = options.find((o, i) => {
            const key = (q.answers || q.options || [])[i]?.key || "";
            return key.toUpperCase() === correctAnswer.toUpperCase();
          });
          if (match) correctAnswer = match.id;
        }

        return {
          id: uid("question"),
          content: q.question || q.content || "",
          options,
          correctAnswer,
          timeLimit: Number(q.time) || 15,
          points: Number(q.score) || 100,
        };
      });
      const merged = [...(questions || []), ...normalized];
      await questionService.save(selectedGame, merged);
      showToast(`Đã import ${normalized.length} câu hỏi`);
      setImportOpen(false);
      loadQuestions();
    } catch (err) {
      showToast(err.message || "Lỗi import", "error");
    }
  };

  return (
    <div>
      <ManagementHeader subtitle="Quản lý câu hỏi" title="Câu hỏi">
        {selectedGame && <Button variant="primary" onClick={openCreate}>+ Thêm câu hỏi</Button>}
      </ManagementHeader>

      {error && !games && (
        <ErrorState subtitle={error} onRetry={loadGames} />
      )}

      <div className="question__panel admin-panel-surface admin-bg-surface note-card">
        <label className="question__label admin-muted-text">Chọn trò chơi</label>
        <Select variant="plain" eventChange
          value={selectedGame || ""}
          onChange={(e) => selectGame(e.target.value)}
          className="question__select admin-bg-surface"
        >
          <option value="">-- Chọn game --</option>
          {games?.map(g => {
            // questionsCount trong response /games đã là số câu THẬT (server
            // đếm lại từ collection questions) — game 0 câu ghi thêm
            // "— chưa có câu hỏi" để giáo viên thấy ngay game đang trống.
            const n = g.questionsCount || 0;
            return (
              <option key={g._id} value={g._id}>{gameLabel(g)} ({n} câu){n === 0 ? " — chưa có câu hỏi" : ""}</option>
            );
          })}
        </Select>
      </div>

      {!selectedGame && games && (
        <EmptyState icon={<FileText />} title="Chọn trò chơi" subtitle="Chọn một trò chơi để quản lý câu hỏi" />
      )}

      {selectedGame && (
        <ManagementTable
          viewKey="questions-by-game"
          title={`Câu hỏi — ${selectedGameObj ? gameLabel(selectedGameObj) : ""}`}
          count={questions ? questions.length : undefined}
          data={questions}
          error={!questions ? error : null}
          onRetry={loadQuestions}
          emptyLabel={questions && questions.length === 0 ? (
            <div className="question__management-table">
              <p>
                Game này chưa có câu hỏi nào. Học sinh mở game sẽ không có gì để chơi —
                hãy thêm câu hỏi đầu tiên bằng một trong các cách:
              </p>
              <div className="question__management-table--2 admin-flex-row">
                <Button variant="ghost" onClick={() => setBankPickerOpen(true)}>Lấy từ ngân hàng câu hỏi</Button>
              </div>
            </div>
          ) : "Chưa có câu hỏi nào."}
          extraActions={(
            <Button variant="ghost" onClick={() => setAiOpen(true)} disabled={!questions} title={questions ? 'Sinh câu hỏi trắc nghiệm bằng AI rồi thêm vào game này' : 'Đang tải câu hỏi của game…'}>
              <Sparkles className="question__management-table--3" /> Tạo câu hỏi bằng AI
            </Button>
          )}
          onImport={() => setImportOpen(true)}
          onRemoveAll={questions && questions.length > 0 ? confirmRemoveAll : null}
          headers={["#", "Nội dung", "Đáp án đúng", "Thời gian", "Điểm", ""]}
          renderGridCard={(q, idx) => (
            <GridCard
              key={q.id || idx}
              title={q.content}
              mono={`#${idx + 1}`}
              description={`Đáp án đúng: ${q.options?.find(o => o.id === q.correctAnswer)?.content || "—"}`}
              meta={`${q.options?.length || 0} đáp án · ${q.timeLimit}s · ${q.points} điểm`}
              onEdit={() => openEdit(q, idx)}
              onRemove={() => confirmRemove(q, idx)}
            />
          )}
          renderRow={(q, idx) => (
            <tr key={q.id || idx} className="question__management-table--4">
              <td className="question__management-table--5 admin-muted-text">{idx + 1}</td>
              <td className="question__management-table--6">{q.content}</td>
              <td className="question__management-table--7">
                {q.options?.find(o => o.id === q.correctAnswer)?.content || "—"}
              </td>
              <td className="question__management-table--7">{q.timeLimit}s</td>
              <td className="question__management-table--7">{q.points}</td>
              <td className="question__management-table--8">
                <div className="question__management-table--9 admin-flex-row">
                  <Button variant="icon" title="Chỉnh sửa" onClick={() => openEdit(q, idx)}><Pencil /></Button>
                  <Button variant="icon" title="Xóa" tone="danger" onClick={() => confirmRemove(q, idx)}><Trash2 /></Button>
                </div>
              </td>
            </tr>
          )}
        />
      )}

      {modalOpen && (
        <Modal wide open={modalOpen} onClose={closeModal}>
          <div className="question__block">
            <h2 className="question__section-title">{editingIdx !== null ? "Sửa câu hỏi" : "Thêm câu hỏi"}</h2>

            <div>
              <label className="question__label admin-muted-text">Nội dung câu hỏi *</label>
              <Input type="textarea" variant="plain" eventChange
                value={form.content}
                onChange={(e) => { setForm(f => ({ ...f, content: e.target.value })); setError(null); }}
                className="question__textarea admin-bg-surface"
                rows={2}
                placeholder="Nhập nội dung câu hỏi..."
              />
            </div>

            <div className="question__block--2">
              <label className="question__label admin-muted-text">Đáp án ({form.options.length})</label>
              {form.options.map((opt, i) => (
                <div key={opt.id} className="question__layout admin-flex-row">
                  <Input variant="plain" eventChange
                    type="radio"
                    name="correctAnswer"
                    checked={form.correctAnswer === opt.id}
                    onChange={() => { setForm(f => ({ ...f, correctAnswer: opt.id })); setError(null); }}
                    className="question__field"
                    title="Đánh dấu là đáp án đúng"
                  />
                  <Input variant="plain" eventChange
                    value={opt.content}
                    onChange={(e) => updateOption(i, "content", e.target.value)}
                    className="question__field--2 admin-flex-grow admin-bg-surface"
                    placeholder={`Đáp án ${i + 1}`}
                  />
                  {form.options.length > 2 && (
                    <Button variant="icon" title="Xóa đáp án" tone="danger" onClick={() => removeOption(i)}><X /></Button>
                  )}
                </div>
              ))}
              <Button onClick={addOption} className="question__button">+ Thêm đáp án</Button>
            </div>

            <div>
              <label className="question__label admin-muted-text">Giải thích sau khi trả lời</label>
              <Input type="textarea" variant="plain" eventChange
                value={form.explanation || ""}
                onChange={(e) => { setForm(f => ({ ...f, explanation: e.target.value })); setError(null); }}
                className="question__textarea admin-bg-surface" rows={2}
                placeholder="Ví dụ: 3 × 4 = 12 vì 4 + 4 + 4 = 12"
              />
            </div>
            <div className="question__grid">
              <div>
                <label className="question__label admin-muted-text">Thời gian (giây)</label>
                <Input variant="plain" eventChange type="number" min={5} max={120}
                  value={form.timeLimit}
                  onChange={(e) => { setForm(f => ({ ...f, timeLimit: e.target.value })); setError(null); }}
                  className="question__field--3 admin-bg-surface"
                />
              </div>
              <div>
                <label className="question__label admin-muted-text">Điểm</label>
                <Input variant="plain" eventChange type="number" min={10} max={500} step={10}
                  value={form.points}
                  onChange={(e) => { setForm(f => ({ ...f, points: e.target.value })); setError(null); }}
                  className="question__field--3 admin-bg-surface"
                />
              </div>
            </div>

            {error && <p className="question__text">{error}</p>}

            <div className="question__layout--2 admin-flex-row">
              <Button variant="ghost" onClick={closeModal}>Hủy</Button>
              <Button variant="primary" onClick={submit} disabled={saving}>
                {saving ? "Đang lưu..." : editingIdx !== null ? "Cập nhật" : "Thêm mới"}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal open={confirm.open}
        title={confirm.item?._all ? "Xóa tất cả câu hỏi" : "Xóa câu hỏi"}
        message={confirm.item?._all
          ? `Xóa tất cả câu hỏi của game "${selectedGameObj ? gameLabel(selectedGameObj) : ""}"?`
          : `Xóa "${confirm.item?.q?.content?.slice(0, 60)}..."?`}
        onConfirm={confirm.item?._all ? doRemoveAll : doRemove}
        onClose={() => setConfirm({ open: false, item: null })} />

      {aiOpen && selectedGame && (
        <AiQuestionGenerateModal
          gameId={selectedGame}
          gameName={selectedGameObj ? gameLabel(selectedGameObj) : ""}
          gameSubject={selectedGameObj?.subject || ""}
          existingQuestions={questions || []}
          showToast={showToast}
          onClose={() => setAiOpen(false)}
          onAdded={() => { loadQuestions(); loadGames(); }}
        />
      )}

      {bankPickerOpen && selectedGame && (
        <BankQuestionPickerModal
          docs={bankDocs}
          subjects={bankSubjects}
          gameId={selectedGame}
          gameName={selectedGameObj ? gameLabel(selectedGameObj) : ""}
          linkedBankIds={new Set((questions || []).map(q => q.bankId).filter(Boolean))}
          showToast={showToast}
          onClose={() => setBankPickerOpen(false)}
          onLinked={() => { loadQuestions(); loadGames(); }}
        />
      )}

      {importOpen && selectedGame && (
        <QuestionImportModal
          onClose={() => setImportOpen(false)}
          onImport={handleImport}
          onSaveSingle={async (gameId, questionId, data) => {
            try {
              await questionService.updateOne(gameId, questionId, data);
              showToast("Đã lưu câu hỏi");
              loadQuestions();
            } catch (err) {
              showToast(err.message || "Lỗi lưu", "error");
            }
          }}
          gameId={selectedGame}
        />
      )}
    </div>
  );
}

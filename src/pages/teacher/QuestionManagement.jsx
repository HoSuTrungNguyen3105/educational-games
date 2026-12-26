import { useCallback, useEffect, useState } from 'react'
import { FileText, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import { gameService, questionService } from '../../services/api.js'
import { rangeAll } from '../../lib/rangePagination.js'
import { gameLabel } from '../../lib/gameLabel.js'
import { GridCard, IconButton, ManagementHeader, ManagementTable, ConfirmModal, Modal, PrimaryButton, GhostButton, EmptyState, ErrorState } from '../../components/ui'
import QuestionImportModal from './QuestionImportModal.jsx'
import BankQuestionPickerModal from './BankQuestionPickerModal.jsx'
import AiQuestionGenerateModal from './AiQuestionGenerateModal.jsx'

const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

const EMPTY_Q = { content: "", options: [{ id: "", content: "" }, { id: "", content: "" }, { id: "", content: "" }], correctAnswer: "", timeLimit: 15, points: 100 };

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
    setForm({ content: "", options: [{ id: uid("ans"), content: "" }, { id: uid("ans"), content: "" }, { id: uid("ans"), content: "" }], correctAnswer: "", timeLimit: 15, points: 100 });
    setEditingIdx(null); setError(null); setModalOpen(true);
  };
  const openEdit = (q, idx) => {
    setForm({
      content: q.content || "",
      options: (q.options || []).map(o => ({ id: o.id || uid("ans"), content: o.content || "" })),
      correctAnswer: q.correctAnswer || "",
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
        {selectedGame && <PrimaryButton onClick={openCreate}>+ Thêm câu hỏi</PrimaryButton>}
      </ManagementHeader>

      {error && !games && (
        <ErrorState subtitle={error} onRetry={loadGames} />
      )}

      <div className="note-card edu-p-4 edu-bg-paper2">
        <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Chọn trò chơi</label>
        <select
          value={selectedGame || ""}
          onChange={(e) => selectGame(e.target.value)}
          className="edu-w-full edu-mt-1-cc2c9a edu-px-3 edu-py-2 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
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
        </select>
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
            <div className="edu-space-y-3 edu-py-2">
              <p>
                Game này chưa có câu hỏi nào. Học sinh mở game sẽ không có gì để chơi —
                hãy thêm câu hỏi đầu tiên bằng một trong các cách:
              </p>
              <div className="edu-flex edu-flex-wrap edu-justify-center edu-gap-2">
                <GhostButton onClick={() => setBankPickerOpen(true)}>Lấy từ ngân hàng câu hỏi</GhostButton>
              </div>
            </div>
          ) : "Chưa có câu hỏi nào."}
          extraActions={(
            <GhostButton onClick={() => setAiOpen(true)} disabled={!questions} title={questions ? 'Sinh câu hỏi trắc nghiệm bằng AI rồi thêm vào game này' : 'Đang tải câu hỏi của game…'}>
              <Sparkles className="edu-w-4 edu-h-4 edu-mr-1 edu-inline-block edu-mt-0-5" /> Tạo câu hỏi bằng AI
            </GhostButton>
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
            <tr key={q.id || idx} className="edu-border-b edu-border-ink-5 edu-last-border-0">
              <td className="edu-px-4 edu-py-2 edu-text-sm edu-text-8a7c63">{idx + 1}</td>
              <td className="edu-px-4 edu-py-2 edu-text-sm edu-max-w-xs edu-truncate">{q.content}</td>
              <td className="edu-px-4 edu-py-2 edu-text-sm">
                {q.options?.find(o => o.id === q.correctAnswer)?.content || "—"}
              </td>
              <td className="edu-px-4 edu-py-2 edu-text-sm">{q.timeLimit}s</td>
              <td className="edu-px-4 edu-py-2 edu-text-sm">{q.points}</td>
              <td className="edu-px-4 edu-py-2">
                <div className="edu-flex edu-items-center edu-justify-end edu-gap-1">
                  <IconButton title="Chỉnh sửa" onClick={() => openEdit(q, idx)}><Pencil /></IconButton>
                  <IconButton title="Xóa" tone="danger" onClick={() => confirmRemove(q, idx)}><Trash2 /></IconButton>
                </div>
              </td>
            </tr>
          )}
        />
      )}

      {modalOpen && (
        <Modal wide open={modalOpen} onClose={closeModal}>
          <div className="edu-p-6 edu-space-y-4">
            <h2 className="edu-font-display edu-text-lg edu-text-ink">{editingIdx !== null ? "Sửa câu hỏi" : "Thêm câu hỏi"}</h2>

            <div>
              <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Nội dung câu hỏi *</label>
              <textarea
                value={form.content}
                onChange={(e) => { setForm(f => ({ ...f, content: e.target.value })); setError(null); }}
                className="edu-w-full edu-mt-1-cc2c9a edu-px-3 edu-py-2 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
                rows={2}
                placeholder="Nhập nội dung câu hỏi..."
              />
            </div>

            <div className="edu-space-y-2">
              <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Đáp án ({form.options.length})</label>
              {form.options.map((opt, i) => (
                <div key={opt.id} className="edu-flex edu-items-center edu-gap-2">
                  <input
                    type="radio"
                    name="correctAnswer"
                    checked={form.correctAnswer === opt.id}
                    onChange={() => { setForm(f => ({ ...f, correctAnswer: opt.id })); setError(null); }}
                    className="edu-accent-teal"
                    title="Đánh dấu là đáp án đúng"
                  />
                  <input
                    value={opt.content}
                    onChange={(e) => updateOption(i, "content", e.target.value)}
                    className="edu-flex-1 edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
                    placeholder={`Đáp án ${i + 1}`}
                  />
                  {form.options.length > 2 && (
                    <IconButton title="Xóa đáp án" tone="danger" onClick={() => removeOption(i)}><X /></IconButton>
                  )}
                </div>
              ))}
              <button onClick={addOption} className="edu-text-xs edu-text-teal edu-hover-underline">+ Thêm đáp án</button>
            </div>

            <div className="edu-grid edu-grid-cols-2 edu-gap-4">
              <div>
                <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Thời gian (giây)</label>
                <input type="number" min={5} max={120}
                  value={form.timeLimit}
                  onChange={(e) => { setForm(f => ({ ...f, timeLimit: e.target.value })); setError(null); }}
                  className="edu-w-full edu-mt-1-cc2c9a edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
                />
              </div>
              <div>
                <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Điểm</label>
                <input type="number" min={10} max={500} step={10}
                  value={form.points}
                  onChange={(e) => { setForm(f => ({ ...f, points: e.target.value })); setError(null); }}
                  className="edu-w-full edu-mt-1-cc2c9a edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white edu-text-sm"
                />
              </div>
            </div>

            {error && <p className="edu-text-ticket edu-text-sm">{error}</p>}

            <div className="edu-flex edu-items-center edu-justify-end edu-gap-2 edu-pt-2 edu-border-t edu-border-ink-5">
              <GhostButton onClick={closeModal}>Hủy</GhostButton>
              <PrimaryButton onClick={submit} disabled={saving}>
                {saving ? "Đang lưu..." : editingIdx !== null ? "Cập nhật" : "Thêm mới"}
              </PrimaryButton>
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

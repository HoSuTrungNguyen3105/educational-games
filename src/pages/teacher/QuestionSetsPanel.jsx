import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, Select, BulkDeleteBar, Checkbox, ConfirmModal, Loader, Modal } from "../../components/ui";
import { Check, Eye, Layers, Pencil, RefreshCw, Sparkles, Trash2 } from 'lucide-react'
import { questionBankService } from '../../services/api.js'
import RangePagination from '../../components/RangePagination.jsx'
import { useRangePager } from '../../hooks/useRangePager.js'
import { GRADES, bankQuestionMatches, subjKey, subjLabel } from '../../lib/questionBankMeta.js'
import { AiGenerateQuestionsModal } from '../../components/ai/AiGenerateQuestionsModal.jsx'
import { matchBankIds, suggestSetNameFromPrompt, toBankQuestion } from '../../lib/bankQuestionShape.js'
import { useBulkSelection } from '../../lib/hooks.js'

/*
 * Mục BỘ ĐỀ trong trang Ngân hàng câu hỏi: đóng gói câu hỏi của bank thành
 * COMBO theo bài (vd "Tiếng Việt lớp 3" gồm N câu) — admin quản trị theo bộ,
 * học sinh thấy cả bộ như một thẻ luyện tập ở /question-sets.
 *
 * Panel này KHÔNG nạp lại câu hỏi: dùng chung `docs` + helper lọc
 * (bankQuestionMatches) của trang Ngân hàng để bộ chọn câu hỏi lọc đúng y
 * hệt danh sách câu hỏi. Xóa bộ chỉ xóa bộ — câu hỏi trong bank còn nguyên.
 *
 * Nút "Tạo câu hỏi bằng AI" (thanh công cụ + ngay trong form tạo/sửa bộ)
 * mở modal dùng chung AiGenerateQuestionsModal: câu AI sinh ra luôn vào
 * NGÂN HÀNG trước rồi mới nối vào bộ (xem addAiQuestions) — trang cha
 * được báo qua `onBankChanged` để nạp lại `docs` cho khớp. Mở từ thanh
 * công cụ còn có lựa chọn "Tạo bộ đề mới…": tạo luôn một bộ mới (tên
 * gợi ý từ prompt đã nhập) chứa các câu vừa sinh.
 *
 * Lưới thẻ bộ đề PHÂN TRANG PHÍA SERVER bằng cụm RangePagination +
 * useRangePager dùng chung (listSetsPaged, SETS_PER_PAGE thẻ/trang);
 * endpoint /question-banks/sets cắt đoạn sau khi lọc như các list quản
 * trị khác. Danh sách đầy đủ (allSets) chỉ phục vụ ô chọn bộ đích của
 * modal AI nên nạp riêng không kèm range.
 */

const label = "question-sets-panel__label admin-muted-text"
const box = "question-sets-panel__field admin-paper-surface admin-bg-surface"
const toolBtn = "question-sets-panel__tool-button"
const LET = 'ABCD'
const PICK_LIMIT = 300

const emptySetForm = () => ({ name: '', subject: 'viet', grade: '', description: '', questionIds: [] })

/* Giá trị ô chọn bộ đích trong modal AI cho lựa chọn "Tạo bộ đề mới…". */
const NEW_SET_VALUE = '__new__'

/* Cỡ trang lưới thẻ bộ đề — như lưới ảnh ở trang Thư viện ảnh (PR #149). */
const SETS_PER_PAGE = 20

export default function QuestionSetsPanel({ docs = [], subjects = [], showToast, onBankChanged }) {
  // `sets` là MỘT TRANG thẻ bộ đề do server cắt (listSetsPaged); `allSets`
  // là toàn bộ danh sách (chỉ tên + số câu) cho ô chọn bộ đích của modal
  // AI — ô chọn đó cần mọi bộ, không chỉ bộ ở trang đang xem.
  const [sets, setSets] = useState(null)
  const [setsTotal, setSetsTotal] = useState(0)
  const [allSets, setAllSets] = useState([])
  const [setsTick, setSetsTick] = useState(0)
  const [loadErr, setLoadErr] = useState('')
  const pager = useRangePager(setsTotal, SETS_PER_PAGE)

  const [form, setForm] = useState(emptySetForm)
  const [editing, setEditing] = useState(null) // null = đóng; 'new' = tạo; object = bộ đang sửa
  const [formErr, setFormErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [pSubj, setPSubj] = useState('all')
  const [pGrade, setPGrade] = useState(0)
  const [pSearch, setPSearch] = useState('')

  const [viewSet, setViewSet] = useState(null) // chi tiết bộ (kèm questions) đang xem
  const [viewBusy, setViewBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)
  const sel = useBulkSelection()
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // Tạo câu hỏi bằng AI: null = đóng; 'panel' = mở từ thanh công cụ
  // (chọn thêm bộ đích qua aiTargetSetId); 'form' = mở từ trong form
  // tạo/sửa bộ (câu mới nối thẳng vào form.questionIds của bộ đang mở).
  const [aiCtx, setAiCtx] = useState(null)
  const [aiTargetSetId, setAiTargetSetId] = useState('')
  // Prompt hiện tại trong modal AI (modal báo ra qua onPromptChange) +
  // tên bộ đề MỚI khi aiTargetSetId là NEW_SET_VALUE: tên được gợi ý từ
  // prompt (suggestSetNameFromPrompt) lúc người dùng chọn "Tạo bộ đề
  // mới…", sau đó họ tự sửa được trước khi bấm Thêm.
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiNewSetName, setAiNewSetName] = useState('')

  // Mọi thao tác ghi (tạo/sửa/xoá bộ, thêm câu AI) gọi load() để nạp lại
  // cả trang hiện tại lẫn danh sách đầy đủ; đổi trang chỉ chạy effect
  // phân trang. Trang vượt quá tổng mới (xoá bộ cuối của trang cuối) thì
  // useRangePager tự kẹp về trang hợp lệ → range đổi → effect nạp lại.
  const load = useCallback(() => setSetsTick((t) => t + 1), [])

  useEffect(() => {
    let alive = true
    questionBankService.listSets()
      .then((list) => { if (alive) setAllSets(Array.isArray(list) ? list : []) })
      .catch(() => { if (alive) setAllSets([]) })
    return () => { alive = false }
  }, [setsTick])

  const { from: setsFrom, to: setsTo } = pager.range
  useEffect(() => {
    let alive = true
    questionBankService.listSetsPaged({ from: setsFrom, to: setsTo })
      .then((r) => { if (!alive) return; setSets(r.items); setSetsTotal(r.total); setLoadErr('') })
      .catch((e) => {
        if (!alive) return
        setLoadErr(e.message || 'Không đọc được danh sách bộ đề')
        setSets([]); setSetsTotal(0)
      })
    return () => { alive = false }
  }, [setsFrom, setsTo, setsTick])

  const picked = useMemo(() => new Set(form.questionIds), [form.questionIds])

  const pickRows = useMemo(() => (docs || [])
    .filter((d) => bankQuestionMatches(d, subjKey(d), { subj: pSubj, grade: pGrade, search: pSearch })),
  [docs, pSubj, pGrade, pSearch])
  const pickShown = pickRows.slice(0, PICK_LIMIT)

  const togglePick = (id) => setForm((f) => ({
    ...f,
    questionIds: f.questionIds.includes(id) ? f.questionIds.filter((x) => x !== id) : [...f.questionIds, id],
  }))
  const pickAllFiltered = () => setForm((f) => ({
    ...f,
    questionIds: [...new Set([...f.questionIds, ...pickRows.map((d) => d.id)])],
  }))

  const openCreate = () => {
    setForm(emptySetForm()); setEditing('new'); setFormErr('')
    setPSubj('all'); setPGrade(0); setPSearch('')
  }
  const openEdit = async (s) => {
    setFormErr('')
    try {
      const detail = await questionBankService.getSet(s.id)
      setForm({
        name: detail.name || '', subject: subjKey(detail), grade: detail.grade ?? '',
        description: detail.description || '', questionIds: detail.questionIds || [],
      })
      setEditing(detail)
      setPSubj(detail.subject ? subjKey(detail) : 'all'); setPGrade(detail.grade || 0); setPSearch('')
    } catch (e) { showToast?.(e.message || 'Không đọc được bộ đề', 'error') }
  }

  const submit = async () => {
    if (!form.name.trim()) { setFormErr('Tên bộ đề là bắt buộc'); return }
    const payload = {
      name: form.name.trim(), subject: form.subject,
      grade: form.grade === '' ? null : Number(form.grade),
      description: form.description.trim(), questionIds: form.questionIds,
    }
    setSaving(true); setFormErr('')
    try {
      if (editing === 'new') { await questionBankService.createSet(payload); showToast?.('Đã tạo bộ đề') }
      else { await questionBankService.updateSet(editing.id, payload); showToast?.('Đã cập nhật bộ đề') }
      setEditing(null); load()
    } catch (e) { setFormErr(e.message || 'Không lưu được bộ đề') } finally { setSaving(false) }
  }

  /* ── Tạo câu hỏi bằng AI → ngân hàng (+ bộ đề) ──
   * Modal dùng chung lo phần sinh + duyệt chọn. Các câu đã chọn LUÔN
   * vào ngân hàng trước (createMany mode merge như đường nhập file —
   * server tự bỏ câu trùng); createMany không trả id nên tải lại bank
   * rồi khớp id thật bằng lib/bankQuestionShape.matchBankIds (câu bị
   * bỏ qua vì trùng khớp sang chính câu có sẵn — thêm câu đó vào bộ là
   * đúng ý người dùng). Đích sau đó tuỳ ngữ cảnh mở modal:
   *   · 'form'  — nối id vào form.questionIds của bộ đang tạo/sửa
   *               (chưa gọi API bộ; bộ được lưu khi bấm Lưu ở form).
   *   · 'panel' — tuỳ ô chọn bộ đích: bộ có sẵn thì getSet + updateSet
   *               nối thêm questionIds (server tự loại id không tồn
   *               tại); "Tạo bộ đề mới…" thì createSet với tên người
   *               dùng đã duyệt (gợi ý từ prompt) + môn/lớp của modal;
   *               không chọn thì chỉ vào ngân hàng. */
  const addAiQuestions = async (chosen, meta) => {
    const payloads = chosen
      .map((q) => toBankQuestion(q, { subject: meta.subject, grade: meta.grade, difficulty: meta.difficulty }))
      .filter(Boolean)
    if (!payloads.length) throw new Error('Không có câu hỏi hợp lệ nào để thêm.')
    const r = await questionBankService.createMany(payloads, 'merge')
    const fresh = await questionBankService.list({ limit: 5000 }).catch(() => null)
    const ids = fresh ? matchBankIds(fresh, payloads) : payloads.map((p) => p.id)
    if (!ids.length) throw new Error('Không thêm được câu nào vào ngân hàng (câu AI trùng hoặc không hợp lệ).')
    const reused = ids.length - (r.created || 0)
    const reusedNote = reused > 0 ? ` (${reused} câu đã có sẵn trong ngân hàng)` : ''
    if (aiCtx === 'form') {
      setForm((f) => ({ ...f, questionIds: [...new Set([...f.questionIds, ...ids])] }))
      onBankChanged?.()
      showToast?.(`Đã thêm ${ids.length} câu vào bộ đang ${editing === 'new' ? 'tạo' : 'sửa'}${reusedNote}`)
      return
    }
    onBankChanged?.()
    if (aiTargetSetId === NEW_SET_VALUE) {
      const name = aiNewSetName.trim() || suggestSetNameFromPrompt(meta.prompt)
      if (!name) throw new Error('Hãy nhập tên cho bộ đề mới.')
      try {
        await questionBankService.createSet({
          name, subject: meta.subject, grade: meta.grade ?? null,
          description: '', questionIds: ids,
        })
      } catch (e) {
        // Câu ĐÃ vào ngân hàng ở bước trên — nói rõ để người dùng biết,
        // và bấm Thêm lần nữa là an toàn: createMany merge tự bỏ câu
        // trùng, matchBankIds khớp lại đúng id, chỉ tạo lại bộ.
        throw new Error(`Đã thêm ${ids.length} câu vào ngân hàng nhưng chưa tạo được bộ đề mới: ${e?.message || 'lỗi không rõ'}. Bấm “Thêm” lần nữa để thử tạo lại bộ — câu hỏi sẽ không bị trùng.`, { cause: e })
      }
      load()
      showToast?.(`Đã thêm ${ids.length} câu vào ngân hàng và tạo bộ đề mới “${name}”${reusedNote}`)
    } else if (aiTargetSetId) {
      const detail = await questionBankService.getSet(aiTargetSetId)
      const merged = [...new Set([...(detail.questionIds || []), ...ids])]
      await questionBankService.updateSet(aiTargetSetId, {
        name: detail.name, subject: subjKey(detail), grade: detail.grade ?? null,
        description: detail.description || '', questionIds: merged,
      })
      load()
      showToast?.(`Đã thêm ${ids.length} câu vào bộ “${detail.name}”${reusedNote}`)
    } else if (r.created > 0) {
      showToast?.(`Đã thêm ${r.created} câu hỏi AI vào ngân hàng${r.skipped ? ` · bỏ qua ${r.skipped} câu trùng hoặc không hợp lệ` : ''}`)
    } else {
      showToast?.('Các câu đã chọn đều đã có trong ngân hàng (trùng) — không thêm câu mới', 'info')
    }
  }

  const openView = async (s) => {
    setViewBusy(true)
    try { setViewSet(await questionBankService.getSet(s.id)) }
    catch (e) { showToast?.(e.message || 'Không đọc được bộ đề', 'error') }
    finally { setViewBusy(false) }
  }

  const removeSet = async () => {
    if (!confirmDel) return
    try {
      await questionBankService.removeSet(confirmDel.id)
      showToast?.('Đã xóa bộ đề — câu hỏi trong ngân hàng vẫn còn nguyên')
      setConfirmDel(null); load()
    } catch (e) { showToast?.(e.message || 'Không xóa được bộ đề', 'error') }
  }

  // Xoá hàng loạt bộ đề: MỘT request { ids: [...] } tới
  // DELETE /question-banks/sets/bulk (backend đã có, frontend chưa nối).
  const removeSelectedSets = async () => {
    setBulkDeleting(true)
    try {
      const r = await questionBankService.bulkRemoveSets(sel.selected)
      showToast?.(`Đã xóa ${r?.deleted?.length ?? sel.count} bộ đề — câu hỏi trong ngân hàng vẫn còn nguyên`)
      sel.clear(); load()
    } catch (e) { showToast?.(e.message || 'Không xóa được các bộ đề đã chọn', 'error') }
    finally { setBulkDeleting(false) }
  }

  if (!sets) {
    return <div className="question-sets-panel__layout admin-flex-row"><Loader label="Đang đọc danh sách bộ đề..." /></div>
  }

  return (
    <div className="question-sets-panel__block">
      <div className="question-sets-panel__layout--2 admin-flex-row">
        <Button onClick={openCreate} className={`${toolBtn} question-sets-panel__button admin-ink-surface admin-bg-surface admin-accent-surface`}>+ Tạo bộ đề</Button>
        <Button onClick={() => { setAiTargetSetId(''); setAiNewSetName(''); setAiCtx('panel') }} className={`${toolBtn} question-sets-panel__button--2 admin-paper-surface admin-bg-surface`}><Sparkles className="question-sets-panel__sparkles" /> Tạo câu hỏi bằng AI</Button>
        <Button onClick={load} className={`${toolBtn} question-sets-panel__button--3 admin-muted-text admin-paper-surface admin-bg-surface`}><RefreshCw className="question-sets-panel__refresh-cw" /> Tải lại</Button>
      </div>
      <BulkDeleteBar count={sel.count} itemLabel="bộ đề" deleting={bulkDeleting}
        onDeleteSelected={removeSelectedSets} onClear={sel.clear} />

      {loadErr && <p className="question-sets-panel__text admin-border-danger admin-bg-surface admin-accent-surface note-card">{loadErr}</p>}

      <p className="question-sets-panel__text--2 admin-muted-text note-card">
        Bộ đề đóng gói nhiều câu của ngân hàng thành <strong className="question-sets-panel__emphasis">một combo</strong> — học sinh mở mục
        “Bộ đề luyện tập” sẽ thấy cả bộ (tên, môn, lớp, tổng số câu) và làm lần lượt hết các câu trong bộ.
      </p>

      {setsTotal === 0 ? (
        <div className="question-sets-panel__text--3 admin-muted-text note-card">
          Chưa có bộ đề nào. Bấm “+ Tạo bộ đề” để đóng gói câu hỏi theo bài.
        </div>
      ) : (
        <div className="edu-management-grid">
          {sets.map((s) => (
            <article key={s.id} className="question-sets-panel__card admin-flex-row note-card">
              <div className="question-sets-panel__layout--3 admin-flex-row">
                <Checkbox checked={sel.isSelected(s.id)} onChange={() => sel.toggle(s.id)}
                  label="Chọn" />
                <span className="question-sets-panel__badge admin-bg-surface admin-accent-surface admin-pill"><Layers className="question-sets-panel__layers" /> Bộ đề</span>
                <span className="question-sets-panel__badge--2 admin-muted-text admin-bg-surface admin-accent-surface admin-pill">{subjLabel(subjKey(s))}</span>
                <span className="question-sets-panel__badge--2 admin-muted-text admin-bg-surface admin-accent-surface admin-pill">{s.grade ? `Lớp ${s.grade}` : 'Chưa phân lớp'}</span>
                <span className="question-sets-panel__text--4 admin-flex-grow" />
                {s.questionCount > 0
                  ? <span className="question-sets-panel__badge--3 admin-bg-surface admin-accent-surface admin-pill">{s.questionCount} câu</span>
                  : <span className="question-sets-panel__badge--4 admin-bg-surface admin-accent-surface admin-pill">Bộ trống — 0 câu</span>}
              </div>

              <h3 className="question-sets-panel__subsection-title">{s.name}</h3>
              {s.description && <p className="question-sets-panel__text--5 admin-muted-text">{s.description}</p>}

              <div className="question-sets-panel__layout--4 admin-flex-row">
                <Button onClick={() => openView(s)} disabled={viewBusy}
                  className={`${toolBtn} question-sets-panel__button--4 admin-paper-surface admin-bg-surface`}><Eye className="question-sets-panel__eye" /> Xem câu trong bộ</Button>
                <Button onClick={() => openEdit(s)}
                  className={`${toolBtn} question-sets-panel__button--4 admin-paper-surface admin-bg-surface`}><Pencil className="question-sets-panel__pencil" /> Sửa</Button>
                <Button onClick={() => setConfirmDel(s)}
                  className={`${toolBtn} question-sets-panel__button--5 admin-border-danger admin-paper-surface admin-bg-surface`}><Trash2 className="question-sets-panel__trash2" /> Xóa</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {setsTotal > 0 && (
        <div className="question-sets-panel__layout--5 admin-flex-row">
          <span className="question-sets-panel__text--6 admin-muted-text">{setsTotal} bộ đề</span>
          <RangePagination {...pager.props} />
        </div>
      )}

      {/* Form tạo / sửa bộ */}
      {editing && (
        <Modal open onClose={() => setEditing(null)} wide align="bottom" contentClassName="question-sets-panel__modal">
          <div className="question-sets-panel__block--2">
            <h2 className="question-sets-panel__section-title">{editing === 'new' ? 'Tạo bộ đề' : 'Sửa bộ đề'}</h2>

            <label><span className={label}>Tên bộ đề *</span>
              <Input variant="plain" eventChange className={box} value={form.name} placeholder="VD: Tiếng Việt lớp 3 — Ôn tập tuần 5"
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </label>

            <div className="question-sets-panel__grid">
              <label><span className={label}>Môn</span>
                <Select variant="plain" eventChange className={box} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}>
                  {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
                </Select>
              </label>
              <label><span className={label}>Lớp</span>
                <Select variant="plain" eventChange className={box} value={form.grade} onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}>
                  <option value="">Chưa phân lớp</option>
                  {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </Select>
              </label>
            </div>

            <label><span className={label}>Mô tả (tuỳ chọn)</span>
              <Input variant="plain" eventChange className={box} value={form.description} placeholder="VD: Luyện từ và câu — chủ điểm gia đình"
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </label>

            {/* Bộ chọn câu hỏi — lọc giống hệt trang Ngân hàng */}
            <div className="question-sets-panel__block--3">
              <div className="question-sets-panel__layout--6 admin-flex-row">
                <span className={label + " question-sets-panel__text--7"}>Câu hỏi trong bộ</span>
                <span className="question-sets-panel__badge--3 admin-bg-surface admin-accent-surface admin-pill">Đã chọn {form.questionIds.length} câu</span>
                <span className="question-sets-panel__text--4 admin-flex-grow" />
                <Button onClick={() => setAiCtx('form')} className="question-sets-panel__button--6">
                  <Sparkles className="question-sets-panel__sparkles--2" /> Tạo bằng AI
                </Button>
                {form.questionIds.length > 0 && (
                  <Button onClick={() => setForm((f) => ({ ...f, questionIds: [] }))}
                    className="question-sets-panel__button--7">Bỏ chọn tất cả</Button>
                )}
              </div>
              <div className="question-sets-panel__layout--6 admin-flex-row">
                <Select variant="plain" eventChange value={pSubj} onChange={(e) => setPSubj(e.target.value)} className={`${box} question-sets-panel__select`} aria-label="Lọc theo môn">
                  <option value="all">Tất cả môn</option>
                  {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
                </Select>
                <Select variant="plain" eventChange value={pGrade} onChange={(e) => setPGrade(Number(e.target.value))} className={`${box} question-sets-panel__select`} aria-label="Lọc theo lớp">
                  <option value={0}>Mọi lớp</option>
                  {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </Select>
                <Input variant="plain" eventChange type="search" value={pSearch} placeholder="Tìm câu hỏi..." onChange={(e) => setPSearch(e.target.value)}
                  className={`${box} question-sets-panel__field--2 admin-flex-grow`} />
                <Button onClick={pickAllFiltered} disabled={!pickRows.length}
                  className={`${toolBtn} question-sets-panel__button--8 admin-paper-surface admin-bg-surface`}>
                  Chọn tất cả theo bộ lọc ({pickRows.length})
                </Button>
              </div>
              <div className="question-sets-panel__panel">
                {pickShown.map((d) => (
                  <label key={d.id} className="question-sets-panel__label--2 admin-flex-row">
                    <Input variant="plain" eventChange type="checkbox" checked={picked.has(d.id)} onChange={() => togglePick(d.id)} className="question-sets-panel__field--3" />
                    <span className="question-sets-panel__text--8 admin-flex-grow admin-min-width-zero">
                      <span className="question-sets-panel__text--9">{d.content}</span>
                      <span className="question-sets-panel__text--10 admin-muted-text">{subjLabel(subjKey(d))} · Lớp {d.grade || 1}</span>
                    </span>
                  </label>
                ))}
                {!pickShown.length && <p className="question-sets-panel__text--11 admin-muted-text">Không có câu hỏi phù hợp bộ lọc.</p>}
                {pickRows.length > PICK_LIMIT && (
                  <p className="question-sets-panel__text--12 admin-muted-text">Đang hiện {PICK_LIMIT}/{pickRows.length} câu — thu hẹp bộ lọc để xem phần còn lại (nút “Chọn tất cả” vẫn tính đủ {pickRows.length} câu).</p>
                )}
              </div>
            </div>

            {formErr && <p className="question-sets-panel__text--13">{formErr}</p>}

            <div className="question-sets-panel__layout--7 admin-flex-row">
              <Button variant="ghost" onClick={() => setEditing(null)} className="question-sets-panel__ghost-button">Hủy</Button>
              <Button variant="primary" onClick={submit} disabled={saving || !form.name.trim()} className="question-sets-panel__primary-button">
                {saving ? 'Đang lưu...' : editing === 'new' ? 'Tạo bộ đề' : 'Cập nhật bộ đề'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Xem câu trong bộ */}
      {viewSet && (
        <Modal open onClose={() => setViewSet(null)} wide align="bottom" contentClassName="question-sets-panel__modal">
          <div className="question-sets-panel__block--4">
            <h2 className="question-sets-panel__section-title">{viewSet.name}</h2>
            <p className="question-sets-panel__text--6 admin-muted-text">
              {subjLabel(subjKey(viewSet))} · {viewSet.grade ? `Lớp ${viewSet.grade}` : 'Chưa phân lớp'} · {(viewSet.questions || []).length} câu
            </p>
            <div className="question-sets-panel__block--5">
              {(viewSet.questions || []).map((q, i) => (
                <div key={q.id} className="question-sets-panel__block--6 note-card">
                  <p className="question-sets-panel__text--14"><strong>Câu {i + 1}.</strong> {q.content}</p>
                  <ol className="question-sets-panel__list">
                    {(q.options || []).map((o, oi) => {
                      const ok = o.id === q.correctAnswer
                      return (
                        <li key={o.id || oi} className={ok ? "question-sets-panel__list-item" : "question-sets-panel__list-item--2 admin-muted-text"}>
                          <span className="question-sets-panel__text--15">{LET[oi]}. {o.content}{ok ? <Check className="question-sets-panel__check" /> : ''}</span>
                        </li>
                      )
                    })}
                  </ol>
                  {q.explanation && <p className="question-sets-panel__text--16 admin-muted-text">{q.explanation}</p>}
                </div>
              ))}
              {!(viewSet.questions || []).length && (
                <p className="question-sets-panel__text--17 admin-muted-text">Bộ này đang trống — chưa có câu hỏi nào còn tồn tại trong ngân hàng.</p>
              )}
            </div>
            <div className="question-sets-panel__layout--8 admin-flex-row">
              <Button variant="ghost" onClick={() => setViewSet(null)} className="question-sets-panel__ghost-button">Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Tạo câu hỏi bằng AI — modal dùng chung; mở từ form thì đè lên
          modal form (Modal hỗ trợ xếp chồng, ESC chỉ đóng lớp trên). */}
      {aiCtx && (
        <AiGenerateQuestionsModal
          description={aiCtx === 'form' ? (
            <>
              AI sinh câu hỏi trắc nghiệm, thêm vào <strong className="question-sets-panel__ai-generate-questions-modal">ngân hàng</strong> và
              chọn sẵn vào bộ đề đang {editing === 'new' ? 'tạo' : 'sửa'}. Bạn duyệt từng câu rồi mới thêm.
            </>
          ) : (
            <>
              AI sinh câu hỏi trắc nghiệm rồi thêm vào <strong className="question-sets-panel__ai-generate-questions-modal">ngân hàng câu hỏi</strong> —
              có thể chọn thêm luôn vào một bộ đề bên dưới. Bạn duyệt từng câu rồi mới thêm.
            </>
          )}
          subjectField={{ kind: 'select', options: subjects.map((k) => ({ value: k, label: subjLabel(k) })) }}
          subjectText={(key) => subjLabel(key)}
          initialSubject={aiCtx === 'form' ? form.subject : 'viet'}
          initialGrade={aiCtx === 'form' ? (form.grade === '' ? 3 : Number(form.grade)) : 3}
          addLabel={(n) => (aiCtx === 'form' ? `Thêm ${n} câu đã chọn vào ngân hàng & bộ này` : `Thêm ${n} câu đã chọn`)}
          onAdd={addAiQuestions}
          onPromptChange={setAiPrompt}
          onClose={() => setAiCtx(null)}
        >
          {aiCtx === 'panel' && (
            <div>
              <label className={label} htmlFor="ai-gen-target-set">Đồng thời thêm vào bộ đề</label>
              <Select variant="plain" eventChange
                id="ai-gen-target-set"
                value={aiTargetSetId}
                onChange={(e) => {
                  const v = e.target.value
                  setAiTargetSetId(v)
                  // Chọn "Tạo bộ đề mới…" → điền sẵn tên gợi ý từ prompt
                  // đã nhập (giữ nguyên tên nếu người dùng đã tự sửa).
                  if (v === NEW_SET_VALUE) setAiNewSetName((cur) => cur || suggestSetNameFromPrompt(aiPrompt))
                }}
                className={box}
              >
                <option value="">Chỉ thêm vào ngân hàng</option>
                <option value={NEW_SET_VALUE}>Tạo bộ đề mới…</option>
                {allSets.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.questionCount || 0} câu)</option>
                ))}
              </Select>
              {aiTargetSetId === NEW_SET_VALUE && (
                <div className="question-sets-panel__block--7">
                  <label className={label} htmlFor="ai-gen-new-set-name">Tên bộ đề mới *</label>
                  <Input variant="plain" eventChange
                    id="ai-gen-new-set-name"
                    value={aiNewSetName}
                    onChange={(e) => setAiNewSetName(e.target.value)}
                    className={box}
                    placeholder="VD: Phép trừ 2 chữ số lớp 3"
                  />
                  <p className="question-sets-panel__text--18 admin-muted-text">
                    Tên được gợi ý từ yêu cầu bạn đã nhập cho AI — sửa lại nếu muốn. Bộ mới lấy môn/lớp theo lựa chọn ở trên.
                  </p>
                </div>
              )}
            </div>
          )}
        </AiGenerateQuestionsModal>
      )}

      <ConfirmModal open={!!confirmDel} title="Xóa bộ đề"
        message={confirmDel ? `Xóa bộ “${confirmDel.name}”? Chỉ xóa bộ đề — các câu hỏi trong ngân hàng vẫn còn nguyên.` : ''}
        onConfirm={removeSet}
        onClose={() => setConfirmDel(null)} />
    </div>
  )
}

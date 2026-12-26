import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Eye, Layers, Pencil, RefreshCw, Sparkles, Trash2 } from 'lucide-react'
import { questionBankService } from '../../services/api.js'
import { ConfirmModal, GhostButton, Loader, Modal, PrimaryButton } from '../../components/ui'
import RangePagination from '../../components/RangePagination.jsx'
import { useRangePager } from '../../hooks/useRangePager.js'
import { GRADES, bankQuestionMatches, subjKey, subjLabel } from '../../lib/questionBankMeta.js'
import { AiGenerateQuestionsModal } from '../../components/ai/AiGenerateQuestionsModal.jsx'
import { matchBankIds, suggestSetNameFromPrompt, toBankQuestion } from '../../lib/bankQuestionShape.js'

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

const label = "edu-text-11px edu-font-mono edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1"
const box = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-px-2-5 edu-py-1-5 edu-bg-paper edu-text-sm edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-60 edu-transition"
const toolBtn = "edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-text-sm edu-font-body edu-transition"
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

  if (!sets) {
    return <div className="edu-py-16 edu-flex edu-justify-center"><Loader label="Đang đọc danh sách bộ đề..." /></div>
  }

  return (
    <div className="edu-space-y-3">
      <div className="edu-flex edu-flex-wrap edu-gap-2">
        <button onClick={openCreate} className={`${toolBtn} edu-bg-ink edu-text-paper edu-border-ink edu-font-semibold`}>+ Tạo bộ đề</button>
        <button onClick={() => { setAiTargetSetId(''); setAiNewSetName(''); setAiCtx('panel') }} className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 edu-bg-paper edu-text-ink edu-border-ink-15 edu-hover-border-ink-35`}><Sparkles className="edu-w-3-5 edu-h-3-5" /> Tạo câu hỏi bằng AI</button>
        <button onClick={load} className={`${toolBtn} edu-bg-paper edu-text-ink-70 edu-border-ink-15 edu-hover-border-ink-35 edu-inline-flex edu-items-center edu-gap-1`}><RefreshCw className="edu-w-3-5 edu-h-3-5" /> Tải lại</button>
      </div>

      {loadErr && <p className="note-card edu-p-2-5 edu-bg-red-50 edu-border-red-200 edu-text-sm edu-text-red-700">{loadErr}</p>}

      <p className="note-card edu-p-2-5 edu-text-xs edu-text-8a7c63">
        Bộ đề đóng gói nhiều câu của ngân hàng thành <strong className="edu-text-ink">một combo</strong> — học sinh mở mục
        “Bộ đề luyện tập” sẽ thấy cả bộ (tên, môn, lớp, tổng số câu) và làm lần lượt hết các câu trong bộ.
      </p>

      {setsTotal === 0 ? (
        <div className="note-card edu-p-6 edu-text-center edu-text-sm edu-text-8a7c63">
          Chưa có bộ đề nào. Bấm “+ Tạo bộ đề” để đóng gói câu hỏi theo bài.
        </div>
      ) : (
        <div className="edu-management-grid">
          {sets.map((s) => (
            <article key={s.id} className="note-card edu-p-3 edu-flex edu-flex-col edu-gap-2">
              <div className="edu-flex edu-items-center edu-gap-1-5 edu-flex-wrap">
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-teal-10 edu-text-teal edu-text-11px edu-inline-flex edu-items-center edu-gap-1"><Layers className="edu-w-3 edu-h-3" /> Bộ đề</span>
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-ink-5 edu-text-ink-70 edu-text-11px">{subjLabel(subjKey(s))}</span>
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-ink-5 edu-text-ink-70 edu-text-11px">{s.grade ? `Lớp ${s.grade}` : 'Chưa phân lớp'}</span>
                <span className="edu-flex-1" />
                {s.questionCount > 0
                  ? <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-gold-20 edu-text-7a5b12 edu-text-11px edu-font-semibold">{s.questionCount} câu</span>
                  : <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-red-50 edu-text-red-600 edu-text-11px edu-font-semibold">Bộ trống — 0 câu</span>}
              </div>

              <h3 className="edu-font-display edu-text-base edu-text-ink edu-leading-snug">{s.name}</h3>
              {s.description && <p className="edu-text-13px edu-text-ink-70 edu-leading-snug">{s.description}</p>}

              <div className="edu-flex edu-flex-wrap edu-gap-1-5 edu-mt-auto edu-pt-1 edu-border-t edu-border-ink-10">
                <button onClick={() => openView(s)} disabled={viewBusy}
                  className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1 edu-imp-px-2-5 edu-imp-py-1 edu-imp-text-xs edu-bg-paper edu-border-ink-15 edu-hover-border-ink-35`}><Eye className="edu-w-3 edu-h-3" /> Xem câu trong bộ</button>
                <button onClick={() => openEdit(s)}
                  className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1 edu-imp-px-2-5 edu-imp-py-1 edu-imp-text-xs edu-bg-paper edu-border-ink-15 edu-hover-border-ink-35`}><Pencil className="edu-w-3 edu-h-3" /> Sửa</button>
                <button onClick={() => setConfirmDel(s)}
                  className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1 edu-imp-px-2-5 edu-imp-py-1 edu-imp-text-xs edu-bg-paper edu-text-red-600 edu-border-red-200 edu-hover-bg-red-50`}><Trash2 className="edu-w-3 edu-h-3" /> Xóa</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {setsTotal > 0 && (
        <div className="edu-flex edu-items-center edu-justify-end edu-gap-2">
          <span className="edu-text-xs edu-text-8a7c63">{setsTotal} bộ đề</span>
          <RangePagination {...pager.props} />
        </div>
      )}

      {/* Form tạo / sửa bộ */}
      {editing && (
        <Modal open onClose={() => setEditing(null)} wide align="bottom" contentClassName="edu-max-w-2xl edu-imp-max-h-92vh">
          <div className="edu-p-4 edu-sm-p-5 edu-space-y-3-5">
            <h2 className="edu-font-display edu-text-lg edu-text-ink">{editing === 'new' ? 'Tạo bộ đề' : 'Sửa bộ đề'}</h2>

            <label><span className={label}>Tên bộ đề *</span>
              <input className={box} value={form.name} placeholder="VD: Tiếng Việt lớp 3 — Ôn tập tuần 5"
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </label>

            <div className="edu-grid edu-grid-cols-2 edu-gap-2-5">
              <label><span className={label}>Môn</span>
                <select className={box} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}>
                  {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
                </select>
              </label>
              <label><span className={label}>Lớp</span>
                <select className={box} value={form.grade} onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}>
                  <option value="">Chưa phân lớp</option>
                  {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </select>
              </label>
            </div>

            <label><span className={label}>Mô tả (tuỳ chọn)</span>
              <input className={box} value={form.description} placeholder="VD: Luyện từ và câu — chủ điểm gia đình"
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </label>

            {/* Bộ chọn câu hỏi — lọc giống hệt trang Ngân hàng */}
            <div className="edu-space-y-2">
              <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                <span className={label + " edu-imp-mb-0"}>Câu hỏi trong bộ</span>
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-gold-20 edu-text-7a5b12 edu-text-11px edu-font-semibold">Đã chọn {form.questionIds.length} câu</span>
                <span className="edu-flex-1" />
                <button onClick={() => setAiCtx('form')} className="edu-text-11px edu-font-semibold edu-text-teal edu-hover-underline edu-inline-flex edu-items-center edu-gap-1">
                  <Sparkles className="edu-w-3 edu-h-3" /> Tạo bằng AI
                </button>
                {form.questionIds.length > 0 && (
                  <button onClick={() => setForm((f) => ({ ...f, questionIds: [] }))}
                    className="edu-text-11px edu-text-red-600 edu-hover-underline">Bỏ chọn tất cả</button>
                )}
              </div>
              <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                <select value={pSubj} onChange={(e) => setPSubj(e.target.value)} className={`${box} edu-imp-w-auto`} aria-label="Lọc theo môn">
                  <option value="all">Tất cả môn</option>
                  {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
                </select>
                <select value={pGrade} onChange={(e) => setPGrade(Number(e.target.value))} className={`${box} edu-imp-w-auto`} aria-label="Lọc theo lớp">
                  <option value={0}>Mọi lớp</option>
                  {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </select>
                <input type="search" value={pSearch} placeholder="Tìm câu hỏi..." onChange={(e) => setPSearch(e.target.value)}
                  className={`${box} edu-flex-1 edu-min-w-140px edu-imp-w-auto`} />
                <button onClick={pickAllFiltered} disabled={!pickRows.length}
                  className={`${toolBtn} edu-imp-py-1-5 edu-imp-text-xs edu-bg-paper edu-border-ink-15 edu-hover-border-ink-35 edu-disabled-opacity-50`}>
                  Chọn tất cả theo bộ lọc ({pickRows.length})
                </button>
              </div>
              <div className="edu-max-h-72 edu-overflow-y-auto edu-border edu-border-ink-10 edu-rounded-lg edu-divide-y edu-divide-ink-10">
                {pickShown.map((d) => (
                  <label key={d.id} className="edu-flex edu-items-start edu-gap-2-5 edu-px-3 edu-py-2 edu-hover-bg-ink-5 edu-cursor-pointer">
                    <input type="checkbox" checked={picked.has(d.id)} onChange={() => togglePick(d.id)} className="edu-accent-teal edu-mt-0-5-f8e47d" />
                    <span className="edu-flex-1 edu-min-w-0-179d12">
                      <span className="edu-block edu-text-sm edu-text-ink edu-leading-snug">{d.content}</span>
                      <span className="edu-block edu-text-11px edu-text-8a7c63">{subjLabel(subjKey(d))} · Lớp {d.grade || 1}</span>
                    </span>
                  </label>
                ))}
                {!pickShown.length && <p className="edu-px-3 edu-py-3 edu-text-sm edu-text-8a7c63">Không có câu hỏi phù hợp bộ lọc.</p>}
                {pickRows.length > PICK_LIMIT && (
                  <p className="edu-px-3 edu-py-2 edu-text-11px edu-text-8a7c63">Đang hiện {PICK_LIMIT}/{pickRows.length} câu — thu hẹp bộ lọc để xem phần còn lại (nút “Chọn tất cả” vẫn tính đủ {pickRows.length} câu).</p>
                )}
              </div>
            </div>

            {formErr && <p className="edu-text-sm edu-text-ticket">{formErr}</p>}

            <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
              <GhostButton onClick={() => setEditing(null)} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Hủy</GhostButton>
              <PrimaryButton onClick={submit} disabled={saving || !form.name.trim()} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
                {saving ? 'Đang lưu...' : editing === 'new' ? 'Tạo bộ đề' : 'Cập nhật bộ đề'}
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {/* Xem câu trong bộ */}
      {viewSet && (
        <Modal open onClose={() => setViewSet(null)} wide align="bottom" contentClassName="edu-max-w-2xl edu-imp-max-h-92vh">
          <div className="edu-p-4 edu-sm-p-5 edu-space-y-3">
            <h2 className="edu-font-display edu-text-lg edu-text-ink">{viewSet.name}</h2>
            <p className="edu-text-xs edu-text-8a7c63">
              {subjLabel(subjKey(viewSet))} · {viewSet.grade ? `Lớp ${viewSet.grade}` : 'Chưa phân lớp'} · {(viewSet.questions || []).length} câu
            </p>
            <div className="edu-space-y-3 edu-max-h-60vh edu-overflow-y-auto edu-pr-1">
              {(viewSet.questions || []).map((q, i) => (
                <div key={q.id} className="note-card edu-p-3 edu-space-y-1-5">
                  <p className="edu-text-sm edu-text-ink edu-leading-snug"><strong>Câu {i + 1}.</strong> {q.content}</p>
                  <ol className="edu-space-y-0-5 edu-text-13px">
                    {(q.options || []).map((o, oi) => {
                      const ok = o.id === q.correctAnswer
                      return (
                        <li key={o.id || oi} className={ok ? "edu-text-teal edu-font-medium" : "edu-text-ink-75"}>
                          <span className="edu-inline-flex edu-items-center edu-gap-1">{LET[oi]}. {o.content}{ok ? <Check className="edu-w-3 edu-h-3" /> : ''}</span>
                        </li>
                      )
                    })}
                  </ol>
                  {q.explanation && <p className="edu-text-11px edu-text-8a7c63">{q.explanation}</p>}
                </div>
              ))}
              {!(viewSet.questions || []).length && (
                <p className="edu-text-sm edu-text-8a7c63">Bộ này đang trống — chưa có câu hỏi nào còn tồn tại trong ngân hàng.</p>
              )}
            </div>
            <div className="edu-flex edu-justify-end">
              <GhostButton onClick={() => setViewSet(null)} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Đóng</GhostButton>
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
              AI sinh câu hỏi trắc nghiệm, thêm vào <strong className="edu-text-ink">ngân hàng</strong> và
              chọn sẵn vào bộ đề đang {editing === 'new' ? 'tạo' : 'sửa'}. Bạn duyệt từng câu rồi mới thêm.
            </>
          ) : (
            <>
              AI sinh câu hỏi trắc nghiệm rồi thêm vào <strong className="edu-text-ink">ngân hàng câu hỏi</strong> —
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
              <select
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
              </select>
              {aiTargetSetId === NEW_SET_VALUE && (
                <div className="edu-mt-2-2c9310">
                  <label className={label} htmlFor="ai-gen-new-set-name">Tên bộ đề mới *</label>
                  <input
                    id="ai-gen-new-set-name"
                    value={aiNewSetName}
                    onChange={(e) => setAiNewSetName(e.target.value)}
                    className={box}
                    placeholder="VD: Phép trừ 2 chữ số lớp 3"
                  />
                  <p className="edu-text-11px edu-text-8a7c63 edu-mt-1-cc2c9a">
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

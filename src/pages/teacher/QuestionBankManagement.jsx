import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, FileDown, FolderOpen, Copy, Layers, Link2, MessageSquare, Pencil, Plus, RefreshCw, Rocket, Search, Sparkles, Trash2, Upload, Volume2, X } from 'lucide-react'
import { questionBankService } from '../../services/api.js'
import { AiGenerateQuestionsModal } from '../../components/ai/AiGenerateQuestionsModal.jsx'
import { toBankQuestion } from '../../lib/bankQuestionShape.js'
import { BulkDeleteBar, ConfirmModal, GhostButton, Loader, ManagementHeader, Modal, PrimaryButton } from '../../components/ui'
import RangePagination from '../../components/RangePagination.jsx'
import { useRangePager } from '../../hooks/useRangePager.js'
import { bulkInChunks, useBulkSelection } from '../../lib/hooks.js'
import { GRADES, SK, SK_KEYS, subjKey, subjLabel } from '../../lib/questionBankMeta.js'
import QuestionSetsPanel from './QuestionSetsPanel.jsx'
import GameQuestionsPanel from './GameQuestionsPanel.jsx'

/*
 * Ngân hàng câu hỏi — bản React của mục "bank" trong src/games/_tools/admin.html.
 *
 * Khác biệt cốt lõi: tool cũ đọc/ghi localStorage của một trình duyệt, còn trang
 * này đọc/ghi collection `question_banks` qua API, nên dữ liệu dùng chung cho mọi
 * máy và "Áp dụng vào game" là link thật (bankId) thay vì ghi đè file lưu.
 *
 * Chuẩn dữ liệu giữ nguyên như tool cũ để tệp CSV/JSON cũ nhập được:
 *  · 2–4 đáp án khác rỗng, không trùng nhau (không tính hoa thường)
 *  · phải chọn được đáp án đúng
 *  · lớp 1–5, emoji tuỳ chọn, giải thích tuỳ chọn, giọng đọc vi-VN / en-US
 */

const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 9)}`
const LANGS = { 'vi-VN': 'Tiếng Việt', 'en-US': 'Tiếng Anh' }
const LET = 'ABCD'

/* Cỡ trang lưới thẻ câu hỏi — như lưới ảnh ở trang Thư viện ảnh (PR #149). */
const PER_PAGE = 20

/* Cột CSV giống trang admin cũ — tệp xuất từ đó nhập sang đây không cần sửa. */
const CSVH = ['mon', 'lop', 'cau_hoi', 'dap_an_dung', 'sai_1', 'sai_2', 'sai_3', 'bieu_tuong', 'giai_thich', 'ngon_ngu']

const label = "edu-text-11px edu-font-mono edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1"
const box = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-px-2-5 edu-py-1-5 edu-bg-paper edu-text-sm edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-60 edu-transition"
const toolBtn = "edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-text-sm edu-font-body edu-transition edu-focus-visible-outline-none edu-focus-visible-ring-2 edu-focus-visible-ring-gold-60"
const softBtn = `${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 edu-bg-paper edu-text-ink edu-border-ink-15 edu-hover-border-ink-35 edu-hover-bg-ink-5`
const iconBtn = "edu-inline-flex edu-items-center edu-justify-center edu-w-8 edu-h-8 edu-rounded-lg edu-text-ink-60 edu-hover-bg-ink-5 edu-hover-text-ink edu-transition edu-focus-visible-outline-none edu-focus-visible-ring-2 edu-focus-visible-ring-gold-60"

/* Ô số liệu đầu trang; có onClick thì là nút lọc nhanh. */
function StatTile({ title, value, hint, tone = 'text-ink', onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`note-card edu-p-3 edu-text-left ${onClick ? "edu-hover-translate-y-0-5 edu-transition" : ''}`}>
      <span className="edu-block edu-text-11px edu-font-mono edu-text-8a7c63">{title}</span>
      <span className={`edu-block edu-font-display edu-text-2xl edu-leading-tight ${tone}`}>{value}</span>
      <span className="edu-block edu-text-11px edu-text-8a7c63">{hint}</span>
    </Tag>
  )
}

/** Luật của tool cũ (qIssues) áp lên document trong DB. */
function qIssues(q) {
  const er = []
  if (!q?.content?.trim()) er.push('thiếu câu hỏi')
  const opts = (q?.options || []).map((o) => String(o?.content || '').trim())
  if (opts.length < 2 || opts.length > 4 || opts.some((t) => !t)) er.push('cần 2–4 đáp án không rỗng')
  else {
    const ci = opts.findIndex((_, i) => q.options[i]?.id === q.correctAnswer)
    if (ci < 0) er.push('đáp án đúng không hợp lệ')
    if (new Set(opts.map((t) => t.toLowerCase())).size < opts.length) er.push('có đáp án trùng nhau')
  }
  if (q?.grade != null && !GRADES.includes(Number(q.grade))) er.push('lớp phải từ 1 đến 5')
  return er
}
const correctText = (q) => String(q?.options?.find((o) => o.id === q.correctAnswer)?.content || '').trim()

/* ── CSV ─────────────────────────────────────────────────────────────────── */
const csvQ = (v) => (/[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v))

function toCSV(docs) {
  const rows = [CSVH.join(',')]
  docs.forEach((d) => {
    const right = correctText(d)
    const wr = (d.options || []).map((o) => String(o.content || '').trim()).filter((t) => t && t.toLowerCase() !== right.toLowerCase())
    rows.push([subjKey(d), d.grade || 1, d.content, right, wr[0] || '', wr[1] || '', wr[2] || '', d.icon || '', d.explanation || '', d.lang || 'vi-VN'].map(csvQ).join(','))
  })
  return '\ufeff' + rows.join('\r\n')
}

function parseCSV(t) {
  t = t.replace(/^\ufeff/, '')
  const rows = []
  let row = [], f = '', q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = [] }
    else f += c
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim()))
}

/** CSV → mảng document DB. Dòng thiếu dữ liệu bị bỏ và báo lại theo số dòng. */
function fromCSV(text) {
  const rows = parseCSV(text)
  if (rows.length < 2) throw new Error('File CSV trống hoặc thiếu dòng dữ liệu.')
  const h = rows[0].map((x) => x.trim().toLowerCase())
  const idx = (n) => h.indexOf(n)
  if (idx('cau_hoi') < 0 || idx('dap_an_dung') < 0) throw new Error('Thiếu cột "cau_hoi" hoặc "dap_an_dung". Hãy dùng mẫu CSV.')
  const name2id = {}
  SK_KEYS.forEach((k) => { name2id[k] = k; name2id[SK[k].toLowerCase()] = k })
  const out = [], skipped = []
  rows.slice(1).forEach((r, n) => {
    const g = (nm) => (r[idx(nm)] ?? '').trim()
    const s = name2id[g('mon').toLowerCase()] || g('mon') || 'custom'
    const right = g('dap_an_dung')
    const wr = [g('sai_1'), g('sai_2'), g('sai_3')].filter(Boolean)
    if (!g('cau_hoi') || !right || wr.length < 1) { skipped.push(n + 2); return }
    const ids = [uid('ans'), ...wr.map(() => uid('ans'))]
    out.push({
      content: g('cau_hoi'),
      options: [right, ...wr].map((content, i) => ({ id: ids[i], content })),
      correctAnswer: ids[0],
      subject: s,
      grade: Math.min(5, Math.max(1, parseInt(g('lop'), 10) || 1)),
      icon: g('bieu_tuong'),
      explanation: g('giai_thich'),
      lang: g('ngon_ngu') === 'en-US' ? 'en-US' : 'vi-VN',
    })
  })
  return { out, skipped }
}

/**
 * JSON nhập được ở hai hình:
 *  · mảng document DB (hình trang này Xuất ra)
 *  · hình ngân hàng của tool cũ: { viet: [{ q, a, c, g, icon, e, lang }], ... }
 */
function fromJSON(text) {
  const v = JSON.parse(text)
  if (Array.isArray(v)) return { out: v.map(normaliseImport), skipped: [] }
  if (v && typeof v === 'object') {
    if (Array.isArray(v.questions)) return { out: v.questions.map(normaliseImport), skipped: [] }
    const out = []
    SK_KEYS.concat([...new Set(Object.keys(v).filter((k) => Array.isArray(v[k])))]).forEach((k) => {
      (v[k] || []).forEach((q) => {
        if (!q || typeof q.q !== 'string') return
        const ids = (q.a || []).map(() => uid('ans'))
        out.push({
          content: q.q.trim(),
          options: (q.a || []).map((content, i) => ({ id: ids[i], content: String(content) })),
          correctAnswer: ids[Number(q.c) || 0],
          subject: k,
          grade: GRADES.includes(Number(q.g)) ? Number(q.g) : 1,
          icon: q.icon || '', explanation: q.e || '', lang: q.lang === 'en-US' ? 'en-US' : 'vi-VN',
        })
      })
    })
    return { out, skipped: [] }
  }
  throw new Error('JSON phải là mảng câu hỏi hoặc object theo môn.')
}

function normaliseImport(d) {
  const opts = (d.options || []).map((o) => ({ id: o.id || uid('ans'), content: String(o.content ?? '').trim() })).filter((o) => o.content)
  return {
    content: String(d.content || '').trim(),
    options: opts,
    correctAnswer: d.correctAnswer || opts[0]?.id || '',
    subject: d.subject || '',
    grade: d.grade ?? null,
    icon: d.icon || '',
    explanation: d.explanation || '',
    lang: d.lang === 'en-US' ? 'en-US' : 'vi-VN',
    difficulty: d.difficulty || 'medium',
    timeLimit: Number(d.timeLimit) || 15,
    points: Number(d.points) || 100,
  }
}

const emptyForm = () => ({
  subject: 'viet', grade: 3, icon: '', lang: 'vi-VN', content: '',
  options: [0, 1, 2, 3].map(() => ({ id: uid('ans'), content: '' })),
  correctAnswer: '', difficulty: 'medium', timeLimit: 15, points: 100, explanation: '',
})

function download(name, text, type = 'application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(a.href)
}

export default function QuestionBankManagement({ showToast }) {
  // Tab "sets" = mục Bộ đề (combo đóng gói theo bài) — panel riêng dùng
  // chung danh sách câu hỏi + helper lọc của trang này.
  // Tab "byGame" = câu hỏi theo game (collection `questions`) — phần thay
  // cho trang /dashboard/questions đã gỡ. Link cũ /dashboard/all-questions
  // được TeacherApp chuyển hướng sang đây kèm sessionStorage 'edu_qb_open':
  // có seed (mọi giá trị — kể cả 'all' do bản cũ ghi, từ khi góc nhìn
  // "Tất cả câu hỏi" đã gỡ) thì mở thẳng tab Theo game, vì đó là nơi link
  // cũ trỏ tới. Seed chỉ dùng một lần rồi xoá ngay khi trang mở.
  const [tab, setTab] = useState(() => {
    try { return sessionStorage.getItem('edu_qb_open') ? 'byGame' : 'questions' } catch { return 'questions' }
  })
  useEffect(() => {
    try { sessionStorage.removeItem('edu_qb_open') } catch { /* bỏ qua */ }
  }, [])
  const [docs, setDocs] = useState(null)
  const [games, setGames] = useState([])
  const [stats, setStats] = useState(null)
  const [loadErr, setLoadErr] = useState(null)

  const [fSubj, setFSubj] = useState('all')
  const [fGrade, setFGrade] = useState(0)
  const [fBad, setFBad] = useState(false)
  const [fUnused, setFUnused] = useState(false) // chỉ câu chưa game/bộ đề dùng
  const [search, setSearch] = useState('')

  /* Danh sách câu hỏi hiển thị được PHÂN TRANG PHÍA SERVER (listPaged):
   * server lọc môn/lớp/tìm kiếm/câu-lỗi TRƯỚC khi cắt đoạn nên listTotal
   * là tổng đã lọc. `docs` (toàn bộ bank) vẫn nạp riêng cho ma trận môn ×
   * lớp, bộ đếm trùng/lỗi, xuất CSV/JSON và các panel con (bộ chọn câu
   * của Bộ đề, modal lấy câu của Theo game) — các phần đó cần toàn bộ
   * dữ liệu như trước. Tìm kiếm debounce 350ms như trang Nhắc nhở
   * (PR #149) để không gọi API theo từng phím gõ. */
  const [pageDocs, setPageDocs] = useState(null)
  const [listTotal, setListTotal] = useState(0)
  const [listTick, setListTick] = useState(0)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const pager = useRangePager(listTotal, PER_PAGE)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])
  useEffect(() => { pager.setPage(1) }, [debouncedSearch]) // eslint-disable-line react-hooks/exhaustive-deps

  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formErr, setFormErr] = useState('')
  const [saving, setSaving] = useState(false)

  const sel = useBulkSelection()
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [linkFor, setLinkFor] = useState(null)   // { ids: [], title }
  const [linkGames, setLinkGames] = useState([])
  const [impOpen, setImpOpen] = useState(false)
  const [impMode, setImpMode] = useState('merge')
  const [impParsed, setImpParsed] = useState(null) // { out, skipped, err }
  const [impBusy, setImpBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(null) // { ids:[], label }
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  const load = useCallback(async () => {
    setLoadErr(null)
    try {
      const [qs, gs, st] = await Promise.all([
        // Toàn bộ bank (không from/to → shape cũ) cho ma trận/đếm/xuất
        // file/panel con; trần 5000 là trần route cho phép cho đúng
        // mục đích này. Danh sách hiển thị đi đường listPaged riêng.
        questionBankService.list({ limit: 5000 }).catch(() => []),
        // gameService.list().catch(() => []),
        Promise.resolve([]), // giữ chỗ cho gs, nếu không st bị lệch vị trí
        questionBankService.stats().catch(() => null),
      ])
      setDocs(Array.isArray(qs) ? qs : [])
      setGames(Array.isArray(gs) ? gs : [])
      setStats(st)
    } catch (e) {
      setLoadErr(e.message || 'Không đọc được ngân hàng câu hỏi')
      setDocs([])
    }
  }, [])

  useEffect(() => { load() }, [load])

  /* Trang câu hỏi hiện tại từ server: chạy lại khi đổi trang, đổi bộ
   * lọc, hoặc listTick tăng (sau mọi thao tác ghi). Xoá vơi trang cuối
   * thì useRangePager kẹp trang về trang hợp lệ → range đổi → effect
   * này tự nạp lại trang trước (tự lùi trang như các trang mẫu). */
  const { from: rangeFrom, to: rangeTo } = pager.range
  useEffect(() => {
    let alive = true
    const params = { from: rangeFrom, to: rangeTo, limit: 5000 }
    if (fSubj !== 'all') params.subject = fSubj
    if (fGrade) params.grade = fGrade
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
    if (fBad) params.bad = 1
    if (fUnused) params.usage = 'unused'
    questionBankService.listPaged(params)
      .then((r) => { if (!alive) return; setPageDocs(r.items); setListTotal(r.total) })
      .catch(() => { if (alive) { setPageDocs([]); setListTotal(0) } })
    return () => { alive = false }
  }, [rangeFrom, rangeTo, fSubj, fGrade, debouncedSearch, fBad, fUnused, listTick])

  /* Nạp lại CẢ bank đầy đủ lẫn trang đang xem sau một thao tác ghi. */
  const reloadAll = useCallback(() => {
    load()
    setListTick((t) => t + 1)
  }, [load])

  const rows = useMemo(() => (docs || []).map((d) => ({ d, s: subjKey(d), bad: qIssues(d) })), [docs])

  const subjects = useMemo(() => {
    const list = [...SK_KEYS]
    rows.forEach((r) => { if (!list.includes(r.s)) list.push(r.s) })
    return list
  }, [rows])

  const dupN = useMemo(() => {
    const m = new Map()
    rows.forEach((r) => { const k = (r.d.content || '').trim().toLowerCase(); m.set(k, (m.get(k) || 0) + 1) })
    return [...m.values()].filter((v) => v > 1).length
  }, [rows])
  const badN = useMemo(() => rows.filter((r) => r.bad.length).length, [rows])

  /* ── mở form ── */
  const openCreate = () => {
    setForm({ ...emptyForm(), subject: fSubj !== 'all' ? fSubj : 'viet', grade: fGrade || 3 })
    setEditing(null); setFormErr(''); setFormOpen(true)
  }
  const openEdit = (d) => {
    const opts = (d.options || []).slice(0, 4).map((o) => ({ id: o.id || uid('ans'), content: String(o.content || '') }))
    while (opts.length < 4) opts.push({ id: uid('ans'), content: '' })
    setForm({
      subject: subjKey(d), 
      grade: d.grade || 1, 
      icon: d.icon || '', 
      lang: d.lang === 'en-US' ? 'en-US' : 'vi-VN',
      content: d.content || '', 
      options: opts, 
      correctAnswer: d.correctAnswer || '',
      difficulty: d.difficulty || 'medium', 
      timeLimit: d.timeLimit || 15, 
      points: d.points || 100,
      explanation: d.explanation || '',
    })
    setEditing(d); setFormErr(''); setFormOpen(true)
  }

  const formIssues = useMemo(() => {
    const keep = form.options.map((o, i) => ({ ...o, i })).filter((o) => o.content.trim())
    const er = qIssues({ content: form.content, options: keep.map((o) => ({ id: o.id, content: o.content.trim() })), correctAnswer: form.correctAnswer, grade: form.grade })
    if (form.correctAnswer && !keep.some((o) => o.id === form.correctAnswer)) er.push('đáp án được chọn là đúng đang để trống')
    return er
  }, [form])

  const submit = async () => {
    if (formIssues.length) { setFormErr(formIssues.join(' · ')); return }
    const keep = form.options.filter((o) => o.content.trim()).map((o) => ({ id: o.id, content: o.content.trim() }))
    const payload = {
      content: form.content.trim(), options: keep, correctAnswer: form.correctAnswer,
      subject: form.subject, grade: Number(form.grade) || null, icon: form.icon.trim(),
      lang: form.lang, explanation: form.explanation.trim(),
      difficulty: form.difficulty, timeLimit: Number(form.timeLimit) || 15, points: Number(form.points) || 100,
    }
    setSaving(true); setFormErr('')
    try {
      if (editing) { await questionBankService.update(editing.id, payload); showToast?.('Đã cập nhật và đồng bộ tới các game liên kết') }
      else { await questionBankService.create(payload); showToast?.('Đã thêm câu hỏi vào ngân hàng') }
      setFormOpen(false); setEditing(null); reloadAll()
    } catch (e) { setFormErr(e.message || 'Không lưu được') } finally { setSaving(false) }
  }

  /* ── Tạo câu hỏi bằng AI → thêm vào ngân hàng ──
   * Modal dùng chung (components/ai) lo phần sinh + duyệt chọn; ở đây
   * chỉ map các câu đã chọn sang shape bank (lib/bankQuestionShape —
   * correctAnswer trỏ đúng id đáp án mới) rồi ghi bằng ĐÚNG đường nhập
   * hàng loạt của trang (createMany, mode merge): server tự bỏ câu
   * trùng với câu đã có và câu sai luật, trả về { created, skipped }. */
  const addAiToBank = async (chosen, meta) => {
    const payloads = chosen
      .map((q) => toBankQuestion(q, { subject: meta.subject, grade: meta.grade, difficulty: meta.difficulty }))
      .filter(Boolean)
    if (!payloads.length) throw new Error('Không có câu hỏi hợp lệ nào để thêm vào ngân hàng.')
    const r = await questionBankService.createMany(payloads, 'merge')
    if (r.created > 0) {
      showToast?.(`Đã thêm ${r.created} câu hỏi AI vào ngân hàng${r.skipped ? ` · bỏ qua ${r.skipped} câu trùng hoặc không hợp lệ` : ''}`)
    } else {
      showToast?.('Các câu đã chọn đều đã có trong ngân hàng (trùng) — không thêm câu mới', 'info')
    }
    reloadAll()
  }

  const duplicate = async (d) => {
    try {
      await questionBankService.create({ ...d, id: undefined, content: `${d.content} (bản sao)` })
      showToast?.('Đã nhân bản câu hỏi'); reloadAll()
    } catch (e) { showToast?.(e.message || 'Không nhân bản được', 'error') }
  }
  const removeOne = async (d) => {
    try { await questionBankService.remove(d.id); showToast?.('Đã xóa câu hỏi'); setConfirmDel(null); reloadAll() }
    catch (e) { showToast?.(e.message || 'Lỗi xóa', 'error') }
  }
  // Xoá hàng loạt theo bộ dùng chung (useBulkSelection + bulkInChunks +
  // BulkDeleteBar) như các trang quản lý khác — gọi thẳng endpoint
  // DELETE /question-banks/bulk { ids } phía server.
  const doBulkRemove = async () => {
    if (!sel.count) return
    const total = sel.count
    setBulkDeleting(true)
    try {
      const r = await bulkInChunks(sel.selected, (ids) => questionBankService.bulkRemove(ids))
      if (r.failed.length) {
        showToast?.(`Đã xóa ${r.deleted.length}/${total} câu hỏi — ${r.failed.length} câu không xóa được`, r.deleted.length ? 'info' : 'error')
      } else {
        showToast?.(`Đã xóa ${r.deleted.length} câu hỏi`)
      }
      sel.clear(); reloadAll()
    } catch (e) { showToast?.(e.message || 'Lỗi xóa hàng loạt', 'error') }
    finally { setBulkDeleting(false) }
  }
  const syncOne = async (d) => {
    try { const r = await questionBankService.sync(d.id); showToast?.(`Đã đồng bộ ${r.modified} bản sao trong games`) }
    catch (e) { showToast?.(e.message || 'Lỗi đồng bộ', 'error') }
  }

  const doLink = async () => {
    if (!linkFor || !linkGames.length) return
    let ok = 0, fail = 0
    for (const gid of linkGames) {
      try {
        const res = linkFor.ids.length > 1 ? await questionBankService.bulkLink(linkFor.ids, gid) : [await questionBankService.linkToGame(linkFor.ids[0], gid)]
        ok += res.filter((r) => r.success !== false).length
        fail += res.filter((r) => r.success === false).length
      } catch { fail += linkFor.ids.length }
    }
    showToast?.(`Đã thêm ${ok} câu vào ${linkGames.length} game${fail ? ` — ${fail} thất bại (đã có hoặc lỗi)` : ''}`)
    setLinkFor(null); setLinkGames([]); sel.clear()
  }

  /* ── nhập / xuất ── */
  const doExportCSV = () => { download('ngan-hang-cau-hoi.csv', toCSV(docs || []), 'text/csv;charset=utf-8'); showToast?.('Đã xuất CSV') }
  const doExportJSON = () => { download('ngan-hang-cau-hoi.json', JSON.stringify(docs || [], null, 2)); showToast?.('Đã xuất JSON') }
  const downloadTemplate = () => download('mau-cau-hoi.csv',
    '\ufeff' + CSVH.join(',') + '\r\n' + ['viet', 2, 'Từ nào chỉ con vật?', 'mèo', 'bàn', 'sách', 'bút', '🐱', 'Mèo là con vật.', 'vi-VN'].map(csvQ).join(','), 'text/csv;charset=utf-8')

  const pickFile = () => {
    const i = document.createElement('input')
    i.type = 'file'
    i.accept = '.json,.csv,application/json,text/csv'
    i.onchange = () => {
      const f = i.files?.[0]
      if (!f) return
      const r = new FileReader()
      r.onload = () => {
        try {
          const out = /\.csv$/i.test(f.name) ? fromCSV(String(r.result)) : fromJSON(String(r.result))
          const bad = out.out.filter((d) => qIssues(normaliseImport(d)).length)
          setImpParsed({ ...out, count: out.out.length, bad: bad.length, err: '' })
        } catch (e) { setImpParsed({ count: 0, skipped: [], err: e.message || 'Tệp không đọc được' }) }
      }
      r.readAsText(f)
    }
    i.click()
  }

  const runImport = async () => {
    if (!impParsed?.out?.length) return
    setImpBusy(true)
    try {
      const list = impParsed.out.map(normaliseImport)
      const r = await questionBankService.createMany(list, impMode)
      showToast?.(`Đã nhập ${r.created} câu${r.skipped ? `, bỏ qua ${r.skipped}` : ''}`)
      setImpOpen(false); setImpParsed(null); setImpMode('merge'); reloadAll()
    } catch (e) { setImpParsed((p) => ({ ...p, err: e.message || 'Import thất bại' })) } finally { setImpBusy(false) }
  }

  if (!docs) {
    return (
      <div>
        <ManagementHeader title="Ngân hàng câu hỏi" subtitle="Câu hỏi dùng chung cho các game — Phiêu Lưu Học Giỏi, kiểm tra, đề thi" />
        <div className="edu-py-16 edu-flex edu-justify-center"><Loader label="Đang đọc ngân hàng câu hỏi..." /></div>
      </div>
    )
  }

  // Một trang câu hỏi từ server, gắn thêm key môn + số lỗi để render thẻ
  // (số lỗi tính ở client bằng qIssues như trước — chỉ để hiện cảnh báo
  // trên thẻ; việc LỌC câu lỗi đã do server làm qua param bad).
  const shown = (pageDocs || []).map((d) => ({ d, s: subjKey(d), bad: qIssues(d) }))

  const resetFilters = () => { setFSubj('all'); setFGrade(0); setFBad(false); setFUnused(false); setSearch(''); pager.setPage(1) }
  const filtering = fSubj !== 'all' || !!fGrade || fBad || fUnused || !!search.trim()
  const maxCell = Math.max(1, ...subjects.flatMap((s) => GRADES.map((g) => rows.filter((r) => r.s === s && (r.d.grade || 1) === g).length)))
  const heat = (n) => (!n ? "edu-bg-red-50 edu-text-red-500" : n / maxCell > 0.66 ? "edu-bg-teal-30 edu-text-ink" : n / maxCell > 0.33 ? "edu-bg-teal-20 edu-text-ink" : "edu-bg-teal-10 edu-text-ink")

  return (
    <div className="edu-space-y-4">
      <ManagementHeader
        title="Ngân hàng câu hỏi"
        subtitle="Chỉnh ở đây rồi liên kết vào game — sửa một câu, mọi bản sao đã liên kết tự cập nhật theo."
      >
        {tab === 'questions' && (
          <button onClick={openCreate} className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 edu-bg-ink edu-text-paper edu-border-ink edu-font-semibold edu-shadow-sm edu-hover-opacity-90`}><Plus className="edu-w-4 edu-h-4" /> Thêm câu</button>
        )}
      </ManagementHeader>

      {/* Tab: Câu hỏi | Bộ đề (combo) | Theo game */}
      <div className="edu-inline-flex edu-gap-1 edu-p-1 edu-rounded-full edu-bg-ink-5" role="tablist" aria-label="Ngân hàng câu hỏi">
        {[{ k: 'questions', t: 'Câu hỏi' }, { k: 'sets', t: 'Bộ đề' }, { k: 'byGame', t: 'Theo game' }].map(({ k, t }) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`edu-px-4 edu-py-1-5 edu-rounded-full edu-text-sm edu-font-body edu-transition ${tab === k ? "edu-bg-ink edu-text-paper edu-font-semibold edu-shadow-sm" : "edu-text-ink-70 edu-hover-text-ink"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'sets' ? (
        <QuestionSetsPanel docs={docs} subjects={subjects} showToast={showToast} onBankChanged={reloadAll} />
      ) : tab === 'byGame' ? (
        <GameQuestionsPanel showToast={showToast} bankDocs={docs} bankSubjects={subjects} />
      ) : (
      <>
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <button onClick={() => setAiOpen(true)} className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 edu-bg-gold-20 edu-text-ink edu-border-gold-50 edu-font-semibold edu-hover-bg-gold-30`}><Sparkles className="edu-w-3-5 edu-h-3-5" /> Tạo câu hỏi bằng AI</button>
        <button onClick={() => { setImpParsed(null); setImpOpen(true) }} className={softBtn}><Upload className="edu-w-3-5 edu-h-3-5" /> Nhập CSV/JSON</button>
        <button onClick={doExportCSV} className={softBtn}><FileDown className="edu-w-3-5 edu-h-3-5" /> Xuất CSV</button>
        <button onClick={doExportJSON} className={softBtn}><FileDown className="edu-w-3-5 edu-h-3-5" /> Xuất JSON</button>
        <button onClick={reloadAll} className={softBtn}><RefreshCw className="edu-w-3-5 edu-h-3-5" /> Tải lại</button>
        {docs.length > 0 && (
          <button onClick={() => setConfirmWipe(true)} className={`${toolBtn} edu-ml-auto edu-inline-flex edu-items-center edu-gap-1-5 edu-border-transparent edu-text-red-600 edu-hover-bg-red-50 edu-hover-border-red-200`}><Trash2 className="edu-w-3-5 edu-h-3-5" /> Xóa tất cả</button>
        )}
      </div>

      {loadErr && <p className="note-card edu-p-2-5 edu-bg-red-50 edu-border-red-200 edu-text-sm edu-text-red-700">{loadErr}</p>}

      <div className="edu-grid edu-grid-cols-2 edu-lg-grid-cols-4 edu-gap-2-5">
        <StatTile title="Tổng câu hỏi" value={stats?.total ?? docs.length} hint="trong ngân hàng" />
        <StatTile title="Bản sao liên kết" value={stats?.linkedCount ?? '—'} hint="trong các game" tone="text-teal" />
        <StatTile title="Câu đang dùng" value={stats?.usedQuestions ?? '—'}
          hint={stats ? `chưa dùng ${stats.unusedQuestions ?? 0} câu · bấm để lọc` : 'game hoặc bộ đề'}
          onClick={stats?.unusedQuestions ? () => { setFUnused(true); pager.setPage(1) } : undefined} />
        <StatTile title="Câu lỗi" value={badN} tone={badN ? "edu-text-red-600" : 'text-teal'}
          hint={badN ? 'bấm để lọc và sửa' : 'không có lỗi'}
          onClick={badN ? () => { setFBad(true); pager.setPage(1) } : undefined} />
      </div>
      {dupN > 0 && (
        <p className="note-card edu-p-2-5 edu-bg-amber-50 edu-border-amber-200 edu-text-sm edu-text-amber-800 edu-flex edu-items-center edu-gap-2">
          <AlertTriangle className="edu-w-4 edu-h-4 edu-shrink-0" /> {dupN} câu hỏi bị trùng nội dung.
        </p>
      )}

      {/* Ma trận phủ chương trình: môn × lớp */}
      <div className="note-card edu-p-3-5">
        <h2 className="edu-font-display edu-text-base edu-text-ink">Số câu theo môn và lớp</h2>
        <p className="edu-text-11px edu-text-8a7c63">Bấm vào ô để lọc. Ô đỏ là còn thiếu câu.</p>
        <div className="edu-overflow-x-auto edu-mx-1 edu-px-1 edu-mt-2-2c9310">
          <table className="edu-w-full edu-text-sm edu-border-separate edu-border-spacing-1 edu-min-w-420px">
            <thead>
              <tr className="edu-text-11px edu-font-mono edu-text-8a7c63">
                <th className="edu-text-left edu-font-medium edu-py-1 edu-pr-2">Môn</th>
                {GRADES.map((g) => <th key={g} className="edu-font-medium edu-py-1 edu-px-1">Lớp {g}</th>)}
                <th className="edu-font-medium edu-py-1 edu-pl-2">Tổng</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => {
                const list = rows.filter((r) => r.s === s)
                return (
                  <tr key={s}>
                    <td className="edu-pr-2">
                      <button onClick={() => { setFSubj(fSubj === s ? 'all' : s); pager.setPage(1) }}
                        className={`edu-text-left edu-hover-underline ${fSubj === s ? "edu-font-semibold edu-text-ink" : "edu-text-ink-80"}`}>{subjLabel(s)}</button>
                    </td>
                    {GRADES.map((g) => {
                      const n = list.filter((r) => (r.d.grade || 1) === g).length
                      const on = fSubj === s && fGrade === g
                      return (
                        <td key={g}>
                          <button aria-pressed={on} aria-label={`${subjLabel(s)}, lớp ${g}: ${n} câu`}
                            onClick={() => { setFSubj(on ? 'all' : s); setFGrade(on ? 0 : g); pager.setPage(1) }}
                            className={`edu-w-full edu-rounded-md edu-py-1-5 edu-font-mono edu-transition edu-hover-ring-2 edu-hover-ring-gold-50 ${heat(n)} ${on ? "edu-ring-2 edu-ring-ink" : ''}`}>
                            {n}
                          </button>
                        </td>
                      )
                    })}
                    <td className="edu-text-center edu-pl-2 edu-font-mono edu-font-semibold edu-text-ink">{list.length}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="note-card edu-p-3 edu-space-y-2-5">
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
          <div className="edu-relative edu-flex-1 edu-min-w-180px">
            <Search className="edu-w-4 edu-h-4 edu-absolute edu-left-2-5 edu-top-1-2 edu-translate-y-1-2 edu-text-8a7c63 edu-pointer-events-none" />
            <input type="search" value={search} placeholder="Tìm câu hỏi..." aria-label="Tìm câu hỏi"
              onChange={(e) => setSearch(e.target.value)} className={`${box} edu-imp-pl-8`} />
          </div>
          <select value={fGrade} aria-label="Lọc theo lớp" onChange={(e) => { setFGrade(Number(e.target.value)); pager.setPage(1) }} className={`${box} edu-imp-w-auto`}>
            <option value={0}>Mọi lớp</option>
            {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
          </select>
          <button aria-pressed={fBad} onClick={() => { setFBad((v) => !v); pager.setPage(1) }}
            className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 ${fBad ? "edu-bg-red-500-10 edu-border-red-300 edu-text-red-700" : "edu-bg-paper edu-text-ink-70 edu-border-ink-15 edu-hover-border-ink-35"}`}>
            <AlertTriangle className="edu-w-3-5 edu-h-3-5" /> Chỉ câu lỗi
          </button>
          <button aria-pressed={fUnused} onClick={() => { setFUnused((v) => !v); pager.setPage(1) }}
            className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 ${fUnused ? "edu-bg-amber-500-10 edu-border-amber-300 edu-text-amber-700" : "edu-bg-paper edu-text-ink-70 edu-border-ink-15 edu-hover-border-ink-35"}`}>
            <Layers className="edu-w-3-5 edu-h-3-5" /> Chỉ câu chưa dùng
          </button>
        </div>
        <div className="edu-flex edu-flex-wrap edu-gap-1-5">
          {['all', ...subjects].map((s) => (
            <button key={s} aria-pressed={fSubj === s} onClick={() => { setFSubj(s); pager.setPage(1) }}
              className={`edu-px-3 edu-py-1 edu-rounded-full edu-border edu-text-sm edu-transition ${fSubj === s ? "edu-bg-ink edu-text-paper edu-border-ink" : "edu-bg-paper edu-text-ink-70 edu-border-ink-15 edu-hover-border-ink-35"}`}>
              {s === 'all' ? 'Tất cả' : subjLabel(s)}
              <span className="edu-ml-1-5 edu-font-mono edu-text-10px edu-opacity-60">{s === 'all' ? rows.length : rows.filter((r) => r.s === s).length}</span>
            </button>
          ))}
        </div>
        <div className="edu-flex edu-items-center edu-justify-between edu-text-xs edu-text-8a7c63">
          <span><strong className="edu-text-ink">{listTotal}</strong> câu phù hợp</span>
          {filtering && <button onClick={resetFilters} className="edu-inline-flex edu-items-center edu-gap-1 edu-hover-text-ink"><X className="edu-w-3 edu-h-3" /> Xóa bộ lọc</button>}
        </div>
      </div>

      {sel.count > 0 && (
        <div className="edu-sticky edu-top-2 edu-z-10 edu-space-y-2">
          <div className="note-card edu-p-2-5 edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-text-sm edu-shadow-lg">
            <span className="edu-font-semibold edu-text-ink">Đã chọn {sel.count} câu</span>
            <button onClick={() => { setLinkFor({ ids: sel.selected, title: `${sel.count} câu hỏi` }); setLinkGames([]) }}
              className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1 edu-bg-ink edu-text-paper edu-border-ink`}><Rocket className="edu-w-3-5 edu-h-3-5" /> Áp dụng vào game</button>
          </div>
          <BulkDeleteBar count={sel.count} itemLabel="câu hỏi" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear} />
        </div>
      )}

      {/* Danh sách câu hỏi — một trang do server cắt, RangePagination
          dùng chung ở dưới lưới */}
      {pageDocs === null ? (
        <div className="edu-py-10 edu-flex edu-justify-center"><Loader label="Đang đọc danh sách câu hỏi..." /></div>
      ) : shown.length === 0 ? (
        <div className="note-card edu-p-8 edu-flex edu-flex-col edu-items-center edu-gap-3 edu-text-center edu-text-sm edu-text-8a7c63">
          <Layers className="edu-w-8 edu-h-8 edu-opacity-50" />
          <p>{rows.length ? 'Không có câu hỏi phù hợp bộ lọc.' : 'Chưa có câu hỏi nào. Bấm “+ Thêm câu” hoặc “Nhập CSV/JSON”.'}</p>
          {rows.length > 0 && filtering && <button onClick={resetFilters} className={softBtn}>Xóa bộ lọc</button>}
        </div>
      ) : (
        <div className="edu-management-grid">
          {shown.map(({ d, s, bad }) => (
            <article key={d.id} className={`note-card edu-p-3-5 edu-flex edu-flex-col edu-gap-2-5 edu-transition edu-hover-translate-y-0-5 edu-hover-shadow-md ${bad.length ? "edu-imp-border-red-300" : ''} ${sel.isSelected(d.id) ? "edu-ring-2 edu-ring-teal" : ''}`}>
              <div className="edu-flex edu-items-center edu-gap-1-5 edu-flex-wrap">
                <input type="checkbox" checked={sel.isSelected(d.id)} onChange={() => sel.toggle(d.id)} className="edu-accent-teal edu-w-4 edu-h-4" aria-label={`Chọn ${d.content}`} />
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-teal-10 edu-text-teal edu-text-11px edu-font-semibold">{subjLabel(s)}</span>
                <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-ink-5 edu-text-ink-70 edu-text-11px">Lớp {d.grade || 1}</span>
                {d.usage && (d.usage.used ? (
                  <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-emerald-500-10 edu-text-emerald-700 edu-text-11px edu-font-semibold"
                    title={`${d.usage.gameCopies} bản sao trong ${d.usage.games} game · ${d.usage.sets} bộ đề`}>
                    Đang dùng{d.usage.games ? ` · ${d.usage.games} game` : ''}{d.usage.sets ? ` · ${d.usage.sets} bộ đề` : ''}
                  </span>
                ) : (
                  <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-amber-500-10 edu-text-amber-700 edu-text-11px edu-font-semibold"
                    title="Chưa game hay bộ đề nào dùng câu này">Chưa dùng</span>
                ))}
                {d.lang === 'en-US' && <span className="edu-inline-flex edu-items-center edu-gap-1 edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-gold-20 edu-text-7a5b12 edu-text-11px"><Volume2 className="edu-w-3 edu-h-3" /> EN</span>}
                <span className="edu-flex-1" />
                <span className="edu-font-mono edu-text-10px edu-text-8a7c63">{d.points || 100}đ · {d.timeLimit || 15}s</span>
              </div>

              <div className="edu-flex edu-items-start edu-gap-2-5">
                {d.icon && <span aria-hidden className="edu-shrink-0 edu-w-9 edu-h-9 edu-rounded-xl edu-bg-gold-15 edu-flex edu-items-center edu-justify-center edu-text-lg">{d.icon}</span>}
                <p className="edu-font-display edu-text-15px edu-text-ink edu-leading-snug">{d.content || <span className="edu-text-red-500">(chưa nhập câu hỏi)</span>}</p>
              </div>

              <ol className="edu-space-y-1 edu-text-13px">
                {(d.options || []).map((o, i) => {
                  const ok = o.id === d.correctAnswer
                  return (
                    <li key={o.id || i} className={`edu-flex edu-items-center edu-gap-2 edu-rounded-lg edu-border edu-px-2 edu-py-1 ${ok ? "edu-bg-teal-10 edu-border-teal-30 edu-text-teal edu-font-semibold" : "edu-border-ink-10 edu-text-ink-75"}`}>
                      <span className={`edu-shrink-0 edu-w-5 edu-h-5 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-text-11px edu-font-mono ${ok ? "edu-bg-teal edu-text-paper" : "edu-bg-ink-5 edu-text-ink-60"}`}>{LET[i]}</span>
                      <span className="edu-flex-1 edu-min-w-0-179d12 edu-break-words">{o.content}</span>
                      {ok && <Check className="edu-w-3-5 edu-h-3-5 edu-shrink-0" aria-label="Đáp án đúng" />}
                    </li>
                  )
                })}
              </ol>

              {d.explanation && <p className="edu-text-11px edu-text-8a7c63 edu-flex edu-items-start edu-gap-1-5"><MessageSquare className="edu-w-3 edu-h-3 edu-shrink-0 edu-mt-0-5-f8e47d" /> {d.explanation}</p>}
              {!!bad.length && <p className="edu-text-11px edu-text-red-600 edu-bg-red-50 edu-rounded-lg edu-px-2 edu-py-1 edu-flex edu-items-start edu-gap-1-5"><AlertTriangle className="edu-w-3 edu-h-3 edu-shrink-0 edu-mt-0-5-f8e47d" /> {bad.join('; ')}</p>}

              <div className="edu-flex edu-items-center edu-gap-0-5 edu-mt-auto edu-pt-2 edu-border-t edu-border-ink-10">
                <button onClick={() => { setLinkFor({ ids: [d.id], title: d.content }); setLinkGames([]) }}
                  className={`${softBtn} edu-imp-px-2-5 edu-imp-py-1 edu-imp-text-xs`}><Link2 className="edu-w-3 edu-h-3" /> Vào game</button>
                <span className="edu-flex-1" />
                <button onClick={() => openEdit(d)} title="Sửa" aria-label="Sửa" className={iconBtn}><Pencil className="edu-w-4 edu-h-4" /></button>
                <button onClick={() => duplicate(d)} title="Nhân bản" aria-label="Nhân bản" className={iconBtn}><Copy className="edu-w-4 edu-h-4" /></button>
                <button onClick={() => syncOne(d)} title="Đồng bộ" aria-label="Đồng bộ" className={iconBtn}><RefreshCw className="edu-w-4 edu-h-4" /></button>
                <button onClick={() => setConfirmDel({ ids: [d.id], label: d.content })} title="Xóa" aria-label="Xóa"
                  className={`${iconBtn} edu-imp-text-red-600 edu-hover-imp-bg-red-50`}><Trash2 className="edu-w-4 edu-h-4" /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {listTotal > 0 && (
        <div className="edu-flex edu-items-center edu-justify-end edu-gap-2">
          <span className="edu-text-xs edu-text-8a7c63">{listTotal} câu theo bộ lọc</span>
          <RangePagination {...pager.props} />
        </div>
      )}

      {/* Form thêm / sửa */}
      {formOpen && (
        <Modal open={formOpen} onClose={() => setFormOpen(false)} wide align="bottom"
          contentClassName="edu-max-w-2xl edu-imp-max-h-92vh">
          <div className="edu-p-4 edu-sm-p-5 edu-space-y-3-5">
            <h2 className="edu-font-display edu-text-lg edu-text-ink">{editing ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}</h2>
            <p className="edu-text-11px edu-text-8a7c63 edu-leading-snug">
              Game tự xáo thứ tự đáp án khi chơi. Sửa câu đã liên kết thì mọi bản sao trong game cập nhật theo.
            </p>

            <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-2-5">
              <label><span className={label}>Môn</span>
                <select className={box} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}>
                  {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
                </select>
              </label>
              <label><span className={label}>Lớp</span>
                <select className={box} value={form.grade} onChange={(e) => setForm((f) => ({ ...f, grade: Number(e.target.value) }))}>
                  {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </select>
              </label>
              <label><span className={label}>Biểu tượng (emoji)</span>
                <input className={box} value={form.icon} maxLength={4} placeholder="🐱" onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} />
              </label>
              <label><span className={label}>Giọng đọc</span>
                <select className={box} value={form.lang} onChange={(e) => setForm((f) => ({ ...f, lang: e.target.value }))}>
                  {Object.entries(LANGS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              </label>
            </div>

            <label><span className={label}>Câu hỏi *</span>
              <textarea className={box} rows={2} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} />
            </label>

            <div className="edu-space-y-1-5">
              <span className={label}>Đáp án — chọn nút tròn ở đáp án đúng</span>
              {form.options.map((o, i) => (
                <div key={o.id} className={`edu-flex edu-items-center edu-gap-2 edu-rounded-xl edu-border edu-px-2 edu-py-1 edu-transition ${form.correctAnswer === o.id ? "edu-bg-teal-10 edu-border-teal-40" : "edu-border-transparent"}`}>
                  <input type="radio" name="qCorrect" checked={form.correctAnswer === o.id}
                    onChange={() => setForm((f) => ({ ...f, correctAnswer: o.id }))} className="edu-accent-teal edu-shrink-0"
                    aria-label={`${LET[i]} là đáp án đúng`} />
                  <span className="edu-w-4 edu-text-sm edu-font-semibold edu-text-ink-70 edu-shrink-0">{LET[i]}</span>
                  <input className={box} value={o.content} placeholder={`Đáp án ${LET[i]}${i < 2 ? '' : ' (tuỳ chọn)'}`}
                    onChange={(e) => setForm((f) => ({ ...f, options: f.options.map((x, k) => (k === i ? { ...x, content: e.target.value } : x)) }))} />
                </div>
              ))}
            </div>

            <label><span className={label}>Giải thích (hiện sau khi trả lời, tuỳ chọn)</span>
              <input className={box} value={form.explanation} onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))} />
            </label>

            <div className="edu-grid edu-grid-cols-3 edu-gap-2-5">
              <label><span className={label}>Độ khó</span>
                <select className={box} value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}>
                  <option value="easy">Dễ</option><option value="medium">Trung bình</option><option value="hard">Khó</option>
                </select>
              </label>
              <label><span className={label}>Thời gian (giây)</span>
                <input type="number" min={5} max={120} className={box} value={form.timeLimit} onChange={(e) => setForm((f) => ({ ...f, timeLimit: e.target.value }))} />
              </label>
              <label><span className={label}>Điểm</span>
                <input type="number" min={10} max={500} step={10} className={box} value={form.points} onChange={(e) => setForm((f) => ({ ...f, points: e.target.value }))} />
              </label>
            </div>

            {(formErr || formIssues.length > 0) && (
              <p className="edu-text-sm edu-text-ticket">{formErr || formIssues.join(' · ')}</p>
            )}

            <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
              <GhostButton onClick={() => setFormOpen(false)} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Hủy</GhostButton>
              <PrimaryButton onClick={submit} disabled={saving || !!formIssues.length} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
                {saving ? 'Đang lưu...' : editing ? 'Cập nhật & Đồng bộ' : 'Thêm mới'}
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {/* Liên kết vào game */}
      {linkFor && (
        <Modal open onClose={() => { setLinkFor(null); setLinkGames([]) }} align="bottom">
          <div className="edu-p-4 edu-sm-p-5 edu-space-y-3">
            <h2 className="edu-font-display edu-text-lg edu-text-ink">Áp dụng vào game</h2>
            <p className="edu-text-sm edu-text-8a7c63 edu-truncate">{linkFor.title}</p>
            <div className="edu-max-h-60 edu-overflow-y-auto edu-border edu-border-ink-10 edu-rounded-lg edu-divide-y edu-divide-ink-10">
              {games.map((g) => (
                <label key={g._id || g.id} className="edu-flex edu-items-center edu-gap-2-5 edu-px-3 edu-py-2 edu-hover-bg-ink-5 edu-cursor-pointer">
                  <input type="checkbox" checked={linkGames.includes(g._id || g.id)}
                    onChange={() => setLinkGames((s) => { const id = g._id || g.id; return s.includes(id) ? s.filter((x) => x !== id) : [...s, id] })}
                    className="edu-accent-teal" />
                  <span className="edu-text-sm edu-flex-1 edu-truncate">{g.name}</span>
                  <span className="edu-text-11px edu-font-mono edu-text-8a7c63">{g.questionsCount || 0} câu</span>
                </label>
              ))}
              {!games.length && <p className="edu-px-3 edu-py-3 edu-text-sm edu-text-8a7c63">Chưa tải được danh sách game.</p>}
            </div>
            <div className="edu-flex edu-justify-end edu-gap-2">
              <GhostButton onClick={() => { setLinkFor(null); setLinkGames([]) }} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Hủy</GhostButton>
              <PrimaryButton onClick={doLink} disabled={!linkGames.length} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
                Thêm vào {linkGames.length} game
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {/* Nhập file */}
      {impOpen && (
        <Modal open onClose={() => setImpOpen(false)} align="bottom">
          <div className="edu-p-4 edu-sm-p-5 edu-space-y-3">
            <h2 className="edu-font-display edu-text-lg edu-text-ink">Nhập câu hỏi</h2>
            <p className="edu-text-sm edu-text-8a7c63 edu-leading-snug">
              Chọn tệp <b>CSV</b> (cột: <span className="edu-font-mono edu-text-11px">{CSVH.join(', ')}</span>) hoặc <b>JSON</b> —
              mảng câu hỏi của trang này hay ngân hàng theo môn của tool cũ đều nhập được.
            </p>
            <div className="edu-flex edu-flex-wrap edu-gap-2">
              <button onClick={downloadTemplate} className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 edu-bg-paper edu-text-ink edu-border-ink-15 edu-hover-border-ink-35`}><FileDown className="edu-w-3-5 edu-h-3-5" /> Tải mẫu CSV</button>
              <button onClick={pickFile} className={`${toolBtn} edu-inline-flex edu-items-center edu-gap-1-5 edu-bg-ink edu-text-paper edu-border-ink`}><FolderOpen className="edu-w-3-5 edu-h-3-5" /> Chọn tệp...</button>
            </div>
            <div className="edu-flex edu-gap-4 edu-text-sm">
              <label className="edu-flex edu-items-center edu-gap-1-5"><input type="radio" name="impMode" checked={impMode === 'merge'} onChange={() => setImpMode('merge')} className="edu-accent-teal" /> Thêm vào (giữ câu cũ)</label>
              <label className="edu-flex edu-items-center edu-gap-1-5"><input type="radio" name="impMode" checked={impMode === 'replace'} onChange={() => setImpMode('replace')} className="edu-accent-teal" /> Thay thế toàn bộ</label>
            </div>
            {impParsed?.err && <p className="note-card edu-p-2-5 edu-bg-red-50 edu-border-red-200 edu-text-sm edu-text-red-700 edu-whitespace-pre-wrap">{impParsed.err}</p>}
            {impParsed && !impParsed.err && (
              <div className="note-card edu-p-2-5 edu-text-sm edu-space-y-2">
                <p className="edu-text-teal">{impParsed.count} câu hợp lệ{impParsed.skipped?.length ? ` · bỏ qua ${impParsed.skipped.length} dòng thiếu dữ liệu (dòng ${impParsed.skipped.slice(0, 8).join(', ')})` : ''}{impParsed.bad ? ` · ${impParsed.bad} câu còn lỗi` : ''}</p>
                <PrimaryButton onClick={runImport} disabled={!impParsed.count || impBusy} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
                  {impBusy ? 'Đang nhập...' : `Nhập ${impParsed.count} câu (${impMode === 'replace' ? 'ghi đè' : 'thêm'})`}
                </PrimaryButton>
                {impMode === 'replace' && <p className="edu-text-11px edu-text-ticket">“Thay thế” xóa toàn bộ bank và cắt mọi liên kết bankId trong game.</p>}
              </div>
            )}
            <div className="edu-flex edu-justify-end">
              <GhostButton onClick={() => setImpOpen(false)} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Đóng</GhostButton>
            </div>
          </div>
        </Modal>
      )}

      {/* Tạo câu hỏi bằng AI — modal dùng chung, ghi qua createMany */}
      {aiOpen && (
        <AiGenerateQuestionsModal
          description={(
            <>
              AI sinh câu hỏi trắc nghiệm rồi thêm vào <strong className="edu-text-ink">ngân hàng câu hỏi</strong>.
              Bạn duyệt từng câu rồi mới thêm — câu trùng với câu đã có trong ngân hàng sẽ tự bị bỏ qua.
            </>
          )}
          subjectField={{ kind: 'select', options: subjects.map((k) => ({ value: k, label: subjLabel(k) })) }}
          subjectText={(key) => subjLabel(key)}
          initialSubject={fSubj !== 'all' ? fSubj : 'viet'}
          initialGrade={fGrade || 3}
          addLabel={(n) => `Thêm ${n} câu đã chọn vào ngân hàng`}
          onAdd={addAiToBank}
          onClose={() => setAiOpen(false)}
        />
      )}

      <ConfirmModal open={!!confirmDel} title="Xóa câu hỏi"
        message={confirmDel ? `Xóa ${confirmDel.label.length > 70 ? confirmDel.label.slice(0, 70) + '…' : confirmDel.label}? Bản sao đã liên kết trong game vẫn còn nhưng mất liên kết với bank.` : ''}
        onConfirm={() => removeOne(docs.find((d) => d.id === confirmDel.ids[0]))}
        onClose={() => setConfirmDel(null)} />

      <ConfirmModal open={confirmWipe} title="Xóa toàn bộ ngân hàng" confirmLabel="Xóa tất cả"
        message={`${docs.length} câu sẽ bị xóa khỏi máy chủ, mọi liên kết bankId trong game bị cắt. Không hoàn tác được — hãy “Xuất” trước.`}
        onConfirm={async () => {
          try { const r = await questionBankService.removeAll(); showToast?.(`Đã xóa ${r?.deleted ?? docs.length} câu hỏi`); sel.clear(); reloadAll() }
          catch (e) { showToast?.(e.message || 'Không xóa được', 'error') }
          setConfirmWipe(false)
        }}
        onClose={() => setConfirmWipe(false)} />
      </>
      )}
    </div>
  )
}
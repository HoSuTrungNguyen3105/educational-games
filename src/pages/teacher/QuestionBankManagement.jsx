import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, Select, BulkDeleteBar, ConfirmModal, Loader, ManagementHeader, Modal } from "../../components/ui";
import { AlertTriangle, Check, FileDown, FolderOpen, Copy, Layers, Link2, MessageSquare, Pencil, Plus, RefreshCw, Rocket, Search, Sparkles, Trash2, Upload, Volume2, X } from 'lucide-react'
import { questionBankService } from '../../services/api.js'
import { AiGenerateQuestionsModal } from '../../components/ai/AiGenerateQuestionsModal.jsx'
import { toBankQuestion } from '../../lib/bankQuestionShape.js'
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

const label = "question-bank__label admin-muted-text"
const box = "question-bank__field admin-paper-surface admin-bg-surface"
const toolBtn = "question-bank__tool-button"
const softBtn = `${toolBtn} question-bank__soft-button admin-paper-surface admin-bg-surface`
const iconBtn = "question-bank__icon-button admin-muted-text"

/* Ô số liệu đầu trang; có onClick thì là nút lọc nhanh. */
function StatTile({ title, value, hint, tone = 'text-ink', onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`question-bank__tag note-card ${onClick ? "question-bank__tag--2" : ''}`}>
      <span className="question-bank__text admin-muted-text">{title}</span>
      <span className={`question-bank__text--2 ${tone}`}>{value}</span>
      <span className="question-bank__text--3 admin-muted-text">{hint}</span>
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
        <div className="question-bank__layout admin-flex-row"><Loader label="Đang đọc ngân hàng câu hỏi..." /></div>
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
  const heat = (n) => (!n ? "question-bank__heat admin-bg-surface admin-accent-surface" : n / maxCell > 0.66 ? "question-bank__heat--2 admin-bg-surface admin-accent-surface" : n / maxCell > 0.33 ? "question-bank__heat--3 admin-bg-surface admin-accent-surface" : "question-bank__heat--4 admin-bg-surface admin-accent-surface")

  return (
    <div className="question-bank__block">
      <ManagementHeader
        title="Ngân hàng câu hỏi"
        subtitle="Chỉnh ở đây rồi liên kết vào game — sửa một câu, mọi bản sao đã liên kết tự cập nhật theo."
      >
        {tab === 'questions' && (
          <Button onClick={openCreate} className={`${toolBtn} question-bank__button admin-ink-surface admin-flat-shadow admin-bg-surface admin-accent-surface`}><Plus className="question-bank__plus" /> Thêm câu</Button>
        )}
      </ManagementHeader>

      {/* Tab: Câu hỏi | Bộ đề (combo) | Theo game */}
      <div className="question-bank__layout--2 admin-bg-surface admin-accent-surface admin-pill" role="tablist" aria-label="Ngân hàng câu hỏi">
        {[{ k: 'questions', t: 'Câu hỏi' }, { k: 'sets', t: 'Bộ đề' }, { k: 'byGame', t: 'Theo game' }].map(({ k, t }) => (
          <Button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`question-bank__button--2 admin-pill ${tab === k ? "question-bank__button--3 admin-ink-surface admin-flat-shadow admin-bg-surface admin-accent-surface" : "question-bank__button--4 admin-muted-text"}`}>
            {t}
          </Button>
        ))}
      </div>

      {tab === 'sets' ? (
        <QuestionSetsPanel docs={docs} subjects={subjects} showToast={showToast} onBankChanged={reloadAll} />
      ) : tab === 'byGame' ? (
        <GameQuestionsPanel showToast={showToast} bankDocs={docs} bankSubjects={subjects} />
      ) : (
      <>
      <div className="question-bank__layout--3 admin-flex-row">
        <Button onClick={() => setAiOpen(true)} className={`${toolBtn} question-bank__button--5 admin-bg-surface admin-accent-surface`}><Sparkles className="question-bank__sparkles" /> Tạo câu hỏi bằng AI</Button>
        <Button onClick={() => { setImpParsed(null); setImpOpen(true) }} className={softBtn}><Upload className="question-bank__upload" /> Nhập CSV/JSON</Button>
        <Button onClick={doExportCSV} className={softBtn}><FileDown className="question-bank__file-down" /> Xuất CSV</Button>
        <Button onClick={doExportJSON} className={softBtn}><FileDown className="question-bank__file-down" /> Xuất JSON</Button>
        <Button onClick={reloadAll} className={softBtn}><RefreshCw className="question-bank__refresh-cw" /> Tải lại</Button>
        {docs.length > 0 && (
          <Button onClick={() => setConfirmWipe(true)} className={`${toolBtn} question-bank__button--6`}><Trash2 className="question-bank__trash2" /> Xóa tất cả</Button>
        )}
      </div>

      {loadErr && <p className="question-bank__text--4 admin-border-danger admin-bg-surface admin-accent-surface note-card">{loadErr}</p>}

      <div className="question-bank__grid">
        <StatTile title="Tổng câu hỏi" value={stats?.total ?? docs.length} hint="trong ngân hàng" />
        <StatTile title="Bản sao liên kết" value={stats?.linkedCount ?? '—'} hint="trong các game" tone="text-teal" />
        <StatTile title="Câu đang dùng" value={stats?.usedQuestions ?? '—'}
          hint={stats ? `chưa dùng ${stats.unusedQuestions ?? 0} câu · bấm để lọc` : 'game hoặc bộ đề'}
          onClick={stats?.unusedQuestions ? () => { setFUnused(true); pager.setPage(1) } : undefined} />
        <StatTile title="Câu lỗi" value={badN} tone={badN ? "question-bank__stat-tile" : 'text-teal'}
          hint={badN ? 'bấm để lọc và sửa' : 'không có lỗi'}
          onClick={badN ? () => { setFBad(true); pager.setPage(1) } : undefined} />
      </div>
      {dupN > 0 && (
        <p className="question-bank__text--5 admin-flex-row admin-bg-surface admin-accent-surface note-card">
          <AlertTriangle className="question-bank__alert-triangle" /> {dupN} câu hỏi bị trùng nội dung.
        </p>
      )}

      {/* Ma trận phủ chương trình: môn × lớp */}
      <div className="question-bank__block--2 note-card">
        <h2 className="question-bank__section-title">Số câu theo môn và lớp</h2>
        <p className="question-bank__text--6 admin-muted-text">Bấm vào ô để lọc. Ô đỏ là còn thiếu câu.</p>
        <div className="question-bank__block--3">
          <table className="question-bank__table">
            <thead>
              <tr className="question-bank__table-row admin-muted-text">
                <th className="question-bank__header-cell">Môn</th>
                {GRADES.map((g) => <th key={g} className="question-bank__header-cell--2">Lớp {g}</th>)}
                <th className="question-bank__header-cell--3">Tổng</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => {
                const list = rows.filter((r) => r.s === s)
                return (
                  <tr key={s}>
                    <td className="question-bank__cell">
                      <Button onClick={() => { setFSubj(fSubj === s ? 'all' : s); pager.setPage(1) }}
                        className={`question-bank__button--7 ${fSubj === s ? "question-bank__button--8" : "question-bank__button--9 admin-muted-text"}`}>{subjLabel(s)}</Button>
                    </td>
                    {GRADES.map((g) => {
                      const n = list.filter((r) => (r.d.grade || 1) === g).length
                      const on = fSubj === s && fGrade === g
                      return (
                        <td key={g}>
                          <Button aria-pressed={on} aria-label={`${subjLabel(s)}, lớp ${g}: ${n} câu`}
                            onClick={() => { setFSubj(on ? 'all' : s); setFGrade(on ? 0 : g); pager.setPage(1) }}
                            className={`question-bank__button--10 ${heat(n)} ${on ? "question-bank__button--11" : ''}`}>
                            {n}
                          </Button>
                        </td>
                      )
                    })}
                    <td className="question-bank__cell--2">{list.length}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="question-bank__block--4 note-card">
        <div className="question-bank__layout--3 admin-flex-row">
          <div className="question-bank__block--5 admin-flex-grow admin-relative">
            <Search className="question-bank__search admin-muted-text" />
            <Input variant="plain" eventChange type="search" value={search} placeholder="Tìm câu hỏi..." aria-label="Tìm câu hỏi"
              onChange={(e) => setSearch(e.target.value)} className={`${box} question-bank__field--2`} />
          </div>
          <Select variant="plain" eventChange value={fGrade} aria-label="Lọc theo lớp" onChange={(e) => { setFGrade(Number(e.target.value)); pager.setPage(1) }} className={`${box} question-bank__select`}>
            <option value={0}>Mọi lớp</option>
            {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
          </Select>
          <Button aria-pressed={fBad} onClick={() => { setFBad((v) => !v); pager.setPage(1) }}
            className={`${toolBtn} question-bank__button--12 ${fBad ? "question-bank__button--13 admin-border-danger admin-bg-surface admin-accent-surface" : "question-bank__button--14 admin-muted-text admin-paper-surface admin-bg-surface"}`}>
            <AlertTriangle className="question-bank__alert-triangle--2" /> Chỉ câu lỗi
          </Button>
          <Button aria-pressed={fUnused} onClick={() => { setFUnused((v) => !v); pager.setPage(1) }}
            className={`${toolBtn} question-bank__button--12 ${fUnused ? "question-bank__button--15 admin-bg-surface admin-accent-surface" : "question-bank__button--14 admin-muted-text admin-paper-surface admin-bg-surface"}`}>
            <Layers className="question-bank__layers" /> Chỉ câu chưa dùng
          </Button>
        </div>
        <div className="question-bank__layout--4 admin-flex-row">
          {['all', ...subjects].map((s) => (
            <Button key={s} aria-pressed={fSubj === s} onClick={() => { setFSubj(s); pager.setPage(1) }}
              className={`question-bank__button--16 admin-pill ${fSubj === s ? "question-bank__button--17 admin-ink-surface admin-bg-surface admin-accent-surface" : "question-bank__button--14 admin-muted-text admin-paper-surface admin-bg-surface"}`}>
              {s === 'all' ? 'Tất cả' : subjLabel(s)}
              <span className="question-bank__text--7">{s === 'all' ? rows.length : rows.filter((r) => r.s === s).length}</span>
            </Button>
          ))}
        </div>
        <div className="question-bank__layout--5 admin-muted-text admin-flex-row">
          <span><strong className="question-bank__emphasis">{listTotal}</strong> câu phù hợp</span>
          {filtering && <Button onClick={resetFilters} className="question-bank__button--18"><X className="question-bank__x" /> Xóa bộ lọc</Button>}
        </div>
      </div>

      {sel.count > 0 && (
        <div className="question-bank__block--6">
          <div className="question-bank__layout--6 admin-flat-shadow admin-flex-row note-card">
            <span className="question-bank__text--8">Đã chọn {sel.count} câu</span>
            <Button onClick={() => { setLinkFor({ ids: sel.selected, title: `${sel.count} câu hỏi` }); setLinkGames([]) }}
              className={`${toolBtn} question-bank__button--19 admin-ink-surface admin-bg-surface admin-accent-surface`}><Rocket className="question-bank__rocket" /> Áp dụng vào game</Button>
          </div>
          <BulkDeleteBar count={sel.count} itemLabel="câu hỏi" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemove} onClear={sel.clear} />
        </div>
      )}

      {/* Danh sách câu hỏi — một trang do server cắt, RangePagination
          dùng chung ở dưới lưới */}
      {pageDocs === null ? (
        <div className="question-bank__layout--7 admin-flex-row"><Loader label="Đang đọc danh sách câu hỏi..." /></div>
      ) : shown.length === 0 ? (
        <div className="question-bank__layout--8 admin-muted-text admin-flex-row note-card">
          <Layers className="question-bank__layers--2" />
          <p>{rows.length ? 'Không có câu hỏi phù hợp bộ lọc.' : 'Chưa có câu hỏi nào. Bấm “+ Thêm câu” hoặc “Nhập CSV/JSON”.'}</p>
          {rows.length > 0 && filtering && <Button onClick={resetFilters} className={softBtn}>Xóa bộ lọc</Button>}
        </div>
      ) : (
        <div className="edu-management-grid">
          {shown.map(({ d, s, bad }) => (
            <article key={d.id} className={`question-bank__card admin-flex-row note-card ${bad.length ? "question-bank__card--2" : ''} ${sel.isSelected(d.id) ? "question-bank__card--3" : ''}`}>
              <div className="question-bank__layout--9 admin-flex-row">
                <Input variant="plain" eventChange type="checkbox" checked={sel.isSelected(d.id)} onChange={() => sel.toggle(d.id)} className="question-bank__field--3" aria-label={`Chọn ${d.content}`} />
                <span className="question-bank__badge admin-bg-surface admin-accent-surface admin-pill">{subjLabel(s)}</span>
                <span className="question-bank__badge--2 admin-muted-text admin-bg-surface admin-accent-surface admin-pill">Lớp {d.grade || 1}</span>
                {d.usage && (d.usage.used ? (
                  <span className="question-bank__badge--3 admin-bg-surface admin-accent-surface admin-pill"
                    title={`${d.usage.gameCopies} bản sao trong ${d.usage.games} game · ${d.usage.sets} bộ đề`}>
                    Đang dùng{d.usage.games ? ` · ${d.usage.games} game` : ''}{d.usage.sets ? ` · ${d.usage.sets} bộ đề` : ''}
                  </span>
                ) : (
                  <span className="question-bank__badge--4 admin-bg-surface admin-accent-surface admin-pill"
                    title="Chưa game hay bộ đề nào dùng câu này">Chưa dùng</span>
                ))}
                {d.lang === 'en-US' && <span className="question-bank__badge--5 admin-bg-surface admin-accent-surface admin-pill"><Volume2 className="question-bank__volume2" /> EN</span>}
                <span className="question-bank__text--9 admin-flex-grow" />
                <span className="question-bank__text--10 admin-muted-text">{d.points || 100}đ · {d.timeLimit || 15}s</span>
              </div>

              <div className="question-bank__layout--10 admin-flex-row">
                {d.icon && <span aria-hidden className="question-bank__badge--6 admin-flex-row admin-bg-surface admin-accent-surface">{d.icon}</span>}
                <p className="question-bank__text--11">{d.content || <span className="question-bank__text--12">(chưa nhập câu hỏi)</span>}</p>
              </div>

              <ol className="question-bank__list">
                {(d.options || []).map((o, i) => {
                  const ok = o.id === d.correctAnswer
                  return (
                    <li key={o.id || i} className={`question-bank__list-item admin-flex-row ${ok ? "question-bank__list-item--2 admin-bg-surface admin-accent-surface" : "question-bank__list-item--3 admin-muted-text"}`}>
                      <span className={`question-bank__text--13 admin-flex-row admin-pill ${ok ? "question-bank__text--14 admin-bg-surface admin-accent-surface" : "question-bank__text--15 admin-muted-text admin-bg-surface admin-accent-surface"}`}>{LET[i]}</span>
                      <span className="question-bank__text--16 admin-flex-grow admin-min-width-zero">{o.content}</span>
                      {ok && <Check className="question-bank__check" aria-label="Đáp án đúng" />}
                    </li>
                  )
                })}
              </ol>

              {d.explanation && <p className="question-bank__text--17 admin-muted-text admin-flex-row"><MessageSquare className="question-bank__message-square" /> {d.explanation}</p>}
              {!!bad.length && <p className="question-bank__badge--7 admin-flex-row admin-bg-surface admin-accent-surface"><AlertTriangle className="question-bank__alert-triangle--3" /> {bad.join('; ')}</p>}

              <div className="question-bank__layout--11 admin-flex-row">
                <Button onClick={() => { setLinkFor({ ids: [d.id], title: d.content }); setLinkGames([]) }}
                  className={`${softBtn} question-bank__button--20`}><Link2 className="question-bank__link2" /> Vào game</Button>
                <span className="question-bank__text--9 admin-flex-grow" />
                <Button onClick={() => openEdit(d)} title="Sửa" aria-label="Sửa" className={iconBtn}><Pencil className="question-bank__pencil" /></Button>
                <Button onClick={() => duplicate(d)} title="Nhân bản" aria-label="Nhân bản" className={iconBtn}><Copy className="question-bank__copy" /></Button>
                <Button onClick={() => syncOne(d)} title="Đồng bộ" aria-label="Đồng bộ" className={iconBtn}><RefreshCw className="question-bank__refresh-cw--2" /></Button>
                <Button onClick={() => setConfirmDel({ ids: [d.id], label: d.content })} title="Xóa" aria-label="Xóa"
                  className={`${iconBtn} question-bank__button--21`}><Trash2 className="question-bank__trash2--2" /></Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {listTotal > 0 && (
        <div className="question-bank__layout--12 admin-flex-row">
          <span className="question-bank__text--18 admin-muted-text">{listTotal} câu theo bộ lọc</span>
          <RangePagination {...pager.props} />
        </div>
      )}

      {/* Form thêm / sửa */}
      {formOpen && (
        <Modal open={formOpen} onClose={() => setFormOpen(false)} wide align="bottom"
          contentClassName="question-bank__modal">
          <div className="question-bank__block--7">
            <h2 className="question-bank__section-title--2">{editing ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}</h2>
            <p className="question-bank__text--19 admin-muted-text">
              Game tự xáo thứ tự đáp án khi chơi. Sửa câu đã liên kết thì mọi bản sao trong game cập nhật theo.
            </p>

            <div className="question-bank__grid--2">
              <label><span className={label}>Môn</span>
                <Select variant="plain" eventChange className={box} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}>
                  {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
                </Select>
              </label>
              <label><span className={label}>Lớp</span>
                <Select variant="plain" eventChange className={box} value={form.grade} onChange={(e) => setForm((f) => ({ ...f, grade: Number(e.target.value) }))}>
                  {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </Select>
              </label>
              <label><span className={label}>Biểu tượng (emoji)</span>
                <Input variant="plain" eventChange className={box} value={form.icon} maxLength={4} placeholder="🐱" onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} />
              </label>
              <label><span className={label}>Giọng đọc</span>
                <Select variant="plain" eventChange className={box} value={form.lang} onChange={(e) => setForm((f) => ({ ...f, lang: e.target.value }))}>
                  {Object.entries(LANGS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </Select>
              </label>
            </div>

            <label><span className={label}>Câu hỏi *</span>
              <Input type="textarea" variant="plain" eventChange className={box} rows={2} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} />
            </label>

            <div className="question-bank__block--8">
              <span className={label}>Đáp án — chọn nút tròn ở đáp án đúng</span>
              {form.options.map((o, i) => (
                <div key={o.id} className={`question-bank__layout--13 admin-flex-row ${form.correctAnswer === o.id ? "question-bank__panel admin-bg-surface admin-accent-surface" : "question-bank__panel--2"}`}>
                  <Input variant="plain" eventChange type="radio" name="qCorrect" checked={form.correctAnswer === o.id}
                    onChange={() => setForm((f) => ({ ...f, correctAnswer: o.id }))} className="question-bank__field--4"
                    aria-label={`${LET[i]} là đáp án đúng`} />
                  <span className="question-bank__text--20 admin-muted-text">{LET[i]}</span>
                  <Input variant="plain" eventChange className={box} value={o.content} placeholder={`Đáp án ${LET[i]}${i < 2 ? '' : ' (tuỳ chọn)'}`}
                    onChange={(e) => setForm((f) => ({ ...f, options: f.options.map((x, k) => (k === i ? { ...x, content: e.target.value } : x)) }))} />
                </div>
              ))}
            </div>

            <label><span className={label}>Giải thích (hiện sau khi trả lời, tuỳ chọn)</span>
              <Input variant="plain" eventChange className={box} value={form.explanation} onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))} />
            </label>

            <div className="question-bank__grid--3">
              <label><span className={label}>Độ khó</span>
                <Select variant="plain" eventChange className={box} value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value }))}>
                  <option value="easy">Dễ</option><option value="medium">Trung bình</option><option value="hard">Khó</option>
                </Select>
              </label>
              <label><span className={label}>Thời gian (giây)</span>
                <Input variant="plain" eventChange type="number" min={5} max={120} className={box} value={form.timeLimit} onChange={(e) => setForm((f) => ({ ...f, timeLimit: e.target.value }))} />
              </label>
              <label><span className={label}>Điểm</span>
                <Input variant="plain" eventChange type="number" min={10} max={500} step={10} className={box} value={form.points} onChange={(e) => setForm((f) => ({ ...f, points: e.target.value }))} />
              </label>
            </div>

            {(formErr || formIssues.length > 0) && (
              <p className="question-bank__text--21">{formErr || formIssues.join(' · ')}</p>
            )}

            <div className="question-bank__layout--14 admin-flex-row">
              <Button variant="ghost" onClick={() => setFormOpen(false)} className="question-bank__ghost-button">Hủy</Button>
              <Button variant="primary" onClick={submit} disabled={saving || !!formIssues.length} className="question-bank__primary-button">
                {saving ? 'Đang lưu...' : editing ? 'Cập nhật & Đồng bộ' : 'Thêm mới'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Liên kết vào game */}
      {linkFor && (
        <Modal open onClose={() => { setLinkFor(null); setLinkGames([]) }} align="bottom">
          <div className="question-bank__block--9">
            <h2 className="question-bank__section-title--2">Áp dụng vào game</h2>
            <p className="question-bank__text--22 admin-muted-text">{linkFor.title}</p>
            <div className="question-bank__panel--3">
              {games.map((g) => (
                <label key={g._id || g.id} className="question-bank__label--2 admin-flex-row">
                  <Input variant="plain" eventChange type="checkbox" checked={linkGames.includes(g._id || g.id)}
                    onChange={() => setLinkGames((s) => { const id = g._id || g.id; return s.includes(id) ? s.filter((x) => x !== id) : [...s, id] })}
                    className="question-bank__field--5" />
                  <span className="question-bank__text--23 admin-flex-grow">{g.name}</span>
                  <span className="question-bank__text--24 admin-muted-text">{g.questionsCount || 0} câu</span>
                </label>
              ))}
              {!games.length && <p className="question-bank__text--25 admin-muted-text">Chưa tải được danh sách game.</p>}
            </div>
            <div className="question-bank__layout--15 admin-flex-row">
              <Button variant="ghost" onClick={() => { setLinkFor(null); setLinkGames([]) }} className="question-bank__ghost-button">Hủy</Button>
              <Button variant="primary" onClick={doLink} disabled={!linkGames.length} className="question-bank__primary-button">
                Thêm vào {linkGames.length} game
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Nhập file */}
      {impOpen && (
        <Modal open onClose={() => setImpOpen(false)} align="bottom">
          <div className="question-bank__block--9">
            <h2 className="question-bank__section-title--2">Nhập câu hỏi</h2>
            <p className="question-bank__text--26 admin-muted-text">
              Chọn tệp <b>CSV</b> (cột: <span className="question-bank__text--27">{CSVH.join(', ')}</span>) hoặc <b>JSON</b> —
              mảng câu hỏi của trang này hay ngân hàng theo môn của tool cũ đều nhập được.
            </p>
            <div className="question-bank__layout--16 admin-flex-row">
              <Button onClick={downloadTemplate} className={`${toolBtn} question-bank__button--22 admin-paper-surface admin-bg-surface`}><FileDown className="question-bank__file-down" /> Tải mẫu CSV</Button>
              <Button onClick={pickFile} className={`${toolBtn} question-bank__button--23 admin-ink-surface admin-bg-surface admin-accent-surface`}><FolderOpen className="question-bank__folder-open" /> Chọn tệp...</Button>
            </div>
            <div className="question-bank__layout--17 admin-flex-row">
              <label className="question-bank__label--3 admin-flex-row"><Input variant="plain" eventChange type="radio" name="impMode" checked={impMode === 'merge'} onChange={() => setImpMode('merge')} className="question-bank__field--5" /> Thêm vào (giữ câu cũ)</label>
              <label className="question-bank__label--3 admin-flex-row"><Input variant="plain" eventChange type="radio" name="impMode" checked={impMode === 'replace'} onChange={() => setImpMode('replace')} className="question-bank__field--5" /> Thay thế toàn bộ</label>
            </div>
            {impParsed?.err && <p className="question-bank__text--28 admin-border-danger admin-bg-surface admin-accent-surface note-card">{impParsed.err}</p>}
            {impParsed && !impParsed.err && (
              <div className="question-bank__text--29 note-card">
                <p className="question-bank__text--30">{impParsed.count} câu hợp lệ{impParsed.skipped?.length ? ` · bỏ qua ${impParsed.skipped.length} dòng thiếu dữ liệu (dòng ${impParsed.skipped.slice(0, 8).join(', ')})` : ''}{impParsed.bad ? ` · ${impParsed.bad} câu còn lỗi` : ''}</p>
                <Button variant="primary" onClick={runImport} disabled={!impParsed.count || impBusy} className="question-bank__primary-button">
                  {impBusy ? 'Đang nhập...' : `Nhập ${impParsed.count} câu (${impMode === 'replace' ? 'ghi đè' : 'thêm'})`}
                </Button>
                {impMode === 'replace' && <p className="question-bank__text--31">“Thay thế” xóa toàn bộ bank và cắt mọi liên kết bankId trong game.</p>}
              </div>
            )}
            <div className="question-bank__layout--18 admin-flex-row">
              <Button variant="ghost" onClick={() => setImpOpen(false)} className="question-bank__ghost-button">Đóng</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Tạo câu hỏi bằng AI — modal dùng chung, ghi qua createMany */}
      {aiOpen && (
        <AiGenerateQuestionsModal
          description={(
            <>
              AI sinh câu hỏi trắc nghiệm rồi thêm vào <strong className="question-bank__ai-generate-questions-modal">ngân hàng câu hỏi</strong>.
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
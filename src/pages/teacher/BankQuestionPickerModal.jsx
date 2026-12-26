import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { questionBankService } from '../../services/api.js'
import { GhostButton, Modal, PrimaryButton } from '../../components/ui'
import { GRADES, bankQuestionMatches, subjKey, subjLabel } from '../../lib/questionBankMeta.js'

/*
 * Modal "Lấy từ ngân hàng câu hỏi" — dùng ở tab Theo game khi một game
 * đang trống (hoặc giáo viên muốn bổ sung câu): chọn nhiều câu trong
 * collection `question_banks` rồi LIÊN KẾT vào game đang mở.
 *
 * Không chế endpoint mới: dùng đúng questionBankService.linkToGame /
 * bulkLink như nút "Vào game" của trang Ngân hàng (server tạo bản sao câu
 * vào collection `questions` kèm bankId và tự đồng bộ questionsCount).
 * Câu bank đã có trong game (bankId nằm trong linkedBankIds) bị khóa chọn
 * và ghi rõ "Đã có trong game" để giáo viên không chọn trùng.
 *
 * Bộ lọc (môn/lớp/tìm kiếm) dùng chung bankQuestionMatches +
 * questionBankMeta với trang Ngân hàng và mục Bộ đề — một nguồn sự thật.
 */

const label = "edu-text-11px edu-font-mono edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1"
const box = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-px-2-5 edu-py-1-5 edu-bg-paper edu-text-sm edu-font-body edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-60 edu-transition"
const toolBtn = "edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-text-sm edu-font-body edu-transition"
const PICK_LIMIT = 300

export default function BankQuestionPickerModal({ docs = [], subjects = [], gameId, gameName = '', linkedBankIds, showToast, onClose, onLinked }) {
  const [pSubj, setPSubj] = useState('all')
  const [pGrade, setPGrade] = useState(0)
  const [pSearch, setPSearch] = useState('')
  const [pickedIds, setPickedIds] = useState([])
  const [linking, setLinking] = useState(false)
  const [linkErr, setLinkErr] = useState('')

  const picked = useMemo(() => new Set(pickedIds), [pickedIds])
  const linked = useMemo(
    () => (linkedBankIds instanceof Set ? linkedBankIds : new Set(linkedBankIds || [])),
    [linkedBankIds],
  )

  const pickRows = useMemo(() => (docs || [])
    .filter((d) => bankQuestionMatches(d, subjKey(d), { subj: pSubj, grade: pGrade, search: pSearch })),
  [docs, pSubj, pGrade, pSearch])
  const pickShown = pickRows.slice(0, PICK_LIMIT)
  const selectableRows = useMemo(() => pickRows.filter((d) => !linked.has(d.id)), [pickRows, linked])

  const togglePick = (id) => setPickedIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const pickAllFiltered = () => setPickedIds((s) => [...new Set([...s, ...selectableRows.map((d) => d.id)])])

  const doLink = async () => {
    if (!pickedIds.length || !gameId) return
    setLinking(true); setLinkErr('')
    try {
      const res = pickedIds.length > 1
        ? await questionBankService.bulkLink(pickedIds, gameId)
        : [await questionBankService.linkToGame(pickedIds[0], gameId)]
      const ok = res.filter((r) => r.success !== false).length
      const fail = res.length - ok
      if (ok > 0) {
        showToast?.(`Đã thêm ${ok} câu từ ngân hàng vào game${fail ? ` — ${fail} câu không thêm được (đã có hoặc lỗi)` : ''}`)
        onLinked?.()
        onClose?.()
      } else {
        setLinkErr('Không thêm được câu nào — các câu đã chọn có thể đã có trong game hoặc lỗi phía máy chủ.')
      }
    } catch {
      setLinkErr('Không thêm được câu nào — các câu đã chọn có thể đã có trong game hoặc lỗi phía máy chủ.')
    } finally {
      setLinking(false)
    }
  }

  return (
    <Modal open onClose={onClose} wide align="bottom" contentClassName="edu-max-w-2xl edu-imp-max-h-92vh">
      <div className="edu-p-4 edu-sm-p-5 edu-space-y-3">
        <div>
          <h2 className="edu-font-display edu-text-lg edu-text-ink">Lấy từ ngân hàng câu hỏi</h2>
          <p className="edu-text-sm edu-text-8a7c63 edu-leading-snug">
            Chọn câu trong ngân hàng để thêm vào game <strong className="edu-text-ink">{gameName}</strong>.
            Câu được sao vào game kèm liên kết ngân hàng — sửa câu ở ngân hàng sau này vẫn đồng bộ sang.
          </p>
        </div>

        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
          <span className="edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-gold-20 edu-text-7a5b12 edu-text-11px edu-font-semibold">Đã chọn {pickedIds.length} câu</span>
          <span className="edu-flex-1" />
          {pickedIds.length > 0 && (
            <button onClick={() => setPickedIds([])} className="edu-text-11px edu-text-red-600 edu-hover-underline">Bỏ chọn tất cả</button>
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
          <button onClick={pickAllFiltered} disabled={!selectableRows.length}
            className={`${toolBtn} edu-imp-py-1-5 edu-imp-text-xs edu-bg-paper edu-border-ink-15 edu-hover-border-ink-35 edu-disabled-opacity-50`}>
            Chọn tất cả theo bộ lọc ({selectableRows.length})
          </button>
        </div>

        <div className="edu-max-h-72 edu-overflow-y-auto edu-border edu-border-ink-10 edu-rounded-lg edu-divide-y edu-divide-ink-10">
          {pickShown.map((d) => {
            const inGame = linked.has(d.id)
            return (
              <label key={d.id} className={`edu-flex edu-items-start edu-gap-2-5 edu-px-3 edu-py-2 ${inGame ? "edu-opacity-60" : "edu-hover-bg-ink-5 edu-cursor-pointer"}`}>
                <input type="checkbox" checked={inGame || picked.has(d.id)} disabled={inGame}
                  onChange={() => togglePick(d.id)} className="edu-accent-teal edu-mt-0-5-f8e47d" />
                <span className="edu-flex-1 edu-min-w-0-179d12">
                  <span className="edu-block edu-text-sm edu-text-ink edu-leading-snug">{d.content}</span>
                  <span className="edu-block edu-text-11px edu-text-8a7c63">{subjLabel(subjKey(d))} · Lớp {d.grade || 1}</span>
                </span>
                {inGame && (
                  <span className="edu-inline-flex edu-items-center edu-gap-1 edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-teal-10 edu-text-teal edu-text-11px edu-shrink-0">
                    <Check className="edu-w-3 edu-h-3" /> Đã có trong game
                  </span>
                )}
              </label>
            )
          })}
          {!pickShown.length && <p className="edu-px-3 edu-py-3 edu-text-sm edu-text-8a7c63">Không có câu hỏi phù hợp bộ lọc.</p>}
          {pickRows.length > PICK_LIMIT && (
            <p className="edu-px-3 edu-py-2 edu-text-11px edu-text-8a7c63">Đang hiện {PICK_LIMIT}/{pickRows.length} câu — thu hẹp bộ lọc để xem phần còn lại (nút “Chọn tất cả” vẫn tính đủ {selectableRows.length} câu chưa có trong game).</p>
          )}
        </div>

        <span className={label}>Câu đã chọn sẽ được thêm vào cuối danh sách câu hỏi của game.</span>
        {linkErr && <p className="edu-text-sm edu-text-ticket">{linkErr}</p>}

        <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
          <GhostButton onClick={onClose} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">Hủy</GhostButton>
          <PrimaryButton onClick={doLink} disabled={linking || !pickedIds.length} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
            {linking ? 'Đang thêm...' : `Thêm ${pickedIds.length} câu vào game`}
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  )
}

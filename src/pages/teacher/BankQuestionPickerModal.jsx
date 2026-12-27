import { useMemo, useState } from 'react'
import { Button, Input, Select, Modal } from "../../components/ui";
import { Check } from 'lucide-react'
import { questionBankService } from '../../services/api.js'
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

const label = "bank-question-picker-modal__label admin-muted-text"
const box = "bank-question-picker-modal__field admin-paper-surface admin-bg-surface"
const toolBtn = "bank-question-picker-modal__tool-button"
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
    <Modal open onClose={onClose} wide align="bottom" contentClassName="bank-question-picker-modal__modal">
      <div className="bank-question-picker-modal__block">
        <div>
          <h2 className="bank-question-picker-modal__section-title">Lấy từ ngân hàng câu hỏi</h2>
          <p className="bank-question-picker-modal__text admin-muted-text">
            Chọn câu trong ngân hàng để thêm vào game <strong className="bank-question-picker-modal__emphasis">{gameName}</strong>.
            Câu được sao vào game kèm liên kết ngân hàng — sửa câu ở ngân hàng sau này vẫn đồng bộ sang.
          </p>
        </div>

        <div className="bank-question-picker-modal__layout admin-flex-row">
          <span className="bank-question-picker-modal__badge admin-bg-surface admin-accent-surface admin-pill">Đã chọn {pickedIds.length} câu</span>
          <span className="bank-question-picker-modal__text--2 admin-flex-grow" />
          {pickedIds.length > 0 && (
            <Button onClick={() => setPickedIds([])} className="bank-question-picker-modal__button">Bỏ chọn tất cả</Button>
          )}
        </div>

        <div className="bank-question-picker-modal__layout admin-flex-row">
          <Select variant="plain" eventChange value={pSubj} onChange={(e) => setPSubj(e.target.value)} className={`${box} bank-question-picker-modal__select`} aria-label="Lọc theo môn">
            <option value="all">Tất cả môn</option>
            {subjects.map((k) => <option key={k} value={k}>{subjLabel(k)}</option>)}
          </Select>
          <Select variant="plain" eventChange value={pGrade} onChange={(e) => setPGrade(Number(e.target.value))} className={`${box} bank-question-picker-modal__select`} aria-label="Lọc theo lớp">
            <option value={0}>Mọi lớp</option>
            {GRADES.map((g) => <option key={g} value={g}>Lớp {g}</option>)}
          </Select>
          <Input variant="plain" eventChange type="search" value={pSearch} placeholder="Tìm câu hỏi..." onChange={(e) => setPSearch(e.target.value)}
            className={`${box} bank-question-picker-modal__field--2 admin-flex-grow`} />
          <Button onClick={pickAllFiltered} disabled={!selectableRows.length}
            className={`${toolBtn} bank-question-picker-modal__button--2 admin-paper-surface admin-bg-surface`}>
            Chọn tất cả theo bộ lọc ({selectableRows.length})
          </Button>
        </div>

        <div className="bank-question-picker-modal__panel">
          {pickShown.map((d) => {
            const inGame = linked.has(d.id)
            return (
              <label key={d.id} className={`bank-question-picker-modal__label--2 admin-flex-row ${inGame ? "bank-question-picker-modal__label--3" : "bank-question-picker-modal__label--4"}`}>
                <Input variant="plain" eventChange type="checkbox" checked={inGame || picked.has(d.id)} disabled={inGame}
                  onChange={() => togglePick(d.id)} className="bank-question-picker-modal__field--3" />
                <span className="bank-question-picker-modal__text--3 admin-flex-grow admin-min-width-zero">
                  <span className="bank-question-picker-modal__text--4">{d.content}</span>
                  <span className="bank-question-picker-modal__text--5 admin-muted-text">{subjLabel(subjKey(d))} · Lớp {d.grade || 1}</span>
                </span>
                {inGame && (
                  <span className="bank-question-picker-modal__badge--2 admin-bg-surface admin-accent-surface admin-pill">
                    <Check className="bank-question-picker-modal__check" /> Đã có trong game
                  </span>
                )}
              </label>
            )
          })}
          {!pickShown.length && <p className="bank-question-picker-modal__text--6 admin-muted-text">Không có câu hỏi phù hợp bộ lọc.</p>}
          {pickRows.length > PICK_LIMIT && (
            <p className="bank-question-picker-modal__text--7 admin-muted-text">Đang hiện {PICK_LIMIT}/{pickRows.length} câu — thu hẹp bộ lọc để xem phần còn lại (nút “Chọn tất cả” vẫn tính đủ {selectableRows.length} câu chưa có trong game).</p>
          )}
        </div>

        <span className={label}>Câu đã chọn sẽ được thêm vào cuối danh sách câu hỏi của game.</span>
        {linkErr && <p className="bank-question-picker-modal__text--8">{linkErr}</p>}

        <div className="bank-question-picker-modal__layout--2 admin-flex-row">
          <Button variant="ghost" onClick={onClose} className="bank-question-picker-modal__ghost-button">Hủy</Button>
          <Button variant="primary" onClick={doLink} disabled={linking || !pickedIds.length} className="bank-question-picker-modal__primary-button">
            {linking ? 'Đang thêm...' : `Thêm ${pickedIds.length} câu vào game`}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

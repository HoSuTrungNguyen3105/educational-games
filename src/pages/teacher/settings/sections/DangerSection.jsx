import { useState } from 'react'
import { Trash2, TriangleAlert, Loader2, Download, ClipboardCheck } from 'lucide-react'
import { systemService } from '../../../../services/api.js'
import { PrimaryButton, ConfirmModal, Input } from '../../../../components/ui'
import { label, DANGER_SCOPES } from '../constants.js'
import { Card } from '../components.jsx'


// Báo cáo dữ liệu trùng/mồ côi (phần 11): CHỈ ĐỌC, chỉ admin — bấm mới
// tải (quét nhiều collection), hiện từng nhóm để admin tự xử lý ở trang
// quản lý tương ứng. Hệ thống không tự gộp/xoá bản ghi cũ.
const DQ_GROUPS = [
  ['templatesMissingThumbnail', 'Mẫu trò chơi thiếu ảnh', (x) => `${x.name} · ${x.status || '—'} · ${x.gamesCount} game dùng`],
  ['duplicateTemplates', 'Mẫu trùng tên (không dấu)', (g) => g.items.map((x) => `${x.name} (${x.gamesCount} game)`).join('  |  ')],
  ['duplicateDocuments', 'Tài liệu trùng tên cùng chủ', (g) => `${g.ownerName || g.ownerId}: ${g.items.map((x) => `${x.name} [${x.docType}]`).join('  |  ')}`],
  ['studentsWithoutClass', 'Học sinh chưa có lớp', (x) => `${x.name} (${x.username}) — ${x.reason}`],
  ['unusedBankQuestions', 'Câu ngân hàng chưa game dùng', (x) => `${x.content || '(trống)'}${x.usedInSets ? ` · đang ở ${x.usedInSets} bộ đề` : ''}`],
]
function DataQualityPanel() {
  const [report, setReport] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const load = async () => {
    setBusy(true); setErr('')
    try { setReport(await systemService.dataQuality()) }
    catch (e) { setErr(e.message || 'Không tải được báo cáo') }
    finally { setBusy(false) }
  }
  const sec = report?.sections || {}
  const extra = [
    ['Môn trùng tên (không dấu)', sec.overlappingSubjects?.duplicateGroups, (g) => g.items.map((x) => x.name).join('  |  ')],
    ['Môn tên chứa nhau (cảnh báo)', sec.overlappingSubjects?.containingPairs, (x) => `${x.shorter.name} ⊂ ${x.longer.name}`],
    ['Lớp trùng mã', sec.duplicateClasses?.byCode, (g) => `${g.code}: ${g.items.map((x) => x.name).join('  |  ')}`],
    ['Lớp trùng tên + năm học', sec.duplicateClasses?.byNameAndYear, (g) => g.items.map((x) => `${x.name} (${x.code})`).join('  |  ')],
  ]
  const renderGroup = (title, group, line) => group && (
    <details key={title} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
      <summary className="cursor-pointer text-sm font-semibold text-amber-800">
        {title}: {group.total}{group.truncated ? ` (hiện ${group.items.length} đầu)` : ''}
      </summary>
      {group.total === 0
        ? <p className="mt-1 text-xs text-[#8A7C63]">Không có mục nào.</p>
        : <ul className="mt-2 space-y-1 text-xs text-ink/80 break-words">
            {group.items.map((x, i) => <li key={i}>• {line(x)}</li>)}
          </ul>}
    </details>
  )
  return (
    <div className="rounded-xl border border-amber-300/60 bg-amber-50/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink">Kiểm tra dữ liệu trùng / mồ côi</div>
          <p className="text-[11px] text-[#8A7C63] leading-snug">
            Mẫu thiếu ảnh, mẫu/tài liệu/môn/lớp trùng tên không dấu, học sinh chưa lớp,
            câu ngân hàng chưa game dùng. Chỉ báo cáo — không tự gộp hay xoá dữ liệu cũ.
          </p>
        </div>
        <button onClick={load} disabled={busy}
          className="shrink-0 px-3 py-1.5 rounded-lg border-2 border-amber-400 text-amber-700 text-xs font-semibold hover:bg-amber-100 disabled:opacity-40 transition">
          {busy ? <Loader2 className="w-3.5 h-3.5 inline mr-1 animate-spin" /> : <ClipboardCheck className="w-3.5 h-3.5 inline mr-1" />}
          {busy ? 'Đang kiểm tra…' : report ? 'Kiểm tra lại' : 'Kiểm tra ngay'}
        </button>
      </div>
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
      {report && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-[#8A7C63]">
            Tổng <b className="text-ink">{report.issueCount}</b> mục cần xem · câu ngân hàng đang được game dùng{' '}
            {report.totals.bankQuestionsUsedByGame}/{report.totals.bankQuestions}. {report.note}
          </p>
          {DQ_GROUPS.map(([key, title, line]) => renderGroup(title, sec[key], line))}
          {extra.map(([title, group, line]) => renderGroup(title, group, line))}
        </div>
      )}
    </div>
  )
}

export default function DangerSection({ isAdmin, tools }) {
  const { backupBusy, dangerScope, setDangerScope, dangerText, setDangerText, dangerBusy, downloadBackup, runDangerDelete } = tools
  return (
    <>
      <Card id="sec-danger" className="scroll-mt-24 border-l-4 border-l-red-400" title="Vùng nguy hiểm" icon={TriangleAlert}
        hint="Sao lưu trước khi xoá. Mọi thao tác ở đây chỉ tài khoản admin thực hiện được, phải gõ đúng cụm xác nhận và đều ghi nhật ký. Xoá xong không hoàn tác được.">
        {!isAdmin ? (
          <p className="text-sm text-[#8A7C63]">Chỉ tài khoản <b>admin</b> mới sao lưu hoặc xoá dữ liệu tại đây.</p>
        ) : (
          <div className="space-y-4">
            <DataQualityPanel />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal/25 bg-teal/5 p-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink">Sao lưu toàn bộ dữ liệu</div>
                <p className="text-[11px] text-[#8A7C63] leading-snug">Tải file JSON gồm mọi collection dữ liệu. Không gồm mật khẩu, phiên đăng nhập, token hay khóa bí mật.</p>
              </div>
              <PrimaryButton onClick={downloadBackup} disabled={backupBusy || dangerBusy} className="!px-4 !py-2 text-sm rounded-lg shrink-0">
                {backupBusy ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className="w-4 h-4 mr-1.5" />}
                {backupBusy ? 'Đang sao lưu…' : 'Tải bản sao lưu'}
              </PrimaryButton>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {DANGER_SCOPES.map((scope) => (
                <div key={scope.id} className="rounded-xl border border-red-200 bg-red-50/40 p-3 flex flex-col gap-2">
                  <div className="text-sm font-semibold text-red-700">{scope.title}</div>
                  <p className="text-[11px] text-[#8A7C63] leading-snug flex-1">{scope.desc}</p>
                  <button onClick={() => { setDangerScope(scope); setDangerText('') }} disabled={dangerBusy || backupBusy}
                    className="self-start px-3 py-1.5 rounded-lg border-2 border-red-300 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-40 transition">
                    <Trash2 className="w-3.5 h-3.5 inline mr-1" />{scope.title}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
      <ConfirmModal open={Boolean(dangerScope)} title={dangerScope?.title || ''}
        message={dangerScope ? `${dangerScope.desc} Thao tác không thể hoàn tác. Hãy tải bản sao lưu trước nếu còn cần dữ liệu.` : ''}
        confirmLabel={dangerScope?.title || 'Xóa'} danger busy={dangerBusy}
        confirmDisabled={!dangerScope || dangerText.trim() !== dangerScope.phrase}
        onConfirm={runDangerDelete}
        onClose={() => { if (!dangerBusy) { setDangerScope(null); setDangerText('') } }}>
        {dangerScope && (
          <label className="block mb-4">
            <span className={label}>Gõ đúng <b className="text-red-600">{dangerScope.phrase}</b> để xác nhận</span>
            <Input value={dangerText} onChange={setDangerText} placeholder={dangerScope.phrase} autoComplete="off" />
          </label>
        )}
      </ConfirmModal>
    </>
  )
}

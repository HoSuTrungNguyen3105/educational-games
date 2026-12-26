import { useCallback, useEffect, useState } from 'react'
import { Trash2, TriangleAlert, Loader2, Download, ClipboardCheck, History, RotateCcw, Plus } from 'lucide-react'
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
    <details key={title} className="edu-rounded-xl edu-border edu-border-amber-200 edu-bg-amber-50-50 edu-p-3">
      <summary className="edu-cursor-pointer edu-text-sm edu-font-semibold edu-text-amber-800">
        {title}: {group.total}{group.truncated ? ` (hiện ${group.items.length} đầu)` : ''}
      </summary>
      {group.total === 0
        ? <p className="edu-mt-1-cc2c9a edu-text-xs edu-text-8a7c63">Không có mục nào.</p>
        : <ul className="edu-mt-2-2c9310 edu-space-y-1 edu-text-xs edu-text-ink-80 edu-break-words">
            {group.items.map((x, i) => <li key={i}>• {line(x)}</li>)}
          </ul>}
    </details>
  )
  return (
    <div className="edu-rounded-xl edu-border edu-border-amber-300-60 edu-bg-amber-50-30 edu-p-3">
      <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-3">
        <div className="edu-min-w-0-179d12">
          <div className="edu-text-sm edu-font-semibold edu-text-ink">Kiểm tra dữ liệu trùng / mồ côi</div>
          <p className="edu-text-11px edu-text-8a7c63 edu-leading-snug">
            Mẫu thiếu ảnh, mẫu/tài liệu/môn/lớp trùng tên không dấu, học sinh chưa lớp,
            câu ngân hàng chưa game dùng. Chỉ báo cáo — không tự gộp hay xoá dữ liệu cũ.
          </p>
        </div>
        <button onClick={load} disabled={busy}
          className="edu-shrink-0 edu-px-3 edu-py-1-5 edu-rounded-lg edu-border-2 edu-border-amber-400 edu-text-amber-700 edu-text-xs edu-font-semibold edu-hover-bg-amber-100 edu-disabled-opacity-40 edu-transition">
          {busy ? <Loader2 className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1 edu-animate-spin" /> : <ClipboardCheck className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />}
          {busy ? 'Đang kiểm tra…' : report ? 'Kiểm tra lại' : 'Kiểm tra ngay'}
        </button>
      </div>
      {err && <p className="edu-mt-2-2c9310 edu-text-xs edu-text-red-600">{err}</p>}
      {report && (
        <div className="edu-mt-3 edu-space-y-2">
          <p className="edu-text-xs edu-text-8a7c63">
            Tổng <b className="edu-text-ink">{report.issueCount}</b> mục cần xem · câu ngân hàng đang được game dùng{' '}
            {report.totals.bankQuestionsUsedByGame}/{report.totals.bankQuestions}. {report.note}
          </p>
          {DQ_GROUPS.map(([key, title, line]) => renderGroup(title, sec[key], line))}
          {extra.map(([title, group, line]) => renderGroup(title, group, line))}
        </div>
      )}
    </div>
  )
}

// ── Mục 13: snapshot sao lưu tự động + thùng rác ────────────────────────
const RESTORE_PHRASE = 'KHOI PHUC SAO LUU'
const TRASH_PURGE_PHRASE = 'XOA VINH VIEN'
const SCOPE_LABELS = { games: 'Trò chơi', templates: 'Template', learning: 'Dữ liệu học tập', all: 'Toàn bộ dữ liệu' }
const fmtBytes = (n) => !n ? '0 B' : n < 1024 ? `${n} B` : n < 1024 ** 2 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 ** 2).toFixed(1)} MB`
const fmtDate = (v) => v ? new Date(v).toLocaleString('vi-VN') : '—'

function BackupTrashPanels() {
  const [backups, setBackups] = useState(null)
  const [trash, setTrash] = useState(null)
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [action, setAction] = useState(null) // {type:'restore-backup'|'purge-trash'|'restore-trash', item}
  const [phrase, setPhrase] = useState('')

  const load = useCallback(async () => {
    try {
      const [b, t] = await Promise.all([systemService.listBackups(), systemService.listTrash()])
      setBackups(b); setTrash(t)
    } catch (e) { setErr(e.message || 'Không tải được danh sách sao lưu/thùng rác') }
  }, [])
  useEffect(() => { load() }, [load])

  const run = async (key, fn, done) => {
    setBusy(key); setErr(''); setMsg('')
    try { const r = await fn(); setMsg(done(r)); await load(); return r }
    catch (e) { setErr(e.message || 'Thao tác thất bại') }
    finally { setBusy('') }
  }
  const cfg = backups?.config || trash?.config || {}
  const phraseNeeded = action?.type === 'restore-backup' ? RESTORE_PHRASE
    : action?.type === 'purge-trash' ? TRASH_PURGE_PHRASE : null

  const confirmAction = async () => {
    if (!action) return
    const { type, item } = action
    setAction(null); setPhrase('')
    if (type === 'restore-backup') {
      await run('restore', () => systemService.restoreBackup(item.id, RESTORE_PHRASE),
        (r) => `Đã khôi phục bản sao lưu: thêm ${r.totalInserted}, cập nhật ${r.totalUpdated} bản ghi. Tài khoản/quyền/cấu hình giữ nguyên.`)
    } else if (type === 'purge-trash') {
      await run('purge', () => systemService.purgeTrash(item.batchId, TRASH_PURGE_PHRASE),
        (r) => `Đã xoá vĩnh viễn ${r.purged} bản ghi khỏi thùng rác.`)
    } else {
      await run('restore-trash', () => systemService.restoreTrash(item.batchId),
        (r) => `Đã khôi phục ${r.restored} bản ghi từ thùng rác${r.skipped ? `, bỏ qua ${r.skipped} bản ghi đã tồn tại` : ''}.`)
    }
  }

  return (
    <div className="edu-space-y-4">
      {err && <p className="edu-text-xs edu-text-red-600">{err}</p>}
      {msg && <p className="edu-text-xs edu-text-teal-700">{msg}</p>}

      <div className="edu-rounded-xl edu-border edu-border-teal-25 edu-bg-teal-5 edu-p-3">
        <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-3">
          <div className="edu-min-w-0-179d12">
            <div className="edu-text-sm edu-font-semibold edu-text-ink"><History className="edu-w-4 edu-h-4 edu-inline edu-mr-1" />Bản sao lưu đã lưu</div>
            <p className="edu-text-11px edu-text-8a7c63 edu-leading-snug">
              Tự động mỗi {cfg.intervalHours ?? 24} giờ, giữ tối đa {cfg.maxSnapshots ?? 7} bản tự động
              / {fmtBytes(cfg.maxBytes)} trong hệ thống. Không gồm mật khẩu, phiên hay token.
              Khôi phục theo kiểu gộp: thêm/cập nhật bản ghi, không xoá dữ liệu mới hơn,
              không ghi đè tài khoản, vai trò/quyền và cấu hình.
            </p>
          </div>
          <button onClick={() => run('create', () => systemService.createBackup(), () => 'Đã tạo bản sao lưu mới.')}
            disabled={Boolean(busy)}
            className="edu-shrink-0 edu-px-3 edu-py-1-5 edu-rounded-lg edu-border-2 edu-border-teal-50 edu-text-teal-700 edu-text-xs edu-font-semibold edu-hover-bg-teal-10 edu-disabled-opacity-40 edu-transition">
            {busy === 'create' ? <Loader2 className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1 edu-animate-spin" /> : <Plus className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />}
            Tạo bản sao lưu ngay
          </button>
        </div>
        {!backups ? <p className="edu-mt-2-2c9310 edu-text-xs edu-text-8a7c63">Đang tải…</p>
          : backups.snapshots.length === 0 ? <p className="edu-mt-2-2c9310 edu-text-xs edu-text-8a7c63">Chưa có bản sao lưu nào được lưu.</p>
          : (
            <ul className="edu-mt-3 edu-space-y-2">
              {backups.snapshots.map((b) => (
                <li key={b.id} className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-rounded-lg edu-bg-white-60 edu-border edu-border-teal-15 edu-px-3 edu-py-2">
                  <div className="edu-min-w-0-179d12 edu-flex-1">
                    <div className="edu-text-xs edu-font-semibold edu-text-ink">
                      {fmtDate(b.createdAt)} · {b.kind === 'auto' ? 'Tự động' : `Thủ công${b.createdBy ? ` (${b.createdBy})` : ''}`}
                    </div>
                    <div className="edu-text-11px edu-text-8a7c63">{b.collections} collection · {b.totalDocs} bản ghi · {fmtBytes(b.bytes)}</div>
                  </div>
                  <button onClick={() => run(`dl-${b.id}`, () => systemService.downloadBackupSnapshot(b.id), () => 'Đã tải bản sao lưu.')}
                    disabled={Boolean(busy)}
                    className="edu-px-2-5 edu-py-1 edu-rounded-lg edu-border edu-border-teal-40 edu-text-teal-700 edu-text-xs edu-font-semibold edu-hover-bg-teal-10 edu-disabled-opacity-40">
                    <Download className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />Tải
                  </button>
                  <button onClick={() => { setAction({ type: 'restore-backup', item: b }); setPhrase('') }}
                    disabled={Boolean(busy)}
                    className="edu-px-2-5 edu-py-1 edu-rounded-lg edu-border edu-border-amber-400 edu-text-amber-700 edu-text-xs edu-font-semibold edu-hover-bg-amber-50 edu-disabled-opacity-40">
                    <RotateCcw className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />Khôi phục
                  </button>
                </li>
              ))}
            </ul>
          )}
      </div>

      <div className="edu-rounded-xl edu-border edu-border-red-200 edu-bg-red-50-40 edu-p-3">
        <div className="edu-text-sm edu-font-semibold edu-text-ink"><Trash2 className="edu-w-4 edu-h-4 edu-inline edu-mr-1" />Thùng rác</div>
        <p className="edu-text-11px edu-text-8a7c63 edu-leading-snug">
          Dữ liệu xoá theo phạm vi được giữ ở đây {cfg.trashRetentionDays ?? 30} ngày rồi tự xoá vĩnh viễn.
          Khôi phục chỉ chèn lại bản ghi chưa tồn tại; file HTML/ảnh template trên kho lưu trữ đã xoá thật, không khôi phục được.
          Tài khoản khôi phục từ thùng rác không còn mật khẩu cũ — cần đặt lại mật khẩu.
        </p>
        {!trash ? <p className="edu-mt-2-2c9310 edu-text-xs edu-text-8a7c63">Đang tải…</p>
          : trash.batches.length === 0 ? <p className="edu-mt-2-2c9310 edu-text-xs edu-text-8a7c63">Thùng rác trống.</p>
          : (
            <ul className="edu-mt-3 edu-space-y-2">
              {trash.batches.map((b) => (
                <li key={b.batchId} className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-rounded-lg edu-bg-white-60 edu-border edu-border-red-100 edu-px-3 edu-py-2">
                  <div className="edu-min-w-0-179d12 edu-flex-1">
                    <div className="edu-text-xs edu-font-semibold edu-text-ink">
                      {SCOPE_LABELS[b.scope] || b.scope} · {b.total} bản ghi · {fmtBytes(b.bytes)}
                    </div>
                    <div className="edu-text-11px edu-text-8a7c63">
                      Xoá {fmtDate(b.deletedAt)}{b.deletedBy ? ` bởi ${b.deletedBy}` : ''} · tự xoá vĩnh viễn {fmtDate(b.expiresAt)}
                      {' · '}{Object.entries(b.collections).map(([k, v]) => `${k}: ${v}`).join(', ')}
                    </div>
                  </div>
                  <button onClick={() => { setAction({ type: 'restore-trash', item: b }); setPhrase('') }}
                    disabled={Boolean(busy)}
                    className="edu-px-2-5 edu-py-1 edu-rounded-lg edu-border edu-border-teal-40 edu-text-teal-700 edu-text-xs edu-font-semibold edu-hover-bg-teal-10 edu-disabled-opacity-40">
                    <RotateCcw className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />Khôi phục
                  </button>
                  <button onClick={() => { setAction({ type: 'purge-trash', item: b }); setPhrase('') }}
                    disabled={Boolean(busy)}
                    className="edu-px-2-5 edu-py-1 edu-rounded-lg edu-border edu-border-red-300 edu-text-red-600 edu-text-xs edu-font-semibold edu-hover-bg-red-50 edu-disabled-opacity-40">
                    <Trash2 className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />Xoá vĩnh viễn
                  </button>
                </li>
              ))}
            </ul>
          )}
      </div>

      <ConfirmModal open={Boolean(action)}
        title={action?.type === 'restore-backup' ? 'Khôi phục bản sao lưu'
          : action?.type === 'purge-trash' ? 'Xoá vĩnh viễn khỏi thùng rác' : 'Khôi phục từ thùng rác'}
        message={action?.type === 'restore-backup'
          ? `Gộp dữ liệu từ bản sao lưu ${fmtDate(action.item.createdAt)} vào hệ thống hiện tại: bản ghi trùng sẽ bị ghi đè bằng bản trong sao lưu, dữ liệu mới hơn không bị xoá, tài khoản/quyền/cấu hình giữ nguyên.`
          : action?.type === 'purge-trash'
            ? `${action.item.total} bản ghi sẽ bị xoá vĩnh viễn và không thể khôi phục nữa.`
            : `Chèn lại ${action?.item.total} bản ghi đã xoá vào hệ thống. Bản ghi đang tồn tại sẽ được giữ nguyên.`}
        confirmLabel={action?.type === 'purge-trash' ? 'Xoá vĩnh viễn' : 'Khôi phục'}
        danger={action?.type !== 'restore-trash'}
        busy={Boolean(busy)}
        confirmDisabled={Boolean(phraseNeeded) && phrase.trim() !== phraseNeeded}
        onConfirm={confirmAction}
        onClose={() => { if (!busy) { setAction(null); setPhrase('') } }}>
        {phraseNeeded && (
          <label className="edu-block edu-mb-4">
            <span className={label}>Gõ đúng <b className="edu-text-red-600">{phraseNeeded}</b> để xác nhận</span>
            <Input value={phrase} onChange={setPhrase} placeholder={phraseNeeded} autoComplete="off" />
          </label>
        )}
      </ConfirmModal>
    </div>
  )
}

export default function DangerSection({ isAdmin, tools }) {
  const { backupBusy, dangerScope, setDangerScope, dangerText, setDangerText, dangerBusy, downloadBackup, runDangerDelete, trashRefresh } = tools
  return (
    <>
      <Card id="sec-danger" className="edu-scroll-mt-24 edu-border-l-4 edu-border-l-red-400" title="Vùng nguy hiểm" icon={TriangleAlert}
        hint="Sao lưu trước khi xoá. Mọi thao tác ở đây chỉ tài khoản admin thực hiện được, phải gõ đúng cụm xác nhận và đều ghi nhật ký. Dữ liệu xoá theo phạm vi vào thùng rác trước, khôi phục được trong thời gian lưu giữ.">
        {!isAdmin ? (
          <p className="edu-text-sm edu-text-8a7c63">Chỉ tài khoản <b>admin</b> mới sao lưu hoặc xoá dữ liệu tại đây.</p>
        ) : (
          <div className="edu-space-y-4">
            <DataQualityPanel />
            <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-3 edu-rounded-xl edu-border edu-border-teal-25 edu-bg-teal-5 edu-p-3">
              <div className="edu-min-w-0-179d12">
                <div className="edu-text-sm edu-font-semibold edu-text-ink">Sao lưu toàn bộ dữ liệu</div>
                <p className="edu-text-11px edu-text-8a7c63 edu-leading-snug">Tải file JSON gồm mọi collection dữ liệu. Không gồm mật khẩu, phiên đăng nhập, token hay khóa bí mật.</p>
              </div>
              <PrimaryButton onClick={downloadBackup} disabled={backupBusy || dangerBusy} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg edu-shrink-0">
                {backupBusy ? <Loader2 className="edu-w-4 edu-h-4 edu-mr-1-5 edu-animate-spin" /> : <Download className="edu-w-4 edu-h-4 edu-mr-1-5" />}
                {backupBusy ? 'Đang sao lưu…' : 'Tải bản sao lưu'}
              </PrimaryButton>
            </div>
            <BackupTrashPanels key={trashRefresh || 0} />
            <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3">
              {DANGER_SCOPES.map((scope) => (
                <div key={scope.id} className="edu-rounded-xl edu-border edu-border-red-200 edu-bg-red-50-40 edu-p-3 edu-flex edu-flex-col edu-gap-2">
                  <div className="edu-text-sm edu-font-semibold edu-text-red-700">{scope.title}</div>
                  <p className="edu-text-11px edu-text-8a7c63 edu-leading-snug edu-flex-1">{scope.desc}</p>
                  <button onClick={() => { setDangerScope(scope); setDangerText('') }} disabled={dangerBusy || backupBusy}
                    className="edu-self-start edu-px-3 edu-py-1-5 edu-rounded-lg edu-border-2 edu-border-red-300 edu-text-red-600 edu-text-xs edu-font-semibold edu-hover-bg-red-50 edu-disabled-opacity-40 edu-transition">
                    <Trash2 className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />{scope.title}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
      <ConfirmModal open={Boolean(dangerScope)} title={dangerScope?.title || ''}
        message={dangerScope ? `${dangerScope.desc} Bản ghi đã xoá vào thùng rác và khôi phục được trong thời gian lưu giữ${dangerScope.id === 'templates' || dangerScope.id === 'all' ? ', nhưng file HTML/ảnh template trên kho lưu trữ bị xoá thật' : ''}. Hãy tạo bản sao lưu trước nếu còn cần dữ liệu.` : ''}
        confirmLabel={dangerScope?.title || 'Xóa'} danger busy={dangerBusy}
        confirmDisabled={!dangerScope || dangerText.trim() !== dangerScope.phrase}
        onConfirm={runDangerDelete}
        onClose={() => { if (!dangerBusy) { setDangerScope(null); setDangerText('') } }}>
        {dangerScope && (
          <label className="edu-block edu-mb-4">
            <span className={label}>Gõ đúng <b className="edu-text-red-600">{dangerScope.phrase}</b> để xác nhận</span>
            <Input value={dangerText} onChange={setDangerText} placeholder={dangerScope.phrase} autoComplete="off" />
          </label>
        )}
      </ConfirmModal>
    </>
  )
}

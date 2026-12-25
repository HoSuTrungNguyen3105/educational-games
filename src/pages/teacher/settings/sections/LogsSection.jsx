import { History, RefreshCw, Search, Loader2 } from 'lucide-react'
import { getRoleLabel } from '../../../../config/roles.js'
import { PrimaryButton, GhostButton, Input, Select, EmptyState } from '../../../../components/ui'
import { fmtTime, actionLabel } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function LogsSection({ activity }) {
  const { logs, logLoading, logPage, logKeyword, setLogKeyword, logAction, setLogAction, logFrom, setLogFrom, logTo, setLogTo, logActionOptions, loadLogs } = activity
  return (
    <Card id="sec-logs" className="scroll-mt-24" title="Nhật ký hoạt động" icon={History}
      hint="Các thao tác: đăng nhập/đăng xuất, tạo–sửa–xóa game, người dùng, vai trò, quyền, cấu hình. Không ghi mật khẩu hay token."
      actions={
        <GhostButton onClick={() => loadLogs(1)} className="!px-3 !py-1.5 text-xs rounded-lg">
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${logLoading ? 'animate-spin' : ''}`} />Làm mới
        </GhostButton>
      }>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2 mb-3">
        <Input value={logKeyword} placeholder="Tìm tên, đối tượng…" onChange={(v) => setLogKeyword(v)} />
        <Select value={logAction} onChange={setLogAction} options={logActionOptions} />
        <Input type="date" value={logFrom} onChange={(v) => setLogFrom(v)} />
        <Input type="date" value={logTo} onChange={(v) => setLogTo(v)} />
        <PrimaryButton onClick={() => loadLogs(1)} disabled={logLoading} className="!px-4 !py-2 text-sm rounded-lg">
          <Search className="w-4 h-4 mr-1.5" />Tìm
        </PrimaryButton>
      </div>

      {logLoading && !logs ? (
        <p className="text-sm text-[#8A7C63] flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Đang đọc nhật ký…</p>
      ) : !logs?.data?.items?.length ? (
        <EmptyState icon={<History />} title="Chưa có nhật ký phù hợp"
          subtitle="Thao tác của quản trị sẽ xuất hiện ở đây ngay sau khi thực hiện. Đổi bộ lọc hoặc bấm Làm mới." />
      ) : (
        <>
          <ul className="divide-y divide-ink/10">
            {logs.data.items.map((r) => (
              <li key={r.id} className="py-2 flex items-start gap-3">
                <span className="mt-0.5 shrink-0"><Pill state={r.result === 'fail' ? 'error' : 'ok'}>{r.result === 'fail' ? 'Thất bại' : 'Thành công'}</Pill></span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-ink">{actionLabel(r.action)}
                    {r.target && <span className="text-[#8A7C63]"> · {r.target}</span>}
                  </div>
                  <div className="text-[11px] text-[#8A7C63] truncate">
                    {r.actorName}{r.actorRole ? ` (${getRoleLabel(r.actorRole)})` : ''}{r.message ? ` — ${r.message}` : ''}
                  </div>
                </div>
                <span className="text-[11px] text-[#B7A987] shrink-0 font-mono">{fmtTime(r.at)}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3 mt-3 text-xs">
            <span className="text-[#8A7C63]">
              {logs.pagination?.total ?? logs.data.total} bản ghi · trang {logs.data.page}/{logs.data.totalPages}
            </span>
            <div className="flex gap-2">
              <GhostButton disabled={logPage <= 1 || logLoading} onClick={() => loadLogs(logPage - 1)}
                className="!px-3 !py-1.5 text-xs rounded-lg">Trước</GhostButton>
              <GhostButton disabled={logPage >= (logs.data.totalPages || 1) || logLoading} onClick={() => loadLogs(logPage + 1)}
                className="!px-3 !py-1.5 text-xs rounded-lg">Sau</GhostButton>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}

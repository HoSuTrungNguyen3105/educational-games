import { History, RefreshCw, Search, Loader2 } from 'lucide-react'
import { getRoleLabel } from '../../../../config/roles.js'
import { PrimaryButton, GhostButton, Input, Select, EmptyState } from '../../../../components/ui'
import { fmtTime, actionLabel } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function LogsSection({ activity }) {
  const { logs, logLoading, logPage, logKeyword, setLogKeyword, logAction, setLogAction, logFrom, setLogFrom, logTo, setLogTo, logActionOptions, loadLogs } = activity
  return (
    <Card id="sec-logs" className="edu-scroll-mt-24" title="Nhật ký hoạt động" icon={History}
      hint="Các thao tác: đăng nhập/đăng xuất, tạo–sửa–xóa game, người dùng, vai trò, quyền, cấu hình. Không ghi mật khẩu hay token."
      actions={
        <GhostButton onClick={() => loadLogs(1)} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
          <RefreshCw className={`edu-w-3-5 edu-h-3-5 edu-mr-1 ${logLoading ? "edu-animate-spin" : ''}`} />Làm mới
        </GhostButton>
      }>
      <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-5 edu-gap-2 edu-mb-3">
        <Input value={logKeyword} placeholder="Tìm tên, đối tượng…" onChange={(v) => setLogKeyword(v)} />
        <Select value={logAction} onChange={setLogAction} options={logActionOptions} />
        <Input type="date" value={logFrom} onChange={(v) => setLogFrom(v)} />
        <Input type="date" value={logTo} onChange={(v) => setLogTo(v)} />
        <PrimaryButton onClick={() => loadLogs(1)} disabled={logLoading} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
          <Search className="edu-w-4 edu-h-4 edu-mr-1-5" />Tìm
        </PrimaryButton>
      </div>

      {logLoading && !logs ? (
        <p className="edu-text-sm edu-text-8a7c63 edu-flex edu-items-center edu-gap-2"><Loader2 className="edu-w-4 edu-h-4 edu-animate-spin" />Đang đọc nhật ký…</p>
      ) : !logs?.data?.items?.length ? (
        <EmptyState icon={<History />} title="Chưa có nhật ký phù hợp"
          subtitle="Thao tác của quản trị sẽ xuất hiện ở đây ngay sau khi thực hiện. Đổi bộ lọc hoặc bấm Làm mới." />
      ) : (
        <>
          <ul className="edu-divide-y edu-divide-ink-10">
            {logs.data.items.map((r) => (
              <li key={r.id} className="edu-py-2 edu-flex edu-items-start edu-gap-3">
                <span className="edu-mt-0-5-f8e47d edu-shrink-0"><Pill state={r.result === 'fail' ? 'error' : 'ok'}>{r.result === 'fail' ? 'Thất bại' : 'Thành công'}</Pill></span>
                <div className="edu-min-w-0-179d12 edu-flex-1">
                  <div className="edu-text-sm edu-text-ink">{actionLabel(r.action)}
                    {r.target && <span className="edu-text-8a7c63"> · {r.target}</span>}
                  </div>
                  <div className="edu-text-11px edu-text-8a7c63 edu-truncate">
                    {r.actorName}{r.actorRole ? ` (${getRoleLabel(r.actorRole)})` : ''}{r.message ? ` — ${r.message}` : ''}
                  </div>
                </div>
                <span className="edu-text-11px edu-text-b7a987 edu-shrink-0 edu-font-mono">{fmtTime(r.at)}</span>
              </li>
            ))}
          </ul>
          <div className="edu-flex edu-items-center edu-justify-between edu-gap-3 edu-mt-3 edu-text-xs">
            <span className="edu-text-8a7c63">
              {logs.pagination?.total ?? logs.data.total} bản ghi · trang {logs.data.page}/{logs.data.totalPages}
            </span>
            <div className="edu-flex edu-gap-2">
              <GhostButton disabled={logPage <= 1 || logLoading} onClick={() => loadLogs(logPage - 1)}
                className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">Trước</GhostButton>
              <GhostButton disabled={logPage >= (logs.data.totalPages || 1) || logLoading} onClick={() => loadLogs(logPage + 1)}
                className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">Sau</GhostButton>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}

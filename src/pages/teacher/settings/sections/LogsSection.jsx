import { History, RefreshCw, Search, Loader2 } from 'lucide-react'
import { Button, Input, Select, EmptyState } from "../../../../components/ui";
import { getRoleLabel } from '../../../../config/roles.js'
import { fmtTime, actionLabel } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function LogsSection({ activity }) {
  const { logs, logLoading, logPage, logKeyword, setLogKeyword, logAction, setLogAction, logFrom, setLogFrom, logTo, setLogTo, logActionOptions, loadLogs } = activity
  return (
    <Card id="sec-logs" className="logs-section__card" title="Nhật ký hoạt động" icon={History}
      hint="Các thao tác: đăng nhập/đăng xuất, tạo–sửa–xóa game, người dùng, vai trò, quyền, cấu hình. Không ghi mật khẩu hay token."
      actions={
        <Button variant="ghost" onClick={() => loadLogs(1)} className="logs-section__card--2">
          <RefreshCw className={`logs-section__card--3 ${logLoading ? "logs-section__card--4" : ''}`} />Làm mới
        </Button>
      }>
      <div className="logs-section__grid">
        <Input value={logKeyword} placeholder="Tìm tên, đối tượng…" onChange={(v) => setLogKeyword(v)} />
        <Select value={logAction} onChange={setLogAction} options={logActionOptions} />
        <Input type="date" value={logFrom} onChange={(v) => setLogFrom(v)} />
        <Input type="date" value={logTo} onChange={(v) => setLogTo(v)} />
        <Button variant="primary" onClick={() => loadLogs(1)} disabled={logLoading} className="logs-section__primary-button">
          <Search className="logs-section__search" />Tìm
        </Button>
      </div>

      {logLoading && !logs ? (
        <p className="logs-section__text admin-muted-text admin-flex-row"><Loader2 className="logs-section__loader2" />Đang đọc nhật ký…</p>
      ) : !logs?.data?.items?.length ? (
        <EmptyState icon={<History />} title="Chưa có nhật ký phù hợp"
          subtitle="Thao tác của quản trị sẽ xuất hiện ở đây ngay sau khi thực hiện. Đổi bộ lọc hoặc bấm Làm mới." />
      ) : (
        <>
          <ul className="logs-section__list">
            {logs.data.items.map((r) => (
              <li key={r.id} className="logs-section__list-item admin-flex-row">
                <span className="logs-section__text--2"><Pill state={r.result === 'fail' ? 'error' : 'ok'}>{r.result === 'fail' ? 'Thất bại' : 'Thành công'}</Pill></span>
                <div className="logs-section__block admin-flex-grow admin-min-width-zero">
                  <div className="logs-section__text--3">{actionLabel(r.action)}
                    {r.target && <span className="logs-section__text--4 admin-muted-text"> · {r.target}</span>}
                  </div>
                  <div className="logs-section__text--5 admin-muted-text">
                    {r.actorName}{r.actorRole ? ` (${getRoleLabel(r.actorRole)})` : ''}{r.message ? ` — ${r.message}` : ''}
                  </div>
                </div>
                <span className="logs-section__text--6 admin-muted-text">{fmtTime(r.at)}</span>
              </li>
            ))}
          </ul>
          <div className="logs-section__layout admin-flex-row">
            <span className="logs-section__text--4 admin-muted-text">
              {logs.pagination?.total ?? logs.data.total} bản ghi · trang {logs.data.page}/{logs.data.totalPages}
            </span>
            <div className="logs-section__layout--2 admin-flex-row">
              <Button variant="ghost" disabled={logPage <= 1 || logLoading} onClick={() => loadLogs(logPage - 1)}
                className="logs-section__ghost-button">Trước</Button>
              <Button variant="ghost" disabled={logPage >= (logs.data.totalPages || 1) || logLoading} onClick={() => loadLogs(logPage + 1)}
                className="logs-section__ghost-button">Sau</Button>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}

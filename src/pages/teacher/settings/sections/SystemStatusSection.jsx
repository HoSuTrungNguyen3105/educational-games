import { Activity, RefreshCw, XCircle } from 'lucide-react'
import { Button } from "../../../../components/ui";
import { fmtTime, stateOf } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function SystemStatusSection({ system }) {
  const { status, statusLoading, statusError, loadStatus } = system
  const st = status?.services || {}
  return (
    <Card id="sec-system" className="system-status-section__card" title="Tình trạng hệ thống" icon={Activity}
      hint="Kiểm tra qua Backend API. Secret key và chuỗi kết nối không bao giờ được gửi sang trình duyệt."
      actions={
        <Button variant="ghost" onClick={() => loadStatus(true)} className="system-status-section__card--2">
          <RefreshCw className={`system-status-section__card--3 ${statusLoading ? "system-status-section__card--4" : ''}`} />Kiểm tra ngay
        </Button>
      }>
      {statusError && (
        <p className="system-status-section__text admin-flex-row">
          <XCircle className="system-status-section__x-circle" />{statusError}
        </p>
      )}
      <div className="system-status-section__grid">
        {[
          { k: 'Backend API', s: st.api, extra: st.api ? `uptime ${Math.round((st.api.uptimeSec || 0) / 60)} phút · node ${st.api.nodeVersion}` : '' },
          { k: 'MongoDB', s: st.mongo, extra: st.mongo ? `${st.mongo.dbName} · ${st.mongo.collections} collection` : '' },
          { k: 'Supabase Storage', s: st.storage, extra: st.storage ? `${st.storage.bucket} · ${st.storage.objects ?? 0} file HTML` : '' },
          { k: 'Tải file HTML game', s: st.html, extra: st.html?.checked ? `${st.html.checked} file thử tải · ${st.html.latencyMs}ms` : '' },
          { k: 'Trợ lý AI', s: st.ai, extra: st.ai ? (st.ai.checked
            ? `${st.ai.model || 'chưa rõ model'} · ${st.ai.provider || 'không rõ nguồn'}${st.ai.enabled ? '' : ' · công tắc đang tắt'}`
            : 'chưa kiểm tra — công tắc đang tắt nên Backend không gọi sang máy chủ AI') : '' },
        ].map((row) => (
          <div key={row.k} className="system-status-section__panel admin-bg-surface">
            <div className="system-status-section__layout admin-flex-row">
              <span className="system-status-section__text--2">{row.k}</span>
              <Pill state={statusLoading && !st.api ? 'loading' : stateOf(row.s?.state)}>
                {statusLoading && !st.api ? 'Đang kiểm tra' : row.s?.label || 'Chưa kiểm tra'}
              </Pill>
            </div>
            <div className="system-status-section__text--3 admin-muted-text">
              {row.s?.error ? <span className="system-status-section__text--4">{row.s.error}</span> : row.extra || ''}
              {row.s?.latencyMs ? ` · ${row.s.latencyMs}ms` : ''}
            </div>
          </div>
        ))}
      </div>
      <p className="system-status-section__text--5 admin-muted-text">
        Lần kiểm tra gần nhất: {status ? fmtTime(status.checkedAt) : '—'}
        {status ? ` (tổng ${status.totalMs}ms)` : ''}. Kết quả giữ trong 10 giây để không dồn tải cho server.
      </p>
    </Card>
  )
}

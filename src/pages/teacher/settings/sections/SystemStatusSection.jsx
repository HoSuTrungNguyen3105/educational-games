import { Activity, RefreshCw, XCircle } from 'lucide-react'
import { GhostButton } from '../../../../components/ui'
import { fmtTime, stateOf } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function SystemStatusSection({ system }) {
  const { status, statusLoading, statusError, loadStatus } = system
  const st = status?.services || {}
  return (
    <Card id="sec-system" className="edu-scroll-mt-24" title="Tình trạng hệ thống" icon={Activity}
      hint="Kiểm tra qua Backend API. Secret key và chuỗi kết nối không bao giờ được gửi sang trình duyệt."
      actions={
        <GhostButton onClick={() => loadStatus(true)} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
          <RefreshCw className={`edu-w-3-5 edu-h-3-5 edu-mr-1 ${statusLoading ? "edu-animate-spin" : ''}`} />Kiểm tra ngay
        </GhostButton>
      }>
      {statusError && (
        <p className="edu-text-sm edu-text-ticket edu-mb-3 edu-flex edu-items-center edu-gap-1-5">
          <XCircle className="edu-w-4 edu-h-4" />{statusError}
        </p>
      )}
      <div className="edu-grid edu-sm-grid-cols-2 edu-gap-2">
        {[
          { k: 'Backend API', s: st.api, extra: st.api ? `uptime ${Math.round((st.api.uptimeSec || 0) / 60)} phút · node ${st.api.nodeVersion}` : '' },
          { k: 'MongoDB', s: st.mongo, extra: st.mongo ? `${st.mongo.dbName} · ${st.mongo.collections} collection` : '' },
          { k: 'Supabase Storage', s: st.storage, extra: st.storage ? `${st.storage.bucket} · ${st.storage.objects ?? 0} file HTML` : '' },
          { k: 'Tải file HTML game', s: st.html, extra: st.html?.checked ? `${st.html.checked} file thử tải · ${st.html.latencyMs}ms` : '' },
          { k: 'Trợ lý AI', s: st.ai, extra: st.ai ? (st.ai.checked
            ? `${st.ai.model || 'chưa rõ model'} · ${st.ai.provider || 'không rõ nguồn'}${st.ai.enabled ? '' : ' · công tắc đang tắt'}`
            : 'chưa kiểm tra — công tắc đang tắt nên Backend không gọi sang máy chủ AI') : '' },
        ].map((row) => (
          <div key={row.k} className="edu-rounded-lg edu-border edu-border-ink-10 edu-bg-white-60 edu-px-3 edu-py-2-5">
            <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
              <span className="edu-text-sm edu-text-ink">{row.k}</span>
              <Pill state={statusLoading && !st.api ? 'loading' : stateOf(row.s?.state)}>
                {statusLoading && !st.api ? 'Đang kiểm tra' : row.s?.label || 'Chưa kiểm tra'}
              </Pill>
            </div>
            <div className="edu-text-11px edu-text-8a7c63 edu-mt-1-cc2c9a edu-leading-snug">
              {row.s?.error ? <span className="edu-text-ticket">{row.s.error}</span> : row.extra || ''}
              {row.s?.latencyMs ? ` · ${row.s.latencyMs}ms` : ''}
            </div>
          </div>
        ))}
      </div>
      <p className="edu-text-11px edu-text-b7a987 edu-mt-2-5">
        Lần kiểm tra gần nhất: {status ? fmtTime(status.checkedAt) : '—'}
        {status ? ` (tổng ${status.totalMs}ms)` : ''}. Kết quả giữ trong 10 giây để không dồn tải cho server.
      </p>
    </Card>
  )
}

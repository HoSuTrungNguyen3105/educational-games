import { Activity, RefreshCw, XCircle } from 'lucide-react'
import { GhostButton } from '../../../../components/ui'
import { fmtTime, stateOf } from '../utils.js'
import { Card, Pill } from '../components.jsx'

export default function SystemStatusSection({ system }) {
  const { status, statusLoading, statusError, loadStatus } = system
  const st = status?.services || {}
  return (
    <Card id="sec-system" className="scroll-mt-24" title="Tình trạng hệ thống" icon={Activity}
      hint="Kiểm tra qua Backend API. Secret key và chuỗi kết nối không bao giờ được gửi sang trình duyệt."
      actions={
        <GhostButton onClick={() => loadStatus(true)} className="!px-3 !py-1.5 text-xs rounded-lg">
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${statusLoading ? 'animate-spin' : ''}`} />Kiểm tra ngay
        </GhostButton>
      }>
      {statusError && (
        <p className="text-sm text-ticket mb-3 flex items-center gap-1.5">
          <XCircle className="w-4 h-4" />{statusError}
        </p>
      )}
      <div className="grid sm:grid-cols-2 gap-2">
        {[
          { k: 'Backend API', s: st.api, extra: st.api ? `uptime ${Math.round((st.api.uptimeSec || 0) / 60)} phút · node ${st.api.nodeVersion}` : '' },
          { k: 'MongoDB', s: st.mongo, extra: st.mongo ? `${st.mongo.dbName} · ${st.mongo.collections} collection` : '' },
          { k: 'Supabase Storage', s: st.storage, extra: st.storage ? `${st.storage.bucket} · ${st.storage.objects ?? 0} file HTML` : '' },
          { k: 'Tải file HTML game', s: st.html, extra: st.html?.checked ? `${st.html.checked} file thử tải · ${st.html.latencyMs}ms` : '' },
          { k: 'Trợ lý AI', s: st.ai, extra: st.ai ? (st.ai.checked
            ? `${st.ai.model || 'chưa rõ model'} · ${st.ai.provider || 'không rõ nguồn'}${st.ai.enabled ? '' : ' · công tắc đang tắt'}`
            : 'chưa kiểm tra — công tắc đang tắt nên Backend không gọi sang máy chủ AI') : '' },
        ].map((row) => (
          <div key={row.k} className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-ink">{row.k}</span>
              <Pill state={statusLoading && !st.api ? 'loading' : stateOf(row.s?.state)}>
                {statusLoading && !st.api ? 'Đang kiểm tra' : row.s?.label || 'Chưa kiểm tra'}
              </Pill>
            </div>
            <div className="text-[11px] text-[#8A7C63] mt-1 leading-snug">
              {row.s?.error ? <span className="text-ticket">{row.s.error}</span> : row.extra || ''}
              {row.s?.latencyMs ? ` · ${row.s.latencyMs}ms` : ''}
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#B7A987] mt-2.5">
        Lần kiểm tra gần nhất: {status ? fmtTime(status.checkedAt) : '—'}
        {status ? ` (tổng ${status.totalMs}ms)` : ''}. Kết quả giữ trong 10 giây để không dồn tải cho server.
      </p>
    </Card>
  )
}

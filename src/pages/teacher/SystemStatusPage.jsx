import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
import { ManagementHeader, GhostButton, Loader, ErrorState } from '../../components/ui'
import { formatDateTimeVN } from "../../lib/formatVi.js";
import { hasUserPermission } from '../../config/roles.js'
import SystemMonitoringSection from './SystemMonitoringSection.jsx'

const STATE_STYLE = {
  ok: "edu-bg-emerald-100 edu-text-emerald-700",
  warn: "edu-bg-amber-100 edu-text-amber-700",
  error: "edu-bg-rose-100 edu-text-rose-700",
  off: "edu-bg-slate-100 edu-text-slate-500",
  unknown: "edu-bg-slate-100 edu-text-slate-500",
}
const fmtUptime = (sec) => {
  if (sec == null) return '—'
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return [d && `${d} ngày`, h && `${h} giờ`, `${m} phút`].filter(Boolean).join(' ')
}

/**
 * Trang admin "Trạng thái hệ thống": một màn hình xem sức khoẻ toàn hệ
 * (API/DB/lưu trữ/AI/mail), bản commit đang chạy, số liệu tổng quan và
 * lỗi client 24 giờ. Dữ liệu từ GET /api/system/status (đã có sẵn,
 * bổ sung counts/clientErrors24h/mailConfigured/commit).
 */
export default function SystemStatusPage({ user, showToast }) {
  const canEditMonitoring = hasUserPermission(user, 'settings.edit')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (force = false) => {
    setLoading(true)
    try {
      const r = await apiFetch(`/api/system/status${force ? '?refresh=1' : ''}`, { _noCache: true })
      setData(r)
      setError('')
    } catch (e) {
      setError(e.message || 'Không tải được trạng thái hệ thống')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (!data && !error) return <Loader label="Đang kiểm tra hệ thống..." />
  if (error && !data) return <ErrorState title="Không tải được trạng thái" subtitle={error} onRetry={() => load(true)} />

  const s = data?.services || {}
  const cards = [
    { key: 'api', title: 'Máy chủ API', svc: s.api, lines: [
      ['Thời gian chạy', fmtUptime(s.api?.uptimeSec)],
      ['Bản commit', s.api?.commit ? String(s.api.commit).slice(0, 7) : '—'],
      ['Node', s.api?.nodeVersion || '—'],
      ['Môi trường', s.api?.env || '—'],
    ] },
    { key: 'mongo', title: 'Cơ sở dữ liệu', svc: s.mongo, lines: [
      ['Độ trễ ping', s.mongo?.latencyMs != null ? `${s.mongo.latencyMs} ms` : '—'],
      ['Số collection', s.mongo?.collections ?? '—'],
    ] },
    { key: 'storage', title: 'Lưu trữ ảnh/file', svc: s.storage, lines: [
      ['Nhà cung cấp', s.storage?.providerLabel || s.storage?.provider || '—'],
      ['Độ trễ', s.storage?.latencyMs ? `${s.storage.latencyMs} ms` : '—'],
    ] },
    { key: 'html', title: 'Tải HTML game', svc: s.html, lines: [
      ['Đã kiểm tra', s.html?.checked ?? 0],
      ['Độ trễ chậm nhất', s.html?.latencyMs ? `${s.html.latencyMs} ms` : '—'],
    ] },
    { key: 'ai', title: 'Trợ lý AI', svc: s.ai, lines: [
      ['Nhà cung cấp', s.ai?.provider || '—'],
      ['Model', s.ai?.model || '—'],
    ] },
    { key: 'mail', title: 'Gửi email', svc: { state: data?.mailConfigured ? 'ok' : 'off', label: data?.mailConfigured ? 'Đã cấu hình' : 'Chưa cấu hình' }, lines: [
      ['Quên mật khẩu / báo cáo tuần', data?.mailConfigured ? 'Gửi được' : 'Chưa gửi được (thiếu EMAIL_USER/EMAIL_PASS)'],
    ] },
  ]

  return (
    <div>
      <ManagementHeader
        title="Trạng thái hệ thống"
        subtitle={data?.checkedAt ? `Kiểm tra lúc ${formatDateTimeVN(data.checkedAt)}` : ''}
      />
      <div className="edu-mb-4 edu-grid edu-grid-cols-2 edu-gap-3 edu-lg-grid-cols-4">
        {[
          ['Người dùng', data?.counts?.users],
          ['Game', data?.counts?.games],
          ['Bài học', data?.counts?.lessons],
          ['Lỗi client 24 giờ', data?.clientErrors24h],
        ].map(([label, value]) => (
          <div key={label} className="note-card edu-p-4 edu-text-center">
            <div className="edu-font-display edu-text-2xl edu-text-ink">{value ?? '—'}</div>
            <div className="edu-text-xs edu-font-bold edu-uppercase edu-tracking-wide edu-text-ink-50">{label}</div>
          </div>
        ))}
      </div>
      <div className="edu-grid edu-gap-3 edu-md-grid-cols-2 edu-xl-grid-cols-3">
        {cards.map(({ key, title, svc, lines }) => (
          <section key={key} className="note-card edu-p-4">
            <div className="edu-mb-2 edu-flex edu-items-center edu-justify-between edu-gap-2">
              <h3 className="edu-font-display edu-text-sm edu-text-ink">{title}</h3>
              <span className={`edu-rounded-full edu-px-2-5 edu-py-1 edu-text-11px edu-font-extrabold ${STATE_STYLE[svc?.state] || STATE_STYLE.unknown}`}>
                {svc?.label || 'Chưa rõ'}
              </span>
            </div>
            <dl className="edu-space-y-1 edu-text-sm">
              {lines.map(([k, v]) => (
                <div key={k} className="edu-flex edu-justify-between edu-gap-3">
                  <dt className="edu-text-ink-50">{k}</dt>
                  <dd className="edu-text-right edu-font-semibold edu-text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {(svc?.error || svc?.detail) && (
              <p className="edu-mt-2-2c9310 edu-text-xs edu-text-ink-50">{svc.error || svc.detail}</p>
            )}
          </section>
        ))}
      </div>
      <div className="edu-mt-4">
        <GhostButton onClick={() => load(true)} disabled={loading}>
          <RefreshCw className="edu-w-4 edu-h-4" /> {loading ? 'Đang kiểm tra…' : 'Kiểm tra lại ngay'}
        </GhostButton>
      </div>
      <SystemMonitoringSection canEdit={canEditMonitoring} showToast={showToast} />
    </div>
  )
}

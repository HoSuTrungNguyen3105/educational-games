import { useCallback, useEffect, useState } from 'react'
import { Button, ManagementHeader, Loader, ErrorState } from "../../components/ui";
import { RefreshCw } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
import { formatDateTimeVN } from "../../lib/formatVi.js";
import { hasUserPermission } from '../../config/roles.js'
import SystemMonitoringSection from './SystemMonitoringSection.jsx'

const STATE_STYLE = {
  ok: "system-status__ok admin-bg-surface admin-accent-surface",
  warn: "system-status__warn admin-bg-surface admin-accent-surface",
  error: "system-status__error admin-bg-surface admin-accent-surface",
  off: "system-status__off admin-bg-surface",
  unknown: "system-status__unknown admin-bg-surface",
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
      <div className="system-status__grid">
        {[
          ['Người dùng', data?.counts?.users],
          ['Game', data?.counts?.games],
          ['Bài học', data?.counts?.lessons],
          ['Lỗi client 24 giờ', data?.clientErrors24h],
        ].map(([label, value]) => (
          <div key={label} className="system-status__text note-card">
            <div className="system-status__text--2">{value ?? '—'}</div>
            <div className="system-status__text--3 admin-muted-text">{label}</div>
          </div>
        ))}
      </div>
      <div className="system-status__grid--2">
        {cards.map(({ key, title, svc, lines }) => (
          <section key={key} className="system-status__section note-card">
            <div className="system-status__layout admin-flex-row">
              <h3 className="system-status__subsection-title">{title}</h3>
              <span className={`system-status__text--4 admin-pill ${STATE_STYLE[svc?.state] || STATE_STYLE.unknown}`}>
                {svc?.label || 'Chưa rõ'}
              </span>
            </div>
            <dl className="system-status__text--5">
              {lines.map(([k, v]) => (
                <div key={k} className="system-status__layout--2 admin-flex-row">
                  <dt className="system-status__text--6 admin-muted-text">{k}</dt>
                  <dd className="system-status__text--7">{v}</dd>
                </div>
              ))}
            </dl>
            {(svc?.error || svc?.detail) && (
              <p className="system-status__text--8 admin-muted-text">{svc.error || svc.detail}</p>
            )}
          </section>
        ))}
      </div>
      <div className="system-status__block">
        <Button variant="ghost" onClick={() => load(true)} disabled={loading}>
          <RefreshCw className="system-status__refresh-cw" /> {loading ? 'Đang kiểm tra…' : 'Kiểm tra lại ngay'}
        </Button>
      </div>
      <SystemMonitoringSection canEdit={canEditMonitoring} showToast={showToast} />
    </div>
  )
}

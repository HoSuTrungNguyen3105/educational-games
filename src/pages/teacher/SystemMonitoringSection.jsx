import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input } from "../../components/ui";
import { TriangleAlert } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
/**
 * Khu "Lịch sử & cảnh báo ngưỡng" của trang Giám sát hệ thống (mục 16).
 * Dữ liệu thật từ GET /api/system/monitoring (settings.view): mẫu lấy định
 * kỳ phía server (độ trễ API/DB, bộ nhớ, lỗi), cảnh báo khi vượt ngưỡng và
 * form sửa ngưỡng (settings.edit — thiếu quyền thì form chỉ đọc, server
 * vẫn chốt lại). Biểu đồ vẽ bằng SVG thuần, không thêm thư viện.
 */

const RANGES = [
  { hours: 6, label: '6 giờ' },
  { hours: 24, label: '24 giờ' },
  { hours: 24 * 7, label: '7 ngày' },
]

const CHART_METRICS = [
  { key: 'apiP95Ms', label: 'Độ trễ API p95', unit: 'ms', thresholdKey: 'apiLatencyMs', color: '#2563eb' },
  { key: 'dbLatencyMs', label: 'Độ trễ DB', unit: 'ms', thresholdKey: 'dbLatencyMs', color: '#059669' },
  { key: 'heapUsedPct', label: 'Bộ nhớ heap', unit: '%', thresholdKey: 'heapUsedPct', color: '#d97706' },
  { key: 'errors', label: 'Lỗi / chu kỳ', unit: 'lỗi', thresholdKey: 'errorCountPerInterval', color: '#e11d48' },
]

const THRESHOLD_FIELDS = [
  { key: 'intervalSec', label: 'Chu kỳ lấy mẫu (giây)', min: 30, max: 3600 },
  { key: 'apiLatencyMs', label: 'Ngưỡng độ trễ API p95 (ms)', min: 50, max: 60000 },
  { key: 'dbLatencyMs', label: 'Ngưỡng độ trễ DB (ms)', min: 20, max: 30000 },
  { key: 'heapUsedPct', label: 'Ngưỡng bộ nhớ heap (%)', min: 10, max: 99 },
  { key: 'errorCountPerInterval', label: 'Ngưỡng lỗi / chu kỳ', min: 1, max: 10000 },
  { key: 'retentionDays', label: 'Giữ lịch sử (ngày)', min: 1, max: 30 },
  { key: 'cooldownMin', label: 'Cooldown chống spam cảnh báo (phút)', min: 0, max: 1440 },
]

const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN') : '—')
const fmtNum = (v, unit = '') => (v == null ? '—' : `${Math.round(v * 10) / 10}${unit ? ` ${unit}` : ''}`)

/** Biểu đồ đường SVG thuần: một chỉ số + đường ngưỡng đứt nét. */
function MetricChart({ history, metric, threshold }) {
  const points = useMemo(
    () =>
      (history || [])
        .map((s) => ({
          at: s.at,
          value:
            metric.key === 'errors'
              ? (s.serverErrorCount ?? 0) + (s.clientErrorCount ?? 0)
              : s[metric.key],
        }))
        .filter((p) => p.value != null && Number.isFinite(p.value)),
    [history, metric],
  )

  if (points.length < 2) {
    return (
      <p className="system-monitoring-section__text admin-muted-text">
        Chưa đủ mẫu để vẽ biểu đồ — máy chủ lấy mẫu định kỳ, quay lại sau ít phút.
      </p>
    )
  }

  const W = 720
  const H = 180
  const PAD = 8
  const maxValue = Math.max(...points.map((p) => p.value), threshold || 0) * 1.15 || 1
  const x = (i) => PAD + (i / (points.length - 1)) * (W - PAD * 2)
  const y = (v) => H - PAD - (v / maxValue) * (H - PAD * 2)
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const peak = Math.max(...points.map((p) => p.value))

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="system-monitoring-section__icon" role="img" aria-label={`Biểu đồ ${metric.label}`}>
        {threshold != null && (
          <>
            <line
              x1={PAD} x2={W - PAD} y1={y(threshold)} y2={y(threshold)}
              stroke="#e11d48" strokeWidth="1.5" strokeDasharray="6 4"
            />
            <text x={W - PAD} y={Math.max(12, y(threshold) - 4)} textAnchor="end" fontSize="12" fill="#e11d48">
              Ngưỡng {threshold} {metric.unit}
            </text>
          </>
        )}
        <polyline points={line} fill="none" stroke={metric.color} strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <div className="system-monitoring-section__layout admin-muted-text admin-flex-row">
        <span>{fmtTime(points[0].at)}</span>
        <span>
          Đỉnh {fmtNum(peak, metric.unit)} · {points.length} điểm
        </span>
        <span>{fmtTime(points[points.length - 1].at)}</span>
      </div>
    </div>
  )
}

export default function SystemMonitoringSection({ canEdit, showToast }) {
  const [hours, setHours] = useState(24)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [metricKey, setMetricKey] = useState('apiP95Ms')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [sampling, setSampling] = useState(false)

  const load = useCallback(async (rangeHours) => {
    try {
      const r = await apiFetch(`/api/system/monitoring?hours=${rangeHours}`, { _noCache: true })
      setData(r)
      setForm((prev) => prev ?? { ...r.thresholds })
      setError('')
    } catch (e) {
      setError(e.message || 'Không tải được dữ liệu giám sát')
    }
  }, [])

  useEffect(() => { load(hours) }, [load, hours])

  const metric = CHART_METRICS.find((m) => m.key === metricKey) || CHART_METRICS[0]
  const thresholds = data?.thresholds || {}
  const latest = data?.latest
  const openAlerts = (data?.alerts || []).filter((a) => a.state === 'open')
  const recentSamples = useMemo(() => [...(data?.history || [])].reverse().slice(0, 20), [data])

  const saveThresholds = async () => {
    if (!form) return
    setSaving(true)
    try {
      const r = await apiFetch('/api/system/monitoring/thresholds', {
        method: 'PUT',
        body: JSON.stringify(form),
      })
      setForm({ ...r.thresholds })
      showToast?.(r.changed?.length ? 'Đã lưu ngưỡng cảnh báo' : 'Không có thay đổi để lưu')
      await load(hours)
    } catch (e) {
      showToast?.(e.message || 'Không lưu được ngưỡng', 'error')
    } finally {
      setSaving(false)
    }
  }

  const sampleNow = async () => {
    setSampling(true)
    try {
      const r = await apiFetch('/api/system/monitoring/sample', { method: 'POST' })
      setData(r)
      showToast?.('Đã lấy một mẫu mới')
    } catch (e) {
      showToast?.(e.message || 'Không lấy được mẫu', 'error')
    } finally {
      setSampling(false)
    }
  }

  return (
    <section className="system-monitoring-section__section note-card">
      <div className="system-monitoring-section__layout--2 admin-flex-row">
        <h3 className="system-monitoring-section__subsection-title">Lịch sử &amp; cảnh báo ngưỡng</h3>
        <div className="system-monitoring-section__layout--3 admin-flex-row">
          {RANGES.map((r) => (
            <Button
              key={r.hours}
              type="button"
              onClick={() => setHours(r.hours)}
              className={`system-monitoring-section__button admin-pill ${
                hours === r.hours ? "system-monitoring-section__button--2 admin-ink-surface admin-bg-surface admin-accent-surface" : "system-monitoring-section__button--3 admin-muted-text admin-bg-surface"
              }`}
            >
              {r.label}
            </Button>
          ))}
          {canEdit && (
            <Button variant="ghost" onClick={sampleNow} disabled={sampling}>
              {sampling ? 'Đang lấy mẫu…' : 'Lấy mẫu ngay'}
            </Button>
          )}
        </div>
      </div>

      {error && <p className="system-monitoring-section__text--2">{error}</p>}
      {!data && !error && <p className="system-monitoring-section__text--3 admin-muted-text">Đang tải lịch sử giám sát…</p>}

      {data && (
        <>
          <p className="system-monitoring-section__text--4 admin-muted-text">
            {thresholds.enabled === false
              ? 'Lấy mẫu định kỳ đang TẮT trong ngưỡng cấu hình bên dưới.'
              : `Máy chủ lấy mẫu mỗi ${thresholds.intervalSec} giây, giữ lịch sử ${thresholds.retentionDays} ngày.`}
            {latest ? ` Mẫu mới nhất: ${fmtTime(latest.at)}.` : ' Chưa có mẫu nào.'}
          </p>

          {openAlerts.length > 0 && (
            <div className="system-monitoring-section__block">
              {openAlerts.map((a) => (
                <div key={a.id} className="system-monitoring-section__layout--4 admin-flex-row admin-bg-surface admin-accent-surface">
                  <TriangleAlert className="system-monitoring-section__triangle-alert" />
                  <span>
                    <strong>{a.label}:</strong> {a.message} · từ {fmtTime(a.startedAt)}
                    {a.reopenCount > 0 ? ` · đã mở lại ${a.reopenCount} lần` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="system-monitoring-section__layout--5 admin-flex-row">
            {CHART_METRICS.map((m) => (
              <Button
                key={m.key}
                type="button"
                onClick={() => setMetricKey(m.key)}
                className={`system-monitoring-section__button admin-pill ${
                  metricKey === m.key ? "system-monitoring-section__button--2 admin-ink-surface admin-bg-surface admin-accent-surface" : "system-monitoring-section__button--3 admin-muted-text admin-bg-surface"
                }`}
              >
                {m.label}
              </Button>
            ))}
          </div>
          <MetricChart history={data.history} metric={metric} threshold={thresholds[metric.thresholdKey]} />

          <div className="system-monitoring-section__grid">
            <div className="system-monitoring-section__block--2">
              <h4 className="system-monitoring-section__heading admin-muted-text">
                Mẫu gần nhất
              </h4>
              <table className="system-monitoring-section__table">
                <thead>
                  <tr className="system-monitoring-section__table-row admin-muted-text">
                    <th className="system-monitoring-section__header-cell">Thời gian</th>
                    <th className="system-monitoring-section__header-cell">API p95</th>
                    <th className="system-monitoring-section__header-cell">DB</th>
                    <th className="system-monitoring-section__header-cell">Heap</th>
                    <th className="system-monitoring-section__header-cell--2">Lỗi</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSamples.map((s, i) => (
                    <tr key={`${s.at}-${i}`} className="system-monitoring-section__table-row--2">
                      <td className="system-monitoring-section__cell">{fmtTime(s.at)}</td>
                      <td className="system-monitoring-section__cell--2">{fmtNum(s.apiP95Ms, 'ms')}</td>
                      <td className="system-monitoring-section__cell--2">{s.dbOk === false ? 'Mất kết nối' : fmtNum(s.dbLatencyMs, 'ms')}</td>
                      <td className="system-monitoring-section__cell--2">{fmtNum(s.heapUsedPct, '%')}</td>
                      <td className="system-monitoring-section__cell--3">{(s.serverErrorCount ?? 0) + (s.clientErrorCount ?? 0)}</td>
                    </tr>
                  ))}
                  {recentSamples.length === 0 && (
                    <tr><td colSpan={5} className="system-monitoring-section__cell--4 admin-muted-text">Chưa có mẫu trong khoảng thời gian này.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="system-monitoring-section__heading admin-muted-text">
                Cảnh báo gần đây
              </h4>
              <ul className="system-monitoring-section__list">
                {(data.alerts || []).slice(0, 10).map((a) => (
                  <li key={a.id} className="system-monitoring-section__list-item admin-bg-surface">
                    <span
                      className={`system-monitoring-section__text--5 admin-pill ${
                        a.state === 'open' ? "system-monitoring-section__text--6 admin-bg-surface admin-accent-surface" : "system-monitoring-section__text--7 admin-bg-surface admin-accent-surface"
                      }`}
                    >
                      {a.state === 'open' ? 'Đang mở' : 'Đã đóng'}
                    </span>
                    <strong>{a.label}</strong> — {a.message}
                    <div className="system-monitoring-section__text--8 admin-muted-text">
                      {fmtTime(a.startedAt)}
                      {a.resolvedAt ? ` → ${fmtTime(a.resolvedAt)}` : ''}
                      {a.peakValue != null ? ` · đỉnh ${fmtNum(a.peakValue, a.unit)}` : ''}
                    </div>
                  </li>
                ))}
                {(data.alerts || []).length === 0 && (
                  <li className="system-monitoring-section__list-item--2 admin-muted-text">Chưa có cảnh báo nào — hệ thống đang trong ngưỡng.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="system-monitoring-section__panel">
            <h4 className="system-monitoring-section__heading admin-muted-text">
              Ngưỡng cảnh báo {canEdit ? '' : '(chỉ đọc — cần quyền settings.edit để sửa)'}
            </h4>
            {form && (
              <>
                <label className="system-monitoring-section__label admin-flex-row">
                  <Input variant="plain" eventChange
                    type="checkbox"
                    checked={form.enabled !== false}
                    disabled={!canEdit}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  />
                  Bật lấy mẫu định kỳ &amp; cảnh báo
                </label>
                <div className="system-monitoring-section__grid--2">
                  {THRESHOLD_FIELDS.map((f) => (
                    <label key={f.key} className="system-monitoring-section__label--2 admin-muted-text">
                      {f.label}
                      <Input
                        type="number"
                        min={f.min}
                        max={f.max}
                        value={form[f.key] ?? ''}
                        disabled={!canEdit}
                        onChange={(v) => setForm({ ...form, [f.key]: v === '' ? '' : Number(v) })}
                        className="system-monitoring-section__input"
                      />
                    </label>
                  ))}
                </div>
                {canEdit && (
                  <div className="system-monitoring-section__block--3">
                    <Button variant="ghost" onClick={saveThresholds} disabled={saving}>
                      {saving ? 'Đang lưu…' : 'Lưu ngưỡng'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}

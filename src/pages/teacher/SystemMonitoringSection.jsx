import { useCallback, useEffect, useMemo, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
import { GhostButton, Input } from '../../components/ui'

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
      <p className="edu-py-8 edu-text-center edu-text-sm edu-text-ink-50">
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
      <svg viewBox={`0 0 ${W} ${H}`} className="edu-w-full" role="img" aria-label={`Biểu đồ ${metric.label}`}>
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
      <div className="edu-flex edu-justify-between edu-text-xs edu-text-ink-50">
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
    <section className="note-card edu-mt-4 edu-p-4">
      <div className="edu-mb-3 edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2">
        <h3 className="edu-font-display edu-text-sm edu-text-ink">Lịch sử &amp; cảnh báo ngưỡng</h3>
        <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
          {RANGES.map((r) => (
            <button
              key={r.hours}
              type="button"
              onClick={() => setHours(r.hours)}
              className={`edu-rounded-full edu-px-3 edu-py-1 edu-text-xs edu-font-extrabold ${
                hours === r.hours ? "edu-bg-ink edu-text-paper" : "edu-bg-slate-100 edu-text-ink-60"
              }`}
            >
              {r.label}
            </button>
          ))}
          {canEdit && (
            <GhostButton onClick={sampleNow} disabled={sampling}>
              {sampling ? 'Đang lấy mẫu…' : 'Lấy mẫu ngay'}
            </GhostButton>
          )}
        </div>
      </div>

      {error && <p className="edu-mb-3 edu-text-sm edu-font-semibold edu-text-rose-600">{error}</p>}
      {!data && !error && <p className="edu-py-6 edu-text-center edu-text-sm edu-text-ink-50">Đang tải lịch sử giám sát…</p>}

      {data && (
        <>
          <p className="edu-mb-3 edu-text-xs edu-text-ink-50">
            {thresholds.enabled === false
              ? 'Lấy mẫu định kỳ đang TẮT trong ngưỡng cấu hình bên dưới.'
              : `Máy chủ lấy mẫu mỗi ${thresholds.intervalSec} giây, giữ lịch sử ${thresholds.retentionDays} ngày.`}
            {latest ? ` Mẫu mới nhất: ${fmtTime(latest.at)}.` : ' Chưa có mẫu nào.'}
          </p>

          {openAlerts.length > 0 && (
            <div className="edu-mb-3 edu-space-y-2">
              {openAlerts.map((a) => (
                <div key={a.id} className="edu-flex edu-items-start edu-gap-2 edu-rounded-xl edu-bg-rose-50 edu-px-3 edu-py-2 edu-text-sm edu-text-rose-700">
                  <TriangleAlert className="edu-mt-0-5-f8e47d edu-h-4 edu-w-4 edu-shrink-0" />
                  <span>
                    <strong>{a.label}:</strong> {a.message} · từ {fmtTime(a.startedAt)}
                    {a.reopenCount > 0 ? ` · đã mở lại ${a.reopenCount} lần` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="edu-mb-2 edu-flex edu-flex-wrap edu-gap-2">
            {CHART_METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetricKey(m.key)}
                className={`edu-rounded-full edu-px-3 edu-py-1 edu-text-xs edu-font-extrabold ${
                  metricKey === m.key ? "edu-bg-ink edu-text-paper" : "edu-bg-slate-100 edu-text-ink-60"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <MetricChart history={data.history} metric={metric} threshold={thresholds[metric.thresholdKey]} />

          <div className="edu-mt-4 edu-grid edu-gap-4 edu-lg-grid-cols-2">
            <div className="edu-overflow-x-auto">
              <h4 className="edu-mb-2 edu-text-xs edu-font-extrabold edu-uppercase edu-tracking-wide edu-text-ink-50">
                Mẫu gần nhất
              </h4>
              <table className="edu-w-full edu-text-left edu-text-xs">
                <thead>
                  <tr className="edu-text-ink-50">
                    <th className="edu-py-1 edu-pr-2">Thời gian</th>
                    <th className="edu-py-1 edu-pr-2">API p95</th>
                    <th className="edu-py-1 edu-pr-2">DB</th>
                    <th className="edu-py-1 edu-pr-2">Heap</th>
                    <th className="edu-py-1">Lỗi</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSamples.map((s, i) => (
                    <tr key={`${s.at}-${i}`} className="edu-border-t edu-border-ink-5">
                      <td className="edu-py-1 edu-pr-2 edu-whitespace-nowrap">{fmtTime(s.at)}</td>
                      <td className="edu-py-1 edu-pr-2">{fmtNum(s.apiP95Ms, 'ms')}</td>
                      <td className="edu-py-1 edu-pr-2">{s.dbOk === false ? 'Mất kết nối' : fmtNum(s.dbLatencyMs, 'ms')}</td>
                      <td className="edu-py-1 edu-pr-2">{fmtNum(s.heapUsedPct, '%')}</td>
                      <td className="edu-py-1">{(s.serverErrorCount ?? 0) + (s.clientErrorCount ?? 0)}</td>
                    </tr>
                  ))}
                  {recentSamples.length === 0 && (
                    <tr><td colSpan={5} className="edu-py-2 edu-text-ink-50">Chưa có mẫu trong khoảng thời gian này.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="edu-mb-2 edu-text-xs edu-font-extrabold edu-uppercase edu-tracking-wide edu-text-ink-50">
                Cảnh báo gần đây
              </h4>
              <ul className="edu-space-y-2 edu-text-xs">
                {(data.alerts || []).slice(0, 10).map((a) => (
                  <li key={a.id} className="edu-rounded-xl edu-bg-slate-50 edu-px-3 edu-py-2">
                    <span
                      className={`edu-mr-2 edu-rounded-full edu-px-2 edu-py-0-5 edu-font-extrabold ${
                        a.state === 'open' ? "edu-bg-rose-100 edu-text-rose-700" : "edu-bg-emerald-100 edu-text-emerald-700"
                      }`}
                    >
                      {a.state === 'open' ? 'Đang mở' : 'Đã đóng'}
                    </span>
                    <strong>{a.label}</strong> — {a.message}
                    <div className="edu-mt-0-5-f8e47d edu-text-ink-50">
                      {fmtTime(a.startedAt)}
                      {a.resolvedAt ? ` → ${fmtTime(a.resolvedAt)}` : ''}
                      {a.peakValue != null ? ` · đỉnh ${fmtNum(a.peakValue, a.unit)}` : ''}
                    </div>
                  </li>
                ))}
                {(data.alerts || []).length === 0 && (
                  <li className="edu-text-ink-50">Chưa có cảnh báo nào — hệ thống đang trong ngưỡng.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="edu-mt-4 edu-border-t edu-border-ink-5 edu-pt-4">
            <h4 className="edu-mb-2 edu-text-xs edu-font-extrabold edu-uppercase edu-tracking-wide edu-text-ink-50">
              Ngưỡng cảnh báo {canEdit ? '' : '(chỉ đọc — cần quyền settings.edit để sửa)'}
            </h4>
            {form && (
              <>
                <label className="edu-mb-3 edu-flex edu-items-center edu-gap-2 edu-text-sm edu-font-semibold edu-text-ink">
                  <input
                    type="checkbox"
                    checked={form.enabled !== false}
                    disabled={!canEdit}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  />
                  Bật lấy mẫu định kỳ &amp; cảnh báo
                </label>
                <div className="edu-grid edu-gap-3 edu-sm-grid-cols-2 edu-lg-grid-cols-3">
                  {THRESHOLD_FIELDS.map((f) => (
                    <label key={f.key} className="edu-text-xs edu-font-bold edu-text-ink-60">
                      {f.label}
                      <Input
                        type="number"
                        min={f.min}
                        max={f.max}
                        value={form[f.key] ?? ''}
                        disabled={!canEdit}
                        onChange={(v) => setForm({ ...form, [f.key]: v === '' ? '' : Number(v) })}
                        className="edu-mt-1-cc2c9a"
                      />
                    </label>
                  ))}
                </div>
                {canEdit && (
                  <div className="edu-mt-3">
                    <GhostButton onClick={saveThresholds} disabled={saving}>
                      {saving ? 'Đang lưu…' : 'Lưu ngưỡng'}
                    </GhostButton>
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

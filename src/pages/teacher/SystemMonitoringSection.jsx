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
      <p className="py-8 text-center text-sm text-ink/50">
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
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Biểu đồ ${metric.label}`}>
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
      <div className="flex justify-between text-xs text-ink/50">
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
    <section className="note-card mt-4 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm text-ink">Lịch sử &amp; cảnh báo ngưỡng</h3>
        <div className="flex flex-wrap items-center gap-2">
          {RANGES.map((r) => (
            <button
              key={r.hours}
              type="button"
              onClick={() => setHours(r.hours)}
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                hours === r.hours ? 'bg-ink text-paper' : 'bg-slate-100 text-ink/60'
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

      {error && <p className="mb-3 text-sm font-semibold text-rose-600">{error}</p>}
      {!data && !error && <p className="py-6 text-center text-sm text-ink/50">Đang tải lịch sử giám sát…</p>}

      {data && (
        <>
          <p className="mb-3 text-xs text-ink/50">
            {thresholds.enabled === false
              ? 'Lấy mẫu định kỳ đang TẮT trong ngưỡng cấu hình bên dưới.'
              : `Máy chủ lấy mẫu mỗi ${thresholds.intervalSec} giây, giữ lịch sử ${thresholds.retentionDays} ngày.`}
            {latest ? ` Mẫu mới nhất: ${fmtTime(latest.at)}.` : ' Chưa có mẫu nào.'}
          </p>

          {openAlerts.length > 0 && (
            <div className="mb-3 space-y-2">
              {openAlerts.map((a) => (
                <div key={a.id} className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>{a.label}:</strong> {a.message} · từ {fmtTime(a.startedAt)}
                    {a.reopenCount > 0 ? ` · đã mở lại ${a.reopenCount} lần` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mb-2 flex flex-wrap gap-2">
            {CHART_METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetricKey(m.key)}
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                  metricKey === m.key ? 'bg-ink text-paper' : 'bg-slate-100 text-ink/60'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <MetricChart history={data.history} metric={metric} threshold={thresholds[metric.thresholdKey]} />

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto">
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-ink/50">
                Mẫu gần nhất
              </h4>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-ink/50">
                    <th className="py-1 pr-2">Thời gian</th>
                    <th className="py-1 pr-2">API p95</th>
                    <th className="py-1 pr-2">DB</th>
                    <th className="py-1 pr-2">Heap</th>
                    <th className="py-1">Lỗi</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSamples.map((s, i) => (
                    <tr key={`${s.at}-${i}`} className="border-t border-ink/5">
                      <td className="py-1 pr-2 whitespace-nowrap">{fmtTime(s.at)}</td>
                      <td className="py-1 pr-2">{fmtNum(s.apiP95Ms, 'ms')}</td>
                      <td className="py-1 pr-2">{s.dbOk === false ? 'Mất kết nối' : fmtNum(s.dbLatencyMs, 'ms')}</td>
                      <td className="py-1 pr-2">{fmtNum(s.heapUsedPct, '%')}</td>
                      <td className="py-1">{(s.serverErrorCount ?? 0) + (s.clientErrorCount ?? 0)}</td>
                    </tr>
                  ))}
                  {recentSamples.length === 0 && (
                    <tr><td colSpan={5} className="py-2 text-ink/50">Chưa có mẫu trong khoảng thời gian này.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-ink/50">
                Cảnh báo gần đây
              </h4>
              <ul className="space-y-2 text-xs">
                {(data.alerts || []).slice(0, 10).map((a) => (
                  <li key={a.id} className="rounded-xl bg-slate-50 px-3 py-2">
                    <span
                      className={`mr-2 rounded-full px-2 py-0.5 font-extrabold ${
                        a.state === 'open' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {a.state === 'open' ? 'Đang mở' : 'Đã đóng'}
                    </span>
                    <strong>{a.label}</strong> — {a.message}
                    <div className="mt-0.5 text-ink/50">
                      {fmtTime(a.startedAt)}
                      {a.resolvedAt ? ` → ${fmtTime(a.resolvedAt)}` : ''}
                      {a.peakValue != null ? ` · đỉnh ${fmtNum(a.peakValue, a.unit)}` : ''}
                    </div>
                  </li>
                ))}
                {(data.alerts || []).length === 0 && (
                  <li className="text-ink/50">Chưa có cảnh báo nào — hệ thống đang trong ngưỡng.</li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-4 border-t border-ink/5 pt-4">
            <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-ink/50">
              Ngưỡng cảnh báo {canEdit ? '' : '(chỉ đọc — cần quyền settings.edit để sửa)'}
            </h4>
            {form && (
              <>
                <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={form.enabled !== false}
                    disabled={!canEdit}
                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                  />
                  Bật lấy mẫu định kỳ &amp; cảnh báo
                </label>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {THRESHOLD_FIELDS.map((f) => (
                    <label key={f.key} className="text-xs font-bold text-ink/60">
                      {f.label}
                      <Input
                        type="number"
                        min={f.min}
                        max={f.max}
                        value={form[f.key] ?? ''}
                        disabled={!canEdit}
                        onChange={(v) => setForm({ ...form, [f.key]: v === '' ? '' : Number(v) })}
                        className="mt-1"
                      />
                    </label>
                  ))}
                </div>
                {canEdit && (
                  <div className="mt-3">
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

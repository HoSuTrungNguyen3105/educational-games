import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { apiFetch, classService, APP_BASE, getStoredSessionToken } from '../../services/api.js'
import {
  ManagementHeader, PrimaryButton, GhostButton, Loader, EmptyState, ErrorState,
} from '../../components/ui'

/**
 * Trang admin "Sổ điểm": chọn lớp → bảng học sinh × bài tập đã giao
 * (điểm % lần nộp cao nhất, chưa nộp = —, bài đích danh không giao
 * cho em đó = ·), điểm trung bình trên bài đã nộp, xuất CSV cho Excel
 * qua GET /api/gradebook/export.
 */
export default function GradebookPage({ showToast }) {
  const [classes, setClasses] = useState(null)
  const [classId, setClassId] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    classService.list()
      .then((list) => {
        const arr = Array.isArray(list) ? list : list?.classes || []
        setClasses(arr)
        if (arr.length) setClassId((prev) => prev || arr[0].id)
      })
      .catch((e) => { setClasses([]); setError(e.message || 'Không tải được danh sách lớp') })
  }, [])

  const load = useCallback(async () => {
    if (!classId) return
    setLoading(true)
    try {
      const r = await apiFetch(`/api/gradebook?classId=${encodeURIComponent(classId)}`, { _noCache: true })
      setData(r)
      setError('')
    } catch (e) {
      setData(null)
      setError(e.message || 'Không tải được sổ điểm')
    } finally {
      setLoading(false)
    }
  }, [classId])

  useEffect(() => { load() }, [load])

  const exportCsv = async () => {
    if (!classId || exporting) return
    setExporting(true)
    try {
      const token = getStoredSessionToken()
      const res = await fetch(`${APP_BASE}/api/gradebook/export?classId=${encodeURIComponent(classId)}`, {
        credentials: 'include',
        headers: token ? { 'x-bff-session': token } : {},
      })
      if (!res.ok) throw new Error(`Xuất file thất bại (${res.status})`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `so-diem-${data?.class?.code || data?.class?.name || classId}.csv`
      a.click()
      URL.revokeObjectURL(url)
      showToast?.('Đã xuất sổ điểm CSV — mở bằng Excel nhé')
    } catch (e) {
      showToast?.(e.message || 'Xuất file thất bại', 'error')
    } finally {
      setExporting(false)
    }
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!data?.rows) return []
    if (!q) return data.rows
    return data.rows.filter((r) =>
      r.student.name.toLowerCase().includes(q)
      || r.student.username.toLowerCase().includes(q)
      || (r.student.studentCode || '').toLowerCase().includes(q))
  }, [data, query])

  const scoreCls = (score) => (score == null
    ? 'text-ink/30'
    : score >= 80 ? 'font-extrabold text-emerald-600'
      : score >= 50 ? 'font-bold text-amber-600'
        : 'font-bold text-rose-500')

  return (
    <div>
      <ManagementHeader
        title="Sổ điểm"
        subtitle="Điểm từng bài tập đã giao theo lớp — ô điểm là lần nộp cao nhất, chưa nộp hiện —."
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select
          className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm font-bold text-ink outline-none focus:border-teal"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          aria-label="Chọn lớp"
        >
          {(classes || []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.code ? ` (${c.code})` : ''}{c.studentCount != null ? ` · ${c.studentCount} HS` : ''}
            </option>
          ))}
        </select>
        <input
          className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-teal"
          placeholder="Tìm học sinh…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="ml-auto flex gap-2">
          <GhostButton onClick={load} disabled={loading || !classId}>
            <RefreshCw className="w-4 h-4" /> Làm mới
          </GhostButton>
          <PrimaryButton onClick={exportCsv} disabled={exporting || !data}>
            <Download className="w-4 h-4" /> {exporting ? 'Đang xuất…' : 'Xuất Excel (CSV)'}
          </PrimaryButton>
        </span>
      </div>

      {classes === null || loading ? (
        <Loader label="Đang tải sổ điểm..." />
      ) : error ? (
        <ErrorState title="Không tải được sổ điểm" subtitle={error} onRetry={load} />
      ) : !data || data.rows.length === 0 ? (
        <EmptyState title="Lớp chưa có học sinh" subtitle="Chọn lớp khác hoặc thêm học sinh vào lớp trước nhé." />
      ) : data.assignments.length === 0 ? (
        <EmptyState title="Lớp chưa được giao bài tập nào" subtitle="Giao bài cho lớp ở trang Bài tập rồi quay lại xem sổ điểm." />
      ) : (
        <section className="note-card overflow-x-auto p-0">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-ink/[0.03] text-left">
                <th className="sticky left-0 z-10 bg-white px-3 py-2.5 font-extrabold text-ink">Học sinh</th>
                {data.assignments.map((a) => (
                  <th key={a.id} className="min-w-[110px] px-3 py-2.5 font-bold text-ink/70">
                    <span className="block leading-tight">{a.title}</span>
                    <span className="block text-[11px] font-semibold text-ink/40">
                      {[a.subject, a.isExam ? 'Kiểm tra' : null, a.targeted ? 'Đích danh' : null].filter(Boolean).join(' · ')}
                    </span>
                  </th>
                ))}
                <th className="px-3 py-2.5 font-extrabold text-ink">Đã nộp</th>
                <th className="px-3 py-2.5 font-extrabold text-ink">Trung bình</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student.id} className="border-b border-ink/5 hover:bg-ink/[0.02]">
                  <td className="sticky left-0 z-10 bg-white px-3 py-2">
                    <span className="block font-bold text-ink">{r.student.name}</span>
                    <span className="block text-[11px] text-ink/40">
                      {[r.student.studentCode, r.student.username].filter(Boolean).join(' · ')}
                    </span>
                  </td>
                  {r.cells.map((c) => (
                    <td key={c.assignmentId} className={`px-3 py-2 ${scoreCls(c.score)}`}
                      title={c.score != null ? `${c.attempts} lần nộp` : c.assigned ? 'Chưa nộp' : 'Không giao cho em này'}>
                      {c.score != null ? `${c.score}%` : c.assigned ? '—' : '·'}
                    </td>
                  ))}
                  <td className="px-3 py-2 font-semibold text-ink/70">{r.submittedCount}/{r.assignedCount}</td>
                  <td className={`px-3 py-2 ${scoreCls(r.average)}`}>
                    {r.average != null ? `${r.average}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="px-3 py-4 text-center text-sm text-ink/45">Không có học sinh nào khớp tìm kiếm.</p>
          )}
        </section>
      )}
    </div>
  )
}

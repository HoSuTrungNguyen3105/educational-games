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
    ? "edu-text-ink-30"
    : score >= 80 ? "edu-font-extrabold edu-text-emerald-600"
      : score >= 50 ? "edu-font-bold edu-text-amber-600"
        : "edu-font-bold edu-text-rose-500")

  return (
    <div>
      <ManagementHeader
        title="Sổ điểm"
        subtitle="Điểm từng bài tập đã giao theo lớp — ô điểm là lần nộp cao nhất, chưa nộp hiện —."
      />
      <div className="edu-mb-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <select
          className="edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-2 edu-text-sm edu-font-bold edu-text-ink edu-outline-none edu-focus-border-teal"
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
          className="edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-outline-none edu-focus-border-teal"
          placeholder="Tìm học sinh…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="edu-ml-auto edu-flex edu-gap-2">
          <GhostButton onClick={load} disabled={loading || !classId}>
            <RefreshCw className="edu-w-4 edu-h-4" /> Làm mới
          </GhostButton>
          <PrimaryButton onClick={exportCsv} disabled={exporting || !data}>
            <Download className="edu-w-4 edu-h-4" /> {exporting ? 'Đang xuất…' : 'Xuất Excel (CSV)'}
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
        <section className="note-card edu-overflow-x-auto edu-p-0">
          <table className="edu-min-w-full edu-text-sm">
            <thead>
              <tr className="edu-border-b edu-border-ink-10 edu-bg-ink-0-03 edu-text-left">
                <th className="edu-sticky edu-left-0 edu-z-10 edu-bg-white edu-px-3 edu-py-2-5 edu-font-extrabold edu-text-ink">Học sinh</th>
                {data.assignments.map((a) => (
                  <th key={a.id} className="edu-min-w-110px edu-px-3 edu-py-2-5 edu-font-bold edu-text-ink-70">
                    <span className="edu-block edu-leading-tight">{a.title}</span>
                    <span className="edu-block edu-text-11px edu-font-semibold edu-text-ink-40">
                      {[a.subject, a.isExam ? 'Kiểm tra' : null, a.targeted ? 'Đích danh' : null].filter(Boolean).join(' · ')}
                    </span>
                  </th>
                ))}
                <th className="edu-px-3 edu-py-2-5 edu-font-extrabold edu-text-ink">Đã nộp</th>
                <th className="edu-px-3 edu-py-2-5 edu-font-extrabold edu-text-ink">Trung bình</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student.id} className="edu-border-b edu-border-ink-5 edu-hover-bg-ink-0-02">
                  <td className="edu-sticky edu-left-0 edu-z-10 edu-bg-white edu-px-3 edu-py-2">
                    <span className="edu-block edu-font-bold edu-text-ink">{r.student.name}</span>
                    <span className="edu-block edu-text-11px edu-text-ink-40">
                      {[r.student.studentCode, r.student.username].filter(Boolean).join(' · ')}
                    </span>
                  </td>
                  {r.cells.map((c) => (
                    <td key={c.assignmentId} className={`edu-px-3 edu-py-2 ${scoreCls(c.score)}`}
                      title={c.score != null ? `${c.attempts} lần nộp` : c.assigned ? 'Chưa nộp' : 'Không giao cho em này'}>
                      {c.score != null ? `${c.score}%` : c.assigned ? '—' : '·'}
                    </td>
                  ))}
                  <td className="edu-px-3 edu-py-2 edu-font-semibold edu-text-ink-70">{r.submittedCount}/{r.assignedCount}</td>
                  <td className={`edu-px-3 edu-py-2 ${scoreCls(r.average)}`}>
                    {r.average != null ? `${r.average}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="edu-px-3 edu-py-4 edu-text-center edu-text-sm edu-text-ink-45">Không có học sinh nào khớp tìm kiếm.</p>
          )}
        </section>
      )}
    </div>
  )
}

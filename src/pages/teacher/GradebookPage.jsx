import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Input, Select, ManagementHeader, Loader, EmptyState, ErrorState } from "../../components/ui";
import { Download, RefreshCw } from 'lucide-react'
import { apiFetch, classService, APP_BASE, getStoredSessionToken } from '../../services/api.js'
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
    ? "gradebook__score admin-muted-text"
    : score >= 80 ? "gradebook__score--2"
      : score >= 50 ? "gradebook__score--3"
        : "gradebook__score--4")

  return (
    <div>
      <ManagementHeader
        title="Sổ điểm"
        subtitle="Điểm từng bài tập đã giao theo lớp — ô điểm là lần nộp cao nhất, chưa nộp hiện —."
      />
      <div className="gradebook__layout admin-flex-row">
        <Select variant="plain" eventChange
          className="gradebook__select admin-bg-surface"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
          aria-label="Chọn lớp"
        >
          {(classes || []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.code ? ` (${c.code})` : ''}{c.studentCount != null ? ` · ${c.studentCount} HS` : ''}
            </option>
          ))}
        </Select>
        <Input variant="plain" eventChange
          className="gradebook__field admin-bg-surface"
          placeholder="Tìm học sinh…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="gradebook__text admin-flex-row">
          <Button variant="ghost" onClick={load} disabled={loading || !classId}>
            <RefreshCw className="gradebook__refresh-cw" /> Làm mới
          </Button>
          <Button variant="primary" onClick={exportCsv} disabled={exporting || !data}>
            <Download className="gradebook__download" /> {exporting ? 'Đang xuất…' : 'Xuất Excel (CSV)'}
          </Button>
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
        <section className="gradebook__section note-card">
          <table className="gradebook__table">
            <thead>
              <tr className="gradebook__table-row admin-bg-surface admin-accent-surface">
                <th className="gradebook__header-cell admin-bg-surface">Học sinh</th>
                {data.assignments.map((a) => (
                  <th key={a.id} className="gradebook__header-cell--2 admin-muted-text">
                    <span className="gradebook__text--2">{a.title}</span>
                    <span className="gradebook__text--3 admin-muted-text">
                      {[a.subject, a.isExam ? 'Kiểm tra' : null, a.targeted ? 'Đích danh' : null].filter(Boolean).join(' · ')}
                    </span>
                  </th>
                ))}
                <th className="gradebook__header-cell--3">Đã nộp</th>
                <th className="gradebook__header-cell--3">Trung bình</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student.id} className="gradebook__table-row--2">
                  <td className="gradebook__cell admin-bg-surface">
                    <span className="gradebook__text--4">{r.student.name}</span>
                    <span className="gradebook__text--5 admin-muted-text">
                      {[r.student.studentCode, r.student.username].filter(Boolean).join(' · ')}
                    </span>
                  </td>
                  {r.cells.map((c) => (
                    <td key={c.assignmentId} className={`gradebook__cell--2 ${scoreCls(c.score)}`}
                      title={c.score != null ? `${c.attempts} lần nộp` : c.assigned ? 'Chưa nộp' : 'Không giao cho em này'}>
                      {c.score != null ? `${c.score}%` : c.assigned ? '—' : '·'}
                    </td>
                  ))}
                  <td className="gradebook__cell--3 admin-muted-text">{r.submittedCount}/{r.assignedCount}</td>
                  <td className={`gradebook__cell--2 ${scoreCls(r.average)}`}>
                    {r.average != null ? `${r.average}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="gradebook__text--6 admin-muted-text">Không có học sinh nào khớp tìm kiếm.</p>
          )}
        </section>
      )}
    </div>
  )
}

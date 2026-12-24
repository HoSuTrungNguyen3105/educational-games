import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
import {
  ManagementHeader, GhostButton, Loader, EmptyState, BulkDeleteBar, Checkbox,
} from '../../components/ui'
import { useBulkSelection } from '../../lib/hooks.js'

const ACTION_LABELS = {
  'auth.login': 'Đăng nhập',
  'auth.login_fail': 'Đăng nhập thất bại',
  'auth.logout': 'Đăng xuất',
  'auth.register': 'Đăng ký',
  'auth.password_change': 'Đổi mật khẩu',
  'auth.sessions_revoke': 'Thu hồi phiên',
  'template.create': 'Tạo mẫu',
  'template.update': 'Sửa mẫu',
  'template.delete': 'Xoá mẫu',
  'game.create': 'Tạo trò chơi',
  'game.update': 'Sửa trò chơi',
  'game.delete': 'Xoá trò chơi',
  'user.create': 'Tạo tài khoản',
  'user.update': 'Sửa tài khoản',
  'user.role': 'Đổi vai trò',
  'user.delete': 'Xoá tài khoản',
  'config.update': 'Sửa cấu hình',
  'game_config.write': 'Lưu cấu hình game',
  'data.seed': 'Chạy seed dữ liệu',
  'audit_log.bulk_delete': 'Xoá hàng loạt nhật ký',
  'system.scan': 'Quét hệ thống',
}
const PER_PAGE = 30

/**
 * Trang admin "Nhật ký thao tác": ai làm gì, lên đối tượng nào, lúc nào.
 * Dữ liệu từ GET /api/audit-logs (collection admin_logs, chỉ admin) —
 * lọc theo hành động/người/từ khoá/kết quả, phân trang đơn giản.
 */
export default function AuditLogPage({ showToast } = {}) {
  const [data, setData] = useState(null) // { items, total, totalPages, actions }
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('all')
  const [result, setResult] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [actor, setActor] = useState('')
  const sel = useBulkSelection()
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams({ page, perPage: PER_PAGE })
      if (action !== 'all') p.set('action', action)
      if (result !== 'all') p.set('result', result)
      if (keyword.trim()) p.set('keyword', keyword.trim())
      if (actor.trim()) p.set('actor', actor.trim())
      const r = await apiFetch(`/api/audit-logs?${p}`, { _noCache: true })
      setData({
        items: r?.items || [],
        total: r?.total ?? 0,
        totalPages: r?.totalPages ?? 1,
        actions: r?.actions || [],
      })
      setError('')
    } catch (e) {
      setData((prev) => prev ?? { items: [], total: 0, totalPages: 1, actions: [] })
      setError(e.message || 'Không tải được nhật ký (chỉ admin xem được)')
    }
  }, [page, action, result, keyword, actor])

  useEffect(() => {
    const t = setTimeout(load, keyword || actor ? 350 : 0)
    return () => clearTimeout(t)
  }, [load, keyword, actor])

  const resetPage = (fn) => (v) => { fn(v); setPage(1); sel.clear() }

  // Chọn nhiều xoá hàng loạt: ĐÚNG MỘT request { ids: [...] }.
  const doBulkRemove = async () => {
    if (!sel.count) return
    setBulkDeleting(true)
    try {
      const r = await apiFetch('/api/audit-logs/bulk', { method: 'DELETE', body: { ids: sel.selected } })
      const deleted = r?.deleted?.length ?? r?.deletedCount ?? 0
      const failed = r?.failed?.length ?? r?.failedCount ?? 0
      showToast?.(`Đã xóa ${deleted} bản ghi${failed ? `, ${failed} không xóa được` : ''}`, failed && !deleted ? 'error' : undefined)
      sel.clear()
      // Xoá hết trang hiện tại (không phải trang 1) thì lùi một trang.
      if (deleted >= data.items.length && page > 1) setPage(page - 1)
      else await load()
    } catch (e) {
      showToast?.(e.message || 'Không thể xóa hàng loạt nhật ký', 'error')
    } finally { setBulkDeleting(false) }
  }
  const inputCls = 'rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-teal'

  if (!data) return <Loader label="Đang tải nhật ký thao tác..." />

  return (
    <div>
      <ManagementHeader
        title="Nhật ký thao tác"
        subtitle="Ai đã làm gì trong hệ thống — đăng nhập, sửa/xoá dữ liệu, đổi cấu hình. Chỉ admin xem được."
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-sky-100 px-3 py-1.5 text-xs font-extrabold text-sky-700">
          {data.total} bản ghi
        </span>
        <label className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input
            value={keyword}
            onChange={(e) => resetPage(setKeyword)(e.target.value)}
            placeholder="Tìm đối tượng, nội dung…"
            className={`${inputCls} pl-8`}
          />
        </label>
        <input
          value={actor}
          onChange={(e) => resetPage(setActor)(e.target.value)}
          placeholder="Người thực hiện"
          className={inputCls}
        />
        <select value={action} onChange={(e) => resetPage(setAction)(e.target.value)} className={inputCls}>
          <option value="all">Mọi hành động</option>
          {data.actions.map((a) => (
            <option key={a} value={a}>{ACTION_LABELS[a] || a}</option>
          ))}
        </select>
        <select value={result} onChange={(e) => resetPage(setResult)(e.target.value)} className={inputCls}>
          <option value="all">Mọi kết quả</option>
          <option value="success">Thành công</option>
          <option value="fail">Thất bại</option>
        </select>
        <span className="ml-auto">
          <GhostButton onClick={load}><RefreshCw className="w-4 h-4" /> Làm mới</GhostButton>
        </span>
      </div>

      <div className="mb-3"><BulkDeleteBar count={sel.count} itemLabel="bản ghi" deleting={bulkDeleting} onDeleteSelected={doBulkRemove} onClear={sel.clear} /></div>

      {error && (
        <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>
      )}

      {data.items.length === 0 ? (
        <EmptyState title="Chưa có bản ghi nào" subtitle="Thao tác quản trị sẽ xuất hiện ở đây." />
      ) : (
        <div className="note-card overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/45">
                <th className="w-10 px-3 py-2.5">
                  <Checkbox
                    checked={sel.allSelected(data.items.map((r) => r.id))}
                    onChange={() => sel.toggleAll(data.items.map((r) => r.id))}
                  />
                </th>
                <th className="px-3 py-2.5">Thời gian</th>
                <th className="px-3 py-2.5">Người thực hiện</th>
                <th className="px-3 py-2.5">Hành động</th>
                <th className="px-3 py-2.5">Đối tượng / nội dung</th>
                <th className="px-3 py-2.5">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id} className="border-b border-ink/5 align-top last:border-0">
                  <td className="px-3 py-2.5">
                    <Checkbox checked={sel.isSelected(r.id)} onChange={() => sel.toggle(r.id)} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-ink/60">
                    {r.at ? new Date(r.at).toLocaleString('vi-VN') : '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="font-bold text-ink">{r.actorName}</span>
                    {r.actorRole && <span className="block text-xs text-ink/45">{r.actorRole}{r.ip ? ` · ${r.ip}` : ''}</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-extrabold text-violet-700">
                      {ACTION_LABELS[r.action] || r.action}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-ink/70">
                    {r.target && <span className="block font-semibold text-ink">{r.target}</span>}
                    {r.message}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${r.result === 'fail' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {r.result === 'fail' ? 'Thất bại' : 'Thành công'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-ink/70">
          <button
            onClick={() => { sel.clear(); setPage((p) => Math.max(1, p - 1)) }}
            disabled={page <= 1}
            className="rounded-xl border border-ink/10 bg-white px-3 py-1.5 disabled:opacity-40"
          >
            ← Trước
          </button>
          <span>Trang {page}/{data.totalPages}</span>
          <button
            onClick={() => { sel.clear(); setPage((p) => Math.min(data.totalPages, p + 1)) }}
            disabled={page >= data.totalPages}
            className="rounded-xl border border-ink/10 bg-white px-3 py-1.5 disabled:opacity-40"
          >
            Sau →
          </button>
        </div>
      )}
    </div>
  )
}

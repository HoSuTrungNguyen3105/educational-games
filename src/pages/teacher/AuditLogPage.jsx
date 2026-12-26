import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
import {
  ManagementHeader, GhostButton, Loader, EmptyState,
} from '../../components/ui'
import { formatDateTimeVN } from "../../lib/formatVi.js";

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
  'parent.link': 'Liên kết phụ huynh - học sinh',
  'parent.unlink': 'Gỡ liên kết phụ huynh - học sinh',
  'parent.update': 'Cập nhật phụ huynh / liên kết',
  'system.scan': 'Quét hệ thống',
}
const PER_PAGE = 30

/**
 * Trang admin "Nhật ký thao tác": ai làm gì, lên đối tượng nào, lúc nào.
 * Dữ liệu từ GET /api/audit-logs (collection admin_logs, chỉ admin) —
 * lọc theo hành động/người/từ khoá/kết quả, phân trang đơn giản.
 */
export default function AuditLogPage() {
  const [data, setData] = useState(null) // { items, total, totalPages, actions }
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('all')
  const [result, setResult] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [actor, setActor] = useState('')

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

  const resetPage = (fn) => (v) => { fn(v); setPage(1) }

  const inputCls = "edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-2 edu-text-sm edu-text-ink edu-outline-none edu-focus-border-teal"

  if (!data) return <Loader label="Đang tải nhật ký thao tác..." />

  return (
    <div>
      <ManagementHeader
        title="Nhật ký thao tác"
        subtitle="Ai đã làm gì trong hệ thống — đăng nhập, sửa/xoá dữ liệu, đổi cấu hình. Nhật ký không được phép xoá; chỉ admin xem được."
      />
      <div className="edu-mb-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <span className="edu-rounded-full edu-bg-sky-100 edu-px-3 edu-py-1-5 edu-text-xs edu-font-extrabold edu-text-sky-700">
          {data.total} bản ghi
        </span>
        <label className="edu-relative">
          <Search className="edu-pointer-events-none edu-absolute edu-left-2-5 edu-top-1-2 edu-h-4 edu-w-4 edu-translate-y-1-2 edu-text-ink-35" />
          <input
            value={keyword}
            onChange={(e) => resetPage(setKeyword)(e.target.value)}
            placeholder="Tìm đối tượng, nội dung…"
            className={`${inputCls} edu-pl-8`}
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
        <span className="edu-ml-auto">
          <GhostButton onClick={load}><RefreshCw className="edu-w-4 edu-h-4" /> Làm mới</GhostButton>
        </span>
      </div>


      {error && (
        <p className="edu-mb-3 edu-rounded-xl edu-bg-red-50 edu-px-3 edu-py-2 edu-text-sm edu-font-semibold edu-text-red-600">{error}</p>
      )}

      {data.items.length === 0 ? (
        <EmptyState title="Chưa có bản ghi nào" subtitle="Thao tác quản trị sẽ xuất hiện ở đây." />
      ) : (
        <div className="note-card edu-overflow-x-auto edu-p-0">
          <table className="edu-w-full edu-min-w-760px edu-text-left edu-text-sm">
            <thead>
              <tr className="edu-border-b edu-border-ink-10 edu-text-xs edu-uppercase edu-tracking-wide edu-text-ink-45">
                <th className="edu-px-3 edu-py-2-5">Thời gian</th>
                <th className="edu-px-3 edu-py-2-5">Người thực hiện</th>
                <th className="edu-px-3 edu-py-2-5">Hành động</th>
                <th className="edu-px-3 edu-py-2-5">Đối tượng / nội dung</th>
                <th className="edu-px-3 edu-py-2-5">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id} className="edu-border-b edu-border-ink-5 edu-align-top edu-last-border-0">
                  <td className="edu-whitespace-nowrap edu-px-3 edu-py-2-5 edu-text-ink-60">
                    {r.at ? formatDateTimeVN(r.at) : '—'}
                  </td>
                  <td className="edu-px-3 edu-py-2-5">
                    <span className="edu-font-bold edu-text-ink">{r.actorName}</span>
                    {(r.actorRole || r.ip || r.userAgent) && <span className="edu-block edu-max-w-260px edu-truncate edu-text-xs edu-text-ink-45" title={r.userAgent || ''}>{[r.actorRole, r.ip].filter(Boolean).join(' · ')}{r.userAgent ? ` · ${r.userAgent}` : ''}</span>}
                  </td>
                  <td className="edu-px-3 edu-py-2-5">
                    <span className="edu-rounded-full edu-bg-violet-100 edu-px-2 edu-py-0-5 edu-text-xs edu-font-extrabold edu-text-violet-700">
                      {ACTION_LABELS[r.action] || r.action}
                    </span>
                  </td>
                  <td className="edu-px-3 edu-py-2-5 edu-text-ink-70">
                    {r.target && <span className="edu-block edu-font-semibold edu-text-ink">{r.target}</span>}
                    {r.message}
                  </td>
                  <td className="edu-px-3 edu-py-2-5">
                    <span className={`edu-rounded-full edu-px-2 edu-py-0-5 edu-text-xs edu-font-extrabold ${r.result === 'fail' ? "edu-bg-rose-100 edu-text-rose-700" : "edu-bg-emerald-100 edu-text-emerald-700"}`}>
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
        <div className="edu-mt-3 edu-flex edu-items-center edu-justify-center edu-gap-2 edu-text-sm edu-font-bold edu-text-ink-70">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-1-5 edu-disabled-opacity-40"
          >
            ← Trước
          </button>
          <span>Trang {page}/{data.totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            disabled={page >= data.totalPages}
            className="edu-rounded-xl edu-border edu-border-ink-10 edu-bg-white edu-px-3 edu-py-1-5 edu-disabled-opacity-40"
          >
            Sau →
          </button>
        </div>
      )}
    </div>
  )
}

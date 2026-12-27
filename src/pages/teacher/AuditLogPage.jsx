import { useCallback, useEffect, useState } from 'react'
import { Button, Input, Select, ManagementHeader, Loader, EmptyState } from "../../components/ui";
import { RefreshCw, Search } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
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

  const inputCls = "audit-log__field admin-bg-surface"

  if (!data) return <Loader label="Đang tải nhật ký thao tác..." />

  return (
    <div>
      <ManagementHeader
        title="Nhật ký thao tác"
        subtitle="Ai đã làm gì trong hệ thống — đăng nhập, sửa/xoá dữ liệu, đổi cấu hình. Nhật ký không được phép xoá; chỉ admin xem được."
      />
      <div className="audit-log__layout admin-flex-row">
        <span className="audit-log__badge admin-bg-surface admin-accent-surface admin-pill">
          {data.total} bản ghi
        </span>
        <label className="audit-log__label admin-relative">
          <Search className="audit-log__search admin-muted-text" />
          <Input variant="plain" eventChange
            value={keyword}
            onChange={(e) => resetPage(setKeyword)(e.target.value)}
            placeholder="Tìm đối tượng, nội dung…"
            className={`${inputCls} audit-log__field--2`}
          />
        </label>
        <Input variant="plain" eventChange
          value={actor}
          onChange={(e) => resetPage(setActor)(e.target.value)}
          placeholder="Người thực hiện"
          className={inputCls}
        />
        <Select variant="plain" eventChange value={action} onChange={(e) => resetPage(setAction)(e.target.value)} className={inputCls}>
          <option value="all">Mọi hành động</option>
          {data.actions.map((a) => (
            <option key={a} value={a}>{ACTION_LABELS[a] || a}</option>
          ))}
        </Select>
        <Select variant="plain" eventChange value={result} onChange={(e) => resetPage(setResult)(e.target.value)} className={inputCls}>
          <option value="all">Mọi kết quả</option>
          <option value="success">Thành công</option>
          <option value="fail">Thất bại</option>
        </Select>
        <span className="audit-log__text">
          <Button variant="ghost" onClick={load}><RefreshCw className="audit-log__refresh-cw" /> Làm mới</Button>
        </span>
      </div>


      {error && (
        <p className="audit-log__badge--2 admin-bg-surface admin-accent-surface">{error}</p>
      )}

      {data.items.length === 0 ? (
        <EmptyState title="Chưa có bản ghi nào" subtitle="Thao tác quản trị sẽ xuất hiện ở đây." />
      ) : (
        <div className="audit-log__block note-card">
          <table className="audit-log__table">
            <thead>
              <tr className="audit-log__table-row admin-muted-text">
                <th className="audit-log__header-cell">Thời gian</th>
                <th className="audit-log__header-cell">Người thực hiện</th>
                <th className="audit-log__header-cell">Hành động</th>
                <th className="audit-log__header-cell">Đối tượng / nội dung</th>
                <th className="audit-log__header-cell">Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id} className="audit-log__table-row--2">
                  <td className="audit-log__cell admin-muted-text">
                    {r.at ? formatDateTimeVN(r.at) : '—'}
                  </td>
                  <td className="audit-log__cell--2">
                    <span className="audit-log__text--2">{r.actorName}</span>
                    {(r.actorRole || r.ip || r.userAgent) && <span className="audit-log__text--3 admin-muted-text" title={r.userAgent || ''}>{[r.actorRole, r.ip].filter(Boolean).join(' · ')}{r.userAgent ? ` · ${r.userAgent}` : ''}</span>}
                  </td>
                  <td className="audit-log__cell--2">
                    <span className="audit-log__badge--3 admin-bg-surface admin-accent-surface admin-pill">
                      {ACTION_LABELS[r.action] || r.action}
                    </span>
                  </td>
                  <td className="audit-log__cell--3 admin-muted-text">
                    {r.target && <span className="audit-log__text--4">{r.target}</span>}
                    {r.message}
                  </td>
                  <td className="audit-log__cell--2">
                    <span className={`audit-log__text--5 admin-pill ${r.result === 'fail' ? "audit-log__text--6 admin-bg-surface admin-accent-surface" : "audit-log__text--7 admin-bg-surface admin-accent-surface"}`}>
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
        <div className="audit-log__layout--2 admin-muted-text admin-flex-row">
          <Button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="audit-log__button admin-bg-surface"
          >
            ← Trước
          </Button>
          <span>Trang {page}/{data.totalPages}</span>
          <Button
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            disabled={page >= data.totalPages}
            className="audit-log__button admin-bg-surface"
          >
            Sau →
          </Button>
        </div>
      )}
    </div>
  )
}

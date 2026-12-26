import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Trash2 } from 'lucide-react'
import { apiFetch } from '../../services/api.js'
import {
  ManagementHeader, PrimaryButton, GhostButton, ConfirmModal, Loader, EmptyState,
} from '../../components/ui'
import { formatDateTimeVN } from "../../lib/formatVi.js";

/**
 * Trang admin "Lỗi hệ thống": xem lỗi JS phía client mà trình duyệt
 * học sinh/phụ huynh tự báo về (POST /api/client-errors). Giáo viên
 * xem được, chỉ admin xoá được toàn bộ.
 */
export default function ClientErrorsPage({ showToast }) {
  const [data, setData] = useState(null) // { total, items }
  const [error, setError] = useState('')
  const [askClear, setAskClear] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [openId, setOpenId] = useState(null)

  const load = useCallback(async () => {
    try {
      const r = await apiFetch('/api/client-errors?limit=200', { _noCache: true })
      setData({ total: r?.total ?? r?.items?.length ?? 0, items: r?.items || [] })
      setError('')
    } catch (e) {
      setData((prev) => prev ?? { total: 0, items: [] })
      setError(e.message || 'Không tải được danh sách lỗi')
    }
  }, [])

  useEffect(() => { load() }, [load])

  const clearAll = async () => {
    setClearing(true)
    try {
      const r = await apiFetch('/api/client-errors', { method: 'DELETE' })
      showToast?.(`Đã xoá ${r?.deleted ?? 0} lỗi`)
      setAskClear(false)
      await load()
    } catch (e) {
      showToast?.(e.message || 'Xoá thất bại (chỉ admin xoá được)', 'error')
    } finally {
      setClearing(false)
    }
  }

  if (!data) return <Loader label="Đang tải lỗi hệ thống..." />

  return (
    <div>
      <ManagementHeader
        title="Lỗi hệ thống"
        subtitle="Lỗi JS trên trình duyệt người dùng tự báo về — kiểm tra sau mỗi lần deploy."
      />
      <div className="client-errors__layout admin-flex-row">
        <span className="client-errors__badge admin-bg-surface admin-accent-surface admin-pill">
          {data.total} lỗi đã ghi nhận
        </span>
        <span className="client-errors__text admin-flex-row">
          <GhostButton onClick={load}>
            <RefreshCw className="client-errors__refresh-cw" /> Làm mới
          </GhostButton>
          <PrimaryButton onClick={() => setAskClear(true)} disabled={!data.total}>
            <Trash2 className="client-errors__trash2" /> Xoá hết
          </PrimaryButton>
        </span>
      </div>

      {error && (
        <p className="client-errors__badge--2 admin-bg-surface admin-accent-surface">{error}</p>
      )}

      {data.items.length === 0 ? (
        <EmptyState title="Chưa có lỗi nào" subtitle="Trình duyệt người dùng chưa báo lỗi JS nào về máy chủ." />
      ) : (
        <div className="client-errors__block">
          {data.items.map((it) => (
            <article key={it.id} className="client-errors__card note-card">
              <div className="client-errors__layout--2 admin-flex-row">
                <time className="client-errors__text--2 admin-muted-text">
                  {formatDateTimeVN(it.createdAt)}
                </time>
                <span className="client-errors__badge--3 admin-muted-text admin-bg-surface admin-accent-surface admin-pill">
                  {it.source}
                </span>
                {it.stack && (
                  <button
                    onClick={() => setOpenId(openId === it.id ? null : it.id)}
                    className="client-errors__button"
                  >
                    {openId === it.id ? 'Ẩn chi tiết' : 'Xem stack'}
                  </button>
                )}
              </div>
              <p className="client-errors__text--3">{it.message}</p>
              <p className="client-errors__text--4 admin-muted-text">{it.url}</p>
              <p className="client-errors__text--5 admin-muted-text">{it.userAgent}</p>
              {openId === it.id && it.stack && (
                <pre className="client-errors__panel admin-muted-text admin-bg-surface admin-accent-surface">
                  {it.stack}
                </pre>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={askClear}
        title="Xoá toàn bộ lỗi hệ thống?"
        message={`Xoá hết ${data.total} lỗi đã ghi nhận. Chỉ admin thực hiện được, không khôi phục được.`}
        confirmLabel={clearing ? 'Đang xoá…' : 'Xoá hết'}
        onConfirm={clearAll}
        onClose={() => setAskClear(false)}
      />
    </div>
  )
}

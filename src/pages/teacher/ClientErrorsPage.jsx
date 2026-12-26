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
      <div className="edu-mb-3 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
        <span className="edu-rounded-full edu-bg-rose-100 edu-px-3 edu-py-1-5 edu-text-xs edu-font-extrabold edu-text-rose-700">
          {data.total} lỗi đã ghi nhận
        </span>
        <span className="edu-ml-auto edu-flex edu-gap-2">
          <GhostButton onClick={load}>
            <RefreshCw className="edu-w-4 edu-h-4" /> Làm mới
          </GhostButton>
          <PrimaryButton onClick={() => setAskClear(true)} disabled={!data.total}>
            <Trash2 className="edu-w-4 edu-h-4" /> Xoá hết
          </PrimaryButton>
        </span>
      </div>

      {error && (
        <p className="edu-mb-3 edu-rounded-2xl edu-bg-rose-50 edu-px-4 edu-py-3 edu-text-sm edu-font-semibold edu-text-rose-600">{error}</p>
      )}

      {data.items.length === 0 ? (
        <EmptyState title="Chưa có lỗi nào" subtitle="Trình duyệt người dùng chưa báo lỗi JS nào về máy chủ." />
      ) : (
        <div className="edu-space-y-2">
          {data.items.map((it) => (
            <article key={it.id} className="note-card edu-p-3-5">
              <div className="edu-flex edu-flex-wrap edu-items-baseline edu-gap-x-3 edu-gap-y-1">
                <time className="edu-text-xs edu-font-bold edu-text-ink-45">
                  {formatDateTimeVN(it.createdAt)}
                </time>
                <span className="edu-rounded-full edu-bg-ink-5 edu-px-2 edu-py-0-5 edu-text-10px edu-font-extrabold edu-uppercase edu-text-ink-50">
                  {it.source}
                </span>
                {it.stack && (
                  <button
                    onClick={() => setOpenId(openId === it.id ? null : it.id)}
                    className="edu-ml-auto edu-text-xs edu-font-bold edu-text-teal edu-hover-underline"
                  >
                    {openId === it.id ? 'Ẩn chi tiết' : 'Xem stack'}
                  </button>
                )}
              </div>
              <p className="edu-mt-1-cc2c9a edu-break-words edu-text-sm edu-font-bold edu-text-rose-600">{it.message}</p>
              <p className="edu-mt-0-5-f8e47d edu-break-all edu-text-xs edu-text-ink-50">{it.url}</p>
              <p className="edu-break-all edu-text-11px edu-text-ink-40">{it.userAgent}</p>
              {openId === it.id && it.stack && (
                <pre className="edu-mt-2-2c9310 edu-max-h-64 edu-overflow-auto edu-whitespace-pre-wrap edu-break-all edu-rounded-xl edu-bg-ink-5 edu-p-3 edu-text-11px edu-text-ink-70">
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

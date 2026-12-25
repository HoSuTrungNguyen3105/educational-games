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
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-rose-100 px-3 py-1.5 text-xs font-extrabold text-rose-700">
          {data.total} lỗi đã ghi nhận
        </span>
        <span className="ml-auto flex gap-2">
          <GhostButton onClick={load}>
            <RefreshCw className="w-4 h-4" /> Làm mới
          </GhostButton>
          <PrimaryButton onClick={() => setAskClear(true)} disabled={!data.total}>
            <Trash2 className="w-4 h-4" /> Xoá hết
          </PrimaryButton>
        </span>
      </div>

      {error && (
        <p className="mb-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">{error}</p>
      )}

      {data.items.length === 0 ? (
        <EmptyState title="Chưa có lỗi nào" subtitle="Trình duyệt người dùng chưa báo lỗi JS nào về máy chủ." />
      ) : (
        <div className="space-y-2">
          {data.items.map((it) => (
            <article key={it.id} className="note-card p-3.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <time className="text-xs font-bold text-ink/45">
                  {formatDateTimeVN(it.createdAt)}
                </time>
                <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink/50">
                  {it.source}
                </span>
                {it.stack && (
                  <button
                    onClick={() => setOpenId(openId === it.id ? null : it.id)}
                    className="ml-auto text-xs font-bold text-teal hover:underline"
                  >
                    {openId === it.id ? 'Ẩn chi tiết' : 'Xem stack'}
                  </button>
                )}
              </div>
              <p className="mt-1 break-words text-sm font-bold text-rose-600">{it.message}</p>
              <p className="mt-0.5 break-all text-xs text-ink/50">{it.url}</p>
              <p className="break-all text-[11px] text-ink/40">{it.userAgent}</p>
              {openId === it.id && it.stack && (
                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-ink/5 p-3 text-[11px] text-ink/70">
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

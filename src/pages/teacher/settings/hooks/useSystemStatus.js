import { useCallback, useEffect, useState } from 'react'
import { systemService } from '../../../../services/api.js'

export function useSystemStatus({ canView, showToast }) {
  const [status, setStatus] = useState(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [statusError, setStatusError] = useState(null)

  const loadStatus = useCallback(async (refresh = false) => {
    setStatusLoading(true); setStatusError(null)
    try {
      setStatus(await systemService.status(refresh))
      if (refresh) showToast?.('Đã kiểm tra tình trạng hệ thống')
    } catch (e) {
      setStatusError(e.message || 'Không kiểm tra được')
      if (refresh) showToast?.(e.message || 'Kiểm tra thất bại', 'error')
    } finally { setStatusLoading(false) }
  }, [showToast])

  /* ── 4. Lưu trữ game ──────────────────────────────────────────────────── */
  const [storage, setStorage] = useState(null)
  const [storageLoading, setStorageLoading] = useState(false)
  const [storageError, setStorageError] = useState(null)

  const loadStorage = useCallback(async () => {
    setStorageLoading(true); setStorageError(null)
    try {
      setStorage(await systemService.storage())
    } catch (e) {
      setStorageError(e.message || 'Không tải được số liệu lưu trữ')
    } finally { setStorageLoading(false) }
  }, [])

  useEffect(() => {
    if (!canView) return
    loadStatus(false)
    loadStorage()
  }, [canView, loadStatus, loadStorage])

  return { status, statusLoading, statusError, loadStatus, storage, storageLoading, storageError, loadStorage }
}

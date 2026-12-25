import { useCallback, useEffect, useState } from 'react'
import { gameCache } from '../../../../lib/gameCache.js'

export function useLocalData({ showToast }) {
  const [local, setLocal] = useState(null)

  const readLocal = useCallback(async () => {
    let bytes = 0, keys = 0
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i)
        if (!k) continue
        keys++
        bytes += (k.length + (window.localStorage.getItem(k) || '').length) * 2
      }
    } catch { keys = null }
    let cache = null
    try {
      const list = await gameCache.list()
      cache = { count: list.length, size: list.reduce((a, r) => a + (r.size || 0), 0) }
    } catch { /* IndexedDB bị chặn (chế độ ẩn danh) — bỏ qua, vẫn hiện localStorage */ }
    setLocal({ keys, bytes, cache })
  }, [])

  useEffect(() => { readLocal() }, [readLocal])

  const clearCache = async () => {
    try {
      await gameCache.clear()
      await readLocal()
      showToast?.('Đã xóa bộ nhớ đệm game đã tải')
    } catch (e) { showToast?.(e.message || 'Không xóa được cache', 'error') }
  }

  return { local, readLocal, clearCache }
}

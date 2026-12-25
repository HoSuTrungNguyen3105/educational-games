import { useCallback, useState } from 'react'
import { systemService } from '../../../../services/api.js'

export function useGameScan({ showToast }) {
  const [scan, setScan] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState(null)

  const runScan = useCallback(async (page = 1, force = false) => {
    setScanning(true); setScanError(null)
    try {
      const r = await systemService.scan({ page, perPage: 20, force })
      setScan(r)
      if (r?.cached) showToast?.('Còn chờ giữa 2 lần quét — đang hiện kết quả gần nhất')
    } catch (e) {
      setScanError(e.message || 'Quét thất bại')
      showToast?.(e.message || 'Quét thất bại', 'error')
    } finally { setScanning(false) }
  }, [showToast])

  return { scan, scanning, scanError, runScan }
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { systemService } from '../../../../services/api.js'
import { rangeAll } from '../../../../lib/rangePagination.js'
import { ACTION_LABELS, SHOW_LOGS } from '../constants.js'

export function useActivityLogs({ canView, showToast }) {
  const [logs, setLogs] = useState(null)
  const [logLoading, setLogLoading] = useState(false)
  const [logPage, setLogPage] = useState(1)
  const [logKeyword, setLogKeyword] = useState('')
  const [logAction, setLogAction] = useState('all')
  const [logFrom, setLogFrom] = useState('')
  const [logTo, setLogTo] = useState('')

  const loadLogs = useCallback(async (page = 1, filters = null) => {
    setLogLoading(true)
    try {
      const f = filters || { keyword: logKeyword, action: logAction, from: logFrom, to: logTo }
      const r = await systemService.logs(rangeAll())
      setLogs(r)
      setLogPage(page)
    } catch (e) {
      showToast?.(e.message || 'Không đọc được nhật ký', 'error')
    } finally { setLogLoading(false) }
  }, [logKeyword, logAction, logFrom, logTo, showToast])

  useEffect(() => { if (SHOW_LOGS && canView) loadLogs(1) }, [canView]) // eslint-disable-line react-hooks/exhaustive-deps

  const logActionOptions = useMemo(
    () => [{ value: 'all', label: 'Mọi hành động' }, ...Object.entries(ACTION_LABELS).map(([v, l]) => ({ value: v, label: l }))],
    [],
  )


  // Các thao tác khác gọi hàm này để nhật ký cập nhật theo.
  const reloadLogs = useCallback(async () => { if (SHOW_LOGS) await loadLogs(logPage) }, [loadLogs, logPage])

  return { logs, logLoading, logPage, logKeyword, setLogKeyword, logAction, setLogAction, logFrom, setLogFrom, logTo, setLogTo, logActionOptions, loadLogs, reloadLogs }
}

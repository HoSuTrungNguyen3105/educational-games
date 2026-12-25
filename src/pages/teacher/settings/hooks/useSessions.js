import { useCallback, useEffect, useState } from 'react'
import { authService } from '../../../../services/api.js'

export function useSessions({ showToast, reloadLogs }) {
  const [sessions, setSessions] = useState(null)
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const loadSessions = useCallback(async () => {
    setSessionsLoading(true)
    try {
      setSessions(await authService.sessions())
    } catch (e) {
      // 403/401 cũng bình thường ở đây — khu này chỉ là thông tin bổ trợ.
      setSessions({ items: [], total: 0, error: e.message })
    } finally { setSessionsLoading(false) }
  }, [])

  useEffect(() => { loadSessions() }, [loadSessions])

  const revokeOthers = async () => {
    setRevoking(true)
    try {
      const r = await authService.revokeSessions(true)
      showToast?.(`Đã đăng xuất ${r?.revoked ?? 0} thiết bị khác`)
      await loadSessions()
      await reloadLogs()
    } catch (e) {
      showToast?.(e.message || 'Không thu hồi được phiên', 'error')
    } finally {
      setRevoking(false)
      setConfirmLogoutAll(false)
    }
  }

  return { sessions, sessionsLoading, confirmLogoutAll, setConfirmLogoutAll, revoking, loadSessions, revokeOthers }
}

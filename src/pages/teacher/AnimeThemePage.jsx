import { useEffect, useState } from 'react'
import { apiFetch } from '../../services/api.js'
import { hasUserPermission } from '../../config/roles.js'
import { Loader, ErrorState } from '../../components/ui'
import AnimeThemeStudio from './anime-theme/AnimeThemeStudio.jsx'

/**
 * Trang Anime Theme Studio trong khu quản trị (#/dashboard/anime-theme),
 * chuyển nguyên từ repo anime-theme-studio. Chỉ admin có quyền
 * anime_theme.view mới vào được: menu ẩn theo quyền, ở đây kiểm lại phía
 * client cho trải nghiệm rõ ràng, và GET /api/anime-theme/access chốt
 * cuối ở server (thiếu quyền → 403, không render studio).
 */
export default function AnimeThemePage({ user }) {
  const allowed = user?.role === 'admin' && hasUserPermission(user, 'anime_theme.view')
  // null = đang kiểm tra với server; 'ok' | 'denied' | thông báo lỗi.
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!allowed) return undefined
    let alive = true
    apiFetch('/api/anime-theme/access', { _noCache: true })
      .then(() => { if (alive) setResult('ok') })
      .catch((e) => {
        if (!alive) return
        if (e?.status === 403 || /anime_theme\.view/.test(e?.message || '')) setResult('denied')
        else setResult(e?.message || 'Không kiểm tra được quyền Anime Theme')
      })
    return () => { alive = false }
  }, [allowed, user?.role])

  if (!allowed || result === 'denied') {
    return (
      <ErrorState
        title="Chưa có quyền Anime Theme"
        subtitle="Trang này chỉ dành cho quản trị viên có quyền anime_theme.view. Hãy nhờ admin cấp quyền ở trang Quyền hạn / Vai trò."
      />
    )
  }
  if (result === null) return <Loader label="Đang kiểm tra quyền Anime Theme..." />
  if (result !== 'ok') {
    return <ErrorState title="Không mở được Anime Theme" subtitle={result} onRetry={() => window.location.reload()} />
  }
  return (
    <div className="anime-theme-studio">
      <AnimeThemeStudio />
    </div>
  )
}

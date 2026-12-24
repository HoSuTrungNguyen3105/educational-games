import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, Database, HardDrive, History, RefreshCw, Search, ShieldCheck,
  SlidersHorizontal, Trash2, TriangleAlert, Loader2, CheckCircle2, XCircle, MinusCircle,
  Sparkles, Palette, Download,
} from 'lucide-react'
import { authService, systemService } from '../../services/api.js'
import { cacheAnimeTheme, loadSiteConfig } from '../../lib/siteConfig.js'
import { invalidateAiAvailability } from '../../hooks/useAiAvailability.js'
import { getRoleLabel, hasUserPermission } from '../../config/roles.js'
import { DEMON_KING_HOME_BACKGROUNDS, homeBackgroundAssetPath, normalizeHomeBackground } from '../../lib/homeBackgrounds.js'
import { gameCache } from '../../lib/gameCache.js'
import { clampLowScoreThreshold } from '../../lib/aiThreshold.js'
import {
  ManagementHeader, PrimaryButton, GhostButton, PasswordInput, ConfirmModal,
  ToggleSwitch, Input, Select, EmptyState, ThemeToggle,
} from '../../components/ui'
import { useTheme, setAdminAppearance } from '../../lib/hooks.js'
import { rangeAll } from '../../lib/rangePagination.js'
import { PRESETS } from './anime-theme/theme/theme.js'
import { normalizeAnimeTheme } from '../../lib/animeTheme.js'

const label = 'text-[11px] font-mono text-[#8A7C63] leading-tight block mb-1'

/**
 * Sau khi lưu một phần cấu hình, chỉ đồng bộ đúng các khoá vừa gửi từ bản
 * server trả về vào state — KHÔNG thay toàn bộ cfg bằng bản server, vì các
 * thẻ khác (model AI, màu giao diện…) có thể đang sửa dở chưa lưu và sẽ bị
 * mất trắng nếu thay cả cục.
 */
function applySavedPatch(cfg, saved, patch) {
  if (!cfg || !saved) return cfg
  const next = structuredClone(cfg)
  for (const [group, values] of Object.entries(patch || {})) {
    if (!values || typeof values !== 'object') continue
    next[group] = { ...(next[group] || {}) }
    for (const key of Object.keys(values)) {
      if (saved[group] && key in saved[group]) next[group][key] = saved[group][key]
    }
  }
  return next
}
const box = 'w-full rounded-lg border border-ink/15 px-3 py-2 bg-white text-sm font-body focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold/60 transition'

function fmtB(n) {
  const v = Number(n) || 0
  if (v < 1024) return `${v} B`
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`
  return `${(v / 1024 / 1024).toFixed(2)} MB`
}

/** "2026-11-01T09:12:00.000Z" → "09:12 01/11" (giờ máy người xem). */
function fmtTime(iso, withDate = true) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  if (!withDate) return `${hh}:${mm}`
  return `${hh}:${mm} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** User-Agent → nhãn thiết bị ngắn cho danh sách phiên. */
function deviceName(ua) {
  const s = String(ua || '')
  if (!s) return 'Không rõ thiết bị'
  const ios = /iPhone|iPad|iPod/i.test(s)
  const android = /Android/i.test(s)
  const win = /Windows/i.test(s)
  const mac = /Macintosh|Mac OS X/i.test(s)
  const linux = /Linux/i.test(s)
  const os = ios ? 'iPhone/iPad' : android ? 'Android' : win ? 'Windows' : mac ? 'macOS' : linux ? 'Linux' : 'Khác'
  const br = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /Chrome\//.test(s) ? 'Chrome'
    : /Firefox\//.test(s) ? 'Firefox' : /Safari\//.test(s) ? 'Safari' : 'Trình duyệt'
  return `${br} trên ${os}`
}

/* ── khối trình bày dùng chung trong trang ─────────────────────────────── */

function Card({ id, title, hint, icon: Icon, actions, children, className = '' }) {
  return (
    <section id={id} className={`note-card p-4 scroll-mt-24 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-1">
        <h2 className="font-display text-base text-ink flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-[#8A7C63]" aria-hidden="true" />}
          {title}
        </h2>
        {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
      </div>
      {hint && <p className="text-[11px] text-[#8A7C63] mb-3 leading-snug">{hint}</p>}
      {children}
    </section>
  )
}

/** Trạng thái có màu + biểu tượng: ok / warn / error / loading / idle. */
function Pill({ state = 'idle', children }) {
  const map = {
    ok: { cls: 'bg-teal/15 text-teal border-teal/30', Ico: CheckCircle2 },
    warn: { cls: 'bg-gold/20 text-[#8a6a10] border-gold/40', Ico: TriangleAlert },
    error: { cls: 'bg-ticket/12 text-ticket border-ticket/30', Ico: XCircle },
    loading: { cls: 'bg-ink/8 text-[#8A7C63] border-ink/15', Ico: Loader2 },
    idle: { cls: 'bg-ink/6 text-[#8A7C63] border-ink/15', Ico: MinusCircle },
  }
  const s = map[state] || map.idle
  const Ico = s.Ico
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border ${s.cls} ${state === 'loading' ? 'animate-pulse' : ''}`}>
      <Ico className={`w-3.5 h-3.5 ${state === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
      {children}
    </span>
  )
}

function Row({ k, v, mono = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="text-[#8A7C63]">{k}</span>
      <span className={`text-ink font-medium text-right break-all ${mono ? 'font-mono text-[13px]' : ''}`}>{v ?? '—'}</span>
    </div>
  )
}

/** Ô số liệu nhỏ (không dùng StatCard để tránh thêm StampToken trang trí). */
function Metric({ value, label: l, hint }) {
  return (
    <div className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
      <div className="font-display text-lg text-ink leading-none">{value}</div>
      <div className="text-[11px] text-[#8A7C63] mt-1 leading-tight">{l}</div>
      {hint && <div className="text-[10px] text-[#B7A987] mt-0.5">{hint}</div>}
    </div>
  )
}

/** Nhãn tiếng Việt cho hành động trong nhật ký. */
const ACTION_LABELS = {
  'auth.login': 'Đăng nhập',
  'auth.login_fail': 'Đăng nhập thất bại',
  'auth.logout': 'Đăng xuất',
  'auth.register': 'Tạo tài khoản (đăng ký)',
  'auth.password_change': 'Đổi mật khẩu',
  'auth.sessions_revoke': 'Thu hồi phiên đăng nhập',
  'template.create': 'Tạo game',
  'template.update': 'Sửa game',
  'template.delete': 'Xóa game',
  'template.delete_all': 'Xóa toàn bộ game',
  'game.create': 'Tạo trò chơi',
  'game.update': 'Sửa trò chơi',
  'game.delete': 'Xóa trò chơi',
  'user.create': 'Tạo người dùng',
  'user.update': 'Sửa người dùng',
  'user.role': 'Đổi vai trò người dùng',
  'user.delete': 'Xóa người dùng',
  'user.reset_password': 'Đặt lại mật khẩu người dùng',
  'role.create': 'Tạo vai trò',
  'role.update': 'Sửa vai trò / quyền',
  'role.delete': 'Xóa vai trò',
  'role.all_permissions': 'Đồng bộ quyền toàn truy cập',
  'config.update': 'Đổi cấu hình hệ thống',
  'data.seed': 'Chạy seed dữ liệu',
  'game_config.write': 'Lưu cấu hình game',
  'game_config.delete': 'Xóa cấu hình game',
  'support.update': 'Cập phiếu hỗ trợ',
  'system.scan': 'Quét dữ liệu game',
  'data.backup': 'Sao lưu dữ liệu',
  'data.delete_scope': 'Xoá dữ liệu theo phạm vi',
}
const actionLabel = (a) => ACTION_LABELS[a] || a

const GROUPS = [
  { id: 'sec-account', label: 'Tài khoản' },
  { id: 'sec-security', label: 'Bảo mật' },
  { id: 'sec-system', label: 'Hệ thống' },
  { id: 'sec-ai', label: 'Trợ lý AI' },
  { id: 'sec-storage', label: 'Lưu trữ' },
  { id: 'sec-scan', label: 'Kiểm tra game' },
  { id: 'sec-notify', label: 'Thông báo' },
  { id: 'sec-config', label: 'Cấu hình chung' },
  { id: 'sec-appearance', label: 'Giao diện' },
  { id: 'sec-anime', label: 'Anime Theme' },
  { id: 'sec-local', label: 'Dữ liệu cục bộ' },
  { id: 'sec-danger', label: 'Vùng nguy hiểm' },
  { id: 'sec-logs', label: 'Nhật ký' },
]


const DANGER_SCOPES = [
  { id: 'games', title: 'Xóa tất cả trò chơi', phrase: 'XOA TRO CHOI',
    desc: 'Trò chơi, câu hỏi trong game, kết quả chơi và lịch sử phiên bản game.' },
  { id: 'templates', title: 'Xóa tất cả template', phrase: 'XOA TEMPLATE',
    desc: 'Toàn bộ template game, kèm file HTML và ảnh bìa trên kho lưu trữ.' },
  { id: 'learning', title: 'Xóa dữ liệu học tập', phrase: 'XOA DU LIEU HOC TAP',
    desc: 'Bài học, môn/danh mục, ngân hàng câu hỏi, bài tập, bài nộp, điểm/kết quả, điểm danh và tiến độ đọc.' },
  { id: 'all', title: 'Xóa toàn bộ dữ liệu', phrase: 'XOA TOAN BO DU LIEU',
    desc: 'Mọi dữ liệu vận hành: người dùng, lớp, game, template, học tập, thông báo, pet/vườn, lịch trình… Chỉ giữ tài khoản admin hiện tại, vai trò/quyền, cấu hình hệ thống, nhật ký và cờ seed.' },
]

/**
 * Trang Cài đặt của khu quản trị.
 *
 * Giữ nguyên các chức năng nền tảng của bản trước (đổi mật khẩu thật qua
 * /api/auth/change-password, thông tin tài khoản, đo LocalStorage + cache game)
 * và bổ sung các khu theo update_admin_page.md: tình trạng hệ thống, thống kê
 * lưu trữ, quét URL HTML/thumbnail, phiên đăng nhập, cấu hình chung, thông báo
 * và nhật ký thao tác.
 *
 * Mọi số liệu đều lấy từ API thật (/api/system/*) — không có số liệu mẫu. Khu
 * quản trị chỉ hiện với tài khoản có quyền settings.view / settings.edit; server
 * cũng kiểm tra lại quyền đó ở từng endpoint (middleware/permission.js).
 */
/**
 * Một mục cấu hình banner (trang chủ học sinh / trang phụ huynh) trong thẻ
 * Cấu hình chung — hai banner dùng chung giao diện, khác bộ khóa site.*
 * theo `prefix` ("banner" | "parentBanner"). Nguyên yêu cầu 18/12/2026.
 */
function BannerConfigSection({ title, hint, prefix, cfg, patchCfg, canEdit, cfgSaving, pickImage, onToggle, titlePlaceholder, subtitlePlaceholder }) {
  const fileRef = useRef(null)
  const site = cfg.site
  const set = (key, v) => patchCfg((c) => { c.site[`${prefix}${key}`] = v; return c })
  return (
    <div className="border-t border-ink/10 pt-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm text-ink font-medium">{title}</div>
          <div className="text-[11px] text-[#8A7C63] leading-snug max-w-md">{hint}</div>
        </div>
        <ToggleSwitch checked={Boolean(site[`${prefix}Enabled`])} disabled={!canEdit || cfgSaving}
          onChange={(v) => onToggle(prefix, title, v)} />
      </div>
      {site[`${prefix}Enabled`] && (
        <div className="space-y-3 mt-3">
          {/* Xem trước đúng tỉ lệ banner thật */}
          <div className="relative w-full overflow-hidden rounded-2xl border border-ink/10 aspect-[21/6] bg-ink/5">
            {site[`${prefix}ImageUrl`]
              ? <img src={site[`${prefix}ImageUrl`]} alt={`Xem trước ${title}`} className="absolute inset-0 h-full w-full object-cover" />
              : <span className="absolute inset-0 bg-gradient-to-r from-teal-500 via-sky-500 to-indigo-500" />}
            {(site[`${prefix}Title`] || site[`${prefix}Subtitle`]) && (
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/25 to-transparent px-4 pb-3 pt-8">
                {site[`${prefix}Title`] && <span className="block font-display text-lg leading-tight text-white">{site[`${prefix}Title`]}</span>}
                {site[`${prefix}Subtitle`] && <span className="mt-0.5 block text-xs text-white/90">{site[`${prefix}Subtitle`]}</span>}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <GhostButton onClick={() => fileRef.current?.click()} disabled={!canEdit} className="!px-3 !py-1.5 text-xs rounded-lg">
              Chọn ảnh banner
            </GhostButton>
            {site[`${prefix}ImageUrl`] && (
              <button onClick={() => set('ImageUrl', '')} disabled={!canEdit}
                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-display font-semibold hover:bg-red-50 transition">
                <Trash2 className="w-3.5 h-3.5 inline mr-1" />Bỏ ảnh
              </button>
            )}
            <span className="text-[10px] text-[#B7A987]">Ảnh ngang (vd 1600×450), nhỏ hơn 3 MB. Khi lưu, server đẩy lên Supabase và chỉ giữ link. Không có ảnh thì hiện nền màu + chữ.</span>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; pickImage(f, (dataUrl) => set('ImageUrl', dataUrl), 3); e.target.value = '' }} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label>
              <span className={label}>Tiêu đề banner</span>
              <Input value={site[`${prefix}Title`] || ''} disabled={!canEdit} placeholder={titlePlaceholder}
                onChange={(v) => set('Title', v)} maxLength={120} />
            </label>
            <label>
              <span className={label}>Mô tả ngắn</span>
              <Input value={site[`${prefix}Subtitle`] || ''} disabled={!canEdit} placeholder={subtitlePlaceholder}
                onChange={(v) => set('Subtitle', v)} maxLength={200} />
            </label>
          </div>
          <label className="block">
            <span className={label}>Link khi bấm vào banner (để trống = không bấm được)</span>
            <Input value={site[`${prefix}LinkUrl`] || ''} disabled={!canEdit} placeholder="vd: #/categories hoặc https://…"
              onChange={(v) => set('LinkUrl', v)} maxLength={500} />
          </label>
        </div>
      )}
    </div>
  )
}

export default function AdminSettings({ user, showToast }) {
  const canView = hasUserPermission(user, 'settings.view')
  const canEdit = hasUserPermission(user, 'settings.edit')
  const canViewDemonKingBackgrounds = hasUserPermission(user, 'background_home_demon_king.view')
  const canAnimeTheme = user?.role === 'admin' && hasUserPermission(user, 'anime_theme.view')
  const { theme } = useTheme()

  /* ── 1. Đổi mật khẩu (giữ nguyên) ─────────────────────────────────────── */
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  /* ── 8. Dữ liệu cục bộ (giữ nguyên) ───────────────────────────────────── */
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

  const submit = async () => {
    setMsg(null)
    if (!cur) { setMsg({ type: 'er', text: 'Hãy nhập mật khẩu hiện tại.' }); return }
    if (next.length < 6) { setMsg({ type: 'er', text: 'Mật khẩu mới cần ít nhất 6 ký tự.' }); return }
    if (next !== again) { setMsg({ type: 'er', text: 'Mật khẩu nhập lại chưa khớp.' }); return }
    if (next === cur) { setMsg({ type: 'er', text: 'Mật khẩu mới cần khác mật khẩu hiện tại.' }); return }
    setBusy(true)
    try {
      await authService.changePassword(cur, next)
      setCur(''); setNext(''); setAgain('')
      setMsg({ type: 'ok', text: 'Đã đổi mật khẩu. Các máy khác phải đăng nhập lại; máy này vẫn dùng bình thường.' })
      showToast?.('Đã đổi mật khẩu')
      loadSessions()
    } catch (e) {
      setMsg({ type: 'er', text: e.message || 'Không đổi được mật khẩu.' })
    } finally { setBusy(false) }
  }

  const clearCache = async () => {
    try {
      await gameCache.clear()
      await readLocal()
      showToast?.('Đã xóa bộ nhớ đệm game đã tải')
    } catch (e) { showToast?.(e.message || 'Không xóa được cache', 'error') }
  }

  /* ── 3. Tình trạng hệ thống ───────────────────────────────────────────── */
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

  /* ── 2. Phiên đăng nhập ───────────────────────────────────────────────── */
  const [sessions, setSessions] = useState(null)
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [backupBusy, setBackupBusy] = useState(false)
  const [dangerScope, setDangerScope] = useState(null)
  const [dangerText, setDangerText] = useState('')
  const [dangerBusy, setDangerBusy] = useState(false)
  const isAdmin = user?.role === 'admin'

  const downloadBackup = async () => {
    setBackupBusy(true)
    try {
      const r = await systemService.backup()
      showToast?.(`Đã tải bản sao lưu ${r.name} (${fmtB(r.size)})`)
      loadLogs(1)
    } catch (e) {
      showToast?.(e.message || 'Không sao lưu được dữ liệu', 'error')
    } finally { setBackupBusy(false) }
  }

  const runDangerDelete = async () => {
    if (!dangerScope || dangerText.trim() !== dangerScope.phrase) return
    setDangerBusy(true)
    try {
      const r = await systemService.deleteData(dangerScope.id, dangerText.trim())
      showToast?.(`Đã xoá ${r?.total ?? 0} bản ghi — ${dangerScope.title.toLowerCase()}`)
      setDangerScope(null); setDangerText('')
      loadStatus(true); loadStorage(); loadLogs(1)
    } catch (e) {
      showToast?.(e.message || 'Không xoá được dữ liệu', 'error')
    } finally { setDangerBusy(false) }
  }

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
      await loadLogs(logPage)
    } catch (e) {
      showToast?.(e.message || 'Không thu hồi được phiên', 'error')
    } finally {
      setRevoking(false)
      setConfirmLogoutAll(false)
    }
  }

  /* ── 5. Quét URL game ─────────────────────────────────────────────────── */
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

  /* ── 6/7. Cấu hình + thông báo ────────────────────────────────────────── */
  const [cfg, setCfg] = useState(null)
  const [cfgLoading, setCfgLoading] = useState(false)
  const [cfgSaving, setCfgSaving] = useState(false)
  const [cfgError, setCfgError] = useState(null)
  const logoFileRef = useRef(null)
  const faviconFileRef = useRef(null)

  const loadConfig = useCallback(async () => {
    setCfgLoading(true); setCfgError(null)
    try {
      const loaded = await systemService.getConfig()
      if (loaded?.animeTheme) cacheAnimeTheme(loaded.animeTheme)
      setCfg(loaded)
    } catch (e) {
      setCfgError(e.message || 'Không đọc được cấu hình')
    } finally { setCfgLoading(false) }
  }, [])

  useEffect(() => { if (canView) loadConfig() }, [canView, loadConfig])

  const patchCfg = (fn) => setCfg((c) => (c ? fn(structuredClone(c)) : c))

  const saveConfig = async (patch) => {
    setCfgSaving(true)
    try {
      const r = await systemService.saveConfig(patch)
      if (patch?.animeTheme) cacheAnimeTheme(r.config?.animeTheme || patch.animeTheme)
      setCfg((c) => applySavedPatch(c, r.config, patch))
      showToast?.(r.changed?.length ? 'Đã lưu cấu hình' : 'Không có thay đổi để lưu')
      // Tên trang / logo / favicon / banner bảo trì có hiệu lực ngay trên toàn app.
      await loadSiteConfig({ force: true })
      // Màu giao diện áp ngay cho khu quản trị, không chờ tải lại trang.
      if (patch?.appearance) setAdminAppearance(r.config?.appearance)
      await loadLogs(logPage)
      return true
    } catch (e) {
      showToast?.(e.message || 'Không lưu được cấu hình', 'error')
      return false
    } finally { setCfgSaving(false) }
  }

  /**
   * Công tắc bật/tắt: bấm là gửi API lưu NGAY (không chờ nút "Lưu cấu hình"
   * ở đầu thẻ — nút đó nằm ngoài màn hình khi cuộn xuống nên admin bật bảo
   * trì/banner/đăng ký xong tưởng đã áp dụng mà trang web không nhận).
   * Chỉ gửi đúng khoá của công tắc (+ nội dung kèm theo nếu có) để không ghi
   * đè các ô đang sửa dở; lỗi thì trả công tắc về trạng thái cũ + toast rõ.
   */
  const saveToggle = async ({ patch, apply, rollback, label, onSaved }) => {
    if (!canEdit || cfgSaving || !cfg) return
    apply()
    setCfgSaving(true)
    try {
      const r = await systemService.saveConfig(patch)
      setCfg((c) => applySavedPatch(c, r.config, patch))
      await loadSiteConfig({ force: true })
      onSaved?.()
      showToast?.(label)
      loadLogs(logPage)
    } catch (e) {
      rollback()
      showToast?.(e.message || 'Không lưu được, đã trả về trạng thái cũ', 'error')
    } finally { setCfgSaving(false) }
  }

  /** Bật/tắt banner: gửi kèm ảnh/tiêu đề/mô tả/link đang trên màn hình để
   *  banner hiện đúng nội dung admin đang thấy, áp dụng ngay. */
  const toggleBanner = (prefix, title, v) => {
    if (!cfg) return
    const s = cfg.site
    saveToggle({
      patch: {
        site: {
          [`${prefix}Enabled`]: v,
          [`${prefix}ImageUrl`]: s[`${prefix}ImageUrl`] || '',
          [`${prefix}Title`]: s[`${prefix}Title`] || '',
          [`${prefix}Subtitle`]: s[`${prefix}Subtitle`] || '',
          [`${prefix}LinkUrl`]: s[`${prefix}LinkUrl`] || '',
        },
      },
      apply: () => patchCfg((c) => { c.site[`${prefix}Enabled`] = v; return c }),
      rollback: () => patchCfg((c) => { c.site[`${prefix}Enabled`] = !v; return c }),
      label: `Đã ${v ? 'bật' : 'tắt'} ${title} — áp dụng ngay`,
    })
  }

  /**
   * Ảnh nền trang chủ: bấm chọn là gửi API lưu ngay (không chờ nút
   * "Lưu cấu hình" ở đầu thẻ — nút đó nằm ngoài màn hình khi cuộn xuống
   * lưới ảnh nên admin chọn xong tưởng đã áp dụng mà home không đổi).
   * Chỉ gửi đúng 2 khoá nền để không ghi đè các ô cấu hình đang sửa dở;
   * lỗi thì trả lại lựa chọn cũ + toast báo rõ.
   */
  const saveHomeBackground = async (value, label) => {
    if (!cfg) return
    const prev = cfg.site.homeBackground
    await saveToggle({
      patch: { site: { homeBackground: value, homeBackgroundVersion: 1 } },
      apply: () => patchCfg((c) => { c.site.homeBackground = value; return c }),
      rollback: () => patchCfg((c) => { c.site.homeBackground = prev; return c }),
      label: `Đã áp dụng ảnh nền “${label}” — trang chủ nhận ngay`,
    })
  }

  /**
   * Bật/tắt Trợ lý AI. Server giữ cờ này ở system_config (ai.enabled) nên mọi thiết bị
   * dùng chung; TẮT là mọi tính năng AI báo "đang được cấu hình, chưa sử dụng được".
   */
  const saveAi = async () => {
    // Gửi kèm model đang chọn — server chỉ nhận đúng id trong danh sách cấu
    // hình sẵn (aiModelConfig), giá trị lạ bị đưa về mặc định của máy chủ.
    // Kèm ngưỡng điểm thấp: ô trống → null (chưa cấu hình, AI hỏi lại khi
    // được hỏi về điểm thấp); có số thì helper kẹp về 0–100 trước khi gửi.
    const ok = await saveConfig({
      ai: {
        enabled: Boolean(cfg?.ai?.enabled),
        model: cfg?.ai?.model || '',
        lowScoreThreshold: clampLowScoreThreshold(cfg?.ai?.lowScoreThreshold),
      },
    })
    if (ok) {
      // Widget AI cache 30 giây — xoá cache để trang đổi trạng thái ngay sau khi bật.
      invalidateAiAvailability()
      loadStatus(true)
    }
    return ok
  }

  /** Chọn ảnh từ máy → data-URL; server đổi thành link Supabase khi lưu.
   *  Logo/favicon tối đa 1 MB; banner trang chủ cho tới 3 MB (ảnh ngang lớn). */
  const pickImage = (file, apply, maxMb = 1) => {
    if (!file) return
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      showToast?.('Chỉ nhận ảnh PNG/JPG/WebP/GIF', 'error'); return
    }
    if (file.size > maxMb * 1024 * 1024) {
      showToast?.(`Ảnh quá lớn, tối đa ${maxMb} MB`, 'error'); return
    }
    const fr = new FileReader()
    fr.onload = () => apply(String(fr.result))
    fr.onerror = () => showToast?.('Không đọc được ảnh', 'error')
    fr.readAsDataURL(file)
  }

  /* ── 9. Nhật ký hoạt động ─────────────────────────────────────────────── */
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

  useEffect(() => { if (canView) loadLogs(1) }, [canView]) // eslint-disable-line react-hooks/exhaustive-deps

  const logActionOptions = useMemo(
    () => [{ value: 'all', label: 'Mọi hành động' }, ...Object.entries(ACTION_LABELS).map(([v, l]) => ({ value: v, label: l }))],
    [],
  )

  /* ── điều hướng nhanh ─────────────────────────────────────────────────── */
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const visibleGroups = GROUPS.filter((g) => {
    if (g.id === 'sec-anime') return canView && canAnimeTheme
    if (canView) return true
    return ['sec-account', 'sec-security', 'sec-local'].includes(g.id)
  })

  const st = status?.services || {}
  const stateOf = (s) => (s === 'ok' ? 'ok' : s === 'warn' ? 'warn' : s === 'error' ? 'error' : 'idle')

  return (
    <div className="space-y-4">
      <ManagementHeader
        title="Cài đặt"
        subtitle="Mật khẩu và phiên quản trị, tình trạng hệ thống, lưu trữ game, cấu hình chung và nhật ký thao tác."
      />

      <div className="flex flex-wrap gap-1.5 sticky top-0 z-10 bg-paper/90 backdrop-blur py-2 -my-1">
        {visibleGroups.map((g) => (
          <button key={g.id} onClick={() => jump(g.id)}
            className="px-2.5 py-1 rounded-md border border-ink/12 bg-white text-[11px] text-[#6B5F4B] hover:border-gold/60 hover:text-ink transition">
            {g.label}
          </button>
        ))}
      </div>

      {/* ── 1. TÀI KHOẢN ──────────────────────────────────────────────── */}
      <div id="sec-account" className="grid lg:grid-cols-2 gap-4 items-start scroll-mt-24">
        <Card title="Đổi mật khẩu" icon={ShieldCheck}
          hint="Đổi xong, mọi thiết bị đang đăng nhập bằng tài khoản này bị xuất trừ máy hiện tại (server thu hồi token cũ).">
          <div className="space-y-3">
            <label>
              <span className={label}>Mật khẩu hiện tại</span>
              <PasswordInput value={cur} onChange={(e) => setCur(e.target.value)} fieldClass={box} autoComplete="current-password" />
            </label>
            <label>
              <span className={label}>Mật khẩu mới (ít nhất 6 ký tự)</span>
              <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} fieldClass={box} autoComplete="new-password" />
            </label>
            <label>
              <span className={label}>Nhập lại mật khẩu mới</span>
              <PasswordInput value={again} onChange={(e) => setAgain(e.target.value)} fieldClass={box} autoComplete="new-password" />
            </label>
            <p className="text-[11px] text-[#8A7C63] bg-gold/10 border border-gold/25 rounded-md px-2.5 py-2 leading-snug">
              Cảnh báo: thao tác này đăng xuất mọi thiết bị khác đang dùng tài khoản này và được ghi vào nhật ký hoạt động.
            </p>
            {msg && <p className={`text-sm ${msg.type === 'ok' ? 'text-teal' : 'text-ticket'}`}>{msg.text}</p>}
            <div className="flex gap-2">
              <PrimaryButton onClick={submit} disabled={busy} className="!px-4 !py-2 text-sm rounded-lg">
                {busy ? 'Đang đổi...' : 'Đổi mật khẩu'}
              </PrimaryButton>
              <GhostButton onClick={() => { setCur(''); setNext(''); setAgain(''); setMsg(null) }}
                className="!px-4 !py-2 text-sm rounded-lg">Xóa form</GhostButton>
            </div>
          </div>
        </Card>

        <Card title="Tài khoản quản trị" icon={SlidersHorizontal}>
          <dl className="text-sm divide-y divide-ink/10">
            {[
              ['Họ tên đầy đủ', user?.fullName || user?.name],
              ['Số điện thoại', user?.phone || '—'],
              ['Tên đăng nhập', user?.username],
              ['Email', user?.email || '—'],
              ['Quyền', user?.role ? getRoleLabel(user.role) : '—'],
              ['Quyền cài đặt', canEdit ? 'Xem + sửa cấu hình' : canView ? 'Chỉ xem' : 'Không có'],
            ].map(([k, v]) => <Row key={k} k={k} v={v} />)}
          </dl>
          <p className="text-[11px] text-[#B7A987] mt-3 leading-snug">
            Hồ sơ cá nhân (avatar, sở thích) sửa ở mục <b>Hồ sơ</b>; phân quyền thành viên ở <b>Phân quyền</b>.
          </p>
        </Card>
      </div>

      {/* ── 2. BẢO MẬT / PHIÊN ĐĂNG NHẬP ──────────────────────────────── */}
      <Card id="sec-security" className="scroll-mt-24" title="Bảo mật tài khoản" icon={ShieldCheck}
        hint="Phiên đăng nhập lấy từ bảng refresh token thật của hệ thống (cookie HttpOnly + hash trong DB), không phải danh sách tự đặt."
        actions={
          <>
            <GhostButton onClick={loadSessions} className="!px-3 !py-1.5 text-xs rounded-lg">
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${sessionsLoading ? 'animate-spin' : ''}`} />Làm mới
            </GhostButton>
            <button onClick={() => setConfirmLogoutAll(true)} disabled={revoking || !(sessions?.total > 1)}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-display font-semibold hover:bg-red-50 disabled:opacity-40 transition">
              Đăng xuất thiết bị khác
            </button>
          </>
        }>
        {sessions?.error && <p className="text-sm text-ticket mb-2">{sessions.error}</p>}
        {!sessions && !sessionsLoading ? (
          <p className="text-sm text-[#8A7C63]">Chưa đọc được danh sách phiên.</p>
        ) : (
          <div className="space-y-2">
            <Row k="Số phiên đang hoạt động" v={sessions ? `${sessions.total}` : '—'} />
            {sessions?.current && (
              <div className="rounded-lg border border-teal/30 bg-teal/10 px-3 py-2 text-xs">
                <div className="font-semibold text-teal mb-0.5">Máy bạn đang dùng</div>
                <div className="text-ink">{deviceName(sessions.current.userAgent)}
                  {sessions.current.ip ? ` · IP ${sessions.current.ip}` : ''}</div>
                <div className="text-[#8A7C63]">Bắt đầu {fmtTime(sessions.current.createdAt)} · hết hạn {fmtTime(sessions.current.expiresAt)}</div>
              </div>
            )}
            {(sessions?.items || []).filter((s) => !s.current).length > 0 && (
              <ul className="divide-y divide-ink/10 border border-ink/10 rounded-lg overflow-hidden">
                {sessions.items.filter((s) => !s.current).map((s) => (
                  <li key={s.id} className="px-3 py-2 text-xs flex items-center justify-between gap-3 bg-white/70">
                    <span className="text-ink">{deviceName(s.userAgent)}{s.ip ? ` · IP ${s.ip}` : ''}</span>
                    <span className="text-[#8A7C63] shrink-0">từ {fmtTime(s.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {sessions && sessions.total <= 1 && (
              <p className="text-[11px] text-[#B7A987]">Chỉ có một thiết bị đang đăng nhập bằng tài khoản này.</p>
            )}
          </div>
        )}
      </Card>

      {/* ── 3. TÌNH TRẠNG HỆ THỐNG ─────────────────────────────────────── */}
      {canView && (
        <Card id="sec-system" className="scroll-mt-24" title="Tình trạng hệ thống" icon={Activity}
          hint="Kiểm tra qua Backend API. Secret key và chuỗi kết nối không bao giờ được gửi sang trình duyệt."
          actions={
            <GhostButton onClick={() => loadStatus(true)} className="!px-3 !py-1.5 text-xs rounded-lg">
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${statusLoading ? 'animate-spin' : ''}`} />Kiểm tra ngay
            </GhostButton>
          }>
          {statusError && (
            <p className="text-sm text-ticket mb-3 flex items-center gap-1.5">
              <XCircle className="w-4 h-4" />{statusError}
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-2">
            {[
              { k: 'Backend API', s: st.api, extra: st.api ? `uptime ${Math.round((st.api.uptimeSec || 0) / 60)} phút · node ${st.api.nodeVersion}` : '' },
              { k: 'MongoDB', s: st.mongo, extra: st.mongo ? `${st.mongo.dbName} · ${st.mongo.collections} collection` : '' },
              { k: 'Supabase Storage', s: st.storage, extra: st.storage ? `${st.storage.bucket} · ${st.storage.objects ?? 0} file HTML` : '' },
              { k: 'Tải file HTML game', s: st.html, extra: st.html?.checked ? `${st.html.checked} file thử tải · ${st.html.latencyMs}ms` : '' },
              { k: 'Trợ lý AI', s: st.ai, extra: st.ai ? (st.ai.checked
                ? `${st.ai.model || 'chưa rõ model'} · ${st.ai.provider || 'không rõ nguồn'}${st.ai.enabled ? '' : ' · công tắc đang tắt'}`
                : 'chưa kiểm tra — công tắc đang tắt nên Backend không gọi sang máy chủ AI') : '' },
            ].map((row) => (
              <div key={row.k} className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-ink">{row.k}</span>
                  <Pill state={statusLoading && !st.api ? 'loading' : stateOf(row.s?.state)}>
                    {statusLoading && !st.api ? 'Đang kiểm tra' : row.s?.label || 'Chưa kiểm tra'}
                  </Pill>
                </div>
                <div className="text-[11px] text-[#8A7C63] mt-1 leading-snug">
                  {row.s?.error ? <span className="text-ticket">{row.s.error}</span> : row.extra || ''}
                  {row.s?.latencyMs ? ` · ${row.s.latencyMs}ms` : ''}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#B7A987] mt-2.5">
            Lần kiểm tra gần nhất: {status ? fmtTime(status.checkedAt) : '—'}
            {status ? ` (tổng ${status.totalMs}ms)` : ''}. Kết quả giữ trong 10 giây để không dồn tải cho server.
          </p>
        </Card>
      )}

      {/* ── 3b. TRỢ LÝ AI ─────────────────────────────────────────────── */}
      {canView && (
        <Card id="sec-ai" className="scroll-mt-24" title="Trợ lý AI" icon={Sparkles}
          hint="AI chạy qua nhà cung cấp Groq (đám mây, miễn phí) và chỉ Backend API gọi tới — trình duyệt không biết khóa truy cập của nó. Bật công tắc bên dưới thì các tính năng AI mới hoạt động; chọn model ngay trong thẻ này."
          actions={
            canEdit && (
              <PrimaryButton disabled={cfgSaving || !cfg} onClick={saveAi} className="!px-4 !py-2 text-sm rounded-lg">
                {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình AI'}
              </PrimaryButton>
            )
          }>
          <div className="flex items-start justify-between gap-4 pb-2.5 border-b border-ink/10">
            <div className="min-w-0">
              <div className="text-sm text-ink font-medium">Cho phép dùng tính năng AI</div>
              <div className="text-[11px] text-[#8A7C63] leading-snug max-w-xl">
                Đang tắt = học sinh và giáo viên thấy thông báo “Trợ lý AI đang được cấu hình, chưa sử dụng được”
                ở mọi tính năng, và Backend không gửi yêu cầu nào sang máy chủ AI. Tắt không ảnh hưởng việc học,
                chơi game hay chấm điểm.
              </div>
            </div>
            <ToggleSwitch checked={Boolean(cfg?.ai?.enabled)} disabled={!canEdit || cfgSaving || !cfg}
              onChange={(v) => saveToggle({
                patch: { ai: { enabled: v } },
                apply: () => patchCfg((c) => { c.ai = { ...(c.ai || {}), enabled: v }; return c }),
                rollback: () => patchCfg((c) => { c.ai = { ...(c.ai || {}), enabled: !v }; return c }),
                label: v ? 'Đã bật Trợ lý AI — áp dụng ngay' : 'Đã tắt Trợ lý AI — áp dụng ngay',
                onSaved: () => { invalidateAiAvailability(); loadStatus(true) },
              })} />
          </div>
          {!cfg && (
            <p className="text-sm text-[#8A7C63] mt-2">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
          )}

          <div className="grid sm:grid-cols-2 gap-2 mt-3">
            <div className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-ink">Máy chủ AI</span>
                <Pill state={statusLoading && !st.ai ? 'loading' : stateOf(st.ai?.state)}>
                  {statusLoading && !st.ai ? 'Đang kiểm tra' : st.ai?.label || 'Chưa kiểm tra'}
                </Pill>
              </div>
              <div className="text-[11px] text-[#8A7C63] mt-1 leading-snug">
                {st.ai?.error ? <span className="text-ticket">{st.ai.error}</span> : st.ai?.detail || '—'}
                {st.ai?.latencyMs ? ` · ${st.ai.latencyMs}ms` : ''}
              </div>
            </div>
            <div className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
              <div className="text-sm text-ink">Model đang dùng</div>
              <div className="text-[11px] text-[#8A7C63] mt-1 leading-snug font-mono">
                {st.ai?.model || '—'}{st.ai?.provider ? ` · ${st.ai.provider}` : ''}
              </div>
              <div className="text-[10px] text-[#B7A987] mt-1 leading-snug">
                Model hiệu lực do máy chủ báo về — đổi ở mục “Chọn model AI” ngay bên dưới.
              </div>
            </div>
          </div>

          {/* Chọn model AI — chỉ áp dụng khi nhà cung cấp là Groq. Danh sách
              lấy từ cấu hình server trả về (cfg.ai.modelOptions), không chép
              cứng ở frontend. Chưa chọn model nào = dùng model mặc định của
              máy chủ (GROQ_MODEL). Bấm “Lưu cấu hình AI” ở đầu thẻ để áp dụng:
              backend đọc lựa chọn mới ngay ở lượt gọi kế tiếp. */}
          {st.ai?.provider === 'groq' && (
            <div className="mt-3">
              <div className="text-sm text-ink font-medium">Chọn model AI</div>
              <p className="text-[11px] text-[#8A7C63] leading-snug mt-0.5 max-w-xl">
                Mỗi model có hạn mức miễn phí riêng trong ngày — hết lượt ở model này thì đổi sang model khác là dùng tiếp được.
                Đổi xong bấm “Lưu cấu hình AI” ở đầu thẻ, model mới áp dụng ngay cho lượt hỏi tiếp theo, không cần khởi động lại máy chủ.
              </p>
              <div className="grid sm:grid-cols-3 gap-2 mt-2" role="radiogroup" aria-label="Chọn model AI">
                {(cfg?.ai?.modelOptions || []).map((m) => {
                  const selected = (cfg?.ai?.model || cfg.ai.modelOptions[0]?.id) === m.id
                  return (
                    <button key={m.id} type="button" role="radio" aria-checked={selected}
                      disabled={!canEdit || cfgSaving}
                      onClick={() => patchCfg((c) => { c.ai = { ...(c.ai || {}), model: m.id }; return c })}
                      className={`text-left rounded-lg border px-3 py-2.5 transition ${selected ? 'border-gold bg-gold/10 ring-1 ring-gold/50' : 'border-ink/10 bg-white/60 hover:border-ink/25'} ${!canEdit || cfgSaving ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm text-ink font-medium">{m.label}</span>
                        {selected && <span className="text-[10px] font-semibold text-gold-700 bg-gold/20 rounded px-1.5 py-0.5">Đang dùng</span>}
                      </div>
                      <div className="text-[10px] font-mono text-[#8A7C63] mt-0.5">{m.id}</div>
                      <div className="text-[11px] text-[#8A7C63] leading-snug mt-1">{m.note}</div>
                      <div className="text-[10px] text-[#B7A987] mt-1">{m.limits}</div>
                    </button>
                  )
                })}
              </div>
              {!(cfg?.ai?.modelOptions?.length) && (
                <p className="text-sm text-[#8A7C63] mt-2">{cfgLoading ? 'Đang tải danh sách model…' : 'Chưa đọc được danh sách model từ máy chủ.'}</p>
              )}
            </div>
          )}

          {/* Ngưỡng điểm thấp — khoá ai.lowScoreThreshold ở server (Backend
              của PR #74 đọc khi admin hỏi AI về "điểm thấp"). Ô trống = chưa
              cấu hình: AI hỏi lại ngưỡng thay vì tự đoán. Giá trị nhập được
              helper clampLowScoreThreshold chuẩn hoá (trống → null, số thì
              kẹp 0–100) ngay lúc gõ và một lần nữa trong saveAi trước khi
              gửi; server cũng tự kẹp lại khi lưu. */}
          <div className="mt-3">
            <div className="text-sm text-ink font-medium">Ngưỡng điểm thấp</div>
            <p className="text-[11px] text-[#8A7C63] leading-snug mt-0.5 max-w-xl">
              Học sinh có điểm kiểm tra dưới mức này được coi là điểm thấp khi bạn hỏi Trợ lý AI
              (chẳng hạn “học sinh nào có điểm kiểm tra thấp trong tháng này?”).
              Để trống nếu chưa muốn đặt — khi đó AI sẽ hỏi lại ngưỡng mỗi lần được hỏi về điểm thấp.
            </p>
            <div className="flex items-center gap-2 mt-2">
              <div className="w-28">
                <Input type="number" min={0} max={100} step={1}
                  value={cfg?.ai?.lowScoreThreshold ?? ''}
                  disabled={!canEdit || cfgSaving || !cfg}
                  placeholder="Chưa đặt"
                  onChange={(v) => patchCfg((c) => { c.ai = { ...(c.ai || {}), lowScoreThreshold: clampLowScoreThreshold(v) }; return c })} />
              </div>
              <span className="text-sm text-[#8A7C63]">điểm</span>
              {cfg && cfg?.ai?.lowScoreThreshold == null && (
                <span className="text-[11px] text-[#B7A987]">Chưa cấu hình</span>
              )}
            </div>
            <p className="text-[10px] text-[#B7A987] mt-1 leading-snug">
              Chỉ nhận số nguyên từ 0 đến 100 — gõ số ngoài khoảng sẽ tự đưa về biên gần nhất.
              Đặt xong bấm “Lưu cấu hình AI” ở đầu thẻ để áp dụng.
            </p>
          </div>

          <div className="mt-3 rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
            <div className="text-[11px] font-mono text-[#8A7C63] mb-1.5">Bốn tính năng dùng chung công tắc này</div>
            <ul className="text-[12px] text-ink leading-snug space-y-1">
              <li>· Trợ lý giải thích câu hỏi trong game (AI Bạn Học)</li>
              <li>· Chat trợ lý học tập ở trang chủ và trang học</li>
              <li>· Sinh câu hỏi bằng AI khi tạo game (chỉ giáo viên/admin)</li>
              <li>· Phân tích kết quả học tập (học sinh xem của mình, giáo viên xem của lớp)</li>
            </ul>
          </div>

          <p className="text-[11px] text-[#8A7C63] mt-2.5 leading-snug bg-gold/10 border border-gold/25 rounded-md px-2.5 py-2">
            Điểm, tỉ lệ đúng và xếp hạng luôn do hệ thống tính — AI chỉ diễn giải, không quyết định kết quả.
            AI hiện chạy qua Groq trên đám mây nên dùng được mọi nơi, không phụ thuộc máy nội bộ nào.
          </p>
        </Card>
      )}

      {/* ── 4. LƯU TRỮ GAME ───────────────────────────────────────────── */}
      {canView && (
        <Card id="sec-storage" className="scroll-mt-24" title="Lưu trữ game" icon={HardDrive}
          hint="Số liệu đếm trực tiếp từ MongoDB; dung lượng đọc từ metadata của Supabase Storage. Không có số liệu ước lượng."
          actions={
            <GhostButton onClick={loadStorage} className="!px-3 !py-1.5 text-xs rounded-lg">
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${storageLoading ? 'animate-spin' : ''}`} />Kiểm tra lại
            </GhostButton>
          }>
          {storageError && <p className="text-sm text-ticket mb-3">{storageError}</p>}
          {!storage && !storageLoading ? (
            <p className="text-sm text-[#8A7C63]">Chưa đọc được số liệu.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Metric value={storage?.templates?.total ?? '—'} label="Mẫu game (template)" />
                <Metric value={storage?.templates?.withHtml ?? '—'} label="Có file HTML"
                  hint={storage?.templates?.missingHtml ? `${storage.templates.missingHtml} thiếu HTML` : 'đủ'} />
                <Metric value={storage?.templates?.withThumbnail ?? '—'} label="Có thumbnail"
                  hint={storage?.templates?.missingThumbnail ? `${storage.templates.missingThumbnail} chưa có ảnh` : 'đủ'} />
                <Metric value={storage?.storage?.size != null ? fmtB(storage.storage.size) : '—'} label="Dung lượng Supabase"
                  hint={storage?.storage?.fileCount != null ? `${storage.storage.fileCount} file` : (storage?.storage?.error || '—')} />
              </div>
              <dl className="text-sm divide-y divide-ink/10 mt-3">
                <Row k="Trò chơi trong kho" v={storage?.games} />
                <Row k="Tài khoản" v={storage?.users} />
                <Row k="HTML lưu ở" v={storage ? `${storage.templates.htmlOn.supabase} Supabase · ${storage.templates.htmlOn.disk} đĩa · ${storage.templates.htmlOn.other} khác` : '—'} />
                <Row k="Nhà cung cấp lưu trữ" v={storage?.providerLabel} />
                <Row k="Trạng thái kết nối" v={
                  <Pill state={storage?.connected ? 'ok' : 'error'}>{storage?.connected ? 'Đang kết nối' : 'Chưa cấu hình / lỗi'}</Pill>
                } />
              </dl>
              {storage?.storage?.error && storage?.storage?.size == null && (
                <p className="text-[11px] text-ticket mt-2">{storage.storage.error}</p>
              )}
              {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && storage.provider && storage.provider !== 'supabase' && (
                <p className="text-[11px] text-[#B7A987] mt-2">
                  Nhà cung cấp lưu trữ hiện tại là {storage.providerLabel || storage.provider} — ô “Dung lượng Supabase” chỉ đo Supabase Storage nên hiện “—”, trang không tự ước lượng.
                </p>
              )}
              {storage && storage.storage?.size == null && storage.storage?.source !== 'supabase' && (!storage.provider || storage.provider === 'supabase') && (
                <p className="text-[11px] text-[#B7A987] mt-2">
                  Dung lượng hiển thị "—" vì không lấy được số liệu thật từ Supabase — trang không tự ước lượng.
                </p>
              )}
            </>
          )}
        </Card>
      )}

      {/* ── 5. KIỂM TRA DỮ LIỆU GAME ──────────────────────────────────── */}
      {canView && (
        <Card id="sec-scan" className="scroll-mt-24" title="Kiểm tra dữ liệu game" icon={Database}
          hint="Quét 20 template mỗi lần: kiểm link HTML và thumbnail có truy cập được không. Chỉ đọc — không xóa file, không sửa dữ liệu."
          actions={
            <PrimaryButton onClick={() => runScan(1, true)} disabled={scanning} className="!px-4 !py-2 text-sm rounded-lg">
              {scanning ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" />Đang quét…</> : 'Quét toàn bộ game'}
            </PrimaryButton>
          }>
          {scanError && <p className="text-sm text-ticket mb-3">{scanError}</p>}
          {!scan ? (
            <p className="text-sm text-[#8A7C63]">Chưa chạy lượt quét nào. Bấm "Quét toàn bộ game" để kiểm tra liên kết HTML/thumbnail trên Supabase.</p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Metric value={`${scan.checked}/${scan.total}`} label="Đã kiểm tra (trang này)" hint={fmtTime(scan.scannedAt)} />
                <Metric value={scan.summary?.ok ?? 0} label="HTML OK" />
                <Metric value={(scan.summary?.missing ?? 0) + (scan.summary?.not_found ?? 0) + (scan.summary?.http_error ?? 0) + (scan.summary?.unreachable ?? 0)} label="HTML có lỗi" />
                <Metric value={scan.summary?.noThumb ?? 0} label="Chưa có thumbnail" />
              </div>

              {/* Hai danh sách dưới đây suy từ `scan.items` của TRANG quét hiện
                  tại (runScan nạp 20 template/trang) — không phải toàn bộ
                  template trong hệ thống. Đổi trang quét thì danh sách đổi theo. */}
              {(() => {
                const missingThumb = (scan.items || []).filter((it) => it.thumb?.state === 'none')
                const missingHtml = (scan.items || []).filter((it) => it.html?.state === 'missing')
                const groups = [
                  { key: 'thumb', title: 'Template thiếu thumbnail', items: missingThumb, empty: 'Không có template nào thiếu thumbnail ở trang này.' },
                  { key: 'html', title: 'Template thiếu file HTML', items: missingHtml, empty: 'Không có template nào thiếu file HTML ở trang này.' },
                ]
                return (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {groups.map((g) => (
                      <div key={g.key} className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5">
                        <div className="text-sm text-ink font-medium">{g.title} ({g.items.length})</div>
                        {g.items.length === 0 ? (
                          <p className="text-[11px] text-[#8A7C63] mt-1.5 leading-snug">{g.empty}</p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 mt-2 max-h-32 overflow-y-auto pr-0.5">
                            {g.items.map((it) => (
                              <span key={it.id} title={it.name}
                                className="inline-flex max-w-full px-2 py-1 rounded-md border border-ink/12 bg-paper text-[11px] text-ink truncate">
                                {it.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              })()}

              <div className="overflow-x-auto -mx-4 px-4">
                <table className="w-full text-sm border-collapse min-w-[620px]">
                  <thead>
                    <tr className="text-left text-[11px] font-mono text-[#8A7C63] border-b border-ink/10">
                      <th className="py-2 pr-3 font-normal">Tên game</th>
                      <th className="py-2 pr-3 font-normal">HTML</th>
                      <th className="py-2 pr-3 font-normal">Thumbnail</th>
                      <th className="py-2 font-normal">Nguyên nhân</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(scan.items || []).map((it) => {
                      const bad = it.html.state !== 'ok'
                      const reason = it.html.reason || (it.thumb.state !== 'ok' && it.thumb.state !== 'none' ? it.thumb.reason : '')
                      return (
                        <tr key={it.id} className={`border-b border-ink/8 ${bad ? 'bg-ticket/5' : ''}`}>
                          <td className="py-2 pr-3 text-ink">{it.name}</td>
                          <td className="py-2 pr-3"><Pill state={stateOf(it.html.state === 'none' ? 'idle' : it.html.state)}>{it.html.label}</Pill></td>
                          <td className="py-2 pr-3"><Pill state={it.thumb.state === 'ok' ? 'ok' : it.thumb.state === 'none' ? 'idle' : stateOf(it.thumb.state)}>{it.thumb.label}</Pill></td>
                          <td className="py-2 text-[11px] text-[#8A7C63] max-w-[260px] truncate" title={reason}>{reason || '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {scan.totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#8A7C63]">Trang {scan.page}/{scan.totalPages}</span>
                  <div className="flex gap-2">
                    <GhostButton disabled={scan.page <= 1 || scanning} onClick={() => runScan(scan.page - 1)}
                      className="!px-3 !py-1.5 text-xs rounded-lg">Trước</GhostButton>
                    <GhostButton disabled={scan.page >= scan.totalPages || scanning} onClick={() => runScan(scan.page + 1)}
                      className="!px-3 !py-1.5 text-xs rounded-lg">Sau</GhostButton>
                  </div>
                </div>
              )}
              {scan.cached && <p className="text-[11px] text-[#B7A987]">Đang hiển thị kết quả của lượt quét trước (chống quét dồn).</p>}
            </div>
          )}
        </Card>
      )}

      {/* ── 6. THÔNG BÁO HỆ THỐNG ─────────────────────────────────────── */}
      {canView && (
        <Card id="sec-notify" className="scroll-mt-24" title="Thông báo hệ thống" icon={SlidersHorizontal}
          hint="Mỗi công tắc bên dưới đang thật sự chặn một luồng thông báo trong server. Bấm công tắc là lưu và áp dụng ngay, không cần bấm thêm nút lưu.">
          {!cfg ? (
            cfgLoading ? <p className="text-sm text-[#8A7C63]">Đang tải cấu hình…</p>
              : <p className="text-sm text-ticket">{cfgError || 'Không đọc được cấu hình thông báo.'}</p>
          ) : (
            <div className="divide-y divide-ink/10">
              {[
                ['push', 'Đẩy thông báo về điện thoại (Firebase)', 'Tắt thì vẫn xem được trong app, chỉ ngừng gửi push.'],
                ['realtime', 'Thông báo thời gian thực (socket)', 'Tắt thì danh sách chuông không tự cập nhật, phải tải lại trang.'],
                ['assignments', 'Bài tập mới gửi cho học sinh', 'Tắt thì giáo viên giao bài sẽ không tạo thông báo cho lớp.'],
                ['deadlineReminders', 'Nhắc bài tập sắp hết hạn', 'Tắt thì bộ đếm hạn nộp (chạy mỗi giờ) không gửi nhắc.'],
              ].map(([key, t, d]) => (
                <div key={key} className="flex items-start justify-between gap-4 py-2.5">
                  <div>
                    <div className="text-sm text-ink">{t}</div>
                    <div className="text-[11px] text-[#8A7C63] leading-snug">{d}</div>
                  </div>
                  <ToggleSwitch checked={Boolean(cfg.notifications?.[key])} disabled={!canEdit || cfgSaving}
                    onChange={(v) => saveToggle({
                      patch: { notifications: { [key]: v } },
                      apply: () => patchCfg((c) => { c.notifications[key] = v; return c }),
                      rollback: () => patchCfg((c) => { c.notifications[key] = !v; return c }),
                      label: `Đã ${v ? 'bật' : 'tắt'} “${t}” — áp dụng ngay`,
                    })} />
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ── 7. CẤU HÌNH CHUNG ─────────────────────────────────────────── */}
      {canView && (
        <Card id="sec-config" className="scroll-mt-24" title="Cấu hình chung" icon={SlidersHorizontal}
          hint="Lưu ở MongoDB (collection system_config) nên mọi thiết bị dùng chung — không nằm trong localStorage."
          actions={
            canEdit && (
              <PrimaryButton disabled={cfgSaving || !cfg}
                onClick={() => saveConfig({ site: cfg.site, maintenance: cfg.maintenance })}
                className="!px-4 !py-2 text-sm rounded-lg">
                {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình'}
              </PrimaryButton>
            )
          }>
          {!cfg ? (
            <p className="text-sm text-[#8A7C63]">{cfgLoading ? 'Đang tải cấu hình…' : 'Chưa có dữ liệu cấu hình.'}</p>
          ) : (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <label>
                  <span className={label}>Tên hệ thống</span>
                  <Input value={cfg.site.name} disabled={!canEdit} onChange={(v) => patchCfg((c) => { c.site.name = v; return c })} maxLength={120} />
                </label>
                <label>
                  <span className={label}>Liên hệ hỗ trợ</span>
                  <Input value={cfg.site.supportContact} disabled={!canEdit} placeholder="email hoặc số điện thoại"
                    onChange={(v) => patchCfg((c) => { c.site.supportContact = v; return c })} maxLength={120} />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  ['logoUrl', 'Logo', logoFileRef],
                  ['faviconUrl', 'Favicon', faviconFileRef],
                ].map(([key, t, ref]) => (
                  <div key={key}>
                    <span className={label}>{t}</span>
                    <div className="flex items-center gap-3">
                      <span className="w-12 h-12 rounded-lg border border-ink/12 bg-white grid place-items-center overflow-hidden shrink-0">
                        {cfg.site[key]
                          ? <img src={cfg.site[key]} alt={t} className="w-full h-full object-contain" />
                          : <span className="text-[10px] text-[#B7A987]">trống</span>}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <GhostButton onClick={() => ref.current?.click()} disabled={!canEdit} className="!px-3 !py-1.5 text-xs rounded-lg">
                          Chọn ảnh
                        </GhostButton>
                        {cfg.site[key] && (
                          <button onClick={() => patchCfg((c) => { c.site[key] = ''; return c })} disabled={!canEdit}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-display font-semibold hover:bg-red-50 transition">
                            <Trash2 className="w-3.5 h-3.5 inline mr-1" />Bỏ ảnh
                          </button>
                        )}
                      </div>
                      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; pickImage(f, (dataUrl) => patchCfg((c) => { c.site[key] = dataUrl; return c })); e.target.value = '' }} />
                    </div>
                    <p className="text-[10px] text-[#B7A987] mt-1">Ảnh nhỏ hơn 1 MB. Khi lưu, server đẩy lên Supabase và chỉ giữ link.</p>
                  </div>
                ))}
              </div>

              <div className="border-t border-ink/10 pt-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm text-ink font-medium">Chế độ bảo trì</div>
                    <div className="text-[11px] text-[#8A7C63] leading-snug max-w-md">
                      Bật thì mọi người dùng thấy băng thông báo ở đầu trang (kể cả học sinh). Khu quản trị vẫn vào được bình thường.
                      Bấm công tắc là lưu và áp dụng ngay cho trang web; sửa nội dung/dự kiến xong thì bấm “Lưu cấu hình” ở đầu thẻ.
                    </div>
                  </div>
                  <ToggleSwitch checked={Boolean(cfg.maintenance.enabled)} disabled={!canEdit || cfgSaving}
                    onChange={(v) => saveToggle({
                      // Gửi kèm nội dung đang gõ để băng bảo trì hiện đúng chữ trên màn hình.
                      patch: { maintenance: { enabled: v, message: cfg.maintenance.message || '', until: cfg.maintenance.until || '' } },
                      apply: () => patchCfg((c) => { c.maintenance.enabled = v; return c }),
                      rollback: () => patchCfg((c) => { c.maintenance.enabled = !v; return c }),
                      label: v ? 'Đã bật chế độ bảo trì — trang web hiện băng thông báo ngay' : 'Đã tắt chế độ bảo trì — trang web nhận ngay',
                    })} />
                </div>
                {cfg.maintenance.enabled && (
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <label>
                      <span className={label}>Nội dung thông báo</span>
                      <Input value={cfg.maintenance.message} disabled={!canEdit} placeholder="Hệ thống đang bảo trì định kỳ…"
                        onChange={(v) => patchCfg((c) => { c.maintenance.message = v; return c })} maxLength={300} />
                    </label>
                    <label>
                      <span className={label}>Dự kiến xong lúc</span>
                      <Input value={cfg.maintenance.until} disabled={!canEdit} placeholder="vd: 19:00 hôm nay"
                        onChange={(v) => patchCfg((c) => { c.maintenance.until = v; return c })} maxLength={60} />
                    </label>
                  </div>
                )}
              </div>

              {/* Banner trang chủ học sinh + banner trang phụ huynh
                  (Nguyên yêu cầu 18/12/2026) — hai bộ nội dung riêng. */}
              <BannerConfigSection
                title="Banner trang chủ"
                hint="Ảnh ngang lớn hiện dưới phần chào ở trang chủ học sinh (sự kiện, khai giảng, thông báo…). Tắt thì trang chủ giữ nguyên như cũ."
                prefix="banner"
                cfg={cfg} patchCfg={patchCfg} canEdit={canEdit} cfgSaving={cfgSaving} pickImage={pickImage} onToggle={toggleBanner}
                titlePlaceholder="vd: Chào năm học mới!"
                subtitlePlaceholder="vd: Tham gia sự kiện nhận quà mỗi ngày"
              />
              <BannerConfigSection
                title="Banner trang phụ huynh"
                hint="Ảnh ngang hiện dưới phần chào ở trang phụ huynh — nội dung riêng cho phụ huynh (họp phụ huynh, thông báo nhà trường…). Tắt thì trang phụ huynh giữ nguyên như cũ."
                prefix="parentBanner"
                cfg={cfg} patchCfg={patchCfg} canEdit={canEdit} cfgSaving={cfgSaving} pickImage={pickImage} onToggle={toggleBanner}
                titlePlaceholder="vd: Họp phụ huynh cuối kỳ"
                subtitlePlaceholder="vd: 8h sáng Chủ nhật tại hội trường"
              />

              {/* Ảnh nền trang chủ (Nguyên yêu cầu 21/12/2026) */}
              <div className="border-t border-ink/10 pt-3">
                <div className="text-sm text-ink font-medium">Ảnh nền trang chủ</div>
                <div className="text-[11px] text-[#8A7C63] leading-snug max-w-md mb-2">
                  Chọn ảnh thiên nhiên/chủ đề làm nền trang chủ học sinh, dán link ảnh riêng, hoặc tắt nền. Bấm vào ảnh là gửi lưu và áp dụng ngay cho trang chủ.
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ["school","Trường học cầu vồng (mặc định)"],["forest","Rừng cổ tích"],["hills","Đồi cỏ nắng"],["rainbow","Vườn cầu vồng"],["night","Đêm sao"],["sunmoon","Mặt trời & Mặt trăng"],["island","Đảo biển"],["volcano","Hoàng hôn núi lửa"],["alien","Hành tinh lạ"],["snow","Đồng tuyết"],["desert","Sa mạc ốc đảo"],["undersea","Đáy biển"],["waterfall","Thác nước"],["christmas","Giáng sinh"],
                    ...(canViewDemonKingBackgrounds ? DEMON_KING_HOME_BACKGROUNDS.map(({ id, name }) => [id, name]) : []),
                  ].map(([id,name]) => (
                    <button key={id} type="button" disabled={!canEdit || cfgSaving}
                      onClick={() => saveHomeBackground(id, name)} aria-pressed={normalizeHomeBackground(cfg.site.homeBackground) === id}
                      className={`rounded-xl overflow-hidden border-2 text-left transition ${normalizeHomeBackground(cfg.site.homeBackground) === id ? "border-emerald-500 ring-2 ring-emerald-200" : "border-ink/10 hover:border-gold/60"}`}>
                      <img src={id === "school" ? `${import.meta.env.BASE_URL}cd961dc9-a056-4831-9e6a-cb62ccbada3f.png` : homeBackgroundAssetPath(id, import.meta.env.BASE_URL)} alt={name} className="w-full aspect-video object-cover" loading="lazy" />
                      <span className="block px-2 py-1 text-xs text-ink">{name}{normalizeHomeBackground(cfg.site.homeBackground) === id ? " ✓ đang dùng" : ""}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-end gap-2 mt-2">
                  <label className="flex-1 min-w-[220px]">
                    <span className={label}>Hoặc link ảnh tuỳ chỉnh (https://…)</span>
                    <Input value={/^https:\/\//.test(cfg.site.homeBackground || "") ? cfg.site.homeBackground : ""} disabled={!canEdit}
                      placeholder="https://…/anh-nen.jpg"
                      onChange={(v) => patchCfg((c) => { c.site.homeBackground = v; return c })} maxLength={500} />
                  </label>
                  <button type="button" disabled={!canEdit || cfgSaving}
                    onClick={() => {
                      const v = String(cfg.site.homeBackground || '').trim()
                      if (!/^https:\/\/[^\s]+$/.test(v)) { showToast?.('Link ảnh phải bắt đầu bằng https://', 'error'); return }
                      saveHomeBackground(v, 'link tuỳ chỉnh')
                    }}
                    className="px-3 py-2 rounded-lg border text-sm border-emerald-500 text-emerald-700 bg-emerald-50 disabled:opacity-50">
                    {cfgSaving ? 'Đang lưu…' : 'Áp dụng link'}
                  </button>
                  <button type="button" disabled={!canEdit || cfgSaving}
                    onClick={() => saveHomeBackground("none", "Không nền")} aria-pressed={cfg.site.homeBackground === "none"}
                    className={`px-3 py-2 rounded-lg border text-sm ${cfg.site.homeBackground === "none" ? "border-emerald-500 text-emerald-700 bg-emerald-50" : "border-ink/15 text-ink"}`}>
                    Không nền{cfg.site.homeBackground === "none" ? " ✓" : ""}
                  </button>
                </div>
              </div>

              {/* Khóa/mở đăng ký tài khoản mới */}
              <div className="border-t border-ink/10 pt-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm text-ink font-medium">Cho phép đăng ký tài khoản mới</div>
                    <div className="text-[11px] text-[#8A7C63] leading-snug max-w-md">
                      Tắt thì học sinh không tự đăng ký được nữa (màn hình đăng ký hiện thông báo tạm khóa, server cũng chặn). Admin vẫn tạo tài khoản tay ở trang Người dùng bình thường.
                    </div>
                  </div>
                  <ToggleSwitch checked={cfg.site.registrationOpen !== false} disabled={!canEdit || cfgSaving}
                    onChange={(v) => saveToggle({
                      patch: { site: { registrationOpen: v } },
                      apply: () => patchCfg((c) => { c.site.registrationOpen = v; return c }),
                      rollback: () => patchCfg((c) => { c.site.registrationOpen = !v; return c }),
                      label: v ? 'Đã mở đăng ký tài khoản mới — áp dụng ngay' : 'Đã khóa đăng ký tài khoản mới — áp dụng ngay',
                    })} />
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ── 7b. GIAO DIỆN ─────────────────────────────────────────────── */}
      {canView && (
        <Card id="sec-appearance" className="scroll-mt-24" title="Giao diện" icon={Palette}
          hint="Chế độ Sáng/Tối áp dụng ngay, chỉ lưu trên máy này. Ba màu bên dưới lưu ở cấu hình hệ thống: áp dụng cho toàn bộ khu vực quản trị, mọi tài khoản giáo viên/quản trị. Để trống = màu mặc định theo chế độ Sáng/Tối."
          actions={
            canEdit && (
              <PrimaryButton disabled={cfgSaving || !cfg}
                onClick={() => saveConfig({ appearance: cfg.appearance })}
                className="!px-4 !py-2 text-sm rounded-lg">
                {cfgSaving ? 'Đang lưu…' : 'Lưu màu giao diện'}
              </PrimaryButton>
            )
          }>
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-ink/10">
            <div className="min-w-0">
              <div className="text-sm text-ink font-medium">Chế độ hiển thị</div>
              <div className="text-[11px] text-[#8A7C63] leading-snug">
                Đang dùng chế độ <b>{theme === 'dark' ? 'Tối' : 'Sáng'}</b> — bấm nút để đổi ngay.
                Áp cho cả trang chủ và khu quản trị trên máy này, không cần lưu.
              </div>
            </div>
            <ThemeToggle className="w-10 h-10 shrink-0 grid place-items-center rounded-lg border border-ink/15 bg-white text-ink hover:border-gold/60 transition" />
          </div>

          {!cfg ? (
            <p className="text-sm text-[#8A7C63] mt-3">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
          ) : (
            <div className="divide-y divide-ink/10">
              {[
                ['headerColor', 'Màu thanh Header', '#1d2327', 'Thanh ngang trên cùng của khu quản trị.'],
                ['sidebarColor', 'Màu Sidebar', '#1d2327', 'Cột menu bên trái và thanh điều hướng mobile.'],
                ['bodyColor', 'Màu nền Body', '#fffbf2', 'Nền vùng nội dung phía sau các panel.'],
              ].map(([key, t, def, d]) => {
                const val = cfg.appearance?.[key] || ''
                return (
                  <div key={key} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-[150px] flex-1">
                      <div className="text-sm text-ink">{t}</div>
                      <div className="text-[11px] text-[#8A7C63] leading-snug">{d}</div>
                      <div className="text-[11px] text-[#B7A987]">{val ? `Đang đặt: ${val}` : 'Đang dùng màu mặc định'}</div>
                    </div>
                    <input type="color" value={val || def} disabled={!canEdit || cfgSaving}
                      onChange={(e) => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: e.target.value }; return c })}
                      className="w-10 h-10 shrink-0 rounded-md border border-ink/15 bg-white p-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" />
                    <div className="w-28">
                      <Input value={val} placeholder={def} disabled={!canEdit || cfgSaving} maxLength={7}
                        onChange={(v) => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: v }; return c })} />
                    </div>
                    <button onClick={() => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: '' }; return c })}
                      disabled={!canEdit || cfgSaving || !val}
                      className="px-3 py-1.5 rounded-lg border border-ink/15 text-[#6B5F4B] text-xs font-display font-semibold hover:border-gold/60 disabled:opacity-40 transition">
                      Mặc định
                    </button>
                  </div>
                )
              })}
              <p className="text-[11px] text-[#B7A987] pt-2.5 leading-snug">
                Chỉ nhận mã màu dạng #RRGGBB — giá trị khác sẽ tự bị bỏ khi lưu. Đặt xong bấm “Lưu màu giao diện” ở đầu thẻ;
                màu mới áp dụng ngay cho khu quản trị.
              </p>
            </div>
          )}
        </Card>
      )}


      {/* ── ANIME THEME ÁP DỤNG LÊN WEB ─────────────────────────────── */}
      {canView && canAnimeTheme && (
        <Card id="sec-anime" className="scroll-mt-24" title="Anime Theme cho trang chủ, thông báo & loading" icon={Sparkles}
          hint="Chỉnh token rồi lưu API để áp dụng thật cho trang chủ, thông báo hệ thống và màn hình loading ban đầu trên mọi thiết bị. Chỉ admin có quyền anime_theme.view mới thấy và lưu được mục này."
          actions={
            canEdit && (
              <PrimaryButton disabled={cfgSaving || !cfg}
                onClick={() => saveConfig({ animeTheme: normalizeAnimeTheme(cfg.animeTheme) })}
                className="!px-4 !py-2 text-sm rounded-lg">
                {cfgSaving ? 'Đang lưu…' : 'Lưu & áp dụng'}
              </PrimaryButton>
            )
          }>
          {!cfg ? (
            <p className="text-sm text-[#8A7C63]">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
          ) : (() => {
            const at = normalizeAnimeTheme(cfg.animeTheme)
            const setAt = (patch) => patchCfg((c) => {
              const cur = normalizeAnimeTheme(c.animeTheme)
              // Chọn gói/kéo token/bật áp dụng/chọn Vòng triệu hồi là ý định
              // dùng theme: tự bật "Bật trên web". Trước đây applyToast bật
              // nhưng enabled tắt nên toast không đổi màu như ảnh Nguyên báo.
              const activate = patch.enabled === undefined && (
                patch.applyHome === true || patch.applyToast === true || patch.loadingStyle === 'summon'
                || 'preset' in patch || ['hue', 'sat', 'light', 'contrast', 'speed'].some((k) => k in patch)
              )
              c.animeTheme = { ...cur, ...patch, ...(activate ? { enabled: true } : {}) }
              return c
            })
            return (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    ['enabled', 'Bật trên web', 'Tắt thì trang chủ/thông báo về giao diện gốc.'],
                    ['applyHome', 'Trang chủ', 'Chỉ chỉnh tốc độ Sao Vàng; ảnh nền, nút, chữ và nhân vật giữ nguyên màu mặc định.'],
                    ['applyToast', 'Thông báo hệ thống', 'Áp màu/tốc độ cho SystemToast khu quản trị.'],
                  ].map(([key, title, desc]) => (
                    <div key={key} className="flex items-start justify-between gap-3 rounded-xl border border-ink/10 bg-white/60 p-3">
                      <div>
                        <div className="text-sm font-medium text-ink">{title}</div>
                        <div className="text-[11px] text-[#8A7C63] leading-snug">{desc}</div>
                      </div>
                      <ToggleSwitch checked={Boolean(at[key])} disabled={!canEdit || cfgSaving}
                        onChange={(v) => setAt({ [key]: v })} />
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-sm font-medium text-ink mb-2">Loading ban đầu khi mở web</div>
                  <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Kiểu loading ban đầu">
                    {[
                      ['current', 'Loading hiện tại', 'Sao Vàng chạy + vòng tiến trình %.'],
                      ['summon', 'Vòng triệu hồi Anime Theme', 'Vòng rune triệu hồi theo màu/tốc độ theme đang chọn.'],
                    ].map(([value, title, desc]) => (
                      <button key={value} type="button" role="radio" aria-checked={at.loadingStyle === value}
                        disabled={!canEdit || cfgSaving} onClick={() => setAt({ loadingStyle: value })}
                        className={`text-left rounded-xl border p-3 transition disabled:opacity-50 ${at.loadingStyle === value ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20' : 'border-ink/15 bg-white/60 hover:border-gold/60'}`}>
                        <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ink">
                          {title}<span aria-hidden="true">{at.loadingStyle === value ? '●' : '○'}</span>
                        </span>
                        <span className="block mt-1 text-[11px] text-[#8A7C63] leading-snug">{desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-ink mb-2">Gói theme sẵn</div>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((preset) => (
                      <button key={preset.id} type="button" disabled={!canEdit || cfgSaving} title={preset.note}
                        onClick={() => setAt({
                          preset: preset.id,
                          hue: preset.theme['--tk-hue'], sat: preset.theme['--tk-sat'],
                          light: preset.theme['--tk-light'], contrast: preset.theme['--tk-contrast'],
                          speed: preset.theme['--tk-speed'],
                        })}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${at.preset === preset.id ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-ink/15 bg-white text-ink hover:border-gold/60'}`}>
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                  {[
                    ['hue', 'Sắc màu', -180, 180, 1, '°'],
                    ['sat', 'Độ bão hoà', 0, 2, 0.01, '×'],
                    ['light', 'Độ sáng', 0.5, 1.5, 0.01, '×'],
                    ['contrast', 'Tương phản', 0.7, 1.6, 0.01, '×'],
                    ['speed', 'Tốc độ animation', 0.25, 3, 0.05, '×'],
                  ].map(([key, title, min, max, step, unit]) => (
                    <label key={key} className="block">
                      <span className="flex justify-between text-xs text-ink mb-1">
                        <b>{title}</b><span className="font-mono">{at[key]}{unit}</span>
                      </span>
                      <input type="range" min={min} max={max} step={step} value={at[key]}
                        disabled={!canEdit || cfgSaving}
                        onChange={(e) => setAt({ [key]: Number(e.target.value), preset: 'tuỳ chỉnh' })}
                        className="w-full accent-emerald-600" />
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <GhostButton onClick={() => showToast?.('Đây là thông báo hệ thống theo Anime Theme đang chỉnh', 'info', { animeTheme: { ...at, enabled: true, applyToast: true } })}
                    className="!px-4 !py-2 text-sm rounded-lg">Thử thông báo</GhostButton>
                  <a href="#/dashboard/anime-theme"
                    className="px-4 py-2 rounded-lg border border-ink/15 bg-white text-sm font-semibold text-ink hover:border-gold/60">
                    Mở Anime Theme Studio
                  </a>
                </div>
                <p className="text-[11px] text-[#B7A987] leading-snug">
                  Chọn gói/kéo thanh trượt sẽ tự bật “Bật trên web”; “Thử thông báo” xem ngay bản nháp. Bấm “Lưu &amp; áp dụng” để ghi API, web nhận qua public-config và loading lần mở sau dùng kiểu đã chọn.
                </p>
              </div>
            )
          })()}
        </Card>
      )}

      {/* ── 8. DỮ LIỆU CỤC BỘ (giữ nguyên) ────────────────────────────── */}
      <Card id="sec-local" className="scroll-mt-24" title="Dữ liệu game trên máy này" icon={HardDrive}
        hint="Tiến độ chơi và cache game đã tải nằm trong trình duyệt. Xóa cache không ảnh hưởng tiến độ đã đồng bộ lên máy chủ.">
        {!local ? (
          <p className="text-sm text-[#8A7C63]">Đang đo dung lượng…</p>
        ) : (
          <div className="space-y-2 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[#8A7C63]">localStorage ({local.keys === null ? 'không đọc được' : `${local.keys} khóa`})</span>
              <span className="font-mono text-ink">{local.keys === null ? '—' : fmtB(local.bytes)} / ~5 MB</span>
            </div>
            {local.keys !== null && (
              <div className="h-1.5 rounded-full bg-ink/10 overflow-hidden">
                <div className="h-full bg-teal/60" style={{ width: `${Math.min(100, (local.bytes / 5242880) * 100).toFixed(1)}%` }} />
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 pt-1">
              <span className="text-[#8A7C63]">Cache game đã tải ({local.cache ? `${local.cache.count} bản` : '—'})</span>
              <span className="font-mono text-ink">{local.cache ? fmtB(local.cache.size) : '—'}</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <GhostButton onClick={readLocal} className="!px-4 !py-2 text-sm rounded-lg">Đo lại</GhostButton>
              <button onClick={clearCache} disabled={!local.cache?.count}
                className="px-4 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-display font-semibold hover:bg-red-50 disabled:opacity-40 transition">
                Xóa bộ nhớ đệm game
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* ── VÙNG NGUY HIỂM ─────────────────────────────────────────────── */}
      {canView && (
        <Card id="sec-danger" className="scroll-mt-24 border-l-4 border-l-red-400" title="Vùng nguy hiểm" icon={TriangleAlert}
          hint="Sao lưu trước khi xoá. Mọi thao tác ở đây chỉ tài khoản admin thực hiện được, phải gõ đúng cụm xác nhận và đều ghi nhật ký. Xoá xong không hoàn tác được.">
          {!isAdmin ? (
            <p className="text-sm text-[#8A7C63]">Chỉ tài khoản <b>admin</b> mới sao lưu hoặc xoá dữ liệu tại đây.</p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal/25 bg-teal/5 p-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink">Sao lưu toàn bộ dữ liệu</div>
                  <p className="text-[11px] text-[#8A7C63] leading-snug">Tải file JSON gồm mọi collection dữ liệu. Không gồm mật khẩu, phiên đăng nhập, token hay khóa bí mật.</p>
                </div>
                <PrimaryButton onClick={downloadBackup} disabled={backupBusy || dangerBusy} className="!px-4 !py-2 text-sm rounded-lg shrink-0">
                  {backupBusy ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Download className="w-4 h-4 mr-1.5" />}
                  {backupBusy ? 'Đang sao lưu…' : 'Tải bản sao lưu'}
                </PrimaryButton>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {DANGER_SCOPES.map((scope) => (
                  <div key={scope.id} className="rounded-xl border border-red-200 bg-red-50/40 p-3 flex flex-col gap-2">
                    <div className="text-sm font-semibold text-red-700">{scope.title}</div>
                    <p className="text-[11px] text-[#8A7C63] leading-snug flex-1">{scope.desc}</p>
                    <button onClick={() => { setDangerScope(scope); setDangerText('') }} disabled={dangerBusy || backupBusy}
                      className="self-start px-3 py-1.5 rounded-lg border-2 border-red-300 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-40 transition">
                      <Trash2 className="w-3.5 h-3.5 inline mr-1" />{scope.title}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ── 9. NHẬT KÝ HOẠT ĐỘNG ──────────────────────────────────────── */}
      {/* {canView && (
        <Card id="sec-logs" className="scroll-mt-24" title="Nhật ký hoạt động" icon={History}
          hint="Các thao tác: đăng nhập/đăng xuất, tạo–sửa–xóa game, người dùng, vai trò, quyền, cấu hình. Không ghi mật khẩu hay token."
          actions={
            <GhostButton onClick={() => loadLogs(1)} className="!px-3 !py-1.5 text-xs rounded-lg">
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${logLoading ? 'animate-spin' : ''}`} />Làm mới
            </GhostButton>
          }>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2 mb-3">
            <Input value={logKeyword} placeholder="Tìm tên, đối tượng…" onChange={(v) => setLogKeyword(v)} />
            <Select value={logAction} onChange={setLogAction} options={logActionOptions} />
            <Input type="date" value={logFrom} onChange={(v) => setLogFrom(v)} />
            <Input type="date" value={logTo} onChange={(v) => setLogTo(v)} />
            <PrimaryButton onClick={() => loadLogs(1)} disabled={logLoading} className="!px-4 !py-2 text-sm rounded-lg">
              <Search className="w-4 h-4 mr-1.5" />Tìm
            </PrimaryButton>
          </div>

          {logLoading && !logs ? (
            <p className="text-sm text-[#8A7C63] flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Đang đọc nhật ký…</p>
          ) : !logs?.data?.items?.length ? (
            <EmptyState icon={<History />} title="Chưa có nhật ký phù hợp"
              subtitle="Thao tác của quản trị sẽ xuất hiện ở đây ngay sau khi thực hiện. Đổi bộ lọc hoặc bấm Làm mới." />
          ) : (
            <>
              <ul className="divide-y divide-ink/10">
                {logs.data.items.map((r) => (
                  <li key={r.id} className="py-2 flex items-start gap-3">
                    <span className="mt-0.5 shrink-0"><Pill state={r.result === 'fail' ? 'error' : 'ok'}>{r.result === 'fail' ? 'Thất bại' : 'Thành công'}</Pill></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-ink">{actionLabel(r.action)}
                        {r.target && <span className="text-[#8A7C63]"> · {r.target}</span>}
                      </div>
                      <div className="text-[11px] text-[#8A7C63] truncate">
                        {r.actorName}{r.actorRole ? ` (${getRoleLabel(r.actorRole)})` : ''}{r.message ? ` — ${r.message}` : ''}
                      </div>
                    </div>
                    <span className="text-[11px] text-[#B7A987] shrink-0 font-mono">{fmtTime(r.at)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between gap-3 mt-3 text-xs">
                <span className="text-[#8A7C63]">
                  {logs.pagination?.total ?? logs.data.total} bản ghi · trang {logs.data.page}/{logs.data.totalPages}
                </span>
                <div className="flex gap-2">
                  <GhostButton disabled={logPage <= 1 || logLoading} onClick={() => loadLogs(logPage - 1)}
                    className="!px-3 !py-1.5 text-xs rounded-lg">Trước</GhostButton>
                  <GhostButton disabled={logPage >= (logs.data.totalPages || 1) || logLoading} onClick={() => loadLogs(logPage + 1)}
                    className="!px-3 !py-1.5 text-xs rounded-lg">Sau</GhostButton>
                </div>
              </div>
            </>
          )}
        </Card>
      )} */}

      <ConfirmModal open={Boolean(dangerScope)} title={dangerScope?.title || ''}
        message={dangerScope ? `${dangerScope.desc} Thao tác không thể hoàn tác. Hãy tải bản sao lưu trước nếu còn cần dữ liệu.` : ''}
        confirmLabel={dangerScope?.title || 'Xóa'} danger busy={dangerBusy}
        confirmDisabled={!dangerScope || dangerText.trim() !== dangerScope.phrase}
        onConfirm={runDangerDelete}
        onClose={() => { if (!dangerBusy) { setDangerScope(null); setDangerText('') } }}>
        {dangerScope && (
          <label className="block mb-4">
            <span className={label}>Gõ đúng <b className="text-red-600">{dangerScope.phrase}</b> để xác nhận</span>
            <Input value={dangerText} onChange={setDangerText} placeholder={dangerScope.phrase} autoComplete="off" />
          </label>
        )}
      </ConfirmModal>

      <ConfirmModal open={confirmLogoutAll} title="Đăng xuất mọi thiết bị khác?"
        message={`${sessions?.total ? sessions.total - 1 : 0} phiên còn lại sẽ bị thu hồi ngay. Máy bạn đang dùng vẫn giữ được phiên. thao tác này được ghi vào nhật ký.`}
        confirmLabel="Đăng xuất các máy khác" danger
        onConfirm={revokeOthers} onClose={() => setConfirmLogoutAll(false)} />
    </div>
  )
}

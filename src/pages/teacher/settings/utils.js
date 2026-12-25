import { ACTION_LABELS } from './constants.js'

/**
 * Sau khi lưu một phần cấu hình, chỉ đồng bộ đúng các khoá vừa gửi từ bản
 * server trả về vào state — KHÔNG thay toàn bộ cfg bằng bản server, vì các
 * thẻ khác (model AI, màu giao diện…) có thể đang sửa dở chưa lưu và sẽ bị
 * mất trắng nếu thay cả cục.
 */
export function applySavedPatch(cfg, saved, patch) {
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
export function fmtB(n) {
  const v = Number(n) || 0
  if (v < 1024) return `${v} B`
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`
  return `${(v / 1024 / 1024).toFixed(2)} MB`
}

/** "2026-11-01T09:12:00.000Z" → "09:12 01/11" (giờ máy người xem). */
export function fmtTime(iso, withDate = true) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  if (!withDate) return `${hh}:${mm}`
  return `${hh}:${mm} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** User-Agent → nhãn thiết bị ngắn cho danh sách phiên. */
export function deviceName(ua) {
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

export const stateOf = (s) => (s === 'ok' ? 'ok' : s === 'warn' ? 'warn' : s === 'error' ? 'error' : 'idle')

export const actionLabel = (a) => ACTION_LABELS[a] || a

import { useCallback, useEffect, useState } from 'react'
import { systemService } from '../../../../services/api.js'
import { cacheAnimeTheme, loadSiteConfig } from '../../../../lib/siteConfig.js'
import { setAdminAppearance } from '../../../../lib/hooks.js'
import { applySavedPatch } from '../utils.js'

export function useSystemConfig({ canView, canEdit, showToast, reloadLogs }) {
  const [cfg, setCfg] = useState(null)
  const [cfgLoading, setCfgLoading] = useState(false)
  const [cfgSaving, setCfgSaving] = useState(false)
  const [cfgError, setCfgError] = useState(null)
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
      await reloadLogs()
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
      reloadLogs()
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

  return { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveConfig, saveToggle, toggleBanner, saveHomeBackground, pickImage }
}

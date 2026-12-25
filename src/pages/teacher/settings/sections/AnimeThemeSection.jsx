import { Sparkles } from 'lucide-react'
import { PrimaryButton, GhostButton, ToggleSwitch } from '../../../../components/ui'
import { PRESETS } from '../../anime-theme/theme/theme.js'
import { normalizeAnimeTheme } from '../../../../lib/animeTheme.js'
import { Card } from '../components.jsx'

export default function AnimeThemeSection({ canEdit, config, showToast }) {
  const { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveConfig } = config
  return (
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
  )
}

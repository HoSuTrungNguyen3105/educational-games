import { Sparkles } from 'lucide-react'
import { Button, Input, ToggleSwitch } from "../../../../components/ui";
import { PRESETS } from '../../anime-theme/theme/theme.js'
import { normalizeAnimeTheme } from '../../../../lib/animeTheme.js'
import { Card } from '../components.jsx'

export default function AnimeThemeSection({ canEdit, config, showToast }) {
  const { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveConfig } = config
  return (
    <Card id="sec-anime" className="anime-theme-section__card" title="Anime Theme cho trang chủ, thông báo & loading" icon={Sparkles}
      hint="Chỉnh token rồi lưu API để áp dụng thật cho trang chủ, thông báo hệ thống và màn hình loading ban đầu trên mọi thiết bị. Chỉ admin có quyền anime_theme.view mới thấy và lưu được mục này."
      actions={
        canEdit && (
          <Button variant="primary" disabled={cfgSaving || !cfg}
            onClick={() => saveConfig({ animeTheme: normalizeAnimeTheme(cfg.animeTheme) })}
            className="anime-theme-section__card--2">
            {cfgSaving ? 'Đang lưu…' : 'Lưu & áp dụng'}
          </Button>
        )
      }>
      {!cfg ? (
        <p className="anime-theme-section__text admin-muted-text">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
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
          <div className="anime-theme-section__block">
            <div className="anime-theme-section__grid">
              {[
                ['enabled', 'Bật trên web', 'Tắt thì trang chủ/thông báo về giao diện gốc.'],
                ['applyHome', 'Trang chủ', 'Chỉ chỉnh tốc độ Sao Vàng; ảnh nền, nút, chữ và nhân vật giữ nguyên màu mặc định.'],
                ['applyToast', 'Thông báo hệ thống', 'Áp màu/tốc độ cho SystemToast khu quản trị.'],
              ].map(([key, title, desc]) => (
                <div key={key} className="anime-theme-section__layout admin-flex-row admin-bg-surface">
                  <div>
                    <div className="anime-theme-section__text--2">{title}</div>
                    <div className="anime-theme-section__text--3 admin-muted-text">{desc}</div>
                  </div>
                  <ToggleSwitch checked={Boolean(at[key])} disabled={!canEdit || cfgSaving}
                    onChange={(v) => setAt({ [key]: v })} />
                </div>
              ))}
            </div>
            <div>
              <div className="anime-theme-section__text--4">Loading ban đầu khi mở web</div>
              <div className="anime-theme-section__grid--2" role="radiogroup" aria-label="Kiểu loading ban đầu">
                {[
                  ['current', 'Loading hiện tại', 'Sao Vàng chạy + vòng tiến trình %.'],
                  ['summon', 'Vòng triệu hồi Anime Theme', 'Vòng rune triệu hồi theo màu/tốc độ theme đang chọn.'],
                ].map(([value, title, desc]) => (
                  <Button key={value} type="button" role="radio" aria-checked={at.loadingStyle === value}
                    disabled={!canEdit || cfgSaving} onClick={() => setAt({ loadingStyle: value })}
                    className={`anime-theme-section__button ${at.loadingStyle === value ? "anime-theme-section__button--2 admin-bg-surface admin-accent-surface" : "anime-theme-section__button--3 admin-bg-surface"}`}>
                    <span className="anime-theme-section__text--5 admin-flex-row">
                      {title}<span aria-hidden="true">{at.loadingStyle === value ? '●' : '○'}</span>
                    </span>
                    <span className="anime-theme-section__text--6 admin-muted-text">{desc}</span>
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <div className="anime-theme-section__text--4">Gói theme sẵn</div>
              <div className="anime-theme-section__layout--2 admin-flex-row">
                {PRESETS.map((preset) => (
                  <Button key={preset.id} type="button" disabled={!canEdit || cfgSaving} title={preset.note}
                    onClick={() => setAt({
                      preset: preset.id,
                      hue: preset.theme['--tk-hue'], sat: preset.theme['--tk-sat'],
                      light: preset.theme['--tk-light'], contrast: preset.theme['--tk-contrast'],
                      speed: preset.theme['--tk-speed'],
                    })}
                    className={`anime-theme-section__button--4 ${at.preset === preset.id ? "anime-theme-section__button--5 admin-bg-surface admin-accent-surface" : "anime-theme-section__button--6 admin-bg-surface"}`}>
                    {preset.name}
                  </Button>
                ))}
              </div>
            </div>
            <div className="anime-theme-section__grid--3">
              {[
                ['hue', 'Sắc màu', -180, 180, 1, '°'],
                ['sat', 'Độ bão hoà', 0, 2, 0.01, '×'],
                ['light', 'Độ sáng', 0.5, 1.5, 0.01, '×'],
                ['contrast', 'Tương phản', 0.7, 1.6, 0.01, '×'],
                ['speed', 'Tốc độ animation', 0.25, 3, 0.05, '×'],
              ].map(([key, title, min, max, step, unit]) => (
                <label key={key} className="anime-theme-section__label">
                  <span className="anime-theme-section__text--7 admin-flex-row">
                    <b>{title}</b><span className="anime-theme-section__text--8">{at[key]}{unit}</span>
                  </span>
                  <Input variant="plain" eventChange type="range" min={min} max={max} step={step} value={at[key]}
                    disabled={!canEdit || cfgSaving}
                    onChange={(e) => setAt({ [key]: Number(e.target.value), preset: 'tuỳ chỉnh' })}
                    className="anime-theme-section__field" />
                </label>
              ))}
            </div>
            <div className="anime-theme-section__layout--2 admin-flex-row">
              <Button variant="ghost" onClick={() => showToast?.('Đây là thông báo hệ thống theo Anime Theme đang chỉnh', 'info', { animeTheme: { ...at, enabled: true, applyToast: true } })}
                className="anime-theme-section__ghost-button">Thử thông báo</Button>
              <a href="#/dashboard/anime-theme"
                className="anime-theme-section__link admin-bg-surface">
                Mở Anime Theme Studio
              </a>
            </div>
            <p className="anime-theme-section__text--9 admin-muted-text">
              Chọn gói/kéo thanh trượt sẽ tự bật “Bật trên web”; “Thử thông báo” xem ngay bản nháp. Bấm “Lưu &amp; áp dụng” để ghi API, web nhận qua public-config và loading lần mở sau dùng kiểu đã chọn.
            </p>
          </div>
        )
      })()}
    </Card>
  )
}

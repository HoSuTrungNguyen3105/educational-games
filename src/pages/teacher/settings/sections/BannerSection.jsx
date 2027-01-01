import { useRef, useState } from 'react'
import { Button, Input, ToggleSwitch } from "../../../../components/ui";
import { Trash2, Image } from 'lucide-react'
import { DEMON_KING_HOME_BACKGROUNDS, homeBackgroundAssetPath, normalizeHomeBackground } from '../../../../lib/homeBackgrounds.js'
import { label } from '../constants.js'
import { Card } from '../components.jsx'

function BannerConfigSection({ title, hint, prefix, cfg, patchCfg, canEdit, cfgSaving, pickImage, onToggle, titlePlaceholder, subtitlePlaceholder }) {
  const fileRef = useRef(null)
  const site = cfg.site
  const set = (key, v) => patchCfg((c) => { c.site[`${prefix}${key}`] = v; return c })
  return (
    <div className="banner-section__panel">
      <div className="banner-section__layout admin-flex-row">
        <div>
          <div className="banner-section__text">{title}</div>
          <div className="banner-section__text--2 admin-muted-text">{hint}</div>
        </div>
        <ToggleSwitch checked={Boolean(site[`${prefix}Enabled`])} disabled={!canEdit || cfgSaving}
          onChange={(v) => onToggle(prefix, title, v)} />
      </div>
      {site[`${prefix}Enabled`] && (
        <div className="banner-section__block">
          {/* Xem trước đúng tỉ lệ banner thật */}
          <div className="banner-section__panel--2 admin-relative admin-bg-surface admin-accent-surface">
            {site[`${prefix}ImageUrl`]
              ? <img src={site[`${prefix}ImageUrl`]} alt={`Xem trước ${title}`} className="banner-section__image" />
              : <span className="banner-section__text--3 admin-gradient-surface admin-bg-surface" />}
            {(site[`${prefix}Title`] || site[`${prefix}Subtitle`]) && (
              <span className="banner-section__text--4 admin-gradient-surface admin-gradient-dark admin-bg-surface">
                {site[`${prefix}Title`] && <span className="banner-section__text--5 admin-white-text">{site[`${prefix}Title`]}</span>}
                {site[`${prefix}Subtitle`] && <span className="banner-section__text--6">{site[`${prefix}Subtitle`]}</span>}
              </span>
            )}
          </div>
          <div className="banner-section__layout--2 admin-flex-row">
            <Button variant="ghost" onClick={() => fileRef.current?.click()} disabled={!canEdit} className="banner-section__ghost-button">
              Chọn ảnh banner
            </Button>
            {site[`${prefix}ImageUrl`] && (
              <Button onClick={() => set('ImageUrl', '')} disabled={!canEdit}
                className="banner-section__button admin-border-danger">
                <Trash2 className="banner-section__trash2" />Bỏ ảnh
              </Button>
            )}
            <span className="banner-section__text--7 admin-muted-text">Ảnh ngang (vd 1600×450), nhỏ hơn 3 MB. Khi lưu, server đẩy lên Supabase và chỉ giữ link. Không có ảnh thì hiện nền màu + chữ.</span>
            <Input variant="plain" eventChange ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="banner-section__field"
              onChange={(e) => { const f = e.target.files?.[0]; pickImage(f, (dataUrl) => set('ImageUrl', dataUrl), 3); e.target.value = '' }} />
          </div>
          <div className="banner-section__grid">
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
          <label className="banner-section__label">
            <span className={label}>Link khi bấm vào banner (để trống = không bấm được)</span>
            <Input value={site[`${prefix}LinkUrl`] || ''} disabled={!canEdit} placeholder="vd: #/categories hoặc https://…"
              onChange={(v) => set('LinkUrl', v)} maxLength={500} />
          </label>
        </div>
      )}
    </div>
  )
}

export default function BannerSection({ canEdit, canViewDemonKingBackgrounds, showToast, config }) {
  const { cfg, cfgLoading, cfgSaving, patchCfg, saveConfig, toggleBanner, saveHomeBackground, pickImage } = config
  const [draft, setDraft] = useState(null) // null = chưa gõ gì
  const saved = cfg?.site?.homeBackground || ''
  const linkDraft = draft ?? (/^https:\/\//.test(saved) ? saved : '')
  return (
    <Card id="sec-banner" className="banner-section__card" title="Banner & ảnh nền" icon={Image}
      hint="Công tắc và ảnh nền áp dụng ngay. Sửa ảnh, tiêu đề, link banner xong thì bấm “Lưu cấu hình”."
      actions={
        canEdit && (
          <Button variant="primary" disabled={cfgSaving || !cfg}
            onClick={() => saveConfig({ site: cfg.site, maintenance: cfg.maintenance })}
            className="banner-section__card--2">
            {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình'}
          </Button>
        )
      }>
      {!cfg ? (
        <p className="banner-section__text--8 admin-muted-text">{cfgLoading ? 'Đang tải cấu hình…' : 'Chưa có dữ liệu cấu hình.'}</p>
      ) : (
        <div className="banner-section__block--2">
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
          <div className="banner-section__panel">
            <div className="banner-section__text">Ảnh nền trang chủ</div>
            <div className="banner-section__text--9 admin-muted-text">
              Chọn ảnh thiên nhiên/chủ đề làm nền trang chủ học sinh, dán link ảnh riêng, hoặc tắt nền. Bấm vào ảnh là gửi lưu và áp dụng ngay cho trang chủ.
            </div>
            <div className="banner-section__grid--2">
              {[
                ["season-auto","Theo mùa (tự động)"],["season-tet","Tết / Xuân"],["season-summer","Hè biển xanh"],["season-autumn","Thu khai giảng"],["season-winter","Đông Giáng sinh"],["school","Trường học cầu vồng (mặc định)"],["forest","Rừng cổ tích"],["hills","Đồi cỏ nắng"],["rainbow","Vườn cầu vồng"],["night","Đêm sao"],["sunmoon","Mặt trời & Mặt trăng"],["island","Đảo biển"],["volcano","Hoàng hôn núi lửa"],["alien","Hành tinh lạ"],["snow","Đồng tuyết"],["desert","Sa mạc ốc đảo"],["undersea","Đáy biển"],["waterfall","Thác nước"],["christmas","Giáng sinh"],
                ...(canViewDemonKingBackgrounds ? DEMON_KING_HOME_BACKGROUNDS.map(({ id, name }) => [id, name]) : []),
              ].map(([id,name]) => (
                <Button key={id} type="button" disabled={!canEdit || cfgSaving}
                  onClick={() => saveHomeBackground(id, name)} aria-pressed={normalizeHomeBackground(cfg.site.homeBackground) === id}
                  className={`banner-section__button--2 admin-outline-button ${normalizeHomeBackground(cfg.site.homeBackground) === id ? "banner-section__button--3" : "banner-section__button--4"}`}>
                  <img src={id === "school" ? `${import.meta.env.BASE_URL}cd961dc9-a056-4831-9e6a-cb62ccbada3f.png` : homeBackgroundAssetPath(id, import.meta.env.BASE_URL)} alt={name} className="banner-section__image--2" loading="lazy" />
                  <span className="banner-section__text--10">{name}{normalizeHomeBackground(cfg.site.homeBackground) === id ? " ✓ đang dùng" : ""}</span>
                </Button>
              ))}
            </div>
            <div className="banner-section__layout--3 admin-flex-row">
              <label className="banner-section__label--2 admin-flex-grow">
                <span className={label}>Hoặc link ảnh tuỳ chỉnh (https://…)</span>
                <Input value={linkDraft} disabled={!canEdit}
                  placeholder="https://…/anh-nen.jpg"
                  onChange={setDraft} maxLength={500} />
              </label>
              <Button type="button" disabled={!canEdit || cfgSaving}
                onClick={() => {
                  const v = linkDraft.trim()
                  if (!/^https:\/\/[^\s]+$/.test(v)) { showToast?.('Link ảnh phải bắt đầu bằng https://', 'error'); return }
                  saveHomeBackground(v, 'link tuỳ chỉnh')
                }}
                className="banner-section__button--5 admin-bg-surface admin-accent-surface">
                {cfgSaving ? 'Đang lưu…' : 'Áp dụng link'}
              </Button>
              <Button type="button" disabled={!canEdit || cfgSaving}
                onClick={() => saveHomeBackground("none", "Không nền")} aria-pressed={cfg.site.homeBackground === "none"}
                className={`banner-section__button--6 ${cfg.site.homeBackground === "none" ? "banner-section__button--7 admin-bg-surface admin-accent-surface" : "banner-section__button--8"}`}>
                Không nền{cfg.site.homeBackground === "none" ? " ✓" : ""}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

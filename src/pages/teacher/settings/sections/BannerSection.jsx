import { useRef, useState } from 'react'
import { Trash2, Image } from 'lucide-react'
import { DEMON_KING_HOME_BACKGROUNDS, homeBackgroundAssetPath, normalizeHomeBackground } from '../../../../lib/homeBackgrounds.js'
import { PrimaryButton, GhostButton, ToggleSwitch, Input } from '../../../../components/ui'
import { label } from '../constants.js'
import { Card } from '../components.jsx'

function BannerConfigSection({ title, hint, prefix, cfg, patchCfg, canEdit, cfgSaving, pickImage, onToggle, titlePlaceholder, subtitlePlaceholder }) {
  const fileRef = useRef(null)
  const site = cfg.site
  const set = (key, v) => patchCfg((c) => { c.site[`${prefix}${key}`] = v; return c })
  return (
    <div className="edu-border-t edu-border-ink-10 edu-pt-3">
      <div className="edu-flex edu-items-start edu-justify-between edu-gap-4">
        <div>
          <div className="edu-text-sm edu-text-ink edu-font-medium">{title}</div>
          <div className="edu-text-11px edu-text-8a7c63 edu-leading-snug edu-max-w-md">{hint}</div>
        </div>
        <ToggleSwitch checked={Boolean(site[`${prefix}Enabled`])} disabled={!canEdit || cfgSaving}
          onChange={(v) => onToggle(prefix, title, v)} />
      </div>
      {site[`${prefix}Enabled`] && (
        <div className="edu-space-y-3 edu-mt-3">
          {/* Xem trước đúng tỉ lệ banner thật */}
          <div className="edu-relative edu-w-full edu-overflow-hidden edu-rounded-2xl edu-border edu-border-ink-10 edu-aspect-21-6 edu-bg-ink-5">
            {site[`${prefix}ImageUrl`]
              ? <img src={site[`${prefix}ImageUrl`]} alt={`Xem trước ${title}`} className="edu-absolute edu-inset-0 edu-h-full edu-w-full edu-object-cover" />
              : <span className="edu-absolute edu-inset-0 edu-bg-gradient-to-r edu-from-teal-500 edu-via-sky-500 edu-to-indigo-500" />}
            {(site[`${prefix}Title`] || site[`${prefix}Subtitle`]) && (
              <span className="edu-absolute edu-inset-x-0 edu-bottom-0 edu-bg-gradient-to-t edu-from-black-55 edu-via-black-25 edu-to-transparent edu-px-4 edu-pb-3 edu-pt-8">
                {site[`${prefix}Title`] && <span className="edu-block edu-font-display edu-text-lg edu-leading-tight edu-text-white">{site[`${prefix}Title`]}</span>}
                {site[`${prefix}Subtitle`] && <span className="edu-mt-0-5-f8e47d edu-block edu-text-xs edu-text-white-90">{site[`${prefix}Subtitle`]}</span>}
              </span>
            )}
          </div>
          <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
            <GhostButton onClick={() => fileRef.current?.click()} disabled={!canEdit} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
              Chọn ảnh banner
            </GhostButton>
            {site[`${prefix}ImageUrl`] && (
              <button onClick={() => set('ImageUrl', '')} disabled={!canEdit}
                className="edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-display edu-font-semibold edu-hover-bg-red-50 edu-transition">
                <Trash2 className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />Bỏ ảnh
              </button>
            )}
            <span className="edu-text-10px edu-text-b7a987">Ảnh ngang (vd 1600×450), nhỏ hơn 3 MB. Khi lưu, server đẩy lên Supabase và chỉ giữ link. Không có ảnh thì hiện nền màu + chữ.</span>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="edu-hidden"
              onChange={(e) => { const f = e.target.files?.[0]; pickImage(f, (dataUrl) => set('ImageUrl', dataUrl), 3); e.target.value = '' }} />
          </div>
          <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3">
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
          <label className="edu-block">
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
    <Card id="sec-banner" className="edu-scroll-mt-24" title="Banner & ảnh nền" icon={Image}
      hint="Công tắc và ảnh nền áp dụng ngay. Sửa ảnh, tiêu đề, link banner xong thì bấm “Lưu cấu hình”."
      actions={
        canEdit && (
          <PrimaryButton disabled={cfgSaving || !cfg}
            onClick={() => saveConfig({ site: cfg.site, maintenance: cfg.maintenance })}
            className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
            {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình'}
          </PrimaryButton>
        )
      }>
      {!cfg ? (
        <p className="edu-text-sm edu-text-8a7c63">{cfgLoading ? 'Đang tải cấu hình…' : 'Chưa có dữ liệu cấu hình.'}</p>
      ) : (
        <div className="edu-space-y-4">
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
          <div className="edu-border-t edu-border-ink-10 edu-pt-3">
            <div className="edu-text-sm edu-text-ink edu-font-medium">Ảnh nền trang chủ</div>
            <div className="edu-text-11px edu-text-8a7c63 edu-leading-snug edu-max-w-md edu-mb-2">
              Chọn ảnh thiên nhiên/chủ đề làm nền trang chủ học sinh, dán link ảnh riêng, hoặc tắt nền. Bấm vào ảnh là gửi lưu và áp dụng ngay cho trang chủ.
            </div>
            <div className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-2">
              {[
                ["school","Trường học cầu vồng (mặc định)"],["forest","Rừng cổ tích"],["hills","Đồi cỏ nắng"],["rainbow","Vườn cầu vồng"],["night","Đêm sao"],["sunmoon","Mặt trời & Mặt trăng"],["island","Đảo biển"],["volcano","Hoàng hôn núi lửa"],["alien","Hành tinh lạ"],["snow","Đồng tuyết"],["desert","Sa mạc ốc đảo"],["undersea","Đáy biển"],["waterfall","Thác nước"],["christmas","Giáng sinh"],
                ...(canViewDemonKingBackgrounds ? DEMON_KING_HOME_BACKGROUNDS.map(({ id, name }) => [id, name]) : []),
              ].map(([id,name]) => (
                <button key={id} type="button" disabled={!canEdit || cfgSaving}
                  onClick={() => saveHomeBackground(id, name)} aria-pressed={normalizeHomeBackground(cfg.site.homeBackground) === id}
                  className={`edu-rounded-xl edu-overflow-hidden edu-border-2 edu-text-left edu-transition ${normalizeHomeBackground(cfg.site.homeBackground) === id ? "edu-border-emerald-500 edu-ring-2 edu-ring-emerald-200" : "edu-border-ink-10 edu-hover-border-gold-60"}`}>
                  <img src={id === "school" ? `${import.meta.env.BASE_URL}cd961dc9-a056-4831-9e6a-cb62ccbada3f.png` : homeBackgroundAssetPath(id, import.meta.env.BASE_URL)} alt={name} className="edu-w-full edu-aspect-video edu-object-cover" loading="lazy" />
                  <span className="edu-block edu-px-2 edu-py-1 edu-text-xs edu-text-ink">{name}{normalizeHomeBackground(cfg.site.homeBackground) === id ? " ✓ đang dùng" : ""}</span>
                </button>
              ))}
            </div>
            <div className="edu-flex edu-flex-wrap edu-items-end edu-gap-2 edu-mt-2-2c9310">
              <label className="edu-flex-1 edu-min-w-220px">
                <span className={label}>Hoặc link ảnh tuỳ chỉnh (https://…)</span>
                <Input value={linkDraft} disabled={!canEdit}
                  placeholder="https://…/anh-nen.jpg"
                  onChange={setDraft} maxLength={500} />
              </label>
              <button type="button" disabled={!canEdit || cfgSaving}
                onClick={() => {
                  const v = linkDraft.trim()
                  if (!/^https:\/\/[^\s]+$/.test(v)) { showToast?.('Link ảnh phải bắt đầu bằng https://', 'error'); return }
                  saveHomeBackground(v, 'link tuỳ chỉnh')
                }}
                className="edu-px-3 edu-py-2 edu-rounded-lg edu-border edu-text-sm edu-border-emerald-500 edu-text-emerald-700 edu-bg-emerald-50 edu-disabled-opacity-50">
                {cfgSaving ? 'Đang lưu…' : 'Áp dụng link'}
              </button>
              <button type="button" disabled={!canEdit || cfgSaving}
                onClick={() => saveHomeBackground("none", "Không nền")} aria-pressed={cfg.site.homeBackground === "none"}
                className={`edu-px-3 edu-py-2 edu-rounded-lg edu-border edu-text-sm ${cfg.site.homeBackground === "none" ? "edu-border-emerald-500 edu-text-emerald-700 edu-bg-emerald-50" : "edu-border-ink-15 edu-text-ink"}`}>
                Không nền{cfg.site.homeBackground === "none" ? " ✓" : ""}
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

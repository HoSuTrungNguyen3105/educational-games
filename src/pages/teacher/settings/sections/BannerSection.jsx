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

export default function BannerSection({ canEdit, canViewDemonKingBackgrounds, showToast, config }) {
  const { cfg, cfgLoading, cfgSaving, patchCfg, saveConfig, toggleBanner, saveHomeBackground, pickImage } = config
  const [draft, setDraft] = useState(null) // null = chưa gõ gì
  const saved = cfg?.site?.homeBackground || ''
  const linkDraft = draft ?? (/^https:\/\//.test(saved) ? saved : '')
  return (
    <Card id="sec-banner" className="scroll-mt-24" title="Banner & ảnh nền" icon={Image}
      hint="Công tắc và ảnh nền áp dụng ngay. Sửa ảnh, tiêu đề, link banner xong thì bấm “Lưu cấu hình”."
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
        </div>
      )}
    </Card>
  )
}

import { useRef } from 'react'
import { SlidersHorizontal, Trash2 } from 'lucide-react'
import { PrimaryButton, GhostButton, ToggleSwitch, Input } from '../../../../components/ui'
import { label } from '../constants.js'
import { Card } from '../components.jsx'

export default function GeneralSection({ canEdit, config }) {
  const { cfg, cfgLoading, cfgSaving, patchCfg, saveConfig, saveToggle, pickImage } = config
  const logoFileRef = useRef(null)
  const faviconFileRef = useRef(null)
  return (
    <Card id="sec-config" className="edu-scroll-mt-24" title="Cấu hình chung" icon={SlidersHorizontal}
      hint="Lưu ở MongoDB (collection system_config) nên mọi thiết bị dùng chung — không nằm trong localStorage."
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
          <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3">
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

          <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3">
            {[
              ['logoUrl', 'Logo', logoFileRef],
              ['faviconUrl', 'Favicon', faviconFileRef],
            ].map(([key, t, ref]) => (
              <div key={key}>
                <span className={label}>{t}</span>
                <div className="edu-flex edu-items-center edu-gap-3">
                  <span className="edu-w-12 edu-h-12 edu-rounded-lg edu-border edu-border-ink-12 edu-bg-white edu-grid edu-place-items-center edu-overflow-hidden edu-shrink-0">
                    {cfg.site[key]
                      ? <img src={cfg.site[key]} alt={t} className="edu-w-full edu-h-full edu-object-contain" />
                      : <span className="edu-text-10px edu-text-b7a987">trống</span>}
                  </span>
                  <div className="edu-flex edu-flex-wrap edu-gap-2">
                    <GhostButton onClick={() => ref.current?.click()} disabled={!canEdit} className="edu-imp-px-3 edu-imp-py-1-5 edu-text-xs edu-rounded-lg">
                      Chọn ảnh
                    </GhostButton>
                    {cfg.site[key] && (
                      <button onClick={() => patchCfg((c) => { c.site[key] = ''; return c })} disabled={!canEdit}
                        className="edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-display edu-font-semibold edu-hover-bg-red-50 edu-transition">
                        <Trash2 className="edu-w-3-5 edu-h-3-5 edu-inline edu-mr-1" />Bỏ ảnh
                      </button>
                    )}
                  </div>
                  <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="edu-hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; pickImage(f, (dataUrl) => patchCfg((c) => { c.site[key] = dataUrl; return c })); e.target.value = '' }} />
                </div>
                <p className="edu-text-10px edu-text-b7a987 edu-mt-1-cc2c9a">Ảnh nhỏ hơn 1 MB. Khi lưu, server đẩy lên Supabase và chỉ giữ link.</p>
              </div>
            ))}
          </div>

          <div className="edu-border-t edu-border-ink-10 edu-pt-3">
            <div className="edu-flex edu-items-start edu-justify-between edu-gap-4">
              <div>
                <div className="edu-text-sm edu-text-ink edu-font-medium">Chế độ bảo trì</div>
                <div className="edu-text-11px edu-text-8a7c63 edu-leading-snug edu-max-w-md">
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
              <div className="edu-grid edu-sm-grid-cols-2 edu-gap-3 edu-mt-3">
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

          {/* Khóa/mở đăng ký tài khoản mới */}
          <div className="edu-border-t edu-border-ink-10 edu-pt-3">
            <div className="edu-flex edu-items-start edu-justify-between edu-gap-4">
              <div>
                <div className="edu-text-sm edu-text-ink edu-font-medium">Cho phép đăng ký tài khoản mới</div>
                <div className="edu-text-11px edu-text-8a7c63 edu-leading-snug edu-max-w-md">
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
  )
}

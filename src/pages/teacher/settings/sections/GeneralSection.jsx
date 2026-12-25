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
  )
}

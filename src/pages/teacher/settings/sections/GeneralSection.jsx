import { useRef } from 'react'
import { Button, Input, ToggleSwitch } from "../../../../components/ui";
import { SlidersHorizontal, Trash2 } from 'lucide-react'
import { label } from '../constants.js'
import { Card } from '../components.jsx'

export default function GeneralSection({ canEdit, config }) {
  const { cfg, cfgLoading, cfgSaving, patchCfg, saveConfig, saveToggle, pickImage } = config
  const logoFileRef = useRef(null)
  const faviconFileRef = useRef(null)
  return (
    <Card id="sec-config" className="general-section__card" title="Cấu hình chung" icon={SlidersHorizontal}
      hint="Lưu ở MongoDB (collection system_config) nên mọi thiết bị dùng chung — không nằm trong localStorage."
      actions={
        canEdit && (
          <Button variant="primary" disabled={cfgSaving || !cfg}
            onClick={() => saveConfig({ site: cfg.site, maintenance: cfg.maintenance })}
            className="general-section__card--2">
            {cfgSaving ? 'Đang lưu…' : 'Lưu cấu hình'}
          </Button>
        )
      }>
      {!cfg ? (
        <p className="general-section__text admin-muted-text">{cfgLoading ? 'Đang tải cấu hình…' : 'Chưa có dữ liệu cấu hình.'}</p>
      ) : (
        <div className="general-section__block">
          <div className="general-section__grid">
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

          <div className="general-section__grid">
            {[
              ['logoUrl', 'Logo', logoFileRef],
              ['faviconUrl', 'Favicon', faviconFileRef],
            ].map(([key, t, ref]) => (
              <div key={key}>
                <span className={label}>{t}</span>
                <div className="general-section__layout admin-flex-row">
                  <span className="general-section__badge admin-bg-surface">
                    {cfg.site[key]
                      ? <img src={cfg.site[key]} alt={t} className="general-section__image" />
                      : <span className="general-section__text--2 admin-muted-text">trống</span>}
                  </span>
                  <div className="general-section__layout--2 admin-flex-row">
                    <Button variant="ghost" onClick={() => ref.current?.click()} disabled={!canEdit} className="general-section__ghost-button">
                      Chọn ảnh
                    </Button>
                    {cfg.site[key] && (
                      <Button onClick={() => patchCfg((c) => { c.site[key] = ''; return c })} disabled={!canEdit}
                        className="general-section__button admin-border-danger">
                        <Trash2 className="general-section__trash2" />Bỏ ảnh
                      </Button>
                    )}
                  </div>
                  <Input variant="plain" eventChange ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="general-section__field"
                    onChange={(e) => { const f = e.target.files?.[0]; pickImage(f, (dataUrl) => patchCfg((c) => { c.site[key] = dataUrl; return c })); e.target.value = '' }} />
                </div>
                <p className="general-section__text--3 admin-muted-text">Ảnh nhỏ hơn 1 MB. Khi lưu, server đẩy lên Supabase và chỉ giữ link.</p>
              </div>
            ))}
          </div>

          <div className="general-section__panel">
            <div className="general-section__layout--3 admin-flex-row">
              <div>
                <div className="general-section__text--4">Chế độ bảo trì</div>
                <div className="general-section__text--5 admin-muted-text">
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
              <div className="general-section__grid--2">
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
          <div className="general-section__panel">
            <div className="general-section__layout--3 admin-flex-row">
              <div>
                <div className="general-section__text--4">Cho phép đăng ký tài khoản mới</div>
                <div className="general-section__text--5 admin-muted-text">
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

import { Palette } from 'lucide-react'
import { Button, Input, ThemeToggle } from "../../../../components/ui";
import { useTheme } from '../../../../lib/hooks.js'
import { Card } from '../components.jsx'

export default function AppearanceSection({ canEdit, config }) {
  const { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveConfig } = config
  const { theme } = useTheme()
  return (
    <Card id="sec-appearance" className="appearance-section__card" title="Giao diện" icon={Palette}
      hint="Chế độ Sáng/Tối áp dụng ngay, chỉ lưu trên máy này. Ba màu bên dưới lưu ở cấu hình hệ thống: áp dụng cho toàn bộ khu vực quản trị, mọi tài khoản giáo viên/quản trị. Để trống = màu mặc định theo chế độ Sáng/Tối."
      actions={
        canEdit && (
          <Button variant="primary" disabled={cfgSaving || !cfg}
            onClick={() => saveConfig({ appearance: cfg.appearance })}
            className="appearance-section__card--2">
            {cfgSaving ? 'Đang lưu…' : 'Lưu màu giao diện'}
          </Button>
        )
      }>
      <div className="appearance-section__layout admin-flex-row">
        <div className="appearance-section__block admin-min-width-zero">
          <div className="appearance-section__text">Chế độ hiển thị</div>
          <div className="appearance-section__text--2 admin-muted-text">
            Đang dùng chế độ <b>{theme === 'dark' ? 'Tối' : 'Sáng'}</b> — bấm nút để đổi ngay.
            Áp cho cả trang chủ và khu quản trị trên máy này, không cần lưu.
          </div>
        </div>
        <ThemeToggle className="appearance-section__theme-toggle admin-bg-surface" />
      </div>

      {!cfg ? (
        <p className="appearance-section__text--3 admin-muted-text">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
      ) : (
        <div className="appearance-section__block--2">
          {[
            ['headerColor', 'Màu thanh Header', '#1d2327', 'Thanh ngang trên cùng của khu quản trị.'],
            ['sidebarColor', 'Màu Sidebar', '#1d2327', 'Cột menu bên trái và thanh điều hướng mobile.'],
            ['bodyColor', 'Màu nền Body', '#fffbf2', 'Nền vùng nội dung phía sau các panel.'],
          ].map(([key, t, def, d]) => {
            const val = cfg.appearance?.[key] || ''
            return (
              <div key={key} className="appearance-section__layout--2 admin-flex-row">
                <div className="appearance-section__block--3 admin-flex-grow">
                  <div className="appearance-section__text--4">{t}</div>
                  <div className="appearance-section__text--2 admin-muted-text">{d}</div>
                  <div className="appearance-section__text--5 admin-muted-text">{val ? `Đang đặt: ${val}` : 'Đang dùng màu mặc định'}</div>
                </div>
                <Input variant="plain" eventChange type="color" value={val || def} disabled={!canEdit || cfgSaving}
                  onChange={(e) => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: e.target.value }; return c })}
                  className="appearance-section__field admin-bg-surface" />
                <div className="appearance-section__block--4">
                  <Input value={val} placeholder={def} disabled={!canEdit || cfgSaving} maxLength={7}
                    onChange={(v) => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: v }; return c })} />
                </div>
                <Button onClick={() => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: '' }; return c })}
                  disabled={!canEdit || cfgSaving || !val}
                  className="appearance-section__button">
                  Mặc định
                </Button>
              </div>
            )
          })}
          <p className="appearance-section__text--6 admin-muted-text">
            Chỉ nhận mã màu dạng #RRGGBB — giá trị khác sẽ tự bị bỏ khi lưu. Đặt xong bấm “Lưu màu giao diện” ở đầu thẻ;
            màu mới áp dụng ngay cho khu quản trị.
          </p>
        </div>
      )}
    </Card>
  )
}

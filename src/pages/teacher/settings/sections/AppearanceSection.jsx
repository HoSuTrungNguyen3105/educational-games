import { Palette } from 'lucide-react'
import { PrimaryButton, Input, ThemeToggle } from '../../../../components/ui'
import { useTheme } from '../../../../lib/hooks.js'
import { Card } from '../components.jsx'

export default function AppearanceSection({ canEdit, config }) {
  const { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveConfig } = config
  const { theme } = useTheme()
  return (
    <Card id="sec-appearance" className="edu-scroll-mt-24" title="Giao diện" icon={Palette}
      hint="Chế độ Sáng/Tối áp dụng ngay, chỉ lưu trên máy này. Ba màu bên dưới lưu ở cấu hình hệ thống: áp dụng cho toàn bộ khu vực quản trị, mọi tài khoản giáo viên/quản trị. Để trống = màu mặc định theo chế độ Sáng/Tối."
      actions={
        canEdit && (
          <PrimaryButton disabled={cfgSaving || !cfg}
            onClick={() => saveConfig({ appearance: cfg.appearance })}
            className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-rounded-lg">
            {cfgSaving ? 'Đang lưu…' : 'Lưu màu giao diện'}
          </PrimaryButton>
        )
      }>
      <div className="edu-flex edu-items-center edu-justify-between edu-gap-4 edu-pb-3 edu-border-b edu-border-ink-10">
        <div className="edu-min-w-0-179d12">
          <div className="edu-text-sm edu-text-ink edu-font-medium">Chế độ hiển thị</div>
          <div className="edu-text-11px edu-text-8a7c63 edu-leading-snug">
            Đang dùng chế độ <b>{theme === 'dark' ? 'Tối' : 'Sáng'}</b> — bấm nút để đổi ngay.
            Áp cho cả trang chủ và khu quản trị trên máy này, không cần lưu.
          </div>
        </div>
        <ThemeToggle className="edu-w-10 edu-h-10 edu-shrink-0 edu-grid edu-place-items-center edu-rounded-lg edu-border edu-border-ink-15 edu-bg-white edu-text-ink edu-hover-border-gold-60 edu-transition" />
      </div>

      {!cfg ? (
        <p className="edu-text-sm edu-text-8a7c63 edu-mt-3">{cfgLoading ? 'Đang tải cấu hình…' : cfgError || 'Chưa đọc được cấu hình.'}</p>
      ) : (
        <div className="edu-divide-y edu-divide-ink-10">
          {[
            ['headerColor', 'Màu thanh Header', '#1d2327', 'Thanh ngang trên cùng của khu quản trị.'],
            ['sidebarColor', 'Màu Sidebar', '#1d2327', 'Cột menu bên trái và thanh điều hướng mobile.'],
            ['bodyColor', 'Màu nền Body', '#fffbf2', 'Nền vùng nội dung phía sau các panel.'],
          ].map(([key, t, def, d]) => {
            const val = cfg.appearance?.[key] || ''
            return (
              <div key={key} className="edu-flex edu-flex-wrap edu-items-center edu-gap-3 edu-py-3">
                <div className="edu-min-w-150px edu-flex-1">
                  <div className="edu-text-sm edu-text-ink">{t}</div>
                  <div className="edu-text-11px edu-text-8a7c63 edu-leading-snug">{d}</div>
                  <div className="edu-text-11px edu-text-b7a987">{val ? `Đang đặt: ${val}` : 'Đang dùng màu mặc định'}</div>
                </div>
                <input type="color" value={val || def} disabled={!canEdit || cfgSaving}
                  onChange={(e) => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: e.target.value }; return c })}
                  className="edu-w-10 edu-h-10 edu-shrink-0 edu-rounded-md edu-border edu-border-ink-15 edu-bg-white edu-p-0-5 edu-cursor-pointer edu-disabled-opacity-50 edu-disabled-cursor-not-allowed" />
                <div className="edu-w-28">
                  <Input value={val} placeholder={def} disabled={!canEdit || cfgSaving} maxLength={7}
                    onChange={(v) => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: v }; return c })} />
                </div>
                <button onClick={() => patchCfg((c) => { c.appearance = { ...(c.appearance || {}), [key]: '' }; return c })}
                  disabled={!canEdit || cfgSaving || !val}
                  className="edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-ink-15 edu-text-6b5f4b edu-text-xs edu-font-display edu-font-semibold edu-hover-border-gold-60 edu-disabled-opacity-40 edu-transition">
                  Mặc định
                </button>
              </div>
            )
          })}
          <p className="edu-text-11px edu-text-b7a987 edu-pt-2-5 edu-leading-snug">
            Chỉ nhận mã màu dạng #RRGGBB — giá trị khác sẽ tự bị bỏ khi lưu. Đặt xong bấm “Lưu màu giao diện” ở đầu thẻ;
            màu mới áp dụng ngay cho khu quản trị.
          </p>
        </div>
      )}
    </Card>
  )
}

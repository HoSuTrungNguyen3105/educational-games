import { SlidersHorizontal } from 'lucide-react'
import { ToggleSwitch } from '../../../../components/ui'
import { Card } from '../components.jsx'

export default function NotificationsSection({ canEdit, config }) {
  const { cfg, cfgLoading, cfgSaving, cfgError, patchCfg, saveToggle } = config
  return (
    <Card id="sec-notify" className="notifications-section__card" title="Thông báo hệ thống" icon={SlidersHorizontal}
      hint="Mỗi công tắc bên dưới đang thật sự chặn một luồng thông báo trong server. Bấm công tắc là lưu và áp dụng ngay, không cần bấm thêm nút lưu.">
      {!cfg ? (
        cfgLoading ? <p className="notifications-section__text admin-muted-text">Đang tải cấu hình…</p>
          : <p className="notifications-section__text--2">{cfgError || 'Không đọc được cấu hình thông báo.'}</p>
      ) : (
        <div className="notifications-section__block">
          {[
            ['push', 'Đẩy thông báo về điện thoại (Firebase)', 'Tắt thì vẫn xem được trong app, chỉ ngừng gửi push.'],
            ['realtime', 'Thông báo thời gian thực (socket)', 'Tắt thì danh sách chuông không tự cập nhật, phải tải lại trang.'],
            ['assignments', 'Bài tập mới gửi cho học sinh', 'Tắt thì giáo viên giao bài sẽ không tạo thông báo cho lớp.'],
            ['deadlineReminders', 'Nhắc bài tập sắp hết hạn', 'Tắt thì bộ đếm hạn nộp (chạy mỗi giờ) không gửi nhắc.'],
          ].map(([key, t, d]) => (
            <div key={key} className="notifications-section__layout admin-flex-row">
              <div>
                <div className="notifications-section__text--3">{t}</div>
                <div className="notifications-section__text--4 admin-muted-text">{d}</div>
              </div>
              <ToggleSwitch checked={Boolean(cfg.notifications?.[key])} disabled={!canEdit || cfgSaving}
                onChange={(v) => saveToggle({
                  patch: { notifications: { [key]: v } },
                  apply: () => patchCfg((c) => { c.notifications[key] = v; return c }),
                  rollback: () => patchCfg((c) => { c.notifications[key] = !v; return c }),
                  label: `Đã ${v ? 'bật' : 'tắt'} “${t}” — áp dụng ngay`,
                })} />
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

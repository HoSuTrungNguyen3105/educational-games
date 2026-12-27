import { ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Button, Input } from "../../../../components/ui";
import { getRoleLabel } from '../../../../config/roles.js'
import { label, box } from '../constants.js'
import { Card, Row } from '../components.jsx'

export default function AccountSection({ user, canView, canEdit, password }) {
  const { cur, setCur, next, setNext, again, setAgain, msg, setMsg, busy, submit } = password
  return (
    <div id="sec-account" className="account-section__grid">
      <Card title="Đổi mật khẩu" icon={ShieldCheck}
        hint="Đổi xong, mọi thiết bị đang đăng nhập bằng tài khoản này bị xuất trừ máy hiện tại (server thu hồi token cũ).">
        <div className="account-section__block">
          <label>
            <span className={label}>Mật khẩu hiện tại</span>
            <Input variant="password" value={cur} onChange={(e) => setCur(e.target.value)} fieldClass={box} autoComplete="current-password" />
          </label>
          <label>
            <span className={label}>Mật khẩu mới (ít nhất 10 ký tự, gồm chữ và số)</span>
            <Input variant="password" value={next} onChange={(e) => setNext(e.target.value)} fieldClass={box} autoComplete="new-password" />
          </label>
          <label>
            <span className={label}>Nhập lại mật khẩu mới</span>
            <Input variant="password" value={again} onChange={(e) => setAgain(e.target.value)} fieldClass={box} autoComplete="new-password" />
          </label>
          <p className="account-section__badge admin-muted-text admin-bg-surface admin-accent-surface">
            Cảnh báo: thao tác này đăng xuất mọi thiết bị khác đang dùng tài khoản này và được ghi vào nhật ký hoạt động.
          </p>
          {msg && <p className={`account-section__text ${msg.type === 'ok' ? "account-section__text--2" : "account-section__text--3"}`}>{msg.text}</p>}
          <div className="account-section__layout admin-flex-row">
            <Button variant="primary" onClick={submit} disabled={busy} className="account-section__primary-button">
              {busy ? 'Đang đổi...' : 'Đổi mật khẩu'}
            </Button>
            <Button variant="ghost" onClick={() => { setCur(''); setNext(''); setAgain(''); setMsg(null) }}
              className="account-section__ghost-button">Xóa form</Button>
          </div>
        </div>
      </Card>

      <Card title="Tài khoản quản trị" icon={SlidersHorizontal}>
        <dl className="account-section__text--4">
          {[
            ['Họ tên đầy đủ', user?.fullName || user?.name],
            ['Số điện thoại', user?.phone || '—'],
            ['Tên đăng nhập', user?.username],
            ['Email', user?.email || '—'],
            ['Quyền', user?.role ? getRoleLabel(user.role) : '—'],
            ['Quyền cài đặt', canEdit ? 'Xem + sửa cấu hình' : canView ? 'Chỉ xem' : 'Không có'],
          ].map(([k, v]) => <Row key={k} k={k} v={v} />)}
        </dl>
        <p className="account-section__text--5 admin-muted-text">
          Hồ sơ cá nhân (avatar, sở thích) sửa ở mục <b>Hồ sơ</b>; phân quyền thành viên ở <b>Phân quyền</b>.
        </p>
      </Card>
    </div>
  )
}

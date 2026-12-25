import { ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { getRoleLabel } from '../../../../config/roles.js'
import { PrimaryButton, GhostButton, PasswordInput } from '../../../../components/ui'
import { label, box } from '../constants.js'
import { Card, Row } from '../components.jsx'

export default function AccountSection({ user, canView, canEdit, password }) {
  const { cur, setCur, next, setNext, again, setAgain, msg, setMsg, busy, submit } = password
  return (
    <div id="sec-account" className="grid lg:grid-cols-2 gap-4 items-start scroll-mt-24">
      <Card title="Đổi mật khẩu" icon={ShieldCheck}
        hint="Đổi xong, mọi thiết bị đang đăng nhập bằng tài khoản này bị xuất trừ máy hiện tại (server thu hồi token cũ).">
        <div className="space-y-3">
          <label>
            <span className={label}>Mật khẩu hiện tại</span>
            <PasswordInput value={cur} onChange={(e) => setCur(e.target.value)} fieldClass={box} autoComplete="current-password" />
          </label>
          <label>
            <span className={label}>Mật khẩu mới (ít nhất 10 ký tự, gồm chữ và số)</span>
            <PasswordInput value={next} onChange={(e) => setNext(e.target.value)} fieldClass={box} autoComplete="new-password" />
          </label>
          <label>
            <span className={label}>Nhập lại mật khẩu mới</span>
            <PasswordInput value={again} onChange={(e) => setAgain(e.target.value)} fieldClass={box} autoComplete="new-password" />
          </label>
          <p className="text-[11px] text-[#8A7C63] bg-gold/10 border border-gold/25 rounded-md px-2.5 py-2 leading-snug">
            Cảnh báo: thao tác này đăng xuất mọi thiết bị khác đang dùng tài khoản này và được ghi vào nhật ký hoạt động.
          </p>
          {msg && <p className={`text-sm ${msg.type === 'ok' ? 'text-teal' : 'text-ticket'}`}>{msg.text}</p>}
          <div className="flex gap-2">
            <PrimaryButton onClick={submit} disabled={busy} className="!px-4 !py-2 text-sm rounded-lg">
              {busy ? 'Đang đổi...' : 'Đổi mật khẩu'}
            </PrimaryButton>
            <GhostButton onClick={() => { setCur(''); setNext(''); setAgain(''); setMsg(null) }}
              className="!px-4 !py-2 text-sm rounded-lg">Xóa form</GhostButton>
          </div>
        </div>
      </Card>

      <Card title="Tài khoản quản trị" icon={SlidersHorizontal}>
        <dl className="text-sm divide-y divide-ink/10">
          {[
            ['Họ tên đầy đủ', user?.fullName || user?.name],
            ['Số điện thoại', user?.phone || '—'],
            ['Tên đăng nhập', user?.username],
            ['Email', user?.email || '—'],
            ['Quyền', user?.role ? getRoleLabel(user.role) : '—'],
            ['Quyền cài đặt', canEdit ? 'Xem + sửa cấu hình' : canView ? 'Chỉ xem' : 'Không có'],
          ].map(([k, v]) => <Row key={k} k={k} v={v} />)}
        </dl>
        <p className="text-[11px] text-[#B7A987] mt-3 leading-snug">
          Hồ sơ cá nhân (avatar, sở thích) sửa ở mục <b>Hồ sơ</b>; phân quyền thành viên ở <b>Phân quyền</b>.
        </p>
      </Card>
    </div>
  )
}

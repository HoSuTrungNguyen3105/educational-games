import { useEffect, useState } from 'react'
import { Button, Input, ManagementHeader } from "../../components/ui";
import { authService, twoFactorService, userService } from '../../services/api.js'
import { navigate } from '../../lib/router.js'
import { getRoleLabel } from '../../config/roles.js'
import {
  AtSign, CalendarDays, KeyRound, LogOut, Mail, Pencil, Phone, Save, Shield, ShieldCheck, UserRound,
} from 'lucide-react'
import { formatDateVN } from "../../lib/formatVi.js";

const labelCls = "teacher-profile__label admin-muted-text"
const passwordFieldCls = "teacher-profile__password-field admin-panel-surface admin-bg-surface"

function initialsOf(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

function fmtDate(value) {
  return formatDateVN(value)
}

/**
 * Hồ sơ cá nhân của tài khoản đang đăng nhập:
 *   1. Danh tính: avatar, tên, vai trò, ngày tham gia, chỉnh sửa / đăng xuất
 *   2. Thông tin tài khoản: họ tên, tên đăng nhập, email, số điện thoại
 *   3. Bảo mật: đổi mật khẩu thật qua /auth/change-password
 */
export default function TeacherProfile({ user, onLogout, showToast }) {
  /* Bản ghi đè cục bộ sau khi sửa hồ sơ — vẫn ưu tiên `user` mới nhất từ App. */
  const [mePatch, setMePatch] = useState({})
  const me = { ...(user || {}), ...mePatch }

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', fullName: '', phone: '', email: '' })

  const [pw, setPw] = useState({ current: '', next: '', again: '' })
  const [pwBusy, setPwBusy] = useState(false)
  const [pwMsg, setPwMsg] = useState(null)
  const [twoFactor, setTwoFactor] = useState(null)
  const [twoFactorBusy, setTwoFactorBusy] = useState(false)
  const [twoFactorMsg, setTwoFactorMsg] = useState(null)
  const [twoFactorForm, setTwoFactorForm] = useState({ currentPassword: '', code: '' })
  const [twoFactorSetup, setTwoFactorSetup] = useState(null)

  useEffect(() => {
    if (me?.role !== 'admin') return
    twoFactorService.status().then(setTwoFactor).catch(() => setTwoFactor(null))
  }, [me?.role])

  const runTwoFactor = async (action, success) => {
    setTwoFactorBusy(true); setTwoFactorMsg(null)
    try {
      const result = await action()
      if (success) setTwoFactorMsg({ type: 'ok', text: success })
      return result
    } catch (e) {
      setTwoFactorMsg({ type: 'er', text: e.message || 'Không xử lý được xác thực 2 lớp.' })
      return null
    } finally { setTwoFactorBusy(false) }
  }

  const startEdit = () => {
    setForm({ name: me?.name || '', fullName: me?.fullName || me?.name || '', phone: me?.phone || '', email: me?.email || '' })
    setEditing(true)
  }

  const saveInfo = async () => {
    setSaving(true)
    try {
      const payload = {}
      if (form.name && form.name !== me?.name) payload.name = form.name
      if (form.fullName.trim() && form.fullName.trim() !== (me?.fullName || me?.name || '')) payload.fullName = form.fullName.trim()
      if (form.phone.trim() !== (me?.phone || '')) payload.phone = form.phone.trim()
      if (form.email !== (me?.email || '')) payload.email = form.email
      if (Object.keys(payload).length === 0) { setEditing(false); return }
      const updated = await userService.updateProfile(payload)
      setMePatch(prev => ({ ...prev, ...updated }))
      const auth = JSON.parse(localStorage.getItem('edu_games_auth') || '{}')
      if (auth?.user) {
        auth.user = { ...auth.user, ...updated }
        localStorage.setItem('edu_games_auth', JSON.stringify(auth))
      }
      showToast('Đã cập nhật hồ sơ', 'success')
      setEditing(false)
    } catch (e) {
      showToast(e.message || 'Lỗi cập nhật hồ sơ', 'error')
    } finally {
      setSaving(false)
    }
  }

  const savePassword = async () => {
    setPwMsg(null)
    if (!pw.current) { setPwMsg({ type: 'er', text: 'Hãy nhập mật khẩu hiện tại.' }); return }
    if (pw.next.length < 10 || !/[A-Za-zÀ-ỹ]/.test(pw.next) || !/\d/.test(pw.next)) { setPwMsg({ type: 'er', text: 'Mật khẩu mới cần ít nhất 10 ký tự, gồm chữ và số.' }); return }
    if (pw.next !== pw.again) { setPwMsg({ type: 'er', text: 'Mật khẩu nhập lại chưa khớp.' }); return }
    if (pw.next === pw.current) { setPwMsg({ type: 'er', text: 'Mật khẩu mới cần khác mật khẩu hiện tại.' }); return }
    setPwBusy(true)
    try {
      await authService.changePassword(pw.current, pw.next)
      setPw({ current: '', next: '', again: '' })
      setPwMsg({ type: 'ok', text: 'Đã đổi mật khẩu. Các thiết bị khác phải đăng nhập lại.' })
      showToast('Đã đổi mật khẩu')
    } catch (e) {
      setPwMsg({ type: 'er', text: e.message || 'Không đổi được mật khẩu.' })
    } finally {
      setPwBusy(false)
    }
  }

  const infoRows = [
    { icon: UserRound, label: 'Họ tên đầy đủ', value: me?.fullName || me?.name || '—' },
    { icon: AtSign, label: 'Tên đăng nhập', value: me?.username ? `@${me.username}` : '—' },
    { icon: Mail, label: 'Email', value: me?.email || '—' },
    { icon: Phone, label: 'Số điện thoại / Zalo', value: me?.phone || '—' },
  ]

  return (
    <div className="teacher-profile__block">
      <ManagementHeader
        title="Hồ sơ cá nhân"
        subtitle="Quản lý thông tin tài khoản và bảo mật đăng nhập của bạn."
      >
        <Button variant="ghost" onClick={() => navigate('/dashboard')} className="teacher-profile__ghost-button">
          Về dashboard
        </Button>
      </ManagementHeader>

      <div className="teacher-profile__grid">
        {/* Cột danh tính */}
        <aside className="teacher-profile__sidebar">
          <section className="teacher-profile__section note-card">
            <div className="teacher-profile__layout admin-flex-row">
              <div
                className="teacher-profile__grid--2 admin-white-text admin-pill"
                style={{ background: 'var(--edu-blue, #2271b1)' }}
              >
                {initialsOf(me?.name)}
              </div>

              <h2 className="teacher-profile__section-title">
                {me?.name || 'Quản trị viên'}
              </h2>

              <span className="teacher-profile__badge admin-bg-surface admin-pill">
                <Shield className="teacher-profile__shield" />
                {me?.role ? getRoleLabel(me.role) : '—'}
              </span>

              {me?.createdAt && (
                <p className="teacher-profile__text admin-muted-text">
                  <CalendarDays className="teacher-profile__calendar-days" />
                  Tham gia {fmtDate(me.createdAt)}
                </p>
              )}

              <div className="teacher-profile__grid--3">
                {!editing && (
                  <Button variant="primary" onClick={startEdit} className="teacher-profile__primary-button">
                    <span className="teacher-profile__text--2">
                      <Pencil className="teacher-profile__pencil" /> Chỉnh sửa hồ sơ
                    </span>
                  </Button>
                )}
                <Button variant="ghost"
                  onClick={onLogout}
                  className="teacher-profile__ghost-button--2"
                >
                  <span className="teacher-profile__text--2">
                    <LogOut className="teacher-profile__log-out" /> Đăng xuất
                  </span>
                </Button>
              </div>
            </div>
          </section>
        </aside>

        {/* Cột thông tin & bảo mật */}
        <div className="teacher-profile__block--2 admin-min-width-zero">
          <section className="teacher-profile__section--2 note-card">
            <div className="teacher-profile__layout--2 admin-flex-row">
              <span className="teacher-profile__badge--2 admin-bg-surface">
                <UserRound className="teacher-profile__user-round" />
              </span>
              <div className="teacher-profile__block--3 admin-min-width-zero">
                <h2 className="teacher-profile__section-title--2">Thông tin tài khoản</h2>
                <p className="teacher-profile__text--3 admin-muted-text">
                  {editing ? 'Cập nhật tên hiển thị và thông tin liên hệ.' : 'Thông tin liên hệ và định danh tài khoản.'}
                </p>
              </div>
            </div>

            {editing ? (
              <div className="teacher-profile__block--4">
                <div className="teacher-profile__grid--4">
                  <Input
                    id="profile-name"
                    label="Tên hiển thị"
                    value={form.name}
                    onChange={(v) => setForm(f => ({ ...f, name: v }))}
                    placeholder="Tên hiển thị"
                    autoComplete="nickname"
                    full
                  />
                  <Input
                    id="profile-fullname"
                    label="Họ tên đầy đủ"
                    value={form.fullName}
                    onChange={(v) => setForm(f => ({ ...f, fullName: v }))}
                    placeholder="Họ tên đầy đủ"
                    autoComplete="name"
                    full
                  />
                  <Input
                    id="profile-phone"
                    label="Số điện thoại / Zalo"
                    type="tel"
                    value={form.phone}
                    onChange={(v) => setForm(f => ({ ...f, phone: v }))}
                    placeholder="0901234567"
                    autoComplete="tel"
                    full
                  />
                  <Input
                    id="profile-email"
                    label="Email"
                    type="email"
                    value={form.email}
                    onChange={(v) => setForm(f => ({ ...f, email: v }))}
                    placeholder="email@example.com"
                    autoComplete="email"
                    full
                  />
                </div>

                <div className="teacher-profile__layout--3 admin-flex-row">
                  <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving} className="teacher-profile__ghost-button">
                    Hủy
                  </Button>
                  <Button variant="primary" onClick={saveInfo} disabled={saving} className="teacher-profile__primary-button--2">
                    <span className="teacher-profile__text--2">
                      <Save className="teacher-profile__save" /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </span>
                  </Button>
                </div>
              </div>
            ) : (
              <dl className="teacher-profile__block--5">
                {infoRows.map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="teacher-profile__grid--5"
                  >
                    <dt className="teacher-profile__layout--4 admin-muted-text">
                      <Icon className="teacher-profile__icon" />
                      {label}
                    </dt>
                    <dd className="teacher-profile__text--4 admin-min-width-zero">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="teacher-profile__section--2 note-card">
            <div className="teacher-profile__layout--2 admin-flex-row">
              <span className="teacher-profile__badge--2 admin-bg-surface">
                <KeyRound className="teacher-profile__key-round" />
              </span>
              <div className="teacher-profile__block--3 admin-min-width-zero">
                <h2 className="teacher-profile__section-title--2">Đổi mật khẩu</h2>
                <p className="teacher-profile__text--5 admin-muted-text">
                  Đổi mật khẩu đăng nhập. Các thiết bị khác sẽ phải đăng nhập lại, máy này giữ nguyên phiên.
                </p>
              </div>
            </div>

            <div className="teacher-profile__block--4">
              <label htmlFor="profile-pw-current" className="teacher-profile__label--2">
                <span className={labelCls}>Mật khẩu hiện tại</span>
                <Input variant="password"
                  id="profile-pw-current"
                  value={pw.current}
                  onChange={e => setPw(p => ({ ...p, current: e.target.value }))}
                  fieldClass={passwordFieldCls}
                  autoComplete="current-password"
                />
              </label>

              <div className="teacher-profile__grid--4">
                <label htmlFor="profile-pw-next" className="teacher-profile__label--2">
                  <span className={labelCls}>Mật khẩu mới (ít nhất 10 ký tự, gồm chữ và số)</span>
                  <Input variant="password"
                    id="profile-pw-next"
                    value={pw.next}
                    onChange={e => setPw(p => ({ ...p, next: e.target.value }))}
                    fieldClass={passwordFieldCls}
                    autoComplete="new-password"
                  />
                </label>
                <label htmlFor="profile-pw-again" className="teacher-profile__label--2">
                  <span className={labelCls}>Nhập lại mật khẩu mới</span>
                  <Input variant="password"
                    id="profile-pw-again"
                    value={pw.again}
                    onChange={e => setPw(p => ({ ...p, again: e.target.value }))}
                    fieldClass={passwordFieldCls}
                    autoComplete="new-password"
                  />
                </label>
              </div>
            </div>

            {pwMsg && (
              <p
                className={`teacher-profile__text--6 ${
                  pwMsg.type === 'ok'
                    ? "teacher-profile__text--7 admin-bg-surface admin-accent-surface"
                    : "teacher-profile__text--8 admin-border-danger admin-bg-surface admin-accent-surface"
                }`}
              >
                {pwMsg.text}
              </p>
            )}

            <div className="teacher-profile__layout--5 admin-flex-row">
              <Button variant="ghost"
                onClick={() => { setPw({ current: '', next: '', again: '' }); setPwMsg(null) }}
                disabled={pwBusy}
                className="teacher-profile__ghost-button"
              >
                Xóa form
              </Button>
              <Button variant="primary" onClick={savePassword} disabled={pwBusy} className="teacher-profile__primary-button--2">
                <span className="teacher-profile__text--2">
                  <KeyRound className="teacher-profile__key-round" /> {pwBusy ? 'Đang đổi...' : 'Đổi mật khẩu'}
                </span>
              </Button>
            </div>
          </section>

          {me?.role === 'admin' && (
            <section className="teacher-profile__section--2 note-card">
              <div className="teacher-profile__layout--2 admin-flex-row">
                <span className="teacher-profile__badge--3 admin-bg-surface admin-accent-surface">
                  <ShieldCheck className="teacher-profile__shield-check" />
                </span>
                <div className="teacher-profile__block--6 admin-flex-grow admin-min-width-zero">
                  <h2 className="teacher-profile__section-title--2">Xác thực 2 lớp (2FA)</h2>
                  <p className="teacher-profile__text--5 admin-muted-text">
                    Chỉ tài khoản quản trị. Bật chủ động bằng ứng dụng Authenticator; lần đăng nhập sau sẽ cần mã 6 số hoặc mã khôi phục.
                  </p>
                </div>
                <span className={`teacher-profile__text--9 admin-pill ${twoFactor?.enabled ? "teacher-profile__text--10 admin-bg-surface admin-accent-surface" : "teacher-profile__text--11 admin-bg-surface"}`}>
                  {twoFactor?.enabled ? 'Đang bật' : 'Đang tắt'}
                </span>
              </div>

              {twoFactor?.enabled && (
                <p className="teacher-profile__text--12 admin-muted-text">
                  Mã khôi phục còn lại: {twoFactor.recoveryCodesRemaining ?? 0}. Mỗi mã chỉ dùng một lần.
                </p>
              )}

              <div className="teacher-profile__grid--6">
                <label className="teacher-profile__label--2">
                  <span className={labelCls}>Mật khẩu hiện tại</span>
                  <Input variant="password" value={twoFactorForm.currentPassword} onChange={e => setTwoFactorForm(f => ({ ...f, currentPassword: e.target.value }))} fieldClass={passwordFieldCls} autoComplete="current-password" />
                </label>
                <label className="teacher-profile__label--2">
                  <span className={labelCls}>Mã 6 số / mã khôi phục</span>
                  <Input variant="plain" eventChange value={twoFactorForm.code} onChange={e => setTwoFactorForm(f => ({ ...f, code: e.target.value }))} className={passwordFieldCls} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" />
                </label>
              </div>

              {twoFactorSetup && !twoFactor?.enabled && (
                <div className="teacher-profile__panel admin-bg-surface admin-accent-surface">
                  <p className="teacher-profile__text--13">Thêm khoá này vào ứng dụng Authenticator, rồi nhập mã 6 số để bật:</p>
                  <p className="teacher-profile__text--14">{twoFactorSetup.secret}</p>
                  <p className="teacher-profile__text--15"><span className="teacher-profile__text--16">Liên kết otpauth:</span> {twoFactorSetup.otpauthUrl}</p>
                  <p className="teacher-profile__text--17">Mã khôi phục — lưu ở nơi an toàn, chỉ hiện lần này:</p>
                  <p className="teacher-profile__text--18">
                    {(twoFactorSetup.recoveryCodes || []).map(code => <span key={code}>{code}</span>)}
                  </p>
                </div>
              )}

              {twoFactorMsg && (
                <p className={`teacher-profile__text--6 ${twoFactorMsg.type === 'ok' ? "teacher-profile__text--7 admin-bg-surface admin-accent-surface" : "teacher-profile__text--8 admin-border-danger admin-bg-surface admin-accent-surface"}`}>
                  {twoFactorMsg.text}
                </p>
              )}

              <div className="teacher-profile__layout--6 admin-flex-row">
                {!twoFactor?.enabled && !twoFactorSetup && (
                  <Button variant="primary" disabled={twoFactorBusy} className="teacher-profile__primary-button--2" onClick={async () => {
                    const setup = await runTwoFactor(() => twoFactorService.setup(twoFactorForm.currentPassword))
                    if (setup) setTwoFactorSetup(setup)
                  }}>Thiết lập 2FA</Button>
                )}
                {!twoFactor?.enabled && twoFactorSetup && (
                  <Button variant="primary" disabled={twoFactorBusy} className="teacher-profile__primary-button--2" onClick={async () => {
                    const status = await runTwoFactor(() => twoFactorService.enable(twoFactorForm.code), 'Đã bật xác thực 2 lớp.')
                    if (status) { setTwoFactor(status); setTwoFactorSetup(null); setTwoFactorForm({ currentPassword: '', code: '' }) }
                  }}>Bật 2FA</Button>
                )}
                {twoFactor?.enabled && (
                  <Button variant="ghost" disabled={twoFactorBusy} className="teacher-profile__ghost-button--3" onClick={async () => {
                    const status = await runTwoFactor(() => twoFactorService.disable(twoFactorForm.currentPassword, twoFactorForm.code), 'Đã tắt xác thực 2 lớp.')
                    if (status) { setTwoFactor(status); setTwoFactorForm({ currentPassword: '', code: '' }) }
                  }}>Tắt 2FA</Button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

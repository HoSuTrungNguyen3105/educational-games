import { useEffect, useState } from 'react'
import { authService, twoFactorService, userService } from '../../services/api.js'
import {
  GhostButton, Input, ManagementHeader, PasswordInput, PrimaryButton,
} from '../../components/ui'
import { navigate } from '../../lib/router.js'
import { getRoleLabel } from '../../config/roles.js'
import {
  AtSign, CalendarDays, KeyRound, LogOut, Mail, Pencil, Phone, Save, Shield, ShieldCheck, UserRound,
} from 'lucide-react'
import { formatDateVN } from "../../lib/formatVi.js";

const labelCls = "edu-text-11px edu-leading-tight edu-block edu-mb-1 edu-font-medium edu-text-8a7c63"
const passwordFieldCls = "edu-w-full edu-rounded-xl edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-bg-paper2 edu-text-ink edu-font-body edu-text-sm edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-50 edu-transition"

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
    <div className="edu-space-y-4">
      <ManagementHeader
        title="Hồ sơ cá nhân"
        subtitle="Quản lý thông tin tài khoản và bảo mật đăng nhập của bạn."
      >
        <GhostButton onClick={() => navigate('/dashboard')} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
          Về dashboard
        </GhostButton>
      </ManagementHeader>

      <div className="edu-grid edu-items-start edu-gap-4 edu-lg-grid-cols-320px-minmax-0-1fr">
        {/* Cột danh tính */}
        <aside className="edu-space-y-4">
          <section className="note-card edu-p-5">
            <div className="edu-flex edu-flex-col edu-items-center edu-text-center">
              <div
                className="edu-grid edu-h-20 edu-w-20 edu-shrink-0 edu-place-items-center edu-rounded-full edu-text-2xl edu-font-semibold edu-text-white edu-ring-4 edu-ring-f0f6fc"
                style={{ background: 'var(--edu-blue, #2271b1)' }}
              >
                {initialsOf(me?.name)}
              </div>

              <h2 className="edu-mt-3 edu-text-lg edu-font-semibold edu-leading-snug edu-text-ink">
                {me?.name || 'Quản trị viên'}
              </h2>

              <span className="edu-mt-1-5 edu-inline-flex edu-items-center edu-gap-1 edu-rounded-full edu-bg-f0f6fc edu-px-2-5 edu-py-1 edu-text-11px edu-font-medium edu-text-135e96">
                <Shield className="edu-h-3 edu-w-3" />
                {me?.role ? getRoleLabel(me.role) : '—'}
              </span>

              {me?.createdAt && (
                <p className="edu-mt-2-5 edu-inline-flex edu-items-center edu-gap-1-5 edu-text-11px edu-text-8a7c63">
                  <CalendarDays className="edu-h-3-5 edu-w-3-5" />
                  Tham gia {fmtDate(me.createdAt)}
                </p>
              )}

              <div className="edu-mt-4 edu-grid edu-w-full edu-grid-cols-1 edu-gap-2">
                {!editing && (
                  <PrimaryButton onClick={startEdit} className="edu-imp-w-full edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
                    <span className="edu-inline-flex edu-items-center edu-gap-1-5">
                      <Pencil className="edu-h-4 edu-w-4" /> Chỉnh sửa hồ sơ
                    </span>
                  </PrimaryButton>
                )}
                <GhostButton
                  onClick={onLogout}
                  className="edu-imp-w-full edu-imp-border-red-300 edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm edu-imp-text-red-600 edu-hover-imp-bg-red-50"
                >
                  <span className="edu-inline-flex edu-items-center edu-gap-1-5">
                    <LogOut className="edu-h-4 edu-w-4" /> Đăng xuất
                  </span>
                </GhostButton>
              </div>
            </div>
          </section>
        </aside>

        {/* Cột thông tin & bảo mật */}
        <div className="edu-min-w-0-179d12 edu-space-y-4">
          <section className="note-card edu-p-4 edu-sm-p-5">
            <div className="edu-flex edu-items-start edu-gap-2-5">
              <span className="edu-grid edu-h-9 edu-w-9 edu-shrink-0 edu-place-items-center edu-rounded-xl edu-bg-f0f6fc edu-text-2271b1">
                <UserRound className="edu-h-4 edu-w-4" />
              </span>
              <div className="edu-min-w-0-179d12">
                <h2 className="edu-text-15px edu-font-semibold edu-text-ink">Thông tin tài khoản</h2>
                <p className="edu-mt-0-5-f8e47d edu-text-xs edu-text-8a7c63">
                  {editing ? 'Cập nhật tên hiển thị và thông tin liên hệ.' : 'Thông tin liên hệ và định danh tài khoản.'}
                </p>
              </div>
            </div>

            {editing ? (
              <div className="edu-mt-4 edu-space-y-3">
                <div className="edu-grid edu-grid-cols-1 edu-gap-3 edu-sm-grid-cols-2">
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

                <div className="edu-flex edu-flex-col-reverse edu-gap-2 edu-pt-1 edu-sm-flex-row edu-sm-justify-end">
                  <GhostButton onClick={() => setEditing(false)} disabled={saving} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
                    Hủy
                  </GhostButton>
                  <PrimaryButton onClick={saveInfo} disabled={saving} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
                    <span className="edu-inline-flex edu-items-center edu-gap-1-5">
                      <Save className="edu-h-4 edu-w-4" /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </span>
                  </PrimaryButton>
                </div>
              </div>
            ) : (
              <dl className="edu-mt-3 edu-divide-y edu-divide-ink-10">
                {infoRows.map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="edu-grid edu-grid-cols-1 edu-gap-1 edu-py-3 edu-sm-grid-cols-160px-minmax-0-1fr edu-sm-items-center edu-sm-gap-4"
                  >
                    <dt className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-xs edu-text-8a7c63">
                      <Icon className="edu-h-3-5 edu-w-3-5 edu-shrink-0" />
                      {label}
                    </dt>
                    <dd className="edu-min-w-0-179d12 edu-break-words edu-text-sm edu-font-medium edu-text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="note-card edu-p-4 edu-sm-p-5">
            <div className="edu-flex edu-items-start edu-gap-2-5">
              <span className="edu-grid edu-h-9 edu-w-9 edu-shrink-0 edu-place-items-center edu-rounded-xl edu-bg-f0f6fc edu-text-2271b1">
                <KeyRound className="edu-h-4 edu-w-4" />
              </span>
              <div className="edu-min-w-0-179d12">
                <h2 className="edu-text-15px edu-font-semibold edu-text-ink">Đổi mật khẩu</h2>
                <p className="edu-mt-0-5-f8e47d edu-text-xs edu-leading-snug edu-text-8a7c63">
                  Đổi mật khẩu đăng nhập. Các thiết bị khác sẽ phải đăng nhập lại, máy này giữ nguyên phiên.
                </p>
              </div>
            </div>

            <div className="edu-mt-4 edu-space-y-3">
              <label htmlFor="profile-pw-current" className="edu-block">
                <span className={labelCls}>Mật khẩu hiện tại</span>
                <PasswordInput
                  id="profile-pw-current"
                  value={pw.current}
                  onChange={e => setPw(p => ({ ...p, current: e.target.value }))}
                  fieldClass={passwordFieldCls}
                  autoComplete="current-password"
                />
              </label>

              <div className="edu-grid edu-grid-cols-1 edu-gap-3 edu-sm-grid-cols-2">
                <label htmlFor="profile-pw-next" className="edu-block">
                  <span className={labelCls}>Mật khẩu mới (ít nhất 10 ký tự, gồm chữ và số)</span>
                  <PasswordInput
                    id="profile-pw-next"
                    value={pw.next}
                    onChange={e => setPw(p => ({ ...p, next: e.target.value }))}
                    fieldClass={passwordFieldCls}
                    autoComplete="new-password"
                  />
                </label>
                <label htmlFor="profile-pw-again" className="edu-block">
                  <span className={labelCls}>Nhập lại mật khẩu mới</span>
                  <PasswordInput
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
                className={`edu-mt-3 edu-rounded-lg edu-border edu-px-3 edu-py-2 edu-text-xs edu-font-medium ${
                  pwMsg.type === 'ok'
                    ? "edu-border-emerald-200 edu-bg-emerald-50 edu-text-emerald-700"
                    : "edu-border-red-200 edu-bg-red-50 edu-text-red-600"
                }`}
              >
                {pwMsg.text}
              </p>
            )}

            <div className="edu-mt-4 edu-flex edu-flex-col-reverse edu-gap-2 edu-sm-flex-row">
              <GhostButton
                onClick={() => { setPw({ current: '', next: '', again: '' }); setPwMsg(null) }}
                disabled={pwBusy}
                className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm"
              >
                Xóa form
              </GhostButton>
              <PrimaryButton onClick={savePassword} disabled={pwBusy} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm">
                <span className="edu-inline-flex edu-items-center edu-gap-1-5">
                  <KeyRound className="edu-h-4 edu-w-4" /> {pwBusy ? 'Đang đổi...' : 'Đổi mật khẩu'}
                </span>
              </PrimaryButton>
            </div>
          </section>

          {me?.role === 'admin' && (
            <section className="note-card edu-p-4 edu-sm-p-5">
              <div className="edu-flex edu-items-start edu-gap-2-5">
                <span className="edu-grid edu-h-9 edu-w-9 edu-shrink-0 edu-place-items-center edu-rounded-xl edu-bg-emerald-50 edu-text-emerald-600">
                  <ShieldCheck className="edu-h-4 edu-w-4" />
                </span>
                <div className="edu-min-w-0-179d12 edu-flex-1">
                  <h2 className="edu-text-15px edu-font-semibold edu-text-ink">Xác thực 2 lớp (2FA)</h2>
                  <p className="edu-mt-0-5-f8e47d edu-text-xs edu-leading-snug edu-text-8a7c63">
                    Chỉ tài khoản quản trị. Bật chủ động bằng ứng dụng Authenticator; lần đăng nhập sau sẽ cần mã 6 số hoặc mã khôi phục.
                  </p>
                </div>
                <span className={`edu-rounded-full edu-px-2-5 edu-py-1 edu-text-11px edu-font-extrabold ${twoFactor?.enabled ? "edu-bg-emerald-100 edu-text-emerald-700" : "edu-bg-slate-100 edu-text-slate-500"}`}>
                  {twoFactor?.enabled ? 'Đang bật' : 'Đang tắt'}
                </span>
              </div>

              {twoFactor?.enabled && (
                <p className="edu-mt-3 edu-text-xs edu-font-semibold edu-text-ink-60">
                  Mã khôi phục còn lại: {twoFactor.recoveryCodesRemaining ?? 0}. Mỗi mã chỉ dùng một lần.
                </p>
              )}

              <div className="edu-mt-4 edu-grid edu-gap-3 edu-sm-grid-cols-2">
                <label className="edu-block">
                  <span className={labelCls}>Mật khẩu hiện tại</span>
                  <PasswordInput value={twoFactorForm.currentPassword} onChange={e => setTwoFactorForm(f => ({ ...f, currentPassword: e.target.value }))} fieldClass={passwordFieldCls} autoComplete="current-password" />
                </label>
                <label className="edu-block">
                  <span className={labelCls}>Mã 6 số / mã khôi phục</span>
                  <input value={twoFactorForm.code} onChange={e => setTwoFactorForm(f => ({ ...f, code: e.target.value }))} className={passwordFieldCls} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" />
                </label>
              </div>

              {twoFactorSetup && !twoFactor?.enabled && (
                <div className="edu-mt-4 edu-rounded-xl edu-border edu-border-amber-200 edu-bg-amber-50 edu-p-3 edu-text-xs edu-leading-relaxed edu-text-amber-900">
                  <p className="edu-font-extrabold">Thêm khoá này vào ứng dụng Authenticator, rồi nhập mã 6 số để bật:</p>
                  <p className="edu-mt-1-cc2c9a edu-break-all edu-font-mono edu-font-bold">{twoFactorSetup.secret}</p>
                  <p className="edu-mt-2-2c9310 edu-break-all"><span className="edu-font-bold">Liên kết otpauth:</span> {twoFactorSetup.otpauthUrl}</p>
                  <p className="edu-mt-2-2c9310 edu-font-extrabold">Mã khôi phục — lưu ở nơi an toàn, chỉ hiện lần này:</p>
                  <p className="edu-mt-1-cc2c9a edu-grid edu-grid-cols-2 edu-gap-1 edu-font-mono edu-font-bold edu-sm-grid-cols-4">
                    {(twoFactorSetup.recoveryCodes || []).map(code => <span key={code}>{code}</span>)}
                  </p>
                </div>
              )}

              {twoFactorMsg && (
                <p className={`edu-mt-3 edu-rounded-lg edu-border edu-px-3 edu-py-2 edu-text-xs edu-font-medium ${twoFactorMsg.type === 'ok' ? "edu-border-emerald-200 edu-bg-emerald-50 edu-text-emerald-700" : "edu-border-red-200 edu-bg-red-50 edu-text-red-600"}`}>
                  {twoFactorMsg.text}
                </p>
              )}

              <div className="edu-mt-4 edu-flex edu-flex-wrap edu-gap-2">
                {!twoFactor?.enabled && !twoFactorSetup && (
                  <PrimaryButton disabled={twoFactorBusy} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm" onClick={async () => {
                    const setup = await runTwoFactor(() => twoFactorService.setup(twoFactorForm.currentPassword))
                    if (setup) setTwoFactorSetup(setup)
                  }}>Thiết lập 2FA</PrimaryButton>
                )}
                {!twoFactor?.enabled && twoFactorSetup && (
                  <PrimaryButton disabled={twoFactorBusy} className="edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm" onClick={async () => {
                    const status = await runTwoFactor(() => twoFactorService.enable(twoFactorForm.code), 'Đã bật xác thực 2 lớp.')
                    if (status) { setTwoFactor(status); setTwoFactorSetup(null); setTwoFactorForm({ currentPassword: '', code: '' }) }
                  }}>Bật 2FA</PrimaryButton>
                )}
                {twoFactor?.enabled && (
                  <GhostButton disabled={twoFactorBusy} className="edu-imp-border-red-300 edu-imp-px-4 edu-imp-py-2 edu-imp-text-sm edu-imp-text-red-600 edu-hover-imp-bg-red-50" onClick={async () => {
                    const status = await runTwoFactor(() => twoFactorService.disable(twoFactorForm.currentPassword, twoFactorForm.code), 'Đã tắt xác thực 2 lớp.')
                    if (status) { setTwoFactor(status); setTwoFactorForm({ currentPassword: '', code: '' }) }
                  }}>Tắt 2FA</GhostButton>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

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

const labelCls = 'text-[11px] leading-tight block mb-1 font-medium text-[#8A7C63]'
const passwordFieldCls = 'w-full rounded-xl border border-ink/15 px-3 py-2 bg-paper2 text-ink font-body text-sm focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold/50 transition'

function initialsOf(name) {
  const parts = String(name || '?').trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

function fmtDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('vi-VN')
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
    <div className="space-y-4">
      <ManagementHeader
        title="Hồ sơ cá nhân"
        subtitle="Quản lý thông tin tài khoản và bảo mật đăng nhập của bạn."
      >
        <GhostButton onClick={() => navigate('/dashboard')} className="!px-4 !py-2 !text-sm">
          Về dashboard
        </GhostButton>
      </ManagementHeader>

      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Cột danh tính */}
        <aside className="space-y-4">
          <section className="note-card p-5">
            <div className="flex flex-col items-center text-center">
              <div
                className="grid h-20 w-20 shrink-0 place-items-center rounded-full text-2xl font-semibold text-white ring-4 ring-[#f0f6fc]"
                style={{ background: 'var(--edu-blue, #2271b1)' }}
              >
                {initialsOf(me?.name)}
              </div>

              <h2 className="mt-3 text-lg font-semibold leading-snug text-ink">
                {me?.name || 'Quản trị viên'}
              </h2>

              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#f0f6fc] px-2.5 py-1 text-[11px] font-medium text-[#135e96]">
                <Shield className="h-3 w-3" />
                {me?.role ? getRoleLabel(me.role) : '—'}
              </span>

              {me?.createdAt && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-[#8A7C63]">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Tham gia {fmtDate(me.createdAt)}
                </p>
              )}

              <div className="mt-4 grid w-full grid-cols-1 gap-2">
                {!editing && (
                  <PrimaryButton onClick={startEdit} className="!w-full !px-4 !py-2 !text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Pencil className="h-4 w-4" /> Chỉnh sửa hồ sơ
                    </span>
                  </PrimaryButton>
                )}
                <GhostButton
                  onClick={onLogout}
                  className="!w-full !border-red-300 !px-4 !py-2 !text-sm !text-red-600 hover:!bg-red-50"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <LogOut className="h-4 w-4" /> Đăng xuất
                  </span>
                </GhostButton>
              </div>
            </div>
          </section>
        </aside>

        {/* Cột thông tin & bảo mật */}
        <div className="min-w-0 space-y-4">
          <section className="note-card p-4 sm:p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f0f6fc] text-[#2271b1]">
                <UserRound className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-ink">Thông tin tài khoản</h2>
                <p className="mt-0.5 text-xs text-[#8A7C63]">
                  {editing ? 'Cập nhật tên hiển thị và thông tin liên hệ.' : 'Thông tin liên hệ và định danh tài khoản.'}
                </p>
              </div>
            </div>

            {editing ? (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

                <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                  <GhostButton onClick={() => setEditing(false)} disabled={saving} className="!px-4 !py-2 !text-sm">
                    Hủy
                  </GhostButton>
                  <PrimaryButton onClick={saveInfo} disabled={saving} className="!px-4 !py-2 !text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Save className="h-4 w-4" /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </span>
                  </PrimaryButton>
                </div>
              </div>
            ) : (
              <dl className="mt-3 divide-y divide-ink/10">
                {infoRows.map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-center sm:gap-4"
                  >
                    <dt className="inline-flex items-center gap-1.5 text-xs text-[#8A7C63]">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </dt>
                    <dd className="min-w-0 break-words text-sm font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="note-card p-4 sm:p-5">
            <div className="flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f0f6fc] text-[#2271b1]">
                <KeyRound className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-ink">Đổi mật khẩu</h2>
                <p className="mt-0.5 text-xs leading-snug text-[#8A7C63]">
                  Đổi mật khẩu đăng nhập. Các thiết bị khác sẽ phải đăng nhập lại, máy này giữ nguyên phiên.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <label htmlFor="profile-pw-current" className="block">
                <span className={labelCls}>Mật khẩu hiện tại</span>
                <PasswordInput
                  id="profile-pw-current"
                  value={pw.current}
                  onChange={e => setPw(p => ({ ...p, current: e.target.value }))}
                  fieldClass={passwordFieldCls}
                  autoComplete="current-password"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label htmlFor="profile-pw-next" className="block">
                  <span className={labelCls}>Mật khẩu mới (ít nhất 10 ký tự, gồm chữ và số)</span>
                  <PasswordInput
                    id="profile-pw-next"
                    value={pw.next}
                    onChange={e => setPw(p => ({ ...p, next: e.target.value }))}
                    fieldClass={passwordFieldCls}
                    autoComplete="new-password"
                  />
                </label>
                <label htmlFor="profile-pw-again" className="block">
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
                className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
                  pwMsg.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-600'
                }`}
              >
                {pwMsg.text}
              </p>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
              <GhostButton
                onClick={() => { setPw({ current: '', next: '', again: '' }); setPwMsg(null) }}
                disabled={pwBusy}
                className="!px-4 !py-2 !text-sm"
              >
                Xóa form
              </GhostButton>
              <PrimaryButton onClick={savePassword} disabled={pwBusy} className="!px-4 !py-2 !text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4" /> {pwBusy ? 'Đang đổi...' : 'Đổi mật khẩu'}
                </span>
              </PrimaryButton>
            </div>
          </section>

          {me?.role === 'admin' && (
            <section className="note-card p-4 sm:p-5">
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-semibold text-ink">Xác thực 2 lớp (2FA)</h2>
                  <p className="mt-0.5 text-xs leading-snug text-[#8A7C63]">
                    Chỉ tài khoản quản trị. Bật chủ động bằng ứng dụng Authenticator; lần đăng nhập sau sẽ cần mã 6 số hoặc mã khôi phục.
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${twoFactor?.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {twoFactor?.enabled ? 'Đang bật' : 'Đang tắt'}
                </span>
              </div>

              {twoFactor?.enabled && (
                <p className="mt-3 text-xs font-semibold text-ink/60">
                  Mã khôi phục còn lại: {twoFactor.recoveryCodesRemaining ?? 0}. Mỗi mã chỉ dùng một lần.
                </p>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={labelCls}>Mật khẩu hiện tại</span>
                  <PasswordInput value={twoFactorForm.currentPassword} onChange={e => setTwoFactorForm(f => ({ ...f, currentPassword: e.target.value }))} fieldClass={passwordFieldCls} autoComplete="current-password" />
                </label>
                <label className="block">
                  <span className={labelCls}>Mã 6 số / mã khôi phục</span>
                  <input value={twoFactorForm.code} onChange={e => setTwoFactorForm(f => ({ ...f, code: e.target.value }))} className={passwordFieldCls} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" />
                </label>
              </div>

              {twoFactorSetup && !twoFactor?.enabled && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                  <p className="font-extrabold">Thêm khoá này vào ứng dụng Authenticator, rồi nhập mã 6 số để bật:</p>
                  <p className="mt-1 break-all font-mono font-bold">{twoFactorSetup.secret}</p>
                  <p className="mt-2 break-all"><span className="font-bold">Liên kết otpauth:</span> {twoFactorSetup.otpauthUrl}</p>
                  <p className="mt-2 font-extrabold">Mã khôi phục — lưu ở nơi an toàn, chỉ hiện lần này:</p>
                  <p className="mt-1 grid grid-cols-2 gap-1 font-mono font-bold sm:grid-cols-4">
                    {(twoFactorSetup.recoveryCodes || []).map(code => <span key={code}>{code}</span>)}
                  </p>
                </div>
              )}

              {twoFactorMsg && (
                <p className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${twoFactorMsg.type === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-600'}`}>
                  {twoFactorMsg.text}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {!twoFactor?.enabled && !twoFactorSetup && (
                  <PrimaryButton disabled={twoFactorBusy} className="!px-4 !py-2 !text-sm" onClick={async () => {
                    const setup = await runTwoFactor(() => twoFactorService.setup(twoFactorForm.currentPassword))
                    if (setup) setTwoFactorSetup(setup)
                  }}>Thiết lập 2FA</PrimaryButton>
                )}
                {!twoFactor?.enabled && twoFactorSetup && (
                  <PrimaryButton disabled={twoFactorBusy} className="!px-4 !py-2 !text-sm" onClick={async () => {
                    const status = await runTwoFactor(() => twoFactorService.enable(twoFactorForm.code), 'Đã bật xác thực 2 lớp.')
                    if (status) { setTwoFactor(status); setTwoFactorSetup(null); setTwoFactorForm({ currentPassword: '', code: '' }) }
                  }}>Bật 2FA</PrimaryButton>
                )}
                {twoFactor?.enabled && (
                  <GhostButton disabled={twoFactorBusy} className="!border-red-300 !px-4 !py-2 !text-sm !text-red-600 hover:!bg-red-50" onClick={async () => {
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

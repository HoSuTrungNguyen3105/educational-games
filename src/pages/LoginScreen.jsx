import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { PasswordInput, PrimaryButton } from '../components/ui'
import { navigate } from '../lib/router.js'
import ForgotPasswordLink from '../components/ForgotPasswordLink.jsx'

/**
 * Trang đăng nhập QUẢN TRỊ (Nguyên chốt 2026-12-11) — cổng riêng cho
 * quản trị viên + giáo viên tại /admin-login, cũng là màn hình chặn khi
 * vào /dashboard mà chưa đăng nhập. Backend chặn sai cổng vai trò
 * (portal="admin"): học sinh/phụ huynh đăng nhập ở đây sẽ bị từ chối
 * kèm hướng dẫn về đúng trang của mình.
 */
export default function LoginScreen({ onBack, onLogin, showToast }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [needs2fa, setNeeds2fa] = useState(false);
  const [totpCode, setTotpCode] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) { setError("Vui lòng nhập tên đăng nhập và mật khẩu"); return; }
    if (needs2fa && !totpCode.trim()) { setError("Hãy nhập mã xác thực 2 lớp hoặc mã khôi phục"); return; }
    setLoading(true); setError(null);
    try {
      await onLogin(username.trim(), password, "admin", needs2fa ? totpCode.trim() : undefined);
      showToast(`Đăng nhập thành công!`);
      navigate("/dashboard");
    } catch (err) {
      if (err.requires2fa || err.data?.requires2fa) setNeeds2fa(true);
      setError(err.message || "Đăng nhập thất bại");
      setLoading(false);
    }
  };

  return (
    <div className="edu-min-h-screen edu-bg-0f172a edu-flex edu-items-center edu-justify-center edu-px-6 edu-py-10">
      <div className="edu-w-full edu-max-w-md anim-pop">
        <div className="edu-rounded-24px edu-bg-white edu-p-8 edu-shadow-2xl">
          <button onClick={onBack} className="edu-text-sm edu-text-8a7c63 edu-hover-text-ink edu-transition edu-inline-flex edu-items-center edu-gap-1">← Về trang chủ</button>
          <div className="edu-text-center edu-mt-2-2c9310">
            <div className="edu-mb-3 edu-flex edu-justify-center">
              <span className="edu-w-14 edu-h-14 edu-rounded-2xl edu-bg-gradient-to-br edu-from-3b82f6 edu-to-8b5cf6 edu-text-white edu-flex edu-items-center edu-justify-center">
                <ShieldCheck className="edu-w-8 edu-h-8" />
              </span>
            </div>
            <h1 className="edu-font-display edu-text-2xl edu-text-ink">Đăng nhập quản trị</h1>
            <p className="edu-text-sm edu-text-8a7c63 edu-mt-1-cc2c9a">Dành cho quản trị viên và giáo viên</p>
          </div>
          <form onSubmit={submit} className="edu-mt-6 edu-space-y-4">
            <div>
              <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Tên đăng nhập</label>
              <input value={username} onChange={e => { setUsername(e.target.value); setError(null); }}
                className="edu-w-full note-card edu-px-4 edu-py-3 edu-mt-1-cc2c9a edu-border-ink-10 edu-focus-border-ticket" autoComplete="username" autoFocus />
            </div>
            <div>
              <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Mật khẩu</label>
              <PasswordInput value={password} onChange={e => { setPassword(e.target.value); setError(null); }} autoComplete="current-password" />
            </div>
            {needs2fa && (
              <div>
                <label className="edu-text-xs edu-font-mono edu-uppercase edu-text-8a7c63">Mã xác thực 2 lớp / mã khôi phục</label>
                <input
                  value={totpCode}
                  onChange={e => { setTotpCode(e.target.value); setError(null); }}
                  className="edu-w-full note-card edu-px-4 edu-py-3 edu-mt-1-cc2c9a edu-border-ink-10 edu-focus-border-ticket edu-tracking-widest"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="123456"
                  autoFocus
                />
                <p className="edu-mt-1-cc2c9a edu-text-xs edu-text-8a7c63">Mở ứng dụng Authenticator để lấy mã 6 số hiện tại, hoặc nhập một mã khôi phục chưa dùng.</p>
              </div>
            )}
            {error && <p className="edu-text-ticket edu-text-sm">{error}</p>}
            <PrimaryButton type="submit" className="edu-w-full" disabled={loading}>{loading ? "Đang đăng nhập..." : needs2fa ? "Xác nhận mã và vào quản trị →" : "Vào trang quản trị →"}</PrimaryButton>
          </form>
          <div className="edu-mt-3 edu-text-center"><ForgotPasswordLink identifier={username} /></div>
          <div className="edu-mt-5 edu-pt-4 edu-border-t edu-border-ink-10 edu-flex edu-items-center edu-justify-between edu-text-sm">
            <button onClick={() => navigate("/")} className="edu-text-teal edu-font-semibold edu-hover-underline">Học sinh đăng nhập</button>
            <button onClick={() => navigate("/parent")} className="edu-text-teal edu-font-semibold edu-hover-underline">Phụ huynh đăng nhập</button>
          </div>
        </div>
      </div>
    </div>
  );
}

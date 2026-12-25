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
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-md anim-pop">
        <div className="rounded-[24px] bg-white p-8 shadow-2xl">
          <button onClick={onBack} className="text-sm text-[#8A7C63] hover:text-ink transition inline-flex items-center gap-1">← Về trang chủ</button>
          <div className="text-center mt-2">
            <div className="mb-3 flex justify-center">
              <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] text-white flex items-center justify-center">
                <ShieldCheck className="w-8 h-8" />
              </span>
            </div>
            <h1 className="font-display text-2xl text-ink">Đăng nhập quản trị</h1>
            <p className="text-sm text-[#8A7C63] mt-1">Dành cho quản trị viên và giáo viên</p>
          </div>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Tên đăng nhập</label>
              <input value={username} onChange={e => { setUsername(e.target.value); setError(null); }}
                className="w-full note-card px-4 py-3 mt-1 border-ink/10 focus:border-ticket" autoComplete="username" autoFocus />
            </div>
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Mật khẩu</label>
              <PasswordInput value={password} onChange={e => { setPassword(e.target.value); setError(null); }} autoComplete="current-password" />
            </div>
            {needs2fa && (
              <div>
                <label className="text-xs font-mono uppercase text-[#8A7C63]">Mã xác thực 2 lớp / mã khôi phục</label>
                <input
                  value={totpCode}
                  onChange={e => { setTotpCode(e.target.value); setError(null); }}
                  className="w-full note-card px-4 py-3 mt-1 border-ink/10 focus:border-ticket tracking-widest"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="123456"
                  autoFocus
                />
                <p className="mt-1 text-xs text-[#8A7C63]">Mở ứng dụng Authenticator để lấy mã 6 số hiện tại, hoặc nhập một mã khôi phục chưa dùng.</p>
              </div>
            )}
            {error && <p className="text-ticket text-sm">{error}</p>}
            <PrimaryButton type="submit" className="w-full" disabled={loading}>{loading ? "Đang đăng nhập..." : needs2fa ? "Xác nhận mã và vào quản trị →" : "Vào trang quản trị →"}</PrimaryButton>
          </form>
          <div className="mt-3 text-center"><ForgotPasswordLink identifier={username} /></div>
          <div className="mt-5 pt-4 border-t border-ink/10 flex items-center justify-between text-sm">
            <button onClick={() => navigate("/")} className="text-teal font-semibold hover:underline">Học sinh đăng nhập</button>
            <button onClick={() => navigate("/parent")} className="text-teal font-semibold hover:underline">Phụ huynh đăng nhập</button>
          </div>
        </div>
      </div>
    </div>
  );
}

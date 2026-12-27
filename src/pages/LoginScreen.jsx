import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button, Input } from '../components/ui';import { navigate } from '../lib/router.js'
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
    <div className="login-screen__layout admin-flex-row admin-bg-surface">
      <div className="login-screen__block anim-pop">
        <div className="login-screen__panel admin-flat-shadow admin-bg-surface">
          <Button onClick={onBack} className="login-screen__button admin-muted-text">← Về trang chủ</Button>
          <div className="login-screen__text">
            <div className="login-screen__layout--2 admin-flex-row">
              <span className="login-screen__badge admin-gradient-surface admin-flex-row admin-white-text admin-bg-surface">
                <ShieldCheck className="login-screen__shield-check" />
              </span>
            </div>
            <h1 className="login-screen__title">Đăng nhập quản trị</h1>
            <p className="login-screen__text--2 admin-muted-text">Dành cho quản trị viên và giáo viên</p>
          </div>
          <form onSubmit={submit} className="login-screen__form">
            <div>
              <label className="login-screen__label admin-muted-text">Tên đăng nhập</label>
              <Input variant="plain" eventChange value={username} onChange={e => { setUsername(e.target.value); setError(null); }}
                className="login-screen__field note-card" autoComplete="username" autoFocus />
            </div>
            <div>
              <label className="login-screen__label admin-muted-text">Mật khẩu</label>
              <Input variant="password" value={password} onChange={e => { setPassword(e.target.value); setError(null); }} autoComplete="current-password" />
            </div>
            {needs2fa && (
              <div>
                <label className="login-screen__label admin-muted-text">Mã xác thực 2 lớp / mã khôi phục</label>
                <Input variant="plain" eventChange
                  value={totpCode}
                  onChange={e => { setTotpCode(e.target.value); setError(null); }}
                  className="login-screen__field--2 note-card"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="123456"
                  autoFocus
                />
                <p className="login-screen__text--3 admin-muted-text">Mở ứng dụng Authenticator để lấy mã 6 số hiện tại, hoặc nhập một mã khôi phục chưa dùng.</p>
              </div>
            )}
            {error && <p className="login-screen__text--4">{error}</p>}
            <Button variant="primary" type="submit" className="login-screen__primary-button" disabled={loading}>{loading ? "Đang đăng nhập..." : needs2fa ? "Xác nhận mã và vào quản trị →" : "Vào trang quản trị →"}</Button>
          </form>
          <div className="login-screen__text--5"><ForgotPasswordLink identifier={username} /></div>
          <div className="login-screen__layout--3 admin-flex-row">
            <Button onClick={() => navigate("/")} className="login-screen__button--2">Học sinh đăng nhập</Button>
            <Button onClick={() => navigate("/parent")} className="login-screen__button--2">Phụ huynh đăng nhập</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

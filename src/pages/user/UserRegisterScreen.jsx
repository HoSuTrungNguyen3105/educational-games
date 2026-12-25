import { useState } from "react";
import { PasswordInput, PrimaryButton } from "../../components/ui";
import { useSiteConfig } from "../../hooks/useSiteConfig.js";
import { usernameError, USERNAME_HINT, normalizeUsername } from "../../lib/username.js";

export default function UserRegisterScreen({ onBack, onRegistered, onGoLogin, showToast }) {
  // Admin khóa đăng ký ở trang Cài đặt → hiện thông báo + khóa form.
  // Server cũng chặn POST /api/auth/register, đây chỉ là lớp hiển thị.
  const { site } = useSiteConfig();
  const registrationOpen = site?.registrationOpen !== false;
  const [form, setForm] = useState({ username: "", email: "", phone: "", password: "", confirmPassword: "", name: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const update = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setError(null); };

  const submit = async (e) => {
    e.preventDefault();
    const { username, email, phone, password, confirmPassword, name } = form;
    if (!username.trim() || !password || !name.trim()) {
      setError("Vui lòng nhập đầy đủ tên đăng nhập, mật khẩu và họ tên");
      return;
    }
    const unameErr = usernameError(username);
    if (unameErr) { setError(unameErr); return; }
    if (password.length < 6) {
      setError("Mật khẩu phải có ít nhất 6 ký tự");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const created = await onRegistered({
        username: normalizeUsername(username),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        password,
        name: name.trim(),
        fullName: name.trim(),
      });
      showToast(`Đăng ký thành công! Xin chào, ${created?.name || name.trim()}!`);
    } catch (err) {
      setError(err.message || "Đăng ký thất bại");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center px-2 py-2">
      <div className="w-full max-w-md anim-pop">
        <div className="note-card p-5 formbg bg-paper2">
          <button onClick={onBack} className="text-sm text-[#8A7C63] hover:text-ink transition inline-flex items-center gap-1">
            ← Về trang chủ
          </button>
          <div className="text-center mt-2">
            <h1 className="font-display text-2xl text-ink">Đăng ký tài khoản</h1>
            <p className="text-sm text-[#8A7C63] mt-1">Tạo tài khoản để sử dụng tính năng chat</p>
          </div>
          {!registrationOpen && (
            <p className="mt-4 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
              Đăng ký tài khoản mới đang tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên để được cấp tài khoản.
            </p>
          )}
          <form onSubmit={submit} className="mt-6 space-y-3">
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Họ tên *</label>
              <input
                value={form.name}
                onChange={update("name")}
                className="w-full note-card px-4 py-3 mt-1 border-ink/10 focus:border-ticket"
                placeholder="Nguyễn Văn A"
                autoFocus
              />
            </div>
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Tên đăng nhập *</label>
              <input
                value={form.username}
                onChange={update("username")}
                className="w-full note-card px-4 py-3 mt-1 border-ink/10 focus:border-ticket"
                placeholder="nguyenvana"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
              />
              <p className="text-xs text-[#8A7C63] mt-1">{USERNAME_HINT}</p>
            </div>
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Email (tùy chọn)</label>
              <input
                type="email"
                value={form.email}
                onChange={update("email")}
                className="w-full note-card px-4 py-3 mt-1 border-ink/10 focus:border-ticket"
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Số điện thoại / Zalo (tùy chọn)</label>
              <input type="tel" value={form.phone} onChange={update("phone")} className="w-full note-card px-4 py-3 mt-1 border-ink/10 focus:border-ticket" placeholder="0901234567" autoComplete="tel" />
            </div>
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Mật khẩu *</label>
              <PasswordInput
                value={form.password}
                onChange={update("password")}
                placeholder="Tối thiểu 6 ký tự"
              />
            </div>
            <div>
              <label className="text-xs font-mono uppercase text-[#8A7C63]">Xác nhận mật khẩu *</label>
              <PasswordInput
                value={form.confirmPassword}
                onChange={update("confirmPassword")}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
              />
            </div>
            {error && <p className="text-ticket text-sm">{error}</p>}
            <PrimaryButton type="submit" className="w-full" disabled={loading || !registrationOpen}>
              {loading ? "Đang đăng ký..." : registrationOpen ? "Đăng ký →" : "Đăng ký đang tạm khóa"}
            </PrimaryButton>
          </form>
          <div className="mt-4 text-center">
            <p className="text-sm text-[#8A7C63]">
              Đã có tài khoản?{" "}
              <button onClick={onGoLogin} className="text-teal font-semibold hover:underline">
                Đăng nhập
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

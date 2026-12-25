import { useState } from "react";
import { PasswordInput, PrimaryButton } from "../components/ui";
import { apiFetch } from "../services/api.js";
import { navigate } from "../lib/router.js";

/** Trang đặt mật khẩu mới từ link email (#/reset-password?token=…). */
export default function ResetPasswordPage() {
  const token = new URLSearchParams(window.location.hash.split("?")[1] || "").get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return setError("Mật khẩu mới cần ít nhất 6 ký tự");
    if (password !== confirm) return setError("Hai lần nhập mật khẩu chưa khớp");
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/auth/reset-password", { method: "POST", body: { token, password } });
      setDone(true);
    } catch (err) {
      setError(err.message || "Chưa đặt lại được mật khẩu");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-full flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-md anim-pop">
        <div className="note-card p-8 formbg bg-paper2">
          <h1 className="font-display text-2xl text-ink text-center">Đặt mật khẩu mới</h1>
          {done ? (
            <div className="mt-5 text-center">
              <p className="text-sm font-semibold text-emerald-600">
                Đã đặt mật khẩu mới! Các phiên đăng nhập cũ đã bị đăng xuất.
              </p>
              <PrimaryButton className="mt-4 w-full" onClick={() => navigate("/")}>
                Về trang chủ đăng nhập
              </PrimaryButton>
            </div>
          ) : !token ? (
            <p className="mt-4 text-center text-sm text-ticket">
              Link thiếu mã đặt lại. Hãy bấm đúng link trong email hoặc yêu cầu lại
              từ trang đăng nhập.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-[#8A7C63]">Mật khẩu mới (người lớn: ít nhất 10 ký tự, gồm chữ và số)</label>
                <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </div>
              <div>
                <label className="text-xs font-mono uppercase text-[#8A7C63]">Nhập lại mật khẩu</label>
                <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </div>
              {error && <p className="text-ticket text-sm">{error}</p>}
              <PrimaryButton type="submit" className="w-full" disabled={busy}>
                {busy ? "Đang lưu…" : "Đặt mật khẩu mới"}
              </PrimaryButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { apiFetch } from "../services/api.js";

/**
 * Link "Quên mật khẩu?" dùng chung ở mọi màn đăng nhập: bấm → nhập tên
 * đăng nhập/email → máy chủ gửi link đặt lại về email của tài khoản.
 */
export default function ForgotPasswordLink({ identifier = "" }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(identifier);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!value.trim() || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: { identifier: value.trim() },
      });
      setMsg({ ok: true, text: r?.message || "Đã gửi yêu cầu. Hãy kiểm tra hộp thư email." });
    } catch (err) {
      setMsg({ ok: false, text: err.message || "Chưa gửi được, thử lại sau nhé." });
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => { setValue(identifier); setOpen(true); }}
        className="text-sm text-teal font-semibold hover:underline"
      >
        Quên mật khẩu?
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-ink/10 bg-white/60 p-3 text-left">
      <label className="text-xs font-mono uppercase text-[#8A7C63]">
        Tên đăng nhập hoặc email
      </label>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="mt-1 w-full rounded-xl border border-ink/10 px-3 py-2 text-sm"
        autoComplete="username"
        autoFocus
      />
      <p className="mt-1.5 text-[11px] text-ink/50">
        Link đặt lại mật khẩu sẽ gửi về email của tài khoản (hạn 30 phút).
        Học sinh chưa có email hãy nhờ giáo viên/admin đặt lại.
      </p>
      {msg && (
        <p className={`mt-2 text-sm font-semibold ${msg.ok ? "text-emerald-600" : "text-ticket"}`}>
          {msg.text}
        </p>
      )}
      <div className="mt-2.5 flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-teal px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? "Đang gửi…" : "Gửi link đặt lại"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl px-3 py-2 text-sm font-semibold text-ink/60 hover:text-ink"
        >
          Đóng
        </button>
      </div>
    </form>
  );
}

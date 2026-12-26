import { useState } from "react";
import { userService } from "../../../services/api.js";
import { ChangePasswordCard } from "../profile/ProfileSections.jsx";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";

// ── Cài đặt tài khoản ─────────────────────────────────────────────────────
export default function SettingsSection({ user, showToast }) {
  const [name, setName] = useState(user?.name || "");
  const [fullName, setFullName] = useState(user?.fullName || user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [email, setEmail] = useState(user?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  async function saveProfile(e) {
    e.preventDefault();
    if (!name.trim()) { setProfileError("Họ tên không được để trống."); return; }
    setSavingProfile(true); setProfileError("");
    try {
      await userService.updateProfile({
        name: name.trim(),
        fullName: fullName.trim() || name.trim(),
        phone: phone.trim(),
        email: email.trim(),
      });
      if (showToast) showToast("Đã cập nhật thông tin tài khoản", "success");
    } catch (err) {
      setProfileError(err.message || "Cập nhật thất bại, vui lòng thử lại.");
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="edu-space-y-4 edu-max-w-2xl">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b">Cài đặt tài khoản</h1>
        <p className="edu-text-sm edu-text-64748b edu-mt-0-5-f8e47d">Thông tin tài khoản phụ huynh của bạn.</p>
      </div>
      <div className={`${cardCls} edu-p-5 edu-space-y-2 edu-text-sm`}>
        <p><span className="edu-text-64748b">Họ tên đầy đủ:</span> <b className="edu-text-1e293b">{user?.fullName || user?.name || "—"}</b></p>
        <p><span className="edu-text-64748b">Số điện thoại:</span> <b className="edu-text-1e293b">{user?.phone || "—"}</b></p>
        <p><span className="edu-text-64748b">Tên đăng nhập:</span> <b className="edu-text-1e293b">@{user?.username || "—"}</b></p>
        {user?.email && <p><span className="edu-text-64748b">Email:</span> <b className="edu-text-1e293b">{user.email}</b></p>}
        <p><span className="edu-text-64748b">Vai trò:</span> <b className="edu-text-1e293b">Phụ huynh</b></p>
      </div>
      <form onSubmit={saveProfile} className={`${cardCls} edu-p-5 edu-space-y-3`}>
        <h2 className="edu-font-bold edu-text-1e293b">Thông tin cá nhân</h2>
        <label className="edu-block edu-text-xs edu-font-bold edu-text-64748b">Tên hiển thị
          <input value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} edu-mt-1-cc2c9a`} autoComplete="nickname" required />
        </label>
        <label className="edu-block edu-text-xs edu-font-bold edu-text-64748b">Họ tên đầy đủ
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${inputCls} edu-mt-1-cc2c9a`} autoComplete="name" required />
        </label>
        <label className="edu-block edu-text-xs edu-font-bold edu-text-64748b">Số điện thoại / Zalo
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputCls} edu-mt-1-cc2c9a`} autoComplete="tel" placeholder="0901234567" />
        </label>
        <label className="edu-block edu-text-xs edu-font-bold edu-text-64748b">Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} edu-mt-1-cc2c9a`} autoComplete="email" placeholder="email@vidu.vn" />
        </label>
        {profileError && <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">{profileError}</p>}
        <button type="submit" disabled={savingProfile} className={btnPrimary}>{savingProfile ? "Đang lưu..." : "Lưu thông tin"}</button>
      </form>
      <ChangePasswordCard
        variant="parent"
        onSuccess={() => showToast && showToast("Đã đổi mật khẩu thành công", "success")}
      />
    </div>
  );
}

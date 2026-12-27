import { useState } from "react";
import { userService } from "../../../services/api.js";
import { ChangePasswordCard } from "../profile/ProfileSections.jsx";
import { btnPrimary, cardCls, inputCls } from "./parentStyles.js";

import { Button, Input } from "../../../components/ui";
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
    <div className="settings-section__block">
      <div>
        <h1 className="settings-section__title">Cài đặt tài khoản</h1>
        <p className="settings-section__text">Thông tin tài khoản phụ huynh của bạn.</p>
      </div>
      <div className={`${cardCls} settings-section__text--2`}>
        <p><span className="settings-section__text--3">Họ tên đầy đủ:</span> <b className="settings-section__text--4">{user?.fullName || user?.name || "—"}</b></p>
        <p><span className="settings-section__text--3">Số điện thoại:</span> <b className="settings-section__text--4">{user?.phone || "—"}</b></p>
        <p><span className="settings-section__text--3">Tên đăng nhập:</span> <b className="settings-section__text--4">@{user?.username || "—"}</b></p>
        {user?.email && <p><span className="settings-section__text--3">Email:</span> <b className="settings-section__text--4">{user.email}</b></p>}
        <p><span className="settings-section__text--3">Vai trò:</span> <b className="settings-section__text--4">Phụ huynh</b></p>
      </div>
      <form onSubmit={saveProfile} className={`${cardCls} settings-section__form`}>
        <h2 className="settings-section__section-title">Thông tin cá nhân</h2>
        <label className="settings-section__label">Tên hiển thị
          <Input variant="plain" eventChange value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} settings-section__field`} autoComplete="nickname" required />
        </label>
        <label className="settings-section__label">Họ tên đầy đủ
          <Input variant="plain" eventChange value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${inputCls} settings-section__field`} autoComplete="name" required />
        </label>
        <label className="settings-section__label">Số điện thoại / Zalo
          <Input variant="plain" eventChange type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputCls} settings-section__field`} autoComplete="tel" placeholder="0901234567" />
        </label>
        <label className="settings-section__label">Email
          <Input variant="plain" eventChange type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} settings-section__field`} autoComplete="email" placeholder="email@vidu.vn" />
        </label>
        {profileError && <p className="settings-section__badge admin-border-danger admin-bg-surface admin-accent-surface">{profileError}</p>}
        <Button type="submit" disabled={savingProfile} className={btnPrimary}>{savingProfile ? "Đang lưu..." : "Lưu thông tin"}</Button>
      </form>
      <ChangePasswordCard
        variant="parent"
        onSuccess={() => showToast && showToast("Đã đổi mật khẩu thành công", "success")}
      />
    </div>
  );
}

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
    <div className="space-y-4 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B]">Cài đặt tài khoản</h1>
        <p className="text-sm text-[#64748B] mt-0.5">Thông tin tài khoản phụ huynh của bạn.</p>
      </div>
      <div className={`${cardCls} p-5 space-y-2 text-sm`}>
        <p><span className="text-[#64748B]">Họ tên đầy đủ:</span> <b className="text-[#1E293B]">{user?.fullName || user?.name || "—"}</b></p>
        <p><span className="text-[#64748B]">Số điện thoại:</span> <b className="text-[#1E293B]">{user?.phone || "—"}</b></p>
        <p><span className="text-[#64748B]">Tên đăng nhập:</span> <b className="text-[#1E293B]">@{user?.username || "—"}</b></p>
        {user?.email && <p><span className="text-[#64748B]">Email:</span> <b className="text-[#1E293B]">{user.email}</b></p>}
        <p><span className="text-[#64748B]">Vai trò:</span> <b className="text-[#1E293B]">Phụ huynh</b></p>
      </div>
      <form onSubmit={saveProfile} className={`${cardCls} p-5 space-y-3`}>
        <h2 className="font-bold text-[#1E293B]">Thông tin cá nhân</h2>
        <label className="block text-xs font-bold text-[#64748B]">Tên hiển thị
          <input value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} mt-1`} autoComplete="nickname" required />
        </label>
        <label className="block text-xs font-bold text-[#64748B]">Họ tên đầy đủ
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={`${inputCls} mt-1`} autoComplete="name" required />
        </label>
        <label className="block text-xs font-bold text-[#64748B]">Số điện thoại / Zalo
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputCls} mt-1`} autoComplete="tel" placeholder="0901234567" />
        </label>
        <label className="block text-xs font-bold text-[#64748B]">Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1`} autoComplete="email" placeholder="email@vidu.vn" />
        </label>
        {profileError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{profileError}</p>}
        <button type="submit" disabled={savingProfile} className={btnPrimary}>{savingProfile ? "Đang lưu..." : "Lưu thông tin"}</button>
      </form>
      <ChangePasswordCard
        variant="parent"
        onSuccess={() => showToast && showToast("Đã đổi mật khẩu thành công", "success")}
      />
    </div>
  );
}

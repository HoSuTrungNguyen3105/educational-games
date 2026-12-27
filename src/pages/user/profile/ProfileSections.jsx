// Các khối nội dung của trang Hồ sơ — DÙNG CHUNG cho trang Bé
// (KidDashboard, có sidebar trái trên desktop): nội dung/handler lấy từ một
// nguồn duy nhất là `vm` do hook useProfileVm dựng lên.
// LƯU Ý attendance: các import IconCalendar (ui), UserCheck (lucide),
// hasUserPermission (roles) và navigate (router) đã gỡ khỏi file này vì
// chỉ khối "Chấm công" ở ClassSection dùng — khối đó đang comment-out
// (xem ghi chú ở ClassSection), bật lại attendance thì khôi phục cả 4.
import { useEffect, useState } from "react";
import { IconCheck, IconChevronDown, IconDownload, IconBell, IconCheckCircle, IconTrash } from '../../../components/ui/index.js';
import { GraduationCap, ChevronUp, ChevronRight, Copy, Palette, Smartphone, Monitor, Apple, BellRing, BellOff, TriangleAlert, Send, RefreshCw, Info, Share2, SquarePlus, EllipsisVertical, Gamepad2, Settings, Pencil, Shirt, PawPrint, Crown, Star, Sprout, Target, School, User, Save, Loader2, ClipboardList, Megaphone, Users, Trophy, KeyRound
} from "lucide-react";
import { navigate } from "../../../lib/router.js";
import { assignmentService, classService, notificationService, leaderboardService, authService } from "../../../services/api.js";
import DressUpAvatar, { DressUpAvatarSmall } from "../../../components/avatar/DressUpAvatar.jsx";
import KidSettingsCard from "../../../components/profile/KidSettingsCard.jsx";
import { getRoleLabel } from "../../../config/roles.js";
import { getLevelProgress } from "../../../lib/utils.js";
import { AGE_CODES, gradeForAgeCode, ageCodeForGrade, gradeFromClassName } from "../../../lib/ageCodes.js";
import { gradeLabel, ageForGrade, useKidSettings } from "../../../lib/kidSettings.js";
import { getPushSupportStatus } from "../../../firebase/messaging.js";
import { outfitName, describeOutfit } from "../../../lib/dressUpAvatar.js";

/** Huy hiệu cấp độ cạnh avatar (mầm / sao / vương miện theo Lv). */
export function LevelBadge({ lv }) {
  return (
    <span className="absolute -bottom-0.5 -right-0.5 leading-none">
      {lv.level >= 10 ? <Crown className="w-4 h-4 text-amber-500" /> : lv.level >= 5 ? <Star className="w-4 h-4 text-amber-400" fill="currentColor" /> : <Sprout className="w-4 h-4 text-emerald-500" />}
    </span>
  );
}

/** Avatar tròn viền accent + huy hiệu cấp — sidebar desktop và header mobile dùng chung. */
export function AvatarWithBadge({ vm, size = 56 }) {
  const { outfit, lv } = vm;
  const profileReady = vm.profileReady !== false;
  return (
    <div className="relative shrink-0">
      <div className="rounded-full" style={{ border: "2px solid var(--accent)", padding: 2 }}>
        {profileReady ? (
          <DressUpAvatarSmall
            kind="avatar"
            state={outfit.avatar.value}
            size={size}
            label={`Avatar ${outfitName("avatar", outfit.avatar.value)}`}
          />
        ) : (
          <div aria-label="Đang tải avatar" className="animate-pulse rounded-full bg-ink/10" style={{ width: size, height: size }} />
        )}
      </div>
      {profileReady && <LevelBadge lv={lv} />}
    </div>
  );
}

/** Tóm tắt danh tính (avatar + tên + @username + chip vai trò) — sidebar desktop. */
export function IdentitySummary({ vm }) {
  const { user } = vm;
  return (
    <div className="flex items-center gap-3">
      <AvatarWithBadge vm={vm} size={56} />
      <div className="flex-1 min-w-0">
        <h1 className="font-display text-base text-ink truncate">{user.name}</h1>
        <p className="text-[11px] font-mono text-ink/40 truncate">@{user.username}</p>
        <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
          style={{ background: "var(--accent-bg, #dbeafe)", color: "var(--accent)" }}>
          {getRoleLabel(user.role)}
        </span>
      </div>
    </div>
  );
}

/** Thanh tiến độ cấp độ (Lv + thanh xu tích lũy). */
export function LevelBar({ lv, loading = false }) {
  if (loading) {
    return (
      <div aria-label="Đang tải cấp độ">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-9 shrink-0 animate-pulse rounded bg-ink/10" />
          <div className="h-2.5 flex-1 animate-pulse rounded-full bg-ink/10" />
        </div>
        <div className="mt-1.5 h-2.5 w-20 animate-pulse rounded bg-ink/10" />
      </div>
    );
  }
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold shrink-0" style={{ color: "var(--accent)" }}>Lv{lv.level}</span>
        <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--bg)" }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: lv.percent + "%", background: "var(--accent)" }} />
        </div>
      </div>
      {/* Ngưỡng cấp của getLevelProgress tính theo XU (số xu tích lũy),
          không phải XP — trước đây ghi "XP" khiến người dùng tưởng mâu
          thuẫn với "Điểm kinh nghiệm" (stats.totalXP) ở dưới. */}
      <p className="text-[10px] font-mono text-ink/40 mt-1">{lv.earned}/{lv.needed} xu</p>
    </div>
  );
}

/** Chỉ số ví — rows kẻ lông mày, không lồng thẻ trong thẻ (sidebar desktop). */
export function WalletRows({ wallet }) {
  return (
    <dl className="text-xs">
      {wallet.map((w, i) => (
        <div key={w.label} className="flex items-center justify-between gap-2 py-2"
          style={i ? { borderTop: "1px solid var(--line)" } : undefined}>
          <dt className="text-ink/55 inline-flex items-center gap-2">
            <span className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
              style={{ background: "var(--accent-bg)", color: "var(--accent)" }}>
              {w.icon}
            </span>
            {w.label}
          </dt>
          <dd className="font-bold font-mono text-sm text-ink" aria-label={w.loading ? `Đang tải ${w.label.toLowerCase()}` : undefined}>
            {w.loading
              ? <span aria-hidden="true" className="inline-block h-3.5 w-10 rounded bg-ink/10 animate-pulse align-middle" />
              : w.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Bản nháp form hồ sơ từ user hiện tại (null ở server ↔ "" trong form).
 *  Server trống ageCode/gender (tài khoản tạo trước khi có hai trường này,
 *  bé chỉ chọn ở màn chào trên máy) thì lấy cài đặt bé trên máy — cùng
 *  nguồn sidebar đang hiện Lớp/Bé trai — thay vì "Chưa chọn" lệch nhau.
 *  Lưu form sẽ ghi hai giá trị này lên server, từ đó server là nguồn thật. */
function profileDraftFrom(user, kid) {
  const kidGender = kid?.gender === "female" ? "girl" : kid?.gender === "male" ? "boy" : kid?.gender;
  return {
    name: user?.name || "",
    fullName: user?.fullName || user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    ageCode: user?.ageCode || (kid?.grade ? ageCodeForGrade(kid.grade) || "" : ""),
    gender: user?.gender || (kidGender === "boy" || kidGender === "girl" ? kidGender : ""),
  };
}

const PROFILE_FIELD_CLS = "w-full px-3 py-2 rounded-lg bg-ink/5 border border-ink/10 text-sm font-body text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-gold/30";
const PROFILE_LABEL_CLS = "block text-[11px] font-bold text-ink/50 mb-1";

/**
 * Thẻ "Thông tin cá nhân" — dùng chung desktop (tab Tổng quan) và mobile:
 * FORM sửa tên hiển thị / email / lớp / (danh tính + cấp độ chỉ hiện
 * mobile, desktop đã có ở cột trái — tránh lặp, Nguyên 21/12/2026)
 * giới tính, lưu qua `vm.handleUpdateProfile` (PUT /auth/me ở container).
 * Email để trống nghĩa là giữ nguyên email hiện tại (đúng ngữ nghĩa của
 * server: field email rỗng thì không cập nhật) — chỉ gửi khi có nhập.
 */
export function PersonalInfoCard({ vm }) {
  const { user, lv, handleUpdateProfile, apiErrorMessage } = vm;
  const kid = useKidSettings();
  const [draft, setDraft] = useState(() => profileDraftFrom(user, kid));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Đổi sang tài khoản khác (id khác) thì nạp lại bản nháp từ hồ sơ mới —
  // reset ngay trong render (mẫu React khuyến nghị) thay vì effect. Cùng
  // một tài khoản thì KHÔNG nạp lại: hồ sơ được làm mới ở nơi khác (vd
  // lưu bộ đồ) không được ghi đè bản nháp đang sửa dở.
  const [draftForId, setDraftForId] = useState(user.id);
  if (draftForId !== user.id) {
    setDraftForId(user.id);
    setDraft(profileDraftFrom(user, kid));
    setFormError("");
  }
  // Hồ sơ khởi tạo từ user đăng nhập (thường thiếu ageCode/gender), rồi
  // /auth/me về sau mới có đủ — draft đóng băng từ khung đầu khiến form
  // hiện "Chưa chọn" dù sidebar đã hiện Lớp/Bé trai. Đồng bộ từng trường
  // khi server đổi giá trị VÀ bé chưa sửa trường đó (draft còn bằng giá
  // trị server cũ) — không ghi đè bản nháp đang sửa dở.
  const [prevUser, setPrevUser] = useState(user);
  const [prevKid, setPrevKid] = useState(kid);
  if (prevUser !== user || prevKid !== kid) {
    const prev = profileDraftFrom(prevUser, prevKid);
    const next = profileDraftFrom(user, kid);
    setPrevUser(user);
    setPrevKid(kid);
    setDraft((d) => {
      const merged = { ...d };
      for (const k of Object.keys(next)) if (d[k] === prev[k]) merged[k] = next[k];
      return merged;
    });
  }

  const baseline = profileDraftFrom(user, kid);
  const dirty =
    draft.name !== baseline.name ||
    draft.fullName !== baseline.fullName ||
    draft.phone !== baseline.phone ||
    draft.email !== baseline.email ||
    draft.ageCode !== baseline.ageCode ||
    draft.gender !== baseline.gender;

  const setField = (field) => (e) => {
    setDraft((d) => ({ ...d, [field]: e.target.value }));
    setFormError("");
  };

  async function handleSave(e) {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setFormError("Tên hiển thị không được để trống");
      return;
    }
    const email = draft.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setFormError("Email không đúng định dạng");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        name,
        fullName: draft.fullName.trim() || name,
        phone: draft.phone.trim(),
        ageCode: draft.ageCode || null,
        gender: draft.gender || null,
      };
      if (email) payload.email = email;
      const updated = await handleUpdateProfile(payload);
      setDraft(profileDraftFrom(updated, kid));
    } catch (err) {
      // Form giữ nguyên nội dung đang sửa + hiện lỗi tại chỗ (toast lỗi
      // đã bắn ở container) — không đóng form, không mất bản nháp.
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl p-4 shadow-sm" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--accent-bg)" }}>
          <User className="w-4 h-4" style={{ color: "var(--accent)" }} />
        </span>
        <span className="font-display text-sm text-ink">Thông tin cá nhân</span>
        {/* @username + vai trò: cột trái desktop chưa có hai thông tin
            này nên giữ gọn cạnh tiêu đề thẻ (Nguyên 21/12/2026: bỏ
            lặp avatar/tên/Lv/xu đã có ở cột trái). */}
        <span className="ml-auto flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[11px] font-mono text-ink/40">@{user.username}</span>
          <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
            style={{ background: "var(--accent-bg, #dbeafe)", color: "var(--accent)" }}>
            {getRoleLabel(user.role)}
          </span>
        </span>
      </div>

      {/* Danh tính + cấp độ chỉ hiện trên mobile (không có cột trái);
          desktop cột trái đã hiện avatar/tên/xu/sao/Lv nên ẩn để
          không lặp nội dung. */}
      <div className="lg:hidden">
        <IdentitySummary vm={vm} />
        <div className="mt-3">
          <LevelBar lv={lv} loading={vm.profileReady === false} />
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-4 pt-4 space-y-3" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={PROFILE_LABEL_CLS} htmlFor="pf-name">Tên hiển thị</label>
            <input id="pf-name" className={PROFILE_FIELD_CLS} value={draft.name}
              onChange={setField("name")} placeholder="Tên của bé" autoComplete="name" />
          </div>
          <div>
            <label className={PROFILE_LABEL_CLS} htmlFor="pf-full-name">Họ tên đầy đủ</label>
            <input id="pf-full-name" className={PROFILE_FIELD_CLS} value={draft.fullName}
              onChange={setField("fullName")} placeholder="Họ và tên đầy đủ" autoComplete="name" />
          </div>
          <div>
            <label className={PROFILE_LABEL_CLS} htmlFor="pf-phone">Số điện thoại / Zalo</label>
            <input id="pf-phone" type="tel" className={PROFILE_FIELD_CLS} value={draft.phone}
              onChange={setField("phone")} placeholder="0901234567" autoComplete="tel" />
          </div>
          <div>
            <label className={PROFILE_LABEL_CLS} htmlFor="pf-email">Email</label>
            <input id="pf-email" type="email" className={PROFILE_FIELD_CLS} value={draft.email}
              onChange={setField("email")} placeholder="vidu@email.com" autoComplete="email" />
          </div>
          <div>
            <label className={PROFILE_LABEL_CLS} htmlFor="pf-grade">Lớp</label>
            <select id="pf-grade" className={PROFILE_FIELD_CLS} value={draft.ageCode} onChange={setField("ageCode")}>
              <option value="">Chưa chọn</option>
              {AGE_CODES.map((code) => {
                const g = gradeForAgeCode(code);
                return (
                  <option key={code} value={code}>
                    {gradeLabel(g)} · {ageForGrade(g)} tuổi
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className={PROFILE_LABEL_CLS} htmlFor="pf-gender">Giới tính</label>
            <select id="pf-gender" className={PROFILE_FIELD_CLS} value={draft.gender} onChange={setField("gender")}>
              <option value="">Chưa chọn</option>
              <option value="boy">Bạn trai</option>
              <option value="girl">Bạn gái</option>
            </select>
          </div>
        </div>

        {formError && <p className="text-xs text-red-500">{formError}</p>}

        <div className="flex items-center gap-2.5">
          <button type="submit" disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
            style={{ background: "var(--accent)" }}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {saving ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
          {dirty && !saving && <span className="text-[11px] text-ink/40">Có thay đổi chưa lưu</span>}
        </div>
      </form>
    </section>
  );
}

export function OutfitSection({ vm }) {
  const { outfit, outfitReady, setCustomizer } = vm;
  return (
    <>
    {/* Avatar & thú cưng */}
    <section id="sec-outfit" className="scroll-mt-4 rounded-2xl p-4 shadow-sm" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
      <div className="flex items-center gap-2 mb-3">
        <Palette className="w-4 h-4" style={{ color: "var(--accent)" }} />
        <span className="font-display text-sm text-ink">Avatar &amp; thú cưng</span>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
        {[
          { kind: "avatar", icon: <Shirt className="w-3.5 h-3.5" />, title: "Nhân vật", btn: "Tùy chỉnh Avatar" },
          { kind: "pet", icon: <PawPrint className="w-3.5 h-3.5" />, title: "Thú cưng", btn: "Tùy chỉnh Pet" },
        ].map(({ kind, icon, title, btn }) => {
          const state = outfit[kind].value;
          const parts = describeOutfit(kind, state);
          // Chưa nạp xong diện mạo từ API: skeleton, không vẽ nhân vật
          // cache/mặc định kẻo chớp sai nhân vật rồi mới đổi.
          const ready = !outfitReady || outfitReady[kind];
          return (
            <div key={kind} className="rounded-lg p-2.5 flex flex-col items-center gap-1.5" style={{ background: "var(--bg)" }}>
              <div className="w-full flex-1 grid place-items-center py-1">
                {ready ? (
                  <DressUpAvatar kind={kind} state={state} size={132}
                    label={`${outfitName(kind, state)} — ${title}`} />
                ) : (
                  <div aria-hidden className="animate-pulse rounded-2xl bg-ink/10" style={{ width: 132, height: 132 }} />
                )}
              </div>
              <p className="font-display text-sm text-ink text-center leading-tight inline-flex items-center gap-1">
                {icon} {ready ? (outfitName(kind, state) || title) : title}
              </p>
              <p className="text-[11px] text-ink/45 text-center leading-tight min-h-[28px] px-1">
                {ready ? (parts.length ? parts.join(" · ") : "Chưa mặc gì") : "Đang tải..."}
              </p>
              <button
                disabled={!ready}
                onClick={() => setCustomizer(kind)}
                className="mt-1 w-full rounded-lg text-white py-2 text-xs font-body font-semibold transition active:scale-[0.98] disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                style={{ background: "var(--accent)" }}
              >
                <Pencil className="w-3.5 h-3.5" /> {btn}
              </button>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-ink/40 text-center mt-3 leading-snug">
        Bộ đồ lưu trong hồ sơ, dùng chung với game <b>Tiệm thời trang cho Bé</b> và <b>Tiệm thay đồ thú cưng</b>.
      </p>
    </section>
    </>
  );
}


/* ── Thông tin lớp (Nguyên giao 20/12/2026): dưới thẻ lớp hiện giáo viên
 * phụ trách/sĩ số/năm học, bài tập & bài kiểm tra của lớp sắp đến hạn,
 * và thông báo giáo viên/admin gửi cho lớp. Dùng API sẵn có, tất cả đều
 * tự giới hạn theo lớp của học sinh ở server:
 *  - classService.list(): học sinh chỉ nhận lớp của mình (kèm teacherName,
 *    studentCount, schoolYear đã enrich phía server).
 *  - assignmentService.list(): học sinh chỉ nhận bài ACTIVE của lớp mình;
 *    getMyCompleted() cho biết bài đã nộp + điểm.
 *  - notificationService.listBanner(): thông báo broadcast em nhận được;
 *    lọc data.classId trùng lớp mình mới hiện (không lộ lớp khác).
 * Khối nào lỗi API thì ẩn khối đó, không vỡ trang Hồ sơ. */
function deadlineLabel(deadline) {
  if (!deadline) return { text: "Không có hạn nộp", tone: "text-ink/45" };
  const ms = new Date(deadline).getTime() - Date.now();
  const when = new Date(deadline).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  if (Number.isNaN(ms)) return { text: `Hạn nộp: ${when}`, tone: "text-ink/45" };
  if (ms < 0) return { text: `Quá hạn ${when}`, tone: "text-red-500 font-semibold" };
  const hours = Math.floor(ms / 3600000);
  const left = hours >= 48 ? `còn ${Math.ceil(hours / 24)} ngày` : hours >= 1 ? `còn ${hours} giờ` : "còn dưới 1 giờ";
  return { text: `Hạn nộp ${when} · ${left}`, tone: hours < 24 ? "text-amber-600 font-semibold" : "text-ink/45" };
}

function ClassInfoBlocks({ userId, classId }) {
  const [cls, setCls] = useState(undefined); // undefined = đang tải, null = lỗi/không có
  const [assignments, setAssignments] = useState(undefined);
  const [notices, setNotices] = useState(undefined);
  const [rankBoard, setRankBoard] = useState(undefined);
  // Bảng vàng toàn trường gộp vào khối xếp hạng này thành tab thứ hai
  // (Nguyên 20/12/2026 tối: xóa mục Bảng vàng riêng ở sidebar Hồ sơ).
  const [rankTab, setRankTab] = useState("class"); // "class" | "school"
  const [organization, setOrganization] = useState(undefined); // nhóm + chỗ ngồi cô/thầy xếp
  const [schoolBoard, setSchoolBoard] = useState(undefined); // undefined = chưa tải

  useEffect(() => {
    let alive = true;
    classService.list()
      .then((list) => { if (alive) { const rows = Array.isArray(list) ? list : []; setCls((classId ? rows.find((c) => String(c.id) === String(classId)) : null) || (rows.length === 1 ? rows[0] : null)); } })
      .catch(() => { if (alive) setCls(null); });
    Promise.all([
      assignmentService.list().catch(() => null),
      assignmentService.getMyCompleted().catch(() => []),
    ]).then(([list, completed]) => {
      if (!alive) return;
      if (!Array.isArray(list)) { setAssignments(null); return; }
      const doneById = new Map((completed || []).map((c) => [c.assignment?.id, c]));
      const now = Date.now();
      const sorted = [...list].sort((a, b) => {
        const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        const aPast = da < now, bPast = db < now;
        if (aPast !== bPast) return aPast ? 1 : -1; // sắp đến hạn trước, quá hạn xuống cuối
        return da - db;
      });
      setAssignments(sorted.slice(0, 5).map((a) => ({ ...a, done: doneById.get(a.id) || null })));
    });
    return () => { alive = false; };
  }, [classId]);

  useEffect(() => {
    if (cls === undefined) return;
    if (!cls?.id) { setNotices(null); return; }
    let alive = true;
    notificationService.listBanner()
      .then((list) => {
        if (!alive) return;
        const mine = (Array.isArray(list) ? list : [])
          .filter((n) => n.data?.classId && String(n.data.classId) === String(cls.id));
        setNotices(mine.slice(0, 5));
      })
      .catch(() => { if (alive) setNotices(null); });
    return () => { alive = false; };
  }, [cls]);

  // Nhóm & chỗ ngồi: cô/thầy chia ở Công cụ lớp học, lưu API theo lớp.
  useEffect(() => {
    if (!cls?.id) return undefined;
    let alive = true;
    Promise.all([
      classService.getOrganization(cls.id).catch(() => null),
      classService.getStudents(cls.id).catch(() => []),
    ]).then(([org, students]) => {
      if (!alive) return;
      if (!org) { setOrganization(null); return; }
      const nameById = Object.fromEntries((students || []).map((s) => [String(s.id), s.displayName || s.name || s.username || "Bạn"]));
      setOrganization({ ...org, nameById });
    });
    return () => { alive = false; };
  }, [cls?.id]);

  useEffect(() => {
    let alive = true;
    leaderboardService.classRank()
      .then((data) => { if (alive) setRankBoard(data?.students?.length ? data : null); })
      .catch(() => { if (alive) setRankBoard(null); });
    return () => { alive = false; };
  }, []);

  // Tab Bảng vàng toàn trường: chỉ tải khi bé bấm sang lần đầu.
  useEffect(() => {
    if (rankTab !== "school" || schoolBoard !== undefined) return;
    let alive = true;
    leaderboardService.list()
      .then((list) => {
        if (!alive) return;
        const arr = Array.isArray(list) ? list : list?.users || list?.data || [];
        // Bảng vàng cũ xếp theo xu giảm dần — giữ nguyên thứ tự đó.
        setSchoolBoard([...arr].sort((a, b) => (Number(b?.coins) || 0) - (Number(a?.coins) || 0)));
      })
      .catch(() => { if (alive) setSchoolBoard(null); });
    return () => { alive = false; };
  }, [rankTab, schoolBoard]);

  const cardCls = "rounded-2xl p-4 shadow-sm";
  const cardStyle = { background: "var(--card)", border: "1px solid var(--line)" };
  const skeleton = (
    <div className="space-y-2" aria-hidden>
      {[0, 1, 2].map((i) => <div key={i} className="animate-pulse rounded-lg bg-ink/10 h-10" />)}
    </div>
  );

  return (
    <>
      {cls && (cls.teacherName || cls.studentCount > 0 || cls.schoolYear) && (
        <div className="flex flex-wrap gap-2">
          {cls.teacherName && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-ink/70" style={cardStyle}>
              <User className="w-3.5 h-3.5 text-gold" /> Giáo viên: {cls.teacherName}
            </span>
          )}
          {cls.studentCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-ink/70" style={cardStyle}>
              <Users className="w-3.5 h-3.5 text-gold" /> Sĩ số: {cls.studentCount} bạn
            </span>
          )}
          {cls.schoolYear && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-ink/70" style={cardStyle}>
              <GraduationCap className="w-3.5 h-3.5 text-gold" /> Năm học {cls.schoolYear}
            </span>
          )}
        </div>
      )}

      {organization !== null && (
        <div className={cardCls} style={cardStyle}>
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-gold" />
            <span className="font-display text-sm text-ink">Nhóm &amp; chỗ ngồi của lớp</span>
            {organization?.updatedAt && (
              <span className="ml-auto text-[11px] text-ink/40">
                Cập nhật {new Date(organization.updatedAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>
          {organization === undefined ? skeleton : (() => {
            const { groups, seating, nameById } = organization;
            const myGroup = groups?.assignments?.[userId];
            const roleLabels = { leader: "Trưởng nhóm", secretary: "Thư ký", reporter: "Báo cáo viên", timer: "Giữ thời gian", logistics: "Hậu cần", critic: "Phản biện" };
            const mySeat = Object.entries(seating?.seats || {}).find(([, id]) => String(id) === String(userId))?.[0];
            const seatMatch = /^c(\d+)r(\d+)s(\d+)$/.exec(mySeat || "");
            const cfg = seating?.config || {};
            const desk = seatMatch ? (cfg.numberFrom === "back" ? cfg.rows - Number(seatMatch[2]) : Number(seatMatch[2]) + 1) : null;
            const hasGroups = Object.keys(groups?.assignments || {}).length > 0;
            const hasSeats = Object.keys(seating?.seats || {}).length > 0;
            if (!hasGroups && !hasSeats) {
              return <p className="text-sm text-ink/45 py-2">Cô/thầy chưa chia nhóm hay xếp chỗ ngồi cho lớp.</p>;
            }
            return (
              <div className="space-y-3">
                {(myGroup !== undefined || mySeat) && (
                  <p className="text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
                    Em{myGroup !== undefined ? ` ở Nhóm ${myGroup + 1}` : ""}
                    {groups?.roles?.[userId] ? ` · ${roleLabels[groups.roles[userId]] || ""}` : ""}
                    {seatMatch ? ` · chỗ ngồi: dãy ${Number(seatMatch[1]) + 1}, bàn ${desk}, chỗ ${Number(seatMatch[3]) + 1}` : ""}
                  </p>
                )}
                {hasGroups && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {Array.from({ length: groups.groupCount || 0 }, (_, gi) => {
                      const members = Object.entries(groups.assignments).filter(([, g]) => g === gi).map(([id]) => id);
                      if (!members.length) return null;
                      return (
                        <div key={gi} className={`rounded-xl p-3 ${gi === myGroup ? "bg-amber-50 border border-amber-200" : ""}`} style={gi === myGroup ? undefined : { border: "1px solid var(--line)" }}>
                          <p className="text-sm font-bold text-ink mb-1.5">Nhóm {gi + 1} · {members.length} bạn</p>
                          <ul className="space-y-1">
                            {members.map((id) => (
                              <li key={id} className={`text-sm ${String(id) === String(userId) ? "font-bold text-amber-700" : "text-ink/70"}`}>
                                {nameById[id] || "Bạn"}{String(id) === String(userId) ? " (em)" : ""}
                                {groups.roles?.[id] ? <span className="text-xs text-ink/45"> · {roleLabels[groups.roles[id]]}</span> : null}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
                {hasSeats && cfg.cols && (
                  <div>
                    <p className="text-xs font-bold text-ink/50 mb-1.5">Sơ đồ chỗ ngồi (bảng ở phía trên)</p>
                    <div className="overflow-x-auto pb-1"><div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(92px, 1fr))`, minWidth: cfg.cols * 100 }}>
                      {Array.from({ length: cfg.cols }, (_, col) => (
                        <div key={col} className="space-y-1.5">
                          {Array.from({ length: cfg.rows }, (_, row) => (
                            <div key={row} className="rounded-lg p-1.5" style={{ border: "1px solid var(--line)" }}>
                              <p className="text-[10px] font-bold text-ink/40 mb-1">
                                Bàn {cfg.numberFrom === "back" ? cfg.rows - row : row + 1}
                              </p>
                              <div className="space-y-1">
                                {Array.from({ length: cfg.perDesk }, (_, slot) => {
                                  const sid = seating.seats[`c${col}r${row}s${slot}`];
                                  const mine = sid && String(sid) === String(userId);
                                  return (
                                    <p key={slot} className={`break-words text-[11px] leading-tight rounded px-1 py-0.5 ${mine ? "bg-amber-200 font-bold text-amber-900" : "text-ink/65"}`} title={sid ? nameById[sid] : ""}>
                                      {sid ? nameById[sid] || "Bạn" : "—"}
                                    </p>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div></div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-2 items-start">
        {assignments !== null && (
          <div className={cardCls} style={cardStyle}>
            <div className="flex items-center gap-2 mb-3">
              <ClipboardList className="w-4 h-4 text-gold" />
              <span className="font-display text-sm text-ink">Bài tập & bài kiểm tra của lớp</span>
              <button onClick={() => navigate("/assignment")}
                className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-ink/50 hover:text-ink">
                Xem tất cả <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {assignments === undefined ? skeleton : assignments.length === 0 ? (
              <p className="text-sm text-ink/45 py-2">Chưa có bài kiểm tra nào sắp tới. 🎉</p>
            ) : (
              <div className="space-y-2">
                {assignments.map((a) => {
                  const dl = deadlineLabel(a.deadline);
                  return (
                    <button key={a.id} onClick={() => navigate(`/assignment/${a.code || a.id}`)}
                      className="w-full text-left rounded-xl p-3 flex items-center gap-3 hover:bg-ink/3 transition"
                      style={{ border: "1px solid var(--line)" }}>
                      <div className="flex-1 min-w-0">
                        <p className="break-words text-sm font-semibold leading-snug text-ink">
                          {a.isExam ? "📝 " : ""}{a.title}
                        </p>
                        <p className={`text-xs mt-0.5 ${dl.tone}`}>
                          {a.subject ? `${a.subject} · ` : ""}{dl.text}
                        </p>
                      </div>
                      {a.done ? (
                        <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                          Đã nộp{a.done.submission?.score != null ? ` · ${a.done.submission.score} điểm` : ""}
                        </span>
                      ) : (
                        <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">Chưa nộp</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {notices !== null && (
          <div className={cardCls} style={cardStyle}>
            <div className="flex items-center gap-2 mb-3">
              <Megaphone className="w-4 h-4 text-gold" />
              <span className="font-display text-sm text-ink">Thông báo của lớp</span>
            </div>
            {notices === undefined ? skeleton : notices.length === 0 ? (
              <p className="text-sm text-ink/45 py-2">Lớp chưa có thông báo mới.</p>
            ) : (
              <div className="space-y-2">
                {notices.map((n) => {
                  const dest = typeof n.link === "string" && n.link.includes("#")
                    ? n.link.slice(n.link.indexOf("#") + 1)
                    : (typeof n.link === "string" && n.link.startsWith("/") ? n.link : null);
                  const inner = (
                    <>
                      <p className="text-sm font-semibold text-ink">{n.title}</p>
                      {n.message && <p className="text-xs text-ink/55 mt-0.5 line-clamp-2">{n.message}</p>}
                      <p className="text-[11px] text-ink/40 mt-1">
                        {n.fromName ? `${n.fromName} · ` : ""}
                        {n.createdAt ? new Date(n.createdAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""}
                      </p>
                    </>
                  );
                  return dest ? (
                    <button key={n.id} onClick={() => navigate(dest)}
                      className="w-full text-left rounded-xl p-3 hover:bg-ink/3 transition" style={{ border: "1px solid var(--line)" }}>
                      {inner}
                    </button>
                  ) : (
                    <div key={n.id} className="rounded-xl p-3" style={{ border: "1px solid var(--line)" }}>{inner}</div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className={cardCls} style={cardStyle}>
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-gold" />
            <span className="font-display text-sm text-ink">Bảng xếp hạng</span>
            {rankTab === "class" && rankBoard?.me && (
              <span className="ml-auto px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">
                Em hạng #{rankBoard.me.rank} · {rankBoard.me.rankPoints} điểm
              </span>
            )}
          </div>
          {/* Hai bảng gộp một khối: rank lớp (điểm rank) + Bảng vàng toàn
              trường (xu) — mục Bảng vàng riêng ở sidebar đã xóa. */}
          <div className="flex gap-1.5 mb-3" role="tablist" aria-label="Phạm vi xếp hạng">
            {[
              { key: "class", label: "Lớp của em" },
              { key: "school", label: "Bảng vàng toàn trường" },
            ].map((t) => (
              <button key={t.key} role="tab" aria-selected={rankTab === t.key}
                onClick={() => setRankTab(t.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${rankTab === t.key ? "bg-amber-400 text-white" : "bg-ink/5 text-ink/55 hover:text-ink"}`}>
                {t.label}
              </button>
            ))}
          </div>
          {rankTab === "class" ? (
            rankBoard === undefined ? skeleton : rankBoard === null ? (
              <p className="text-sm text-ink/45 py-2">Chưa có dữ liệu xếp hạng lớp.</p>
            ) : (
              <div className="space-y-1.5">
                {rankBoard.students.slice(0, 10).map((r) => {
                  const isMe = rankBoard.me?.id === r.id;
                  const medal = r.rank === 1 ? "🥇" : r.rank === 2 ? "🥈" : r.rank === 3 ? "🥉" : null;
                  return (
                    <div key={r.id}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 ${isMe ? "bg-amber-50 border border-amber-200" : ""}`}
                      style={isMe ? undefined : { border: "1px solid var(--line)" }}>
                      <span className="w-8 text-center font-display text-sm shrink-0">{medal || `#${r.rank}`}</span>
                      <div className="flex-1 min-w-0">
                        <p className={`break-words text-sm leading-snug ${isMe ? "font-bold text-ink" : "font-semibold text-ink"}`}>
                          {r.name}{isMe ? " (em)" : ""}
                        </p>
                        <p className="text-[11px] text-ink/45">
                          Game {r.rankGamePoints} · Kiểm tra {r.rankExamPoints} · {r.rankWins} trận thắng
                        </p>
                      </div>
                      <span className="font-display text-base text-gold shrink-0">{r.rankPoints}</span>
                    </div>
                  );
                })}
                {rankBoard.me && rankBoard.me.rank > 10 && (
                  <div className="flex items-center gap-3 rounded-xl px-3 py-2 bg-amber-50 border border-amber-200">
                    <span className="w-8 text-center font-display text-sm shrink-0">#{rankBoard.me.rank}</span>
                    <div className="flex-1 min-w-0">
                      <p className="break-words text-sm font-bold leading-snug text-ink">{rankBoard.me.name} (em)</p>
                      <p className="text-[11px] text-ink/45">
                        Game {rankBoard.me.rankGamePoints} · Kiểm tra {rankBoard.me.rankExamPoints} · {rankBoard.me.rankWins} trận thắng
                      </p>
                    </div>
                    <span className="font-display text-base text-gold shrink-0">{rankBoard.me.rankPoints}</span>
                  </div>
                )}
                <p className="text-[11px] text-ink/40 pt-1">
                  Chơi game học tập thắng và làm bài kiểm tra điểm cao để leo hạng nhé!
                </p>
              </div>
            )
          ) : schoolBoard === undefined ? skeleton : schoolBoard === null || schoolBoard.length === 0 ? (
            <p className="text-sm text-ink/45 py-2">Chưa có dữ liệu Bảng vàng.</p>
          ) : (
            <div className="space-y-1.5">
              {schoolBoard.slice(0, 10).map((u, i) => {
                const rank = i + 1;
                const isMe = rankBoard?.me?.id != null && String(u.id) === String(rankBoard.me.id);
                const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : null;
                const lv = getLevelProgress(u?.coins || 0);
                return (
                  <div key={u.id ?? u.username ?? rank}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 ${isMe ? "bg-amber-50 border border-amber-200" : ""}`}
                    style={isMe ? undefined : { border: "1px solid var(--line)" }}>
                    <span className="w-8 text-center font-display text-sm shrink-0">{medal || `#${rank}`}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`break-words text-sm leading-snug ${isMe ? "font-bold text-ink" : "font-semibold text-ink"}`}>
                        {u.name || u.username || "Người chơi"}{isMe ? " (em)" : ""}
                      </p>
                      <p className="text-[11px] text-ink/45">
                        Lv.{lv.level} · 🪙 {(Number(u?.coins) || 0).toLocaleString()} xu
                        {u.rankPoints != null ? ` · ${u.rankPoints} điểm rank` : ""}
                      </p>
                    </div>
                    <span className="font-display text-base text-gold shrink-0">
                      {(Number(u?.coins) || 0).toLocaleString()}
                    </span>
                  </div>
                );
              })}
              {(() => {
                const myIdx = rankBoard?.me?.id != null
                  ? schoolBoard.findIndex((u) => String(u.id) === String(rankBoard.me.id))
                  : -1;
                if (myIdx < 10) return null;
                const u = schoolBoard[myIdx];
                const lv = getLevelProgress(u?.coins || 0);
                return (
                  <div className="flex items-center gap-3 rounded-xl px-3 py-2 bg-amber-50 border border-amber-200">
                    <span className="w-8 text-center font-display text-sm shrink-0">#{myIdx + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{u.name || u.username} (em)</p>
                      <p className="text-[11px] text-ink/45">
                        Lv.{lv.level} · 🪙 {(Number(u?.coins) || 0).toLocaleString()} xu
                        {u.rankPoints != null ? ` · ${u.rankPoints} điểm rank` : ""}
                      </p>
                    </div>
                    <span className="font-display text-base text-gold shrink-0">
                      {(Number(u?.coins) || 0).toLocaleString()}
                    </span>
                  </div>
                );
              })()}
              <p className="text-[11px] text-ink/40 pt-1">
                Bảng vàng toàn trường xếp theo xu tích lũy.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function ClassSection({ vm }) {
  const { user, className, copied, copyCode, joinCode, setJoinCode, joinError, joining, handleJoinClass } = vm;
  const kid = useKidSettings();
  const grade = gradeFromClassName(className) || gradeForAgeCode(user?.ageCode) || kid?.grade || null;
  return (
    <>
    {/* Lớp học (khối Chấm công bên cạnh đã tạm tắt — xem ghi chú dưới) */}
    <section id="sec-class" className="scroll-mt-4 grid gap-3 items-start">
      <div className="rounded-2xl p-4 shadow-sm" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
        <div className="flex items-center gap-2 mb-3">
          <GraduationCap className="w-4 h-4 text-gold" />
          <span className="font-display text-sm text-ink">Lớp học</span>
        </div>

        {grade && (
          <p className="text-xs font-semibold text-ink/60 mb-2">
            Khối lớp: Lớp {grade}{className ? "" : " · chưa xếp lớp học cụ thể"}
          </p>
        )}
        {className ? (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-green-50 border border-green-100">
            <School className="w-5 h-5 text-green-600" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-green-700">{className}</p>
              {user.classCode && (
                <button onClick={() => copyCode(user.classCode)}
                  className="flex items-center gap-1 text-xs text-green-600 font-mono hover:text-green-700">
                  Mã: {user.classCode}
                  {copied === user.classCode ? <IconCheck className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleJoinClass} className="flex gap-2">
            <input value={joinCode} onChange={e => setJoinCode(e.target.value)}
              placeholder="Nhập mã lớp..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-ink/5 border border-ink/10 text-sm font-body text-ink placeholder:text-ink/30 focus:outline-none focus:ring-2 focus:ring-gold/30" />
            <button type="submit" disabled={joining || !joinCode.trim()}
              className="px-4 py-2 bg-gold text-white rounded-lg text-sm font-semibold hover:bg-gold/80 transition disabled:opacity-50">
              {joining ? "..." : "Vào lớp"}
            </button>
          </form>
        )}
        {joinError && <p className="text-xs text-red-500 mt-1.5">{joinError}</p>}
      </div>

      {className && <ClassInfoBlocks userId={user?.id} classId={vm.classId} />}

      {/* ── TẠM TẮT ATTENDANCE (chấm công) theo yêu cầu 2026-11-18 — hiện
          không dùng. Bật lại bằng cách bỏ comment khối dưới + khôi phục
          `sm:grid-cols-2` ở thẻ section bao ngoài + 4 import đã gỡ ở đầu
          file (IconCalendar, UserCheck, hasUserPermission, navigate).
          Trang AttendancePage/AttendanceCalendar và endpoint attendance
          phía server vẫn giữ nguyên, không xoá.
      {hasUserPermission(user, 'attendance.view') && (
        <button
          onClick={() => navigate('/attendance')}
          className="w-full rounded-xl p-3.5 flex items-center gap-3 hover:bg-ink/3 transition text-left"
          style={{ background: "var(--card)", border: "1px solid var(--line)" }}
        >
          <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--accent-bg)" }}>
            <UserCheck className="w-5 h-5" style={{ color: "var(--accent)" }} />
          </div>
          <div className="flex-1 text-left min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm text-ink">Chấm công</span>
              {hasUserPermission(user, 'attendance.checkin') && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 text-violet-700">
                  Có quyền
                </span>
              )}
            </div>
            <p className="text-xs text-ink/40">Xem lịch sử và chấm công đi học</p>
          </div>
          <IconCalendar className="w-5 h-5 text-ink/40 shrink-0" />
        </button>
      )}
      */}
    </section>
    </>
  );
}

export function GamesSection({ vm }) {
  const { games, showGames, setShowGames } = vm;
  return (
    <>
    {/* Trò chơi */}
    <section id="sec-games" className="scroll-mt-4 rounded-2xl overflow-hidden shadow-sm" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
      <button onClick={() => setShowGames(!showGames)}
        className="w-full flex items-center justify-between p-3.5 hover:bg-ink/3 transition">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4" style={{ color: "var(--accent)" }} />
          <span className="font-display text-sm text-ink">Trò chơi</span>
          <span className="text-xs font-mono text-ink/40">({games.length})</span>
        </div>
        {showGames ? <ChevronUp className="w-4 h-4 text-ink/40" /> : <IconChevronDown className="w-4 h-4 text-ink/40" />}
      </button>

      {showGames && (
        <div className="px-2 pb-2 space-y-1 max-h-80 lg:max-h-[360px] overflow-y-auto"
          style={{ borderTop: "1px solid var(--line)" }}>
          {games.length === 0 ? (
            <p className="text-sm text-ink/40 text-center py-4">Chưa có game nào</p>
          ) : (
            games.map(g => <GameRow key={g.gameId} game={g} />)
          )}
        </div>
      )}
    </section>
    </>
  );
}


/** Đổi mật khẩu — dùng chung cho học sinh (mặc định, giao diện hồ sơ Bé) và
 *  phụ huynh (variant="parent", giao diện thẻ trắng kiểu admin). Dùng chung
 *  endpoint authService.changePassword, kiểm tra mật khẩu hiện tại ở server. */
export function ChangePasswordCard({ variant = "student", onSuccess }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const isParent = variant === "parent";

  async function submit(e) {
    e.preventDefault();
    setDone(false);
    if (isParent ? (next.length < 10 || !/[A-Za-zÀ-ỹ]/.test(next) || !/\d/.test(next)) : next.length < 6) {
      setError(isParent ? "Mật khẩu mới phải có ít nhất 10 ký tự, gồm chữ và số." : "Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (next !== next2) { setError("Mật khẩu nhập lại chưa khớp."); return; }
    setBusy(true);
    setError("");
    try {
      await authService.changePassword(current, next);
      setCurrent(""); setNext(""); setNext2("");
      setDone(true);
      onSuccess?.();
    } catch (err) {
      setError(err.message || "Đổi mật khẩu thất bại, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = isParent
    ? "w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-[15px] outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#DBEAFE] transition"
    : "w-full rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none focus:ring-2";
  const inputStyle = isParent ? undefined : { background: "var(--bg)", border: "1px solid var(--line)" };
  return (
    <form
      onSubmit={submit}
      className={isParent
        ? "bg-white rounded-[16px] border border-[#E8EDF3] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-10px_rgba(0,0,0,0.12)] p-5 space-y-3"
        : "rounded-2xl p-4 shadow-sm space-y-3"}
      style={isParent ? undefined : { background: "var(--card)", border: "1px solid var(--line)" }}
    >
      {isParent ? (
        <h2 className="font-bold text-[#1E293B] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#3B82F6]" /> Đổi mật khẩu
        </h2>
      ) : (
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: "var(--accent-bg)" }}>
            <KeyRound className="w-4 h-4" style={{ color: "var(--accent)" }} />
          </span>
          <div>
            <h3 className="font-display text-sm text-ink">Đổi mật khẩu</h3>
            <p className="text-[11px] text-ink/40">Đổi mật khẩu đăng nhập của bé</p>
          </div>
        </div>
      )}
      <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="Mật khẩu hiện tại" className={inputCls} style={inputStyle} autoComplete="current-password" required />
      <input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder={isParent ? "Mật khẩu mới (ít nhất 10 ký tự, gồm chữ và số)" : "Mật khẩu mới (ít nhất 6 ký tự)"} className={inputCls} style={inputStyle} autoComplete="new-password" required />
      <input type="password" value={next2} onChange={(e) => setNext2(e.target.value)} placeholder="Nhập lại mật khẩu mới" className={inputCls} style={inputStyle} autoComplete="new-password" required />
      {error && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{error}</p>}
      {done && <p className="px-3 py-2 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs font-semibold">Đã đổi mật khẩu thành công.</p>}
      <button
        type="submit"
        disabled={busy}
        className={isParent
          ? "w-full flex items-center justify-center gap-1.5 px-5 py-3 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] transition-colors disabled:opacity-60"
          : "w-full rounded-xl py-2.5 text-sm font-bold text-white transition hover:opacity-90 active:scale-[0.98] disabled:opacity-60"}
        style={isParent ? undefined : { background: "var(--accent)" }}
      >
        {busy ? "Đang đổi..." : "Đổi mật khẩu"}
      </button>
    </form>
  );
}

export function KidSettingsSection({ vm }) {
  const { user, userAuth } = vm;
  return (
    <>
    {/* Cài đặt của bé */}
    <section id="sec-settings" className="scroll-mt-4">
      <div className="flex items-center gap-3 mb-3">
        <Settings className="w-4 h-4" style={{ color: "var(--accent)" }} />
        <h2 className="font-display text-base font-extrabold text-ink leading-tight shrink-0">Cài đặt</h2>
        <span className="text-xs text-ink/45 shrink-0">Dành cho phụ huynh</span>
        <div className="flex-1 h-px" style={{ background: "var(--line)" }} />
      </div>

      <KidSettingsCard accountName={user.name || userAuth?.user?.name} />
      <div className="mt-4">
        <ChangePasswordCard />
      </div>
    </section>
    </>
  );
}

export function AppSection({ vm }) {
  const { isInstalled, platformTab, setPlatformTab, deferredPrompt, handleInstallClick, isIOS, pushSupport, setPushSupport, pushMessage, pushLoading, testingPush, handleEnablePush, handleTestPush, handleResetDevices } = vm;
  return (
    <>
    {/* Ứng dụng + thông báo */}
    <section id="sec-app" className="scroll-mt-4 grid gap-3 xl:grid-cols-2 items-start">
      {/* PWA Install Card */}
      <div className="rounded-2xl p-4 shadow-sm" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--accent-bg)" }}>
            <IconDownload className="w-4 h-4" style={{ color: "var(--accent)" }} />
          </div>
          <div className="flex-1">
            <h3 className="font-display text-sm text-ink">Cài đặt ứng dụng</h3>
            <p className="text-[11px] text-ink/40">Truy cập nhanh như app native</p>
          </div>
          {isInstalled && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-green-50 text-green-600 border border-green-200">
              <IconCheckCircle className="w-3.5 h-3.5" /> Đã cài
            </span>
          )}
        </div>

        {!isInstalled ? (
          <>
            <p className="text-xs text-ink/60 mb-3">Cài EduPlay về màn hình chính để mở nhanh, dùng offline và nhận thông báo đẩy.</p>

            {/* Platform Tabs — giữ nguyên ý tưởng hiweb */}
            <div className="flex gap-1.5 p-1 rounded-lg mb-3" style={{ background: "var(--bg)" }}>
              <button
                onClick={() => setPlatformTab("android")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${platformTab === "android" ? "bg-white shadow text-ink border border-ink/10" : "text-ink/50 hover:text-ink"}`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Android
              </button>
              <button
                onClick={() => setPlatformTab("ios")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${platformTab === "ios" ? "bg-white shadow text-ink border border-ink/10" : "text-ink/50 hover:text-ink"}`}
              >
                <Apple className="w-3.5 h-3.5" /> iOS
              </button>
              <button
                onClick={() => setPlatformTab("desktop")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${platformTab === "desktop" ? "bg-white shadow text-ink border border-ink/10" : "text-ink/50 hover:text-ink"}`}
              >
                <Monitor className="w-3.5 h-3.5" /> Desktop
              </button>
            </div>

            {/* Steps */}
            <div className="rounded-lg p-3 mb-3" style={{ background: "var(--bg)" }}>
              {platformTab === "android" && (
                <ol className="space-y-2 text-xs text-ink/70">
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">1</span><span>Nhấn menu <EllipsisVertical className="w-3 h-3 inline mx-0.5" /> góc trên phải trình duyệt</span></li>
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">2</span><span>Chọn “Thêm vào Màn hình chính” / “Cài đặt ứng dụng”</span></li>
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">3</span><span>Nhấn “Cài đặt” để xác nhận</span></li>
                </ol>
              )}
              {platformTab === "ios" && (
                <ol className="space-y-2 text-xs text-ink/70">
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">1</span><span>Nhấn nút Chia sẻ <Share2 className="w-3 h-3 inline mx-0.5 text-violet-600" /> ở thanh Safari</span></li>
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">2</span><span>Cuộn xuống → “Thêm vào Màn hình chính”</span></li>
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">3</span><span>Nhấn “Thêm” ở góc trên phải</span></li>
                </ol>
              )}
              {platformTab === "desktop" && (
                <ol className="space-y-2 text-xs text-ink/70">
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">1</span><span>Tìm biểu tượng cài đặt <SquarePlus className="w-3 h-3 inline mx-0.5" /> trên thanh địa chỉ</span></li>
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">2</span><span>Nhấn “Cài đặt” trong popup</span></li>
                  <li className="flex gap-2"><span className="w-5 h-5 rounded-full bg-teal text-white flex items-center justify-center text-[10px] font-bold shrink-0">3</span><span>Hoặc: Menu ⋮ → “Cài đặt EduPlay…”</span></li>
                </ol>
              )}
            </div>

            <button
              onClick={handleInstallClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold text-white hover:opacity-90 transition active:scale-[0.98]"
              style={{ background: "var(--accent)" }}
            >
              <IconDownload className="w-4 h-4" /> Cài đặt ứng dụng
            </button>
            {!deferredPrompt && platformTab !== "ios" && (
              <p className="text-[11px] text-ink/30 text-center mt-2">Mẹo: mở bằng Chrome/Edge để hiện nút cài đặt tự động</p>
            )}
          </>
        ) : (
          <div className="rounded-lg p-3 flex items-center gap-3 bg-green-50 border border-green-200">
            <IconCheckCircle className="w-8 h-8 text-green-500 shrink-0" />
            <div>
              <p className="text-sm font-bold text-green-700">Ứng dụng đã được cài đặt</p>
              <p className="text-xs text-green-600/80">Mở từ màn hình chính để có trải nghiệm tốt nhất.</p>
            </div>
          </div>
        )}
      </div>

      {/* Push Notification Card */}
      <div className="rounded-2xl p-4 shadow-sm" style={{ background: "var(--card)", border: "1px solid var(--line)" }}>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#FDF0D5" }}>
            <IconBell className="w-4 h-4 text-gold" />
          </div>
          <div className="flex-1">
            <h3 className="font-display text-sm text-ink">Thông báo đẩy</h3>
            <p className="text-[11px] text-ink/40">Nhận tin tức, bài tập &amp; lời mời</p>
          </div>
          {pushSupport.permission === "granted" ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold bg-green-50 text-green-600 border border-green-200">
              <BellRing className="w-3 h-3" /> Đã bật
            </span>
          ) : pushSupport.permission === "denied" ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-600 border border-red-200">
              <BellOff className="w-3 h-3" /> Bị chặn
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-600 border border-amber-200">
              <TriangleAlert className="w-3 h-3" /> Chưa bật
            </span>
          )}
        </div>

        {/* Trạng thái chi tiết */}
        <div className="rounded-lg p-3 mb-3 text-xs" style={{ background: "var(--bg)" }}>
          <div className="flex items-center gap-2 mb-1.5">
            <Info className="w-3.5 h-3.5 text-ink/40" />
            <span className="font-semibold text-ink">Trạng thái</span>
            <span className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold ${pushSupport.supported ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              {pushSupport.supported ? "Hỗ trợ" : "Không hỗ trợ"}
            </span>
          </div>
          {!pushSupport.supported ? (
            <p className="text-ink/60">{pushSupport.message}</p>
          ) : (
            <p className="text-ink/60">
              Quyền hiện tại: <b>{pushSupport.permission === "granted" ? "Đã cấp" : pushSupport.permission === "denied" ? "Bị từ chối" : "Chưa hỏi"}</b>
              {isIOS && !isInstalled && <span className="block mt-1 text-amber-600">iOS cần cài PWA vào Màn hình chính trước mới nhận được push.</span>}
            </p>
          )}
          {typeof Notification !== "undefined" && Notification.permission === "denied" && (
            <p className="mt-1.5 text-red-500 font-medium">Bạn đã chặn thông báo. Mở Cài đặt trình duyệt → Quyền → Thông báo → Cho phép.</p>
          )}
        </div>

        {/* Message box */}
        {pushMessage && (
          <div className="rounded-lg px-3 py-2 mb-3 text-xs font-medium border bg-amber-50 border-amber-200 text-amber-800">
            {pushMessage}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleEnablePush}
            disabled={pushLoading || pushSupport.permission === "denied"}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold text-white disabled:opacity-50 transition active:scale-[0.98]"
            style={{ background: pushSupport.permission === "granted" ? "#10b981" : "var(--accent)" }}
          >
            {pushLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <BellRing className="w-3.5 h-3.5" />}
            {pushSupport.permission === "granted" ? "Đã bật" : "Bật thông báo"}
          </button>
          <button
            onClick={handleTestPush}
            disabled={testingPush || pushSupport.permission !== "granted"}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold border bg-white hover:bg-ink/5 transition disabled:opacity-40 active:scale-[0.98]"
            style={{ borderColor: "var(--line)", color: "var(--ink)" }}
          >
            {testingPush ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Gửi thử
          </button>
        </div>
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleResetDevices}
            disabled={pushLoading}
            className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold text-ink/60 hover:text-ink hover:bg-ink/5 transition disabled:opacity-40"
          >
            <IconTrash className="w-3 h-3" /> Reset thiết bị
          </button>
          <button
            onClick={() => setPushSupport(getPushSupportStatus())}
            className="px-3 py-2 rounded-lg text-[11px] font-semibold text-ink/60 hover:text-ink hover:bg-ink/5 transition"
          >
            <RefreshCw className="w-3 h-3 inline mr-1" /> Làm mới
          </button>
        </div>
        <p className="text-[11px] text-ink/30 text-center mt-2">Thông báo chạy qua Firebase Cloud Messaging. Hoạt động cả khi app đóng (SW).</p>
      </div>
    </section>
    </>
  );
}

export function GameRow({ game }) {
  const lv = getLevelProgress(game.experience || 0);
  const progress = Math.min(100, game.progress || 0);

  return (
    <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-ink/3 transition">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0"
        style={{ background: "var(--bg)" }}>
        <Target className="w-5 h-5 text-ink/45" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-ink truncate">{game.name}</h3>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "var(--accent-bg, #dbeafe)", color: "var(--accent)" }}>
            Lv{lv.level}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg)" }}>
            <div className="h-full rounded-full" style={{ width: progress + "%", background: "var(--accent)" }} />
          </div>
          <span className="text-[10px] font-mono text-ink/40">{progress}%</span>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-xs font-bold text-ink">{game.gamesPlayed || 0}</div>
        <div className="text-[9px] text-ink/40">lượt</div>
      </div>
    </div>
  );
}

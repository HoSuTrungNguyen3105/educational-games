/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import {
  Users, Coins, Star, Sparkles, Gamepad2, ClipboardList, KeyRound,
  ArrowLeft, Link2, BarChart3, ListChecks, History, ShieldCheck, Check, X,
  Target, Ban, Lock, BookOpen, GraduationCap, Ticket, LogOut,
} from "lucide-react";
import { parentApi } from "../../services/parentApi.js";
import { thumbnailForGame } from "../../lib/gameThumbnail.js";
import { EnterCodeModal } from "../../components/EnterCodeModal.jsx";
import { Loader, EmptyState, ErrorState, PrimaryButton, ConfirmModal, Modal } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { navigate } from "../../lib/router.js";
import { gradeForAgeCode } from "../../lib/ageCodes.js";
import { usernameError, USERNAME_HINT, normalizeUsername } from "../../lib/username.js";
import { OFFLINE_GAME_MANIFEST } from "../../games/offline/games-src/manifest.js";
import { hasUserPermission } from "../../config/roles.js";
import ParentDashboard from "./ParentDashboard.jsx";
import SiteBanner from "../../components/SiteBanner.jsx";
import ForgotPasswordLink from "../../components/ForgotPasswordLink.jsx";
import { formatNumberVN, formatDateTimeVN } from "../../lib/formatVi.js";

// Trang Phụ huynh — làm lại theo phong cách landingpage_home.html (nền kem,
// thẻ bo 20px, bóng mềm, xanh dương chủ đạo, chữ to rõ) để phụ huynh dễ nhìn
// và phân biệt hẳn với trang của học sinh:
// - Chưa đăng nhập → giới thiệu + form đăng ký tài khoản phụ huynh (role
//   `parent`), có thể nhập luôn mã liên kết của con.
// - Phụ huynh → hero chào, liên kết con bằng mã 6 số, thẻ từng con (báo cáo
//   học tập, duyệt kết bạn, đặt lại mật khẩu), và mục GAME OFFLINE chơi tự
//   do (quyền `games.playOffline`). GAME HỌC TẬP không hiện ở đây — chỉ
//   vào được khi con MỜI chơi chung bằng MÃ GAME (cổng khoá nằm ở
//   StudentApp + sessionStorage edu_parent_invite ghi tại đây khi nhập
//   mã đúng). Đăng nhập xong phụ huynh được đưa thẳng về trang này
//   (redirect ở App.jsx).
// - Học sinh → tạo/xem MÃ LIÊN KẾT 6 số của mình + xem/gỡ phụ huynh đã liên
//   kết. Giáo viên/admin tạo mã hộ qua API (POST /api/parents/link-code).

/** Nhãn khối lớp từ ageCode (Lớp 2) + lớp học cụ thể nếu có. */
function childClassLabel(child) {
  const grade = gradeForAgeCode(child?.ageCode);
  const parts = [];
  if (grade) parts.push(`Lớp ${grade}`);
  if (child?.className) parts.push(`lớp ${child.className}`);
  else if (grade) parts.push("chưa xếp lớp học cụ thể");
  return parts.join(" · ");
}

const cardCls = "bg-white rounded-3xl border border-[#DCE6F5] shadow-[0_3px_0_#DCE6F5]";
const inputCls = "w-full px-4 py-3 rounded-2xl border-2 border-[#DCE6F5] bg-[#F7FAFF] text-[15px] text-[#17325C] outline-none focus:bg-white focus:border-[#2563EB] focus:ring-4 focus:ring-[#DBEAFE] transition";
const btnPrimary = "flex items-center justify-center gap-1.5 px-5 py-3 bg-[#2563EB] text-white text-sm font-bold rounded-2xl shadow-[0_3px_0_#1A46AD] hover:bg-[#1D55D6] transition active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC53D]/60";
const btnGhostSm = "flex items-center gap-1.5 px-3.5 py-2 bg-white border-2 border-[#DCE6F5] text-[#17325C] text-xs font-bold rounded-xl hover:border-[#9DB8E8] shrink-0 transition active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC53D]/60";
const btnPrimarySm = "flex items-center gap-1.5 px-3.5 py-2 bg-[#2563EB] text-white text-xs font-bold rounded-xl hover:bg-[#1D55D6] shrink-0 transition active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC53D]/60";

function fmtDate(value) {
  return formatDateTimeVN(value, "");
}

const STAT_TONES = {
  amber: "bg-[#FEF3C7] text-[#D97706]",
  violet: "bg-[#EDE9FE] text-[#7C3AED]",
  blue: "bg-[#DBEAFE] text-[#2563EB]",
  green: "bg-[#D1FAE5] text-[#059669]",
  rose: "bg-[#FFE4E6] text-[#E11D48]",
};

function StatCard({ icon, label, value, tone = "blue" }) {
  return (
    <div className={`${cardCls} p-4 flex items-center gap-3`}>
      <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${STAT_TONES[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <p className="font-display text-2xl text-[#17325C] leading-none tabular-nums">{value}</p>
        <p className="text-[#5B6B86] text-xs font-semibold mt-1 leading-tight">{label}</p>
      </div>
    </div>
  );
}

function SectionTitle({ icon, children, sub }) {
  return (
    <div className="mt-10 mb-4">
      <h2 className="flex items-center gap-2.5 font-display text-xl md:text-2xl text-[#17325C]"><span className="w-9 h-9 rounded-xl bg-[#E5EEFF] flex items-center justify-center shrink-0">{icon}</span> {children}</h2>
      {sub && <p className="text-sm text-[#5B6B86] mt-1.5 max-w-2xl">{sub}</p>}
    </div>
  );
}

// ── Chưa đăng nhập: giới thiệu + đăng ký phụ huynh ────────────────────────
function ParentRegister({ onLogin, showToast }) {
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ name: "", phone: "", username: "", password: "", linkCode: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Cổng phụ huynh (Nguyên chốt 2026-12-11): phụ huynh chỉ đăng nhập
  // tại trang này; backend chặn tài khoản khác vai trò ở cổng parent.
  async function submitLogin(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onLogin(form.username.trim(), form.password, "parent");
      if (showToast) showToast("Đăng nhập thành công", "success");
    } catch (err) {
      setError(err.message || "Đăng nhập thất bại, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    const unameErr = usernameError(form.username);
    if (unameErr) { setError(unameErr); return; }
    if (form.password.length < 10 || !/[A-Za-zÀ-ỹ]/.test(form.password) || !/\d/.test(form.password)) {
      setError("Mật khẩu phụ huynh cần ít nhất 10 ký tự, gồm chữ và số.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await parentApi.register({
        name: form.name.trim(),
        fullName: form.name.trim(),
        phone: form.phone.trim() || undefined,
        username: normalizeUsername(form.username),
        password: form.password,
        linkCode: form.linkCode.trim() || undefined,
      });
      if (showToast) showToast("Đăng ký phụ huynh thành công", "success");
      // Đăng nhập ngay bằng chính thông tin vừa đăng ký.
      if (onLogin) await onLogin(normalizeUsername(form.username), form.password, "parent");
    } catch (err) {
      setError(err.message || "Đăng ký thất bại, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  const features = [
    { icon: <BarChart3 className="w-5 h-5" />, tone: "bg-[#FFC53D] text-[#17325C]", title: "Báo cáo học tập của con", desc: "Xem con đã chơi game nào, đúng bao nhiêu câu, tiến bộ ra sao — cập nhật theo thời gian thực." },
    { icon: <ShieldCheck className="w-5 h-5" />, tone: "bg-[#FFC53D] text-[#17325C]", title: "An toàn cho bé", desc: "Duyệt lời mời kết bạn của con, xem danh sách con đã chặn, đặt lại mật khẩu khi con quên." },
    { icon: <Gamepad2 className="w-5 h-5" />, tone: "bg-[#FFC53D] text-[#17325C]", title: "Chơi cùng khi bé mời", desc: "Phụ huynh chỉ xem giới thiệu trò chơi. Khi bé đưa mã game, bố/mẹ nhập mã là vào chơi cùng bé ngay." },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 w-full">
      <button
        type="button"
        onClick={() => navigate("/")}
        className="mb-4 inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-[#17325C] text-sm font-bold rounded-full shadow-sm hover:bg-slate-50 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Quay về trang chủ học sinh
      </button>
      <div className="grid lg:grid-cols-[1.05fr_1fr] gap-5 items-stretch">
        <div className="hidden lg:block relative overflow-hidden rounded-[32px] bg-[#17325C] bg-[radial-gradient(rgba(255,255,255,0.13)_1.5px,transparent_1.5px)] [background-size:20px_20px] text-white p-6 md:p-8">
          <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#FFC53D]" />
          
          <div className="relative">
            <h1 className="font-display text-3xl md:text-4xl leading-tight mt-4">
              Đồng hành cùng con học vui mỗi ngày
            </h1>
            <p className="text-white/85 text-[15px] leading-relaxed mt-2.5 max-w-md">
              Tạo tài khoản phụ huynh và nhập <b>mã liên kết</b> mà con đưa để theo dõi việc học của con trên EduPlay.
            </p>
            <div className="space-y-4 mt-6">
              {features.map((f) => (
                <div key={f.title} className="flex gap-3">
                  <span className={`w-10 h-10 rounded-2xl ${f.tone} flex items-center justify-center shrink-0`}>{f.icon}</span>
                  <div>
                    <p className="font-bold text-[15px]">{f.title}</p>
                    <p className="text-white/80 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={`${cardCls} p-5 md:p-6 self-start w-full`}>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 mb-4" role="tablist" aria-label="Đăng nhập hoặc đăng ký phụ huynh">
            {[
              { key: "login", label: "Đăng nhập" },
              { key: "register", label: "Đăng ký" },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => { setTab(key); setError(""); }}
                className={`py-2 rounded-xl text-sm font-bold transition ${tab === key ? "bg-white text-[#17325C] shadow" : "text-[#5B6B86]"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "login" ? (
            <form onSubmit={submitLogin} className="space-y-3">
              <h2 className="font-display text-xl text-[#17325C]">Đăng nhập phụ huynh</h2>
              <input value={form.username} onChange={set("username")} placeholder="Tên đăng nhập" className={inputCls} required autoComplete="username" />
              <input value={form.password} onChange={set("password")} placeholder="Mật khẩu" type="password" className={inputCls} required autoComplete="current-password" />
              {error && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
                {busy ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
              <div className="text-center"><ForgotPasswordLink identifier={form.username} /></div>
              <p className="text-center text-sm text-[#5B6B86]">
                Chưa có tài khoản?{" "}
                <button type="button" onClick={() => { setTab("register"); setError(""); }} className="font-semibold text-[#2563EB]">Đăng ký ngay</button>
              </p>
            </form>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <h2 className="font-display text-xl text-[#17325C]">Đăng ký tài khoản phụ huynh</h2>
              <input value={form.name} onChange={set("name")} placeholder="Họ tên phụ huynh" className={inputCls} required />
              <input value={form.phone} onChange={set("phone")} placeholder="Số điện thoại / Zalo (không bắt buộc)" type="tel" className={inputCls} autoComplete="tel" />
              <input value={form.username} onChange={set("username")} placeholder={`Tên đăng nhập (${USERNAME_HINT})`} className={inputCls} required autoComplete="username" autoCapitalize="none" spellCheck={false} />
              <input value={form.password} onChange={set("password")} placeholder="Mật khẩu (ít nhất 10 ký tự, gồm chữ và số)" type="password" className={inputCls} required autoComplete="new-password" />
              <input value={form.linkCode} onChange={set("linkCode")} placeholder="Mã liên kết của con (6 số, không bắt buộc)" inputMode="numeric" maxLength={6} className={inputCls} />
              {error && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
                {busy ? "Đang đăng ký..." : "Đăng ký tài khoản phụ huynh"}
              </button>
              <p className="text-center text-sm text-[#5B6B86]">
                Đã có tài khoản?{" "}
                <button type="button" onClick={() => { setTab("login"); setError(""); }} className="font-semibold text-[#2563EB]">Đăng nhập</button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Báo cáo học tập của một người con ─────────────────────────────────────
export function ChildReport({ report, onBack, showToast }) {
  const s = report.student;
  const o = report.overview;
  // Tiến độ XP trong cấp hiện tại (server đã trả trong báo cáo).
  const xpPct = s.xpPerLevel > 0
    ? Math.min(100, Math.round(((s.xpIntoLevel || 0) / s.xpPerLevel) * 100))
    : 0;
  const xpLeft = Math.max(0, (s.xpPerLevel || 0) - (s.xpIntoLevel || 0));
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");
  // Danh sách người con đã chặn (an toàn cho bé — chỉ đọc, backend kiểm
  // tra liên kết; lỗi tải hiện riêng, không giả vờ là "chưa chặn ai").
  const [blocked, setBlocked] = useState(null);
  const [blockedError, setBlockedError] = useState("");

  const loadBlocked = useCallback(async () => {
    setBlockedError("");
    try {
      setBlocked(await parentApi.childBlockedUsers(s.id));
    } catch (e) {
      setBlockedError(e.message || "Không tải được danh sách con đã chặn.");
    }
  }, [s.id]);

  useEffect(() => { loadBlocked(); }, [loadBlocked]);

  function openReset() {
    setPw("");
    setPw2("");
    setPwError("");
    setPwOpen(true);
  }

  async function submitReset(e) {
    e.preventDefault();
    if (pw.length < 6) { setPwError("Mật khẩu của con phải có ít nhất 6 ký tự."); return; }
    if (pw !== pw2) { setPwError("Mật khẩu nhập lại chưa khớp."); return; }
    setPwBusy(true);
    setPwError("");
    try {
      await parentApi.resetChildPassword(s.id, pw);
      setPwOpen(false);
      if (showToast) showToast(`Đã đặt lại mật khẩu cho ${s.name}. Con dùng mật khẩu mới để đăng nhập nhé.`, "success");
    } catch (err) {
      setPwError(err.message || "Đặt lại mật khẩu thất bại, vui lòng thử lại.");
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div>
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] mb-4">
        <ArrowLeft className="w-4 h-4" /> Danh sách con
      </button>

      <div className={`${cardCls} p-5 flex flex-wrap items-center gap-4`}>
        <div className="w-14 h-14 rounded-full bg-[#FFC53D] text-[#17325C] ring-4 ring-[#FFF1CC] flex items-center justify-center font-display text-2xl shrink-0">
          {(s.name || "?").charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-[180px]">
          <h1 className="font-display text-2xl text-[#17325C] leading-tight">{s.name}</h1>
          <p className="text-sm text-[#5B6B86]">
            @{s.username}{childClassLabel(s) ? ` · ${childClassLabel(s)}` : ""} · Cấp {s.level}
          </p>
        </div>
        <button onClick={openReset} className={btnGhostSm}>
          <KeyRound className="w-3.5 h-3.5" /> Đặt lại mật khẩu cho con
        </button>
      </div>

      {pwOpen && (
        <Modal onClose={() => !pwBusy && setPwOpen(false)}>
          <h2 className="font-display text-lg text-[#17325C] mb-1">Đặt lại mật khẩu</h2>
          <p className="text-sm text-[#5B6B86] mb-4">
            Đặt mật khẩu mới cho {s.name} (@{s.username}). Con sẽ phải đăng nhập lại bằng mật khẩu mới trên mọi thiết bị.
          </p>
          <form onSubmit={submitReset} className="space-y-3">
            <input
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Mật khẩu mới của con (ít nhất 6 ký tự)"
              className={inputCls}
              autoComplete="new-password"
              autoFocus
            />
            <input
              type="password"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className={inputCls}
              autoComplete="new-password"
            />
            {pwError && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{pwError}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setPwOpen(false)} disabled={pwBusy} className={`${btnGhostSm} flex-1 justify-center !py-2.5`}>
                Huỷ
              </button>
              <button type="submit" disabled={pwBusy} className={`${btnPrimary} flex-1 !py-2.5`}>
                {pwBusy ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        <StatCard icon={<Coins className="w-4 h-4" />} label="Xu" value={formatNumberVN((s.coins || 0))} tone="amber" />
        <StatCard icon={<Star className="w-4 h-4" />} label="Sao" value={formatNumberVN((s.stars || 0))} tone="violet" />
        <StatCard icon={<Sparkles className="w-4 h-4" />} label="XP" value={formatNumberVN((s.xp || 0))} tone="blue" />
        <StatCard icon={<Gamepad2 className="w-4 h-4" />} label="Lượt chơi" value={formatNumberVN((o.totalPlays || 0))} tone="green" />
        <StatCard icon={<BarChart3 className="w-4 h-4" />} label="Game đã chơi" value={o.gamesPlayed || 0} tone="blue" />
        <StatCard icon={<ListChecks className="w-4 h-4" />} label="Nhiệm vụ ngày xong" value={`${o.tasksCompleted || 0}/${o.tasksTotal || 0}`} tone="green" />
        <StatCard icon={<Target className="w-4 h-4" />} label="Nhiệm vụ trong game" value={formatNumberVN((o.questsCompleted || 0))} tone="rose" />
      </div>

      {/* Tiến độ XP tới cấp tiếp theo */}
      <div className={`${cardCls} p-4 mt-3`}>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[#5B6B86] text-[11px] font-bold uppercase tracking-wide">
            <Sparkles className="w-3.5 h-3.5" /> Tiến độ cấp {s.level || 1}
          </span>
          <span className="text-xs font-semibold text-[#17325C]">
            {formatNumberVN((s.xpIntoLevel || 0))}/{formatNumberVN((s.xpPerLevel || 0))} XP
          </span>
        </div>
        <div className="h-4 bg-[#E5EEFF] rounded-full overflow-hidden mt-2">
          <div className="h-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] rounded-full transition-all" style={{ width: `${xpPct}%` }} />
        </div>
        <p className="text-xs text-[#5B6B86] mt-1.5">
          {xpLeft > 0
            ? `Còn ${formatNumberVN(xpLeft)} XP nữa là lên cấp ${(s.level || 1) + 1}.`
            : "Sắp lên cấp rồi!"}
        </p>
      </div>

      {/* An toàn: người con đã chặn (chỉ xem — bỏ chặn là thao tác của con) */}
      <SectionTitle icon={<Ban className="w-5 h-5 text-[#2563EB]" />}>Người con đã chặn</SectionTitle>
      {blocked === null && !blockedError && (
        <p className="text-sm text-[#5B6B86]">Đang tải...</p>
      )}
      {blockedError && (
        <div className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center justify-between gap-2">
          <span>{blockedError}</span>
          <button type="button" onClick={loadBlocked} className="underline shrink-0">Thử lại</button>
        </div>
      )}
      {blocked && blocked.length === 0 && (
        <p className="text-sm text-[#5B6B86]">Con chưa chặn ai.</p>
      )}
      {blocked && blocked.length > 0 && (
        <div className="grid md:grid-cols-2 gap-2.5">
          {blocked.map((b) => (
            <div key={b.user.id} className={`flex items-center gap-3 p-3.5 ${cardCls}`}>
              <div className="w-9 h-9 rounded-full bg-slate-400 text-white flex items-center justify-center font-bold text-sm shrink-0">
                {(b.user.name || "?").charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#17325C] truncate">{b.user.name}</p>
                <p className="text-xs text-[#5B6B86] truncate">@{b.user.username}</p>
              </div>
              {b.since && <span className="text-[11px] text-[#5B6B86] shrink-0">{fmtDate(b.since)}</span>}
            </div>
          ))}
        </div>
      )}

      {report.perGame?.length > 0 && (
        <>
          <SectionTitle icon={<Gamepad2 className="w-5 h-5 text-[#2563EB]" />}>Game chơi nhiều nhất</SectionTitle>
          <div className="grid md:grid-cols-2 gap-2.5">
            {report.perGame.map((g) => (
              <div key={g.gameId} className={`flex items-center gap-3 p-3.5 ${cardCls}`}>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#17325C] truncate">{g.gameName}</p>
                  <p className="text-xs text-[#5B6B86]">{g.gamesPlayed} lượt chơi · {g.experience} XP trong game</p>
                </div>
                {g.lastPlayedAt && <span className="text-[11px] text-[#5B6B86] shrink-0">{fmtDate(g.lastPlayedAt)}</span>}
              </div>
            ))}
          </div>
        </>
      )}

      {report.recentResults?.length > 0 && (
        <>
          <SectionTitle icon={<History className="w-5 h-5 text-[#2563EB]" />}>Hoạt động gần đây</SectionTitle>
          <div className="grid md:grid-cols-2 gap-2.5">
            {report.recentResults.map((r) => (
              <div key={r.id} className={`flex items-center gap-3 p-3.5 ${cardCls}`}>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#17325C] truncate">{r.gameName || "Hoạt động học tập"}</p>
                  <p className="text-xs text-[#5B6B86]">
                    {r.totalQuestions ? `Đúng ${r.correctAnswers}/${r.totalQuestions} câu · ` : ""}
                    {r.accuracy != null ? `Chính xác ${r.accuracy}% · ` : ""}
                    +{r.xpGained} XP
                  </p>
                </div>
                <span className="text-[11px] text-[#5B6B86] shrink-0">{fmtDate(r.createdAt)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {report.recentSubmissions?.length > 0 && (
        <>
          <SectionTitle icon={<ClipboardList className="w-5 h-5 text-[#2563EB]" />}>Bài tập / bài kiểm tra gần đây</SectionTitle>
          <div className="grid md:grid-cols-2 gap-2.5">
            {report.recentSubmissions.map((sub) => (
              <div key={sub.id} className={`flex items-center gap-3 p-3.5 ${cardCls}`}>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#17325C] truncate">{sub.assignmentTitle}</p>
                  <p className="text-xs text-[#5B6B86]">Đúng {sub.correctCount}/{sub.totalQuestions} câu · {fmtDate(sub.submittedAt)}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${sub.score >= 50 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {sub.score} điểm
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {!report.perGame?.length && !report.recentResults?.length && !report.recentSubmissions?.length && (
        <EmptyState
          icon={<BarChart3 className="w-10 h-10 text-[#8B5CF6]" />}
          title="Chưa có hoạt động nào"
          subtitle="Khi con chơi game hoặc làm bài, báo cáo sẽ hiện ở đây."
        />
      )}
    </div>
  );
}

// ── Game offline: nhóm game DUY NHẤT phụ huynh xem + chơi tự do ─────────
// Game học tập (online) KHÔNG hiện ở Góc phụ huynh — chỉ vào được khi con
// MỜI chơi chung bằng mã game (ô nhập mã ngay dưới danh sách). Quyền chơi
// offline gói trong permission `games.playOffline` (trang Phân quyền):
// thiếu quyền thì thẻ game khoá và route /offline/:id cũng chặn.
export function OfflineGamesBrowser({ user }) {
  const [codeOpen, setCodeOpen] = useState(false);
  const canPlay = hasUserPermission(user, "games.playOffline");

  function handleInviteRoomFound(session) {
    if (!session?.gameId) return;
    // Vào PHÒNG của bé bằng mã phòng: ghi phiên coop + mở khoá game này,
    // StudentApp ở /play sẽ nhận phiên và cho hai bố con/mẹ con chơi cùng.
    try {
      sessionStorage.setItem("edu_parent_invite", String(session.gameId));
      sessionStorage.setItem("edu_coop_session", JSON.stringify(session));
    } catch { /* ignore */ }
    navigate(`/play/${session.gameId}`);
  }

  function handleInviteFound(g) {
    const gid = g?._id?.toString() || g?.id;
    if (!gid) return;
    // Ghi dấu mở khoá cho đúng game này rồi sang thẳng trang chơi —
    // StudentApp đọc sessionStorage này để cho phụ huynh vào chơi.
    try { sessionStorage.setItem("edu_parent_invite", String(gid)); } catch { /* ignore */ }
    navigate(`/play/${gid}`);
  }

  return (
    <div>
      <SectionTitle
        icon={<Gamepad2 className="w-5 h-5 text-[#2563EB]" />}
        sub="Game offline chơi thư giãn, không cần mạng — phụ huynh chơi tự do. Game học tập chỉ vào được khi bé mời chơi cùng bằng mã game."
      >
        Game offline — chơi thư giãn
      </SectionTitle>

      {!canPlay && (
        <p className="flex items-start gap-2 px-3 py-2.5 mb-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold leading-relaxed">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          Tài khoản phụ huynh hiện chưa được cấp quyền “Chơi game offline” nên các game dưới đây đang khoá. Bố/mẹ vẫn xem được báo cáo học tập của con bình thường.
        </p>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {OFFLINE_GAME_MANIFEST.filter((g) => !g.parentHidden).map((g) => {
          const thumb = thumbnailForGame(g);
          return (
            <div key={g.id} className={`${cardCls} overflow-hidden flex flex-col`}>
              <div className="h-36 bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
                {thumb ? (
                  <img src={thumb} alt={g.name} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <div className={`w-full h-full bg-gradient-to-br ${g.grad || "from-sky-400 to-blue-500"} flex items-center justify-center text-5xl`} aria-hidden>
                    {g.icon || "🎮"}
                  </div>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col items-start [&>div]:w-full">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-[15px] text-[#17325C] leading-snug">{g.name}</p>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold uppercase tracking-wide shrink-0">
                    Offline
                  </span>
                </div>
                <p className="text-xs text-[#5B6B86] mt-1 mb-3">
                  {g.tag || "Thư giãn"}{g.id === "fieldrunner" ? " · 💰 Dùng xu tài khoản" : ""}
                </p>
                <button
                  type="button"
                  disabled={!canPlay}
                  onClick={() => navigate(`/offline/${g.id}`)}
                  className={`${btnPrimarySm} mt-auto w-full justify-center !py-2.5 !text-[13px]`}
                >
                  {canPlay ? (
                    <><Gamepad2 className="w-4 h-4" /> Chơi ngay</>
                  ) : (
                    <><Lock className="w-4 h-4" /> Đang khoá</>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-2xl bg-[#FEF3C7] border border-amber-200 px-4 py-3.5 flex flex-wrap items-center gap-3">
        <Lock className="w-5 h-5 text-[#D97706] shrink-0" />
        <p className="text-sm text-amber-800 leading-relaxed flex-1 min-w-[220px]">
          <b>Game học tập</b> không mở tự do cho phụ huynh — khi bé muốn chơi cùng, bé sẽ đưa <b>mã game</b>, bố/mẹ nhập mã tại đây để vào chơi chung.
        </p>
        <button type="button" onClick={() => setCodeOpen(true)} className={btnPrimary}>
          <Ticket className="w-4 h-4" /> Nhập mã game từ bé
        </button>
      </div>
      <EnterCodeModal open={codeOpen} onClose={() => setCodeOpen(false)} onFound={handleInviteFound} onInviteFound={handleInviteRoomFound} />
    </div>
  );
}

// ── Góc phụ huynh đã đăng nhập ────────────────────────────────────────────
export function ParentHome({ user, showToast, onLogout, embedded = false }) {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  // Duyệt kết bạn: theo từng con — { [studentId]: { pending: [], busyToggle, busyReq } }
  const [friendCtl, setFriendCtl] = useState({});
  const { askConfirm, confirmProps } = useConfirm();

  const loadChildren = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const kids = await parentApi.children();
      setChildren(kids);
      // Lời mời đang chờ duyệt của từng con (lỗi 1 con không chặn các con khác).
      const entries = await Promise.all(
        kids.map(async (k) => [k.id, await parentApi.pendingFriendRequests(k.id).catch(() => [])])
      );
      setFriendCtl((prev) => {
        const next = { ...prev };
        for (const [id, pending] of entries) next[id] = { ...(next[id] || {}), pending };
        return next;
      });
    } catch (e) {
      setError(e.message || "Không tải được danh sách con.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadChildren(); }, [loadChildren]);

  const setCtl = useCallback((studentId, patch) => {
    setFriendCtl((prev) => ({ ...prev, [studentId]: { ...(prev[studentId] || {}), ...patch } }));
  }, []);

  async function reloadPending(studentId) {
    const pending = await parentApi.pendingFriendRequests(studentId).catch(() => null);
    if (pending) setCtl(studentId, { pending });
  }

  async function toggleApproval(child) {
    const next = !child.friendApprovalRequired;
    setCtl(child.id, { busyToggle: true });
    try {
      await parentApi.setFriendApproval(child.id, next);
      if (showToast) {
        showToast(
          next ? `Đã bật duyệt kết bạn cho ${child.name}` : `Đã tắt duyệt kết bạn cho ${child.name}`,
          "success"
        );
      }
      await loadChildren();
    } catch (e) {
      setError(e.message || "Đổi công tắc duyệt kết bạn thất bại.");
    } finally {
      setCtl(child.id, { busyToggle: false });
    }
  }

  async function decideRequest(child, req, approve) {
    setCtl(child.id, { busyReq: req.id });
    try {
      if (approve) await parentApi.approveFriendRequest(child.id, req.id);
      else await parentApi.rejectFriendRequest(child.id, req.id);
      if (showToast) showToast(approve ? "Đã duyệt lời mời kết bạn" : "Đã từ chối lời mời kết bạn", "success");
      await reloadPending(child.id);
    } catch (e) {
      setError(e.message || "Xử lý lời mời thất bại.");
    } finally {
      setCtl(child.id, { busyReq: null });
    }
  }

  async function handleLink(e) {
    e.preventDefault();
    if (!code.trim()) return;
    setLinkBusy(true);
    setLinkError("");
    try {
      await parentApi.link(code.trim());
      setCode("");
      if (showToast) showToast("Đã liên kết với con", "success");
      await loadChildren();
    } catch (err) {
      setLinkError(err.message || "Liên kết thất bại.");
    } finally {
      setLinkBusy(false);
    }
  }

  async function openReport(child) {
    setReportLoading(true);
    setError("");
    try {
      setReport(await parentApi.report(child.id));
    } catch (e) {
      setError(e.message || "Không tải được báo cáo.");
    } finally {
      setReportLoading(false);
    }
  }

  function handleUnlink(child) {
    askConfirm({
      title: "Gỡ liên kết",
      message: `Bạn chắc chắn muốn gỡ liên kết với ${child.name}? Bạn sẽ không xem được báo cáo của con nữa.`,
      confirmLabel: "Gỡ liên kết",
      onConfirm: async () => {
        try {
          await parentApi.unlinkChild(child.id);
          if (report?.student?.id === child.id) setReport(null);
          await loadChildren();
        } catch (e) {
          setError(e.message || "Gỡ liên kết thất bại.");
        }
      },
    });
  }

  if (report) {
    return (
      <div className={embedded ? "w-full" : "max-w-5xl mx-auto px-4 py-6 w-full"}>
        <ConfirmModal {...confirmProps} />
        <ChildReport report={report} onBack={() => setReport(null)} showToast={showToast} />
      </div>
    );
  }

  return (
    <div className={embedded ? "w-full" : "max-w-5xl mx-auto px-4 py-6 w-full"}>
      <ConfirmModal {...confirmProps} />

      {/* Hero chào phụ huynh — nhận diện riêng, khác hẳn trang của bé.
          Trong trang phụ huynh style admin (embedded) thì ẩn hero: khung
          admin đã có thanh trên + sidebar, mục này chỉ còn quản lí con. */}
      {!embedded && (
      <div className="relative overflow-hidden rounded-[32px] bg-[#17325C] bg-[radial-gradient(rgba(255,255,255,0.13)_1.5px,transparent_1.5px)] [background-size:20px_20px] text-white p-6 md:p-7 mb-5">
        <div className="absolute -top-20 -right-16 w-52 h-52 rounded-full bg-[#FFC53D]" />
        
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[220px]">
            <h1 className="font-display text-3xl leading-tight mt-3">
              Xin chào{user?.name ? `, ${user.name}` : ""}!
            </h1>
            <p className="text-white/85 text-[15px] mt-1.5 max-w-lg leading-relaxed">
              Theo dõi việc học của con, duyệt kết bạn để giữ an toàn cho bé, và chơi game offline thư giãn cùng bé.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="rounded-2xl bg-white text-[#17325C] px-5 py-3 text-center">
              <p className="font-display text-2xl leading-none">{children.length}</p>
              <p className="text-[11px] font-semibold mt-1">Con đã liên kết</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" /> Đăng xuất
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Banner trang phụ huynh do admin tự đổi ở trang Cài đặt (nội dung
          riêng cho phụ huynh, tách khỏi banner trang chủ học sinh) — tự
          ẩn khi admin tắt/chưa cấu hình; bản embedded quản lí không hiện. */}
      {!embedded && <SiteBanner variant="parent" className="mb-5" />}

      <form onSubmit={handleLink} className={`${cardCls} p-5 mb-2`}>
        <label className="flex items-center gap-2 text-[15px] font-bold text-[#17325C] mb-2">
          <Link2 className="w-5 h-5 text-[#2563EB]" /> Liên kết với con bằng mã
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="Mã 6 số con đưa"
            inputMode="numeric"
            className={`${inputCls} sm:flex-1 text-center sm:text-left tracking-[0.2em] font-bold`}
          />
          <button type="submit" disabled={linkBusy || code.length !== 6} className={btnPrimary}>
            {linkBusy ? "Đang gắn..." : "Liên kết"}
          </button>
        </div>
        <p className="text-xs text-[#5B6B86] mt-2.5">Con đăng nhập bằng tài khoản học sinh, mở trang Phụ huynh này → mục "Mã liên kết của em" để tạo mã, hoặc nhờ giáo viên tạo hộ.</p>
        {linkError && <p className="mt-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{linkError}</p>}
      </form>

      {loading && <div className="flex justify-center py-8"><Loader label="Đang tải..." /></div>}
      {!loading && error && <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={loadChildren} />}
      {reportLoading && <div className="flex justify-center py-4"><Loader label="Đang tải báo cáo..." /></div>}

      {!loading && !error && children.length === 0 && (
        <EmptyState
          icon={<Users className="w-10 h-10 text-[#8B5CF6]" />}
          title="Chưa liên kết với con nào"
          subtitle="Nhập mã liên kết của con ở trên để bắt đầu xem báo cáo."
        />
      )}

      {!loading && children.length > 0 && (
        <>
          <SectionTitle icon={<GraduationCap className="w-5 h-5 text-[#2563EB]" />}>Con của bạn · {children.length}</SectionTitle>
          <div className="grid md:grid-cols-2 gap-3.5">
            {children.map((child) => {
              const ctl = friendCtl[child.id] || {};
              const pending = ctl.pending || [];
              return (
                <div key={child.id} className={`${cardCls} p-5`}>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#FFC53D] text-[#17325C] ring-4 ring-[#FFF1CC] flex items-center justify-center font-display text-xl shrink-0">
                      {(child.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <button onClick={() => openReport(child)} className="flex-1 min-w-0 text-left">
                      <p className="font-bold text-base text-[#17325C] truncate">{child.name}</p>
                      <p className="text-xs text-[#5B6B86] truncate">
                        @{child.username}{childClassLabel(child) ? ` · ${childClassLabel(child)}` : ""} 
                      </p>
                      <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-bold text-[#2563EB]"><BarChart3 className="w-3.5 h-3.5" /> Xem báo cáo</span>
                    </button>
                    <button onClick={() => handleUnlink(child)} className={btnGhostSm}>Gỡ</button>
                  </div>

                  {/* Duyệt kết bạn: công tắc theo từng con, mặc định tắt */}
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className={`w-5 h-5 shrink-0 ${child.friendApprovalRequired ? "text-[#059669]" : "text-[#94A3B8]"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-[#17325C]">Duyệt kết bạn</p>
                        <p className="text-xs text-[#5B6B86]">
                          {child.friendApprovalRequired
                            ? "Lời mời kết bạn của con (gửi đi và nhận về) phải chờ bạn duyệt."
                            : "Con tự kết bạn như bình thường."}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!child.friendApprovalRequired}
                        aria-label={`Duyệt kết bạn cho ${child.name}`}
                        onClick={() => toggleApproval(child)}
                        disabled={!!ctl.busyToggle}
                        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 disabled:opacity-60 ${child.friendApprovalRequired ? "bg-[#10B981]" : "bg-slate-200"}`}
                      >
                        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${child.friendApprovalRequired ? "left-[22px]" : "left-0.5"}`} />
                      </button>
                    </div>

                    {pending.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-bold text-[#5B6B86] uppercase tracking-wide">
                          Lời mời đang chờ duyệt · {pending.length}
                        </p>
                        {pending.map((req) => (
                          <div key={req.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FEF3C7] border border-amber-200">
                            <div className="w-9 h-9 rounded-full bg-[#8B5CF6] text-white flex items-center justify-center font-bold text-sm shrink-0">
                              {(req.user?.name || "?").charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-[13px] text-[#17325C] truncate">{req.user?.name}</p>
                              <p className="text-[11px] text-[#5B6B86] truncate">
                                {req.direction === "outgoing"
                                  ? `Con muốn kết bạn với bạn này · @${req.user?.username}`
                                  : `Bạn này muốn kết bạn với con · @${req.user?.username}`}
                              </p>
                            </div>
                            <button
                              onClick={() => decideRequest(child, req, true)}
                              disabled={ctl.busyReq === req.id}
                              className={btnPrimarySm}
                            >
                              <Check className="w-3.5 h-3.5" /> Duyệt
                            </button>
                            <button
                              onClick={() => decideRequest(child, req, false)}
                              disabled={ctl.busyReq === req.id}
                              className={btnGhostSm}
                              aria-label="Từ chối lời mời"
                            >
                              <X className="w-3.5 h-3.5" /> Từ chối
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Quản lí con (embedded) chỉ quản lí liên kết/duyệt kết bạn; game
          chỉ nằm ở mục Chơi cùng con để không trùng và không chiếm trang. */}
      {!embedded && (
        <>
          <OfflineGamesBrowser user={user} />
          <p className="flex items-start gap-2 text-xs text-[#5B6B86] mt-8 leading-relaxed">
            <BookOpen className="w-4 h-4 shrink-0 mt-0.5" />
            Mẹo: phụ huynh chơi tự do các game offline ở trên để thư giãn cùng bé. Riêng game học tập, khi bé muốn chơi cùng, bé sẽ đưa mã game để bố/mẹ nhập vào.
          </p>
        </>
      )}
    </div>
  );
}

// ── Góc học sinh: mã liên kết + phụ huynh đã gắn ─────────────────────────
function StudentLink() {
  const [code, setCode] = useState(null);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [codeRes, parentsRes] = await Promise.all([
        parentApi.myLinkCode().catch(() => ({ code: null })),
        parentApi.myParents().catch(() => []),
      ]);
      setCode(codeRes?.code || null);
      setParents(Array.isArray(parentsRes) ? parentsRes : []);
    } catch (e) {
      setError(e.message || "Không tải được thông tin liên kết.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const res = await parentApi.generateLinkCode();
      setCode(res?.code || null);
    } catch (e) {
      setError(e.message || "Tạo mã thất bại.");
    } finally {
      setBusy(false);
    }
  }

  function handleGenerateClick() {
    if (!code) return generate();
    askConfirm({
      title: "Tạo mã mới",
      message: "Mã cũ sẽ hết hiệu lực ngay. Phụ huynh đã liên kết rồi thì không bị ảnh hưởng. Tiếp tục?",
      confirmLabel: "Tạo mã mới",
      danger: false,
      onConfirm: generate,
    });
  }

  function handleUnlinkParent(parent) {
    askConfirm({
      title: "Gỡ liên kết phụ huynh",
      message: `${parent.name} sẽ không xem được báo cáo học tập của em nữa. Tiếp tục?`,
      confirmLabel: "Gỡ liên kết",
      onConfirm: async () => {
        try {
          await parentApi.unlinkParent(parent.id);
          await load();
        } catch (e) {
          setError(e.message || "Gỡ liên kết thất bại.");
        }
      },
    });
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 w-full">
      <ConfirmModal {...confirmProps} />
      <h1 className="font-display text-2xl text-[#17325C] mb-1">Phụ huynh của em</h1>
      <p className="text-[15px] text-[#5B6B86] mb-5">
        Đưa MÃ LIÊN KẾT này cho bố/mẹ để bố/mẹ xem được báo cáo học tập của em.
      </p>

      {loading && <div className="flex justify-center py-8"><Loader label="Đang tải..." /></div>}
      {!loading && error && <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={load} />}

      {!loading && (
        <>
          <div className={`${cardCls} p-6 text-center`}>
            <p className="flex items-center justify-center gap-2 text-sm font-bold text-[#17325C] mb-2">
              <KeyRound className="w-4 h-4 text-[#2563EB]" /> Mã liên kết của em
            </p>
            {code ? (
              <p className="font-display text-5xl tracking-[0.3em] text-[#17325C] py-3">{code}</p>
            ) : (
              <p className="text-sm text-[#5B6B86] py-3">Em chưa có mã liên kết.</p>
            )}
            <PrimaryButton onClick={handleGenerateClick} disabled={busy}>
              {busy ? "Đang tạo..." : code ? "Tạo mã mới" : "Tạo mã liên kết"}
            </PrimaryButton>
          </div>

          <SectionTitle icon={<Users className="w-5 h-5 text-[#2563EB]" />}>Phụ huynh đã liên kết · {parents.length}</SectionTitle>
          {parents.length === 0 ? (
            <EmptyState
              icon={<Users className="w-10 h-10 text-[#8B5CF6]" />}
              title="Chưa có phụ huynh nào liên kết"
              subtitle="Khi bố/mẹ nhập mã của em, tên sẽ hiện ở đây."
            />
          ) : (
            <div className="space-y-2.5">
              {parents.map((p) => (
                <div key={p.id} className={`flex items-center gap-3 p-4 ${cardCls}`}>
                  <div className="w-11 h-11 rounded-full bg-[#FFC53D] text-[#17325C] ring-4 ring-[#FFF1CC] flex items-center justify-center font-display text-lg shrink-0">
                    {(p.name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-[#17325C] truncate">{p.name}</p>
                    <p className="text-xs text-[#5B6B86] truncate">@{p.username}</p>
                  </div>
                  <button onClick={() => handleUnlinkParent(p)} className={btnGhostSm}>Gỡ</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ParentPage({ userAuth, onLogin, onLogout, showToast, section }) {
  const user = userAuth?.user || null;

  if (!user) {
    return <ParentRegister onLogin={onLogin} showToast={showToast} />;
  }
  if (user.role === "parent") {
    // Đã đăng nhập phụ huynh → trang riêng style admin (Nguyên giao
    // 2026-12-11); các khối cũ (quản lí con, báo cáo, chơi cùng con)
    // nằm trong các mục của ParentDashboard.
    return <ParentDashboard user={user} section={section} onLogout={onLogout} showToast={showToast} />;
  }
  if (user.role === "student") {
    return <StudentLink />;
  }
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 w-full text-center">
      <div className="mb-4 flex justify-center text-[#8B5CF6]"><Users className="w-14 h-14" /></div>
      <h2 className="font-display text-2xl text-[#17325C] mb-2">Trang dành cho phụ huynh và học sinh</h2>
      <p className="text-[15px] text-[#5B6B86] mb-5 leading-relaxed">
        Giáo viên có thể tạo mã liên kết hộ học sinh trong lớp qua API khi cần. Phụ huynh đăng ký tài khoản riêng rồi nhập mã của con để xem báo cáo.
      </p>
      <PrimaryButton onClick={() => navigate("/")}>← Về trang chủ</PrimaryButton>
    </div>
  );
}
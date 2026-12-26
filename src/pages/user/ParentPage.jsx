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

const cardCls = "edu-bg-white edu-rounded-3xl edu-border edu-border-dce6f5 edu-shadow-0-3px-0-dce6f5";
const inputCls = "edu-w-full edu-px-4 edu-py-3 edu-rounded-2xl edu-border-2 edu-border-dce6f5 edu-bg-f7faff edu-text-15px edu-text-17325c edu-outline-none edu-focus-bg-white edu-focus-border-2563eb edu-focus-ring-4 edu-focus-ring-dbeafe edu-transition";
const btnPrimary = "edu-flex edu-items-center edu-justify-center edu-gap-1-5 edu-px-5 edu-py-3 edu-bg-2563eb edu-text-white edu-text-sm edu-font-bold edu-rounded-2xl edu-shadow-0-3px-0-1a46ad edu-hover-bg-1d55d6 edu-transition edu-active-scale-0-97 edu-disabled-opacity-60 edu-focus-visible-outline-none edu-focus-visible-ring-4 edu-focus-visible-ring-ffc53d-60";
const btnGhostSm = "edu-flex edu-items-center edu-gap-1-5 edu-px-3-5 edu-py-2 edu-bg-white edu-border-2 edu-border-dce6f5 edu-text-17325c edu-text-xs edu-font-bold edu-rounded-xl edu-hover-border-9db8e8 edu-shrink-0 edu-transition edu-active-scale-0-97 edu-disabled-opacity-60 edu-focus-visible-outline-none edu-focus-visible-ring-4 edu-focus-visible-ring-ffc53d-60";
const btnPrimarySm = "edu-flex edu-items-center edu-gap-1-5 edu-px-3-5 edu-py-2 edu-bg-2563eb edu-text-white edu-text-xs edu-font-bold edu-rounded-xl edu-hover-bg-1d55d6 edu-shrink-0 edu-transition edu-active-scale-0-97 edu-disabled-opacity-60 edu-focus-visible-outline-none edu-focus-visible-ring-4 edu-focus-visible-ring-ffc53d-60";

function fmtDate(value) {
  return formatDateTimeVN(value, "");
}

const STAT_TONES = {
  amber: "edu-bg-fef3c7 edu-text-d97706",
  violet: "edu-bg-ede9fe edu-text-7c3aed",
  blue: "edu-bg-dbeafe edu-text-2563eb",
  green: "edu-bg-d1fae5 edu-text-059669",
  rose: "edu-bg-ffe4e6 edu-text-e11d48",
};

function StatCard({ icon, label, value, tone = "blue" }) {
  return (
    <div className={`${cardCls} edu-p-4 edu-flex edu-items-center edu-gap-3`}>
      <span className={`edu-w-11 edu-h-11 edu-rounded-2xl edu-flex edu-items-center edu-justify-center edu-shrink-0 ${STAT_TONES[tone]}`}>{icon}</span>
      <div className="edu-min-w-0-179d12">
        <p className="edu-font-display edu-text-2xl edu-text-17325c edu-leading-none edu-tabular-nums">{value}</p>
        <p className="edu-text-5b6b86 edu-text-xs edu-font-semibold edu-mt-1-cc2c9a edu-leading-tight">{label}</p>
      </div>
    </div>
  );
}

function SectionTitle({ icon, children, sub }) {
  return (
    <div className="edu-mt-10 edu-mb-4">
      <h2 className="edu-flex edu-items-center edu-gap-2-5 edu-font-display edu-text-xl edu-md-text-2xl edu-text-17325c"><span className="edu-w-9 edu-h-9 edu-rounded-xl edu-bg-e5eeff edu-flex edu-items-center edu-justify-center edu-shrink-0">{icon}</span> {children}</h2>
      {sub && <p className="edu-text-sm edu-text-5b6b86 edu-mt-1-5 edu-max-w-2xl">{sub}</p>}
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
    { icon: <BarChart3 className="edu-w-5 edu-h-5" />, tone: "edu-bg-ffc53d edu-text-17325c", title: "Báo cáo học tập của con", desc: "Xem con đã chơi game nào, đúng bao nhiêu câu, tiến bộ ra sao — cập nhật theo thời gian thực." },
    { icon: <ShieldCheck className="edu-w-5 edu-h-5" />, tone: "edu-bg-ffc53d edu-text-17325c", title: "An toàn cho bé", desc: "Duyệt lời mời kết bạn của con, xem danh sách con đã chặn, đặt lại mật khẩu khi con quên." },
    { icon: <Gamepad2 className="edu-w-5 edu-h-5" />, tone: "edu-bg-ffc53d edu-text-17325c", title: "Chơi cùng khi bé mời", desc: "Phụ huynh chỉ xem giới thiệu trò chơi. Khi bé đưa mã game, bố/mẹ nhập mã là vào chơi cùng bé ngay." },
  ];

  return (
    <div className="edu-max-w-5xl edu-mx-auto edu-px-4 edu-py-6 edu-w-full">
      <button
        type="button"
        onClick={() => navigate("/")}
        className="edu-mb-4 edu-inline-flex edu-items-center edu-gap-2 edu-px-4 edu-py-2-5 edu-bg-white edu-border edu-border-slate-200 edu-text-17325c edu-text-sm edu-font-bold edu-rounded-full edu-shadow-sm edu-hover-bg-slate-50 edu-transition-colors"
      >
        <ArrowLeft className="edu-w-4 edu-h-4" /> Quay về trang chủ học sinh
      </button>
      <div className="edu-grid edu-lg-grid-cols-1-05fr-1fr edu-gap-5 edu-items-stretch">
        <div className="edu-hidden edu-lg-block edu-relative edu-overflow-hidden edu-rounded-32px edu-bg-17325c edu-bg-radial-gradient-rgba-255-255-255-0-13-1-5px-transparent-1-5px edu-background-size-20px-20px edu-text-white edu-p-6 edu-md-p-8">
          <div className="edu-absolute edu-top-12 edu-right-12 edu-w-44 edu-h-44 edu-rounded-full edu-bg-ffc53d" />
          
          <div className="edu-relative">
            <h1 className="edu-font-display edu-text-3xl edu-md-text-4xl edu-leading-tight edu-mt-4">
              Đồng hành cùng con học vui mỗi ngày
            </h1>
            <p className="edu-text-white-85 edu-text-15px edu-leading-relaxed edu-mt-2-5 edu-max-w-md">
              Tạo tài khoản phụ huynh và nhập <b>mã liên kết</b> mà con đưa để theo dõi việc học của con trên EduPlay.
            </p>
            <div className="edu-space-y-4 edu-mt-6">
              {features.map((f) => (
                <div key={f.title} className="edu-flex edu-gap-3">
                  <span className={`edu-w-10 edu-h-10 edu-rounded-2xl ${f.tone} edu-flex edu-items-center edu-justify-center edu-shrink-0`}>{f.icon}</span>
                  <div>
                    <p className="edu-font-bold edu-text-15px">{f.title}</p>
                    <p className="edu-text-white-80 edu-text-sm edu-leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={`${cardCls} edu-p-5 edu-md-p-6 edu-self-start edu-w-full`}>
          <div className="edu-grid edu-grid-cols-2 edu-gap-1 edu-p-1 edu-rounded-2xl edu-bg-slate-100 edu-mb-4" role="tablist" aria-label="Đăng nhập hoặc đăng ký phụ huynh">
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
                className={`edu-py-2 edu-rounded-xl edu-text-sm edu-font-bold edu-transition ${tab === key ? "edu-bg-white edu-text-17325c edu-shadow" : "edu-text-5b6b86"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "login" ? (
            <form onSubmit={submitLogin} className="edu-space-y-3">
              <h2 className="edu-font-display edu-text-xl edu-text-17325c">Đăng nhập phụ huynh</h2>
              <input value={form.username} onChange={set("username")} placeholder="Tên đăng nhập" className={inputCls} required autoComplete="username" />
              <input value={form.password} onChange={set("password")} placeholder="Mật khẩu" type="password" className={inputCls} required autoComplete="current-password" />
              {error && <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className={`${btnPrimary} edu-w-full`}>
                {busy ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
              <div className="edu-text-center"><ForgotPasswordLink identifier={form.username} /></div>
              <p className="edu-text-center edu-text-sm edu-text-5b6b86">
                Chưa có tài khoản?{" "}
                <button type="button" onClick={() => { setTab("register"); setError(""); }} className="edu-font-semibold edu-text-2563eb">Đăng ký ngay</button>
              </p>
            </form>
          ) : (
            <form onSubmit={submit} className="edu-space-y-3">
              <h2 className="edu-font-display edu-text-xl edu-text-17325c">Đăng ký tài khoản phụ huynh</h2>
              <input value={form.name} onChange={set("name")} placeholder="Họ tên phụ huynh" className={inputCls} required />
              <input value={form.phone} onChange={set("phone")} placeholder="Số điện thoại / Zalo (không bắt buộc)" type="tel" className={inputCls} autoComplete="tel" />
              <input value={form.username} onChange={set("username")} placeholder={`Tên đăng nhập (${USERNAME_HINT})`} className={inputCls} required autoComplete="username" autoCapitalize="none" spellCheck={false} />
              <input value={form.password} onChange={set("password")} placeholder="Mật khẩu (ít nhất 10 ký tự, gồm chữ và số)" type="password" className={inputCls} required autoComplete="new-password" />
              <input value={form.linkCode} onChange={set("linkCode")} placeholder="Mã liên kết của con (6 số, không bắt buộc)" inputMode="numeric" maxLength={6} className={inputCls} />
              {error && <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">{error}</p>}
              <button type="submit" disabled={busy} className={`${btnPrimary} edu-w-full`}>
                {busy ? "Đang đăng ký..." : "Đăng ký tài khoản phụ huynh"}
              </button>
              <p className="edu-text-center edu-text-sm edu-text-5b6b86">
                Đã có tài khoản?{" "}
                <button type="button" onClick={() => { setTab("login"); setError(""); }} className="edu-font-semibold edu-text-2563eb">Đăng nhập</button>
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
      <button onClick={onBack} className="edu-flex edu-items-center edu-gap-1-5 edu-text-sm edu-font-semibold edu-text-2563eb edu-mb-4">
        <ArrowLeft className="edu-w-4 edu-h-4" /> Danh sách con
      </button>

      <div className={`${cardCls} edu-p-5 edu-flex edu-flex-wrap edu-items-center edu-gap-4`}>
        <div className="edu-w-14 edu-h-14 edu-rounded-full edu-bg-ffc53d edu-text-17325c edu-ring-4 edu-ring-fff1cc edu-flex edu-items-center edu-justify-center edu-font-display edu-text-2xl edu-shrink-0">
          {(s.name || "?").charAt(0).toUpperCase()}
        </div>
        <div className="edu-flex-1 edu-min-w-180px">
          <h1 className="edu-font-display edu-text-2xl edu-text-17325c edu-leading-tight">{s.name}</h1>
          <p className="edu-text-sm edu-text-5b6b86">
            @{s.username}{childClassLabel(s) ? ` · ${childClassLabel(s)}` : ""} · Cấp {s.level}
          </p>
        </div>
        <button onClick={openReset} className={btnGhostSm}>
          <KeyRound className="edu-w-3-5 edu-h-3-5" /> Đặt lại mật khẩu cho con
        </button>
      </div>

      {pwOpen && (
        <Modal onClose={() => !pwBusy && setPwOpen(false)}>
          <h2 className="edu-font-display edu-text-lg edu-text-17325c edu-mb-1">Đặt lại mật khẩu</h2>
          <p className="edu-text-sm edu-text-5b6b86 edu-mb-4">
            Đặt mật khẩu mới cho {s.name} (@{s.username}). Con sẽ phải đăng nhập lại bằng mật khẩu mới trên mọi thiết bị.
          </p>
          <form onSubmit={submitReset} className="edu-space-y-3">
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
            {pwError && <p className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">{pwError}</p>}
            <div className="edu-flex edu-gap-2">
              <button type="button" onClick={() => setPwOpen(false)} disabled={pwBusy} className={`${btnGhostSm} edu-flex-1 edu-justify-center edu-imp-py-2-5`}>
                Huỷ
              </button>
              <button type="submit" disabled={pwBusy} className={`${btnPrimary} edu-flex-1 edu-imp-py-2-5`}>
                {pwBusy ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <div className="edu-grid edu-grid-cols-2 edu-lg-grid-cols-4 edu-gap-3 edu-mt-4">
        <StatCard icon={<Coins className="edu-w-4 edu-h-4" />} label="Xu" value={formatNumberVN((s.coins || 0))} tone="amber" />
        <StatCard icon={<Star className="edu-w-4 edu-h-4" />} label="Sao" value={formatNumberVN((s.stars || 0))} tone="violet" />
        <StatCard icon={<Sparkles className="edu-w-4 edu-h-4" />} label="XP" value={formatNumberVN((s.xp || 0))} tone="blue" />
        <StatCard icon={<Gamepad2 className="edu-w-4 edu-h-4" />} label="Lượt chơi" value={formatNumberVN((o.totalPlays || 0))} tone="green" />
        <StatCard icon={<BarChart3 className="edu-w-4 edu-h-4" />} label="Game đã chơi" value={o.gamesPlayed || 0} tone="blue" />
        <StatCard icon={<ListChecks className="edu-w-4 edu-h-4" />} label="Nhiệm vụ ngày xong" value={`${o.tasksCompleted || 0}/${o.tasksTotal || 0}`} tone="green" />
        <StatCard icon={<Target className="edu-w-4 edu-h-4" />} label="Nhiệm vụ trong game" value={formatNumberVN((o.questsCompleted || 0))} tone="rose" />
      </div>

      {/* Tiến độ XP tới cấp tiếp theo */}
      <div className={`${cardCls} edu-p-4 edu-mt-3`}>
        <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
          <span className="edu-flex edu-items-center edu-gap-1-5 edu-text-5b6b86 edu-text-11px edu-font-bold edu-uppercase edu-tracking-wide">
            <Sparkles className="edu-w-3-5 edu-h-3-5" /> Tiến độ cấp {s.level || 1}
          </span>
          <span className="edu-text-xs edu-font-semibold edu-text-17325c">
            {formatNumberVN((s.xpIntoLevel || 0))}/{formatNumberVN((s.xpPerLevel || 0))} XP
          </span>
        </div>
        <div className="edu-h-4 edu-bg-e5eeff edu-rounded-full edu-overflow-hidden edu-mt-2-2c9310">
          <div className="edu-h-full edu-bg-gradient-to-r edu-from-2563eb edu-to-38bdf8 edu-rounded-full edu-transition-all" style={{ width: `${xpPct}%` }} />
        </div>
        <p className="edu-text-xs edu-text-5b6b86 edu-mt-1-5">
          {xpLeft > 0
            ? `Còn ${formatNumberVN(xpLeft)} XP nữa là lên cấp ${(s.level || 1) + 1}.`
            : "Sắp lên cấp rồi!"}
        </p>
      </div>

      {/* An toàn: người con đã chặn (chỉ xem — bỏ chặn là thao tác của con) */}
      <SectionTitle icon={<Ban className="edu-w-5 edu-h-5 edu-text-2563eb" />}>Người con đã chặn</SectionTitle>
      {blocked === null && !blockedError && (
        <p className="edu-text-sm edu-text-5b6b86">Đang tải...</p>
      )}
      {blockedError && (
        <div className="edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold edu-flex edu-items-center edu-justify-between edu-gap-2">
          <span>{blockedError}</span>
          <button type="button" onClick={loadBlocked} className="edu-underline edu-shrink-0">Thử lại</button>
        </div>
      )}
      {blocked && blocked.length === 0 && (
        <p className="edu-text-sm edu-text-5b6b86">Con chưa chặn ai.</p>
      )}
      {blocked && blocked.length > 0 && (
        <div className="edu-grid edu-md-grid-cols-2 edu-gap-2-5">
          {blocked.map((b) => (
            <div key={b.user.id} className={`edu-flex edu-items-center edu-gap-3 edu-p-3-5 ${cardCls}`}>
              <div className="edu-w-9 edu-h-9 edu-rounded-full edu-bg-slate-400 edu-text-white edu-flex edu-items-center edu-justify-center edu-font-bold edu-text-sm edu-shrink-0">
                {(b.user.name || "?").charAt(0).toUpperCase()}
              </div>
              <div className="edu-flex-1 edu-min-w-0-179d12">
                <p className="edu-font-semibold edu-text-sm edu-text-17325c edu-truncate">{b.user.name}</p>
                <p className="edu-text-xs edu-text-5b6b86 edu-truncate">@{b.user.username}</p>
              </div>
              {b.since && <span className="edu-text-11px edu-text-5b6b86 edu-shrink-0">{fmtDate(b.since)}</span>}
            </div>
          ))}
        </div>
      )}

      {report.perGame?.length > 0 && (
        <>
          <SectionTitle icon={<Gamepad2 className="edu-w-5 edu-h-5 edu-text-2563eb" />}>Game chơi nhiều nhất</SectionTitle>
          <div className="edu-grid edu-md-grid-cols-2 edu-gap-2-5">
            {report.perGame.map((g) => (
              <div key={g.gameId} className={`edu-flex edu-items-center edu-gap-3 edu-p-3-5 ${cardCls}`}>
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <p className="edu-font-semibold edu-text-sm edu-text-17325c edu-truncate">{g.gameName}</p>
                  <p className="edu-text-xs edu-text-5b6b86">{g.gamesPlayed} lượt chơi · {g.experience} XP trong game</p>
                </div>
                {g.lastPlayedAt && <span className="edu-text-11px edu-text-5b6b86 edu-shrink-0">{fmtDate(g.lastPlayedAt)}</span>}
              </div>
            ))}
          </div>
        </>
      )}

      {report.recentResults?.length > 0 && (
        <>
          <SectionTitle icon={<History className="edu-w-5 edu-h-5 edu-text-2563eb" />}>Hoạt động gần đây</SectionTitle>
          <div className="edu-grid edu-md-grid-cols-2 edu-gap-2-5">
            {report.recentResults.map((r) => (
              <div key={r.id} className={`edu-flex edu-items-center edu-gap-3 edu-p-3-5 ${cardCls}`}>
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <p className="edu-font-semibold edu-text-sm edu-text-17325c edu-truncate">{r.gameName || "Hoạt động học tập"}</p>
                  <p className="edu-text-xs edu-text-5b6b86">
                    {r.totalQuestions ? `Đúng ${r.correctAnswers}/${r.totalQuestions} câu · ` : ""}
                    {r.accuracy != null ? `Chính xác ${r.accuracy}% · ` : ""}
                    +{r.xpGained} XP
                  </p>
                </div>
                <span className="edu-text-11px edu-text-5b6b86 edu-shrink-0">{fmtDate(r.createdAt)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {report.recentSubmissions?.length > 0 && (
        <>
          <SectionTitle icon={<ClipboardList className="edu-w-5 edu-h-5 edu-text-2563eb" />}>Bài tập / bài kiểm tra gần đây</SectionTitle>
          <div className="edu-grid edu-md-grid-cols-2 edu-gap-2-5">
            {report.recentSubmissions.map((sub) => (
              <div key={sub.id} className={`edu-flex edu-items-center edu-gap-3 edu-p-3-5 ${cardCls}`}>
                <div className="edu-flex-1 edu-min-w-0-179d12">
                  <p className="edu-font-semibold edu-text-sm edu-text-17325c edu-truncate">{sub.assignmentTitle}</p>
                  <p className="edu-text-xs edu-text-5b6b86">Đúng {sub.correctCount}/{sub.totalQuestions} câu · {fmtDate(sub.submittedAt)}</p>
                </div>
                <span className={`edu-px-2-5 edu-py-1 edu-rounded-full edu-text-xs edu-font-bold edu-shrink-0 ${sub.score >= 50 ? "edu-bg-emerald-100 edu-text-emerald-700" : "edu-bg-amber-100 edu-text-amber-700"}`}>
                  {sub.score} điểm
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {!report.perGame?.length && !report.recentResults?.length && !report.recentSubmissions?.length && (
        <EmptyState
          icon={<BarChart3 className="edu-w-10 edu-h-10 edu-text-8b5cf6" />}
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
        icon={<Gamepad2 className="edu-w-5 edu-h-5 edu-text-2563eb" />}
        sub="Game offline chơi thư giãn, không cần mạng — phụ huynh chơi tự do. Game học tập chỉ vào được khi bé mời chơi cùng bằng mã game."
      >
        Game offline — chơi thư giãn
      </SectionTitle>

      {!canPlay && (
        <p className="edu-flex edu-items-start edu-gap-2 edu-px-3 edu-py-2-5 edu-mb-3-5 edu-rounded-xl edu-bg-amber-50 edu-border edu-border-amber-200 edu-text-amber-800 edu-text-xs edu-font-semibold edu-leading-relaxed">
          <Lock className="edu-w-4 edu-h-4 edu-shrink-0 edu-mt-0-5-f8e47d" />
          Tài khoản phụ huynh hiện chưa được cấp quyền “Chơi game offline” nên các game dưới đây đang khoá. Bố/mẹ vẫn xem được báo cáo học tập của con bình thường.
        </p>
      )}

      <div className="edu-grid edu-sm-grid-cols-2 edu-lg-grid-cols-3 edu-gap-3-5">
        {OFFLINE_GAME_MANIFEST.filter((g) => !g.parentHidden).map((g) => {
          const thumb = thumbnailForGame(g);
          return (
            <div key={g.id} className={`${cardCls} edu-overflow-hidden edu-flex edu-flex-col`}>
              <div className="edu-h-36 edu-bg-f8fafc edu-flex edu-items-center edu-justify-center edu-overflow-hidden">
                {thumb ? (
                  <img src={thumb} alt={g.name} className="edu-w-full edu-h-full edu-object-cover" loading="lazy" />
                ) : (
                  <div className={`edu-w-full edu-h-full edu-bg-gradient-to-br ${g.grad || "edu-from-sky-400 edu-to-blue-500"} edu-flex edu-items-center edu-justify-center edu-text-5xl`} aria-hidden>
                    {g.icon || "🎮"}
                  </div>
                )}
              </div>
              <div className="edu-p-4 edu-flex-1 edu-flex edu-flex-col edu-items-start edu-div-w-full">
                <div className="edu-flex edu-items-start edu-justify-between edu-gap-2">
                  <p className="edu-font-bold edu-text-15px edu-text-17325c edu-leading-snug">{g.name}</p>
                  <span className="edu-inline-flex edu-items-center edu-gap-1 edu-px-2 edu-py-0-5 edu-rounded-full edu-bg-dcfce7 edu-text-15803d edu-text-10px edu-font-bold edu-uppercase edu-tracking-wide edu-shrink-0">
                    Offline
                  </span>
                </div>
                <p className="edu-text-xs edu-text-5b6b86 edu-mt-1-cc2c9a edu-mb-3">
                  {g.tag || "Thư giãn"}{g.id === "fieldrunner" ? " · 💰 Dùng xu tài khoản" : ""}
                </p>
                <button
                  type="button"
                  disabled={!canPlay}
                  onClick={() => navigate(`/offline/${g.id}`)}
                  className={`${btnPrimarySm} edu-mt-auto edu-w-full edu-justify-center edu-imp-py-2-5 edu-imp-text-13px`}
                >
                  {canPlay ? (
                    <><Gamepad2 className="edu-w-4 edu-h-4" /> Chơi ngay</>
                  ) : (
                    <><Lock className="edu-w-4 edu-h-4" /> Đang khoá</>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="edu-mt-5 edu-rounded-2xl edu-bg-fef3c7 edu-border edu-border-amber-200 edu-px-4 edu-py-3-5 edu-flex edu-flex-wrap edu-items-center edu-gap-3">
        <Lock className="edu-w-5 edu-h-5 edu-text-d97706 edu-shrink-0" />
        <p className="edu-text-sm edu-text-amber-800 edu-leading-relaxed edu-flex-1 edu-min-w-220px">
          <b>Game học tập</b> không mở tự do cho phụ huynh — khi bé muốn chơi cùng, bé sẽ đưa <b>mã game</b>, bố/mẹ nhập mã tại đây để vào chơi chung.
        </p>
        <button type="button" onClick={() => setCodeOpen(true)} className={btnPrimary}>
          <Ticket className="edu-w-4 edu-h-4" /> Nhập mã game từ bé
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
      <div className={embedded ? "edu-w-full" : "edu-max-w-5xl edu-mx-auto edu-px-4 edu-py-6 edu-w-full"}>
        <ConfirmModal {...confirmProps} />
        <ChildReport report={report} onBack={() => setReport(null)} showToast={showToast} />
      </div>
    );
  }

  return (
    <div className={embedded ? "edu-w-full" : "edu-max-w-5xl edu-mx-auto edu-px-4 edu-py-6 edu-w-full"}>
      <ConfirmModal {...confirmProps} />

      {/* Hero chào phụ huynh — nhận diện riêng, khác hẳn trang của bé.
          Trong trang phụ huynh style admin (embedded) thì ẩn hero: khung
          admin đã có thanh trên + sidebar, mục này chỉ còn quản lí con. */}
      {!embedded && (
      <div className="edu-relative edu-overflow-hidden edu-rounded-32px edu-bg-17325c edu-bg-radial-gradient-rgba-255-255-255-0-13-1-5px-transparent-1-5px edu-background-size-20px-20px edu-text-white edu-p-6 edu-md-p-7 edu-mb-5">
        <div className="edu-absolute edu-top-20 edu-right-16 edu-w-52 edu-h-52 edu-rounded-full edu-bg-ffc53d" />
        
        <div className="edu-relative edu-flex edu-flex-wrap edu-items-center edu-gap-4">
          <div className="edu-flex-1 edu-min-w-220px">
            <h1 className="edu-font-display edu-text-3xl edu-leading-tight edu-mt-3">
              Xin chào{user?.name ? `, ${user.name}` : ""}!
            </h1>
            <p className="edu-text-white-85 edu-text-15px edu-mt-1-5 edu-max-w-lg edu-leading-relaxed">
              Theo dõi việc học của con, duyệt kết bạn để giữ an toàn cho bé, và chơi game offline thư giãn cùng bé.
            </p>
          </div>
          <div className="edu-flex edu-flex-col edu-gap-2-5">
            <div className="edu-rounded-2xl edu-bg-white edu-text-17325c edu-px-5 edu-py-3 edu-text-center">
              <p className="edu-font-display edu-text-2xl edu-leading-none">{children.length}</p>
              <p className="edu-text-11px edu-font-semibold edu-mt-1-cc2c9a">Con đã liên kết</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="edu-inline-flex edu-items-center edu-justify-center edu-gap-1-5 edu-rounded-full edu-bg-white-20 edu-hover-bg-white-30 edu-transition-colors edu-px-4 edu-py-2 edu-text-xs edu-font-bold"
            >
              <LogOut className="edu-w-3-5 edu-h-3-5" /> Đăng xuất
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Banner trang phụ huynh do admin tự đổi ở trang Cài đặt (nội dung
          riêng cho phụ huynh, tách khỏi banner trang chủ học sinh) — tự
          ẩn khi admin tắt/chưa cấu hình; bản embedded quản lí không hiện. */}
      {!embedded && <SiteBanner variant="parent" className="edu-mb-5" />}

      <form onSubmit={handleLink} className={`${cardCls} edu-p-5 edu-mb-2`}>
        <label className="edu-flex edu-items-center edu-gap-2 edu-text-15px edu-font-bold edu-text-17325c edu-mb-2">
          <Link2 className="edu-w-5 edu-h-5 edu-text-2563eb" /> Liên kết với con bằng mã
        </label>
        <div className="edu-flex edu-flex-col edu-sm-flex-row edu-gap-2-5">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="Mã 6 số con đưa"
            inputMode="numeric"
            className={`${inputCls} edu-sm-flex-1 edu-text-center edu-sm-text-left edu-tracking-0-2em edu-font-bold`}
          />
          <button type="submit" disabled={linkBusy || code.length !== 6} className={btnPrimary}>
            {linkBusy ? "Đang gắn..." : "Liên kết"}
          </button>
        </div>
        <p className="edu-text-xs edu-text-5b6b86 edu-mt-2-5">Con đăng nhập bằng tài khoản học sinh, mở trang Phụ huynh này → mục "Mã liên kết của em" để tạo mã, hoặc nhờ giáo viên tạo hộ.</p>
        {linkError && <p className="edu-mt-2-2c9310 edu-px-3 edu-py-2 edu-rounded-xl edu-bg-red-50 edu-border edu-border-red-200 edu-text-red-600 edu-text-xs edu-font-semibold">{linkError}</p>}
      </form>

      {loading && <div className="edu-flex edu-justify-center edu-py-8"><Loader label="Đang tải..." /></div>}
      {!loading && error && <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={loadChildren} />}
      {reportLoading && <div className="edu-flex edu-justify-center edu-py-4"><Loader label="Đang tải báo cáo..." /></div>}

      {!loading && !error && children.length === 0 && (
        <EmptyState
          icon={<Users className="edu-w-10 edu-h-10 edu-text-8b5cf6" />}
          title="Chưa liên kết với con nào"
          subtitle="Nhập mã liên kết của con ở trên để bắt đầu xem báo cáo."
        />
      )}

      {!loading && children.length > 0 && (
        <>
          <SectionTitle icon={<GraduationCap className="edu-w-5 edu-h-5 edu-text-2563eb" />}>Con của bạn · {children.length}</SectionTitle>
          <div className="edu-grid edu-md-grid-cols-2 edu-gap-3-5">
            {children.map((child) => {
              const ctl = friendCtl[child.id] || {};
              const pending = ctl.pending || [];
              return (
                <div key={child.id} className={`${cardCls} edu-p-5`}>
                  <div className="edu-flex edu-items-center edu-gap-3">
                    <div className="edu-w-12 edu-h-12 edu-rounded-full edu-bg-ffc53d edu-text-17325c edu-ring-4 edu-ring-fff1cc edu-flex edu-items-center edu-justify-center edu-font-display edu-text-xl edu-shrink-0">
                      {(child.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <button onClick={() => openReport(child)} className="edu-flex-1 edu-min-w-0-179d12 edu-text-left">
                      <p className="edu-font-bold edu-text-base edu-text-17325c edu-truncate">{child.name}</p>
                      <p className="edu-text-xs edu-text-5b6b86 edu-truncate">
                        @{child.username}{childClassLabel(child) ? ` · ${childClassLabel(child)}` : ""} 
                      </p>
                      <span className="edu-inline-flex edu-items-center edu-gap-1 edu-mt-1-5 edu-text-xs edu-font-bold edu-text-2563eb"><BarChart3 className="edu-w-3-5 edu-h-3-5" /> Xem báo cáo</span>
                    </button>
                    <button onClick={() => handleUnlink(child)} className={btnGhostSm}>Gỡ</button>
                  </div>

                  {/* Duyệt kết bạn: công tắc theo từng con, mặc định tắt */}
                  <div className="edu-mt-4 edu-pt-4 edu-border-t edu-border-slate-100">
                    <div className="edu-flex edu-items-center edu-gap-3">
                      <ShieldCheck className={`edu-w-5 edu-h-5 edu-shrink-0 ${child.friendApprovalRequired ? "edu-text-059669" : "edu-text-94a3b8"}`} />
                      <div className="edu-flex-1 edu-min-w-0-179d12">
                        <p className="edu-font-semibold edu-text-sm edu-text-17325c">Duyệt kết bạn</p>
                        <p className="edu-text-xs edu-text-5b6b86">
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
                        className={`edu-relative edu-w-11 edu-h-6 edu-rounded-full edu-transition-colors edu-shrink-0 edu-disabled-opacity-60 ${child.friendApprovalRequired ? "edu-bg-10b981" : "edu-bg-slate-200"}`}
                      >
                        <span className={`edu-absolute edu-top-0-5 edu-w-5 edu-h-5 edu-rounded-full edu-bg-white edu-shadow edu-transition-all ${child.friendApprovalRequired ? "edu-left-22px" : "edu-left-0-5"}`} />
                      </button>
                    </div>

                    {pending.length > 0 && (
                      <div className="edu-mt-3 edu-space-y-2">
                        <p className="edu-text-xs edu-font-bold edu-text-5b6b86 edu-uppercase edu-tracking-wide">
                          Lời mời đang chờ duyệt · {pending.length}
                        </p>
                        {pending.map((req) => (
                          <div key={req.id} className="edu-flex edu-items-center edu-gap-2-5 edu-p-2-5 edu-rounded-xl edu-bg-fef3c7 edu-border edu-border-amber-200">
                            <div className="edu-w-9 edu-h-9 edu-rounded-full edu-bg-8b5cf6 edu-text-white edu-flex edu-items-center edu-justify-center edu-font-bold edu-text-sm edu-shrink-0">
                              {(req.user?.name || "?").charAt(0).toUpperCase()}
                            </div>
                            <div className="edu-flex-1 edu-min-w-0-179d12">
                              <p className="edu-font-semibold edu-text-13px edu-text-17325c edu-truncate">{req.user?.name}</p>
                              <p className="edu-text-11px edu-text-5b6b86 edu-truncate">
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
                              <Check className="edu-w-3-5 edu-h-3-5" /> Duyệt
                            </button>
                            <button
                              onClick={() => decideRequest(child, req, false)}
                              disabled={ctl.busyReq === req.id}
                              className={btnGhostSm}
                              aria-label="Từ chối lời mời"
                            >
                              <X className="edu-w-3-5 edu-h-3-5" /> Từ chối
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
          <p className="edu-flex edu-items-start edu-gap-2 edu-text-xs edu-text-5b6b86 edu-mt-8 edu-leading-relaxed">
            <BookOpen className="edu-w-4 edu-h-4 edu-shrink-0 edu-mt-0-5-f8e47d" />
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
    <div className="edu-max-w-2xl edu-mx-auto edu-px-4 edu-py-6 edu-w-full">
      <ConfirmModal {...confirmProps} />
      <h1 className="edu-font-display edu-text-2xl edu-text-17325c edu-mb-1">Phụ huynh của em</h1>
      <p className="edu-text-15px edu-text-5b6b86 edu-mb-5">
        Đưa MÃ LIÊN KẾT này cho bố/mẹ để bố/mẹ xem được báo cáo học tập của em.
      </p>

      {loading && <div className="edu-flex edu-justify-center edu-py-8"><Loader label="Đang tải..." /></div>}
      {!loading && error && <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={load} />}

      {!loading && (
        <>
          <div className={`${cardCls} edu-p-6 edu-text-center`}>
            <p className="edu-flex edu-items-center edu-justify-center edu-gap-2 edu-text-sm edu-font-bold edu-text-17325c edu-mb-2">
              <KeyRound className="edu-w-4 edu-h-4 edu-text-2563eb" /> Mã liên kết của em
            </p>
            {code ? (
              <p className="edu-font-display edu-text-5xl edu-tracking-0-3em edu-text-17325c edu-py-3">{code}</p>
            ) : (
              <p className="edu-text-sm edu-text-5b6b86 edu-py-3">Em chưa có mã liên kết.</p>
            )}
            <PrimaryButton onClick={handleGenerateClick} disabled={busy}>
              {busy ? "Đang tạo..." : code ? "Tạo mã mới" : "Tạo mã liên kết"}
            </PrimaryButton>
          </div>

          <SectionTitle icon={<Users className="edu-w-5 edu-h-5 edu-text-2563eb" />}>Phụ huynh đã liên kết · {parents.length}</SectionTitle>
          {parents.length === 0 ? (
            <EmptyState
              icon={<Users className="edu-w-10 edu-h-10 edu-text-8b5cf6" />}
              title="Chưa có phụ huynh nào liên kết"
              subtitle="Khi bố/mẹ nhập mã của em, tên sẽ hiện ở đây."
            />
          ) : (
            <div className="edu-space-y-2-5">
              {parents.map((p) => (
                <div key={p.id} className={`edu-flex edu-items-center edu-gap-3 edu-p-4 ${cardCls}`}>
                  <div className="edu-w-11 edu-h-11 edu-rounded-full edu-bg-ffc53d edu-text-17325c edu-ring-4 edu-ring-fff1cc edu-flex edu-items-center edu-justify-center edu-font-display edu-text-lg edu-shrink-0">
                    {(p.name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="edu-flex-1 edu-min-w-0-179d12">
                    <p className="edu-font-semibold edu-text-sm edu-text-17325c edu-truncate">{p.name}</p>
                    <p className="edu-text-xs edu-text-5b6b86 edu-truncate">@{p.username}</p>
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
    <div className="edu-max-w-2xl edu-mx-auto edu-px-4 edu-py-10 edu-w-full edu-text-center">
      <div className="edu-mb-4 edu-flex edu-justify-center edu-text-8b5cf6"><Users className="edu-w-14 edu-h-14" /></div>
      <h2 className="edu-font-display edu-text-2xl edu-text-17325c edu-mb-2">Trang dành cho phụ huynh và học sinh</h2>
      <p className="edu-text-15px edu-text-5b6b86 edu-mb-5 edu-leading-relaxed">
        Giáo viên có thể tạo mã liên kết hộ học sinh trong lớp qua API khi cần. Phụ huynh đăng ký tài khoản riêng rồi nhập mã của con để xem báo cáo.
      </p>
      <PrimaryButton onClick={() => navigate("/")}>← Về trang chủ</PrimaryButton>
    </div>
  );
}
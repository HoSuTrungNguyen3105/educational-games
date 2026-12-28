/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import {
  Users, Coins, Star, Sparkles, Gamepad2, ClipboardList, KeyRound,
  ArrowLeft, Link2, BarChart3, ListChecks, History, ShieldCheck, Check, X,
  Target, Ban, Lock, BookOpen, GraduationCap, Ticket, LogOut,
} from "lucide-react";
import { parentApi } from "../../services/parentApi.js";
import { classAccessApi, joinCodeUrl, PENDING_JOIN_CODE_KEY } from "../../services/classAccessApi.js";
import QrCodeImage from "../../components/QrCodeImage.jsx";
import { thumbnailForGame } from "../../lib/gameThumbnail.js";
import { EnterCodeModal } from "../../components/EnterCodeModal.jsx";
import { Loader, EmptyState, ErrorState, ConfirmModal, Modal, Button, Input } from "../../components/ui";
import { useConfirm } from "../../hooks/useConfirm.js";
import { navigate } from "../../lib/router.js";
import { childClassLabel } from "./parent/childClassLabel.js";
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


const cardCls = "parent__card--2 admin-flat-shadow admin-bg-surface";
const inputCls = "parent__field--3 admin-outline-button admin-bg-surface";
const btnPrimary = "parent__btn-primary admin-flat-shadow admin-flex-row admin-white-text admin-bg-surface";
const btnGhostSm = "parent__btn-ghost-sm admin-outline-button admin-flex-row admin-bg-surface";
const btnPrimarySm = "parent__btn-primary-sm admin-flex-row admin-white-text admin-bg-surface";

function fmtDate(value) {
  return formatDateTimeVN(value, "");
}

const STAT_TONES = {
  amber: "parent__amber admin-bg-surface",
  violet: "parent__violet admin-bg-surface",
  blue: "parent__blue admin-bg-surface",
  green: "parent__green admin-bg-surface",
  rose: "parent__rose admin-bg-surface",
};

function StatCard({ icon, label, value, tone = "blue" }) {
  return (
    <div className={`${cardCls} parent__layout--9 admin-flex-row`}>
      <span className={`parent__text--22 admin-flex-row ${STAT_TONES[tone]}`}>{icon}</span>
      <div className="parent__block--6 admin-min-width-zero">
        <p className="parent__text--23">{value}</p>
        <p className="parent__text--24">{label}</p>
      </div>
    </div>
  );
}

function SectionTitle({ icon, children, sub }) {
  return (
    <div className="parent__block--7">
      <h2 className="parent__section-title--3 admin-flex-row"><span className="parent__badge--4 admin-flex-row admin-bg-surface">{icon}</span> {children}</h2>
      {sub && <p className="parent__text--25">{sub}</p>}
    </div>
  );
}

// ── Chưa đăng nhập: giới thiệu + đăng ký phụ huynh ────────────────────────
function ParentRegister({ onLogin, showToast }) {
  // Quét mã QR phụ huynh rồi tới cổng này: mã chờ trong sessionStorage,
  // mở sẵn tab Đăng ký + điền mã để bố/mẹ không phải gõ lại.
  const pendingCode = (() => {
    try { return sessionStorage.getItem(PENDING_JOIN_CODE_KEY) || ""; } catch { return ""; }
  })();
  const [tab, setTab] = useState(pendingCode ? "register" : "login");
  const [form, setForm] = useState({ name: "", phone: "", username: "", password: "", linkCode: pendingCode });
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
    { icon: <BarChart3 className="parent__bar-chart3" />, tone: "parent__tone admin-bg-surface", title: "Báo cáo học tập của con", desc: "Xem con đã chơi game nào, đúng bao nhiêu câu, tiến bộ ra sao — cập nhật theo thời gian thực." },
    { icon: <ShieldCheck className="parent__shield-check" />, tone: "parent__tone admin-bg-surface", title: "An toàn cho bé", desc: "Duyệt lời mời kết bạn của con, xem danh sách con đã chặn, đặt lại mật khẩu khi con quên." },
    { icon: <Gamepad2 className="parent__gamepad2" />, tone: "parent__tone admin-bg-surface", title: "Chơi cùng khi bé mời", desc: "Phụ huynh chỉ xem giới thiệu trò chơi. Khi bé đưa mã game, bố/mẹ nhập mã là vào chơi cùng bé ngay." },
  ];

  return (
    <div className="parent__block--8">
      <Button
        type="button"
        onClick={() => navigate("/")}
        className="parent__button--9 admin-flat-shadow admin-bg-surface admin-pill"
      >
        <ArrowLeft className="parent__arrow-left" /> Quay về trang chủ học sinh
      </Button>
      <div className="parent__grid--4">
        <div className="parent__panel--3 admin-relative admin-white-text admin-bg-surface">
          <div className="parent__panel--4 admin-bg-surface admin-pill" />
          
          <div className="parent__block--9 admin-relative">
            <h1 className="parent__title">
              Đồng hành cùng con học vui mỗi ngày
            </h1>
            <p className="parent__text--26">
              Tạo tài khoản phụ huynh và nhập <b>mã liên kết</b> mà con đưa để theo dõi việc học của con trên EduPlay.
            </p>
            <div className="parent__block--10">
              {features.map((f) => (
                <div key={f.title} className="parent__layout--10 admin-flex-row">
                  <span className={`parent__text--27 ${f.tone} parent__text--28 admin-flex-row`}>{f.icon}</span>
                  <div>
                    <p className="parent__text--29">{f.title}</p>
                    <p className="parent__text--30">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={`${cardCls} parent__block--11`}>
          <div className="parent__grid--5 admin-bg-surface" role="tablist" aria-label="Đăng nhập hoặc đăng ký phụ huynh">
            {[
              { key: "login", label: "Đăng nhập" },
              { key: "register", label: "Đăng ký" },
            ].map(({ key, label }) => (
              <Button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => { setTab(key); setError(""); }}
                className={`parent__button--10 ${tab === key ? "parent__button--11 admin-flat-shadow admin-bg-surface" : "parent__button--12"}`}
              >
                {label}
              </Button>
            ))}
          </div>
          {tab === "login" ? (
            <form onSubmit={submitLogin} className="parent__form--2">
              <h2 className="parent__section-title--4">Đăng nhập phụ huynh</h2>
              <Input variant="plain" eventChange value={form.username} onChange={set("username")} placeholder="Tên đăng nhập" className={inputCls} required autoComplete="username" />
              <Input variant="plain" eventChange value={form.password} onChange={set("password")} placeholder="Mật khẩu" type="password" className={inputCls} required autoComplete="current-password" />
              {error && <p className="parent__badge--5 admin-border-danger admin-bg-surface admin-accent-surface">{error}</p>}
              <Button type="submit" disabled={busy} className={`${btnPrimary} parent__button--13`}>
                {busy ? "Đang đăng nhập..." : "Đăng nhập"}
              </Button>
              <div className="parent__text--31"><ForgotPasswordLink identifier={form.username} /></div>
              <p className="parent__text--32">
                Chưa có tài khoản?{" "}
                <Button type="button" onClick={() => { setTab("register"); setError(""); }} className="parent__button--14">Đăng ký ngay</Button>
              </p>
            </form>
          ) : (
            <form onSubmit={submit} className="parent__form--2">
              <h2 className="parent__section-title--4">Đăng ký tài khoản phụ huynh</h2>
              <Input variant="plain" eventChange value={form.name} onChange={set("name")} placeholder="Họ tên phụ huynh" className={inputCls} required />
              <Input variant="plain" eventChange value={form.phone} onChange={set("phone")} placeholder="Số điện thoại / Zalo (không bắt buộc)" type="tel" className={inputCls} autoComplete="tel" />
              <Input variant="plain" eventChange value={form.username} onChange={set("username")} placeholder={`Tên đăng nhập (${USERNAME_HINT})`} className={inputCls} required autoComplete="username" autoCapitalize="none" spellCheck={false} />
              <Input variant="plain" eventChange value={form.password} onChange={set("password")} placeholder="Mật khẩu (ít nhất 10 ký tự, gồm chữ và số)" type="password" className={inputCls} required autoComplete="new-password" />
              <Input variant="plain" eventChange value={form.linkCode} onChange={set("linkCode")} placeholder="Mã liên kết của con (mã QR hoặc 6 số, không bắt buộc)" maxLength={14} autoCapitalize="characters" className={inputCls} />
              {error && <p className="parent__badge--5 admin-border-danger admin-bg-surface admin-accent-surface">{error}</p>}
              <Button type="submit" disabled={busy} className={`${btnPrimary} parent__button--13`}>
                {busy ? "Đang đăng ký..." : "Đăng ký tài khoản phụ huynh"}
              </Button>
              <p className="parent__text--32">
                Đã có tài khoản?{" "}
                <Button type="button" onClick={() => { setTab("login"); setError(""); }} className="parent__button--14">Đăng nhập</Button>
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
      <Button onClick={onBack} className="parent__button--15 admin-flex-row">
        <ArrowLeft className="parent__arrow-left" /> Danh sách con
      </Button>

      <div className={`${cardCls} parent__layout--11 admin-flex-row`}>
        <div className="parent__layout--12 admin-flex-row admin-bg-surface admin-pill">
          {(s.name || "?").charAt(0).toUpperCase()}
        </div>
        <div className="parent__block--12 admin-flex-grow">
          <h1 className="parent__title--2">{s.name}</h1>
          <p className="parent__text--33">
            @{s.username}{childClassLabel(s) ? ` · ${childClassLabel(s)}` : ""} · Cấp {s.level}
          </p>
        </div>
        <Button onClick={() => navigate(`/portfolio/${s.id}`)} className={btnGhostSm}>
          Portfolio của con
        </Button>
        <Button onClick={openReset} className={btnGhostSm}>
          <KeyRound className="parent__key-round" /> Đặt lại mật khẩu cho con
        </Button>
      </div>

      {pwOpen && (
        <Modal onClose={() => !pwBusy && setPwOpen(false)}>
          <h2 className="parent__section-title--5">Đặt lại mật khẩu</h2>
          <p className="parent__text--34">
            Đặt mật khẩu mới cho {s.name} (@{s.username}). Con sẽ phải đăng nhập lại bằng mật khẩu mới trên mọi thiết bị.
          </p>
          <form onSubmit={submitReset} className="parent__form--2">
            <Input variant="plain" eventChange
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Mật khẩu mới của con (ít nhất 6 ký tự)"
              className={inputCls}
              autoComplete="new-password"
              autoFocus
            />
            <Input variant="plain" eventChange
              type="password"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className={inputCls}
              autoComplete="new-password"
            />
            {pwError && <p className="parent__badge--5 admin-border-danger admin-bg-surface admin-accent-surface">{pwError}</p>}
            <div className="parent__layout--13 admin-flex-row">
              <Button type="button" onClick={() => setPwOpen(false)} disabled={pwBusy} className={`${btnGhostSm} parent__button--16 admin-flex-grow`}>
                Huỷ
              </Button>
              <Button type="submit" disabled={pwBusy} className={`${btnPrimary} parent__button--17 admin-flex-grow`}>
                {pwBusy ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      <div className="parent__grid--6">
        <StatCard icon={<Coins className="parent__stat-card" />} label="Xu" value={formatNumberVN((s.coins || 0))} tone="amber" />
        <StatCard icon={<Star className="parent__stat-card" />} label="Sao" value={formatNumberVN((s.stars || 0))} tone="violet" />
        <StatCard icon={<Sparkles className="parent__stat-card" />} label="XP" value={formatNumberVN((s.xp || 0))} tone="blue" />
        <StatCard icon={<Gamepad2 className="parent__stat-card" />} label="Lượt chơi" value={formatNumberVN((o.totalPlays || 0))} tone="green" />
        <StatCard icon={<BarChart3 className="parent__stat-card" />} label="Game đã chơi" value={o.gamesPlayed || 0} tone="blue" />
        <StatCard icon={<ListChecks className="parent__stat-card" />} label="Nhiệm vụ ngày xong" value={`${o.tasksCompleted || 0}/${o.tasksTotal || 0}`} tone="green" />
        <StatCard icon={<Target className="parent__stat-card" />} label="Nhiệm vụ trong game" value={formatNumberVN((o.questsCompleted || 0))} tone="rose" />
      </div>

      {/* Tiến độ XP tới cấp tiếp theo */}
      <div className={`${cardCls} parent__block--13`}>
        <div className="parent__layout--14 admin-flex-row">
          <span className="parent__text--35 admin-flex-row">
            <Sparkles className="parent__sparkles" /> Tiến độ cấp {s.level || 1}
          </span>
          <span className="parent__text--36">
            {formatNumberVN((s.xpIntoLevel || 0))}/{formatNumberVN((s.xpPerLevel || 0))} XP
          </span>
        </div>
        <div className="parent__panel--5 admin-bg-surface admin-pill">
          <div className="parent__panel--6 admin-gradient-surface admin-bg-surface admin-pill" style={{ width: `${xpPct}%` }} />
        </div>
        <p className="parent__text--37">
          {xpLeft > 0
            ? `Còn ${formatNumberVN(xpLeft)} XP nữa là lên cấp ${(s.level || 1) + 1}.`
            : "Sắp lên cấp rồi!"}
        </p>
      </div>

      {/* An toàn: người con đã chặn (chỉ xem — bỏ chặn là thao tác của con) */}
      <SectionTitle icon={<Ban className="parent__section-title--6" />}>Người con đã chặn</SectionTitle>
      {blocked === null && !blockedError && (
        <p className="parent__text--33">Đang tải...</p>
      )}
      {blockedError && (
        <div className="parent__layout--15 admin-border-danger admin-flex-row admin-bg-surface admin-accent-surface">
          <span>{blockedError}</span>
          <Button type="button" onClick={loadBlocked} className="parent__button--18">Thử lại</Button>
        </div>
      )}
      {blocked && blocked.length === 0 && (
        <p className="parent__text--33">Con chưa chặn ai.</p>
      )}
      {blocked && blocked.length > 0 && (
        <div className="parent__grid--7">
          {blocked.map((b) => (
            <div key={b.user.id} className={`parent__layout--16 admin-flex-row ${cardCls}`}>
              <div className="parent__layout--17 admin-flex-row admin-white-text admin-bg-surface admin-pill">
                {(b.user.name || "?").charAt(0).toUpperCase()}
              </div>
              <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                <p className="parent__text--38">{b.user.name}</p>
                <p className="parent__text--39">@{b.user.username}</p>
              </div>
              {b.since && <span className="parent__text--40">{fmtDate(b.since)}</span>}
            </div>
          ))}
        </div>
      )}

      {report.perGame?.length > 0 && (
        <>
          <SectionTitle icon={<Gamepad2 className="parent__section-title--6" />}>Game chơi nhiều nhất</SectionTitle>
          <div className="parent__grid--7">
            {report.perGame.map((g) => (
              <div key={g.gameId} className={`parent__layout--16 admin-flex-row ${cardCls}`}>
                <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                  <p className="parent__text--38">{g.gameName}</p>
                  <p className="parent__text--41">{g.gamesPlayed} lượt chơi · {g.experience} XP trong game</p>
                </div>
                {g.lastPlayedAt && <span className="parent__text--40">{fmtDate(g.lastPlayedAt)}</span>}
              </div>
            ))}
          </div>
        </>
      )}

      {report.recentResults?.length > 0 && (
        <>
          <SectionTitle icon={<History className="parent__section-title--6" />}>Hoạt động gần đây</SectionTitle>
          <div className="parent__grid--7">
            {report.recentResults.map((r) => (
              <div key={r.id} className={`parent__layout--16 admin-flex-row ${cardCls}`}>
                <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                  <p className="parent__text--38">{r.gameName || "Hoạt động học tập"}</p>
                  <p className="parent__text--41">
                    {r.totalQuestions ? `Đúng ${r.correctAnswers}/${r.totalQuestions} câu · ` : ""}
                    {r.accuracy != null ? `Chính xác ${r.accuracy}% · ` : ""}
                    +{r.xpGained} XP
                  </p>
                </div>
                <span className="parent__text--40">{fmtDate(r.createdAt)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {report.recentSubmissions?.length > 0 && (
        <>
          <SectionTitle icon={<ClipboardList className="parent__section-title--6" />}>Bài tập / bài kiểm tra gần đây</SectionTitle>
          <div className="parent__grid--7">
            {report.recentSubmissions.map((sub) => (
              <div key={sub.id} className={`parent__layout--16 admin-flex-row ${cardCls}`}>
                <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                  <p className="parent__text--38">{sub.assignmentTitle}</p>
                  <p className="parent__text--41">Đúng {sub.correctCount}/{sub.totalQuestions} câu · {fmtDate(sub.submittedAt)}</p>
                </div>
                <span className={`parent__text--42 admin-pill ${sub.score >= 50 ? "parent__text--43 admin-bg-surface admin-accent-surface" : "parent__text--44 admin-bg-surface admin-accent-surface"}`}>
                  {sub.score} điểm
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {!report.perGame?.length && !report.recentResults?.length && !report.recentSubmissions?.length && (
        <EmptyState
          icon={<BarChart3 className="parent__empty-state--2" />}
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
        icon={<Gamepad2 className="parent__section-title--6" />}
        sub="Game offline chơi thư giãn, không cần mạng — phụ huynh chơi tự do. Game học tập chỉ vào được khi bé mời chơi cùng bằng mã game."
      >
        Game offline — chơi thư giãn
      </SectionTitle>

      {!canPlay && (
        <p className="parent__badge--6 admin-flex-row admin-bg-surface admin-accent-surface">
          <Lock className="parent__lock" />
          Tài khoản phụ huynh hiện chưa được cấp quyền “Chơi game offline” nên các game dưới đây đang khoá. Bố/mẹ vẫn xem được báo cáo học tập của con bình thường.
        </p>
      )}

      <div className="parent__grid--8">
        {OFFLINE_GAME_MANIFEST.filter((g) => !g.parentHidden).map((g) => {
          const thumb = thumbnailForGame(g);
          return (
            <div key={g.id} className={`${cardCls} parent__layout--18 admin-flex-row`}>
              <div className="parent__layout--19 admin-flex-row admin-bg-surface">
                {thumb ? (
                  <img src={thumb} alt={g.name} className="parent__image" loading="lazy" />
                ) : (
                  <div className={`parent__panel--7 admin-gradient-surface admin-bg-surface ${g.grad || "parent__block--15"} parent__layout--20 admin-flex-row`} aria-hidden>
                    {g.icon || "🎮"}
                  </div>
                )}
              </div>
              <div className="parent__layout--21 admin-flex-row admin-flex-grow">
                <div className="parent__layout--22 admin-flex-row">
                  <p className="parent__text--45">{g.name}</p>
                  <span className="parent__badge--7 admin-bg-surface admin-pill">
                    Offline
                  </span>
                </div>
                <p className="parent__text--46">
                  {g.tag || "Thư giãn"}{g.id === "fieldrunner" ? " · 💰 Dùng xu tài khoản" : ""}
                </p>
                <Button
                  type="button"
                  disabled={!canPlay}
                  onClick={() => navigate(`/offline/${g.id}`)}
                  className={`${btnPrimarySm} parent__button--19`}
                >
                  {canPlay ? (
                    <><Gamepad2 className="parent__gamepad2--2" /> Chơi ngay</>
                  ) : (
                    <><Lock className="parent__lock--2" /> Đang khoá</>
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="parent__layout--23 admin-flex-row admin-bg-surface">
        <Lock className="parent__lock--3" />
        <p className="parent__text--47 admin-flex-grow">
          <b>Game học tập</b> không mở tự do cho phụ huynh — khi bé muốn chơi cùng, bé sẽ đưa <b>mã game</b>, bố/mẹ nhập mã tại đây để vào chơi chung.
        </p>
        <Button type="button" onClick={() => setCodeOpen(true)} className={btnPrimary}>
          <Ticket className="parent__ticket" /> Nhập mã game từ bé
        </Button>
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
      <div className={embedded ? "parent__block--16" : "parent__block--8"}>
        <ConfirmModal {...confirmProps} />
        <ChildReport report={report} onBack={() => setReport(null)} showToast={showToast} />
      </div>
    );
  }

  return (
    <div className={embedded ? "parent__block--16" : "parent__block--8"}>
      <ConfirmModal {...confirmProps} />

      {/* Hero chào phụ huynh — nhận diện riêng, khác hẳn trang của bé.
          Trong trang phụ huynh style admin (embedded) thì ẩn hero: khung
          admin đã có thanh trên + sidebar, mục này chỉ còn quản lí con. */}
      {!embedded && (
      <div className="parent__panel--8 admin-relative admin-white-text admin-bg-surface">
        <div className="parent__panel--9 admin-bg-surface admin-pill" />
        
        <div className="parent__layout--24 admin-flex-row admin-relative">
          <div className="parent__block--17 admin-flex-grow">
            <h1 className="parent__title--3">
              Xin chào{user?.name ? `, ${user.name}` : ""}!
            </h1>
            <p className="parent__text--48">
              Theo dõi việc học của con, duyệt kết bạn để giữ an toàn cho bé, và chơi game offline thư giãn cùng bé.
            </p>
          </div>
          <div className="parent__layout--25 admin-flex-row">
            <div className="parent__panel--10 admin-bg-surface">
              <p className="parent__text--49">{children.length}</p>
              <p className="parent__text--50">Con đã liên kết</p>
            </div>
            <Button
              type="button"
              onClick={onLogout}
              className="parent__button--20 admin-bg-surface admin-pill"
            >
              <LogOut className="parent__log-out" /> Đăng xuất
            </Button>
          </div>
        </div>
      </div>
      )}

      {/* Banner trang phụ huynh do admin tự đổi ở trang Cài đặt (nội dung
          riêng cho phụ huynh, tách khỏi banner trang chủ học sinh) — tự
          ẩn khi admin tắt/chưa cấu hình; bản embedded quản lí không hiện. */}
      {!embedded && <SiteBanner variant="parent" className="parent__site-banner" />}

      <form onSubmit={handleLink} className={`${cardCls} parent__form--3`}>
        <label className="parent__label--4 admin-flex-row">
          <Link2 className="parent__link2--2" /> Liên kết với con bằng mã
        </label>
        <div className="parent__layout--26 admin-flex-row">
          <Input variant="plain" eventChange
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 14))}
            placeholder="Mã QR hoặc mã 6 số con đưa"
            className={`${inputCls} parent__field--4`}
          />
          <Button type="submit" disabled={linkBusy || code.replace(/-/g, "").length < 6} className={btnPrimary}>
            {linkBusy ? "Đang gắn..." : "Liên kết"}
          </Button>
        </div>
        <p className="parent__text--51">Quét mã QR con/giáo viên đưa là nhanh nhất. Không quét được thì nhập mã chữ trên QR, hoặc mã 6 số cũ của con.</p>
        {linkError && <p className="parent__badge--8 admin-border-danger admin-bg-surface admin-accent-surface">{linkError}</p>}
      </form>

      {loading && <div className="parent__layout--27 admin-flex-row"><Loader label="Đang tải..." /></div>}
      {!loading && error && <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={loadChildren} />}
      {reportLoading && <div className="parent__layout--28 admin-flex-row"><Loader label="Đang tải báo cáo..." /></div>}

      {!loading && !error && children.length === 0 && (
        <EmptyState
          icon={<Users className="parent__empty-state--2" />}
          title="Chưa liên kết với con nào"
          subtitle="Nhập mã liên kết của con ở trên để bắt đầu xem báo cáo."
        />
      )}

      {!loading && children.length > 0 && (
        <>
          <SectionTitle icon={<GraduationCap className="parent__section-title--6" />}>Con của bạn · {children.length}</SectionTitle>
          <div className="parent__grid--9">
            {children.map((child) => {
              const ctl = friendCtl[child.id] || {};
              const pending = ctl.pending || [];
              return (
                <div key={child.id} className={`${cardCls} parent__block--18`}>
                  <div className="parent__layout--29 admin-flex-row">
                    <div className="parent__layout--30 admin-flex-row admin-bg-surface admin-pill">
                      {(child.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <Button onClick={() => openReport(child)} className="parent__button--21 admin-flex-grow admin-min-width-zero">
                      <p className="parent__text--52">{child.name}</p>
                      <p className="parent__text--39">
                        @{child.username}{childClassLabel(child) ? ` · ${childClassLabel(child)}` : ""} 
                      </p>
                      <span className="parent__text--53"><BarChart3 className="parent__bar-chart3--2" /> Xem báo cáo</span>
                    </Button>
                    <Button onClick={() => handleUnlink(child)} className={btnGhostSm}>Gỡ</Button>
                  </div>

                  {/* Duyệt kết bạn: công tắc theo từng con, mặc định tắt */}
                  <div className="parent__panel--11">
                    <div className="parent__layout--29 admin-flex-row">
                      <ShieldCheck className={`parent__shield-check--2 ${child.friendApprovalRequired ? "parent__shield-check--3" : "parent__shield-check--4"}`} />
                      <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                        <p className="parent__text--54">Duyệt kết bạn</p>
                        <p className="parent__text--41">
                          {child.friendApprovalRequired
                            ? "Lời mời kết bạn của con (gửi đi và nhận về) phải chờ bạn duyệt."
                            : "Con tự kết bạn như bình thường."}
                        </p>
                      </div>
                      <Button
                        type="button"
                        role="switch"
                        aria-checked={!!child.friendApprovalRequired}
                        aria-label={`Duyệt kết bạn cho ${child.name}`}
                        onClick={() => toggleApproval(child)}
                        disabled={!!ctl.busyToggle}
                        className={`parent__button--22 admin-relative admin-pill ${child.friendApprovalRequired ? "parent__button--23 admin-bg-surface" : "parent__button--24 admin-bg-surface"}`}
                      >
                        <span className={`parent__badge--9 admin-flat-shadow admin-bg-surface admin-pill ${child.friendApprovalRequired ? "parent__text--55" : "parent__text--56"}`} />
                      </Button>
                    </div>

                    {pending.length > 0 && (
                      <div className="parent__block--19">
                        <p className="parent__text--57">
                          Lời mời đang chờ duyệt · {pending.length}
                        </p>
                        {pending.map((req) => (
                          <div key={req.id} className="parent__layout--31 admin-flex-row admin-bg-surface">
                            <div className="parent__layout--32 admin-flex-row admin-white-text admin-bg-surface admin-pill">
                              {(req.user?.name || "?").charAt(0).toUpperCase()}
                            </div>
                            <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                              <p className="parent__text--58">{req.user?.name}</p>
                              <p className="parent__text--59">
                                {req.direction === "outgoing"
                                  ? `Con muốn kết bạn với bạn này · @${req.user?.username}`
                                  : `Bạn này muốn kết bạn với con · @${req.user?.username}`}
                              </p>
                            </div>
                            <Button
                              onClick={() => decideRequest(child, req, true)}
                              disabled={ctl.busyReq === req.id}
                              className={btnPrimarySm}
                            >
                              <Check className="parent__check--3" /> Duyệt
                            </Button>
                            <Button
                              onClick={() => decideRequest(child, req, false)}
                              disabled={ctl.busyReq === req.id}
                              className={btnGhostSm}
                              aria-label="Từ chối lời mời"
                            >
                              <X className="parent__x" /> Từ chối
                            </Button>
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
          <p className="parent__text--60 admin-flex-row">
            <BookOpen className="parent__book-open" />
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
  // Mã QR có hạn (mục 9): tạo mới hiện QR ngay, danh sách mã cũ chỉ còn
  // trạng thái để thu hồi; mã 6 số cũ phía dưới vẫn dùng được.
  const [qrCreated, setQrCreated] = useState(null);
  const [qrCodes, setQrCodes] = useState([]);
  const [qrBusy, setQrBusy] = useState(false);
  const [qrError, setQrError] = useState("");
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

  const loadQrCodes = useCallback(async () => {
    try {
      const list = await classAccessApi.listCodes();
      setQrCodes(Array.isArray(list) ? list : []);
    } catch { /* danh sách mã là phụ trợ, lỗi không chặn trang */ }
  }, []);
  useEffect(() => { loadQrCodes(); }, [loadQrCodes]);

  async function createQrCode() {
    setQrBusy(true);
    setQrError("");
    try {
      const result = await classAccessApi.createCode({ kind: "parent", expiresInHours: 72, maxUses: 2 });
      setQrCreated(result);
      await loadQrCodes();
    } catch (e) {
      setQrError(e.message || "Tạo mã QR thất bại.");
    } finally {
      setQrBusy(false);
    }
  }

  function revokeQrCode(id) {
    askConfirm({
      title: "Thu hồi mã QR",
      message: "Mã QR này sẽ không dùng được nữa ngay lập tức. Phụ huynh đã liên kết rồi không bị ảnh hưởng.",
      confirmLabel: "Thu hồi",
      danger: true,
      onConfirm: async () => {
        try {
          await classAccessApi.revokeCodes([id]);
          if (qrCreated?.id === id) setQrCreated(null);
          await loadQrCodes();
        } catch (e) {
          setQrError(e.message || "Thu hồi mã thất bại.");
        }
      },
    });
  }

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
    <div className="parent__block--20">
      <ConfirmModal {...confirmProps} />
      <h1 className="parent__title--4">Phụ huynh của em</h1>
      <p className="parent__text--61">
        Đưa MÃ LIÊN KẾT này cho bố/mẹ để bố/mẹ xem được báo cáo học tập của em.
      </p>

      {loading && <div className="parent__layout--27 admin-flex-row"><Loader label="Đang tải..." /></div>}
      {!loading && error && <ErrorState title="Có lỗi xảy ra" subtitle={error} onRetry={load} />}

      {!loading && (
        <>
          <div className={`${cardCls} parent__text--62`}>
            <p className="parent__text--63 admin-flex-row">
              <KeyRound className="parent__key-round--2" /> Mã liên kết của em
            </p>
            {code ? (
              <p className="parent__text--64">{code}</p>
            ) : (
              <p className="parent__text--65">Em chưa có mã liên kết.</p>
            )}
            <Button variant="primary" onClick={handleGenerateClick} disabled={busy}>
              {busy ? "Đang tạo..." : code ? "Tạo mã mới" : "Tạo mã liên kết"}
            </Button>
          </div>

          <div className={`${cardCls} parent__text--62`}>
            <p className="parent__text--63 admin-flex-row">
              <KeyRound className="parent__key-round--2" /> Mã QR cho bố/mẹ (có hạn 3 ngày, 2 lượt dùng)
            </p>
            {qrCreated ? (
              <>
                <QrCodeImage value={joinCodeUrl(qrCreated.code)} size={200} alt="Mã QR liên kết phụ huynh" />
                <p className="parent__text--64">{qrCreated.code}</p>
                <p className="parent__text--65">
                  Bố/mẹ quét QR là tới trang liên kết. Hết hạn {fmtDate(qrCreated.expiresAt)}.
                </p>
              </>
            ) : (
              <p className="parent__text--65">
                Tạo mã QR để bố/mẹ quét liên kết nhanh hơn gõ mã 6 số. Mã tự hết hạn sau 3 ngày.
              </p>
            )}
            {qrError && <p className="parent__badge--8 admin-border-danger admin-bg-surface admin-accent-surface">{qrError}</p>}
            <Button variant="primary" onClick={createQrCode} disabled={qrBusy}>
              {qrBusy ? "Đang tạo..." : qrCreated ? "Tạo mã QR mới" : "Tạo mã QR"}
            </Button>
            {qrCodes.filter((c) => c.status === "active").length > 0 && (
              <div className="parent__block--21">
                {qrCodes.filter((c) => c.status === "active").map((c) => (
                  <div key={c.id} className={`parent__layout--33 admin-flex-row ${cardCls}`}>
                    <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                      <p className="parent__text--38">Mã {c.codeHint}</p>
                      <p className="parent__text--39">
                        Đã dùng {c.usedCount}/{c.maxUses} lượt · hết hạn {fmtDate(c.expiresAt)}
                      </p>
                    </div>
                    <Button onClick={() => revokeQrCode(c.id)} className={btnGhostSm}>Thu hồi</Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <SectionTitle icon={<Users className="parent__section-title--6" />}>Phụ huynh đã liên kết · {parents.length}</SectionTitle>
          {parents.length === 0 ? (
            <EmptyState
              icon={<Users className="parent__empty-state--2" />}
              title="Chưa có phụ huynh nào liên kết"
              subtitle="Khi bố/mẹ nhập mã của em, tên sẽ hiện ở đây."
            />
          ) : (
            <div className="parent__block--21">
              {parents.map((p) => (
                <div key={p.id} className={`parent__layout--33 admin-flex-row ${cardCls}`}>
                  <div className="parent__layout--34 admin-flex-row admin-bg-surface admin-pill">
                    {(p.name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="parent__block--14 admin-flex-grow admin-min-width-zero">
                    <p className="parent__text--38">{p.name}</p>
                    <p className="parent__text--39">@{p.username}</p>
                  </div>
                  <Button onClick={() => handleUnlinkParent(p)} className={btnGhostSm}>Gỡ</Button>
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
    <div className="parent__text--66">
      <div className="parent__layout--35 admin-flex-row"><Users className="parent__users" /></div>
      <h2 className="parent__section-title--7">Trang dành cho phụ huynh và học sinh</h2>
      <p className="parent__text--67">
        Giáo viên có thể tạo mã liên kết hộ học sinh trong lớp qua API khi cần. Phụ huynh đăng ký tài khoản riêng rồi nhập mã của con để xem báo cáo.
      </p>
      <Button variant="primary" onClick={() => navigate("/")}>← Về trang chủ</Button>
    </div>
  );
}
import { useState } from "react";
import { Award, BookOpen, Check, Coins, Compass, Crown, Flame, GraduationCap, Medal, Printer, Sparkles, Star, Target, Trophy, X } from "lucide-react";
const ACHIEVEMENT_ICONS = { "🌟": Sparkles, "⭐": Star, "🎓": GraduationCap, "🧭": Compass, "🔮": Sparkles, "🏆": Trophy, "👑": Crown, "🔥": Flame, "🎯": Target, "📚": BookOpen, "🏅": Medal };
function AchievementIcon({ icon, className = "w-7 h-7" }) { const Icon = ACHIEVEMENT_ICONS[icon] || Medal; return <Icon className={className} aria-hidden />; }
import useAchievements from "../../hooks/useAchievements.js";
import { PrimaryButton, Loader, ErrorState, Modal } from "../../components/ui";
import StudentPageHeader, { StudentPageLayout } from "../../components/student/StudentPageHeader.jsx";

export default function AchievementsPage({ userAuth, onBack, embedded = false }) {
  const { items, error, reload } = useAchievements(userAuth);
  const [filter, setFilter] = useState("all"); // all | unlocked | locked
  const [certificate, setCertificate] = useState(null); // thành tựu đang xem giấy khen

  if (!userAuth?.user) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="text-center anim-pop">
          <div className="mb-4 flex justify-center text-amber-500"><Trophy className="w-14 h-14" /></div>
          <h2 className="font-display text-xl text-ink mb-2">Chưa đăng nhập</h2>
          <p className="text-sm text-[#8A7C63] mb-4">Bạn cần đăng nhập để xem thành tựu</p>
          <PrimaryButton onClick={onBack}>← Về trang chủ</PrimaryButton>
        </div>
      </div>
    );
  }

  const unlockedCount = items ? items.filter((a) => a.unlocked).length : 0;

  return (
    <StudentPageLayout embedded={embedded} widthClass="max-w-6xl">
      {!embedded && <StudentPageHeader title="Kho báu thành tựu" subtitle="Xem thành tựu bé đã đạt được" onBack={onBack} />}
      {items !== null && !error && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-700">
            <Trophy className="inline w-3.5 h-3.5 -mt-0.5" /> Đã đạt {unlockedCount}/{items.length}
          </span>
          {[
            { key: "all", label: "Tất cả" },
            { key: "unlocked", label: "Đã đạt" },
            { key: "locked", label: "Chưa đạt" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${filter === f.key ? "bg-amber-500 text-white shadow" : "bg-white text-ink/60 border border-ink/10 hover:border-amber-300"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {items === null ? (
        <div className="flex justify-center py-10"><Loader label="Đang tải thành tựu..." /></div>
      ) : error ? (
        <ErrorState title="Không tải được thành tựu" subtitle={error} onRetry={reload} />
      ) : (
        <>
          {unlockedCount > 0 && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1.5">
                <span>Tiến trình chung</span>
                <span>{Math.round((unlockedCount / items.length) * 100)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                  style={{ width: `${(unlockedCount / items.length) * 100}%` }}
                />
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {items.filter((a) => filter === "all" || (filter === "unlocked") === !!a.unlocked).map((a) => (
              <div
                key={a.id}
                className={`nb-card p-4 flex items-start gap-3 ${a.unlocked ? "" : "opacity-90"}`}
              >
                <span
                  className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center text-2xl shadow-sm ${
                    a.unlocked
                      ? "bg-gradient-to-br from-amber-300 to-orange-400"
                      : "bg-slate-100 grayscale"
                  }`}
                >
                  <AchievementIcon icon={a.icon} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-ink text-sm">{a.title}</p>
                    {a.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 rounded-full px-2 py-0.5 whitespace-nowrap">
                        <Check className="w-3 h-3" /> Đã đạt
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 whitespace-nowrap">
                        <Coins className="w-3 h-3" /> +{a.reward}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8A7C63] mt-0.5">{a.desc}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          a.unlocked
                            ? "bg-gradient-to-r from-amber-400 to-orange-500"
                            : "bg-gradient-to-r from-emerald-400 to-green-500"
                        }`}
                        style={{ width: `${Math.round((a.progress / a.target) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">
                      {a.progress.toLocaleString()}/{a.target.toLocaleString()}
                    </span>
                  </div>
                  {a.unlocked && (
                    <button
                      onClick={() => setCertificate(a)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow active:scale-95 transition"
                    >
                      <Award className="w-3.5 h-3.5" /> Xem giấy khen
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#8A7C63] mt-4 text-center">
            Tiến trình tính từ dữ liệu thật: xu, XP, số trò chơi đã chơi và nhiệm vụ đã hoàn thành.
          </p>
        </>
      )}

      {certificate && (
        <Modal onClose={() => setCertificate(null)} wide contentStyle={{ maxWidth: "880px" }}>
          <div className="certificate-print">
            <CertificateSheet
              studentName={userAuth.user.name || userAuth.user.username || "Bé ngoan"}
              achievement={certificate}
            />
          </div>
          <div className="mt-4 flex justify-center gap-2 print:hidden">
            {/* <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-extrabold text-white shadow active:scale-95 transition"
            >
              <Printer className="w-4 h-4" /> In giấy khen
            </button> */}
            <button
              onClick={() => setCertificate(null)}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 px-4 py-2.5 text-sm font-bold text-ink/60 hover:text-ink"
            >
              <X className="w-4 h-4" /> Đóng
            </button>
          </div>
        </Modal>
      )}
    </StudentPageLayout>
  );
}

/** Tờ giấy khen trang trí bằng CSS — phần duy nhất được in (xem index.css). */
function CertificateSheet({ studentName, achievement }) {
  const today = new Date().toLocaleDateString("vi-VN", {
    day: "numeric", month: "long", year: "numeric",
  });
  return (
    <div
      className="certificate-sheet relative overflow-hidden rounded-2xl px-6 py-8 text-center sm:px-10"
      style={{
        background: "linear-gradient(160deg, #fffbeb 0%, #fef3c7 55%, #fde68a 100%)",
        border: "6px double #d97706",
        color: "#78350f",
      }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-2 rounded-xl border-2 border-dashed border-amber-400/70" />
      <div aria-hidden className="absolute -left-6 -top-6 h-24 w-24 rounded-full bg-amber-300/40" />
      <div aria-hidden className="absolute -bottom-8 -right-8 h-28 w-28 rounded-full bg-orange-300/40" />
      <div className="relative">
        <div className="certificate-icon flex justify-center text-amber-600" aria-hidden><AchievementIcon icon={achievement.icon} className="w-14 h-14" /></div>
        <p className="mt-2 text-[11px] font-extrabold uppercase tracking-[0.3em] text-amber-600">
          EduPlay · Lớp Học Vui
        </p>
        <h2 className="certificate-title font-display mt-1 text-3xl font-extrabold uppercase tracking-wide text-amber-700 sm:text-4xl">
          Giấy khen
        </h2>
        <p className="mt-3 text-sm">Trao tặng bé</p>
        <p className="certificate-name font-display mt-1 text-2xl font-extrabold text-orange-700 sm:text-3xl">
          {studentName}
        </p>
        <p className="certificate-desc mx-auto mt-3 max-w-md text-sm leading-relaxed">
          Đã xuất sắc đạt thành tựu{" "}
          <strong className="text-amber-800">“{achievement.title}”</strong>
          {achievement.desc ? <> — {achievement.desc}</> : null}
        </p>
        <div className="certificate-footer mt-5 flex items-end justify-between text-xs">
          <span className="text-left">
            Ngày {today}
            <span className="mt-6 block border-t border-amber-500/60 pt-1 font-bold">EduPlay</span>
          </span>
          <span aria-hidden className="grid h-16 w-16 rotate-[-8deg] place-items-center rounded-full border-4 border-double border-red-400 text-[10px] font-extrabold uppercase text-red-500">
            Đã đạt
          </span>
          <span className="text-right">
            <span className="inline-flex gap-1 text-amber-500"><Star className="w-4 h-4 fill-current" /><Star className="w-4 h-4 fill-current" /><Star className="w-4 h-4 fill-current" /></span>
            <span className="mt-6 block border-t border-amber-500/60 pt-1 font-bold">Thầy cô &amp; gia đình</span>
          </span>
        </div>
      </div>
    </div>
  );
}

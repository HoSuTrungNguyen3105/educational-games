// SIDEBAR TRÁI của trang Bé (/kid-dashboard) — chỉ hiện trên desktop
// (≥1024px, khớp breakpoint ẩn/hiện của BottomNav nên hai thanh không
// bao giờ xuất hiện cùng lúc).
//
// Cấu trúc: thẻ danh tính bé (avatar + tên + lớp + số dư 🪙 ⭐) → nhóm
// panel (Hôm nay + các mục lấy từ trang Hồ sơ) → nhóm Khám phá nhanh
// (mở trang đích ngay trong khung, sidebar không biến mất) → Đăng xuất.
// Toàn bộ danh sách lấy từ kidNav.js để sidebar và hàng chip mobile
// không lệch nhau.
import { IconLogout } from "../../../components/ui/index.js";
import { PANELS, SHORTCUTS, SHORTCUT_ICONS, exploreId } from "../kid/kidNav.js";
import { LevelBadge } from "./ProfileSections.jsx";
import DressUpAvatar from "../../../components/avatar/DressUpAvatar.jsx";
import { outfitName } from "../../../lib/dressUpAvatar.js";

const GROUP_LABEL = "text-[11px] font-extrabold uppercase tracking-wide text-ink/35 px-2.5 mb-1";

export default function KidSidebar({ vm, kid, activeId, onSelect, onExplore, onLogout }) {
  const { user, lv, coins, stars } = vm;
  const className = vm.className || (kid?.grade ? `Lớp ${kid.grade}` : "");

  return (
    <aside
      className="hidden lg:flex sticky top-4 h-fit w-[248px] shrink-0 flex-col gap-4 rounded-3xl p-4 shadow-lg"
      style={{ background: "var(--card)", border: "1px solid var(--line)" }}
      aria-label="Điều hướng trang bé"
    >
      {/* ── Danh tính bé ── */}
      <div className="flex flex-col items-center text-center">
        {/* Avatar sidebar: vòng tròn TO ở giữa, cắt đúng TÂM MẶT của
          * nhân vật (Nguyên chốt 2026-12-09: bản trước mặt bị lệch hẳn
          * xuống góc phải-dưới). Sân khấu SVG của bé là 512×700 và MỌI
          * thân người đều có mắt tại (224/288, 210) — đã đo đủ 40 thân —
          * nên tâm mặt là (256, 210): vẽ sân khấu ở size 320 (tỉ lệ
          * 0.625) rồi đặt tuyệt đối sao cho tâm mặt trùng tâm vòng tròn
          * 136px: left = 68 − 256×0.625 = −92, top = 68 − 210×0.625 ≈
          * −63. Sprite Bản 3 giữ khung đã kiểm chứng (size 184, canh
          * giữa tuyệt đối left −24, top −4). */}
        <div className="relative shrink-0">
          <div
            className="relative overflow-hidden rounded-full"
            style={{ width: 136, height: 136, border: "3px solid var(--accent)", background: "var(--stage, var(--bg))" }}
          >
            {vm.outfit.avatar.value?.pixelCharacter ? (
              <div className="absolute" style={{ left: -24, top: -4 }}>
                <DressUpAvatar
                  kind="avatar"
                  state={vm.outfit.avatar.value}
                  size={184}
                  label={`Avatar ${outfitName("avatar", vm.outfit.avatar.value)}`}
                />
              </div>
            ) : (
              <div className="absolute" style={{ left: -92, top: -63 }}>
                <DressUpAvatar
                  kind="avatar"
                  state={vm.outfit.avatar.value}
                  size={320}
                  label={`Avatar ${outfitName("avatar", vm.outfit.avatar.value)}`}
                />
              </div>
            )}
          </div>
          <LevelBadge lv={lv} />
        </div>
        <h2 className="mt-2 font-display text-base text-ink truncate max-w-full">
          {user.name || "Bé yêu"}
        </h2>
        <p className="text-[11px] text-ink/50 truncate max-w-full">
          {className}
          {kid?.gender ? ` • ${kid.gender === "female" ? "Bé gái" : "Bé trai"}` : ""}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-600 border border-amber-200">
            🪙 {coins.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-600 border border-sky-200">
            ⭐ {stars.toLocaleString()}
          </span>
        </div>
        {/* Thanh cấp độ — dùng chung LevelBar với trang Hồ sơ */}
        <div className="mt-2 w-full text-left">
          <LevelBarInline lv={lv} />
        </div>
      </div>

      {/* ── Panel trong trang ── */}
      <nav className="flex flex-col gap-0.5" aria-label="Khu vực trong trang">
        <p className={GROUP_LABEL}>Của bé</p>
        {PANELS.map(({ id, label, Icon }) => {
          const active = id === activeId;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-current={active ? "page" : undefined}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold transition"
              style={active
                ? { background: "var(--accent-bg)", color: "var(--accent)" }
                : { color: "var(--ink, #1d2b52)" }}
            >
              <Icon className="w-5 h-5 shrink-0" style={{ color: active ? "var(--accent)" : "var(--ink, #1d2b52)" }} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Khám phá nhanh: mở trang đích NGAY trong khung trang Bé
          (sidebar trái vẫn hiện) thay vì điều hướng ra route riêng. ── */}
      <nav className="flex flex-col gap-0.5" aria-label="Lối tắt">
        <p className={GROUP_LABEL}>Khám phá nhanh</p>
        {SHORTCUTS.map(({ key, label }) => {
          const Icon = SHORTCUT_ICONS[key];
          // Thiếu icon cho một lối tắt thì BỎ QUA lối tắt đó — đừng để
          // <Icon> undefined làm sập cả trang (đã dính thật 2026-11-29:
          // một dòng SHORTCUTS thừa key "home" không có icon khiến
          // /profile văng màn hình lỗi cho mọi tài khoản).
          if (!Icon) return null;
          const active = activeId === exploreId(key);
          return (
            <button
              key={key}
              onClick={() => onExplore?.(key)}
              aria-current={active ? "page" : undefined}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold transition hover:bg-ink/5"
              style={active
                ? { background: "var(--accent-bg)", color: "var(--accent)" }
                : { color: "var(--ink, #1d2b52)", opacity: 0.85 }}
            >
              <Icon className="w-5 h-5 shrink-0" style={{ color: active ? "var(--accent)" : "var(--ink, #1d2b52)", opacity: active ? 1 : 0.45 }} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Đăng xuất — cuối sidebar ── */}
      <button
        onClick={onLogout}
        className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-red-500 transition hover:bg-red-50"
        style={{ borderTop: "1px solid var(--line)" }}
      >
        <IconLogout className="w-5 h-5 shrink-0" />
        <span className="truncate">Đăng xuất</span>
      </button>
    </aside>
  );
}

/** Thanh cấp độ tí hon cho sidebar — cùng dữ liệu LevelBar của ProfileSections. */
function LevelBarInline({ lv }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-bold shrink-0" style={{ color: "var(--accent)" }}>
        Lv{lv.level}
      </span>
      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--bg)" }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: lv.percent + "%", background: "var(--accent)" }}
        />
      </div>
    </div>
  );
}

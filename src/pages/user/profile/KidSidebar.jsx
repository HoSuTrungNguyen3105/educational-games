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
import PixelSprite from "../../../components/avatar/PixelSprite.jsx";
import { PIXEL_FACE_X, PIXEL_FACE_Y } from "../../../lib/pixelCharacters.js";
import { outfitName } from "../../../lib/dressUpAvatar.js";

const GROUP_LABEL = "text-[11px] font-extrabold uppercase tracking-wide text-ink/45 px-1 mb-2";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";
/* Màu xoay vòng cho các ô Khám phá — pha với màu thẻ nên hợp cả nền sáng lẫn tối. */
const TILE_COLORS = ["#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#8b5cf6", "#ef4444"];
const tint = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, var(--card))`;

export default function KidSidebar({ vm, kid, activeId, onSelect, onExplore, onLogout }) {
  const { user, lv, coins, stars, walletLoading } = vm;
  const profileReady = vm.profileReady !== false;
  const className = vm.className || (kid?.grade ? `Lớp ${kid.grade}` : "");
  /* Nhân vật cho vòng tròn sidebar: sprite Bản 3 đã chọn, chưa chọn thì
   * Người Gốc mặc định (bé gái nếu thân đã lưu là thân nữ). */
  const avatarState = vm.outfit.avatar.value;
  const sidebarSpriteId = avatarState?.pixelCharacter
    || (String(avatarState?.body || "").includes("girl") ? "girl_v3" : "01_v3");
  /* Tâm mặt của ĐÚNG nhân vật đang chọn (bảng PIXEL_FACE_Y đo từ
   * frame thật): đầu Alien to nên tâm mặt ở giữa khung (0.50), người
   * thường khoảng 0.34–0.40 — dùng một số chung cho mọi nhân vật là
   * gốc vụ "chọn Alien thì đầu bị che nửa" Nguyên bắt lỗi 2026-12-09. */
  const sidebarFaceY = PIXEL_FACE_Y[sidebarSpriteId] ?? 0.42;
  const sidebarFaceX = PIXEL_FACE_X[sidebarSpriteId] ?? 0.5;
  /* Anos thân cao/tay dang rộng: crop 300px làm tay và tóc chạm vòng
   * tròn, nhìn như viền bị cắt. Thu riêng Anos còn 252px (1,85× vòng
   * 136px) để mặt/thân/tay nằm trọn trong khung; nhân vật khác giữ
   * nguyên crop cũ. */
  const isAnos = sidebarSpriteId === "anos_base_v3" || sidebarSpriteId === "anos_demon_v3";
  const SIDEBAR_SPRITE_W = isAnos ? 252 : 300;
  const sidebarSpriteTop = Math.round(68 - sidebarFaceY * SIDEBAR_SPRITE_W);
  const sidebarSpriteLeft = Math.round(68 - sidebarFaceX * SIDEBAR_SPRITE_W);

  return (
    <aside
      className="hidden lg:flex sticky top-4 h-fit w-[248px] shrink-0 flex-col gap-4 rounded-3xl p-4 shadow-lg"
      style={{ background: "var(--card)", border: "1px solid var(--line)" }}
      aria-label="Điều hướng trang bé"
    >
      {/* ── Danh tính bé ── */}
      <div
        className="flex shrink-0 flex-col items-center rounded-2xl px-3 pb-3 pt-4 text-center"
        style={{ background: "linear-gradient(180deg, var(--accent-bg), transparent)", border: "1px solid var(--line)" }}
      >
        {/* Avatar sidebar: vòng tròn TO ở giữa, CHỈ hiện nhân vật 2D
          * Bản 3 (sprite) — Nguyên chốt 2026-12-09: phần SVG body cũ
          * đã COMMENT lại ở dưới, không hiện ở sidebar nữa (lúc load
          * trang nó cứ hiện mặt SVG cũ, lại còn lệch tâm). Bé đã chọn
          * Bản 3 thì hiện đúng nhân vật đó; chưa chọn thì hiện Người
          * Gốc mặc định (bé gái theo thân đã lưu, còn lại bé trai).
          * Khung sprite là hình vuông 900×900, nhân vật đứng giữa
          * khung (tâm ngang 450). Phóng khung lên 220% vòng tròn
          * (300px) cho ảnh bự, đặt tuyệt đối: left 50% +
          * translateX(−50%) cho tâm ngang trùng nhau, top =
          * 68 − PIXEL_FACE_Y×300 để TÂM MẶT của đúng nhân vật đang
          * chọn rơi đúng tâm vòng tròn (mỗi nhân vật một số đo riêng
          * trong bảng PIXEL_FACE_Y — Alien 0.50 khác hẳn người
          * thường 0.34).
          * Ảnh ở đây phải TĨNH (playing=false) và bự — Nguyên chốt
          * 2026-12-09: avatar sidebar không chuyển động. */}
        <div className="relative shrink-0">
          <div
            className="relative overflow-hidden rounded-full"
            style={isAnos
              ? { width: 136, height: 136, border: "3px solid transparent", background: "transparent" }
              : { width: 136, height: 136, border: "3px solid var(--accent)", background: "var(--stage, var(--bg))" }}
          >
            {profileReady ? (
              <PixelSprite
                character={sidebarSpriteId}
                clip="idle"
                fluid
                playing={false}
                style={{ position: "absolute", width: SIDEBAR_SPRITE_W, maxWidth: "none", left: sidebarSpriteLeft, top: sidebarSpriteTop }}
                label={`Avatar ${outfitName("avatar", vm.outfit.avatar.value)}`}
              />
            ) : (
              <div aria-label="Đang tải avatar" className="absolute inset-0 animate-pulse bg-ink/10" />
            )}
            {/* SVG body cũ — COMMENT theo yêu cầu của Nguyên 2026-12-09,
              * muốn dùng lại thì bỏ comment khối này (và xoá khối sprite
              * ở trên):
            {vm.outfit.avatar.value?.pixelCharacter ? (
              <div className="absolute" style={{ left: -24, top: -4 }}>
                <DressUpAvatar kind="avatar" state={vm.outfit.avatar.value} size={184} />
              </div>
            ) : (
              <div className="absolute" style={{ left: -92, top: -63 }}>
                <DressUpAvatar kind="avatar" state={vm.outfit.avatar.value} size={320} />
              </div>
            )}
            */}
          </div>
          {profileReady && <LevelBadge lv={lv} />}
        </div>
        <h2 className="mt-3 max-w-full break-words font-display text-lg leading-tight text-ink">
          {user.name || "Bé yêu"}
        </h2>
        {profileReady ? (
          <p className="max-w-full break-words text-[11px] text-ink/50">
            {className}
            {kid?.gender ? ` • ${kid.gender === "female" ? "Bé gái" : "Bé trai"}` : ""}
          </p>
        ) : (
          <div aria-label="Đang tải lớp" className="mt-1 h-3 w-24 animate-pulse rounded bg-ink/10" />
        )}
        {/* Số dư: hai ô to, số đọc rõ */}
        <div className="mt-3 grid w-full grid-cols-2 gap-2">
          {[
            ["🪙", "Xu", coins, "#f59e0b"],
            ["⭐", "Sao", stars, "#0ea5e9"],
          ].map(([emoji, name, value, color]) => (
            <div key={name} className="min-w-0 rounded-2xl px-1 py-1.5"
              style={{ background: tint(color, 12), border: `1px solid ${tint(color, 35)}` }}>
              <p className="break-all text-sm font-extrabold text-ink">
                <span aria-hidden="true">{emoji} </span>{walletLoading ? "…" : value.toLocaleString()}
              </p>
              <p className="text-[10px] font-bold text-ink/50">{name}</p>
            </div>
          ))}
        </div>
        {/* Thanh cấp độ — dùng chung LevelBar với trang Hồ sơ */}
        <div className="mt-3 w-full text-left">
          <LevelBarInline lv={lv} loading={!profileReady} />
        </div>
      </div>

      {/* ── Panel trong trang ── */}
      <nav className="flex shrink-0 flex-col gap-1" aria-label="Khu vực trong trang">
        {PANELS.map(({ id, label, Icon }) => {
          const active = id === activeId;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-2xl p-1.5 text-left text-sm font-bold transition ${FOCUS} ${active ? "shadow-sm" : "hover:bg-ink/5"}`}
              style={active
                ? { background: "var(--accent-bg)", color: "var(--accent)" }
                : { color: "var(--ink, #1d2b52)" }}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                style={{ background: active ? "var(--accent)" : "var(--bg)", color: active ? "#fff" : "var(--ink, #1d2b52)" }}>
                <Icon className="w-5 h-5" />
              </span>
              <span className="break-words leading-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Khám phá nhanh: mở trang đích NGAY trong khung trang Bé
          (sidebar trái vẫn hiện) thay vì điều hướng ra route riêng. ── */}
      <nav className="shrink-0" aria-label="Lối tắt">
        <p className={GROUP_LABEL}>Khám phá nhanh</p>
        <div className="grid grid-cols-2 gap-2">
          {/* sidebar:false (Góc học tập) không hiện ở sidebar — thẻ lối tắt
              ở panel Hôm nay vẫn giữ, xem kidNav.js. */}
          {SHORTCUTS.filter((s) => s.sidebar !== false).map(({ key, label }, index) => {
            const Icon = SHORTCUT_ICONS[key];
            // Thiếu icon cho một lối tắt thì BỎ QUA lối tắt đó — đừng để
            // <Icon> undefined làm sập cả trang (đã dính thật 2026-11-29:
            // một dòng SHORTCUTS thừa key "home" không có icon khiến
            // /profile văng màn hình lỗi cho mọi tài khoản).
            if (!Icon) return null;
            const active = activeId === exploreId(key);
            const color = TILE_COLORS[index % TILE_COLORS.length];
            return (
              <button
                key={key}
                onClick={() => onExplore?.(key)}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-center text-xs font-bold leading-tight text-ink transition hover:-translate-y-0.5 hover:shadow-md active:scale-95 ${FOCUS}`}
                style={{ background: tint(color, active ? 24 : 10), border: `2px solid ${active ? color : "transparent"}` }}
              >
                <Icon className="w-6 h-6 shrink-0" style={{ color }} />
                <span className="line-clamp-2">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ── Đăng xuất — cuối sidebar ── */}
      <button
        onClick={onLogout}
        className={`flex shrink-0 items-center justify-center gap-2 rounded-2xl px-2.5 py-2 text-sm font-bold text-red-500 transition hover:bg-red-500/10 ${FOCUS}`}
        style={{ border: "1px solid var(--line)" }}
      >
        <IconLogout className="w-5 h-5 shrink-0" />
        <span>Đăng xuất</span>
      </button>
    </aside>
  );
}

/** Thanh cấp độ tí hon cho sidebar — cùng dữ liệu LevelBar của ProfileSections. */
function LevelBarInline({ lv, loading = false }) {
  if (loading) {
    return <div aria-label="Đang tải cấp độ" className="h-7 animate-pulse rounded-xl bg-ink/10" />;
  }
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
        <span style={{ color: "var(--accent)" }}>Cấp {lv.level}</span>
        <span className="text-ink/50">{Math.round(lv.percent)}%</span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full"
        style={{ background: "var(--bg)", border: "1px solid var(--line)" }}
        role="progressbar" aria-label={`Tiến độ cấp ${lv.level}`}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(lv.percent)}
      >
        <div className="h-full rounded-full transition-all duration-500" style={{ width: lv.percent + "%", background: "var(--accent)" }} />
      </div>
    </div>
  );
}

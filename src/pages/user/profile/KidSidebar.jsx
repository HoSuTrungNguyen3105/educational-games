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
import PixelSprite from "../../../components/avatar/PixelSprite.jsx";
import { PIXEL_FACE_X, PIXEL_FACE_Y } from "../../../lib/pixelCharacters.js";
import { outfitName } from "../../../lib/dressUpAvatar.js";

const GROUP_LABEL = "text-[11px] font-extrabold uppercase tracking-wide text-ink/35 px-2.5 mb-1";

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
      <div className="flex flex-col items-center text-center">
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
        <h2 className="mt-2 font-display text-base text-ink truncate max-w-full">
          {user.name || "Bé yêu"}
        </h2>
        {profileReady ? (
          <p className="text-[11px] text-ink/50 truncate max-w-full">
            {className}
            {kid?.gender ? ` • ${kid.gender === "female" ? "Bé gái" : "Bé trai"}` : ""}
          </p>
        ) : (
          <div aria-label="Đang tải lớp" className="mt-1 h-3 w-24 animate-pulse rounded bg-ink/10" />
        )}
        <div className="mt-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-600 border border-amber-200">
            🪙 {walletLoading ? "…" : coins.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-600 border border-sky-200">
            ⭐ {walletLoading ? "…" : stars.toLocaleString()}
          </span>
        </div>
        {/* Thanh cấp độ — dùng chung LevelBar với trang Hồ sơ */}
        <div className="mt-2 w-full text-left">
          <LevelBarInline lv={lv} loading={!profileReady} />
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
        {/* sidebar:false (Góc học tập) không hiện ở sidebar — thẻ lối tắt
            ở panel Hôm nay vẫn giữ, xem kidNav.js. */}
        {SHORTCUTS.filter((s) => s.sidebar !== false).map(({ key, label }) => {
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
function LevelBarInline({ lv, loading = false }) {
  return (
    <div className="flex items-center gap-2">
      {loading ? (
        <>
          <span aria-label="Đang tải cấp độ" className="h-3 w-8 shrink-0 animate-pulse rounded bg-ink/10" />
          <div className="h-2 flex-1 animate-pulse rounded-full bg-ink/10" />
        </>
      ) : (
        <>
          <span className="text-[11px] font-bold shrink-0" style={{ color: "var(--accent)" }}>
            Lv{lv.level}
          </span>
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--bg)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: lv.percent + "%", background: "var(--accent)" }}
            />
          </div>
        </>
      )}
    </div>
  );
}

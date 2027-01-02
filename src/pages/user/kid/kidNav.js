// Cấu hình điều hướng của trang Bé (/kid-dashboard).
//
// Tách riêng khỏi component để sidebar (desktop) và hàng chip (mobile) đọc
// đúng MỘT danh sách — không nhân bản label/icon ở hai nơi.
//
// - PANELS: các panel nằm NGAY trong trang (bấm là đổi nội dung bên phải,
//   không điều hướng, không mất trạng thái — giống kiểu tab).
// - SHORTCUTS: lối tắt ra trang riêng (Góc học tập, Khu vườn, Kho báu…).
import {
  BookOpen, BookOpenCheck, ClipboardList, Gamepad2, GraduationCap, Home, LayoutDashboard,
  PawPrint, Settings, Sprout, Trophy,
} from "lucide-react";

/** Panel "Hôm nay" — luôn là mục đầu tiên và là mặc định khi mở trang. */
export const HOME_PANEL = { id: "home", label: "Hôm nay", Icon: Home };

/** Các panel nội dung lấy từ trang Hồ sơ cũ (/profile) — dùng chung khối
 *  ProfileSections nên logic/dữ liệu không đổi, chỉ đổi khung trình bày. */
/* Nguyên 21/12/2026: sidebar thừa mục — gộp "Tổng quan" + "Avatar &
 * thú cưng" thành MỘT mục "Hồ sơ của bé" (thông tin cá nhân + ví ở trên,
 * avatar/thú cưng ngay dưới), gộp "Cài đặt của bé" + "Ứng dụng & thông
 * báo" thành MỘT mục "Cài đặt". Link cũ sec-outfit/sec-app chuyển hướng
 * qua PANEL_ALIASES nên không vỡ. */
export const PROFILE_PANELS = [
  { id: "sec-overview", label: "Hồ sơ của bé", Icon: LayoutDashboard },
  { id: "sec-class", label: "Lớp học", Icon: GraduationCap },
  { id: "sec-games", label: "Trò chơi", Icon: Gamepad2 },
  { id: "sec-settings", label: "Cài đặt", Icon: Settings },
];

/** Toàn bộ panel của trang (sidebar + hàng chip mobile dùng chung). */
export const PANELS = [HOME_PANEL, ...PROFILE_PANELS];

/** Lối tắt một chạm — Góc Học Tập, Nhiệm vụ, Khu Vườn, Kho Báu Huy Hiệu.
 *  `sidebar: false` = không hiện ở nhóm Khám phá nhanh của sidebar
 *  (Nguyên chốt 2026-12-10 bỏ Góc học tập khỏi sidebar; thẻ lối tắt ở
 *  panel Hôm nay vẫn giữ).
 *  Bảng vàng + Cửa hàng đã gỡ khỏi trang Bé (Nguyên 20/12/2026 tối):
 *  Bảng vàng gộp thành tab trong khối Bảng xếp hạng ở mục Lớp học,
 *  Cửa hàng vẫn vào được từ trang chủ (nút sao/footer). Link cũ
 *  #/profile/x-leaderboard / x-store được chuyển hướng ở KidDashboard
 *  (PANEL_ALIASES) nên không vỡ. */
export const SHORTCUTS = [
  { key: "categories", icon: "📚", label: "Góc học tập", path: "/categories", tint: "from-sky-400 to-blue-500", sidebar: false },
  { key: "tasks", icon: "🎯", label: "Nhiệm vụ", path: "/daily-tasks", tint: "from-amber-400 to-orange-500" },
  { key: "garden", icon: "🌳", label: "Khu vườn", path: "/garden", tint: "from-emerald-400 to-teal-500" },
  { key: "pet", icon: "🐾", label: "Thú cưng", path: "/pet", tint: "from-violet-400 to-purple-500" },
  { key: "achievements", icon: "🏆", label: "Kho báu", path: "/achievements", tint: "from-violet-400 to-purple-500" },
  { key: "wrong-answers", icon: "📕", label: "Sổ câu sai", path: "/wrong-answers", tint: "from-rose-400 to-red-500" },
];

/** Icon lucide cho nhóm lối tắt ở sidebar (emoji chỉ dùng cho thẻ lớn). */
export const SHORTCUT_ICONS = {
  categories: BookOpen,
  tasks: ClipboardList,
  garden: Sprout,
  pet: PawPrint,
  achievements: Trophy,
  "wrong-answers": BookOpenCheck,
};

/* ── Khám phá nhanh NHÚNG trong trang Bé ────────────────────────────────
 * Bấm lối tắt KHÔNG điều hướng ra route riêng nữa (mất sidebar trái) mà
 * mở trang đích ngay trong cột nội dung của trang Bé — sidebar + khung
 * trang giữ nguyên. Mỗi lối tắt thành một "panel mở rộng" có id dạng
 * `x-<key>` để dùng chung cơ chế chọn panel + đồng bộ đường dẫn
 * /#/profile/{panel} với các panel thường (xem KidDashboard +
 * hooks/useHashPanel). */
export const EXPLORE_PREFIX = "x-";
export const exploreId = (key) => `${EXPLORE_PREFIX}${key}`;
export const shortcutByKey = (key) => SHORTCUTS.find((s) => s.key === key) || null;
export const exploreKeyOf = (panelId) =>
  typeof panelId === "string" && panelId.startsWith(EXPLORE_PREFIX)
    ? panelId.slice(EXPLORE_PREFIX.length)
    : null;
export const isExploreId = (panelId) => {
  const key = exploreKeyOf(panelId);
  return !!key && !!shortcutByKey(key);
};

/** Mọi panel hợp lệ trên đường dẫn /#/profile/{panel}: panel thường + khám phá. */
export const PANEL_IDS = [
  ...PANELS.map((p) => p.id),
  ...SHORTCUTS.map((s) => exploreId(s.key)),
];

/** Link panel cũ đã gỡ → panel thay thế (useHashPanel đọc bảng này):
 *  Bảng vàng nay là tab trong khối xếp hạng ở mục Lớp học, Cửa hàng
 *  không còn ở trang Bé nên về panel Hôm nay. */
export const PANEL_ALIASES = {
  "x-leaderboard": "sec-class",
  "x-store": "home",
  // Gộp mục 21/12/2026: Avatar & thú cưng nằm trong Hồ sơ của bé,
  // Ứng dụng & thông báo nằm trong Cài đặt.
  "sec-outfit": "sec-overview",
  "sec-app": "sec-settings",
};

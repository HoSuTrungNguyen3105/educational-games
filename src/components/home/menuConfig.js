import {
  Bell, BookOpen, Briefcase, CalendarDays, Gamepad2, GraduationCap, Languages,
  Crown, FolderHeart, Layers, Map, MessageCircle, NotebookPen, Search, ShipWheel, Sparkles,
} from "lucide-react";
import { hasUserPermission } from "../../config/roles.js";
import { IconFile } from "../ui";

// Một danh sách điều hướng DUY NHẤT cho sheet menu (trước đây tách hai mảng
// trùng nhau gần hết: SIDEBAR_ITEMS và MORE_ITEMS). Thứ tự hiển thị do MENU_GROUPS quyết định.
const NAV_ITEMS = (userAuth) => ([
  { key: "games", icon: Gamepad2, label: "Game học tập", type: "path", path: "/categories?tab=games", show: true },
  { key: "offline", icon: Sparkles, label: "Thư giãn", type: "path", path: "/categories?tab=relax", show: true },
  { key: "rpg", icon: GraduationCap, label: "Nhập vai", type: "path", path: "/school-mission", show: true },
  { key: "reminders", icon: Bell, label: "Nhắc nhở", type: "path", path: "/reminders", show: !!userAuth?.user },
  { key: "schedule", icon: CalendarDays, label: "Lịch học", type: "path", path: "/schedule", show: !!userAuth?.user },
  { key: "chat", icon: MessageCircle, label: "Tin nhắn", type: "path", path: "/chat", show: !!userAuth?.user },
  { key: "friends", icon: Search, label: "Tìm bạn", type: "path", path: "/find-friends", show: !!userAuth?.user },
  // Mục "Phụ huynh" đã chuyển ra thanh tab header (HomeHeader) — chỉ hiện với tài khoản Phụ huynh.
  { key: "assignment", icon: IconFile, label: "Bài tập", type: "path", path: "/assignment", show: !!userAuth?.user },
  { key: "lessons", icon: BookOpen, label: "Bài học", type: "path", path: "/lessons", show: !!userAuth?.user },
  { key: "question-sets", icon: Layers, label: "Bộ đề luyện tập", type: "path", path: "/question-sets", show: !!userAuth?.user },
  { key: "learning-path", icon: Map, label: "Lộ trình học", type: "path", path: "/learning-path", show: ["student", "admin"].includes(userAuth?.user?.role) },
  { key: "portfolio", icon: FolderHeart, label: userAuth?.user?.role === "parent" ? "Portfolio của con" : "Portfolio của bé", type: "path", path: "/portfolio", show: !!userAuth?.user },
  { key: "english-b1", icon: Languages, label: "Tiếng Anh B1", type: "path", path: "/english-b1", show: true },
  { key: "spin", icon: ShipWheel, label: "Vòng quay", type: "path", path: "/spin-wheel", show: !!userAuth?.user },
  { key: "tuyen-dung", icon: Briefcase, label: "Tuyển dụng", type: "path", path: "/tuyen-dung", show: hasUserPermission(userAuth?.user, "tuyen-dung") },
  { key: "itinerary", icon: CalendarDays, label: "Lịch trình", type: "href", href: `${import.meta.env.BASE_URL}solenlichtrinh.html`, show: true },
  { key: "notes", icon: NotebookPen, label: "Ghi chú", type: "path", path: "/ghi-chu", show: true },
  // Trang giới thiệu Maou Gakuin (visualizations/maougakuin/home_mgk.html):
  // chỉ tài khoản có quyền maou_gakuin_home.view mới thấy mục này; mở qua
  // BFF proxy (cookie phiên → Bearer) để server chốt quyền khi phục vụ file,
  // thiếu quyền server trả 403 — không phục vụ tĩnh công khai.
  { key: "maou-gakuin", icon: Crown, label: "Maou Gakuin", type: "href", href: `${import.meta.env.BASE_URL}api/maou-gakuin/home_mgk.html`, show: hasUserPermission(userAuth?.user, "maou_gakuin_home.view") },
]);

// Nhóm + màu pastel cho modal Menu (Nguyên giao 20/12/2026: chia 2 bên,
// icon có ô màu riêng thay lưới xám phẳng).
// Dọn trùng với trang Hồ sơ (Nguyên 20/12 tối): bỏ Nhiệm vụ, Khu vườn,
// Kho đồ, Cửa hàng sao, Bảng xếp hạng, Hồ sơ khỏi Menu vì sidebar/thẻ
// lối tắt ở #/profile/home đã có — còn 2 nhóm Học tập | Vui chơi &
// cộng đồng, học sinh thấy 8-8 (lưới 4x2 mỗi bên), admin thêm Tuyển
// dụng ở nhóm phải (7-9), khách 3-6. Mục Phụ huynh đã chuyển hẳn ra
// thanh tab header (HomeHeader) nên không còn trong nhóm này. Mobile
// xếp dọc.
// Mọi mục trong Menu đều là "path" (vào hẳn một trang): Game học tập /
// Môn học / Thư giãn mở trang Danh mục đúng tab qua ?tab=, Nhập vai vào
// /school-mission — không còn mục nào chỉ cuộn xuống section ở home.
const MENU_GROUPS = [
  { key: "learn", label: "Học tập", color: "#2563EB", keys: ["lessons", "assignment", "question-sets", "learning-path", "portfolio", "english-b1", "schedule", "itinerary", "reminders", "notes"] },
  { key: "play", label: "Vui chơi & cộng đồng", color: "#DB2777", keys: ["games", "offline", "rpg", "spin", "friends", "chat", "tuyen-dung", "maou-gakuin"] },
];
export const MENU_TINTS = {
  lessons: ["#DBEAFE", "#2563EB"], assignment: ["#E0E7FF", "#4F46E5"],
  "question-sets": ["#EDE9FE", "#7C3AED"], "english-b1": ["#FFE4E6", "#E11D48"],
  schedule: ["#FEF3C7", "#D97706"], itinerary: ["#CCFBF1", "#0F766E"], reminders: ["#FFEDD5", "#EA580C"],
  tasks: ["#D1FAE5", "#059669"], "learning-path": ["#CCFBF1", "#0F766E"], portfolio: ["#FCE7F3", "#DB2777"],
  games: ["#FCE7F3", "#DB2777"],
  offline: ["#FEF9C3", "#CA8A04"], rpg: ["#D1FAE5", "#059669"],
  spin: ["#F3E8FF", "#9333EA"],
  garden: ["#DCFCE7", "#16A34A"], shop: ["#FFE4E6", "#F43F5E"],
  store: ["#FEF3C7", "#F59E0B"], leaderboard: ["#FEF3C7", "#D97706"],
  friends: ["#DBEAFE", "#2563EB"], chat: ["#E0E7FF", "#4F46E5"],
  profile: ["#FCE7F3", "#DB2777"], notes: ["#FEF9C3", "#A16207"],
  "tuyen-dung": ["#E2E8F0", "#475569"], "maou-gakuin": ["#EDE9FE", "#6D28D9"],
};

export function buildMenuGroups(userAuth) {
  const items = NAV_ITEMS(userAuth).filter((i) => i.show);
  const groups = MENU_GROUPS.map((group) => ({
    ...group,
    items: group.keys.map((k) => items.find((i) => i.key === k)).filter(Boolean),
  })).filter((group) => group.items.length > 0);
  // Mục chưa xếp nhóm thì dồn vào nhóm cuối để không mất điểm đến.
  const groupedKeys = new Set(MENU_GROUPS.flatMap((g) => g.keys));
  const ungrouped = items.filter((i) => !groupedKeys.has(i.key));
  if (ungrouped.length && groups.length) groups[groups.length - 1].items.push(...ungrouped);
  return groups;
}

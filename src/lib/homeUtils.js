export const logoSrc = () => `${import.meta.env.BASE_URL}eduplay-logo-clean.png`;

/* Badge trên header chỉ chứa vài chữ số nên số lớn phải rút gọn: 1200 → 1,2k. */
/* Xu/sao cho bé tiểu học đọc: nhóm nghìn kiểu Việt (11.264) thay vì
 * "11264k" khó hiểu; chỉ rút gọn khi >= 100 nghìn để header không tràn. */
export const shortCount = (n) => {
  const v = Math.round(Number(n) || 0);
  if (v < 100000) return v.toLocaleString("vi-VN");
  // 112.640 → "112,6 nghìn"; 11.264.280 → "11,26 triệu" (không ghi
  // "11.264 nghìn" — bé đọc nhầm thành mười một nghìn).
  const fmt = (x) => x.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  if (v >= 1000000) return `${fmt(v / 1000000)} triệu`;
  return `${fmt(v / 1000)} nghìn`;
};


// Đích điều hướng trong app trích từ field `link` của thông báo.
// Server lưu link dạng "educational-games/#/assignment/<code>" (bản cũ)
// hoặc "#/assignment/<code>"; phần sau dấu # là path cho router. Link
// đã là path "/..." thì dùng thẳng. Không có link hợp lệ → null (bấm
// vào chỉ đánh dấu đã đọc như trước).
export function notifDest(n) {
  const raw = n?.link || n?.data?.link || "";
  const str = String(raw || "");
  const i = str.indexOf("#");
  const linked = i >= 0 ? str.slice(i + 1) : (str.startsWith("/") ? str : null);
  // Link "#/" (mục tiêu tuần cũ) chỉ về chính trang chủ đang đứng —
  // coi như không có đích để suy đích đúng theo nội dung bên dưới.
  if (linked && linked !== "/") return linked;
  const aid = n?.data?.assignmentId;
  if (aid) return `/assignment/${aid}`;
  const type = String(n?.type || "");
  const title = String(n?.title || "");
  if (/mục tiêu tuần/i.test(title)) return "/daily-tasks";
  if (type === "FRIEND_APPROVAL") return "/parent";
  if (type.startsWith("FRIEND_") || /kết bạn|có bạn mới/i.test(title)) return "/find-friends";
  if (type === "chat_message" || type === "MESSAGE") return "/chat";
  if (type === "game_invite" || type === "COOP_INVITATION") {
    return n?.gameId ? `/play/${n.gameId}${n.gameCode ? `?coop=${n.gameCode}` : ""}` : null;
  }
  return null;
}

// Giờ ngắn cho danh sách thông báo trong góc Menu: hôm nay hiện giờ,
// cũ hơn hiện ngày/tháng — đủ để bé/anh biết thông báo mới hay cũ.
export function fmtNotifTime(n) {
  const raw = n?.createdAt || n?.sentAt || n?.updatedAt;
  const d = raw ? new Date(raw) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

/* Mở đích của một thông báo (dùng chung cho banner trên cùng và góc Menu):
 * đường dẫn trong app đi qua onPath, link ngoài http(s) mở tab mới. */
export function openNotifTarget(n, { onPath, onExternal }) {
  const dest = notifDest(n);
  const link = n.link || n.data?.link || "";
  if (dest) { onPath(dest); return true; }
  if (/^https?:\/\//i.test(link)) {
    onExternal?.();
    window.open(link, "_blank", "noopener");
    return true;
  }
  return false;
}

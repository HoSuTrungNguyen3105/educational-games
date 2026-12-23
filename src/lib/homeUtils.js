export const logoSrc = () => `${import.meta.env.BASE_URL}eduplay-logo.png`;

/* Badge trên header chỉ chứa vài chữ số nên số lớn phải rút gọn: 1200 → 1,2k. */
export const shortCount = (n) => {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  return `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(".", ",")}k`;
};


// Đích điều hướng trong app trích từ field `link` của thông báo.
// Server lưu link dạng "educational-games/#/assignment/<code>" (bản cũ)
// hoặc "#/assignment/<code>"; phần sau dấu # là path cho router. Link
// đã là path "/..." thì dùng thẳng. Không có link hợp lệ → null (bấm
// vào chỉ đánh dấu đã đọc như trước).
export function notifDest(n) {
  const raw = n?.link || n?.data?.link || "";
  if (!raw) {
    // Thông báo nhắc hết hạn tạo TRƯỚC khi có field link chỉ lưu
    // data.assignmentId — trang bài tập resolve được cả id lẫn mã nên
    // vẫn mở thẳng được bài, không đứng yên như trước.
    const aid = n?.data?.assignmentId;
    return aid ? `/assignment/${aid}` : null;
  }
  const str = String(raw);
  const i = str.indexOf("#");
  if (i >= 0) return str.slice(i + 1) || null;
  return str.startsWith("/") ? str : null;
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
  if (dest) onPath(dest);
  else if (/^https?:\/\//i.test(link)) {
    onExternal?.();
    window.open(link, "_blank", "noopener");
  }
}

// ticketShared.jsx — hằng số + huy hiệu + helper dùng chung cho 2 trang ticket:
// quản lý admin (SupportTicketManagement) và "Hỗ trợ lớp" giáo viên
// (TeacherSupportTickets). Trước đây mỗi trang giữ một bản sao y hệt.
export const TICKET_PAGE_SIZE = 25;

export const PRIORITY_OPTIONS = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
];

export const STATUS_OPTIONS = [
  { value: "open", label: "Mới" },
  { value: "processing", label: "Đang xử lý" },
  { value: "pending", label: "Chờ phản hồi" },
  { value: "done", label: "Hoàn thành" },
  { value: "closed", label: "Đã đóng" },
];

export const priorityLabel = (v) => PRIORITY_OPTIONS.find((o) => o.value === v)?.label || v || "—";
export const statusLabel = (v) => STATUS_OPTIONS.find((o) => o.value === v)?.label || v || "—";
/** Tông màu huy hiệu GridCard theo trạng thái ticket. */
export const statusTone = (v) => v === "open" ? "blue" : v === "processing" ? "gold" : v === "done" ? "mint" : v === "closed" ? "red" : "gray";

export function formatTicketDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** "2026-11-01" so khớp theo ngày dương lịch local với ISO string trong DB. */
export function sameDay(isoValue, dayStr) {
  if (!dayStr) return true;
  const d = new Date(isoValue);
  if (Number.isNaN(d.getTime())) return false;
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return local === dayStr;
}

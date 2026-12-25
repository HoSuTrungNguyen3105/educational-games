// Định dạng ngày/số tiếng Việt dùng chung (mục 17) — một chuẩn duy nhất
// cho khu quản trị + Góc phụ huynh, thay các chỗ gọi toLocaleString /
// toLocaleDateString rời rạc (thiếu locale → theo máy người dùng, hoặc
// ngày không đủ 2 chữ số):
//   ngày      dd/MM/yyyy        (vd 05/01/2027)
//   ngày giờ  dd/MM/yyyy HH:mm  (vd 05/01/2027 14:30)
//   giờ       HH:mm
//   số        vi-VN             (vd 1.234.567; thập phân 1,5)
// Giá trị rỗng/không hợp lệ → "—" (truyền fallback khác nếu cần).

const pad2 = (n) => String(n).padStart(2, "0");

function toDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateVN(value, fallback = "—") {
  const d = toDate(value);
  if (!d) return fallback;
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatTimeVN(value, fallback = "—") {
  const d = toDate(value);
  if (!d) return fallback;
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateTimeVN(value, fallback = "—") {
  const d = toDate(value);
  if (!d) return fallback;
  return `${formatDateVN(d)} ${formatTimeVN(d)}`;
}

const numberFmt = new Intl.NumberFormat("vi-VN");

export function formatNumberVN(value, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? numberFmt.format(n) : fallback;
}

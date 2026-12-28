// Chuẩn thời gian EduPlay: hạn nộp nhập bằng datetime-local là giờ
// Việt Nam. Chuỗi không offset phải hiểu là +07:00, không phải UTC của
// server — gốc lỗi hiển thị hạn lệch 7 giờ giữa SSR/thông báo.
const NAIVE_DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

export function parseDateVn(value) {
  if (value === null || value === undefined || value === "") return null;
  let raw = value;
  if (typeof raw === "string" && NAIVE_DATETIME.test(raw.trim())) {
    raw = `${raw.trim().replace(" ", "T")}+07:00`;
  }
  const d = raw instanceof Date ? raw : new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Chuẩn hoá hạn nộp về ISO instant để lưu DB; rỗng → null, sai → ném lỗi. */
export function normalizeDeadline(value) {
  if (value === null || value === undefined || value === "") return null;
  const d = parseDateVn(value);
  if (!d) throw new Error("Hạn nộp không hợp lệ");
  return d.toISOString();
}

export function formatDateTimeVn(value) {
  const d = parseDateVn(value);
  if (!d) return "";
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

import { formatDateTimeVN } from "../../../lib/formatVi.js";

// Giữ tên cũ cho các nơi đang import; chuẩn định dạng nằm ở lib/formatVi.
export function fmtDateTime(value) {
  return formatDateTimeVN(value, "");
}

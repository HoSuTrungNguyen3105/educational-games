// Banner trang Sự kiện theo mùa: 4 ảnh Sao Vàng theo mùa (Tết/Xuân,
// Hè, Thu khai giảng, Đông Giáng sinh) trong public/events-banner.
// Chỉ trả đường dẫn ảnh của mùa hiện tại (giờ VN, cùng logic nền home
// theo mùa) để trang chỉ tải đúng 1 ảnh.
import { seasonalHomeBackgroundId } from "./homeBackgrounds.js";

export function eventBannerAssetPath(baseUrl = "/", date = new Date()) {
  return `${baseUrl}events-banner/${seasonalHomeBackgroundId(date)}.svg`;
}

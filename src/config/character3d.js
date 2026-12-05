/**
 * character3d.js — ánh xạ nhân vật trong catalog (characterBodies.js)
 * sang mô hình 3D tương ứng: file GLB nằm ở thư mục body/ ở
 * gốc repo GitHub, tải trực tiếp từ GitHub (lỗi thì lùi sang CDN jsDelivr) — cùng cách boy-character.glb đã chạy từ #200.
 *
 * Quy tắc slug: id catalog bỏ hậu tố _01 rồi đổi _ thành -
 * (body_01 -> body, body_girl_01 -> body-girl,
 *  body_ghost_halloween_01 -> body-ghost-halloween).
 * Cả 40 body trong catalog đều có GLB tương ứng trong body/.
 */
import { CHARACTER_BODIES } from "./characterBodies.js";

/* raw.githubusercontent đứng TRƯỚC: luôn lấy đúng file mới nhất trên
 * main (cache tối đa 5 phút). jsDelivr tuy nhanh nhưng giữ cache theo
 * nhánh rất lâu — sau mỗi lần đẩy GLB mới, web vẫn hiện mô hình cũ cho
 * tới khi purge tay (đã dính thật với gói bean 2026-12-05). */
const GLB_BASES = [
  "https://raw.githubusercontent.com/HoSuTrungNguyen3105/educational-games/main/body",
  "https://cdn.jsdelivr.net/gh/HoSuTrungNguyen3105/educational-games@main/body",
];

export function glbSlugForBodyId(bodyId) {
  return String(bodyId || "body_01").replace(/_01$/, "").replace(/_/g, "-");
}

export function glbUrlsFor(slug) {
  return GLB_BASES.map((base) => `${base}/${slug}.glb`);
}

/** Danh sách chọn nhân vật 3D: đủ 40 body, kèm ảnh xem trước (SVG 2D). */
export const CHARACTERS_3D = CHARACTER_BODIES.map((b) => ({
  bodyId: b.id,
  name: b.name,
  thumb: b.fallbackImg,
  slug: glbSlugForBodyId(b.id),
}));

/**
 * character3d.js — ánh xạ nhân vật trong catalog (characterBodies.js)
 * sang mô hình 3D tương ứng: file GLB nằm ở thư mục body/ ở
 * gốc repo GitHub, tải trực tiếp từ GitHub (lỗi thì lùi sang CDN jsDelivr) — cùng cách boy-character.glb đã chạy từ #200.
 *
 * Quy tắc slug: id catalog bỏ hậu tố _01 rồi đổi _ thành -
 * (body_01 -> body, body_girl_01 -> body-girl,
 *  body_ghost_halloween_01 -> body-ghost-halloween).
 *
 * Catalog có 46 body nhưng thư mục body/ chỉ có 39 file GLB:
 * Phù thủy (body_witch_01), Thợ xây (body_builder_01), Nông dân
 * (body_farmer_01), Vận động viên (body_athlete_01) và Nhạc sĩ, Anos Base và Anos Demon King
 * (body_musician_01) CHƯA có mô hình 3D. Trước đây code vẫn suy slug
 * cho cả 5 thân này nên trình duyệt gọi body-farmer.glb… trên cả
 * raw lẫn jsDelivr và nhận 404 lặp lại mỗi lần mở xem thử 3D.
 * Nay chỉ thân có GLB thật mới vào danh sách chọn 3D, thân chưa có
 * GLB lùi về mô hình bé trai (body) thay vì gọi file không tồn tại.
 * Khi đẩy thêm GLB vào body/, thêm slug tương ứng vào GLB_SLUGS.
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

/** Slug có file GLB thật trong thư mục body/ (39 mô hình). */
export const GLB_SLUGS = new Set([
  "body", "body-alien", "body-artist", "body-astronaut", "body-ballerina",
  "body-chef", "body-cowboy", "body-cyborg", "body-dino", "body-doctor",
  "body-dragon", "body-elf", "body-fairy", "body-firefighter", "body-genie",
  "body-ghost", "body-ghost-halloween", "body-girl", "body-kaiju",
  "body-knight", "body-mermaid", "body-ninja", "body-pilot", "body-pirate",
  "body-police", "body-popstar", "body-prince", "body-princess", "body-rider",
  "body-robot", "body-samurai", "body-santa", "body-scientist",
  "body-skeleton", "body-snowman", "body-superman", "body-teacher",
  "body-vampire", "body-werewolf",
]);

export function hasGlbForBodyId(bodyId) {
  const slug = String(bodyId || "body_01").replace(/_01$/, "").replace(/_/g, "-");
  return GLB_SLUGS.has(slug);
}

export function glbSlugForBodyId(bodyId) {
  const slug = String(bodyId || "body_01").replace(/_01$/, "").replace(/_/g, "-");
  /* Thân chưa có GLB (witch/builder/farmer/athlete/musician) lùi về
   * bé trai — tuyệt đối không suy slug gọi file 404. */
  return GLB_SLUGS.has(slug) ? slug : "body";
}

export function glbUrlsFor(slug) {
  const safe = GLB_SLUGS.has(slug) ? slug : "body";
  return GLB_BASES.map((base) => `${base}/${safe}.glb`);
}

/** Danh sách chọn nhân vật 3D: chỉ 39 body có GLB thật, kèm ảnh xem trước (SVG 2D). */
export const CHARACTERS_3D = CHARACTER_BODIES
  .filter((b) => hasGlbForBodyId(b.id))
  .map((b) => ({
    bodyId: b.id,
    name: b.name,
    thumb: b.fallbackImg,
    slug: glbSlugForBodyId(b.id),
  }));

/**
 * Ảnh thumbnail game đặt trong public/, render phía client.
 *
 * API /api/templates không còn mang field thumbnail — server chỉ trả tên game,
 * client tự tra ảnh theo tên file trong public/. Tra theo thứ tự:
 *   id → slug(id) → name → slug(name) (mỗi bước qua bảng alias)
 * Không có ảnh thì trả null để thẻ game giữ emoji làm hình đại diện.
 */
const files = import.meta.glob("../../public/*.{png,webp,jpg,jpeg,svg}", {
  query: "?url",
  import: "default",
  eager: true,
});

const base = import.meta.env.BASE_URL || "/";
const byKey = new Map();
for (const path of Object.keys(files)) {
  // Key của glob là đường dẫn tới file trong public/ → giữ đúng tên gốc, còn
  // URL do Vite sinh có thêm "?url" (dev) hoặc hậu tố hash (build). Bỏ cả hai
  // rồi trỏ thẳng về bản trong public/ để ảnh chỉ tải một bản, không phụ thuộc
  // tên hash thay đổi theo từng lần build.
  const file = path.split("/").pop();
  const key = file.replace(/\.[a-z0-9]+$/i, "").toLowerCase();
  if (!byKey.has(key)) byKey.set(key, `${base}${file}`);
}

// Ảnh đặt tên theo cụm từ khác id/name game.
const ALIASES = {
  "math-adventure": "san-trai-cay",
  "block-master": "block-master-super-puzzle",
  "block-master-super-puzzle": "block-master-super-puzzle",
  "find-number": "find-the-number-solo",
  "find-the-number": "find-the-number-solo",
  "merge-blast": "merge-and-blast-solo",
  "merge-and-blast": "merge-and-blast-solo",
  "nong-trai-moi": "nong-trai-nang-cap",
  "happy-farm": "nong-trai-nang-cap",
  "fruit-slash": "chem-trai-cay",
  "fruit-jar": "hu-trai-cay",
  "color-blocks": "xep-khoi-mau",
  "neon-brick-breaker": "pha-gach-neon",
  "spin-jump": "nhay-xoay",
  "relax-corner": "goc-thu-gian",
  "bug-smash": "dap-sau-bo",
  "garden-pairs": "ghep-cap-vuon",
};

const slug = (s = "") => {
  const t = s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ALIASES[t] || t;
};

export function gameThumbnail(id, name = "") {
  for (const key of [id, slug(id), name, slug(name)]) {
    if (key && byKey.has(String(key).toLowerCase())) return byKey.get(String(key).toLowerCase());
  }
  return null;
}

/**
 * Ghép base URL của app (Vite BASE_URL) với tên file trong public/.
 * Manifest offline lưu tên file trần (`san-trai-cay.png`) hoặc URL đầy đủ
 * (ảnh Thư viện ảnh) để không hard-code
 * `/educational-games/`; hàm này dùng khi hiển thị.
 *
 * @param {string} [file] tên file ảnh trong public/
 * @returns {string} URL đầy đủ, hoặc "" nếu không có file
 */
export function publicImage(file = "") {
  const name = String(file).trim();
  if (!name) return "";
  // URL đầy đủ (vd ảnh Thư viện ảnh/Cloudinary dán vào manifest offline)
  // dùng nguyên văn, không ghép base của app vào trước.
  if (/^(https?:)?\/\//i.test(name) || name.startsWith("data:") || name.startsWith("blob:")) return name;
  return `${base}${name.replace(/^\/+/, "")}`;
}

/**
 * Ảnh đại diện của một game offline: ưu tiên `thumbnail` khai báo trong
 * manifest, sau đó mới tra theo id/tên như cũ.
 *
 * @param {{ id?: string, name?: string, thumbnail?: string }} game
 */
export function thumbnailForGame(game = {}) {
  return publicImage(game.thumbnail) || gameThumbnail(game.id, game.name);
}

// Thumbnail game học tập/coop tạo riêng từng game (2027-01-02), hiện trong
// Thư viện ảnh admin mục ảnh hệ thống; thẻ game tự tra theo slug tên.
export const SYSTEM_GAME_THUMBNAILS = ["anh-hung-nhi-lich-su", "bac-si-cay-xanh", "cap-doi-tu-trai-nghia", "dau-bep-phan-so", "dem-so-dong-doi", "do-vui-tieng-anh-cung-nhau", "doan-bong-con-vat", "doan-hinh-cung-nhau", "dong-ho-dong-doi", "giai-cuu-dong-vat", "giai-ma-mat-thu", "giai-toan-cung-nhau", "hinh-hoc-vui", "hom-nay-an-gi", "kham-pha-co-the-nguoi", "ky-nang-an-toan", "ky-su-robot", "lat-the-tim-cap-the-gioi-dong-vat", "memory-team-ghi-nho-dong-doi", "nha-thien-van-dong-doi", "nhac-si-nhi-song-tau", "nhip-dieu-dong-doi", "noi-day-dong-doi", "noi-tu-co-op-thach-thuc-tu-vung", "not-nhac-vui", "pha-mau-hoa-si-nhi", "phong-thi-nghiem-chung", "quiz-co-op-tra-loi-cung-nhau", "san-kho-bau-dong-doi", "song-nui-viet-nam", "tham-hiem-ban-do-viet-nam", "tham-tu-chu-cai", "thanh-ngu-viet-nam", "tho-xay-cau", "tieng-anh-vu-tru-thoi-tiet", "tron-tim-cung-nhau", "tu-duy-lap-trinh-nhi", "ve-doan-dong-doi", "xay-thap-dong-doi", "xep-hinh-dong-doi"].map((name) => ({ name, url: `${base}${name}.svg` }));

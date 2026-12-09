/**
 * pixelCharacters.js — nối EduPlay với agent-sprite-forge: đăng ký các
 * nhân vật PIXEL (vẽ bằng code qua codeart2d PixelSpec, "code-drawn, no
 * image model") và nạp metadata của chúng để PixelSprite trình diễn.
 *
 * Hợp đồng dữ liệu (đúng bản test-character của forge): mỗi nhân vật là
 * một thư mục chứa
 *   metadata.json   — { name, canvas:[w,h], anchor_px:[x,y], clips: {
 *                       idle|walk|jump: { sheet, sheet_size:[w,h],
 *                       frame_size:[w,h], frame_count, loop,
 *                       frames:[{x,y,w,h,duration_ms}] } } }
 *   sheets/<clip>_sheet.png, frames/<clip>/<clip>_<i>.png
 *
 * Nơi tìm file, theo thứ tự:
 *   1) Trong chính EduPlay: `sprites/characters/<dir>/` dưới base của
 *      app (Nguyên chép output của forge vào `public/sprites/characters/
 *      <dir>/` là dùng được ngay, không cần sửa code).
 *   2) `fallbackBase` của từng nhân vật (raw GitHub của repo forge) —
 *      để nhân vật hiện lên ngay cả khi chưa chép file vào EduPlay.
 *
 * Thêm nhân vật mới = thêm 1 dòng vào PIXEL_CHARACTERS ở đây + thêm id
 * vào allowlist ở `dressUpAvatarData.js` (bản client) và
 * `server/src/lib/outfitCatalog.js` (bản server) — thiếu một trong ba
 * chỗ là lựa chọn pixel không lưu được vào hồ sơ.
 */

const BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

/* Nhân vật 2D BẢN 3 (gói sprites-overnight do Nguyên đẩy vào
 * `body/sprites-overnight/` ở gốc repo): file tải thẳng từ GitHub như
 * cách GLB 3D đã chạy (raw trước, jsDelivr dự phòng). Đây là ảnh HD
 * vẽ mượt nên `rendering: "auto"` (không pixelated như pixel thật),
 * và chỉ có nhân vật + chuyển động — tạm thời KHÔNG có thay trang
 * phục cho nhân vật 2D. `kind` để tab 2D của avatar chỉ hiện nhân
 * vật avatar, tab 2D của pet chỉ hiện pet. */
const SPRITE2D_BASES = {
  avatar: [
    "https://raw.githubusercontent.com/HoSuTrungNguyen3105/educational-games/main/body/sprites-overnight/characters",
    "https://cdn.jsdelivr.net/gh/HoSuTrungNguyen3105/educational-games@main/body/sprites-overnight/characters",
  ],
  pet: [
    "https://raw.githubusercontent.com/HoSuTrungNguyen3105/educational-games/main/body/sprites-overnight/pets",
    "https://cdn.jsdelivr.net/gh/HoSuTrungNguyen3105/educational-games@main/body/sprites-overnight/pets",
  ],
};

function sprite2d(id, name, kind) {
  return {
    id,
    name,
    dir: id,
    kind,
    rendering: "auto",
    bases: SPRITE2D_BASES[kind].map((b) => `${b}/${id}/`),
  };
}

export const PIXEL_CHARACTERS = [
  {
    id: "star_mascot",
    name: "Sao Vàng",
    dir: "star_mascot",
    fallbackBase:
      "https://raw.githubusercontent.com/HoSuTrungNguyen3105/agent-sprite-forge_clone/main/output/characters/test-character/",
  },
  sprite2d("base_boy", "Người Gốc · Bé Trai", "avatar"),
  sprite2d("base_girl", "Người Gốc · Bé Gái", "avatar"),
  sprite2d("01_v3", "Bé Trai", "avatar"),
  sprite2d("girl_v3", "Bé Gái", "avatar"),
  sprite2d("alien_v3", "Alien", "avatar"),
  sprite2d("artist_v3", "Artist", "avatar"),
  sprite2d("astronaut_v3", "Astronaut", "avatar"),
  sprite2d("ballerina_v3", "Ballerina", "avatar"),
  sprite2d("chef_v3", "Chef", "avatar"),
  sprite2d("cowboy_v3", "Cowboy", "avatar"),
  sprite2d("cyborg_v3", "Cyborg", "avatar"),
  sprite2d("dino_v3", "Dino", "avatar"),
  sprite2d("doctor_v3", "Doctor", "avatar"),
  sprite2d("dragon_v3", "Rồng", "avatar"),
  sprite2d("elf_v3", "Elf", "avatar"),
  sprite2d("fairy_v3", "Fairy", "avatar"),
  sprite2d("firefighter_v3", "Firefighter", "avatar"),
  sprite2d("genie_v3", "Genie", "avatar"),
  sprite2d("ghost_v3", "Ghost", "avatar"),
  sprite2d("ghost_halloween_v3", "Ma Halloween", "avatar"),
  sprite2d("kaiju_v3", "Kaiju", "avatar"),
  sprite2d("knight_v3", "Knight", "avatar"),
  sprite2d("mermaid_v3", "Mermaid", "avatar"),
  sprite2d("pilot_v3", "Pilot", "avatar"),
  sprite2d("pirate_v3", "Pirate", "avatar"),
  sprite2d("police_v3", "Police", "avatar"),
  sprite2d("popstar_v3", "Popstar", "avatar"),
  sprite2d("prince_v3", "Prince", "avatar"),
  sprite2d("princess_v3", "Princess", "avatar"),
  sprite2d("rider_v3", "Rider", "avatar"),
  sprite2d("robot_v3", "Robot", "avatar"),
  sprite2d("samurai_v3", "Samurai", "avatar"),
  sprite2d("santa_v3", "Santa", "avatar"),
  sprite2d("scientist_v3", "Scientist", "avatar"),
  sprite2d("skeleton_v3", "Skeleton", "avatar"),
  sprite2d("snowman_v3", "Snowman", "avatar"),
  sprite2d("superman_v3", "Superman", "avatar"),
  sprite2d("teacher_v3", "Teacher", "avatar"),
  sprite2d("vampire_v3", "Vampire", "avatar"),
  sprite2d("werewolf_v3", "Werewolf", "avatar"),
  sprite2d("witch_v3", "Witch", "avatar"),
  sprite2d("astrobun", "Thỏ Vũ Trụ", "pet"),
  sprite2d("cat", "Mèo", "pet"),
  sprite2d("dog", "Chó", "pet"),
  sprite2d("dracat", "Mèo Rồng", "pet"),
  sprite2d("dragon", "Rồng", "pet"),
  sprite2d("fox", "Cáo", "pet"),
  sprite2d("hamster", "Hamster", "pet"),
  sprite2d("jelly", "Sứa", "pet"),
  sprite2d("kitsune", "Kitsune", "pet"),
  sprite2d("nebula", "Nebula", "pet"),
  sprite2d("panda", "Gấu Trúc", "pet"),
  sprite2d("rabbit", "Thỏ", "pet"),
  sprite2d("slime", "Slime", "pet"),
];

export const PIXEL_CHARACTER_IDS = PIXEL_CHARACTERS.map((c) => c.id);

export function pixelCharacterById(id) {
  return PIXEL_CHARACTERS.find((c) => c.id === id) || null;
}

/**
 * Chuẩn hoá metadata.json của forge thành cấu trúc gọn cho PixelSprite.
 * Trả null nếu metadata không có clip nào dùng được.
 */
export function normalizePixelMeta(meta, base) {
  if (!meta || typeof meta !== "object" || !meta.clips || typeof meta.clips !== "object") return null;
  const clips = {};
  for (const [name, c] of Object.entries(meta.clips)) {
    if (!c || typeof c !== "object" || !c.sheet) continue;
    const frameSize = Array.isArray(c.frame_size) ? c.frame_size : meta.canvas;
    const fw = Number(frameSize?.[0]) || 0;
    const fh = Number(frameSize?.[1]) || 0;
    if (!fw || !fh) continue;
    const sheetSize = Array.isArray(c.sheet_size) ? c.sheet_size : [fw, fh];
    const rawFrames = Array.isArray(c.frames) && c.frames.length ? c.frames : null;
    const count = rawFrames ? rawFrames.length : Number(c.frame_count) || 1;
    const frames = [];
    for (let i = 0; i < count; i += 1) {
      const f = rawFrames ? rawFrames[i] : null;
      frames.push({
        x: Number(f?.x) || i * fw,
        y: Number(f?.y) || 0,
        w: Number(f?.w) || fw,
        h: Number(f?.h) || fh,
        duration: Number(f?.duration_ms) || 160,
      });
    }
    clips[name] = {
      sheetUrl: base + c.sheet,
      sheetW: Number(sheetSize[0]) || fw * count,
      sheetH: Number(sheetSize[1]) || fh,
      frameW: fw,
      frameH: fh,
      count,
      loop: c.loop !== false,
      frames,
    };
  }
  if (!Object.keys(clips).length) return null;
  return {
    name: typeof meta.name === "string" ? meta.name : "",
    canvas: Array.isArray(meta.canvas) ? meta.canvas : null,
    anchor: Array.isArray(meta.anchor_px) ? meta.anchor_px : null,
    clips,
  };
}

const cache = new Map();

/** Nạp (và cache) metadata của một nhân vật pixel. Trả null khi không có. */
export function loadPixelCharacter(id) {
  if (!cache.has(id)) cache.set(id, load(id));
  return cache.get(id);
}

async function load(id) {
  const entry = pixelCharacterById(id);
  if (!entry) return null;
  const bases = entry.bases && entry.bases.length
    ? entry.bases
    : [`${BASE}sprites/characters/${entry.dir}/`, entry.fallbackBase].filter(Boolean);
  for (const base of bases) {
    try {
      const res = await fetch(base + "metadata.json");
      if (!res.ok) continue;
      const meta = await res.json();
      const norm = normalizePixelMeta(meta, base);
      if (norm) return { ...entry, ...norm };
    } catch {
      /* thử nguồn tiếp theo */
    }
  }
  return null;
}

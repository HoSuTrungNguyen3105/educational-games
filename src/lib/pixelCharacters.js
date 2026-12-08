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

export const PIXEL_CHARACTERS = [
  {
    id: "star_mascot",
    name: "Sao Vàng",
    dir: "star_mascot",
    fallbackBase:
      "https://raw.githubusercontent.com/HoSuTrungNguyen3105/agent-sprite-forge_clone/main/output/characters/test-character/",
  },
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
  const bases = [`${BASE}sprites/characters/${entry.dir}/`, entry.fallbackBase].filter(Boolean);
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

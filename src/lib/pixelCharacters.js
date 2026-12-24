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
 * Thêm nhân vật mới = thêm 1 dòng vào PIXEL_CHARACTERS ở đây + cấp mã
 * số ở PIXEL_CHARACTER_CODES (dưới) và đúng mã đó ở CHARACTER_CODES
 * trong `server/src/lib/outfitCatalog.js` — thiếu một chỗ là lựa chọn
 * nhân vật không lưu được vào hồ sơ.
 *
 * Phía forge, nhân vật được quản lí bằng tầng manager của repo
 * agent-sprite-forge_clone (`python -m manager validate/index/
 * export-eduplay`, catalog ở `catalog/characters.index.json`).
 * Giáo viên/admin chạy thử + kiểm tra kho nhân vật ngay trên web ở
 * Avatar → tab "Mô phỏng & kiểm tra" (SpriteCharacterStudio), trình
 * chiếu trên lớp ở Công cụ lớp học → tab "Nhân vật".
 */

const BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

/* Nhân vật 2D BẢN 3 (gói sprites-overnight do Nguyên đẩy vào
 * `body/sprites-overnight/` ở gốc repo): file tải thẳng từ GitHub như
 * cách GLB 3D đã chạy (raw trước, jsDelivr dự phòng). Đây là ảnh HD
 * vẽ mượt nên `rendering: "auto"` (không pixelated như pixel thật),
 * và chỉ có nhân vật + chuyển động — tạm thời KHÔNG có thay trang
 * phục cho nhân vật 2D. `kind` để tab 2D của avatar chỉ hiện nhân
 * vật avatar, tab 2D của pet chỉ hiện pet.
 *
 * LƯU Ý khi kiểm tra link: 4 URL dưới đây là TIỀN TỐ THƯ MỤC, không
 * phải trang/file mở trực tiếp — mở nguyên base sẽ trả 404 vì raw
 * GitHub/jsDelivr không liệt kê thư mục. Link thật app gọi luôn có
 * thêm `/<id>/metadata.json` (rồi `sheets/<clip>_sheet.png`), ví dụ
 * `.../characters/01_v3/metadata.json` và `.../pets/cat/metadata.json`
 * — đã kiểm chứng 21/12/2026 cả raw lẫn jsDelivr đều tải được các
 * file mẫu này, nên KHÔNG xoá base nào: raw là nguồn chính, jsDelivr
 * là dự phòng khi raw lỗi. */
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


/* Nhân vật mới 21/12 đóng gói local trong app (public/sprites/characters)
 * vì push qua API chỉ nhận text — sheet bọc base64 trong .svg. */
function localSprite2d(id, name, kind) {
  return {
    id, name, dir: id, kind, rendering: "auto",
    bases: [`${import.meta.env.BASE_URL}sprites/characters/${id}/`],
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
  localSprite2d("ninja_v3", "Ninja", "avatar"),
  localSprite2d("wizard_v3", "Pháp sư", "avatar"),
  localSprite2d("explorer_v3", "Thám hiểm", "avatar"),
  localSprite2d("soccer_v3", "Cầu thủ", "avatar"),
  localSprite2d("anos_base_v3", "Anos Base", "avatar"),
  localSprite2d("anos_demon_v3", "Anos Demon King", "avatar"),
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

/* ── TÂM MẶT của từng nhân vật (cho ảnh đại diện cắt tròn) ───────────
 * Vị trí ĐƯỜNG MẮT theo tỉ lệ khung 900×900. Đợt 21/12/2026 rà lại
 * TỪNG nhân vật bằng ảnh cắt tròn đúng công thức sidebar: bảng cũ đo
 * thấp hơn đường mắt thật 0,03–0,07 (Rider/Alien lệch rõ nhất) nên
 * mặt luôn nằm dưới tâm vòng tròn, phía trên thừa khoảng trống.
 * Số dưới đây đưa đường mắt vào đúng tâm vòng tròn. Nhân vật không
 * có trong bảng thì dùng 0.42. */
export const PIXEL_FACE_Y = {
  "01_v3": 0.405, girl_v3: 0.412, alien_v3: 0.456, artist_v3: 0.414,
  astronaut_v3: 0.412, ballerina_v3: 0.432, chef_v3: 0.429, cowboy_v3: 0.412,
  cyborg_v3: 0.419, dino_v3: 0.457, doctor_v3: 0.419, dragon_v3: 0.437,
  elf_v3: 0.414, fairy_v3: 0.422, firefighter_v3: 0.419, genie_v3: 0.429,
  ghost_v3: 0.389, ghost_halloween_v3: 0.422, kaiju_v3: 0.458, knight_v3: 0.444,
  mermaid_v3: 0.422, pilot_v3: 0.427, pirate_v3: 0.427, police_v3: 0.429,
  popstar_v3: 0.417, prince_v3: 0.429, princess_v3: 0.412, rider_v3: 0.443,
  robot_v3: 0.422, samurai_v3: 0.422, santa_v3: 0.419, scientist_v3: 0.417,
  skeleton_v3: 0.422, snowman_v3: 0.399, superman_v3: 0.434, teacher_v3: 0.427,
  vampire_v3: 0.419, werewolf_v3: 0.462, witch_v3: 0.444,
  ninja_v3: 0.389, wizard_v3: 0.439, explorer_v3: 0.439, soccer_v3: 0.389,
  anos_base_v3: 0.285, anos_demon_v3: 0.285,
};

/* Tâm mặt theo chiều NGANG (chỉ nhân vật đầu không nằm giữa khung —
 * Dino/Kaiju/Werewolf quay đầu lệch trái rõ, còn lại mặc định 0.5). */
export const PIXEL_FACE_X = {
  dino_v3: 0.435, kaiju_v3: 0.46, werewolf_v3: 0.465, rider_v3: 0.485,
  elf_v3: 0.49, samurai_v3: 0.49, santa_v3: 0.495,
  artist_v3: 0.505, scientist_v3: 0.505,
};

/* ── MÃ SỐ NHÂN VẬT cho API hồ sơ ─────────────────────────────────────
 * Trên API (PUT/GET /api/auth/me), lựa chọn nhân vật KHÔNG đi bằng tên
 * chữ ("alien_v3", "v3") mà bằng mã số: `c` = mã nhân vật, `m` = mã chế
 * độ (0 = 2D hiện tại, 1 = 2D Bản 3). Người dùng mở API ra chỉ thấy số,
 * chỉ dev tra bảng này mới hiểu. Mã gán CỐ ĐỊNH theo nhân vật — thêm
 * nhân vật mới thì cấp mã tiếp theo của dải, TUYỆT ĐỐI không đổi mã cũ:
 *   1 = Sao Vàng · 101–147 = avatar Bản 3 · 201–213 = pet Bản 3.
 * Bảng phía server (`CHARACTER_CODES` trong server/src/lib/
 * outfitCatalog.js) phải khớp từng dòng với bảng này. */
export const PIXEL_CHARACTER_CODES = {
  star_mascot: 1,
  "01_v3": 103, girl_v3: 104,
  alien_v3: 105, artist_v3: 106, astronaut_v3: 107, ballerina_v3: 108,
  chef_v3: 109, cowboy_v3: 110, cyborg_v3: 111, dino_v3: 112,
  doctor_v3: 113, dragon_v3: 114, elf_v3: 115, fairy_v3: 116,
  firefighter_v3: 117, genie_v3: 118, ghost_v3: 119, ghost_halloween_v3: 120,
  kaiju_v3: 121, knight_v3: 122, mermaid_v3: 123, pilot_v3: 124,
  pirate_v3: 125, police_v3: 126, popstar_v3: 127, prince_v3: 128,
  princess_v3: 129, rider_v3: 130, robot_v3: 131, samurai_v3: 132,
  santa_v3: 133, scientist_v3: 134, skeleton_v3: 135, snowman_v3: 136,
  superman_v3: 137, teacher_v3: 138, vampire_v3: 139, werewolf_v3: 140,
  witch_v3: 141,
  ninja_v3: 142, wizard_v3: 143, explorer_v3: 144, soccer_v3: 145,
  anos_base_v3: 146, anos_demon_v3: 147,
  astrobun: 201, cat: 202, dog: 203, dracat: 204, dragon: 205,
  fox: 206, hamster: 207, jelly: 208, kitsune: 209, nebula: 210,
  panda: 211, rabbit: 212, slime: 213,
};

export const PIXEL_CODE_TO_ID = Object.fromEntries(
  Object.entries(PIXEL_CHARACTER_CODES).map(([id, code]) => [code, id])
);

/** Mã số của một nhân vật (null nếu id lạ). */
export function codeOfCharacter(id) {
  return PIXEL_CHARACTER_CODES[id] ?? null;
}

/** Id nhân vật từ mã số API (null nếu mã lạ). */
export function characterIdByCode(code) {
  return PIXEL_CODE_TO_ID[code] ?? PIXEL_LEGACY_CODE_ALIASES[code] ?? null;
}

/* Nhân vật ĐÃ XOÁ khỏi registry (Nguyên chốt xoá Người Gốc
 * 2026-12-09): hồ sơ nào đã lưu lựa chọn cũ — bằng mã số hay bằng
 * tên chữ — thì tự chuyển sang nhân vật tương đương còn lại, không
 * rơi về SVG: Người Gốc · Bé Trai → Bé Trai, Người Gốc · Bé Gái →
 * Bé Gái. Bảng phía server có bản sao của hai ánh xạ này. */
export const PIXEL_LEGACY_ID_ALIASES = { base_boy: "01_v3", base_girl: "girl_v3" };
export const PIXEL_LEGACY_CODE_ALIASES = { 101: "01_v3", 102: "girl_v3" };

/**
 * Đọc lựa chọn nhân vật từ MỌI dạng dữ liệu: dạng mã số của API
 * ({ c, m }) lẫn dạng chữ nội bộ/đời cũ ({ pixelCharacter,
 * characterMode }). Field chữ (nếu có) được ưu tiên hơn mã số.
 * Trả { pixelCharacter, characterMode } — mỗi field có thể null.
 */
export function decodeSelection(obj) {
  if (!obj || typeof obj !== "object") return { pixelCharacter: null, characterMode: null };
  let pixelCharacter = typeof obj.pixelCharacter === "string" ? obj.pixelCharacter : null;
  if (pixelCharacter && PIXEL_LEGACY_ID_ALIASES[pixelCharacter]) {
    pixelCharacter = PIXEL_LEGACY_ID_ALIASES[pixelCharacter];
  }
  if (pixelCharacter == null && obj.c != null) pixelCharacter = characterIdByCode(obj.c);
  let characterMode = obj.characterMode === "svg" || obj.characterMode === "v3" ? obj.characterMode : null;
  if (characterMode == null && (obj.m === 0 || obj.m === 1)) characterMode = obj.m === 1 ? "v3" : "svg";
  return { pixelCharacter, characterMode };
}

/**
 * Đóng gói một bộ đồ (avatar/pet) để GỬI lên API: bỏ hai field chữ
 * `pixelCharacter`/`characterMode`, thay bằng mã số `c`/`m`. Các field
 * còn lại giữ nguyên. Mode "svg" (hoặc không có mode mà cũng không có
 * nhân vật) → c = null, m = 0.
 */
export function encodeSelection(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const { pixelCharacter, characterMode } = decodeSelection(obj);
  const m = characterMode === "v3" || (characterMode == null && pixelCharacter) ? 1 : 0;
  const out = { ...obj };
  delete out.pixelCharacter;
  delete out.characterMode;
  out.c = m === 1 ? codeOfCharacter(pixelCharacter) : null;
  out.m = m;
  return out;
}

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
      // Sheet có thể là URL tuyệt đối (vd metadata đặt ngay trong app
      // nhưng ảnh vẫn ở repo forge) — khi đó dùng thẳng, không cộng base.
      sheetUrl: /^https?:\/\//i.test(c.sheet) ? c.sheet : base + c.sheet,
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
      const res = await fetch(base + "metadata.json", { cache: "no-cache" });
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

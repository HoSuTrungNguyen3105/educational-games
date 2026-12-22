/**
 * outfitCatalog.js — allowlist cho `users.avatar` và `users.pet`.
 *
 * Hai field này là bộ đồ người chơi tự chọn trong game
 * "Tiệm thời trang cho Bé" (avatar) và "Tiệm thay đồ thú cưng" (pet).
 * SVG của các item nằm ở frontend (`src/games/_shared/lib/dressUpAvatarData.js`), nên
 * server chỉ cần biết id nào là hợp lệ — không lưu SVG, không cần deploy lại
 * server khi thêm item mới.
 *
 * Danh sách id ở đây CỐ TÌNH lặp lại phần frontend: server phải tự kiểm tra
 * thay vì tin vào client (giống cách `routes/avatar.js` tự có LAYER_ORDER).
 *
 * THÊM THÂN MỚI thì khác thêm item thường: mã body phải có trong
 * `AVATAR_FIELDS.body` — không có là hồ sơ gửi lên âm thầm rơi về body_01,
 * người chơi đổi máy về lại thấy thành bé trai. `scripts/test-avatar-bodies.mjs`
 * so danh sách hai bên mỗi lần chạy test để không sót.
 */

/**
 * Mã body của hệ avatar cũ (`/api/avatar/categories`, `src/data/avatarBodies.js`)
 * đặt tên khác hệ mới. Hồ sơ mang mã cũ phải quy về mã mới, nếu không
 * `cleanByFields` rơi về mặc định body_01 → bé gái/bé rồng thành bé trai.
 */
export const AVATAR_BODY_ALIASES = {
  body_boy_01: "body_01",
  body_custom_01: "body_dragon_01",
};

/**
 * Allowlist cho từng trường của avatar. `null` trong danh sách = cho phép bỏ
 * trống (không mặc item đó).
 */
export const AVATAR_FIELDS = {
  body: ["body_01", "body_girl_01", "body_rider_01", "body_superman_01",
    "body_kaiju_01", "body_ghost_01", "body_popstar_01", "body_dragon_01",
    /* 20 thân chủ đề: đặc biệt / nghề nghiệp / cổ tích / lễ hội */
    "body_astronaut_01", "body_ninja_01", "body_robot_01", "body_pirate_01",
    "body_vampire_01", "body_doctor_01", "body_firefighter_01", "body_teacher_01",
    "body_police_01", "body_chef_01", "body_pilot_01", "body_prince_01",
    "body_princess_01", "body_knight_01", "body_witch_01", "body_fairy_01",
    "body_skeleton_01", "body_snowman_01", "body_santa_01", "body_ghost_halloween_01",
    /* 12 thân bổ sung */
    "body_mermaid_01", "body_werewolf_01", "body_elf_01", "body_genie_01",
    "body_dino_01", "body_alien_01", "body_cyborg_01", "body_samurai_01",
    "body_cowboy_01", "body_artist_01", "body_scientist_01", "body_ballerina_01",
    "body_builder_01", "body_farmer_01", "body_athlete_01", "body_musician_01",
    "body_anos_base_01", "body_anos_demon_01"],
  skin: ["s1", "s2", "s3", "s4"],
  face: ["face_01", "face_02", "face_03", "face_04", "face_05", "face_06"],
  hair: ["hair_01", "hair_02", "hair_03", "hair_04", "hair_05", "hair_06", "hair_07", "hair_08", "hair_09", "hair_10", "hair_11", "hair_12", "hair_13", "hair_14", "hair_15"],
  hairColor: ["nâu", "đen", "vàng", "nâuSáng", "đỏ", "xanh", "tím", "bạc"],
  shirt: ["white", "red", "blue", "yellow", "green", "pink", "purple", "orange", "gi_orange", "uniform", "hoodie", "astro", "tee_star", "tee_dino", null],
  dress: ["pink", "red", "yellow", "blue", "purple", "mint", "princess", "sailor", "jean_dress", null],
  pants: ["jeans", "black", "khaki", "redshort", "skirt_pink", "skirt_mint", "gi_pants", "jeans_cuff", "sport_shorts", "overalls", null],
  shoes: ["white", "red", "blue", "black", "pink", "martial", "glow", "hero_boots", "doll", "sandals", null],
  glasses: ["glasses_01", "glasses_02", "glasses_03", "glasses_04", "glasses_05", "glasses_06", "glasses_07", "glasses_08", null],
  hat: ["hat_01", "hat_02", "hat_03", "hat_04", "hat_05", "hat_06", "hat_07", "hat_08", "hat_09", "hat_10", "hat_11", "hat_12", null],
  acc: ["acc_01", "acc_02", "acc_03", "acc_04", "acc_05", "acc_06", "acc_07", "acc_08", "acc_09", "acc_10", "acc_11", "acc_12", "acc_13", null],
  /* Lựa chọn nhân vật 2D KHÔNG còn là field chữ trong bảng này: nó đi
   * bằng MÃ SỐ `c`/`m` (xem CHARACTER_CODES + syncSelection ở cuối
   * file) để payload API gọn và chỉ dev tra bảng mới hiểu. */
};

/** Bộ đồ mặc định khi hồ sơ chưa có gì (khớp với EG_DRESSUP.kid.defaults). */
export const AVATAR_DEFAULT = {
  body: "body_01",
  skin: "s1",
  face: "face_01",
  hair: "hair_01",
  hairColor: "nâu",
  shirt: "white",
  dress: null,
  pants: "jeans",
  shoes: "white",
  glasses: null,
  hat: null,
  acc: null,
};

/**
 * Nhóm linh kiện mà từng thân nhận — bản sao của `BODIES[code].slots` trong
 * `src/games/_shared/lib/dressUpAvatarData.js` (server tự kiểm, không tin
 * client). Thân không có mặt/tóc/da (rồng, kaiju, ma) cũng không nhận áo quần;
 * nhân vật tự vẽ đồ (kaiju, ma, ngôi sao nhạc pop) thì áo/váy/quần/giày bị
 * bỏ trống chứ không bị ép mặc lại.
 */
export const AVATAR_HUMAN_SLOTS = ["skin", "face", "hair", "hairColor",
  "shirt", "dress", "pants", "shoes", "glasses", "hat", "acc"];
export const AVATAR_BODY_SLOTS = {
  body_01: AVATAR_HUMAN_SLOTS,
  body_girl_01: AVATAR_HUMAN_SLOTS,
  body_rider_01: AVATAR_HUMAN_SLOTS,
  body_superman_01: AVATAR_HUMAN_SLOTS,
  body_kaiju_01: ["glasses", "hat", "acc"],
  body_ghost_01: ["hat", "acc"],
  body_popstar_01: ["skin", "face", "hair", "hairColor", "glasses", "hat", "acc"],
  body_dragon_01: [],
  /* 20 thân chủ đề — khớp BODIES[code].slots của frontend. */
  body_astronaut_01: AVATAR_HUMAN_SLOTS,
  body_ninja_01: AVATAR_HUMAN_SLOTS,
  body_robot_01: ["glasses", "hat", "acc"],
  body_pirate_01: AVATAR_HUMAN_SLOTS,
  body_vampire_01: AVATAR_HUMAN_SLOTS,
  body_doctor_01: AVATAR_HUMAN_SLOTS,
  body_firefighter_01: AVATAR_HUMAN_SLOTS,
  body_teacher_01: AVATAR_HUMAN_SLOTS,
  body_police_01: AVATAR_HUMAN_SLOTS,
  body_chef_01: AVATAR_HUMAN_SLOTS,
  body_pilot_01: AVATAR_HUMAN_SLOTS,
  body_prince_01: AVATAR_HUMAN_SLOTS,
  body_princess_01: AVATAR_HUMAN_SLOTS,
  body_knight_01: AVATAR_HUMAN_SLOTS,
  body_witch_01: AVATAR_HUMAN_SLOTS,
  body_fairy_01: AVATAR_HUMAN_SLOTS,
  body_skeleton_01: ["hair", "hairColor", "glasses", "hat", "acc",
    "shirt", "dress", "pants", "shoes"],
  body_snowman_01: ["glasses", "hat", "acc"],
  body_santa_01: AVATAR_HUMAN_SLOTS,
  body_ghost_halloween_01: ["glasses", "hat", "acc"],
  /* 12 thân bổ sung — khớp BODIES[code].slots của frontend. */
  body_mermaid_01: ["skin", "face", "hair", "hairColor", "glasses", "hat", "acc"],
  body_werewolf_01: ["hair", "hairColor", "glasses", "hat", "acc",
    "shirt", "dress", "pants", "shoes"],
  body_elf_01: AVATAR_HUMAN_SLOTS,
  body_genie_01: ["face", "hair", "hairColor", "glasses", "hat", "acc"],
  body_dino_01: ["glasses", "hat", "acc"],
  body_alien_01: ["glasses", "hat", "acc"],
  body_cyborg_01: AVATAR_HUMAN_SLOTS,
  body_samurai_01: AVATAR_HUMAN_SLOTS,
  body_cowboy_01: AVATAR_HUMAN_SLOTS,
  body_artist_01: AVATAR_HUMAN_SLOTS,
  body_scientist_01: AVATAR_HUMAN_SLOTS,
  body_ballerina_01: AVATAR_HUMAN_SLOTS,
  body_builder_01: AVATAR_HUMAN_SLOTS,
  body_farmer_01: AVATAR_HUMAN_SLOTS,
  body_athlete_01: AVATAR_HUMAN_SLOTS,
  body_musician_01: AVATAR_HUMAN_SLOTS,
  body_anos_base_01: AVATAR_HUMAN_SLOTS,
  body_anos_demon_01: AVATAR_HUMAN_SLOTS,
};

/**
 * Thân tự vẽ đủ phần người → hồ sơ được phép bỏ áo/váy/quần/giày:
 *   body_girl_01      eo + chân trần
 *   body_rider_01     bộ đồ xanh + bốt + thắt lưng
 *   body_superman_01  bộ đồ xanh + quần chip + bốt + áo choàng
 *   body_kaiju_01 / body_ghost_01 / body_popstar_01  thân vẽ sẵn, không mặc gì thêm
 */
export const AVATAR_SELF_CLOTHED_BODIES = ["body_girl_01", "body_rider_01", "body_superman_01",
  "body_kaiju_01", "body_ghost_01", "body_popstar_01",
  /* 20 thân chủ đề tự vẽ sẵn bộ đồ */
  "body_astronaut_01", "body_ninja_01", "body_robot_01", "body_pirate_01",
  "body_vampire_01", "body_doctor_01", "body_firefighter_01", "body_teacher_01",
  "body_police_01", "body_chef_01", "body_pilot_01", "body_prince_01",
  "body_princess_01", "body_knight_01", "body_witch_01", "body_fairy_01",
  "body_skeleton_01", "body_snowman_01", "body_santa_01", "body_ghost_halloween_01",
  /* 12 thân bổ sung tự vẽ sẵn bộ đồ */
  "body_mermaid_01", "body_werewolf_01", "body_elf_01", "body_genie_01",
  "body_dino_01", "body_alien_01", "body_cyborg_01", "body_samurai_01",
  "body_cowboy_01", "body_artist_01", "body_scientist_01", "body_ballerina_01",
  "body_builder_01", "body_farmer_01", "body_athlete_01", "body_musician_01",
  "body_anos_base_01", "body_anos_demon_01"];

/** id hợp lệ cho từng trường của pet. */
export const PET_FIELDS = {
  animal: ["nebula", "kitsune", "slime", "dragon", "astrobun", "jelly", "dracat",
    "dog", "cat", "rabbit", "hamster", "panda", "fox"],
  tint: ["sea", "galaxy", "rose", "mint", "sunset", null],
  shirt: ["red", "blue", "yellow", "green", "pink", "stripe", null],
  glasses: ["round", "square", "sun", "heart", null],
  hat: ["party", "crown", "beanie", "chef", "flower", null],
  neck: ["bow", "scarf", "bell", null],
};

export const PET_DEFAULT = {
  animal: "nebula",
  tint: null,
  shirt: null,
  glasses: null,
  hat: null,
  neck: null,
};

function cleanByFields(src, fields, defaults, withAvatar) {
  const out = {};
  for (const [key, allowed] of Object.entries(fields)) {
    let v = src[key];
    if (withAvatar && key === "body" && AVATAR_BODY_ALIASES[v]) v = AVATAR_BODY_ALIASES[v];
    /* null chỉ giữ khi allowlist cho phép bỏ trống lớp đó. */
    const ok = v === null ? allowed.includes(null) : typeof v === "string" && allowed.includes(v);
    out[key] = ok ? v : defaults[key];
  }
  if (!withAvatar) return out;

  /* Thân không nhận nhóm linh kiện nào thì xóa lớp đó: lớp tuỳ chọn về null,
   * lớp bắt buộc (da/mặt/tóc) về mặc định — khớp `sanitizeKid` của frontend. */
  const slots = AVATAR_BODY_SLOTS[out.body] || [];
  for (const key of Object.keys(out)) {
    if (key === "body" || slots.includes(key)) continue;
    out[key] = fields[key].includes(null) ? null : defaults[key];
  }
  /* Mặc váy thì không có quần. */
  if (out.dress) out.pants = null;
  /* body_01 không vẽ thân/chân bằng da → bỏ trống là hồ sơ thành nhân vật khuyết.
   * Thân đã tự mặc đủ (chân trần / bộ đồ anh hùng) thì null là ý người chơi. */
  if (!AVATAR_SELF_CLOTHED_BODIES.includes(out.body)) {
    if (slots.includes("shoes") && out.shoes === null) out.shoes = defaults.shoes;
    if (!out.dress) {
      if (slots.includes("shirt") && out.shirt === null) out.shirt = defaults.shirt;
      if (slots.includes("pants") && out.pants === null) out.pants = defaults.pants;
    }
  }
  return out;
}

/**
 * Lọc `avatar` từ client. Trả về null nếu không phải object.
 * Bỏ qua `updatedAt` của client — server tự đóng dấu thời gian.
 */
export function sanitizeAvatar(src) {
  if (!src || typeof src !== "object" || Array.isArray(src)) return null;
  return syncSelection(cleanByFields(src, AVATAR_FIELDS, AVATAR_DEFAULT, true), src);
}

/** Lọc `pet` từ client. Trả về null nếu không phải object. */
export function sanitizePet(src) {
  if (!src || typeof src !== "object" || Array.isArray(src)) return null;
  return syncSelection(cleanByFields(src, PET_FIELDS, PET_DEFAULT, false), src);
}

/**
 * Bản gọn của bộ đồ để TRẢ API (Nguyên chốt 2026-12-10: JSON /auth/me
 * ngắn gọn, dễ nhìn): mã lựa chọn `c`/`m` lên đầu, bỏ field đang null
 * (lớp không mặc), `updatedAt` ở cuối cho client so bản mới/cũ khi gộp
 * với localStorage. Client sanitize lại khi đọc nên field thiếu tự về
 * mặc định/null — không mất thông tin. Chỉ dùng cho response; bản lưu
 * DB giữ nguyên dạng đầy đủ của sanitizeAvatar/sanitizePet.
 */
export function compactOutfit(clean, updatedAt) {
  if (!clean) return null;
  const out = {};
  if (clean.c != null) out.c = clean.c;
  out.m = clean.m ?? 0;
  for (const [key, value] of Object.entries(clean)) {
    if (key === "c" || key === "m" || value == null) continue;
    out[key] = value;
  }
  if (updatedAt) out.updatedAt = updatedAt;
  return out;
}

/* ── Lựa chọn nhân vật 2D bằng MÃ SỐ ──────────────────────────────────
 * Trên API, lựa chọn nhân vật của avatar/pet chỉ còn hai field số:
 *   `c` — mã nhân vật (null = không dùng nhân vật 2D riêng)
 *   `m` — mã chế độ: 0 = 2D hiện tại (SVG), 1 = 2D Bản 3
 * (3D là BETA DEMO chỉ xem nên không có mã, không lưu.)
 * Payload gọn, người dùng mở API chỉ thấy số; bảng mã nằm ở đây và ở
 * `PIXEL_CHARACTER_CODES` phía client (src/lib/pixelCharacters.js) —
 * hai bảng phải khớp từng dòng. Mã gán cố định theo nhân vật, thêm
 * nhân vật mới thì cấp mã tiếp theo của dải, không đổi mã cũ:
 *   1 = Sao Vàng · 101–147 = avatar Bản 3 · 201–213 = pet Bản 3. */
export const CHARACTER_CODES = {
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

const CODE_TO_CHARACTER = Object.fromEntries(
  Object.entries(CHARACTER_CODES).map(([id, code]) => [code, id])
);

/* Nhân vật ĐÃ XOÁ (Người Gốc, xoá 2026-12-09): lựa chọn cũ đã lưu
 * bằng mã 101/102 hay tên chữ base_boy/base_girl tự chuyển sang
 * nhân vật tương đương còn lại (Bé Trai/Bé Gái) khi chuẩn hoá —
 * khớp với PIXEL_LEGACY_*_ALIASES phía client. */
const LEGACY_CODE_ALIASES = { 101: "01_v3", 102: "girl_v3" };
const LEGACY_ID_ALIASES = { base_boy: "01_v3", base_girl: "girl_v3" };

/* Chuẩn hoá lựa chọn nhân vật về đúng cặp { c, m }:
 * - Nhận cả dạng mã số mới ({ c, m }) lẫn dạng chữ đời cũ
 *   ({ pixelCharacter, characterMode }) — hồ sơ cũ và client cũ vẫn
 *   đọc/ghi được, bản lưu ra luôn là mã số.
 * - m = 0 (2D hiện tại) thì c luôn null (gỡ nhân vật Bản 3).
 * - Thiếu m thì suy từ c: có nhân vật là 1, không có là 0 — vào lại
 *   luôn nhận đúng chế độ đã chọn. */
function syncSelection(out, src) {
  let code = null;
  if (typeof src?.c === "number" && CODE_TO_CHARACTER[src.c]) code = src.c;
  else if (typeof src?.c === "number" && LEGACY_CODE_ALIASES[src.c]) {
    code = CHARACTER_CODES[LEGACY_CODE_ALIASES[src.c]];
  } else if (typeof src?.pixelCharacter === "string" && CHARACTER_CODES[src.pixelCharacter]) {
    code = CHARACTER_CODES[src.pixelCharacter];
  } else if (typeof src?.pixelCharacter === "string" && LEGACY_ID_ALIASES[src.pixelCharacter]) {
    code = CHARACTER_CODES[LEGACY_ID_ALIASES[src.pixelCharacter]];
  }
  let m = null;
  if (src?.m === 0 || src?.m === 1) m = src.m;
  else if (src?.characterMode === "svg") m = 0;
  else if (src?.characterMode === "v3") m = 1;
  if (m === 0) code = null;
  else if (m == null) m = code ? 1 : 0;
  out.c = code;
  out.m = m;
  return out;
}
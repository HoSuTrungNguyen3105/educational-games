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
    "body_cowboy_01", "body_artist_01", "body_scientist_01", "body_ballerina_01"],
  skin: ["s1", "s2", "s3", "s4"],
  face: ["face_01", "face_02", "face_03", "face_04", "face_05"],
  hair: ["hair_01", "hair_02", "hair_03", "hair_04", "hair_05", "hair_06", "hair_07", "hair_08", "hair_09", "hair_10", "hair_11", "hair_12", "hair_13", "hair_14"],
  hairColor: ["nâu", "đen", "vàng", "nâuSáng", "đỏ", "xanh", "tím", "bạc"],
  shirt: ["white", "red", "blue", "yellow", "green", "pink", "purple", "orange", "gi_orange", "uniform", "hoodie", "astro", "tee_star", "tee_dino", null],
  dress: ["pink", "red", "yellow", "blue", "purple", "mint", "princess", "sailor", "jean_dress", null],
  pants: ["jeans", "black", "khaki", "redshort", "skirt_pink", "skirt_mint", "gi_pants", "jeans_cuff", "sport_shorts", "overalls", null],
  shoes: ["white", "red", "blue", "black", "pink", "martial", "glow", "hero_boots", "doll", "sandals", null],
  glasses: ["glasses_01", "glasses_02", "glasses_03", "glasses_04", "glasses_05", "glasses_06", "glasses_07", "glasses_08", null],
  hat: ["hat_01", "hat_02", "hat_03", "hat_04", "hat_05", "hat_06", "hat_07", "hat_08", "hat_09", "hat_10", "hat_11", "hat_12", null],
  acc: ["acc_01", "acc_02", "acc_03", "acc_04", "acc_05", "acc_06", "acc_07", "acc_08", "acc_09", "acc_10", "acc_11", "acc_12", "acc_13", null],
  /* Nhân vật pixel của agent-sprite-forge — khớp PIXEL_CHARACTER_IDS
   * trong dressUpAvatarData.js và registry src/lib/pixelCharacters.js. */
  pixelCharacter: [null, "star_mascot", "base_boy", "base_girl", "01_v3", "girl_v3", "alien_v3", "artist_v3", "astronaut_v3", "ballerina_v3", "chef_v3", "cowboy_v3", "cyborg_v3", "dino_v3", "doctor_v3", "dragon_v3", "elf_v3", "fairy_v3", "firefighter_v3", "genie_v3", "ghost_v3", "ghost_halloween_v3", "kaiju_v3", "knight_v3", "mermaid_v3", "pilot_v3", "pirate_v3", "police_v3", "popstar_v3", "prince_v3", "princess_v3", "rider_v3", "robot_v3", "samurai_v3", "santa_v3", "scientist_v3", "skeleton_v3", "snowman_v3", "superman_v3", "teacher_v3", "vampire_v3", "werewolf_v3", "witch_v3", "astrobun", "cat", "dog", "dracat", "dragon", "fox", "hamster", "jelly", "kitsune", "nebula", "panda", "rabbit", "slime"],
  /* Chế độ nhân vật bé đã chọn ở Tùy chỉnh Avatar: "svg" = 2D hiện tại,
   * "v3" = 2D Bản 3. API lưu lại để vào lại nhận đúng chế độ đã chọn;
   * 3D là BETA DEMO chỉ xem nên không lưu. */
  characterMode: ["svg", "v3"],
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
  pixelCharacter: null,
  characterMode: "svg",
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
  "body_cowboy_01", "body_artist_01", "body_scientist_01", "body_ballerina_01"];

/** id hợp lệ cho từng trường của pet. */
export const PET_FIELDS = {
  animal: ["nebula", "kitsune", "slime", "dragon", "astrobun", "jelly", "dracat",
    "dog", "cat", "rabbit", "hamster", "panda", "fox"],
  tint: ["sea", "galaxy", "rose", "mint", "sunset", null],
  shirt: ["red", "blue", "yellow", "green", "pink", "stripe", null],
  glasses: ["round", "square", "sun", "heart", null],
  hat: ["party", "crown", "beanie", "chef", "flower", null],
  neck: ["bow", "scarf", "bell", null],
  pixelCharacter: [null, "star_mascot", "base_boy", "base_girl", "01_v3", "girl_v3", "alien_v3", "artist_v3", "astronaut_v3", "ballerina_v3", "chef_v3", "cowboy_v3", "cyborg_v3", "dino_v3", "doctor_v3", "dragon_v3", "elf_v3", "fairy_v3", "firefighter_v3", "genie_v3", "ghost_v3", "ghost_halloween_v3", "kaiju_v3", "knight_v3", "mermaid_v3", "pilot_v3", "pirate_v3", "police_v3", "popstar_v3", "prince_v3", "princess_v3", "rider_v3", "robot_v3", "samurai_v3", "santa_v3", "scientist_v3", "skeleton_v3", "snowman_v3", "superman_v3", "teacher_v3", "vampire_v3", "werewolf_v3", "witch_v3", "astrobun", "cat", "dog", "dracat", "dragon", "fox", "hamster", "jelly", "kitsune", "nebula", "panda", "rabbit", "slime"],
  /* Chế độ nhân vật như avatar: "svg" | "v3" (3D BETA không lưu). */
  characterMode: ["svg", "v3"],
};

export const PET_DEFAULT = {
  animal: "nebula",
  tint: null,
  shirt: null,
  glasses: null,
  hat: null,
  neck: null,
  pixelCharacter: null,
  characterMode: "svg",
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
    if (key === "body" || key === "pixelCharacter" || key === "characterMode" || slots.includes(key)) continue;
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
  return syncCharacterMode(cleanByFields(src, AVATAR_FIELDS, AVATAR_DEFAULT, true), src);
}

/** Lọc `pet` từ client. Trả về null nếu không phải object. */
export function sanitizePet(src) {
  if (!src || typeof src !== "object" || Array.isArray(src)) return null;
  return syncCharacterMode(cleanByFields(src, PET_FIELDS, PET_DEFAULT, false), src);
}

/* Giữ `characterMode` khớp với `pixelCharacter` trong bản đã lưu:
 * client gửi kèm characterMode thì theo đúng mode đó (mode "svg" là
 * gỡ nhân vật Bản 3); client cũ không gửi thì suy từ pixelCharacter —
 * có nhân vật Bản 3 là "v3", không có là "svg". Nhờ vậy vào lại luôn
 * nhận đúng model đã chọn, kể cả từ client đời cũ. */
function syncCharacterMode(out, src) {
  const sent = src && (src.characterMode === "svg" || src.characterMode === "v3") ? src.characterMode : null;
  if (sent === "svg") {
    out.characterMode = "svg";
    out.pixelCharacter = null;
  } else if (sent === "v3") {
    out.characterMode = "v3";
  } else {
    out.characterMode = out.pixelCharacter ? "v3" : "svg";
  }
  return out;
}
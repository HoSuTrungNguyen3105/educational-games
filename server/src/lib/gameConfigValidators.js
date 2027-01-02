// Validate cấu hình JSON admin lưu qua PUT /api/game-configs/:key cho các
// key có bề mặt quản trị riêng. Trước đây server nhận mọi object: một JSON
// sai (paste nhầm, client cũ) ghi đè bản tốt và game/trang học sinh chỉ
// còn cách tự fallback. Nay key nào có validator thì sai là 400, không ghi.
//
// Mỗi validator trả { errors: string[], value } — value là bản đã chuẩn
// hoá (cắt chuỗi, ép số, bỏ field lạ) để thứ lưu xuống đúng thứ client đọc.

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const HEX = /^#[0-9a-fA-F]{6}$/;

/* ── Vòng quay may mắn (key "spin-wheel") ────────────────────────────
   Ô thưởng cố định id/thứ tự như mặc định client (src/lib/spinWheel.js):
   admin sửa nhãn/xu/weight/màu/ảnh, không thêm/xoá ô để vòng 8 ô và
   nhiệm vụ PLAY_23 (ô hiếm, cố định 100 xu) không lệch nhau. */
export const SPIN_WHEEL_KEY = "spin-wheel";
const SPIN_SEGMENT_IDS = ["coin_5", "coin_10", "coin_15", "coin_20", "coin_30", "coin_50", "play_23", "coin_0"];

export function validateSpinWheelConfig(values) {
  const errors = [];
  if (!isObj(values) || !Array.isArray(values.segments)) {
    return { errors: ['Cấu hình vòng quay phải có "segments" là mảng ô thưởng'], value: null };
  }
  if (values.segments.length !== SPIN_SEGMENT_IDS.length) {
    errors.push(`Vòng quay phải có đúng ${SPIN_SEGMENT_IDS.length} ô thưởng`);
  }
  const segments = values.segments.map((seg, i) => {
    const at = `Ô ${i + 1}`;
    if (!isObj(seg)) { errors.push(`${at}: phải là object`); return null; }
    const id = str(seg.id, 40);
    if (id !== SPIN_SEGMENT_IDS[i]) errors.push(`${at}: id phải là "${SPIN_SEGMENT_IDS[i]}" (không đổi thứ tự ô)`);
    const label = str(seg.label, 30);
    if (!label) errors.push(`${at}: thiếu nhãn`);
    const coins = Number(seg.coins);
    if (!Number.isInteger(coins) || coins < 0 || coins > 1000) errors.push(`${at}: xu phải là số nguyên 0–1000`);
    if (id === "play_23" && coins !== 100) errors.push(`${at}: ô HIẾM cố định 100 xu (nhiệm vụ PLAY_23)`);
    const weight = Number(seg.weight);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) errors.push(`${at}: weight phải > 0 và ≤ 1000`);
    const color = str(seg.color, 7);
    if (!HEX.test(color)) errors.push(`${at}: màu phải dạng #rrggbb`);
    const imageRaw = str(seg.image || seg.imageUrl || seg.icon, 500);
    const image = imageRaw && (/^https?:\/\//.test(imageRaw) || imageRaw.startsWith("/")) ? imageRaw : (imageRaw ? `/${imageRaw}` : "");
    const icon = image;
    if (image && !(/^https?:\/\/[^\s]{4,500}$/.test(image) || /^[a-zA-Z0-9._/-]{1,200}\.(svg|png|webp|jpg|jpeg)$/.test(image))) errors.push(`${at}: ảnh phải là URL Thư viện ảnh hoặc file ảnh hệ thống`);
    return {
      id, label, coins, weight, color, icon, ...(image ? { image, imageUrl: image } : {}),
      ...(id === "play_23" ? { jackpot: true, rarity: "rare" } : {}),
    };
  });
  const dailySpins=values.dailySpins===undefined?3:Number(values.dailySpins); if(!Number.isInteger(dailySpins)||dailySpins<0||dailySpins>20)errors.push("Lượt mỗi ngày phải là số nguyên 0–20"); const eligibleRoles=Array.isArray(values.eligibleRoles)?[...new Set(values.eligibleRoles.filter(r=>["student","teacher","parent","admin"].includes(r)))]:["student"]; if(!eligibleRoles.length)errors.push("Chọn ít nhất một vai được quay"); return { errors, value: errors.length ? null : { segments, dailySpins, eligibleRoles, enabled: values.enabled!==false } };
}

/* ── Vật phẩm avatar (key "avatar-items") ────────────────────────────
   Overlay sửa tên hiển thị + ẩn khỏi modal chọn đồ. Hình vẽ vẫn nằm ở
   registry frontend theo id nên chỉ nhận { overrides: { "field:id":
   { label?, hidden? } } }; id lạ bị bỏ qua phía client, nhưng vẫn chặn
   field lạ/chuỗi quá dài ở đây để kho config không thành bãi rác. */
export const AVATAR_ITEMS_KEY = "avatar-items";
const AVATAR_FIELDS = new Set([
  "body", "skin", "face", "hair", "hairColor", "shirt", "dress",
  "pants", "shoes", "hat", "glasses", "acc",
]);

export function validateAvatarItemsConfig(values) {
  const errors = [];
  if (!isObj(values) || !isObj(values.overrides)) {
    return { errors: ['Cấu hình vật phẩm avatar phải có "overrides" là object'], value: null };
  }
  const entries = Object.entries(values.overrides);
  if (entries.length > 500) errors.push("Tối đa 500 vật phẩm được sửa");
  const overrides = {};
  for (const [key, raw] of entries) {
    const [field, ...rest] = String(key).split(":");
    const id = rest.join(":");
    if (!AVATAR_FIELDS.has(field) || !/^[a-zA-Z0-9_-]{1,60}$/.test(id)) {
      errors.push(`Khoá vật phẩm không hợp lệ: "${key}"`);
      continue;
    }
    if (!isObj(raw)) { errors.push(`"${key}": phải là object { label, hidden }`); continue; }
    const label = str(raw.label, 60);
    const hidden = raw.hidden === true;
    if (!label && !hidden) continue; // override rỗng = về mặc định, không lưu
    overrides[key] = { ...(label ? { label } : {}), ...(hidden ? { hidden: true } : {}) };
  }
  return { errors, value: errors.length ? null : { overrides } };
}

/* ── Vườn Thủ Hộ (key "plantvsanimal") ───────────────────────────────
   Mirror luật validateVth() phía client/game: levels ≥ 1, rows 3–6,
   cây/quái tham chiếu phải tồn tại (mặc định nhúng trong game + bản
   admin khai thêm), timeline có t ≥ 0 và row hợp lệ. */
export const VTH_KEY = "plantvsanimal";
const VTH_DEFAULT_MONSTERS = ["worm", "beetle", "locust", "rat", "snail", "boss", "zombie", "zombieCone", "bat", "vampire", "vampLord"];
const VTH_DEFAULT_PLANTS = ["sunflower", "shooter", "wall", "bomb", "ice", "mine", "repeater", "gatling", "threepeater", "chili", "garlic", "peashooter", "firepea", "sniper"];
const VTH_PLANT_KINDS = new Set(["producer", "shooter", "wall", "bomb", "lane", "mine"]);

export function validateVthConfig(values) {
  const errors = [];
  if (!isObj(values)) return { errors: ["Cấu hình Vườn Thủ Hộ phải là object JSON"], value: null };
  if (!Array.isArray(values.levels) || !values.levels.length) {
    errors.push('"levels" phải là mảng có ít nhất 1 màn');
  }
  if (Array.isArray(values.levels) && values.levels.length > 100) errors.push("Tối đa 100 màn");
  const monsters = new Set(VTH_DEFAULT_MONSTERS);
  if (values.monsters !== undefined) {
    if (!isObj(values.monsters)) errors.push('"monsters" phải là object');
    else for (const [id, m] of Object.entries(values.monsters)) {
      monsters.add(id);
      if (!isObj(m)) { errors.push(`Quái "${id}": phải là object`); continue; }
      if (m.hp !== undefined && !(Number(m.hp) > 0)) errors.push(`Quái "${id}": "hp" phải > 0`);
      if (m.speed !== undefined && !(Number(m.speed) > 0)) errors.push(`Quái "${id}": "speed" phải > 0 (ô/giây)`);
    }
  }
  const plants = new Set(VTH_DEFAULT_PLANTS);
  if (values.plants !== undefined) {
    if (!isObj(values.plants)) errors.push('"plants" phải là object');
    else for (const [id, p] of Object.entries(values.plants)) {
      plants.add(id);
      if (!isObj(p)) { errors.push(`Cây "${id}": phải là object`); continue; }
      if (p.kind !== undefined && !VTH_PLANT_KINDS.has(p.kind)) errors.push(`Cây "${id}": "kind" không hợp lệ`);
      if (p.cost !== undefined && !(Number(p.cost) >= 0)) errors.push(`Cây "${id}": "cost" phải >= 0`);
    }
  }
  (Array.isArray(values.levels) ? values.levels : []).forEach((level, i) => {
    const at = `Màn ${i + 1}`;
    if (!isObj(level)) { errors.push(`${at}: phải là object`); return; }
    const rows = level.rows === undefined ? 5 : level.rows;
    if (!Number.isInteger(rows) || rows < 3 || rows > 6) errors.push(`${at}: "rows" phải là số nguyên 3–6`);
    if (!Array.isArray(level.plants) || !level.plants.length) errors.push(`${at}: thiếu "plants"`);
    else level.plants.forEach((p) => { if (!plants.has(p)) errors.push(`${at}: cây "${p}" không tồn tại`); });
    if (!Array.isArray(level.timeline) || !level.timeline.length) { errors.push(`${at}: thiếu "timeline"`); return; }
    if (level.timeline.length > 500) errors.push(`${at}: tối đa 500 sự kiện`);
    level.timeline.forEach((event, j) => {
      const eat = `${at}, sự kiện #${j + 1}`;
      if (!isObj(event)) { errors.push(`${eat}: phải là object`); return; }
      if (typeof event.t !== "number" || event.t < 0) errors.push(`${eat}: "t" phải là số giây >= 0`);
      const specs = Array.isArray(event.spawn) ? event.spawn : (event.monster ? [event] : null);
      if (!specs && !event.banner) errors.push(`${eat}: cần "monster" hoặc "spawn"`);
      (specs || []).forEach((s) => {
        if (!isObj(s) || !monsters.has(s.monster)) errors.push(`${eat}: quái "${s?.monster}" không tồn tại`);
        const row = s?.row;
        if (row !== undefined && !(row === "random" || row === "all" || (Number.isInteger(row) && row >= 1 && row <= rows))) {
          errors.push(`${eat}: "row" phải là 1..${rows}, "random" hoặc "all"`);
        }
        if (s?.count !== undefined && !(Number.isInteger(s.count) && s.count >= 1 && s.count <= 100)) {
          errors.push(`${eat}: "count" phải là số nguyên 1–100`);
        }
      });
    });
  });
  return { errors, value: errors.length ? null : values };
}

const VALIDATORS = {
  [SPIN_WHEEL_KEY]: validateSpinWheelConfig,
  [AVATAR_ITEMS_KEY]: validateAvatarItemsConfig,
  [VTH_KEY]: validateVthConfig,
};

/** Validator theo key (null nếu key tự do như trước). */
export function validateGameConfig(key, values) {
  const fn = VALIDATORS[String(key || "").toLowerCase()];
  return fn ? fn(values) : { errors: [], value: values };
}

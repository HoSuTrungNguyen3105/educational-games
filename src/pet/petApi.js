// lib/petApi.js
//
// Thú cưng: đồng bộ với API, fallback về localStorage khi chưa đăng nhập / mất mạng.
//
//   server : GET/PUT /api/users/me/pet, POST /api/users/me/pet/exp|mood|reset
//            (cấp / EXP / tâm tính — đã gộp từ /api/pet cũ vào API hồ sơ)
//   client : localStorage `edu_pet_v2` (khách) / `edu_pet_v2.u<id>` (theo tài
//            khoản) — cache để mở app tức thì, và chỗ lưu khi offline.
//
// HAI NGUỒN DỮ LIỆU, MỘT NGUỒN HIỂN THỊ.
//   `species` / `color` / `outfits` là phần "nurture" cũ trong `userPets`, vẫn
//   về từ API cho trang quản lý danh mục. Cái mà app VẼ là `look` — bộ đồ
//   DressUp (animal + shirt/glasses/hat/neck) mà trang Profile và game
//   "Tiệm thay đồ thú cưng" lưu vào hồ sơ. Trước đây hai bên không biết nhau nên
//   sửa pet trong Profile xong ra home vẫn thấy con chó mặc định.
//
//   • GET /api/users/me/pet trả kèm `look` (đọc từ `users.pet`) → lưu vào `lookRemote`.
//   • `look` = bản chọn ra từ `lookRemote` và cache máy `eg-outfit-pet-v1`, theo
//     đúng `resolveOutfit()` của trang Profile → hai nơi không thể hiện khác nhau.
//   • Đổi diện mạo: saveLook() → PUT /api/auth/me { pet } + cache máy.
//   • Đổi tên / loài legacy: updateLook() → PUT /api/users/me/pet.

import { useSyncExternalStore } from "react";
import { API_BASE, userService, getStoredSessionToken } from "../services/api.js";
import { useUserAuthStore } from "../stores/userAuth.store.js";
import { outfitName, resolveOutfit, sanitizeFor, writeLocalOutfit } from "../lib/dressUpAvatar.js";

const KEY = "edu_pet_v2";
const OUTFIT_SLOTS = ["hat", "scarf", "glasses", "shirt", "bow", "cape", "backpack"];
/** Tên mặc định cũ (trước 2026-11) — coi như "chưa đặt tên" để nâng lên tên mới. */
const LEGACY_DEFAULT_NAME = "Cún của tôi";

const emptyOutfits = () => Object.fromEntries(OUTFIT_SLOTS.map((s) => [s, null]));

/** Giống hệt server/src/services/petService.js buildDefault() */
export const PET_DEFAULT = {
  species: "dog",
  name: "Cún của tôi",
  color: "cream",
  outfits: emptyOutfits(),
  level: 1,
  exp: 0,
  expNeeded: 200,
  mood: "happy",
  bonded: 10,
  totalCorrect: 0,
  totalWrong: 0,
  // `lookRemote`: hồ sơ server trả về; `look`: bản đang hiển thị (null = chưa
  // chọn gì, chỗ vẽ tự rơi về bộ mặc định của EG_DRESSUP).
  lookRemote: null,
  look: null,
  // Khối chăm sóc hằng ngày — khớp buildDefaultCare() phía server.
  care: {
    hunger: 60,
    happiness: 80,
    energy: 90,
    weightKg: 2.4,
    weightYesterdayKg: 2.4,
    foodStock: { thuong: 12, dinhduong: 6, caocap: 2 },
    careDay: { date: null, fed: 0, cuddled: 0 },
    lastCareAt: null,
  },
};

/**
 * Danh mục thức ăn — PHẢI khớp FOODS phía server
 * (server/src/services/petService.js). Đổi giá/tác dụng thì sửa cả hai nơi.
 */
export const FOODS = [
  { id: "thuong", name: "Thức ăn hạt (Thường)", price: 30, hunger: 20, happiness: 2, weight: 0.02, image: "pet-food-thuong.svg" },
  { id: "dinhduong", name: "Thức ăn hạt (Dinh dưỡng)", price: 80, hunger: 35, happiness: 4, weight: 0.03, image: "pet-food-dinh-duong.svg" },
  { id: "caocap", name: "Thức ăn hạt (Cao cấp)", price: 150, hunger: 55, happiness: 8, weight: 0.05, image: "pet-food-cao-cap.svg" },
];
export const foodById = (id) => FOODS.find((f) => f.id === id) || null;

/** Ngày hôm nay "YYYY-MM-DD" theo giờ Việt Nam (cho careDay phía client). */
function careTodayKey() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  }
}

const clampCareClient = (v, fallback) =>
  v == null || Number.isNaN(Number(v)) ? fallback : Math.max(0, Math.min(100, Math.round(Number(v))));

/**
 * Chuẩn hoá khối care từ server/cache: server trả thiếu (bản cũ) thì giữ
 * nguyên bản đang có trong state, không để trang /pet mất chỉ số chăm sóc.
 */
function normalizeCare(rawCare, prevCare) {
  const base = prevCare || PET_DEFAULT.care;
  if (!rawCare || typeof rawCare !== "object") return base;
  const today = careTodayKey();
  const rawDay = rawCare.careDay && typeof rawCare.careDay === "object" ? rawCare.careDay : {};
  const sameDay = rawDay.date === today;
  return {
    hunger: clampCareClient(rawCare.hunger, base.hunger),
    happiness: clampCareClient(rawCare.happiness, base.happiness),
    energy: clampCareClient(rawCare.energy, base.energy),
    weightKg: rawCare.weightKg != null ? Math.round(Number(rawCare.weightKg) * 100) / 100 : base.weightKg,
    weightYesterdayKg: rawCare.weightYesterdayKg != null
      ? Math.round(Number(rawCare.weightYesterdayKg) * 100) / 100
      : base.weightYesterdayKg,
    foodStock: {
      thuong: Math.max(0, Math.floor(Number(rawCare.foodStock?.thuong ?? base.foodStock.thuong)) || 0),
      dinhduong: Math.max(0, Math.floor(Number(rawCare.foodStock?.dinhduong ?? base.foodStock.dinhduong)) || 0),
      caocap: Math.max(0, Math.floor(Number(rawCare.foodStock?.caocap ?? base.foodStock.caocap)) || 0),
    },
    careDay: sameDay
      ? { date: today, fed: Math.max(0, Math.floor(Number(rawDay.fed)) || 0), cuddled: Math.max(0, Math.floor(Number(rawDay.cuddled)) || 0) }
      : { date: today, fed: 0, cuddled: 0 },
    lastCareAt: rawCare.lastCareAt || base.lastCareAt || null,
  };
}

/** Catalog dự phòng khi API chưa trả về (chặn mạng, server lỗi). */
export const CATALOG_FALLBACK = {
  species: [
    { id: "dog", name: "Chó", emoji: "🐶", art: "svg", minLevel: 1, trait: "Nhanh nhẹn · Trung thành", desc: "Bạn đồng hành trung thành." },
    { id: "cat", name: "Mèo", emoji: "🐱", art: null, minLevel: 1, trait: "Nhanh nhẹn · Độc lập", desc: "Kiêu ngạo nhưng mê ngủ." },
    { id: "bird", name: "Chim", emoji: "🐦", art: null, minLevel: 4, trait: "Giọng hát · Sức bật", desc: "Hót hay, thích được khen." },
    { id: "fish", name: "Cá", emoji: "🐟", art: null, minLevel: 6, trait: "Bình tĩnh · Kiên nhẫn", desc: "Luôn bình tĩnh." },
    { id: "monkey", name: "Khỉ", emoji: "🐵", art: null, minLevel: 8, trait: "Nghịch ngợm · Tò mò", desc: "Tò mò, thích bắt chước." },
  ],
  colors: [
    { id: "cream", name: "Kem", body: "#F4AF66" }, { id: "brown", name: "Nâu", body: "#A9714B" },
    { id: "black", name: "Đen", body: "#4A4A55" }, { id: "white", name: "Trắng", body: "#F5F5F7" },
    { id: "orange", name: "Cam", body: "#F08A3C" }, { id: "gray", name: "Xám", body: "#9AA3B2" },
    { id: "pink", name: "Hồng", body: "#F49BC1" }, { id: "yellow", name: "Vàng", body: "#F7C948" },
    { id: "mint", name: "Xanh mint", body: "#6FCF97" }, { id: "sky", name: "Xanh", body: "#5AA9E6" },
  ],
  moods: {
    happy: { label: "Đang vui", emoji: "💛" }, excited: { label: "Rất hào hứng", emoji: "🎉" },
    hungry: { label: "Đói rồi", emoji: "🍽️" }, sleepy: { label: "Muốn ngủ", emoji: "😴" },
    sad: { label: "Buồn", emoji: "💙" },
  },
  // Danh mục trang phục dự phòng — khớp id trong data/petAssets.js.
  // Chỉ gồm món có SVG thật; `minLevel` vẫn áp dụng để khách không "mở khoá" hết.
  outfits: [
    { id: "hat-cap",            slot: "hat",      name: "Mũ lưỡi trai",      minLevel: 1 },
    { id: "backpack_adventure_01", slot: "backpack", name: "Ba lô phiêu lưu", minLevel: 3 },
    { id: "bow_pink_01",         slot: "bow",      name: "Nơ hồng",           minLevel: 4 },
    { id: "scarf_red_01",        slot: "scarf",    name: "Khăn quàng đỏ",    minLevel: 5 },
    { id: "glasses_round_01",    slot: "glasses",  name: "Kính tròn",         minLevel: 6 },
    { id: "shirt_student_01",    slot: "shirt",    name: "Áo học sinh",       minLevel: 7 },
    { id: "hat_crown_01",        slot: "hat",      name: "Vương miện",        minLevel: 8 },
    { id: "hat_wizard_01",       slot: "hat",      name: "Mũ phù thủy",       minLevel: 10 },
    { id: "cape_hero_01",        slot: "cape",     name: "Áo choàng anh hùng", minLevel: 11 },
  ],
  slots: OUTFIT_SLOTS,
};

const MOOD_LABELS = {
  happy: "Đang vui", excited: "Rất hào hứng", hungry: "Đói rồi",
  sleepy: "Muốn ngủ", sad: "Buồn",
};
export const PET_MOODS = CATALOG_FALLBACK.moods;

const PET_TIPS = [
  "Cùng nhau khám phá thế giới tri thức nhé!",
  "Trả lời đúng đi, tôi hâm mộ bạn lắm!",
  "Mỗi câu đúng là một chiếc lá mới~",
  "Bạn học chăm quá đi!",
  "Nghỉ giải lao chút đi mà 🐾",
];

// ── State ───────────────────────────────────────────────────────────────────

/**
 * Cache theo từng tài khoản.
 *
 * Một key dùng chung cho cả máy nghĩa là đăng xuất rồi đăng nhập hồ sơ khác vẫn
 * thấy Lv/EXP/tên thú cưng của người trước (chờ `GET /api/users/me/pet` về mới đổi).
 * Khách (chưa đăng nhập) giữ nguyên key cũ `edu_pet_v2`.
 */
const ownerUid = (authState) => {
  const id = authState?.user?.id;
  return id == null ? "" : String(id);
};
let _uid = "";
const cacheKey = () => (_uid ? `${KEY}.u${_uid}` : KEY);

function readCache() {
  try {
    const raw = localStorage.getItem(cacheKey());
    if (raw) return normalize(JSON.parse(raw));
  } catch { /* ignore */ }
  return { ...PET_DEFAULT, outfits: emptyOutfits() };
}

/**
 * Chọn bản diện mạo để hiển thị: hồ sơ server hay cache máy — bản mới hơn thắng.
 * Dùng luôn `resolveOutfit()` của trang Profile nên hai màn hình không thể hiện
 * hai con thú khác nhau được nữa.
 */
function resolveLook(remote) {
  try {
    return resolveOutfit(null, remote, { serverIsTruth: Boolean(remote) }).pet.value;
  } catch {
    // Chưa nạp được data SVG → để null, chỗ vẽ tự về bộ mặc định.
    return null;
  }
}

/**
 * @param {object} p      payload mới (response API hoặc state đang có)
 * @param {object} [prev] state trước — `look` không đổi ở các response không có
 *                        trường này (PUT tên, exp, mood) nên phải giữ bản cũ.
 */
function normalize(p, prev) {
  const raw = p || {};
  const hasRemote = Object.prototype.hasOwnProperty.call(raw, "lookRemote");
  const hasLook = Object.prototype.hasOwnProperty.call(raw, "look");
  const lookRemote =
    hasRemote ? raw.lookRemote : hasLook ? raw.look : (prev?.lookRemote ?? null) || null;
  // Tên mặc định cũ "Bồng" (bản cache trên máy) được nâng lên tên mặc định mới
  // để bé đã có thú cưng từ trước cũng thấy tên mới, không phải đổi tay.
  const name = raw.name == null || raw.name === LEGACY_DEFAULT_NAME ? PET_DEFAULT.name : raw.name;
  return {
    ...PET_DEFAULT,
    ...raw,
    name,
    outfits: { ...emptyOutfits(), ...(raw.outfits || {}) },
    level: Number(raw.level) || 1,
    exp: Number(raw.exp) || 0,
    expNeeded: Number(raw.expNeeded) || PET_DEFAULT.expNeeded,
    care: normalizeCare(raw.care, prev?.care),
    lookRemote,
    look: resolveLook(lookRemote),
  };
}

let state = typeof localStorage !== "undefined" ? readCache() : { ...PET_DEFAULT };
// Danh mục nằm sẵn trong file này — không gọi API.
const listeners = new Set();

function emit() { for (const fn of listeners) fn(state); }

function cache() {
  try { localStorage.setItem(cacheKey(), JSON.stringify(state)); } catch { /* ignore */ }
}

function setState(next) {
  state = normalize(next, state);
  cache();
  emit();
  return state;
}

/**
 * Đổi tài khoản (đăng nhập / đăng xuất / đổi máy) → bỏ bản cache của người cũ
 * ngay lập tức, rồi hỏi server cho người mới. Không làm bước này thì avatar và
 * badge Lv ở góc vẫn là của tài khoản trước trong vài giây đầu.
 */
function rebindOwner(uid) {
  const next = uid == null ? "" : String(uid);
  if (next === _uid) return;
  _uid = next;
  state = readCache();
  emit();
  if (_uid) {
    // Ở trang chủ, pet là một nhóm cache/version của /api/home và được
    // seed qua seedPet() — hoãn lượt gọi /users/me/pet riêng; quá 4 giây
    // chưa thấy seed (/api/home lỗi) thì tự nạp như cũ.
    const onHome = typeof window !== "undefined" && ["", "#", "#/"].includes(window.location.hash);
    if (onHome) {
      clearTimeout(_petSeedTimer);
      _petSeedTimer = setTimeout(() => loadPet(), 4000);
    } else {
      loadPet();
    }
  }
}

let _petSeedTimer = null;

/** Seed pet từ cache/API riêng của nhóm pet — huỷ lượt nạp đang hoãn. */
export function seedPet(remote) {
  clearTimeout(_petSeedTimer);
  if (remote) setState(remote);
  return state;
}

if (typeof window !== "undefined") {
  rebindOwner(ownerUid(useUserAuthStore.getState?.()));
  useUserAuthStore.subscribe?.((s) => rebindOwner(ownerUid(s)));
}

// ── HTTP ────────────────────────────────────────────────────────────────────

function authHeader() {
  const { token } = useUserAuthStore.getState?.() || {};
  // Chế độ BFF: token trong store chỉ là nhãn "bff-managed", KHÔNG phải
  // JWT thật — phiên nằm ở cookie bff_session. Gửi nhãn này làm Bearer
  // thì vô ích (BFF proxy không chuyển tiếp), chỉ gửi khi là token thật.
  if (!token || token === "bff-managed") return {};
  return { Authorization: `Bearer ${token}` };
}

function sessionHeader() {
  // Đường phiên dự phòng cho iOS (Safari/PWA chặn cookie bên-thứ-ba của
  // BFF): api.js lưu session id vào localStorage sau login; gửi kèm để
  // BFF nhận phiên từ header khi cookie không tới được. Xem ghi chú trong
  // services/api.js (SESSION_TOKEN_KEY).
  const t = getStoredSessionToken();
  return t ? { "x-bff-session": t } : {};
}

async function call(path, options = {}) {
  // API_BASE đã chứa sẵn hậu tố /api (xem services/api.js)
  const res = await fetch(`${API_BASE}/api/users/me/pet${path}`, {
    ...options,
    // BẮT BUỘC: phiên đăng nhập nằm ở cookie bff_session của BFF. Thiếu
    // credentials:"include" thì khi frontend ở origin khác (GitHub
    // Pages) trình duyệt không gửi cookie → API trả 401 "Chưa đăng
    // nhập" dù đã đăng nhập (đã tái hiện production 2026-11-29). Mọi
    // module khác đều qua apiFetch (đã có include), riêng petApi tự
    // fetch nên phải tự khai — đây là gốc lỗi.
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...authHeader(),
      ...sessionHeader(),
      ...(options.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.msg || json?.message || `HTTP ${res.status}`);
  return json?.data ?? json;
}

// ── API công khai ───────────────────────────────────────────────────────────

export function getPet() { return state; }
export function getCatalog() { return CATALOG_FALLBACK; }
export function subscribePet(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Hook đọc pet, tự re-render khi pet đổi. */
export function usePet() {
  return useSyncExternalStore(subscribePet, getPet, getPet);
}

/** Lời ngẫu nhiên của pet, đổi theo tâm tính. */
export function randomPetTip() {
  if (state.mood === "sad") return "Tội nghiệp tôi… trả lời đúng vài câu đi đó!";
  return PET_TIPS[Math.floor(Math.random() * PET_TIPS.length)];
}

/** Biểu cảm pet suy từ chỉ số chăm sóc thật (đói/ngủ/buồn/hào hứng/vui). */
export function petExpression(pet = state) {
  const care = pet?.care || {};
  if (Number(care.hunger) < 30 || pet?.mood === "hungry") return { key: "hungry", label: "Đói rồi" };
  if (Number(care.energy) < 30 || pet?.mood === "sleepy") return { key: "sleepy", label: "Muốn ngủ" };
  if (Number(care.happiness) < 35 || pet?.mood === "sad") return { key: "sad", label: "Đang buồn" };
  if (pet?.mood === "excited") return { key: "excited", label: "Rất hào hứng" };
  return { key: "happy", label: "Đang vui" };
}
export function moodLabel(mood = state.mood) {
  return CATALOG_FALLBACK.moods[mood]?.label || MOOD_LABELS[mood] || "Đang vui";
}

/**
 * Tên thú cưng để HIỂN THỊ (chip trang chủ, lời chào) — một nguồn duy
 * nhất với trang Hồ sơ: tên trong catalog theo diện mạo đang chọn
 * (`outfitName`, vd mã c=206 → "Cáo").
 *
 * `pet.name` là tên phần nurture, mặc định "Cún của tôi" bất kể bé đã
 * đổi diện mạo sang cáo/mèo/... nên trang chủ từng hiện "Cún của tôi"
 * cạnh hình cáo trong khi Hồ sơ ghi "Cáo". Chỉ khi bé tự đặt tên riêng
 * (khác tên mặc định cũ/mới) mới ưu tiên tên đó; chưa đặt thì lấy tên
 * catalog của con đang hiển thị.
 */
export function petDisplayName(pet = state) {
  const custom = typeof pet?.name === "string" ? pet.name.trim() : "";
  if (custom && custom !== PET_DEFAULT.name && custom !== LEGACY_DEFAULT_NAME) {
    return custom;
  }
  try {
    // Khách chưa có look trên hồ sơ nhưng icon vẽ từ cache diện mạo máy
    // (vd cáo) — tên phải theo đúng con đang vẽ, không rơi về "Cún".
    const shown = resolveOutfit(null, pet?.look || pet?.lookRemote).pet.value;
    return outfitName("pet", shown) || custom || PET_DEFAULT.name;
  } catch {
    return custom || PET_DEFAULT.name;
  }
}

/**
 * Nạp pet từ server.
 *
 * Danh mục (loài / màu / trang phục) KHÔNG gọi API nữa — luôn dùng
 * `CATALOG_FALLBACK` ngay trong file này. Chỉ còn `GET /api/users/me/pet` cho phần
 * "diện mạo của bé" lưu trên server.
 */
export async function loadPet() {
  try {
    const remote = await call("/");
    if (remote) setState(remote);
  } catch {
    // Chưa đăng nhập hoặc offline → dùng cache. Chỉ báo khi có token
    // mà vẫn lỗi thì mới là sự cố thật.
    if (useUserAuthStore.getState?.()?.token) console.warn("[pet] không tải được pet từ API, dùng cache");
  }
  return state;
}

/**
 * Đổi tên / loài legacy / màu / trang phục legacy — phần `userPets` trên server.
 * Gọi server trước; nếu server từ chối (chưa mở khoá / sai dữ liệu) thì trả về
 * lỗi và KHÔNG đổi state, để UI không hiển thị sai.
 *
 * Muốn đổi thứ mà app thực sự vẽ thì dùng saveLook().
 *
 * @param {object} patch { species?, color?, outfits?, name? }
 */
export async function updateLook(patch) {
  const isLookOnly = patch.species != null || patch.color != null || patch.outfits != null;

  try {
    const remote = await call("/", { method: "PUT", body: JSON.stringify(patch) });
    if (remote) setState(remote);
    return { ok: true, pet: state };
  } catch (e) {
    // Offline hoặc chưa đăng nhập: vẫn cho sửa trên máy, sẽ gửi lên sau
    if (!useUserAuthStore.getState?.()?.token) {
      if (isLookOnly) {
        const sp = CATALOG_FALLBACK.species.find((s) => s.id === (patch.species ?? state.species));
        const col = CATALOG_FALLBACK.colors.find((c) => c.id === (patch.color ?? state.color));
        if (!sp || !col) return { ok: false, error: "Loài hoặc màu không hợp lệ" };
      }
      setState({ ...state, ...patch, outfits: { ...state.outfits, ...(patch.outfits || {}) } });
      return { ok: true, pet: state, local: true };
    }
    return { ok: false, error: e.message };
  }
}

/**
 * Đổi DIỆN MẠO hiển thị = ghi bộ đồ DressUp vào hồ sơ.
 *
 * Đi đúng đường trang Profile và game "Tiệm thay đồ thú cưng" vẫn dùng
 * (`PUT /api/auth/me { pet }`) rồi mới cập nhật state — thêm `userPets` làm nơi
 * lưu thứ hai là lại có hai con pet khác nhau như trước.
 *
 * Offline / chưa đăng nhập: vẫn ghi cache máy `eg-outfit-pet-v1` để lần mở sau
 * hiện đúng bộ đã chọn (quy tắc "bản mới hơn thắng" sẽ ưu tiên nó).
 *
 * @param {object} value { animal, shirt, glasses, hat, neck }
 */
export async function saveLook(value) {
  const clean = sanitizeFor("pet", value);
  if (!clean) return { ok: false, error: "Bộ đồ không hợp lệ" };
  const at = new Date().toISOString();
  writeLocalOutfit("pet", clean, at);

  const remote = async () => {
    const updated = await userService.updateProfile({ pet: clean });
    return { ...clean, ...(updated?.pet || {}), updatedAt: updated?.pet?.updatedAt || at };
  };

  if (!useUserAuthStore.getState?.()?.token) {
    setState({ ...state, lookRemote: { ...clean, updatedAt: at } });
    return { ok: true, pet: state, local: true };
  }
  try {
    setState({ ...state, lookRemote: await remote() });
    return { ok: true, pet: state };
  } catch (e) {
    setState({ ...state, lookRemote: { ...clean, updatedAt: at } });
    return { ok: false, error: e.message, pet: state, local: true };
  }
}

/** Bộ đồ DressUp đang hiển thị (null = chưa chọn, chỗ vẽ dùng mặc định). */
export function petLook() {
  return state.look;
}

/** Cộng EXP sau mỗi câu trả lời đúng. */
export async function addPetExp(amount = 5, stats = {}) {
  try {
    const res = await call("/exp", { method: "POST", body: JSON.stringify({ amount, ...stats }) });
    if (res?.pet) setState(res.pet);
    return { levelUp: !!res?.levelUp, levelsGained: res?.levelsGained || [], pet: state };
  } catch {
    // Offline: tự tăng trên máy để không mất cảm giác tiến bộ
    const pet = bumpLocal(amount);
    return { levelUp: pet.__levelUp, pet: state };
  }
}

function bumpLocal(amount) {
  let { exp, level, expNeeded } = state;
  let gained = [];
  exp += Math.max(0, amount);
  while (exp >= expNeeded && level < 99) {
    exp -= expNeeded;
    level += 1;
    expNeeded = Math.round(200 * Math.pow(1.18, level - 1));
    gained.push(level);
  }
  setState({ ...state, exp, level, expNeeded, mood: gained.length ? "excited" : "happy" });
  return { __levelUp: gained.length > 0 };
}

export async function setPetMood(mood) {
  if (!CATALOG_FALLBACK.moods[mood]) return state;
  try {
    const remote = await call("/mood", { method: "POST", body: JSON.stringify({ mood }) });
    if (remote) setState(remote); else setState({ ...state, mood });
  } catch {
    setState({ ...state, mood });
  }
  return state;
}

// ── Chăm sóc hằng ngày: cho ăn / vuốt ve / mua thức ăn ──────────────────
// Cùng pattern với setPetMood/updateLook: gọi server trước; offline hoặc
// chưa đăng nhập thì áp dụng ngay trên máy (local) để bé vẫn chơi được.
// Riêng MUA thức ăn cần xu thật trên server — offline thì báo lỗi êm,
// không tự cộng kho "ảo" kẻo lệch với số xu thật.

/** Áp dụng một lần cho ăn lên state local (dùng khi server không tới được). */
function applyFeedLocal(food) {
  const care = normalizeCare(state.care, state.care);
  if ((care.foodStock[food.id] || 0) <= 0) return null;
  const next = {
    ...care,
    foodStock: { ...care.foodStock, [food.id]: care.foodStock[food.id] - 1 },
    hunger: clampCareClient(care.hunger + food.hunger, care.hunger),
    happiness: clampCareClient(care.happiness + food.happiness, care.happiness),
    weightKg: Math.round((care.weightKg + food.weight) * 100) / 100,
    careDay: { ...care.careDay, fed: care.careDay.fed + 1 },
    lastCareAt: new Date().toISOString(),
  };
  setState({ ...state, care: next, bonded: Math.min(100, (state.bonded || 0) + 1) });
  return state;
}

/** Cho mèo ăn 1 phần `foodId` từ kho. Trả { ok, pet, error?, local? }. */
export async function feedPet(foodId) {
  const food = foodById(foodId);
  if (!food) return { ok: false, error: "Món ăn không hợp lệ" };
  if ((state.care?.foodStock?.[food.id] || 0) <= 0) {
    return { ok: false, error: `Đã hết "${food.name}" — mua thêm ở cửa hàng nhé` };
  }
  try {
    const remote = await call("/feed", { method: "POST", body: JSON.stringify({ foodId }) });
    if (remote) setState(remote);
    return { ok: true, pet: state };
  } catch (e) {
    if (!useUserAuthStore.getState?.()?.token) {
      const local = applyFeedLocal(food);
      return local ? { ok: true, pet: state, local: true } : { ok: false, error: "Đã hết thức ăn" };
    }
    return { ok: false, error: e.message };
  }
}

/** Vuốt ve mèo: zone "chin" (cằm) | "back" (lưng). Trả { ok, pet, error? }. */
export async function cuddlePet(zone) {
  if (zone !== "chin" && zone !== "back") return { ok: false, error: "Vị trí vuốt không hợp lệ" };
  try {
    const remote = await call("/cuddle", { method: "POST", body: JSON.stringify({ zone }) });
    if (remote) setState(remote);
    return { ok: true, pet: state };
  } catch (e) {
    if (!useUserAuthStore.getState?.()?.token) {
      const care = normalizeCare(state.care, state.care);
      setState({
        ...state,
        bonded: Math.min(100, (state.bonded || 0) + 1),
        care: {
          ...care,
          happiness: clampCareClient(care.happiness + 5, care.happiness),
          energy: clampCareClient(care.energy - 1, care.energy),
          careDay: { ...care.careDay, cuddled: care.careDay.cuddled + 1 },
          lastCareAt: new Date().toISOString(),
        },
      });
      return { ok: true, pet: state, local: true };
    }
    return { ok: false, error: e.message };
  }
}

/** Đặt lại thú cưng về trạng thái ban đầu của tài khoản. */
export async function resetPet() {
  try {
    const remote = await call("/reset", { method: "POST" });
    if (remote) setState(remote);
    return { ok: true, pet: state };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * Mua `qty` phần `foodId` bằng xu server. Trả { ok, pet, coins?, error? } —
 * `coins` là số xu còn lại do server trả về (nếu có).
 */
export async function buyPetFood(foodId, qty = 1) {
  const food = foodById(foodId);
  if (!food) return { ok: false, error: "Món ăn không hợp lệ" };
  if (!useUserAuthStore.getState?.()?.token) {
    return { ok: false, error: "Đăng nhập để mua thức ăn bằng xu nhé" };
  }
  try {
    const res = await call("/buy-food", { method: "POST", body: JSON.stringify({ foodId, qty }) });
    // Server trả { pet, coins } — pet nằm trong res.pet, khác các route trên.
    if (res?.pet) setState(res.pet);
    return { ok: true, pet: state, coins: typeof res?.coins === "number" ? res.coins : undefined };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * Danh sách loài / trang phục đã mở khoá theo cấp hiện tại.
 *
 * Server mới trả kèm `catalog.unlocked`; catalog cũ thì `outfits` đã là phần
 * đã lọc sẵn. Xử lý cả hai để không phụ thuộc vào version server đang chạy.
 */
export function unlockedFor(pet = state) {
  const lv = Math.max(1, pet.level || 1);
  const openSpecies = CATALOG_FALLBACK.unlocked?.species;
  const openOutfits = CATALOG_FALLBACK.unlocked?.outfits;
  return {
    species: openSpecies || (CATALOG_FALLBACK.species || []).filter((s) => s.minLevel <= lv),
    colors: CATALOG_FALLBACK.colors || [],
    outfits: openOutfits || (CATALOG_FALLBACK.outfits || []).filter((o) => o.minLevel <= lv),
  };
}

/**
 * Catalog server giờ trả kèm `unlocked` (đã lọc theo cấp) bên cạnh danh mục
 * đầy đủ. Hàm này chuẩn hoá về một shape để PetPage không phải biết chi tiết
 * server trả gì — catalog cũ (chỉ có phần đã lọc) vẫn chạy được.
 */
export function catalogView() {
  const full = CATALOG_FALLBACK.outfits || [];
  const open = CATALOG_FALLBACK.unlocked?.outfits || full;
  return {
    species: CATALOG_FALLBACK.species || [],
    colors: CATALOG_FALLBACK.colors || [],
    outfits: full,
    moods: CATALOG_FALLBACK.moods,
    slots: CATALOG_FALLBACK.slots || OUTFIT_SLOTS,
    openSpeciesIds: new Set((CATALOG_FALLBACK.unlocked?.species || CATALOG_FALLBACK.species || []).map((s) => s.id)),
    openOutfitIds: new Set(open.map((o) => o.id)),
  };
}

export { emptyOutfits, OUTFIT_SLOTS };

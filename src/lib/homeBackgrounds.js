// Key ảnh nền trang chủ dùng chung AdminSettings/HomeScreen/siteConfig.
// Năm nền Học viện Ma Vương dùng key ổn định demon-king-1..5; tên file
// asset cũ demon-*.svg giữ nguyên để không phải đổi/duplicated ảnh lớn.
export const DEMON_KING_HOME_BACKGROUNDS = [
  { id: "demon-king-1", legacyId: "demon-stairs", name: "Cầu thang học viện quỷ", asset: "demon-stairs.svg" },
  { id: "demon-king-2", legacyId: "demon-moon", name: "Trăng pha lê", asset: "demon-moon.svg" },
  { id: "demon-king-3", legacyId: "demon-academy", name: "Học viện quỷ hoàng hôn", asset: "demon-academy.svg" },
  { id: "demon-king-4", legacyId: "demon-castle", name: "Lâu đài Ma Vương", asset: "demon-castle.svg" },
  { id: "demon-king-5", legacyId: "demon-library", name: "Thư viện ma thuật", asset: "demon-library.svg" },
];

export const DEMON_KING_HOME_BACKGROUND_IDS = DEMON_KING_HOME_BACKGROUNDS.map((item) => item.id);
const LEGACY_TO_CURRENT = Object.fromEntries(DEMON_KING_HOME_BACKGROUNDS.map((item) => [item.legacyId, item.id]));
const ASSET_BY_ID = Object.fromEntries(DEMON_KING_HOME_BACKGROUNDS.map((item) => [item.id, item.asset]));

export function normalizeHomeBackground(value) {
  const key = String(value || "school").trim() || "school";
  return LEGACY_TO_CURRENT[key] || key;
}

export function isDemonKingHomeBackground(value) {
  return DEMON_KING_HOME_BACKGROUND_IDS.includes(normalizeHomeBackground(value));
}

export const SEASONAL_HOME_BACKGROUNDS = [
  { id: "season-auto", name: "Theo mùa (tự động)" },
  { id: "season-tet", name: "Tết / Xuân" },
  { id: "season-summer", name: "Hè biển xanh" },
  { id: "season-autumn", name: "Thu khai giảng" },
  { id: "season-winter", name: "Đông Giáng sinh" },
];
export function seasonalHomeBackgroundId(date = new Date()) {
  const month = Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(date));
  if (month === 12) return "season-winter";
  if (month >= 6 && month <= 8) return "season-summer";
  if (month >= 9 && month <= 11) return "season-autumn";
  return "season-tet";
}
export function homeBackgroundAssetPath(value, baseUrl = "/") {
  let key = normalizeHomeBackground(value);
  if (key === "season-auto") key = seasonalHomeBackgroundId();
  if (key.startsWith("season-")) return `${baseUrl}home-bg/${key}.svg`;
  if (key === "none") return null;
  if (/^https:\/\//.test(key)) return key;
  if (key === "school") return `${baseUrl}home-bg/school.svg`;
  if (key === "christmas") return `${baseUrl}home-bg/christmas-mobile.svg`;
  if (ASSET_BY_ID[key]) return `${baseUrl}home-bg/${ASSET_BY_ID[key]}`;
  const preset = ["forest", "hills", "rainbow", "night", "sunmoon", "island", "volcano", "alien", "snow", "desert", "undersea", "waterfall"].includes(key) ? key : "hills";
  return `${baseUrl}home-bg/${preset}.svg`;
}

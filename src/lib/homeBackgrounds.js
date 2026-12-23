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

export function homeBackgroundAssetPath(value, baseUrl = "/") {
  const key = normalizeHomeBackground(value);
  if (key === "none") return null;
  if (/^https:\/\//.test(key)) return key;
  if (key === "school") return `${baseUrl}home-bg/school.svg`;
  if (key === "christmas") return `${baseUrl}home-bg/christmas-mobile.svg`;
  if (ASSET_BY_ID[key]) return `${baseUrl}home-bg/${ASSET_BY_ID[key]}`;
  const preset = ["forest", "hills", "rainbow", "night", "sunmoon", "island", "volcano", "alien", "snow", "desert", "undersea", "waterfall"].includes(key) ? key : "hills";
  return `${baseUrl}home-bg/${preset}.svg`;
}

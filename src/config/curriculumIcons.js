/** Map key biểu tượng chủ đề -> ảnh trong public/curriculum-icons (code là nguồn chuẩn). */
export const CURRICULUM_ICONS = {
  "counting": { label: "Đếm số", file: "counting.svg" },
  "alphabet": { label: "Bảng chữ cái", file: "alphabet.svg" },
  "shapes-colors": { label: "Hình khối & màu", file: "shapes-colors.svg" },
  "addition-subtraction": { label: "Cộng trừ", file: "addition-subtraction.svg" },
  "memory-pairs": { label: "Ghép cặp trí nhớ", file: "memory-pairs.svg" },
  "garden-pairs": { label: "Vườn & quan sát", file: "garden-pairs.svg" },
  "number-tiles": { label: "Ghép ô số", file: "number-tiles.svg" },
  "pattern": { label: "Tìm quy luật", file: "pattern.svg" },
  "quiz": { label: "Hỏi đáp", file: "quiz.svg" },
  "nature": { label: "Thiên nhiên", file: "nature.svg" },
  "farm-money": { label: "Nông trại & tiền", file: "farm-money.svg" },
  "knowledge-maze": { label: "Mê cung tri thức", file: "knowledge-maze.svg" },
  "trade-money": { label: "Mua bán & tiền tệ", file: "trade-money.svg" },
  "defense-plan": { label: "Chiến thuật", file: "defense-plan.svg" },
  "space-3d": { label: "Không gian 3D", file: "space-3d.svg" },
  "default": { label: "Mặc định", file: "default.svg" },
};
export const CURRICULUM_ICON_KEYS = Object.keys(CURRICULUM_ICONS);
const EMOJI_TO_KEY = {
  "🔢": "counting",
  "🔤": "alphabet",
  "🧊": "shapes-colors",
  "➕": "addition-subtraction",
  "🃏": "memory-pairs",
  "🌱": "garden-pairs",
  "🍉": "number-tiles",
  "⭐": "pattern",
  "🎉": "quiz",
  "🌻": "nature",
  "🚜": "farm-money",
  "🏰": "knowledge-maze",
  "🚚": "trade-money",
  "🌾": "defense-plan",
  "🌀": "space-3d",
};
export const isCurriculumIconKey = (k) => Object.prototype.hasOwnProperty.call(CURRICULUM_ICONS, k);
export function resolveCurriculumIconKey(topic) {
  if (isCurriculumIconKey(topic?.iconKey)) return topic.iconKey;
  if (isCurriculumIconKey(topic?.icon)) return topic.icon;
  return EMOJI_TO_KEY[String(topic?.icon || "").trim()] || "default";
}
export const curriculumIconUrl = (key) => {
  const k = isCurriculumIconKey(key) ? key : "default";
  return `${import.meta.env.BASE_URL}curriculum-icons/${key}.svg`;
};
export const withCurriculumIcon = (topic) => {
  const iconKey = resolveCurriculumIconKey(topic);
  return { ...topic, iconKey, iconUrl: curriculumIconUrl(iconKey) };
};

export const CURRICULUM_ICON_OPTIONS = CURRICULUM_ICON_KEYS.map((k) => ({ value: k, label: CURRICULUM_ICONS[k].label }));

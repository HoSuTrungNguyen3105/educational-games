// Bo token cua Theme Studio.
// Moi component trong src/components/ doc cac bien --tk-* nay qua gia tri mac dinh,
// nen khi khong dat bien nao thi giao dien tro ve dung ban goc.

export const STORAGE_KEY = 'anime-ui-lab:theme:v1';

export const TOKENS = [
  {
    key: '--tk-hue',
    label: 'Sắc màu',
    min: -180,
    max: 180,
    step: 1,
    neutral: 0,
    unit: '°',
    hint: 'Xoay toàn bộ bảng màu quanh vòng HSL. Màu xám và trắng đen được giữ nguyên.',
  },
  {
    key: '--tk-sat',
    label: 'Độ bão hoà',
    min: 0,
    max: 2,
    step: 0.01,
    neutral: 1,
    unit: '×',
    hint: '0 là gần như đơn sắc, 2 là cực gắt.',
  },
  {
    key: '--tk-light',
    label: 'Độ sáng',
    min: 0.5,
    max: 1.5,
    step: 0.01,
    neutral: 1,
    unit: '×',
    hint: 'Kéo cả bảng màu tối lại hoặc bừng sáng. Trần 97% để tránh cháy trắng.',
  },
  {
    key: '--tk-contrast',
    label: 'Tương phản',
    min: 0.7,
    max: 1.6,
    step: 0.01,
    neutral: 1,
    unit: '×',
    hint: 'Lọc CSS đặt trên khung xem trước.',
  },
  {
    key: '--tk-speed',
    label: 'Tốc độ',
    min: 0.25,
    max: 3,
    step: 0.05,
    neutral: 1,
    unit: '×',
    hint: 'Nhân vào mọi duration của animation. 0.25 là nhanh gấp bốn, 3 là chậm gấp ba.',
  },
];

export const DEFAULT_THEME = TOKENS.reduce((acc, token) => {
  acc[token.key] = token.neutral;
  return acc;
}, {});

export const PRESETS = [
  {
    id: 'goc',
    name: 'Bản gốc',
    note: 'Đúng màu trong mã nguồn component.',
    theme: { ...DEFAULT_THEME },
  },
  {
    id: 'huyet-nguyet',
    name: 'Huyết Nguyệt',
    note: 'Đỏ máu, độ bão hoà cao, nhịp chậm hơn một chút.',
    theme: { '--tk-hue': 0, '--tk-sat': 1.2, '--tk-light': 1, '--tk-contrast': 1.08, '--tk-speed': 0.9 },
  },
  {
    id: 'aoi-thuy',
    name: 'Aoi Thủy',
    note: 'Dịch toàn bộ sang sắc xanh nước, sáng và sạch.',
    theme: { '--tk-hue': 168, '--tk-sat': 1.05, '--tk-light': 1.05, '--tk-contrast': 1, '--tk-speed': 1 },
  },
  {
    id: 'yoru-tim',
    name: 'Yoru Tím',
    note: 'Sắc tím ban đêm, chậm và dịu.',
    theme: { '--tk-hue': 56, '--tk-sat': 1.12, '--tk-light': 1.04, '--tk-contrast': 1.02, '--tk-speed': 1.25 },
  },
  {
    id: 'tro-tan',
    name: 'Tro Tàn',
    note: 'Gần như đơn sắc, hợp cho bản in hoặc giao diện tối giản.',
    theme: { '--tk-hue': 0, '--tk-sat': 0.22, '--tk-light': 1.02, '--tk-contrast': 1.05, '--tk-speed': 1.3 },
  },
  {
    id: 'chop-nhoang',
    name: 'Chớp Nhoáng',
    note: 'Nhanh gấp đôi, bão hoà cao — dùng cho đoạn cao trào.',
    theme: { '--tk-hue': -18, '--tk-sat': 1.35, '--tk-light': 1.07, '--tk-contrast': 1.12, '--tk-speed': 0.5 },
  },
  {
    id: 'neon-2099',
    name: 'Neon 2099',
    note: 'Xanh mint điện tử, tương phản mạnh.',
    theme: { '--tk-hue': 118, '--tk-sat': 1.45, '--tk-light': 1.06, '--tk-contrast': 1.14, '--tk-speed': 0.85 },
  },
  {
    id: 'tinh-lang',
    name: 'Tĩnh Lặng',
    note: 'Chậm gấp đôi cho người nhạy với chuyển động.',
    theme: { '--tk-hue': -164, '--tk-sat': 0.78, '--tk-light': 0.97, '--tk-contrast': 0.98, '--tk-speed': 2 },
  },
];

/** Doi theme thanh object style inline de gan len mot phan tu DOM. */
export function themeToStyle(theme) {
  return TOKENS.reduce((style, token) => {
    const value = theme[token.key];
    style[token.key] = String(value === undefined ? token.neutral : value);
    return style;
  }, {});
}

function formatValue(token, value) {
  const rounded = Math.round(value * 100) / 100;
  if (token.key === '--tk-hue') return `${rounded > 0 ? '+' : ''}${rounded}${token.unit}`;
  return `${rounded.toFixed(2).replace(/\.?0+$/, '')}${token.unit}`;
}

export function tokenLabel(token, theme) {
  return formatValue(token, theme[token.key] ?? token.neutral);
}

export function presetMatches(theme, preset) {
  return TOKENS.every((token) => Math.abs((theme[token.key] ?? token.neutral) - preset.theme[token.key]) < 0.001);
}

/** Bang mau xem nhanh, tinh truc tiep tu token. */
export function swatches(theme, count = 7) {
  const hue = theme['--tk-hue'] ?? 0;
  const sat = theme['--tk-sat'] ?? 1;
  const light = theme['--tk-light'] ?? 1;
  return Array.from({ length: count }, (_, index) => {
    const h = (hue + index * 46 + 340) % 360;
    const s = Math.min(Math.round(88 * sat), 100);
    const l = Math.min(Math.round((16 + index * 11) * light), 96);
    return `hsl(${h} ${s}% ${l}%)`;
  });
}

export function serializeCss(theme, scope = ':root') {
  const lines = TOKENS.map((token) => `  ${token.key}: ${theme[token.key] ?? token.neutral};`);
  return [
    '/* Anime UI Lab — theme tokens',
    '   Dan vao CSS goc cua ban, hoac dat len mot phan tu boc ngoai',
    '   de chi ap dung cho mot vung giao dien. */',
    `${scope} {`,
    ...lines,
    '}',
    '',
    '@media (prefers-reduced-motion: reduce) {',
    '  :root { --tk-speed: 3; }',
    '}',
    '',
  ].join('\n');
}

export function serializeJson(theme) {
  const values = TOKENS.reduce((acc, token) => {
    acc[token.key.replace(/^--/, '')] = theme[token.key] ?? token.neutral;
    return acc;
  }, {});
  return JSON.stringify({ name: 'anime-ui-lab-theme', tokens: values }, null, 2);
}

export function loadTheme() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME };
    const parsed = JSON.parse(raw);
    return TOKENS.reduce((acc, token) => {
      const value = Number(parsed[token.key]);
      acc[token.key] = Number.isFinite(value)
        ? Math.min(Math.max(value, token.min), token.max)
        : token.neutral;
      return acc;
    }, {});
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function saveTheme(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  } catch {
    /* Trinh duyet chan storage thi thoi, khong lam giang doan. */
  }
}

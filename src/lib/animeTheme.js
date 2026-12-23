// Cấu hình Anime Theme áp dụng thật cho web (trang chủ + thông báo hệ thống).
// Admin chỉnh ở Cài đặt hoặc Anime Theme Studio; server lưu trong
// system_config.animeTheme và public-config trả cho mọi client.
export const ANIME_THEME_DEFAULT = {
  enabled: false,
  applyHome: true,
  applyToast: true,
  loadingStyle: "current",
  preset: "goc",
  hue: 0,
  sat: 1,
  light: 1,
  contrast: 1,
  speed: 1,
};

const clamp = (v, min, max, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function normalizeAnimeTheme(raw) {
  const t = raw && typeof raw === "object" ? raw : {};
  return {
    enabled: t.enabled === true,
    applyHome: t.applyHome !== false,
    applyToast: t.applyToast !== false,
    loadingStyle: t.loadingStyle === "summon" ? "summon" : "current",
    preset: String(t.preset || "goc").slice(0, 40),
    hue: clamp(t.hue, -180, 180, 0),
    sat: clamp(t.sat, 0, 2, 1),
    light: clamp(t.light, 0.5, 1.5, 1),
    contrast: clamp(t.contrast, 0.7, 1.6, 1),
    speed: clamp(t.speed, 0.25, 3, 1),
  };
}

/** Token của Theme Studio (--tk-*) → cấu hình lưu API. */
export function animeThemeFromTokens(theme, flags = {}) {
  return normalizeAnimeTheme({
    ...flags,
    hue: theme?.["--tk-hue"],
    sat: theme?.["--tk-sat"],
    light: theme?.["--tk-light"],
    contrast: theme?.["--tk-contrast"],
    speed: theme?.["--tk-speed"],
  });
}

/** Cấu hình lưu API → token của Theme Studio. */
export function animeThemeToTokens(raw) {
  const t = normalizeAnimeTheme(raw);
  return {
    "--tk-hue": t.hue,
    "--tk-sat": t.sat,
    "--tk-light": t.light,
    "--tk-contrast": t.contrast,
    "--tk-speed": t.speed,
  };
}

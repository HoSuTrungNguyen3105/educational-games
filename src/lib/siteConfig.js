import { systemService } from "../services/api.js";
import { normalizeHomeBackground } from "./homeBackgrounds.js";
import { ANIME_THEME_DEFAULT, normalizeAnimeTheme } from "./animeTheme.js";

/**
 * siteConfig — bộ nhớ đệm cấu hình công khai của hệ thống (tên trang, logo,
 * favicon, banner bảo trì) do admin cài ở trang Cài đặt.
 *
 * Lý do đặt ở module riêng thay vì prop drilling: các thành phần hiển thị
 * thương hiệu (HomeScreen, TeacherLayout, banner trong App) nằm ở nhiều tầng
 * khác nhau. Module này tải MỘT lần lúc mở app, trang Cài đặt gọi
 * loadSiteConfig({force:true}) sau khi lưu để đổi ngay lập tức.
 *
 * Endpoint /api/public-config là endpoint công khai, server đã lọc — chỉ trả
 * tên trang, link logo/favicon và nội dung bảo trì, không chứa khoá bí mật.
 */

/** Cấu hình đang dùng — trùng với mặc định của server để app hiển thị y như cũ. */
const FALLBACK = {
  site: {
    name: "", supportContact: "", logoUrl: "", faviconUrl: "",
    bannerEnabled: false, bannerImageUrl: "", bannerTitle: "",
    bannerSubtitle: "", bannerLinkUrl: "",
    parentBannerEnabled: false, parentBannerImageUrl: "", parentBannerTitle: "",
    parentBannerSubtitle: "", parentBannerLinkUrl: "", registrationOpen: true, homeBackground: "school",
  },
  maintenance: { enabled: false, message: "", until: "" },
  animeTheme: { ...ANIME_THEME_DEFAULT },
  loaded: false,
};

let state = FALLBACK;
const listeners = new Set();
let inflight = null;
let loadedAt = 0;

/** Tên trang gốc trong index.html — giữ lại để phục hồi khi admin xoá cấu hình. */
const DEFAULT_TITLE = typeof document !== "undefined" ? document.title : "";

function normalize(cfg) {
  if (!cfg || typeof cfg !== "object") return FALLBACK;
  const site = cfg.site || {};
  const mt = cfg.maintenance || {};
  return {
    site: {
      // "" = admin chưa đặt → mọi chỗ hiển thị tên trang tự fallback về chữ
      // đang có trong mã nguồn (title index.html, "Lớp Học Vui" ở trang chủ).
      name: String(site.name || "").trim(),
      supportContact: String(site.supportContact || "").trim(),
      logoUrl: String(site.logoUrl || "").trim(),
      faviconUrl: String(site.faviconUrl || "").trim(),
      // Banner trang chủ do admin đổi ở trang Cài đặt (xem SiteBanner).
      bannerEnabled: site.bannerEnabled === true,
      bannerImageUrl: String(site.bannerImageUrl || "").trim(),
      bannerTitle: String(site.bannerTitle || "").trim(),
      bannerSubtitle: String(site.bannerSubtitle || "").trim(),
      bannerLinkUrl: String(site.bannerLinkUrl || "").trim(),
      // Banner riêng trang phụ huynh (SiteBanner variant="parent").
      parentBannerEnabled: site.parentBannerEnabled === true,
      parentBannerImageUrl: String(site.parentBannerImageUrl || "").trim(),
      parentBannerTitle: String(site.parentBannerTitle || "").trim(),
      parentBannerSubtitle: String(site.parentBannerSubtitle || "").trim(),
      parentBannerLinkUrl: String(site.parentBannerLinkUrl || "").trim(),
      // Mặc định MỞ — chỉ khóa khi server trả đúng false.
      registrationOpen: site.registrationOpen !== false,
      homeBackground: normalizeHomeBackground(site.homeBackground),
    },
    maintenance: {
      enabled: mt.enabled === true,
      message: String(mt.message || ""),
      until: String(mt.until || ""),
    },
    animeTheme: normalizeAnimeTheme(cfg.animeTheme),
    loaded: true,
  };
}

/**
 * Áp thương hiệu động: tiêu đề tab + favicon.
 * Favicon cấu hình được thêm thành <link id="site-favicon"> đứng sau các link
 * trong index.html (trình duyệt lấy link cuối), nên khi cấu hình trống app vẫn
 * dùng đúng icon cũ — không cần sửa file build.
 */
function applyBranding({ site }) {
  if (typeof document === "undefined") return;
  if (site.name) document.title = site.name;
  else if (DEFAULT_TITLE) document.title = DEFAULT_TITLE;

  document.getElementById("site-favicon")?.remove();
  document.getElementById("site-touch-icon")?.remove();
  if (!site.faviconUrl) return;
  const icon = document.createElement("link");
  icon.id = "site-favicon";
  icon.rel = "icon";
  icon.href = site.faviconUrl;
  document.head.appendChild(icon);
  const touch = document.createElement("link");
  touch.id = "site-touch-icon";
  touch.rel = "apple-touch-icon";
  touch.href = site.faviconUrl;
  document.head.appendChild(touch);
}

/**
 * Áp Anime Theme admin đã lưu lên web: đặt biến CSS + cờ data-* trên <html>
 * để trang chủ (home-gq.css) và SystemToast cùng đọc. Tắt theme thì gỡ cờ,
 * giao diện trở về đúng bản gốc.
 */
export function getCachedAnimeTheme() {
  if (typeof window === "undefined") return { ...ANIME_THEME_DEFAULT };
  try { return normalizeAnimeTheme(JSON.parse(window.localStorage.getItem("eduplay-anime-theme") || "null")); }
  catch { return { ...ANIME_THEME_DEFAULT }; }
}

/**
 * Ghi cache + cờ CSS ngay khi admin lưu/đọc được cấu hình. Script trong
 * <head> đọc cache này trước khi body vẽ, nên chọn Vòng triệu hồi là lần
 * mở sau hiện vòng ngay khung đầu, không flash Sao pixel của SSR.
 */
export function cacheAnimeTheme(raw) {
  const t = normalizeAnimeTheme(raw);
  if (typeof document === "undefined") return t;
  const root = document.documentElement;
  try { window.localStorage.setItem("eduplay-anime-theme", JSON.stringify(t)); } catch { /* cache chỉ để loading lần sau đúng ngay */ }
  root.dataset.animeHome = t.enabled && t.applyHome ? "1" : "0";
  root.dataset.animeToast = t.enabled && t.applyToast ? "1" : "0";
  root.dataset.animeLoading = t.loadingStyle;
  root.style.setProperty("--edu-anime-hue", `${t.hue}deg`);
  root.style.setProperty("--edu-anime-hue-num", String(t.hue));
  root.style.setProperty("--edu-anime-sat", String(t.sat));
  root.style.setProperty("--edu-anime-light", String(t.light));
  root.style.setProperty("--edu-anime-contrast", String(t.contrast));
  root.style.setProperty("--edu-anime-speed", String(t.speed));
  return t;
}

function applyAnimeTheme({ animeTheme }) {
  cacheAnimeTheme(animeTheme);
}

function emit() {
  for (const fn of listeners) fn(state);
}

export function getSiteConfig() {
  return state;
}

export function subscribeSiteConfig(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Tải cấu hình công khai. Không ném lỗi ra ngoài: API chưa sẵn sàng (offline,
 * server cũ chưa có route) thì app vẫn chạy với giao diện mặc định.
 */
export function loadSiteConfig({ force = false, maxAgeMs = 0 } = {}) {
  // Home gọi lại mỗi lần vào để nhận nền admin vừa đổi, nhưng vào/ra home
  // liên tục trong 60 giây thì dùng bản vừa tải — bớt một lượt API trùng
  // với lượt tải lúc mở app. Admin lưu xong vẫn force để nhận ngay.
  if (!force && maxAgeMs > 0 && loadedAt && Date.now() - loadedAt < maxAgeMs)
    return Promise.resolve(state);
  if (inflight && !force) return inflight;
  inflight = systemService
    .publicConfig({ fresh: force })
    .then((cfg) => {
      inflight = null;
      loadedAt = Date.now();
      state = normalize(cfg);
      applyBranding(state);
      applyAnimeTheme(state);
      emit();
      return state;
    })
    .catch(() => {
      inflight = null;
      return state;
    });
  return inflight;
}

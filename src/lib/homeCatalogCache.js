/**
 * Cache catalog trang chủ ở localStorage (Nguyên yêu cầu 28/12/2026).
 *
 * /api/home chỉ trả `versions.<group> = { version, updatedAt, count }`
 * cho các nhóm nặng games/templates/plantTypes. Ở đây:
 * - version khớp bản đã lưu → dùng cache, KHÔNG gọi API nhóm đó.
 * - version lệch / chưa có cache / cache hỏng → gọi đúng API của nhóm
 *   đó qua switch/case `fetchCatalogGroup`, rồi lưu lại kèm version mới.
 * - gọi API lỗi (mất mạng) → giữ cache cũ nếu có, không làm trắng trang.
 *
 * Scope cache: games phụ thuộc user (môn bị phụ huynh chặn, khoá tuổi)
 * nên khoá theo user; templates/plantTypes công khai dùng chung.
 */
import { homeService } from "../services/api.js";

export const HOME_CATALOG_GROUPS = ["games", "templates", "plantTypes"];
const KEY_PREFIX = "eduplay:home-catalog:v1:";

export function catalogScope(group, user) {
  switch (group) {
    case "games":
      return user?.id ? `user:${user.id}` : "guest";
    case "templates":
    case "plantTypes":
      return "public";
    default:
      return "public";
  }
}

function storageKey(group, user) {
  return `${KEY_PREFIX}${catalogScope(group, user)}:${group}`;
}

/** Đọc cache một nhóm; hỏng/thiếu/không phải mảng → null. */
export function readCatalogCache(group, user) {
  try {
    const raw = localStorage.getItem(storageKey(group, user));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.version !== "string" || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCatalogCache(group, user, entry) {
  try {
    localStorage.setItem(storageKey(group, user), JSON.stringify(entry));
  } catch {
    // Hết quota / trình duyệt chặn storage: bỏ qua, lần sau gọi lại API.
  }
}

/** Gọi API đúng một nhóm qua switch/case — nhóm lạ không gọi gì cả. */
export function fetchCatalogGroup(group) {
  switch (group) {
    case "games":
      return homeService.catalog("games");
    case "templates":
      return homeService.catalog("templates");
    case "plantTypes":
      return homeService.catalog("plantTypes");
    default:
      return Promise.reject(new Error(`Nhóm catalog không hợp lệ: ${group}`));
  }
}

const inflight = new Map();

/**
 * Đối chiếu versions từ /api/home với cache và trả dữ liệu từng nhóm:
 * { games: [...], templates: [...], plantTypes: [...] }.
 * Chỉ nhóm lệch/thiếu/hỏng mới phát sinh request; nhóm version null
 * (server lỗi tính version) giữ cache cũ hoặc mảng rỗng.
 */
export async function resolveHomeCatalog(versions, user) {
  const result = {};
  await Promise.all(
    HOME_CATALOG_GROUPS.map(async (group) => {
      const meta = versions?.[group] || null;
      const cached = readCatalogCache(group, user);
      if (!meta?.version) {
        result[group] = cached?.items || [];
        return;
      }
      if (cached && cached.version === meta.version) {
        result[group] = cached.items;
        return;
      }
      const key = storageKey(group, user);
      if (!inflight.has(key)) {
        inflight.set(
          key,
          fetchCatalogGroup(group)
            .then((data) => {
              const items = Array.isArray(data?.items) ? data.items : [];
              writeCatalogCache(group, user, {
                version: data?.version || meta.version,
                updatedAt: data?.updatedAt || meta.updatedAt || null,
                savedAt: new Date().toISOString(),
                items,
              });
              return items;
            })
            .finally(() => inflight.delete(key))
        );
      }
      try {
        result[group] = await inflight.get(key);
      } catch {
        // Mất mạng/API lỗi: dùng cache cũ (dù version lệch) hơn là trắng.
        result[group] = cached?.items || [];
      }
    })
  );
  return result;
}

/** Dữ liệu cache hiện có để hiện ngay trong lúc chờ /api/home. */
export function peekHomeCatalog(user) {
  const result = {};
  for (const group of HOME_CATALOG_GROUPS) {
    result[group] = readCatalogCache(group, user)?.items || null;
  }
  return result;
}

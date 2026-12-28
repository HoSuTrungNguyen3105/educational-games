import { createHash } from "node:crypto";

/** Nhóm catalog nặng: client lệch version mới gọi /api/home/catalog/<group>. */
export const HOME_CATALOG_GROUPS = ["games", "templates", "plantTypes"];

/**
 * Mọi nhóm dữ liệu trang chủ. /api/home chỉ trả version/updatedAt của các
 * nhóm này; dữ liệu chi tiết lấy ở API GET riêng của từng nhóm (catalog ở
 * /api/home/catalog/<group>, còn lại là endpoint sẵn có của tính năng).
 * notifications cố ý KHÔNG có ở đây: chuông/banner đã gọi /api/notifications
 * riêng và cập nhật realtime qua socket.
 */
export const HOME_GROUPS = [
  ...HOME_CATALOG_GROUPS,
  "wallet",
  "dailyTasks",
  "recentProgress",
  "continueLesson",
  "events",
  "pet",
  "chatUnread",
  "dueReminders",
  "upcomingAssignments",
];

function latestUpdatedAt(value, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) return null;
  seen.add(value);
  let latest = null;
  for (const [key, child] of Object.entries(value)) {
    if ((key === "updatedAt" || key === "createdAt") && typeof child === "string" && child) {
      if (!latest || child > latest) latest = child;
    } else if (child && typeof child === "object") {
      const nested = latestUpdatedAt(child, seen);
      if (nested && (!latest || nested > latest)) latest = nested;
    }
  }
  return latest;
}

/**
 * Version một nhóm: hash nội dung đúng dữ liệu sẽ trả cho chính user này
 * (đã lọc theo vai/môn bị chặn/khoá tuổi) nên sửa/xoá/đổi trạng thái bất
 * kỳ mục nào cũng đổi version, không phụ thuộc mọi đường sửa có bump
 * updatedAt hay không. updatedAt là mốc mới nhất tìm thấy trong dữ liệu.
 */
export function versionOfValue(value) {
  const version = createHash("sha256")
    .update(JSON.stringify(value ?? null))
    .digest("hex")
    .slice(0, 24);
  return {
    version,
    updatedAt: latestUpdatedAt(value),
    count: Array.isArray(value) ? value.length : value == null ? 0 : 1,
    available: true,
  };
}

export function catalogVersionOf(items) {
  return versionOfValue(Array.isArray(items) ? items : []);
}

export function unavailableVersion() {
  return { version: null, updatedAt: null, count: 0, available: false };
}

export function maxUpdatedAt(versions) {
  let latest = null;
  for (const meta of Object.values(versions || {})) {
    const at = meta?.updatedAt;
    if (typeof at === "string" && at && (!latest || at > latest)) latest = at;
  }
  return latest;
}

// Mốc catalog gần nhất mà /api/home đã tính, để /api/health báo trạng thái
// cập nhật trang chủ mà không truy vấn DB ở nhịp monitor. Chỉ giữ mốc thời
// gian (không dữ liệu chi tiết, không dữ liệu theo user).
let lastHomeCatalogState = { updatedAt: null, checkedAt: null };

export function rememberHomeCatalogState(versions) {
  const catalogVersions = {};
  for (const group of HOME_CATALOG_GROUPS) catalogVersions[group] = versions?.[group];
  lastHomeCatalogState = {
    updatedAt: maxUpdatedAt(catalogVersions),
    checkedAt: new Date().toISOString(),
  };
  return lastHomeCatalogState;
}

export function getHomeCatalogState() {
  return { ...lastHomeCatalogState };
}

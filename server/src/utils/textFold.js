// textFold.js — Gập dấu tiếng Việt + thường hoá phía server, dùng chung cho
// các bộ lọc tìm kiếm `q` của những endpoint danh sách quản trị đã chuyển
// phân trang xuống server (mẫu đầu tiên: routes/reminders.js, PR #149).
//
// Thuật toán PHẢI khớp từng bước với matchesQuery phía client
// (src/lib/searchText.js) để ô tìm kiếm ở trang quản lý cho kết quả giống
// hệt nhau dù lọc ở client (bản cũ) hay ở server (phân trang theo trang).

/** Gập dấu + thường hoá một chuỗi (null/undefined → ""). */
export function foldText(s) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/**
 * True khi `query` (đã gập dấu, cắt trắng) xuất hiện trong ÍT NHẤT MỘT
 * trong các `texts` (cùng ngữ nghĩa matchesQuery phía client).
 * Query rỗng → true (không lọc).
 */
export function matchesFolded(query, ...texts) {
  const q = foldText(query).trim();
  if (!q) return true;
  const hay = texts.map((t) => foldText(t)).join(" ");
  if (hay.includes(q)) return true;
  // Khớp theo từng từ (không bắt buộc thứ tự/cụm liên tục) như client
  // matchesQuery: tìm "0912 hs" hay "test parent" vẫn lọc đúng, trước đây
  // nguyên cụm không xuất hiện nên admin tưởng tìm kiếm không lọc.
  const tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.length > 1 && tokens.every((t) => hay.includes(t));
}

// ── Gộp từ escapeRegex.js (refactor giảm số file, giữ nguyên logic) ──
// utils/textFold.js — escape ký tự regex đặc biệt, dùng chung cho các
// service từng có bản sao local (gameService, conversationService,
// permissionService). Regex giữ nguyên; body không ép kiểu String() — mọi
// call site đều truyền string sẵn nên hành vi giống hệt bản local cũ.

/** Escape ký tự đặc biệt của RegExp: `a.b` → `a\.b`. */
export function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ── Chống trùng tên (phần 11) ──────────────────────────────────────────
// Khoá so trùng tên: gập dấu + thường hoá + bỏ dấu câu + gộp khoảng
// trắng, nên "Toán", "toan", "TOÁN " và "Toán!" là CÙNG một tên. Dùng
// cho kiểm trùng khi tạo/sửa mẫu trò chơi, tài liệu, môn học, khi seed
// và cho báo cáo dữ liệu trùng/mồ côi phía admin. Chỉ CẢNH BÁO/CHẶN TẠO
// MỚI — không bao giờ tự gộp/xoá bản ghi cũ.

/** Khoá chuẩn hoá để so trùng tên (rỗng nếu tên không có chữ/số). */
export function nameKey(s) {
  return foldText(s).replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

/**
 * Tìm bản ghi đầu tiên trong `docs` có tên trùng chuẩn hoá với `name`.
 * options: field (mặc định "name"), excludeId + idField để bỏ qua chính
 * bản ghi đang sửa. Tên rỗng → null (không kiểm trùng tên trống/mặc định).
 */
export function findNameDuplicate(docs, name, { field = "name", excludeId = null, idField = "_id" } = {}) {
  const key = nameKey(name);
  if (!key) return null;
  return (docs || []).find((d) =>
    nameKey(d?.[field]) === key &&
    (excludeId == null || String(d?.[idField] ?? "") !== String(excludeId))) || null;
}

/** Lỗi 409 trùng tên, thông báo rõ tên đã có để admin sửa/đổi tên. */
export function duplicateNameError(kindLabel, existingName) {
  const e = new Error(
    `${kindLabel} “${existingName}” đã tồn tại (trùng tên khi bỏ dấu tiếng Việt). ` +
    `Hãy đổi tên khác, hoặc sửa bản ghi đã có thay vì tạo bản trùng.`);
  e.status = 409;
  e.statusCode = 409;
  return e;
}

/** Gom nhóm bản ghi trùng tên chuẩn hoá: [{ key, items }] chỉ nhóm ≥2. */
export function groupNameDuplicates(docs, { field = "name", extraKey = null } = {}) {
  const groups = new Map();
  for (const d of docs || []) {
    const key = nameKey(d?.[field]);
    if (!key) continue;
    const full = extraKey ? `${extraKey(d)}|${key}` : key;
    if (!groups.has(full)) groups.set(full, { key, items: [] });
    groups.get(full).items.push(d);
  }
  return [...groups.values()].filter((g) => g.items.length > 1);
}

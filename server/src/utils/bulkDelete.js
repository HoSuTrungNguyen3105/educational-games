// utils/bulkDelete.js — hạ tầng XOÁ HÀNG LOẠT dùng chung cho các route quản trị.
//
// Mẫu thống nhất với DELETE /api/users/bulk (PR #77): body { ids: [...] },
// từng id độc lập (một id lỗi chỉ vào `failed`, không làm hỏng cả batch),
// giới hạn BULK_DELETE_MAX_IDS id/request. Các route chỉ cần truyền hàm xoá đơn
// lẻ sẵn có của service tương ứng.

/** Số id tối đa cho MỘT request xoá hàng loạt { ids: [...] } (không chia lô). */
export const BULK_DELETE_MAX_IDS = 5000;

/**
 * Kiểm tra body { ids } — trả { ids } đã trim, hoặc { error } để route
 * sendError(400).
 */
export function parseBulkIds(body) {
  const { ids } = body || {};
  if (!Array.isArray(ids) || ids.length === 0 || ids.some((x) => typeof x !== "string" || !x.trim())) {
    return { error: "ids phải là mảng chuỗi id không rỗng" };
  }
  if (ids.length > BULK_DELETE_MAX_IDS) {
    return { error: `Tối đa ${BULK_DELETE_MAX_IDS} id mỗi lần xóa` };
  }
  return { ids: [...new Set(ids.map((x) => x.trim()))] };
}

/**
 * Chạy xoá lần lượt theo danh sách id.
 * removeFn(id) có thể:
 *   - resolve thường / trả object không có cờ đặc biệt → tính là đã xoá;
 *   - trả { deactivated: true, ... } (template đang được game dùng) →
 *     tính vào `deactivated`, KHÔNG tính đã xoá;
 *   - throw → vào `failed` kèm message.
 * Trả { deleted: [id], deactivated: [{ id, ...kết quả }], failed: [{ id, error }] }.
 */
export async function runBulkDelete(ids, removeFn) {
  const deleted = [];
  const deactivated = [];
  const failed = [];
  for (const id of ids) {
    try {
      const result = await removeFn(id);
      if (result && result.deactivated) deactivated.push({ id, ...result });
      else deleted.push(id);
    } catch (e) {
      failed.push({ id, error: e.message || "Không xóa được" });
    }
  }
  return { deleted, deactivated, failed };
}

/** Kiểm tra body { items } cho xoá câu hỏi (mỗi item cần gameId + questionId). */
export function parseBulkQuestionItems(body) {
  // Chuẩn ids: ["gameId::questionId"]; vẫn nhận items cũ để tương thích.
  const items = Array.isArray(body?.ids)
    ? body.ids.map((x) => { const [gameId, ...rest] = String(x || "").split("::"); return { gameId, questionId: rest.join("::") }; })
    : body?.items;
  const bad = (it) => !it || typeof it.gameId !== "string" || !it.gameId.trim()
    || typeof it.questionId !== "string" || !it.questionId.trim();
  if (!Array.isArray(items) || items.length === 0 || items.some(bad)) {
    return { error: "ids phải là mảng \"gameId::questionId\" không rỗng" };
  }
  if (items.length > BULK_DELETE_MAX_IDS) {
    return { error: `Tối đa ${BULK_DELETE_MAX_IDS} câu hỏi mỗi lần xóa` };
  }
  return { items: items.map((it) => ({ gameId: it.gameId.trim(), questionId: it.questionId.trim() })) };
}

/**
 * Xoá câu hỏi theo items — removeOne(gameId, questionId) trả boolean,
 * false nghĩa là không tìm thấy → `failed`.
 */
export async function runBulkDeleteQuestions(items, removeOneFn) {
  const deleted = [];
  const failed = [];
  for (const { gameId, questionId } of items) {
    try {
      const ok = await removeOneFn(gameId, questionId);
      if (ok) deleted.push({ gameId, questionId });
      else failed.push({ gameId, questionId, error: "Không tìm thấy câu hỏi" });
    } catch (e) {
      failed.push({ gameId, questionId, error: e.message || "Không xóa được" });
    }
  }
  return { deleted, failed };
}

/** Gói kết quả bulk thành payload trả về thống nhất cho mọi route. */
export function bulkResultPayload({ deleted, deactivated = [], failed }) {
  const counts = { deleted: deleted.length, failed: failed.length };
  if (deactivated.length) counts.deactivated = deactivated.length;
  return {
    deleted,
    ...(deactivated.length ? { deactivated } : {}),
    failed,
    counts,
    deletedCount: deleted.length,
    failedCount: failed.length,
    ...(deactivated.length ? { deactivatedCount: deactivated.length } : {}),
  };
}

// ── Gộp từ bulkUpdate.js (refactor giảm số file, giữ nguyên logic) ──
// utils/bulkDelete.js — hạ tầng CẬP NHẬT HÀNG LOẠT dùng chung cho các
// route quản trị, cặp đôi với bulkDelete.js.
//
// Mẫu thống nhất: PATCH /api/<resource>/bulk với body
//   { ids: string[], patch: { <field>: <value>, ... } }
// Mỗi route khai báo DANH SÁCH FIELD ĐƯỢC PHÉP (whitelist) — patch chứa
// field ngoài whitelist hoặc rỗng thì 400 ngay, không chạm dữ liệu.
// Từng id độc lập: một id lỗi chỉ vào `failed`, không làm hỏng cả batch.


/**
 * Kiểm tra body bulk update. `allowedFields` là mảng tên field được
 * phép sửa hàng loạt ở route đó; `validate(patch)` (tuỳ chọn) kiểm tra
 * GIÁ TRỊ và trả chuỗi lỗi hoặc null.
 * Trả { ids, patch } hoặc { error }.
 */
export function parseBulkUpdate(body, allowedFields, validate = null) {
  const parsed = parseBulkIds(body);
  if (parsed.error) return parsed;
  const { patch } = body || {};
  if (!patch || typeof patch !== "object" || Array.isArray(patch) || Object.keys(patch).length === 0) {
    return { error: "patch phải là object chứa ít nhất một field cần cập nhật" };
  }
  const bad = Object.keys(patch).filter((k) => !allowedFields.includes(k));
  if (bad.length) {
    return { error: `Field không được sửa hàng loạt: ${bad.join(", ")} (chỉ cho phép: ${allowedFields.join(", ")})` };
  }
  if (validate) {
    const err = validate(patch);
    if (err) return { error: err };
  }
  return { ids: parsed.ids, patch };
}

/**
 * Chạy cập nhật lần lượt: updateFn(id, patch) resolve → đã cập nhật;
 * throw → `failed` kèm message.
 * Trả { updated: [id], failed: [{ id, error }] }.
 */
export async function runBulkUpdate(ids, patch, updateFn) {
  const updated = [];
  const failed = [];
  for (const id of ids) {
    try {
      await updateFn(id, patch);
      updated.push(id);
    } catch (e) {
      failed.push({ id, error: e.message || "Không cập nhật được" });
    }
  }
  return { updated, failed };
}

/** Gói kết quả bulk update thành payload thống nhất. */
export function bulkUpdatePayload({ updated, failed }) {
  return {
    updated,
    failed,
    counts: { updated: updated.length, failed: failed.length },
    updatedCount: updated.length,
    failedCount: failed.length,
  };
}

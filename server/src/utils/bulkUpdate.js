// utils/bulkUpdate.js — hạ tầng CẬP NHẬT HÀNG LOẠT dùng chung cho các
// route quản trị, cặp đôi với bulkDelete.js.
//
// Mẫu thống nhất: PATCH /api/<resource>/bulk với body
//   { ids: string[], patch: { <field>: <value>, ... } }
// Mỗi route khai báo DANH SÁCH FIELD ĐƯỢC PHÉP (whitelist) — patch chứa
// field ngoài whitelist hoặc rỗng thì 400 ngay, không chạm dữ liệu.
// Từng id độc lập: một id lỗi chỉ vào `failed`, không làm hỏng cả batch.

import { parseBulkIds } from "./bulkDelete.js";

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

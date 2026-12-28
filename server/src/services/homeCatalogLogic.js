import { createHash } from "node:crypto";

/** Nhóm catalog nặng của trang chủ: /api/home chỉ trả version, client
 *  lệch version mới gọi GET /api/home/catalog/<group>. */
export const HOME_CATALOG_GROUPS = ["games", "templates", "plantTypes"];

/**
 * Version một nhóm catalog: hash nội dung đúng danh sách sẽ trả cho user
 * (admin sửa/xoá/đổi trạng thái bất kỳ mục nào cũng đổi version, không
 * phụ thuộc mọi đường sửa có bump updatedAt hay không) + updatedAt mới
 * nhất trong nhóm + số lượng.
 */
export function catalogVersionOf(items) {
  const list = Array.isArray(items) ? items : [];
  const version = createHash("sha256").update(JSON.stringify(list)).digest("hex").slice(0, 24);
  let updatedAt = null;
  for (const item of list) {
    const at = item?.updatedAt;
    if (typeof at === "string" && at && (!updatedAt || at > updatedAt)) updatedAt = at;
  }
  return { version, updatedAt, count: list.length };
}

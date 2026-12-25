/* eslint-disable react-hooks/set-state-in-effect -- tải lại danh sách con khi vào/đổi mục (hành vi cũ) */
import { useCallback, useEffect, useState } from "react";
import { parentApi } from "../../../services/parentApi.js";

/** Danh sách con + con đang chọn của phụ huynh. Vào mục Quản lí con rồi
 *  quay lại thì tải lại vì liên kết thêm/gỡ có thể đã đổi. */
export function useParentChildren(active) {
  const [children, setChildren] = useState([]);
  const [childrenLoading, setChildrenLoading] = useState(true);
  const [childrenError, setChildrenError] = useState("");
  const [childId, setChildId] = useState(() => {
    try { return localStorage.getItem("edu_parent_child") || ""; } catch { return ""; }
  });

  const loadChildren = useCallback(async () => {
    try {
      const kids = await parentApi.children();
      setChildren(kids);
      setChildrenError("");
      setChildId((prev) => (kids.some((k) => k.id === prev) ? prev : kids[0]?.id || ""));
    } catch (e) {
      // Lỗi API (403 quyền/phiên…) KHÔNG được nuốt thành "chưa liên kết con":
      // phụ huynh đã liên kết mà mọi mục đều báo chưa liên kết là sai lệch
      // khó truy. Giữ lỗi thật để hiện kèm nút Thử lại.
      setChildren([]);
      setChildrenError(e.message || "Không tải được danh sách con.");
    } finally {
      setChildrenLoading(false);
    }
  }, []);

  useEffect(() => { loadChildren(); }, [loadChildren]);
  useEffect(() => { if (active !== "children") loadChildren(); }, [active, loadChildren]);

  const child = children.find((k) => k.id === childId) || children[0] || null;

  function pickChild(id) {
    setChildId(id);
    try { localStorage.setItem("edu_parent_child", id); } catch { /* bỏ qua */ }
  }

  return { children, child, childrenLoading, childrenError, loadChildren, pickChild };
}

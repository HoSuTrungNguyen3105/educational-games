import { type RouteConfig, index, route } from "@react-router/dev/routes";

// Đợt 2–4 migration SSR: vẫn một App cũ (src/App.jsx) với router hash tự
// chế bên trong, nhưng nay render phía server trên Render. Cần CẢ index
// lẫn catch-all: route "*" không khớp path rỗng sau basename
// (/educational-games/ → "/") nên trang chủ SSR ra body trống — đã tái
// hiện local 13/12/2026. Các đợt sau tách dần từng nhóm route trong
// src/lib/router.js thành route thật (thêm TRƯỚC catch-all này).
export default [
  index("routes/legacy.jsx", { id: "legacy-index" }),
  route("*", "routes/legacy.jsx", { id: "legacy-catchall" }),
] satisfies RouteConfig;

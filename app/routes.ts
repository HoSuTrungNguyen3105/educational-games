import { type RouteConfig, route } from "@react-router/dev/routes";

// Đơt 1: mot route catch-all duy nhat render nguyen App cu (src/App.jsx)
// voi router hash tu che o ben trong — app chay y het hien tai.
// Cac đơt sau tach dan tung nhom route trong src/lib/router.js thanh
// route that cua React Router (them route moi TRUOC catch-all nay).
export default [
  route("*", "routes/legacy.jsx"),
] satisfies RouteConfig;

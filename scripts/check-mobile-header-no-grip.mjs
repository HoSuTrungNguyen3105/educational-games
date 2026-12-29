// Home mobile: không còn nút lưới Grip bên trái (bánh răng Cài đặt bên
// phải đã mở cùng Menu). Logo -> tìm kiếm -> chuông -> Cài đặt -> Sáng/Tối.
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/home/MobileHeader.jsx", import.meta.url), "utf8");
const fail = (msg) => { console.error("FAIL:", msg); process.exit(1); };

if (/Grip/.test(src)) fail("MobileHeader còn Grip");
if (/aria-label="Menu"/.test(src)) fail("MobileHeader còn nút Menu bên trái");

const order = ['className="gq-mxmas__logo"', "<GameSearchInput", "<HomeNotificationBell", 'aria-label="Cài đặt"', "<ThemeToggle"];
let last = -1;
for (const token of order) {
  const idx = src.indexOf(token);
  if (idx === -1) fail(`thiếu ${token}`);
  if (idx < last) fail(`sai thứ tự tại ${token}`);
  last = idx;
}
console.log("check-mobile-header-no-grip OK");

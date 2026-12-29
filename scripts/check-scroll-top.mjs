import { readFileSync } from "node:fs";
const btn = readFileSync("src/components/home/ScrollTopButton.jsx", "utf8");
const home = readFileSync("src/screens/HomeScreen.jsx", "utf8");
const support = readFileSync("src/components/support/SupportRequestWidget.jsx", "utf8");
const ai = readFileSync("src/components/ai/AiChatWidget.jsx", "utf8");
const checks = [
  ["hiện khi cuộn >480", btn.includes("window.scrollY > 480")],
  ["cuộn mượt + reduced-motion", btn.includes('"smooth"') && btn.includes("prefers-reduced-motion")],
  ["ẩn không bấm/focus được", btn.includes("pointer-events-none") && btn.includes("tabIndex={visible ? 0 : -1}")],
  ["vị trí trên Ủng hộ mobile/desktop", btn.includes("bottom-[258px]") && btn.includes("lg:bottom-[192px]")],
  ["safe-area", btn.includes("safe-area-inset-bottom")],
  ["home gắn nút", home.includes("<ScrollTopButton />")],
  ["cụm nút đồng bộ ring/gradient", home.includes("ring-white/70") && support.includes("ring-white/70") && ai.includes("ring-white/70")],
];
let fail = 0;
for (const [name, ok] of checks) { console.log(ok ? "OK " : "FAIL", name); if (!ok) fail++; }
if (fail) process.exit(1);
console.log("check-scroll-top OK");

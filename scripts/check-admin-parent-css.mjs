// Chặn class Tailwind lọt lại vào admin/giáo viên/phụ huynh:
// các bề mặt này dùng CSS thường (edu-* trong admin-parent.css + admin.css).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const roots = ["src/pages/teacher", "src/pages/user/parent", "src/components/ui",
  "src/pages/user/ParentPage.jsx", "src/pages/user/ParentDashboard.jsx",
  "src/pages/LoginScreen.jsx", "src/pages/NoAccessPage.jsx"];
const tw = /^(sm|md|lg|xl|2xl|hover|focus|active|disabled|dark|group-hover|max-sm|min-\[\d+px\]):|^(flex|grid|hidden|block|inline-flex|items-|justify-|gap-|p[xytrbl]?-|m[xytrbl]?-|w-|h-|min-w-|max-w-|text-(xs|sm|base|lg|xl|\d|ink|white|ticket|teal|gold|paper|red|slate|\[)|bg-|border($|-)|rounded|shadow|font-(bold|semibold|medium|display|body|mono)|leading-|tracking-|uppercase|truncate|overflow-|relative|absolute|fixed|sticky|inset-|top-|left-|right-|bottom-|z-|opacity-|transition|duration-|cursor-|select-|pointer-events-|sr-only|animate-|col-span-|row-span-|order-|shrink|grow|basis-|self-|place-|content-|space-[xy]-|divide-|ring-|outline-|resize|whitespace-|break-|list-|object-|aspect-|rotate-|scale-|translate-|origin-|backdrop-|blur|brightness-|contrast-|grayscale|invert|sepia|drop-shadow|fill-|stroke-|from-|via-|to-)/;
let bad = [];
function check(file) {
  const src = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of src.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
    const body = (m[1] ?? m[2] ?? "").replace(/\$\{[^}]*\}/g, " ");
    for (const t of body.split(/\s+/)) if (t && tw.test(t)) bad.push(`${file}: ${t}`);
  }
}
function walk(p) { if (statSync(p).isDirectory()) readdirSync(p).forEach((e) => walk(join(p, e))); else if (/\.(jsx|js)$/.test(p)) check(p); }
roots.forEach(walk);
if (bad.length) { console.error("Class Tailwind trong admin/phụ huynh:\n" + [...new Set(bad)].join("\n")); process.exit(1); }
console.log("OK: admin/phụ huynh không còn class Tailwind");

// Chặn Tailwind và utility edu-* lọt lại vào admin/giáo viên/phụ huynh.
// Các bề mặt này dùng CSS truyền thống: một class semantic theo
// component/trang (vd .ai-chat-history__title) trong admin-parent.css/admin.css.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const roots = ["src/pages/teacher", "src/pages/user/parent", "src/components/ui",
  "src/pages/user/ParentPage.jsx", "src/pages/user/ParentDashboard.jsx",
  "src/pages/LoginScreen.jsx", "src/pages/NoAccessPage.jsx"];
const tw = /^(sm|md|lg|xl|2xl|hover|focus|active|disabled|dark|group-hover|max-sm|min-\[\d+px\]):|^(flex($|-)|grid($|-)|hidden($|-)|block($|-)|inline-flex|items-|justify-|gap-|p[xytrbl]?-|m[xytrbl]?-|w-|h-|min-w-|max-w-|text-(xs|sm|base|lg|xl|\d|ink|white|ticket|teal|gold|paper|red|slate|\[)|bg-|border($|-)|rounded|shadow|font-(bold|semibold|medium|display|body|mono)|leading-|tracking-|uppercase|truncate|overflow-|relative|absolute|fixed|sticky|inset-|top-|left-|right-|bottom-|z-|opacity-|transition|duration-|cursor-|select-|pointer-events-|sr-only|animate-|col-span-|row-span-|order-|shrink|grow|basis-|self-|place-|content-|space-[xy]-|divide-|ring-|outline-|resize|whitespace-|break-|list-|object-|aspect-|rotate-|scale-|translate-|origin-|backdrop-|blur|brightness-|contrast-|grayscale|invert|sepia|drop-shadow|fill-|stroke-|from-|via-|to-)/;
// Utility kiểu Tailwind chỉ thêm tiền tố edu- (edu-flex, edu-text-2xl, edu-px-3…).
// Class semantic edu-* thật (edu-admin, edu-menu-item, edu-management-grid,
// edu-grid-card…) không khớp mẫu này.
const eduUtility = /^edu-(sm|md|lg|xl|2xl|hover|focus|active|disabled|dark|group|file|placeholder|first|last|imp|accent|align|animate|aspect|backdrop|background|basis|bg|block|blur|border|bottom|break|brightness|col|content|contrast|cursor|divide|drop-shadow|duration|fill|fixed|flex|font|from|gap|grid|grow|h|hidden|inline|inset|items|justify|leading|left|list|m|max|min|object|opacity|order|origin|outline|overflow|p|place|pointer|relative|resize|right|ring|rotate|rounded|row|scale|select|self|shadow|shrink|space|sr|static|sticky|stroke|text|to|top|tracking|transition|translate|truncate|uppercase|via|visible|invisible|w|whitespace|z)(-|$)/;
const semanticEdu = /^edu-(admin|menu|page|list|table|row|grid-card|grid-badge|grid-foot|management-grid|card-grid|parent|side|stat|view|pager|more|mobile|tile|bar|icon|action|pdf|chat|system-toast|view-mode)/;
let bad = [];
function checkTokens(file, body) {
  for (const t of body.split(/\s+/)) {
    if (!t) continue;
    if (tw.test(t)) bad.push(`${file}: ${t}`);
    else if (eduUtility.test(t) && !semanticEdu.test(t)) bad.push(`${file}: ${t} (utility edu-*)`);
  }
}
function stripExpr(body) {
  let out = "", i = 0;
  while (i < body.length) {
    if (body.startsWith("${", i)) {
      let depth = 1; i += 2;
      while (i < body.length && depth) { if (body[i] === "{") depth++; else if (body[i] === "}") depth--; i++; }
      out += " ";
    } else out += body[i++];
  }
  return out;
}
const RAW_TAG_ALLOW = new Set([
  "src/components/ui/buttons/Button.jsx",
  "src/components/ui/forms/Input.jsx",
  "src/components/ui/forms/Select.jsx",
]);
function check(file) {
  const src = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  // Button/Input/Select dùng chung duy nhất: cấm thẻ thô và component
  // cũ tách riêng (PrimaryButton/GhostButton/IconButton/SearchInput/
  // PasswordInput) — khác biệt truyền qua props variant/size/className.
  const normalized = file.replace(/\\/g, "/");
  if (!RAW_TAG_ALLOW.has(normalized)) {
    for (const m of src.matchAll(/<(button|input|select|textarea)[\s>]/g)) {
      bad.push(`${file}: thẻ thô <${m[1]}> — dùng Button/Input/Select từ components/ui`);
    }
    for (const m of src.matchAll(/<(PrimaryButton|GhostButton|IconButton|SearchInput|PasswordInput)[\s>/]/g)) {
      bad.push(`${file}: <${m[1]}> tách riêng — dùng Button/Input với variant`);
    }
  }
  // className trực tiếp (quét template lồng nhau đúng cách)
  for (const m of src.matchAll(/className=/g)) {
    let i = m.index + m[0].length;
    if (src[i] === '"') {
      const j = src.indexOf('"', i + 1);
      if (j > i) checkTokens(file, src.slice(i + 1, j));
    } else if (src.startsWith("{`", i)) {
      i += 2; let body = "";
      while (i < src.length) {
        if (src[i] === "\\") { i += 2; continue; }
        if (src[i] === "`") break;
        if (src.startsWith("${", i)) {
          let depth = 1; i += 2;
          while (i < src.length && depth) {
            const c = src[i];
            if (c === '"' || c === "'" || c === "`") {
              i++;
              while (i < src.length && src[i] !== c) { if (src[i] === "\\") i++; i++; }
            } else if (c === "{") depth++;
            else if (c === "}") depth--;
            i++;
          }
          body += " ";
        } else body += src[i++];
      }
      checkTokens(file, body);
    }
  }
  // Chuỗi class trong biến/hằng/điều kiện (const inputCls = "…", ? "…" : "…")
  for (const m of src.matchAll(/"([^"\n]*edu-[^"\n]*)"|'([^'\n]*edu-[^'\n]*)'/g)) {
    checkTokens(file, m[1] ?? m[2] ?? "");
  }
}
function walk(p) { if (statSync(p).isDirectory()) readdirSync(p).forEach((e) => walk(join(p, e))); else if (/\.(jsx|js)$/.test(p)) check(p); }
roots.forEach(walk);
// CSS semantic không được định nghĩa lại utility edu-*
for (const cssFile of ["src/styles/admin-parent.css", "src/styles/admin.css"]) {
  const css = readFileSync(cssFile, "utf8");
  for (const m of css.matchAll(/\.(edu-[a-zA-Z0-9_-]+)/g)) {
    const t = m[1];
    if (eduUtility.test(t) && !semanticEdu.test(t)) bad.push(`${cssFile}: .${t} (utility edu-*)`);
  }
}
if (bad.length) { console.error("Class Tailwind/utility trong admin/phụ huynh:\n" + [...new Set(bad)].join("\n")); process.exit(1); }
console.log("OK: admin/phụ huynh class semantic CSS truyền thống, Button/Input/Select dùng chung, không Tailwind/utility edu-*/thẻ thô");

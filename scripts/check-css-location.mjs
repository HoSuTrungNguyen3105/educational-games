// CSS của app phải nằm chung ở src/styles (giữ thư mục con pages/components
// để tránh trùng tên). Ngoại lệ: CSS game tự chứa trong src/games — game
// offline nạp nguyên folder/iframe nên phải giữ cạnh game.
import { readdirSync } from "node:fs";
import { join } from "node:path";

const bad = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(css|scss)$/.test(entry.name)) bad.push(path);
  }
}
for (const root of ["src/pages", "src/components", "src/screens", "src/lib"]) {
  try { walk(root); } catch { /* thư mục không tồn tại thì bỏ qua */ }
}
for (const entry of readdirSync("src", { withFileTypes: true })) {
  if (entry.isFile() && /\.(css|scss)$/.test(entry.name)) bad.push(join("src", entry.name));
}
if (bad.length) {
  console.error("CSS nằm ngoài src/styles:\n" + bad.join("\n"));
  process.exit(1);
}
console.log("check-css-location OK");

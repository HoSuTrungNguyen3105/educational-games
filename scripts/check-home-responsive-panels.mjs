import assert from "node:assert";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../src/styles/pages/home-gq.css", import.meta.url), "utf8");
const tail = css.slice(css.indexOf("Home 29/12: Học tiếp + Bài tập sắp hạn"));
assert.ok(tail.length > 0, "có khối responsive Học tiếp/Bài tập sắp hạn");

for (const needle of [
  ".gq-academy__right .gq-continue",
  ".gq-upcoming--mobile",
  "min-width: 0;",
  "max-width: 100%;",
  "overflow-wrap: anywhere;",
  "grid-template-columns: minmax(0, 1fr) auto auto;",
  "white-space: normal;",
  "flex-wrap: wrap;",
  "@media (min-width: 821px) and (max-width: 980px)",
  "minmax(200px, 230px) minmax(280px, 1fr) minmax(200px, 240px)",
  "@media (max-width: 420px)",
]) {
  assert.ok(tail.includes(needle), `responsive panels thiếu: ${needle}`);
}

// Meta/tiến độ không còn bị ép một dòng gây tràn trong khối sửa.
assert.ok(!tail.includes("white-space: nowrap;\n  overflow: hidden"), "không ép meta một dòng");

console.log("check-home-responsive-panels OK");

import assert from "node:assert";
import fs from "node:fs";
const css = fs.readFileSync(new URL("../src/styles/pages/home-gq.css", import.meta.url), "utf8");
const tail = css.slice(css.indexOf("Home 02/01 chiều"));
assert.ok(tail.length > 0, "có khối thu nhỏ nút Học tiếp/Xem tiến độ");
for (const needle of [
  ".gq-academy__right .gq-continue__cta",
  ".gq-continue--mobile .gq-continue__cta",
  ".gq-upcoming--mobile .gq-continue__cta",
  "flex: 0 1 auto;",
  "width: auto;",
  "padding: 8px 14px;",
  "max-width: calc(100% - 58px);",
  "min-height: 44px;",
  "@media (max-width: 820px)",
  "padding: 9px 14px;",
]) assert.ok(tail.includes(needle), `thiếu: ${needle}`);
assert.ok(!tail.includes("padding: 11px 20px"), "không còn padding ngang 20px làm nút phình");
console.log("check-home-cta-width OK");

// WASD parkour phai nhan ngay lan dau: iframe duoc focus, trang cha
// forward phim, game chuan hoa code/key/numpad, blur nha phim.
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const game = read("src/games/offline/congvienparkour/parkour/game.js");
const page = read("src/pages/OfflineGamePage.jsx");
const manifest = read("src/games/offline/games-src/manifest.js");
const must = [
  [game, "function focusGame()", "game focus canvas/window"],
  [game, "cv.tabIndex=-1", "canvas focusable"],
  [game, "focusGame();if(fine)lock()", "play() focus truoc pointer lock"],
  [game, "Numpad8:'ArrowUp'", "numpad mui ten"],
  [game, "w:'KeyW'", "WASD theo e.key"],
  [game, "function normKey(e)", "chuan hoa phim"],
  [game, "function isTyping(e)", "khong nuot phim khi nhap lieu"],
  [game, "addEventListener('blur',releaseKeys)", "blur nha phim"],
  [game, "visibilitychange", "doi tab nha phim"],
  [page, "KEY_BRIDGE", "cau chuyen phim vao iframe"],
  [page, 'type: "gq:key"', "trang cha forward keydown/keyup"],
  [page, "contentWindow?.focus()", "focus iframe khi load"],
  [page, "tabIndex={0}", "iframe focusable"],
  [manifest, "congvienparkour/parkour', type: 'play-to-learn', playMode: 'offline', version: 7", "bump version parkour"],
];
for (const [src, needle, label] of must) {
  if (!src.includes(needle)) throw new Error(`check-parkour-wasd FAIL: thieu ${label} (${needle})`);
}
if ((game.match(/classList\.toggle\('bw'\)/g) || []).length > 2)
  throw new Error("check-parkour-wasd FAIL: phim B bi nghe trung");
console.log("check-parkour-wasd OK");

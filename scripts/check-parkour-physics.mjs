// Parkour vật lí: đáp sàn cao nhất khi sàn chồng nhau, chặn cạnh sàn,
// bước lên bậc/bám xuống dốc, lưới không gian, bước cố định, W/S leo ngay.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("../src/games/offline/congvienparkour/parkour/physics.js");
const PH = globalThis.ParkourPhysics;
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const plat = (x, y, z, w = 4, d = 4, o = {}) => ({
  x, y, z, w, d, th: 0, k: 0, cos: 1, sin: 0,
  m: { position: { x, y: y - 0.15, z }, visible: true }, ...o,
});
const fail = (m) => { throw new Error(`check-parkour-physics FAIL: ${m}`); };

// Sàn chồng nhau: nền cỏ y=0 đứng trước trong mảng, bục y=2 sau —
// rơi từ y=3 phải đáp bục (bản cũ đáp nền rồi bị đẩy ra).
const ground = plat(0, 0, 0, 30, 30), bench = plat(0, 2, 0);
let g = PH.pickGround([ground, bench], 0, 0, 2.4, 1.9, false);
if (!g || g.q !== bench) fail("không đáp sàn cao nhất khi chồng sàn");
// Đi dưới bục (chân y=0) không bị hút lên bục
g = PH.pickGround([ground, bench], 0, 0, 0, -0.05, true);
if (!g || g.q !== ground) fail("đi dưới sàn cao bị hút lên");
// Bước lên bậc .32 không cần nhảy; bậc .8 thì không tự bước
if (!PH.pickGround([plat(0, 0.32, 0)], 0, 0, 0, -0.02, true)) fail("không bước lên bậc .32");
if (PH.pickGround([plat(0, 0.8, 0)], 0, 0, 0, -0.02, true)) fail("tự bước lên bậc .8");
// Bám xuống: đang đứng trên sàn, sàn thấp hơn .5 vẫn bám (xuống bậc/dốc)
g = PH.pickGround([plat(0, -0.5, 0)], 0, 0, 0, -0.05, true);
if (!g || g.h !== -0.5) fail("không bám xuống bậc");
// Đang bay (wasOn=false) không bị hút xuống sàn dưới xa
if (PH.pickGround([plat(0, -0.5, 0)], 0, 0, 0, -0.05, false)) fail("bay bị hút xuống sàn");
// Chặn cạnh: tường cao 2 chặn thân; sàn thấp .3 bước qua được; đi dưới sàn cao lọt
if (!PH.sideHit(plat(0, 2, 0), 0, 0, 0)) fail("không chặn cạnh sàn cao");
if (PH.sideHit(plat(0, 0.3, 0), 0, 0, 0)) fail("chặn cả bậc thấp bước qua được");
if (PH.sideHit(plat(0, 4, 0), 0, 0, 0)) fail("chặn cả đường đi dưới sàn cao");
if (PH.sideHit(plat(0, 2, 0, 4, 4, { k: -0.4 }), 0, 0, 0)) fail("chặn ngang cầu trượt dốc");
// Lưới không gian: chỉ trả sàn gần, vẫn chứa sàn tại điểm đứng
const plats = [];
for (let i = 0; i < 200; i++) plats.push(plat(i * 20 - 2000, 0, (i % 10) * 20 - 100));
const near = PH.buildGrid(plats).near(plats[100].x, plats[100].z);
if (near.length >= plats.length) fail("lưới không gian không lọc bớt sàn");
if (!near.some((q) => PH.inside(q, q.x, q.z))) fail("lưới thiếu sàn tại chỗ");

// Nối dây trong game/loader
const game = read("src/games/offline/congvienparkour/parkour/game.js");
const html = read("src/games/offline/congvienparkour/parkour/index.html");
const page = read("src/pages/OfflineGamePage.jsx");
const must = [
  [html, 'src="physics.js"', "index nạp physics.js trước game.js"],
  [page, 'byName["physics.js"]', "loader nội tuyến physics.js vào srcdoc"],
  [game, "PH.pickGround(nearPlats(p.x,p.z)", "đáp đất qua physics + lưới gần"],
  [game, "PH.sideHit(q,nx,nz,p.y)", "chặn cạnh tách trục X/Z"],
  [game, "const STEP=1/120", "bước vật lí cố định 120Hz"],
  [game, "p.vy=f>0||K.Space?5:f<0?-3.5:0", "leo lưới W lên/S xuống ngay"],
  [game, "jumpBuf=.12", "đệm nhảy"],
  [game, "grid=PH.buildGrid(plats)", "dựng lưới không gian"],
  [game, "dynPlats=plats.filter", "world() chỉ quét sàn động"],
];
for (const [src, needle, label] of must)
  if (!src.includes(needle)) fail(`thiếu ${label} (${needle})`);
if (html.indexOf("physics.js") > html.indexOf("game.js")) fail("physics.js phải nạp trước game.js");
console.log("check-parkour-physics OK (đáp sàn cao nhất + chặn cạnh + lưới + bước cố định)");

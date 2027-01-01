// Parkour: D-pad 4 nút mobile đúng hướng camera, desktop pointer-lock ẩn
// chuột, Màn Đỉnh Cao Cầu Vồng có quest/checkpoint/sao.
import { readFileSync } from "node:fs";
const read=(p)=>readFileSync(new URL(`../${p}`,import.meta.url),"utf8");
const game=read("src/games/offline/congvienparkour/parkour/game.js");
const html=read("src/games/offline/congvienparkour/parkour/index.html");
const css=read("src/games/offline/congvienparkour/parkour/style.css");
const manifest=read("src/games/offline/games-src/manifest.js");
const offlinePage=read("src/pages/OfflineGamePage.jsx");
const must=[
 [html,'id="dpad"',"D-pad mobile"],[html,'data-dir="up"',"nút lên"],[html,'data-dir="down"',"nút xuống"],
 [html,'data-dir="left"',"nút trái"],[html,'data-dir="right"',"nút phải"],[html,'id="locktip"',"gợi ý khóa chuột"],
 [css,"@media (pointer:coarse)","D-pad chỉ hiện cảm ứng"],[css,"body.locked","ẩn chuột khi khóa"],
 [game,"const dpad={up:0,down:0,left:0,right:0}","trạng thái D-pad"],
 [game,"dpad.up?1:0","lên = thẳng theo camera"],[game,"dpad.right?1:0","phải theo camera"],
 [game,"requestPointerLock({unadjustedMovement:true})","pointer lock đồng bộ chuột"],
 [game,"pointerlockchange","đồng bộ trạng thái khóa chuột"],
 [game,"MÀN ĐỈNH CAO CẦU VỒNG","màn đỉnh cao"],[game,"'summit'","quest đỉnh vinh quang"],
 [game,"parkCp(70,18.6,72,'Màn Đỉnh Cao')","checkpoint màn đỉnh cao"],
 [manifest,"version: 7","bump version parkour"],
 [offlinePage,"allow-pointer-lock","iframe offline cap quyen khoa chuot"],
 [offlinePage,'allow="pointer-lock"',"permissions policy pointer-lock"],
 [game,"cam.rotation.order='YXZ'","camera yaw truoc pitch"],
 [game,"e.pointerType==='mouse')lock()","bam trong game la khoa chuot"],
];
for(const[src,needle,label]of must)if(!src.includes(needle))throw new Error(`check-parkour-controls FAIL: thiếu ${label} (${needle})`);
console.log("check-parkour-controls OK (D-pad mobile + pointer lock + Màn Đỉnh Cao)");

const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/plantvsanimal-QwsR72DL.js","assets/rolldown-runtime-C0FnF6B9.js"])))=>i.map(i=>d[i]);
import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{T as r,h as i,t as a}from"./api-B-lfM0Fp.js";import{t as o}from"./circle-question-mark-BHa-6p7m.js";import{t as s}from"./lock-DHgz4bu_.js";import{t as c}from"./wifi-off-CM8a05_M.js";import{t as l}from"./preload-helper-C7XEsXvV.js";import{Dt as u,Jt as d,Sr as f,Ur as p,_ as ee,a as m,c as h,d as g,g as _,h as v,l as y,o as b,u as x}from"./index-BEFJwxSq.js";import{t as S}from"./gameCache-C6NU21_B.js";var C=e(t(),1);function w(e,t=0){let[n,r]=(0,C.useState)(t),[i,a]=(0,C.useState)(!1),[o,s]=(0,C.useState)(!1),[c,l]=(0,C.useState)(null),u=(0,C.useCallback)(async()=>{if(e){s(!0);try{let n=await b.getVersion(e);n&&(r(n.version),a(n.version>t),l(new Date().toISOString()))}catch(t){console.error(`[useGameVersion] Lỗi kiểm tra phiên bản ${e}:`,t)}finally{s(!1)}}},[e,t]);return(0,C.useEffect)(()=>{if(!e)return;let n=m.subscribe(e,n=>{console.log(`[useGameVersion] Nhận thông báo cập nhật cho ${e}:`,n),r(n.version),a(n.version>t),l(new Date().toISOString())});return u(),()=>{n()}},[e,t,u]),(0,C.useEffect)(()=>{t>0&&n>0&&a(n>t)},[t,n]),{latestVersion:n,hasUpdate:i,checking:o,lastChecked:c,checkForUpdate:u,markAsUpdated:(0,C.useCallback)(()=>{a(!1),r(t)},[t])}}var T=`edu_offgames_pending_v1`,E=`edu_offgame_stamps_v1`,D=`edu_offgame_keys_v1`,O=`offline:`,k=262144,A=2500,j=2500,M=15e3,N=[`edu_`,`gq_`,`pwa-`],P=null,F=!1,I=!1,L=null,R=!1;function z(e,t){try{let n=localStorage.getItem(e);return n?JSON.parse(n):t}catch{return t}}function B(e,t){try{t?localStorage.setItem(e,JSON.stringify(t)):localStorage.removeItem(e)}catch{}}function V(e){return`${O}${e}`}function H(e,t){P?.keys.add(t);let n=z(D,{}),r=n[e]||(n[e]=[]);r.includes(t)||(r.push(t),B(D,n))}function U(e){return z(D,{})[e]||[]}function W(e,t){return Promise.race([e,new Promise((e,n)=>setTimeout(()=>n(Error(`timeout`)),t))])}function te(){if(F)return;F=!0;let e=Storage.prototype.setItem,t=Storage.prototype.removeItem;Storage.prototype.setItem=function(t,n){e.call(this,t,n),G(String(t))},Storage.prototype.removeItem=function(e){t.call(this,e),G(String(e))}}function ne(e){G(String(e||``))}function G(e){if(!P||P.restoring||N.some(t=>e.startsWith(t)))return;H(P.gameId,e);let t=z(E,{}),n=t[P.gameId]||(t[P.gameId]={});n[e]=Date.now(),B(E,t),K()}function K(){L&&clearTimeout(L),L=setTimeout(()=>{L=null,J(),Y()},j)}function q(){if(!P)return null;let e=z(E,{})[P.gameId]||{},t=new Set([...U(P.gameId),...P.keys]),n={},r=0;for(let i of t){let t=localStorage.getItem(i);if(t!==null){if(t.length>k||r+t.length>2097152){console.warn(`[offlineGameSync] Bỏ qua key quá lớn: ${i}`);continue}r+=t.length,n[i]={at:e[i]||Date.now(),val:t}}}return Object.keys(n).length?{v:1,entries:n}:null}function J(){if(!P)return;let e=q();if(!e)return;let t=z(T,{});t[P.gameId]={gameState:e,gameName:P.name,queuedAt:Date.now()},B(T,t)}async function Y(){if(I||!r()?.token||typeof navigator<`u`&&navigator.onLine===!1)return;let e=z(T,{}),t=Object.keys(e);if(t.length){I=!0;try{for(let n of t){let t=e[n];try{await i.upsertGame(V(n),{gameName:t.gameName||n,gameState:t.gameState});let e=z(T,{});(!e[n]||e[n].queuedAt===t.queuedAt)&&delete e[n],B(T,e)}catch{}}}finally{I=!1}}}async function X(e,t){Z(),te(),re(),P={gameId:e,name:t||e,keys:new Set,restoring:!0};let n=null;if(r()?.token&&navigator.onLine!==!1)try{n=(await W(i.getGame(V(e)),A))?.gameState?.entries||null}catch{}if(P&&P.gameId===e&&n){let t=z(E,{}),r=t[e]||(t[e]={});for(let[t,i]of Object.entries(n)){if(typeof i?.val!=`string`||i.val.length>k)continue;H(e,t);let n=localStorage.getItem(t);if(n===i.val){r[t]===void 0&&(r[t]=i.at||Date.now());continue}let a=r[t];n!==null&&(a===void 0||a>=(i.at||0))?r[t]=Date.now():(localStorage.setItem(t,i.val),r[t]=i.at||Date.now())}B(E,t)}P&&P.gameId===e&&(P.restoring=!1),Y()}function Z(){P&&(L&&(clearTimeout(L),L=null),P.restoring||J(),P=null,Y())}function re(){R||typeof window>`u`||(R=!0,window.addEventListener(`online`,Y),document.addEventListener(`visibilitychange`,()=>{document.hidden||Y()}),window.addEventListener(`pagehide`,()=>{P&&!P.restoring&&J()}),setInterval(()=>Y(),M))}var Q=`/* ============================================================================
   tokens.css — NGUỒN SỰ THẬT DUY NHẤT về màu + font của game offline.
   Được nạp 2 nơi:
     · scripts/build-offline-games.mjs chèn vào <style> của lib/shell.html
       → 17 game sinh tự động dùng đúng biến này.
     · OfflineGamePage.jsx đọc bằng ?raw rồi tiêm vào <head> của MỌI game
       (kể cả game viết tay) → chạy trong app là cùng một bộ màu/font.
   Vì vậy file này CHỈ được chứa: biến :root, class .gq-*, và #homeBackBtn.
   Không viết selector trần (body, h1, .btn…) — tiêm vào game viết tay sẽ đè
   lên nền/tông màu riêng của chúng và làm hỏng theme.
   ========================================================================== */

:root {
  /* Bảng màu lấy từ ứng dụng (index.html + src/index.css) để game không lệch
     khỏi phần còn lại của trang khi nằm trong khung iframe. */
  --ink: #1d2e4a;
  --ink2: #16233a;
  --paper: #fff6e7;
  --card: #fffbf2;
  --bg: #fff3de;
  --stage: #fff6e7;
  --line: #e6dcc4;
  --sun: #f4b942;
  --gold: #f4b942;
  --tomato: #e4572e;
  --ticket: #e4572e;
  --mint: #1b998b;
  --teal: #1b998b;
  --accent: #1b998b;
  --onaccent: #ffffff;
  --sky: #4b9dff;
  --lilac: #8b5cf6;
  --purple: #8b5cf6;
  --pink: #ff6f91;
  --lime: #9bd44a;
  --amber: #f4b942;
  --coral: #ff8a6a;
  --ok: #22b573;
  --bad: #f0483e;
  --shadow: 4px 4px 0 var(--ink);

  /* Font: Baloo 2 có weight 800 (shell + đa số game viết tay đang dùng),
     Be Vietnam Pro cho chữ thường — thống nhất toàn bộ thư mục offline. */
  --head: "Baloo 2", "Fredoka", "Nunito", "Segoe UI", system-ui, sans-serif;
  --body: "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif;
}

/* Nút "về trang chủ" mà mọi game tự đặt ở góc trên-trái. Trong app thì React
   đã vẽ nút riêng nên CSS .gq-embedded ẩn cái này đi (xem OfflineGamePage). */
.gq-home-btn,
#homeBackBtn {
  position: fixed;
  z-index: 2147483000;
  top: calc(env(safe-area-inset-top, 0px) + 10px);
  left: calc(env(safe-area-inset-left, 0px) + 10px);
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  cursor: pointer;
  font-family: var(--head);
  font-size: 20px;
  font-weight: 800;
  line-height: 1;
  color: var(--ink);
  background: var(--card);
  border: 3px solid var(--ink);
  box-shadow: 0 4px 0 var(--ink), 0 8px 14px rgba(0, 0, 0, .22);
  transition: transform .12s, box-shadow .12s;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
}

.gq-home-btn:hover,
#homeBackBtn:hover {
  filter: brightness(1.06);
}

.gq-home-btn:active,
#homeBackBtn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 var(--ink), 0 3px 6px rgba(0, 0, 0, .22);
}

.gq-home-btn:focus-visible,
#homeBackBtn:focus-visible {
  outline: 3px solid var(--sky);
  outline-offset: 2px;
}

/* HUD / panel / toast dùng chung cho game viết tay chưa có style riêng. */
.gq-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--card);
  border: 2.5px solid var(--ink);
  border-radius: 999px;
  padding: 5px 12px;
  font-family: var(--body);
  font-weight: 700;
  font-size: 14px;
  color: var(--ink);
}

.gq-panel {
  background: var(--card);
  border: 3px solid var(--ink);
  border-radius: 22px;
  padding: 20px;
  box-shadow: var(--shadow);
  color: var(--ink);
  font-family: var(--body);
}

.gq-btn {
  font-family: var(--head);
  font-weight: 800;
  border: 3px solid var(--ink);
  border-radius: 14px;
  padding: 12px 20px;
  font-size: 16px;
  color: var(--ink);
  background: var(--sun);
  box-shadow: 3px 3px 0 var(--ink);
  cursor: pointer;
  transition: transform .1s, box-shadow .1s;
}

.gq-btn:active {
  transform: translate(3px, 3px);
  box-shadow: 0 0 0 var(--ink);
}

.gq-btn.alt {
  background: var(--card);
}

/* Nút "chơi lại" của game nằm cùng góc với nút của app → game nào tự đặt
   #back thì dời xuống dưới --gq-topbar (56px) để không đè lên nhau. */
:root {
  --gq-topbar: 56px;
  --gq-home-offset: calc(var(--gq-topbar) + 8px);
}

@media (prefers-reduced-motion:reduce) {

  .gq-home-btn,
  #homeBackBtn,
  .gq-btn {
    transition: none;
  }
}
`,$=n(),ie=Object.fromEntries(Object.entries(Object.assign({"../games/offline/anagram.html":()=>l(()=>import(`./anagram-CkpKJjQd.js`).then(e=>e.default),[]),"../games/offline/apple-worm.html":()=>l(()=>import(`./apple-worm-chjEYhch.js`).then(e=>e.default),[]),"../games/offline/bug-smash.html":()=>l(()=>import(`./bug-smash-CcO0dHK-.js`).then(e=>e.default),[]),"../games/offline/butterfly-net.html":()=>l(()=>import(`./butterfly-net-DWnYhTuA.js`).then(e=>e.default),[]),"../games/offline/cargo-seesaw.html":()=>l(()=>import(`./cargo-seesaw-DI2Zf690.js`).then(e=>e.default),[]),"../games/offline/cargo.html":()=>l(()=>import(`./cargo-qmr15d4O.js`).then(e=>e.default),[]),"../games/offline/chem.html":()=>l(()=>import(`./chem-Cqi0Atup.js`).then(e=>e.default),[]),"../games/offline/clear-board.html":()=>l(()=>import(`./clear-board-Cbt4PWvy.js`).then(e=>e.default),[]),"../games/offline/clock.html":()=>l(()=>import(`./clock-CTad0iVx.js`).then(e=>e.default),[]),"../games/offline/cloud-tower-climb.html":()=>l(()=>import(`./cloud-tower-climb-D-Ks7HwT.js`).then(e=>e.default),[]),"../games/offline/color-blocks.html":()=>l(()=>import(`./color-blocks-D0KJ2YUv.js`).then(e=>e.default),[]),"../games/offline/color-bricks.html":()=>l(()=>import(`./color-bricks-B9dZur73.js`).then(e=>e.default),[]),"../games/offline/compare.html":()=>l(()=>import(`./compare-DiOMu28f.js`).then(e=>e.default),[]),"../games/offline/crate-push-3d.html":()=>l(()=>import(`./crate-push-3d-C53ZKCV6.js`).then(e=>e.default),[]),"../games/offline/cubemew.html":()=>l(()=>import(`./cubemew-D9BVst3B.js`).then(e=>e.default),[]),"../games/offline/discovery-maze.html":()=>l(()=>import(`./discovery-maze-Bn2P453L.js`).then(e=>e.default),[]),"../games/offline/dua-xe-deo-doc.html":()=>l(()=>import(`./dua-xe-deo-doc-CcUevDTD.js`).then(e=>e.default),[]),"../games/offline/fieldrunner.html":()=>l(()=>import(`./fieldrunner-zsuAyx6r.js`).then(e=>e.default),[]),"../games/offline/find-the-number.html":()=>l(()=>import(`./find-the-number-JTEyaw-l.js`).then(e=>e.default),[]),"../games/offline/first-person-parkour.html":()=>l(()=>import(`./first-person-parkour-B9hkCcGH.js`).then(e=>e.default),[]),"../games/offline/flap.html":()=>l(()=>import(`./flap-BPAD8QC8.js`).then(e=>e.default),[]),"../games/offline/fruit-jar.html":()=>l(()=>import(`./fruit-jar-BGY6P3yz.js`).then(e=>e.default),[]),"../games/offline/fruit-slash.html":()=>l(()=>import(`./fruit-slash-B1csc5Pf.js`).then(e=>e.default),[]),"../games/offline/g2048.html":()=>l(()=>import(`./g2048-BVYDl8I5.js`).then(e=>e.default),[]),"../games/offline/garden-pairs.html":()=>l(()=>import(`./garden-pairs-BfrLR0y4.js`).then(e=>e.default),[]),"../games/offline/happy-farm.html":()=>l(()=>import(`./happy-farm-BAyo8Qar.js`).then(e=>e.default),[]),"../games/offline/knowledge-maze.html":()=>l(()=>import(`./knowledge-maze-DzWr7QXQ.js`).then(e=>e.default),[]),"../games/offline/labyrinth.html":()=>l(()=>import(`./labyrinth-CTudlLYN.js`).then(e=>e.default),[]),"../games/offline/letter-climb.html":()=>l(()=>import(`./letter-climb-Cq_DJA3i.js`).then(e=>e.default),[]),"../games/offline/math.html":()=>l(()=>import(`./math-DaUulj3p.js`).then(e=>e.default),[]),"../games/offline/maze-quest.html":()=>l(()=>import(`./maze-quest-D_MqbYyq.js`).then(e=>e.default),[]),"../games/offline/memory.html":()=>l(()=>import(`./memory-DXFnNgMw.js`).then(e=>e.default),[]),"../games/offline/merge-and-blast.html":()=>l(()=>import(`./merge-and-blast-BwZV1V3l.js`).then(e=>e.default),[]),"../games/offline/meteor-dodge.html":()=>l(()=>import(`./meteor-dodge-B3_jPS08.js`).then(e=>e.default),[]),"../games/offline/mewminigames.html":()=>l(()=>import(`./mewminigames-DZAZWN2f.js`).then(e=>e.default),[]),"../games/offline/mini-zoo.html":()=>l(()=>import(`./mini-zoo-BU3d0_tx.js`).then(e=>e.default),[]),"../games/offline/neon-brick-breaker.html":()=>l(()=>import(`./neon-brick-breaker-DcWRZ50H.js`).then(e=>e.default),[]),"../games/offline/night-strike.html":()=>l(()=>import(`./night-strike-DhBjyi5V.js`).then(e=>e.default),[]),"../games/offline/number-fishing.html":()=>l(()=>import(`./number-fishing-D7MkUfVT.js`).then(e=>e.default),[]),"../games/offline/paper-boat-race.html":()=>l(()=>import(`./paper-boat-race-9pzFnURq.js`).then(e=>e.default),[]),"../games/offline/parkour-3d-pro.html":()=>l(()=>import(`./parkour-3d-pro-C6x7edqd.js`).then(e=>e.default),[]),"../games/offline/pattern.html":()=>l(()=>import(`./pattern-C1zbMjWJ.js`).then(e=>e.default),[]),"../games/offline/phithuyentrithuc.html":()=>l(()=>import(`./phithuyentrithuc-CAM45z3G.js`).then(e=>e.default),[]),"../games/offline/plantvsanimal.html":()=>l(()=>import(`./plantvsanimal-QwsR72DL.js`).then(e=>e.n).then(e=>e.default),__vite__mapDeps([0,1])),"../games/offline/quiz.html":()=>l(()=>import(`./quiz-B8zonJOA.js`).then(e=>e.default),[]),"../games/offline/relax-corner.html":()=>l(()=>import(`./relax-corner-Ca5rzzgh.js`).then(e=>e.default),[]),"../games/offline/rhythm-ring.html":()=>l(()=>import(`./rhythm-ring-Bnthtk-5.js`).then(e=>e.default),[]),"../games/offline/riddle.html":()=>l(()=>import(`./riddle-DxXiUmVE.js`).then(e=>e.default),[]),"../games/offline/scramble.html":()=>l(()=>import(`./scramble-BleRb991.js`).then(e=>e.default),[]),"../games/offline/shadow-match.html":()=>l(()=>import(`./shadow-match-D5xo8HAG.js`).then(e=>e.default),[]),"../games/offline/shapecount.html":()=>l(()=>import(`./shapecount-C_opw8rr.js`).then(e=>e.default),[]),"../games/offline/simon.html":()=>l(()=>import(`./simon-jv_9i7Ip.js`).then(e=>e.default),[]),"../games/offline/snake.html":()=>l(()=>import(`./snake-yNWpTqoO.js`).then(e=>e.default),[]),"../games/offline/spin-jump.html":()=>l(()=>import(`./spin-jump-C282oqFE.js`).then(e=>e.default),[]),"../games/offline/spirit-realm.html":()=>l(()=>import(`./spirit-realm-BdsdrSsU.js`).then(e=>e.default),[]),"../games/offline/star-catcher.html":()=>l(()=>import(`./star-catcher-CvXmF0WT.js`).then(e=>e.default),[]),"../games/offline/stroop.html":()=>l(()=>import(`./stroop-BfMtcAl4.js`).then(e=>e.default),[]),"../games/offline/sumseq.html":()=>l(()=>import(`./sumseq-CsS5cUZ2.js`).then(e=>e.default),[]),"../games/offline/temple-run-2d.html":()=>l(()=>import(`./temple-run-2d-DcOp7Hcp.js`).then(e=>e.default),[]),"../games/offline/tree-grower.html":()=>l(()=>import(`./tree-grower-OWs-Qwso.js`).then(e=>e.default),[]),"../games/offline/windland.html":()=>l(()=>import(`./windland-DSK032OK.js`).then(e=>e.default),[])})).map(([e,t])=>[e.split(`/`).pop().replace(/\.html$/,``).toLowerCase(),t])),ae=`<style>html.gq-embedded #homeBackBtn,html.gq-embedded .bar>.back{display:none!important}html.gq-embedded body{padding-top:56px!important;box-sizing:border-box}html.gq-embedded #app{padding-top:8px!important}html.gq-embedded .sq#back{top:64px!important}</style><script>try{if(window.parent&&window.parent!==window)document.documentElement.classList.add("gq-embedded")}catch(e){}<\/script>`,oe=`<script>(function(){window.addEventListener("message",function(ev){var d=ev.data;if(!d||d.type!=="gq:flush")return;try{if(typeof window.__gqFlush==="function")window.__gqFlush();}catch(e){}try{window.dispatchEvent(new CustomEvent("gq:flush"));}catch(e){}try{document.dispatchEvent(new CustomEvent("gq:flush"));}catch(e){}try{ev.source&&ev.source.postMessage({type:"gq:flushed"},"*");}catch(e){}});})();<\/script>`,se=`<script>(function(){try{var P=Storage.prototype,set=P.setItem,del=P.removeItem;function tell(k){try{if(window.parent&&window.parent!==window)window.parent.postMessage({type:"gq:storage",key:String(k)},"*");}catch(e){}}P.setItem=function(k,v){set.call(this,k,v);tell(k);};P.removeItem=function(k){del.call(this,k);tell(k);};}catch(e){}})();<\/script>`,ce=`<script>window.EG_API_BASE=${JSON.stringify(a)};<\/script>`,le=`<base href="/educational-games/">`,ue=/(?:src|href)="(?!https?:|data:|#|\/)[^"]+"/i;function de(e){let t=`<style id="gq-tokens">${Q}</style>`,n=`${ce}${ae}${oe}`,r=`${ue.test(e)?le:``}${t}${se}`,i=/<head[^>]*>/i.test(e)?e.replace(/<head[^>]*>/i,e=>`${e}${r}`):`${r}${e}`;return/<\/body>/i.test(i)?i.replace(/<\/body>/i,()=>`${n}</body>`):i+n}function fe({gameId:e,userAuth:t}){let n=(0,C.useRef)(null),r=ee(e),i=r===`School_mission`||r===`school-mission`;(0,C.useEffect)(()=>{i&&p(`/school-mission`)},[i]);let a=i?void 0:ie[String(r||``).toLowerCase()],[l,m]=(0,C.useState)({id:null,html:null,failed:!1});(0,C.useEffect)(()=>{if(!a)return;let e=!1;return a().then(t=>{if(e)return;let n=typeof t==`string`?t:t?.default;m(typeof n==`string`?{id:r,html:n,failed:!1}:{id:r,html:null,failed:!0})}).catch(()=>{e||m({id:r,html:null,failed:!0})}),()=>{e=!0}},[r,a]);let T=l.id===r&&l.html!=null,E=T?l.html:null,D=l.id===r&&l.failed,[O,k]=(0,C.useState)(!1),[A,j]=(0,C.useState)(void 0),[M,N]=(0,C.useState)(null),[P,F]=(0,C.useState)(null),I=(0,C.useRef)(null),L=(0,C.useRef)(null),R=e=>{let t=n.current?.contentWindow;t&&t.postMessage({type:`gq:wallet`,...e,online:navigator.onLine},`*`)},z=(0,C.useCallback)(()=>new Promise(e=>{let t=n.current?.contentWindow;if(!t)return e();let r=!1,i=()=>{r||(r=!0,window.removeEventListener(`message`,a),clearTimeout(o),e())};function a(e){e.source===t&&e.data?.type===`gq:flushed`&&i()}window.addEventListener(`message`,a);let o=setTimeout(i,250);try{t.postMessage({type:`gq:flush`},`*`)}catch{i()}}),[]),B=(0,C.useCallback)(()=>{z().then(()=>p(`/`))},[z]),V=(0,C.useMemo)(()=>E?v(r)||_(r,E):null,[r,E]);(0,C.useEffect)(()=>{if(!a)return;let e=!1;return X(r,v(r)?.name).finally(()=>{e||F(r)}),()=>{e=!0,Z()}},[r,a]);let H=P===r,U=H&&T,{hasUpdate:W,checkForUpdate:te,markAsUpdated:G}=w(V?.playMode===`offline`&&A!==void 0?r:null,A||0);(0,C.useEffect)(()=>{if(!a)return;let e=!1,t=()=>{let e=n.current?.contentWindow;e&&I.current&&e.postMessage({type:`gq:gameData`,...I.current},`*`)};return L.current=t,(async()=>{let n=await S.getRecord(r).catch(()=>null);if(!e&&(j(n?.version||0),n&&(I.current={data:n.data,version:n.version},t(),navigator.onLine||N({version:n.version,cachedAt:n.cachedAt})),navigator.onLine))try{let[n,i]=await Promise.all([b.getData(r),b.getVersion(r)]);if(e)return;if(n){let e=i?.version||0;await S.save(r,n,e).catch(()=>{}),I.current={data:n,version:e},t(),j(e),N(null)}}catch{}})(),()=>{e=!0,L.current=null}},[r,a]),(0,C.useEffect)(()=>{let e=e=>{e.source===n.current?.contentWindow&&(e.data?.type===`quit`&&B(),e.data?.type===`gq:walletGet`&&(R(x()),y().then(R)),e.data?.type===`gq:walletDelta`&&R(h(Number(e.data.data?.amount)||0)),e.data?.type===`gq:storage`&&ne(e.data.key))};return window.addEventListener(`message`,e),()=>window.removeEventListener(`message`,e)},[B]),(0,C.useEffect)(()=>{let e=!1,t=()=>y().then(t=>{e||R(t)}),n=()=>R(x());t();let r=g(n);return window.addEventListener(`online`,t),window.addEventListener(`offline`,n),()=>{e=!0,r(),window.removeEventListener(`online`,t),window.removeEventListener(`offline`,n)}},[]),(0,C.useEffect)(()=>{W&&V?.playMode===`offline`&&k(!0)},[W,V]);let K=async()=>{if(!(!V||V.playMode!==`offline`)){try{let[e,t]=await Promise.all([b.getData(r),b.getVersion(r)]);e&&await S.save(r,e,t?.version||0).catch(()=>{})}catch(e){console.error(`Lỗi cập nhật game:`,e)}G(),k(!1),window.location.reload()}},q=t?.user;return q?.role===`parent`&&!u(q,`games.playOffline`)?(0,$.jsx)(`div`,{className:`fixed inset-0 grid place-items-center bg-paper`,children:(0,$.jsxs)(`div`,{className:`text-center max-w-md px-5`,children:[(0,$.jsx)(`div`,{className:`flex justify-center text-ink/25`,children:(0,$.jsx)(s,{className:`w-12 h-12`})}),(0,$.jsx)(`p`,{className:`mt-3 font-display text-lg font-bold text-ink`,children:`Game offline đang khoá`}),(0,$.jsx)(`p`,{className:`mt-1 text-sm text-ink/60`,children:`Tài khoản phụ huynh hiện chưa được cấp quyền chơi game offline. Bố/mẹ vẫn xem được báo cáo học tập của con ở Góc phụ huynh; game học tập chỉ vào được khi bé mời chơi cùng.`}),(0,$.jsx)(`button`,{onClick:()=>p(`/parent`),className:`mt-4 rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5`,children:`← Về Góc phụ huynh`})]})}):i?(0,$.jsx)(`div`,{className:`fixed inset-0 grid place-items-center bg-paper`,children:(0,$.jsx)(d,{label:`Đang mở Trường Vui Vẻ...`})}):a?D?(0,$.jsx)(`div`,{className:`fixed inset-0 grid place-items-center bg-paper`,children:(0,$.jsxs)(`div`,{className:`text-center max-w-md px-5`,children:[(0,$.jsx)(`div`,{className:`flex justify-center text-ink/25`,children:(0,$.jsx)(o,{className:`w-12 h-12`})}),(0,$.jsx)(`p`,{className:`mt-3 font-display text-lg font-bold text-ink`,children:`Không tải được game`}),(0,$.jsxs)(`p`,{className:`mt-1 text-sm text-ink/60`,children:[`id: `,String(r||`(rỗng)`)]}),(0,$.jsx)(`p`,{className:`mt-3 text-xs text-ink/45`,children:`File game chưa tải về được (mạng chập chờn hoặc bản mới đang cập nhật). Hãy thử tải lại trang.`}),(0,$.jsxs)(`div`,{className:`mt-4 flex justify-center gap-2`,children:[(0,$.jsx)(`button`,{onClick:()=>window.location.reload(),className:`rounded-full border-2 border-ink bg-paper2 px-4 py-2 text-sm font-extrabold text-ink shadow-sm hover:bg-white`,children:`Tải lại trang`}),(0,$.jsx)(`button`,{onClick:()=>p(`/`),className:`rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5`,children:`← Về trang chủ`})]})]})}):(0,$.jsxs)(`div`,{className:`fixed inset-0 bg-paper`,children:[(0,$.jsxs)(`div`,{className:`absolute top-3 left-3 z-20 flex items-center gap-2`,children:[(0,$.jsx)(`button`,{type:`button`,onClick:B,className:`rounded-full border-2 border-ink bg-paper2 px-3 py-1.5 text-sm font-extrabold text-ink shadow hover:bg-white`,"aria-label":`Về trang chủ`,children:`← Trang chủ`}),r===`fieldrunner`&&(0,$.jsx)(`span`,{className:`rounded-full border-2 border-ink bg-[#ffe9a8] px-3 py-1.5 text-xs font-extrabold text-ink shadow`,children:`💰 Dùng xu tài khoản`})]}),U?(0,$.jsx)(`iframe`,{ref:n,title:V.name,srcDoc:de(E),onLoad:()=>{L.current?.(),R(x())},sandbox:`allow-scripts allow-same-origin`,className:`h-full w-full border-0`}):(0,$.jsx)(`div`,{className:`fixed inset-0 grid place-items-center bg-paper`,children:(0,$.jsx)(d,{label:H?`Đang tải game...`:`Đang tải dữ liệu đã lưu...`})}),M&&(0,$.jsxs)(`div`,{className:`fixed bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white shadow-lg`,children:[(0,$.jsx)(c,{className:`w-3.5 h-3.5`}),` Ngoại tuyến — đang dùng dữ liệu đã lưu (bản v`,M.version,`)`]}),O&&(0,$.jsx)(`div`,{className:`fixed top-4 right-4 z-50 max-w-sm`,children:(0,$.jsx)(`div`,{className:`rounded-xl border-2 border-teal bg-paper2 p-4 shadow-lg`,children:(0,$.jsxs)(`div`,{className:`flex items-start gap-3`,children:[(0,$.jsx)(`div`,{className:`text-teal`,children:(0,$.jsx)(f,{className:`w-6 h-6`})}),(0,$.jsxs)(`div`,{className:`flex-1`,children:[(0,$.jsx)(`h3`,{className:`font-display text-sm font-bold text-ink`,children:`Có phiên bản mới!`}),(0,$.jsxs)(`p`,{className:`mt-1 text-xs text-ink/60`,children:[`Game "`,V.name,`" đã có phiên bản mới. Cập nhật để trải nghiệm tốt hơn.`]}),(0,$.jsxs)(`div`,{className:`mt-3 flex gap-2`,children:[(0,$.jsx)(`button`,{onClick:K,className:`flex-1 rounded-lg bg-teal px-3 py-2 text-xs font-bold text-white hover:bg-teal/90`,children:`Cập nhật ngay`}),(0,$.jsx)(`button`,{onClick:()=>k(!1),className:`flex-1 rounded-lg border-2 border-ink/10 bg-white px-3 py-2 text-xs font-bold text-ink/70 hover:bg-ink/5`,children:`Để sau`})]})]})]})})})]}):(0,$.jsx)(`div`,{className:`fixed inset-0 grid place-items-center bg-paper`,children:(0,$.jsxs)(`div`,{className:`text-center max-w-md px-5`,children:[(0,$.jsx)(`div`,{className:`flex justify-center text-ink/25`,children:(0,$.jsx)(o,{className:`w-12 h-12`})}),(0,$.jsx)(`p`,{className:`mt-3 font-display text-lg font-bold text-ink`,children:`Không tìm thấy game`}),(0,$.jsxs)(`p`,{className:`mt-1 text-sm text-ink/60`,children:[`id: `,String(r||`(rỗng)`)]}),(0,$.jsxs)(`p`,{className:`mt-3 text-xs text-ink/45`,children:[`Kiểm tra file `,(0,$.jsxs)(`code`,{className:`rounded bg-black/5 px-1.5 py-0.5`,children:[`src/games/offline/`,String(r),`.html`]}),` `,`có tồn tại không. Nếu vừa thêm file, hãy tải lại trang (F5).`]}),(0,$.jsx)(`button`,{onClick:()=>p(`/`),className:`mt-4 rounded-full border-2 border-ink/10 bg-paper2 px-4 py-2 text-sm font-extrabold text-ink/70 shadow-sm hover:bg-ink/5`,children:`← Về trang chủ`})]})})}export{fe as default};
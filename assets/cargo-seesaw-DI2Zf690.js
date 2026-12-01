var e=`<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>
<meta name="claude:viewport-fit-sides" content="cover">
<title>Cầu Bập Bênh Hàng Hóa</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Nunito:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
  /* Layout concept: two cargo docks sit at either end of a pivoting plank;
     dragging numbered crates from the bottom tray onto a dock tilts the
     plank live, and the goal is to empty the tray with the plank sitting
     perfectly level. */
  :root{
    --bg-top:#e7f2f0; --bg-bottom:#cfe6e0;
    --card:#ffffff; --card-border:#dcebe7;
    --ink:#203330; --ink-dim:#6f8884;
    --chip:#eaf4f1;
    --accent:#1f8e78;
    --plank:#8a5a35; --plank-deep:#6a4426;
    --dock:#2f6e62; --dock-deep:#20504a;
    --bad:#d8513f;
    --good:#2fae5f;
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark){
    :root:not([data-theme="light"]){
      --bg-top:#111b19; --bg-bottom:#0a1312;
      --card:#17211f; --card-border:#25332f;
      --ink:#e7f2ef; --ink-dim:#8aa29c;
      --chip:#1f2b28;
      --plank:#7a5631; --plank-deep:#5b3f22;
      --dock:#1d4740; --dock-deep:#153531;
      color-scheme: dark;
    }
  }
  :root[data-theme="dark"]{
    --bg-top:#111b19; --bg-bottom:#0a1312;
    --card:#17211f; --card-border:#25332f;
    --ink:#e7f2ef; --ink-dim:#8aa29c;
    --chip:#1f2b28;
    --plank:#7a5631; --plank-deep:#5b3f22;
    --dock:#1d4740; --dock-deep:#153531;
    color-scheme: dark;
  }

  *{box-sizing:border-box;}
  body{
    margin:0; min-height:100%;
    background:radial-gradient(120% 90% at 50% -10%, var(--bg-top), var(--bg-bottom));
    font-family:"Nunito",system-ui,sans-serif; color:var(--ink);
    display:flex; justify-content:center; padding-block:26px 40px;
  }
  .page{
    width:100%; max-width:520px;
    padding-left:max(16px, env(safe-area-inset-left,0px));
    padding-right:max(16px, env(safe-area-inset-right,0px));
    display:flex; flex-direction:column; align-items:center; gap:16px;
  }
  header.top{ text-align:center; display:flex; flex-direction:column; gap:4px; }
  h1{ margin:0; font-family:"Baloo 2",sans-serif; font-weight:800; font-size:clamp(23px,6vw,30px); text-wrap:balance; }
  header.top p{ margin:0; color:var(--ink-dim); font-weight:600; font-size:13.5px; }

  .card{
    width:100%; background:var(--card); border:1px solid var(--card-border);
    border-radius:26px; padding:18px; box-shadow:0 18px 40px -24px rgba(10,30,25,.35);
    display:flex; flex-direction:column; gap:16px;
  }
  .diff-row{ display:flex; gap:8px; }
  .chip{
    flex:1; border:2px solid var(--card-border); background:var(--chip);
    border-radius:14px; padding:9px 4px; text-align:center; cursor:pointer;
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:13.5px; color:var(--ink);
  }
  .chip.active{ border-color:var(--accent); background:color-mix(in srgb, var(--accent) 18%, var(--chip)); }

  .stats{ display:flex; gap:8px; }
  .stat{ flex:1; background:var(--chip); border-radius:14px; padding:7px 4px; text-align:center; min-width:0; }
  .stat b{ font-family:"Baloo 2",sans-serif; font-size:16px; display:block; font-variant-numeric:tabular-nums; }
  .stat span{ font-size:10px; font-weight:700; color:var(--ink-dim); text-transform:uppercase; }

  .scene{ position:relative; width:100%; height:190px; display:flex; align-items:flex-end; justify-content:center; }
  .pivot{
    position:absolute; bottom:14px; left:50%; transform:translateX(-50%);
    width:0; height:0;
    border-left:26px solid transparent; border-right:26px solid transparent;
    border-bottom:40px solid var(--dock-deep);
    z-index:1;
  }
  .plankwrap{
    position:absolute; bottom:48px; left:50%;
    width:min(92%,420px);
    transform-origin:50% 50%;
    transform:translateX(-50%) rotate(0deg);
    transition:transform .25s cubic-bezier(.3,1.2,.5,1);
    display:flex; align-items:center; justify-content:space-between;
    z-index:2;
  }
  .plank{
    position:absolute; left:0; right:0; top:50%; height:14px; margin-top:-7px;
    background:linear-gradient(180deg, var(--plank), var(--plank-deep));
    border-radius:8px;
  }
  .dock{
    position:relative; width:118px; min-height:70px;
    background:linear-gradient(180deg, var(--dock), var(--dock-deep));
    border-radius:14px 14px 8px 8px;
    display:flex; flex-wrap:wrap-reverse; align-content:flex-start; justify-content:center;
    gap:4px; padding:6px;
    box-shadow:inset 0 2px 0 rgba(255,255,255,.15), 0 4px 10px rgba(0,0,0,.2);
  }
  .dock::after{
    content:attr(data-sum);
    position:absolute; top:-22px; left:50%; transform:translateX(-50%);
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:13px; color:var(--ink-dim);
    white-space:nowrap;
  }
  .dock.over{ outline:2px dashed var(--accent); outline-offset:2px; }

  .crate{
    width:34px; height:34px; border-radius:9px;
    display:flex; align-items:center; justify-content:center;
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:14px; color:#fff;
    box-shadow:inset 0 2px 0 rgba(255,255,255,.3), inset 0 -3px 5px rgba(0,0,0,.25), 0 2px 4px rgba(0,0,0,.3);
    cursor:grab; user-select:none; touch-action:none;
    flex-shrink:0;
  }
  .crate.dragging{ cursor:grabbing; position:fixed; z-index:40; pointer-events:none; }

  .tray{
    width:100%; min-height:56px;
    background:var(--chip); border-radius:16px;
    display:flex; flex-wrap:wrap; gap:8px; justify-content:center; align-content:flex-start;
    padding:10px;
  }
  .tray-empty{ font-size:12.5px; color:var(--ink-dim); font-weight:700; }

  .row2{ display:flex; gap:10px; }
  .row2 button{
    flex:1; border:none; border-radius:14px; padding:11px;
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:13.5px;
    background:var(--chip); color:var(--ink); cursor:pointer;
  }

  footer.tip{ text-align:center; font-size:12px; color:var(--ink-dim); font-weight:600; padding:0 6px; }

  .overlay{
    position:fixed; inset:0; background:rgba(5,15,12,.55);
    display:flex; align-items:center; justify-content:center; padding:24px;
    z-index:30; opacity:0; pointer-events:none; transition:opacity .25s ease;
  }
  .overlay.show{ opacity:1; pointer-events:auto; }
  .modal{
    background:var(--card); border-radius:24px; padding:26px 22px; max-width:300px; width:100%;
    text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px;
    transform:scale(.85); transition:transform .3s cubic-bezier(.3,1.4,.5,1);
    border:1px solid var(--card-border);
  }
  .overlay.show .modal{ transform:scale(1); }
  .modal h2{ margin:0; font-family:"Baloo 2",sans-serif; font-size:23px; }
  .modal p{ margin:0; color:var(--ink-dim); font-weight:600; font-size:13.5px; }
  .modal button{
    width:100%; border:none; border-radius:16px; padding:13px; margin-top:6px;
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:15px; cursor:pointer;
    background:var(--accent); color:#fff;
  }
  canvas#fx{ position:fixed; inset:0; pointer-events:none; z-index:31; }

  [hidden]{ display:none !important; }
  @media (prefers-reduced-motion: reduce){ .plankwrap, .overlay, .modal{ transition:none !important; } }
</style>

<div class="page">
  <header class="top">
    <h1>Cầu Bập Bênh Hàng Hóa</h1>
    <p>Xếp hết thùng hàng vào hai bên để cây cầu nằm thăng bằng tuyệt đối</p>
  </header>

  <div class="card">
    <div class="diff-row" id="diffRow"></div>
    <div class="stats">
      <div class="stat"><b id="statLevel">1</b><span>Màn</span></div>
      <div class="stat"><b id="statDiff">0</b><span>Lệch</span></div>
      <div class="stat"><b id="statLeft">0</b><span>Còn lại</span></div>
    </div>

    <div class="scene">
      <div class="pivot"></div>
      <div class="plankwrap" id="plankwrap">
        <div class="dock" id="dockLeft" data-sum="0"></div>
        <div class="plank"></div>
        <div class="dock" id="dockRight" data-sum="0"></div>
      </div>
    </div>

    <div class="tray" id="tray"></div>

    <div class="row2">
      <button id="btnReset">⟲ Xếp lại từ đầu</button>
      <button id="btnNew">🎲 Màn mới</button>
    </div>
  </div>

  <footer class="tip">Kéo thùng hàng từ khay vào bến trái hoặc phải. Bạn có thể kéo chúng ra lại bất cứ lúc nào để thử cách xếp khác.</footer>
</div>

<div class="overlay" id="winOverlay">
  <div class="modal">
    <h2>Thăng bằng hoàn hảo! ⚖️</h2>
    <p id="winDesc">Cây cầu đã nằm ngang tuyệt đối.</p>
    <button id="btnNext">Màn tiếp theo</button>
  </div>
</div>
<canvas id="fx"></canvas>

<script>
(function(){
  "use strict";
  var CRATE_COLORS = ['#e8463f','#3f7fe0','#45b45e','#f3b63d','#9169e0','#ea63a6','#2fc3d2','#f0954a'];

  var DIFFS = [
    {id:'easy',   label:'Dễ',        count:5},
    {id:'medium', label:'Trung bình',count:7},
    {id:'hard',   label:'Khó',       count:9}
  ];

  var state = { diff: DIFFS[0], level:1, crates:[], left:[], right:[] };

  var diffRow = document.getElementById('diffRow');
  var tray = document.getElementById('tray');
  var dockLeft = document.getElementById('dockLeft');
  var dockRight = document.getElementById('dockRight');
  var plankwrap = document.getElementById('plankwrap');
  var statLevel = document.getElementById('statLevel');
  var statDiff = document.getElementById('statDiff');
  var statLeft = document.getElementById('statLeft');
  var winOverlay = document.getElementById('winOverlay');

  function rand(a,b){ return a + Math.floor(Math.random()*(b-a+1)); }

  function buildDiffRow(){
    diffRow.innerHTML='';
    DIFFS.forEach(function(d){
      var b = document.createElement('div');
      b.className = 'chip'+(d===state.diff?' active':'');
      b.textContent = d.label;
      b.addEventListener('click', function(){
        state.diff = d; state.level = 1;
        buildDiffRow(); newLevel();
      });
      diffRow.appendChild(b);
    });
  }

  // Generate k weights (1-9) guaranteed splittable into two groups with equal sums.
  function generateCrates(k){
    for(var attempt=0; attempt<300; attempt++){
      var h = Math.floor(k/2) + (Math.random()<0.5?0:(k%2));
      h = Math.max(1, Math.min(k-1, h));
      var g2 = k - h;
      var left = [];
      for(var i=0;i<h;i++) left.push(rand(1,9));
      var target = left.reduce(function(a,b){return a+b;},0);
      var right = [];
      var remaining = target;
      var ok = true;
      for(var j=0;j<g2;j++){
        var slotsLeft = g2 - j - 1;
        var minNeeded = slotsLeft*1;
        var maxNeeded = slotsLeft*9;
        var lo = Math.max(1, remaining - maxNeeded);
        var hi = Math.min(9, remaining - minNeeded);
        if(lo>hi){ ok=false; break; }
        var v = rand(lo,hi);
        right.push(v);
        remaining -= v;
      }
      if(ok && remaining===0){
        var all = left.concat(right);
        // shuffle
        for(var s=all.length-1;s>0;s--){ var t=Math.floor(Math.random()*(s+1)); var tmp=all[s]; all[s]=all[t]; all[t]=tmp; }
        return all.map(function(w,idx){ return { uid:'c'+idx, weight:w, color: CRATE_COLORS[idx % CRATE_COLORS.length] }; });
      }
    }
    // fallback: trivial pairs (always solvable)
    var out = [];
    for(var p=0;p<Math.floor(k/2);p++){ var w2=rand(1,9); out.push(w2,w2); }
    if(k%2===1) out.push(rand(1,9), ); // odd leftover ignored by trimming below
    out = out.slice(0,k);
    return out.map(function(w,idx){ return { uid:'c'+idx, weight:w, color: CRATE_COLORS[idx % CRATE_COLORS.length] }; });
  }

  function newLevel(advance){
    if(advance) state.level++;
    var k = state.diff.count + Math.floor((state.level-1)/2);
    k = Math.min(k, 12);
    state.crates = generateCrates(k);
    state.left = [];
    state.right = [];
    render();
    winOverlay.classList.remove('show');
  }

  function crateNode(c){
    var el = document.createElement('div');
    el.className='crate';
    el.dataset.uid = c.uid;
    el.style.background = 'linear-gradient(165deg, '+c.color+', '+shade(c.color,-18)+')';
    el.textContent = c.weight;
    attachDrag(el, c);
    return el;
  }
  function shade(hex, amt){
    var n = parseInt(hex.slice(1),16);
    var r = Math.max(0,Math.min(255, (n>>16)+amt));
    var g = Math.max(0,Math.min(255, ((n>>8)&0xff)+amt));
    var b = Math.max(0,Math.min(255, (n&0xff)+amt));
    return 'rgb('+r+','+g+','+b+')';
  }

  function sum(arr){ return arr.reduce(function(a,c){return a+c.weight;},0); }

  function render(){
    tray.innerHTML='';
    if(state.crates.length===0){
      var empty = document.createElement('div');
      empty.className='tray-empty';
      empty.textContent='Khay trống';
      tray.appendChild(empty);
    } else {
      state.crates.forEach(function(c){ tray.appendChild(crateNode(c)); });
    }
    dockLeft.innerHTML=''; state.left.forEach(function(c){ dockLeft.appendChild(crateNode(c)); });
    dockRight.innerHTML=''; state.right.forEach(function(c){ dockRight.appendChild(crateNode(c)); });

    var ls = sum(state.left), rs = sum(state.right);
    dockLeft.dataset.sum = ls;
    dockRight.dataset.sum = rs;
    var diff = ls - rs;
    var maxTilt = 16;
    var scaleDenom = Math.max(1, sum(state.crates.concat(state.left, state.right)));
    var tilt = Math.max(-maxTilt, Math.min(maxTilt, (diff/scaleDenom) * maxTilt * 2.2));
    plankwrap.style.transform = 'translateX(-50%) rotate('+(-tilt)+'deg)';

    statLevel.textContent = state.level;
    statDiff.textContent = Math.abs(diff);
    statLeft.textContent = state.crates.length;

    if(state.crates.length===0 && diff===0){
      setTimeout(declareWin, 180);
    }
  }

  function declareWin(){
    document.getElementById('winDesc').textContent = 'Bạn đã xếp đủ '+ (state.left.length+state.right.length) +' thùng hàng cân bằng tuyệt đối.';
    winOverlay.classList.add('show');
    launchConfetti();
  }

  // ---------- drag between tray / dockLeft / dockRight ----------
  var drag = null;
  function findOwner(uid){
    if(state.crates.find(function(c){return c.uid===uid;})) return 'tray';
    if(state.left.find(function(c){return c.uid===uid;})) return 'left';
    if(state.right.find(function(c){return c.uid===uid;})) return 'right';
    return null;
  }
  function removeFrom(uid){
    state.crates = state.crates.filter(function(c){ return c.uid!==uid; });
    state.left = state.left.filter(function(c){ return c.uid!==uid; });
    state.right = state.right.filter(function(c){ return c.uid!==uid; });
  }
  function getCrate(uid){
    return state.crates.find(function(c){return c.uid===uid;}) ||
           state.left.find(function(c){return c.uid===uid;}) ||
           state.right.find(function(c){return c.uid===uid;});
  }

  function attachDrag(el, c){
    el.addEventListener('pointerdown', function(ev){
      ev.preventDefault();
      var rect = el.getBoundingClientRect();
      drag = {
        uid:c.uid, el:el,
        offX: ev.clientX-rect.left, offY: ev.clientY-rect.top,
        w: rect.width, h: rect.height
      };
      el.setPointerCapture(ev.pointerId);
      el.classList.add('dragging');
      el.style.width = rect.width+'px';
      el.style.height = rect.height+'px';
      el.style.left = (ev.clientX-drag.offX)+'px';
      el.style.top = (ev.clientY-drag.offY)+'px';
    });
    el.addEventListener('pointermove', function(ev){
      if(!drag || drag.uid!==c.uid) return;
      el.style.left = (ev.clientX-drag.offX)+'px';
      el.style.top = (ev.clientY-drag.offY)+'px';
      highlightDockUnder(ev.clientX, ev.clientY);
    });
    el.addEventListener('pointerup', function(ev){
      if(!drag || drag.uid!==c.uid) return;
      el.classList.remove('dragging');
      var target = dockUnder(ev.clientX, ev.clientY);
      dockLeft.classList.remove('over'); dockRight.classList.remove('over');
      var crate = getCrate(c.uid);
      removeFrom(c.uid);
      if(target==='left') state.left.push(crate);
      else if(target==='right') state.right.push(crate);
      else state.crates.push(crate);
      drag = null;
      render();
    });
    el.addEventListener('pointercancel', function(){
      if(drag && drag.uid===c.uid){ drag=null; render(); }
    });
  }

  function dockUnder(x,y){
    var lr = dockLeft.getBoundingClientRect();
    var rr = dockRight.getBoundingClientRect();
    var pad = 14;
    if(x>=lr.left-pad && x<=lr.right+pad && y>=lr.top-pad && y<=lr.bottom+pad) return 'left';
    if(x>=rr.left-pad && x<=rr.right+pad && y>=rr.top-pad && y<=rr.bottom+pad) return 'right';
    return null;
  }
  function highlightDockUnder(x,y){
    var t = dockUnder(x,y);
    dockLeft.classList.toggle('over', t==='left');
    dockRight.classList.toggle('over', t==='right');
  }

  document.getElementById('btnReset').addEventListener('click', function(){
    state.crates = state.crates.concat(state.left, state.right);
    state.left = []; state.right = [];
    render();
  });
  document.getElementById('btnNew').addEventListener('click', function(){ newLevel(false); });
  document.getElementById('btnNext').addEventListener('click', function(){ newLevel(true); });

  // ---------- confetti ----------
  var fxCanvas = document.getElementById('fx');
  var fxCtx = fxCanvas.getContext('2d');
  function launchConfetti(){
    fxCanvas.width = window.innerWidth; fxCanvas.height = window.innerHeight;
    var parts = [];
    for(var i=0;i<130;i++){
      parts.push({
        x: Math.random()*fxCanvas.width, y: -20-Math.random()*fxCanvas.height*0.4,
        vx:(Math.random()-0.5)*2.2, vy:2+Math.random()*3.2,
        size:4+Math.random()*5, rot:Math.random()*Math.PI*2, vr:(Math.random()-0.5)*0.3,
        color: CRATE_COLORS[rand(0,CRATE_COLORS.length-1)]
      });
    }
    var frames=0;
    (function tick(){
      frames++;
      fxCtx.clearRect(0,0,fxCanvas.width,fxCanvas.height);
      var alive=false;
      parts.forEach(function(p){
        p.x+=p.vx; p.y+=p.vy; p.vy+=0.02; p.rot+=p.vr;
        if(p.y<fxCanvas.height+20) alive=true;
        fxCtx.save(); fxCtx.translate(p.x,p.y); fxCtx.rotate(p.rot);
        fxCtx.fillStyle=p.color; fxCtx.fillRect(-p.size/2,-p.size/3,p.size,p.size*0.66);
        fxCtx.restore();
      });
      if(alive && frames<260) requestAnimationFrame(tick);
      else fxCtx.clearRect(0,0,fxCanvas.width,fxCanvas.height);
    })();
  }
  window.addEventListener('resize', function(){ fxCanvas.width=window.innerWidth; fxCanvas.height=window.innerHeight; });

  buildDiffRow();
  newLevel(false);
})();
<\/script>

</body></html>`;export{e as default};
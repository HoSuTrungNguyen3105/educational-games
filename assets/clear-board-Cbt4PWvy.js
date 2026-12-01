var e=`<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>
<meta name="claude:viewport-fit-sides" content="cover">
<title>Dọn Sạch Bảng</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Nunito:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
  /* Layout concept: a warm, toy-shelf backdrop frames one centered puzzle card;
     a teal game board with notched colour tabs sits at the card's core, pieces
     drag along their own axis and slide clean off the frame to clear the board. */
  :root{
    --bg-top:#faeedc;
    --bg-bottom:#f0c998;
    --card:#fffaf2;
    --card-border:#f0ddc0;
    --frame:#17a79a;
    --frame-deep:#0f8277;
    --frame-shine:#5fd0c3;
    --cell:#c7cfe4;
    --cell-line:#aeb8d6;
    --ink:#3a2f26;
    --ink-dim:#8a7a68;
    --accent:#ef5350;
    --accent-ink:#ffffff;
    --chip:#fff3e0;
    --p1:#2fc3d2; --p1d:#1f9aa7;
    --p2:#ef5a52; --p2d:#c33f38;
    --p3:#3f7fe0; --p3d:#2a5cb0;
    --p4:#f3b63d; --p4d:#c98f1f;
    --p5:#45b45e; --p5d:#2c8a42;
    --p6:#f0954a; --p6d:#c8712f;
    --p7:#ea63a6; --p7d:#c1407e;
    --p8:#9169e0; --p8d:#6c45b8;
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark){
    :root:not([data-theme="light"]){
      --bg-top:#241c16; --bg-bottom:#120d0a;
      --card:#1f1712; --card-border:#3a2c21;
      --frame:#0f8277; --frame-deep:#0a5c54; --frame-shine:#2fc3b4;
      --cell:#2b3350; --cell-line:#3c4568;
      --ink:#f3e9dc; --ink-dim:#b7a998;
      --chip:#3a2c1e;
      color-scheme: dark;
    }
  }
  :root[data-theme="dark"]{
    --bg-top:#241c16; --bg-bottom:#120d0a;
    --card:#1f1712; --card-border:#3a2c21;
    --frame:#0f8277; --frame-deep:#0a5c54; --frame-shine:#2fc3b4;
    --cell:#2b3350; --cell-line:#3c4568;
    --ink:#f3e9dc; --ink-dim:#b7a998;
    --chip:#3a2c1e;
    color-scheme: dark;
  }

  *{box-sizing:border-box;}
  body{
    margin:0;
    min-height:100%;
    background:
      radial-gradient(120% 90% at 50% -10%, var(--bg-top), var(--bg-bottom));
    font-family:"Nunito",system-ui,sans-serif;
    color:var(--ink);
    display:flex;
    justify-content:center;
    padding-block: 28px 40px;
  }
  .page{
    width:100%;
    max-width:520px;
    padding-left: max(16px, env(safe-area-inset-left, 0px));
    padding-right: max(16px, env(safe-area-inset-right, 0px));
    display:flex;
    flex-direction:column;
    align-items:center;
    gap:18px;
  }

  header{
    text-align:center;
    display:flex;
    flex-direction:column;
    gap:4px;
  }
  h1{
    margin:0;
    font-family:"Baloo 2",system-ui,sans-serif;
    font-weight:800;
    font-size:clamp(26px,6vw,34px);
    letter-spacing:.2px;
    text-wrap:balance;
    color:var(--ink);
  }
  header p{
    margin:0;
    color:var(--ink-dim);
    font-weight:600;
    font-size:14.5px;
  }

  .card{
    width:100%;
    background:var(--card);
    border:1px solid var(--card-border);
    border-radius:28px;
    padding:18px;
    display:flex;
    flex-direction:column;
    align-items:center;
    gap:16px;
    box-shadow:0 18px 40px -22px rgba(30,20,10,.35);
  }

  .stats{
    width:100%;
    display:flex;
    gap:8px;
    justify-content:space-between;
  }
  .stat{
    flex:1;
    background:var(--chip);
    border-radius:16px;
    padding:8px 6px;
    text-align:center;
    display:flex;
    flex-direction:column;
    gap:2px;
    min-width:0;
  }
  .stat b{
    font-family:"Baloo 2",system-ui,sans-serif;
    font-size:18px;
    font-variant-numeric: tabular-nums;
    color:var(--ink);
  }
  .stat span{
    font-size:11px;
    font-weight:700;
    letter-spacing:.4px;
    text-transform:uppercase;
    color:var(--ink-dim);
  }

  .progress-track{
    width:100%;
    height:9px;
    border-radius:99px;
    background:var(--chip);
    overflow:hidden;
  }
  .progress-fill{
    height:100%;
    width:0%;
    border-radius:99px;
    background:linear-gradient(90deg,var(--p1),var(--p5));
    transition:width .35s ease;
  }

  .frame-wrap{
    position:relative;
    width:100%;
    display:flex;
    justify-content:center;
    padding: 20px 14px;
  }
  .frame{
    position:relative;
    background:linear-gradient(160deg,var(--frame),var(--frame-deep));
    border-radius:26px;
    padding:14px;
    box-shadow:
      inset 0 2px 0 rgba(255,255,255,.25),
      inset 0 -6px 14px rgba(0,0,0,.18),
      0 16px 30px -18px rgba(10,40,35,.55);
  }
  .board{
    position:relative;
    background:var(--cell);
    border-radius:16px;
    display:grid;
    box-shadow:inset 0 0 0 2px rgba(255,255,255,.12);
    touch-action:none;
    overflow:visible;
  }
  .cell{
    border:1px solid var(--cell-line);
  }
  .tab{
    position:absolute;
    border-radius:10px;
    box-shadow:0 3px 6px rgba(0,0,0,.25), inset 0 2px 0 rgba(255,255,255,.35);
  }

  .piece{
    position:absolute;
    border-radius:12px;
    cursor:grab;
    display:flex;
    align-items:center;
    justify-content:center;
    will-change:transform;
    box-shadow:
      inset 0 3px 0 rgba(255,255,255,.35),
      inset 0 -4px 8px rgba(0,0,0,.18),
      0 4px 10px -4px rgba(0,0,0,.4);
    transition:left .17s cubic-bezier(.3,1.4,.6,1), top .17s cubic-bezier(.3,1.4,.6,1), opacity .18s ease;
  }
  .piece.dragging{
    cursor:grabbing;
    transition:none;
    z-index:5;
    filter:brightness(1.06);
  }
  .piece.exiting{
    transition:transform .22s ease-in, opacity .22s ease-in .05s;
    opacity:0;
  }
  .nub{
    position:absolute;
    width:9px;height:9px;
    border-radius:50%;
    background:rgba(255,255,255,.75);
    opacity:0;
    transition:opacity .2s ease;
  }
  .nub.show{opacity:1; animation:pulse 1.4s ease-in-out infinite;}
  @keyframes pulse{0%,100%{transform:scale(1);opacity:.55;}50%{transform:scale(1.35);opacity:1;}}

  .controls{
    display:flex;
    gap:10px;
    width:100%;
  }
  button.ctl{
    flex:1;
    border:none;
    border-radius:16px;
    padding:12px 8px;
    font-family:"Baloo 2",system-ui,sans-serif;
    font-weight:700;
    font-size:14px;
    background:var(--chip);
    color:var(--ink);
    display:flex;
    flex-direction:column;
    align-items:center;
    gap:3px;
    cursor:pointer;
  }
  button.ctl .n{font-size:16px;}
  button.ctl small{
    font-family:"Nunito",sans-serif;
    font-weight:700;
    font-size:10.5px;
    color:var(--ink-dim);
    text-transform:uppercase;
    letter-spacing:.3px;
  }
  button.ctl:disabled{opacity:.45; cursor:not-allowed;}
  button.ctl:active:not(:disabled){transform:scale(.96);}
  button.primary{
    background:var(--accent);
    color:var(--accent-ink);
  }
  button.primary small{color:rgba(255,255,255,.85);}

  footer.tip{
    text-align:center;
    font-size:12.5px;
    color:var(--ink-dim);
    font-weight:600;
    padding:0 6px;
  }

  .overlay{
    position:fixed;
    inset:0;
    background:rgba(20,14,10,.55);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:24px;
    z-index:20;
    opacity:0;
    pointer-events:none;
    transition:opacity .25s ease;
  }
  .overlay.show{opacity:1; pointer-events:auto;}
  .win-card{
    background:var(--card);
    border-radius:24px;
    padding:26px 22px;
    max-width:320px;
    width:100%;
    text-align:center;
    display:flex;
    flex-direction:column;
    align-items:center;
    gap:10px;
    transform:scale(.85);
    transition:transform .3s cubic-bezier(.3,1.4,.5,1);
  }
  .overlay.show .win-card{transform:scale(1);}
  .win-card h2{
    margin:0;
    font-family:"Baloo 2",sans-serif;
    font-size:26px;
  }
  .win-card p{margin:0; color:var(--ink-dim); font-weight:600; font-size:14px;}
  .win-stats{
    display:flex;
    gap:18px;
    margin:4px 0 6px;
  }
  .win-stats div{display:flex; flex-direction:column; align-items:center;}
  .win-stats b{font-family:"Baloo 2",sans-serif; font-size:20px;}
  .win-stats span{font-size:11px; color:var(--ink-dim); font-weight:700; text-transform:uppercase;}
  .win-card button{
    width:100%;
    border:none;
    border-radius:16px;
    padding:13px;
    font-family:"Baloo 2",sans-serif;
    font-weight:700;
    font-size:15px;
    background:var(--accent);
    color:#fff;
    cursor:pointer;
  }
  canvas#fx{
    position:fixed;
    inset:0;
    pointer-events:none;
    z-index:21;
  }

  @media (prefers-reduced-motion: reduce){
    .piece, .progress-fill, .overlay, .win-card{transition:none !important;}
    .nub.show{animation:none;}
  }
</style>

<div class="page">
  <header>
    <h1>Dọn Sạch Bảng</h1>
    <p>Kéo từng khối ra khỏi mép bảng để dọn trống hoàn toàn</p>
  </header>

  <div class="card">
    <div class="stats">
      <div class="stat"><b id="statLevel">1</b><span>Màn</span></div>
      <div class="stat"><b id="statLeft">0</b><span>Còn lại</span></div>
      <div class="stat"><b id="statMoves">0</b><span>Lượt kéo</span></div>
      <div class="stat"><b id="statBest">–</b><span>Kỷ lục</span></div>
    </div>

    <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>

    <div class="frame-wrap">
      <div class="frame" id="frame">
        <div class="board" id="board"></div>
      </div>
    </div>

    <div class="controls">
      <button class="ctl" id="btnUndo" disabled>
        <span class="n">↩︎</span>
        <small>Hoàn tác</small>
      </button>
      <button class="ctl" id="btnHint">
        <span class="n">💡 <span id="hintCount">3</span></span>
        <small>Gợi ý</small>
      </button>
      <button class="ctl primary" id="btnNew">
        <span class="n">⟲</span>
        <small>Ván mới</small>
      </button>
    </div>
  </div>

  <footer class="tip">Mẹo: khối ngang chỉ trượt sang trái/phải, khối dọc chỉ trượt lên/xuống — kéo hẳn ra mép khi đường đã trống để khối biến mất.</footer>
</div>

<div class="overlay" id="winOverlay">
  <div class="win-card">
    <h2>Dọn sạch rồi! 🎉</h2>
    <p>Bạn đã kéo hết khối ra khỏi bảng.</p>
    <div class="win-stats">
      <div><b id="winMoves">0</b><span>Lượt kéo</span></div>
      <div><b id="winTime">0:00</b><span>Thời gian</span></div>
    </div>
    <button id="btnNext">Chơi màn tiếp theo</button>
  </div>
</div>
<canvas id="fx"></canvas>

<script>
(function(){
  "use strict";

  var COLS = 8, ROWS = 8;
  var PALETTE = [
    ["--p1","--p1d"],["--p2","--p2d"],["--p3","--p3d"],["--p4","--p4d"],
    ["--p5","--p5d"],["--p6","--p6d"],["--p7","--p7d"],["--p8","--p8d"]
  ];

  var boardEl = document.getElementById('board');
  var frameEl = document.getElementById('frame');
  var statLevel = document.getElementById('statLevel');
  var statLeft = document.getElementById('statLeft');
  var statMoves = document.getElementById('statMoves');
  var statBest = document.getElementById('statBest');
  var progressFill = document.getElementById('progressFill');
  var btnUndo = document.getElementById('btnUndo');
  var btnHint = document.getElementById('btnHint');
  var btnNew = document.getElementById('btnNew');
  var btnNext = document.getElementById('btnNext');
  var hintCountEl = document.getElementById('hintCount');
  var winOverlay = document.getElementById('winOverlay');
  var winMovesEl = document.getElementById('winMoves');
  var winTimeEl = document.getElementById('winTime');

  var CELL = 48;
  var level = 1;
  var pieces = [];        // current pieces {id,orientation,r,c,length,colorIdx}
  var totalPieces = 0;
  var moves = 0;
  var history = [];       // stack of {pieces: deep copy, moves}
  var hintsLeft = 3;
  var startTime = null;
  var timerHandle = null;
  var bestMoves = loadBest();

  // ---------- persistence (per-viewer convenience only) ----------
  function loadBest(){
    try{
      var v = localStorage.getItem('dsb_best_moves');
      return v ? parseInt(v,10) : null;
    }catch(e){ return null; }
  }
  function saveBest(n){
    try{ localStorage.setItem('dsb_best_moves', String(n)); }catch(e){}
  }

  // ---------- level generation (reverse-construction: always solvable) ----------
  function generateLevel(){
    var grid = [];
    for(var r=0;r<ROWS;r++){ grid.push(new Array(COLS).fill(null)); }
    var result = [];
    var idCounter = 0;
    var colorCursor = Math.floor(Math.random()*PALETTE.length);
    var targetCount = 11 + Math.floor(Math.random()*4); // 11-14 pieces
    var attempts = 0, maxAttempts = 1200;

    function nextColor(){
      var c = colorCursor % PALETTE.length;
      colorCursor++;
      return c;
    }
    function placeH(r,c,length){
      var id = 'p'+(idCounter++);
      for(var i=0;i<length;i++){ grid[r][c+i]=id; }
      result.push({id:id, orientation:'h', r:r, c:c, length:length, colorIdx:nextColor()});
    }
    function placeV(r,c,length){
      var id = 'p'+(idCounter++);
      for(var i=0;i<length;i++){ grid[r+i][c]=id; }
      result.push({id:id, orientation:'v', r:r, c:c, length:length, colorIdx:nextColor()});
    }

    while(result.length < targetCount && attempts < maxAttempts){
      attempts++;
      var orientation = Math.random()<0.5 ? 'h':'v';
      var length = 2 + Math.floor(Math.random()*3); // 2..4

      if(orientation === 'h'){
        if(length > COLS) continue;
        var r = Math.floor(Math.random()*ROWS);
        var row = grid[r];
        var side = Math.random()<0.5 ? 'left':'right';
        if(side === 'left'){
          var E=0; while(E<COLS && row[E]===null) E++;
          if(E < length) continue;
          var maxC = E-length;
          var c = Math.random()<0.65 ? maxC : Math.floor(Math.random()*(maxC+1));
          placeH(r,c,length);
        } else {
          var F=0; while(F<COLS && row[COLS-1-F]===null) F++;
          if(F < length) continue;
          var minC = COLS-F;
          var maxC2 = COLS-length;
          var c2 = Math.random()<0.65 ? minC : (minC + Math.floor(Math.random()*(maxC2-minC+1)));
          placeH(r,c2,length);
        }
      } else {
        if(length > ROWS) continue;
        var c3 = Math.floor(Math.random()*COLS);
        var side2 = Math.random()<0.5 ? 'top':'bottom';
        if(side2 === 'top'){
          var E2=0; while(E2<ROWS && grid[E2][c3]===null) E2++;
          if(E2 < length) continue;
          var maxR = E2-length;
          var r2 = Math.random()<0.65 ? maxR : Math.floor(Math.random()*(maxR+1));
          placeV(r2,c3,length);
        } else {
          var F2=0; while(F2<ROWS && grid[ROWS-1-F2][c3]===null) F2++;
          if(F2 < length) continue;
          var minR = ROWS-F2;
          var maxR2 = ROWS-length;
          var r3 = Math.random()<0.65 ? minR : (minR + Math.floor(Math.random()*(maxR2-minR+1)));
          placeV(r3,c3,length);
        }
      }
    }
    return result;
  }

  // ---------- occupancy helpers ----------
  function buildOccupancy(excludeId){
    var g = [];
    for(var r=0;r<ROWS;r++) g.push(new Array(COLS).fill(false));
    pieces.forEach(function(p){
      if(p.id === excludeId) return;
      if(p.orientation==='h'){
        for(var i=0;i<p.length;i++) g[p.r][p.c+i] = true;
      } else {
        for(var i2=0;i2<p.length;i2++) g[p.r+i2][p.c] = true;
      }
    });
    return g;
  }

  function openSides(p, occ){
    if(p.orientation==='h'){
      var left=true;
      for(var x=0;x<p.c;x++){ if(occ[p.r][x]){ left=false; break; } }
      var right=true;
      for(var x2=p.c+p.length;x2<COLS;x2++){ if(occ[p.r][x2]){ right=false; break; } }
      return {start:left, end:right};
    } else {
      var up=true;
      for(var y=0;y<p.r;y++){ if(occ[y][p.c]){ up=false; break; } }
      var down=true;
      for(var y2=p.r+p.length;y2<ROWS;y2++){ if(occ[y2][p.c]){ down=false; break; } }
      return {start:up, end:down};
    }
  }

  // ---------- rendering ----------
  function layoutSize(){
    var maxW = Math.min(frameEl.parentElement.clientWidth - 28, 440);
    CELL = Math.floor(maxW / COLS);
    boardEl.style.width = (CELL*COLS)+'px';
    boardEl.style.height = (CELL*ROWS)+'px';
    boardEl.style.gridTemplateColumns = 'repeat('+COLS+', 1fr)';
    boardEl.style.gridTemplateRows = 'repeat('+ROWS+', 1fr)';
  }

  function buildStaticBoard(){
    boardEl.innerHTML = '';
    for(var i=0;i<COLS*ROWS;i++){
      var cell = document.createElement('div');
      cell.className='cell';
      boardEl.appendChild(cell);
    }
    // decorative frame tabs (purely cosmetic, echoing a toy-shelf control panel)
    var existing = frameEl.querySelectorAll('.tab');
    existing.forEach(function(t){ t.remove(); });
    var tabDefs = [
      {side:'left', pos:0.12, size:0.16, color:'var(--p7)'},
      {side:'right', pos:0.08, size:0.14, color:'var(--p3)'},
      {side:'left', pos:0.66, size:0.12, color:'var(--p4)'},
      {side:'top', pos:0.1, size:0.18, color:'var(--p5)'},
      {side:'top', pos:0.68, size:0.16, color:'var(--p4)'}
    ];
    tabDefs.forEach(function(t){
      var el = document.createElement('div');
      el.className='tab';
      el.style.background = t.color;
      if(t.side==='left' || t.side==='right'){
        el.style.width='12px';
        el.style.height=(t.size*100)+'%';
        el.style.top=(t.pos*100)+'%';
        el.style[t.side] = '-10px';
      } else {
        el.style.height='12px';
        el.style.width=(t.size*100)+'%';
        el.style.left=(t.pos*100)+'%';
        el.style.top='-10px';
      }
      frameEl.appendChild(el);
    });
  }

  var pieceEls = {};

  function pieceRect(p){
    var pad = 3;
    if(p.orientation==='h'){
      return {
        left: p.c*CELL + pad,
        top: p.r*CELL + pad,
        width: p.length*CELL - pad*2,
        height: CELL - pad*2
      };
    } else {
      return {
        left: p.c*CELL + pad,
        top: p.r*CELL + pad,
        width: CELL - pad*2,
        height: p.length*CELL - pad*2
      };
    }
  }

  function renderAll(animateNew){
    var occ = buildOccupancy(null);
    var seen = {};
    pieces.forEach(function(p){
      seen[p.id] = true;
      var el = pieceEls[p.id];
      if(!el){
        el = document.createElement('div');
        el.className = 'piece';
        el.dataset.id = p.id;
        var col = PALETTE[p.colorIdx % PALETTE.length];
        el.style.background = 'linear-gradient(165deg, var('+col[0]+'), var('+col[1]+'))';
        el.appendChild(makeNub('start'));
        el.appendChild(makeNub('end'));
        boardEl.appendChild(el);
        pieceEls[p.id] = el;
        attachDrag(el, p.id);
      }
      var rect = pieceRect(p);
      el.style.left = rect.left+'px';
      el.style.top = rect.top+'px';
      el.style.width = rect.width+'px';
      el.style.height = rect.height+'px';
      el.style.transform = 'translate(0,0)';

      var sides = openSides(p, occ);
      positionNub(el, p, sides);
    });
    Object.keys(pieceEls).forEach(function(id){
      if(!seen[id]){ var el = pieceEls[id]; if(el && el.parentNode) el.parentNode.removeChild(el); delete pieceEls[id]; }
    });

    statLeft.textContent = pieces.length;
    statMoves.textContent = moves;
    statLevel.textContent = level;
    statBest.textContent = bestMoves===null ? '–' : bestMoves;
    var pct = totalPieces ? Math.round(100*(totalPieces-pieces.length)/totalPieces) : 0;
    progressFill.style.width = pct+'%';
    btnUndo.disabled = history.length===0;
    hintCountEl.textContent = hintsLeft;
    btnHint.disabled = hintsLeft<=0;
  }

  function makeNub(kind){
    var n = document.createElement('div');
    n.className = 'nub nub-'+kind;
    return n;
  }
  function positionNub(el, p, sides){
    var startNub = el.querySelector('.nub-start');
    var endNub = el.querySelector('.nub-end');
    if(p.orientation==='h'){
      startNub.style.left='3px'; startNub.style.top='50%'; startNub.style.transform='translateY(-50%)';
      endNub.style.right='3px'; endNub.style.left='auto'; endNub.style.top='50%'; endNub.style.transform='translateY(-50%)';
    } else {
      startNub.style.top='3px'; startNub.style.left='50%'; startNub.style.transform='translateX(-50%)';
      endNub.style.bottom='3px'; endNub.style.top='auto'; endNub.style.left='50%'; endNub.style.transform='translateX(-50%)';
    }
    startNub.classList.toggle('show', !!sides.start);
    endNub.classList.toggle('show', !!sides.end);
  }

  // ---------- drag interaction ----------
  var drag = null;

  function attachDrag(el, id){
    el.addEventListener('pointerdown', function(ev){
      var p = pieces.find(function(x){ return x.id===id; });
      if(!p) return;
      el.setPointerCapture(ev.pointerId);
      var occ = buildOccupancy(id);
      var bounds;
      if(p.orientation==='h'){
        var leftObstacle = -1;
        for(var x=p.c-1;x>=0;x--){ if(occ[p.r][x]){ leftObstacle=x; break; } }
        var rightObstacle = -1;
        for(var x2=p.c+p.length;x2<COLS;x2++){ if(occ[p.r][x2]){ rightObstacle=x2; break; } }
        bounds = {
          min: leftObstacle===-1 ? -p.length : leftObstacle+1,
          max: rightObstacle===-1 ? COLS : rightObstacle-p.length,
          leftOpen: leftObstacle===-1,
          rightOpen: rightObstacle===-1
        };
      } else {
        var upObstacle = -1;
        for(var y=p.r-1;y>=0;y--){ if(occ[y][p.c]){ upObstacle=y; break; } }
        var downObstacle = -1;
        for(var y2=p.r+p.length;y2<ROWS;y2++){ if(occ[y2][p.c]){ downObstacle=y2; break; } }
        bounds = {
          min: upObstacle===-1 ? -p.length : upObstacle+1,
          max: downObstacle===-1 ? ROWS : downObstacle-p.length,
          leftOpen: upObstacle===-1,
          rightOpen: downObstacle===-1
        };
      }
      drag = {
        id:id, el:el, p:p,
        startX: ev.clientX, startY: ev.clientY,
        origR: p.r, origC: p.c,
        bounds: bounds,
        current: p.orientation==='h' ? p.c : p.r
      };
      el.classList.add('dragging');
    });

    el.addEventListener('pointermove', function(ev){
      if(!drag || drag.id!==id) return;
      var p = drag.p;
      var deltaPx = p.orientation==='h' ? (ev.clientX-drag.startX) : (ev.clientY-drag.startY);
      var deltaCells = deltaPx / CELL;
      var raw = (p.orientation==='h' ? drag.origC : drag.origR) + deltaCells;
      var clamped = Math.max(drag.bounds.min, Math.min(drag.bounds.max, raw));
      drag.current = clamped;
      var offsetPx = (clamped - (p.orientation==='h' ? drag.origC : drag.origR)) * CELL;
      el.style.transform = p.orientation==='h' ? 'translate('+offsetPx+'px,0)' : 'translate(0,'+offsetPx+'px)';
    });

    function finish(ev){
      if(!drag || drag.id!==id) return;
      el.classList.remove('dragging');
      var p = drag.p;
      var b = drag.bounds;
      var cur = drag.current;
      var exitSide = null;
      if(b.leftOpen && cur < -p.length/2) exitSide = 'start';
      else if(b.rightOpen && cur > (p.orientation==='h'?COLS:ROWS) - p.length/2) exitSide = 'end';

      if(exitSide){
        pushHistory();
        moves++;
        var finalOffsetCells = exitSide==='start' ? (-p.length-1-(p.orientation==='h'?drag.origC:drag.origR)) : ((p.orientation==='h'?COLS:ROWS)+1-(p.orientation==='h'?drag.origC:drag.origR));
        var finalPx = finalOffsetCells*CELL;
        el.classList.add('exiting');
        el.style.transform = p.orientation==='h' ? 'translate('+finalPx+'px,0)' : 'translate(0,'+finalPx+'px)';
        var pid = p.id;
        setTimeout(function(){
          pieces = pieces.filter(function(x){ return x.id!==pid; });
          delete pieceEls[pid];
          if(el.parentNode) el.parentNode.removeChild(el);
          renderAll();
          checkWin();
        }, 230);
      } else {
        var trackLen = p.orientation==='h' ? COLS : ROWS;
        var loBound = Math.max(0, b.min);
        var hiBound = Math.min(trackLen - p.length, b.max);
        var snapped = Math.round(Math.max(loBound, Math.min(hiBound, cur)));
        var moved = snapped !== (p.orientation==='h'?drag.origC:drag.origR);
        if(moved){ pushHistory(); moves++; }
        if(p.orientation==='h') p.c = snapped; else p.r = snapped;
        el.style.transition='left .17s cubic-bezier(.3,1.4,.6,1), top .17s cubic-bezier(.3,1.4,.6,1)';
        renderAll();
      }
      drag = null;
    }
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
  }

  // ---------- history ----------
  function pushHistory(){
    history.push({
      pieces: JSON.parse(JSON.stringify(pieces)),
      moves: moves
    });
    if(history.length>50) history.shift();
  }
  btnUndo.addEventListener('click', function(){
    if(!history.length) return;
    var snap = history.pop();
    pieces = snap.pieces;
    moves = snap.moves;
    renderAll();
  });

  // ---------- hint ----------
  btnHint.addEventListener('click', function(){
    if(hintsLeft<=0 || !pieces.length) return;
    var occ = buildOccupancy(null);
    var exitable = pieces.filter(function(p){ var s = openSides(p,occ); return s.start||s.end; });
    var target = exitable.length ? exitable[Math.floor(Math.random()*exitable.length)] : pieces[Math.floor(Math.random()*pieces.length)];
    hintsLeft--;
    var el = pieceEls[target.id];
    if(el){
      el.style.outline = '3px solid rgba(255,255,255,.9)';
      el.style.outlineOffset='2px';
      var orig = el.style.transform;
      el.animate([
        {transform:'scale(1)'},{transform:'scale(1.08)'},{transform:'scale(1)'}
      ], {duration:420, iterations:2});
      setTimeout(function(){ el.style.outline='none'; }, 1400);
    }
    renderAll();
  });

  // ---------- timer ----------
  function startTimer(){
    startTime = Date.now();
    if(timerHandle) clearInterval(timerHandle);
  }
  function elapsedLabel(){
    var s = Math.floor((Date.now()-startTime)/1000);
    var m = Math.floor(s/60);
    var r = s%60;
    return m+':'+(r<10?'0':'')+r;
  }

  // ---------- win ----------
  function checkWin(){
    if(pieces.length===0){
      if(bestMoves===null || moves<bestMoves){ bestMoves = moves; saveBest(bestMoves); }
      winMovesEl.textContent = moves;
      winTimeEl.textContent = elapsedLabel();
      winOverlay.classList.add('show');
      launchConfetti();
    }
  }

  // ---------- new level ----------
  function newLevel(advance){
    if(advance) level++;
    pieces = generateLevel();
    totalPieces = pieces.length;
    moves = 0;
    history = [];
    hintsLeft = 3;
    boardEl.querySelectorAll('.piece').forEach(function(p){ p.remove(); });
    pieceEls = {};
    startTimer();
    layoutSize();
    renderAll();
    winOverlay.classList.remove('show');
  }

  btnNew.addEventListener('click', function(){ newLevel(false); });
  btnNext.addEventListener('click', function(){ newLevel(true); });

  window.addEventListener('resize', function(){ layoutSize(); renderAll(); });

  // ---------- confetti ----------
  var fxCanvas = document.getElementById('fx');
  var fxCtx = fxCanvas.getContext('2d');
  function launchConfetti(){
    fxCanvas.width = window.innerWidth;
    fxCanvas.height = window.innerHeight;
    var colors = ['#2fc3d2','#ef5a52','#3f7fe0','#f3b63d','#45b45e','#ea63a6','#9169e0','#f0954a'];
    var parts = [];
    for(var i=0;i<140;i++){
      parts.push({
        x: Math.random()*fxCanvas.width,
        y: -20 - Math.random()*fxCanvas.height*0.4,
        vx: (Math.random()-0.5)*2.2,
        vy: 2+Math.random()*3.2,
        size: 4+Math.random()*5,
        rot: Math.random()*Math.PI*2,
        vr: (Math.random()-0.5)*0.3,
        color: colors[Math.floor(Math.random()*colors.length)]
      });
    }
    var frames = 0;
    (function tick(){
      frames++;
      fxCtx.clearRect(0,0,fxCanvas.width,fxCanvas.height);
      var alive = false;
      parts.forEach(function(p){
        p.x+=p.vx; p.y+=p.vy; p.vy+=0.02; p.rot+=p.vr;
        if(p.y < fxCanvas.height+20) alive = true;
        fxCtx.save();
        fxCtx.translate(p.x,p.y);
        fxCtx.rotate(p.rot);
        fxCtx.fillStyle = p.color;
        fxCtx.fillRect(-p.size/2,-p.size/3,p.size,p.size*0.66);
        fxCtx.restore();
      });
      if(alive && frames<260){ requestAnimationFrame(tick); }
      else { fxCtx.clearRect(0,0,fxCanvas.width,fxCanvas.height); }
    })();
  }

  // ---------- boot ----------
  function boot(data){
    buildStaticBoard();
    level = (data && data.level) || 1;
    newLevel(false);
  }

  if(window.claude && window.claude.hot){
    window.claude.hot.snapshot(function(){
      return { level: level };
    });
    window.claude.hot.ready ? window.claude.hot.ready(boot) : boot(window.claude.hot.data || {});
  } else {
    boot({});
  }
})();
<\/script>

</body></html>`;export{e as default};
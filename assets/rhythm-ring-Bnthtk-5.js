var e=`<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>
<meta name="claude:viewport-fit-sides" content="cover">
<title>Vòng Nhịp Ánh Sáng</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
  /* Layout concept: a neon ring spins a bright blade past a glowing target
     arc; the whole scene reads as one dark arcade cabinet screen with the
     ring as its single focal object and a tap button beneath it. */
  :root{
    --bg-top:#1a1030; --bg-bottom:#0a0618;
    --card:#160f26; --card-border:#2c2148;
    --ink:#f1ecff; --ink-dim:#9b8fc4;
    --chip:#1f1836;
    --ring:#241c40; --ring-edge:#0d0920;
    --accent:#ff5fae;
    --target:#39e6b0;
    --perfect:#ffe066;
    --bad:#ff5a5a;
    color-scheme: dark;
  }
  :root[data-theme="light"]{
    --bg-top:#eceaff; --bg-bottom:#d7d4f7;
    --card:#ffffff; --card-border:#dcd8f5;
    --ink:#231c3d; --ink-dim:#766f99;
    --chip:#f0eefd;
    --ring:#e4e1fb; --ring-edge:#c8c3f0;
    color-scheme: light;
  }

  *{box-sizing:border-box;}
  body{
    margin:0; min-height:100%;
    background:radial-gradient(130% 90% at 50% -10%, var(--bg-top), var(--bg-bottom));
    font-family:"Nunito",system-ui,sans-serif; color:var(--ink);
    display:flex; justify-content:center; padding-block:26px 40px;
  }
  .page{
    width:100%; max-width:480px;
    padding-left:max(16px, env(safe-area-inset-left,0px));
    padding-right:max(16px, env(safe-area-inset-right,0px));
    display:flex; flex-direction:column; align-items:center; gap:16px;
  }
  header.top{ text-align:center; display:flex; flex-direction:column; gap:4px; }
  h1{ margin:0; font-family:"Baloo 2",sans-serif; font-weight:800; font-size:clamp(22px,6vw,29px); text-wrap:balance; }
  header.top p{ margin:0; color:var(--ink-dim); font-weight:600; font-size:13.5px; }

  .card{
    width:100%; background:var(--card); border:1px solid var(--card-border);
    border-radius:26px; padding:18px; box-shadow:0 18px 40px -24px rgba(0,0,0,.5);
    display:flex; flex-direction:column; gap:14px;
  }

  /* --- start screen --- */
  .diff-list{ display:flex; flex-direction:column; gap:10px; }
  .diff-card{
    border:2px solid var(--card-border); background:var(--chip); border-radius:16px;
    padding:12px 14px; display:flex; align-items:center; justify-content:space-between;
    cursor:pointer; color:var(--ink); text-align:left;
  }
  .diff-card .d-name{ font-family:"Baloo 2",sans-serif; font-weight:700; font-size:15.5px; }
  .diff-card .d-desc{ font-size:11.5px; color:var(--ink-dim); font-weight:600; margin-top:2px; }
  .diff-card .d-dot{ width:14px; height:14px; border-radius:50%; border:2px solid var(--ink-dim); flex-shrink:0; }
  .diff-card.active{ border-color:var(--accent); background:color-mix(in srgb, var(--accent) 18%, var(--chip)); }
  .diff-card.active .d-dot{ border-color:var(--accent); background:var(--accent); }

  button.cta{
    border:none; border-radius:18px; padding:14px; width:100%;
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:16px;
    background:var(--accent); color:#1a0a16; cursor:pointer;
  }
  button.cta:active{ transform:scale(.98); }

  /* --- game screen --- */
  .hud{ display:flex; gap:8px; }
  .stat{ flex:1; background:var(--chip); border-radius:14px; padding:7px 4px; text-align:center; min-width:0; }
  .stat b{ font-family:"Baloo 2",sans-serif; font-size:16px; display:block; font-variant-numeric:tabular-nums; }
  .stat span{ font-size:10px; font-weight:700; color:var(--ink-dim); text-transform:uppercase; }
  .lives{ display:flex; gap:4px; justify-content:center; font-size:16px; }
  .lives span.dim{ opacity:.25; }

  .ring-wrap{ display:flex; justify-content:center; padding:8px 0; }
  .feedback{
    position:absolute; top:50%; left:50%; transform:translate(-50%,-50%) scale(1);
    font-family:"Baloo 2",sans-serif; font-weight:800; font-size:20px;
    opacity:0; pointer-events:none; transition:opacity .15s ease, transform .3s ease;
  }
  .feedback.show{ opacity:1; transform:translate(-50%,-70%) scale(1.1); }

  button#btnTap{
    border:none; border-radius:20px; padding:18px; width:100%;
    font-family:"Baloo 2",sans-serif; font-weight:800; font-size:19px; letter-spacing:.5px;
    background:var(--accent); color:#1a0a16; cursor:pointer;
    box-shadow:0 8px 0 color-mix(in srgb, var(--accent) 70%, #000), 0 10px 20px -8px rgba(0,0,0,.5);
  }
  button#btnTap:active{ transform:translateY(6px); box-shadow:0 2px 0 color-mix(in srgb, var(--accent) 70%, #000); }

  footer.tip{ text-align:center; font-size:12px; color:var(--ink-dim); font-weight:600; padding:0 6px; }

  .overlay{
    position:fixed; inset:0; background:rgba(5,2,15,.62);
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
  .modal .row{ display:flex; gap:18px; margin:4px 0 2px; }
  .modal .row div{ display:flex; flex-direction:column; align-items:center; }
  .modal .row b{ font-family:"Baloo 2",sans-serif; font-size:20px; }
  .modal .row span{ font-size:11px; color:var(--ink-dim); font-weight:700; text-transform:uppercase; }
  .modal .stack{ width:100%; display:flex; flex-direction:column; gap:8px; margin-top:4px; }
  .modal button{
    width:100%; border:none; border-radius:16px; padding:13px;
    font-family:"Baloo 2",sans-serif; font-weight:700; font-size:15px; cursor:pointer;
  }
  .modal button.primary{ background:var(--accent); color:#1a0a16; }
  .modal button.ghost{ background:var(--chip); color:var(--ink); }

  [hidden]{ display:none !important; }
  @media (prefers-reduced-motion: reduce){ .overlay, .modal, .feedback{ transition:none !important; } }
</style>

<div class="page">
  <header class="top">
    <h1>Vòng Nhịp Ánh Sáng</h1>
    <p>Bấm đúng lúc lưỡi sáng quét qua vùng mục tiêu</p>
  </header>

  <!-- ===== START SCREEN ===== -->
  <div class="card" id="screenStart">
    <div class="diff-list" id="diffList"></div>
    <button class="cta" id="btnStart">Bắt đầu</button>
  </div>

  <!-- ===== GAME SCREEN ===== -->
  <div class="card" id="screenGame" hidden>
    <div class="hud">
      <div class="stat"><b id="statScore">0</b><span>Điểm</span></div>
      <div class="stat"><b id="statCombo">0</b><span>Combo</span></div>
      <div class="stat"><b id="statBest">0</b><span>Kỷ lục</span></div>
    </div>
    <div class="lives" id="lives"></div>

    <div class="ring-wrap">
      <svg id="ringSvg" viewBox="0 0 220 220" width="220" height="220" style="overflow:visible">
        <circle cx="110" cy="110" r="92" fill="none" stroke="var(--ring)" stroke-width="18"/>
        <path id="targetArc" fill="none" stroke="var(--target)" stroke-width="18" stroke-linecap="round"/>
        <line id="blade" x1="110" y1="110" x2="110" y2="22" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/>
        <circle cx="110" cy="110" r="9" fill="var(--accent)"/>
        <text id="feedbackText" x="110" y="116" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="0" fill="var(--perfect)"></text>
      </svg>
    </div>

    <button id="btnTap">BẤM</button>
  </div>

  <footer class="tip">Vùng xanh di chuyển mỗi vòng — bấm càng gần tâm vùng sáng, điểm combo càng cao.</footer>
</div>

<div class="overlay" id="goOverlay">
  <div class="modal">
    <h2>Hết lượt!</h2>
    <p>Lưỡi sáng đã đi quá vùng mục tiêu ba lần.</p>
    <div class="row">
      <div><b id="goScore">0</b><span>Điểm</span></div>
      <div><b id="goBest">0</b><span>Kỷ lục</span></div>
    </div>
    <div class="stack">
      <button class="primary" id="btnRetry">Chơi lại</button>
      <button class="ghost" id="btnMenu">Về menu</button>
    </div>
  </div>
</div>

<script>
(function(){
  "use strict";

  var DIFFS = [
    {id:'easy',   label:'Dễ',        desc:'Quay chậm · vùng rộng · 4 mạng', speed:0.9,  arc:52, lives:4},
    {id:'medium', label:'Trung bình',desc:'Quay vừa · vùng vừa · 3 mạng',   speed:1.35, arc:36, lives:3},
    {id:'hard',   label:'Khó',       desc:'Quay nhanh · vùng hẹp · 2 mạng', speed:1.9,  arc:24, lives:2}
  ];

  var state = {
    diff: DIFFS[0], angle:0, targetStart:0, running:false,
    score:0, combo:0, lives:3, best:0, lastTs:0, speed:1,
    passedTargetThisLap:false
  };

  var screenStart = document.getElementById('screenStart');
  var screenGame = document.getElementById('screenGame');
  var diffList = document.getElementById('diffList');
  var btnStart = document.getElementById('btnStart');
  var btnTap = document.getElementById('btnTap');
  var blade = document.getElementById('blade');
  var targetArc = document.getElementById('targetArc');
  var livesEl = document.getElementById('lives');
  var statScore = document.getElementById('statScore');
  var statCombo = document.getElementById('statCombo');
  var statBest = document.getElementById('statBest');
  var feedbackText = document.getElementById('feedbackText');
  var goOverlay = document.getElementById('goOverlay');

  function bestKey(){ return 'spinrhythm_best_'+state.diff.id; }
  function loadBest(){ try{ var v=localStorage.getItem(bestKey()); return v?parseInt(v,10):0; }catch(e){ return 0; } }
  function saveBest(n){ try{ localStorage.setItem(bestKey(), String(n)); }catch(e){} }

  function buildDiffList(){
    diffList.innerHTML='';
    DIFFS.forEach(function(d){
      var el = document.createElement('div');
      el.className = 'diff-card'+(d===state.diff?' active':'');
      el.innerHTML = '<div><div class="d-name">'+d.label+'</div><div class="d-desc">'+d.desc+'</div></div><div class="d-dot"></div>';
      el.addEventListener('click', function(){ state.diff = d; buildDiffList(); });
      diffList.appendChild(el);
    });
  }
  buildDiffList();

  btnStart.addEventListener('click', function(){
    screenStart.hidden = true;
    screenGame.hidden = false;
    startGame();
  });

  function polar(cx,cy,r,deg){
    var rad = (deg-90) * Math.PI/180;
    return { x: cx + r*Math.cos(rad), y: cy + r*Math.sin(rad) };
  }
  function arcPath(cx,cy,r,startDeg,endDeg){
    var s = polar(cx,cy,r,endDeg);
    var e = polar(cx,cy,r,startDeg);
    var large = (endDeg-startDeg) <= 180 ? 0 : 1;
    return 'M '+s.x+' '+s.y+' A '+r+' '+r+' 0 '+large+' 0 '+e.x+' '+e.y;
  }

  function newTarget(){
    state.targetStart = Math.random()*360;
    targetArc.setAttribute('d', arcPath(110,110,92, state.targetStart, state.targetStart+state.diff.arc));
    state.passedTargetThisLap = false;
  }

  function renderLives(){
    livesEl.innerHTML='';
    for(var i=0;i<state.diff.lives;i++){
      var s = document.createElement('span');
      s.textContent = '❤️';
      if(i>=state.lives) s.className='dim';
      livesEl.appendChild(s);
    }
  }

  function startGame(){
    state.angle = 0;
    state.score = 0;
    state.combo = 0;
    state.lives = state.diff.lives;
    state.speed = state.diff.speed;
    state.best = loadBest();
    state.running = true;
    newTarget();
    renderLives();
    updateHud();
    goOverlay.classList.remove('show');
    state.lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  function updateHud(){
    statScore.textContent = state.score;
    statCombo.textContent = state.combo;
    statBest.textContent = state.best;
  }

  function angleInTarget(a){
    var rel = ((a - state.targetStart) % 360 + 360) % 360;
    return rel <= state.diff.arc ? rel : -1;
  }

  function loop(ts){
    if(!state.running) return;
    var dt = Math.min(50, ts-state.lastTs);
    state.lastTs = ts;
    var prevAngle = state.angle;
    state.angle = (state.angle + state.speed*dt*0.12) % 360;
    blade.setAttribute('x2', polar(110,110,88, state.angle).x);
    blade.setAttribute('y2', polar(110,110,88, state.angle).y);

    // detect lap past target without tap => miss
    var wasIn = angleInTarget(prevAngle) >= 0;
    var nowIn = angleInTarget(state.angle) >= 0;
    if(wasIn && !nowIn && !state.passedTargetThisLap){
      loseLife('Lỡ nhịp!');
    }
    if(wasIn) state.passedTargetThisLap = true;

    requestAnimationFrame(loop);
  }

  function showFeedback(text, color){
    feedbackText.textContent = text;
    feedbackText.setAttribute('fill', color);
    feedbackText.setAttribute('font-size','0');
    feedbackText.style.transition='none';
    requestAnimationFrame(function(){
      feedbackText.style.transition='font-size .25s ease, opacity .5s ease .4s';
      feedbackText.setAttribute('font-size','22');
      feedbackText.style.opacity='1';
      setTimeout(function(){
        feedbackText.style.opacity='0';
      }, 50);
    });
  }

  function loseLife(label){
    state.lives--;
    state.combo = 0;
    updateHud();
    renderLives();
    showFeedback(label, 'var(--bad)');
    if(state.lives<=0){
      endGame();
    } else {
      newTarget();
    }
  }

  function onTap(){
    if(!state.running) return;
    var rel = angleInTarget(state.angle);
    if(rel < 0){
      loseLife('Trượt!');
      return;
    }
    var center = state.diff.arc/2;
    var dist = Math.abs(rel-center);
    var ratio = 1 - (dist/center);
    var gained, label, color;
    if(ratio > 0.7){ gained = 30; label='Tuyệt đỉnh!'; color='var(--perfect)'; }
    else if(ratio > 0.35){ gained = 18; label='Tốt!'; color='var(--target)'; }
    else { gained = 8; label='Được!'; color='var(--ink)'; }

    state.combo++;
    var bonus = Math.min(20, Math.floor(state.combo/3)*5);
    state.score += gained + bonus;
    if(state.score > state.best){ state.best = state.score; saveBest(state.best); }
    updateHud();
    showFeedback(label+(bonus?' +'+bonus:''), color);

    state.speed = Math.min(state.diff.speed*2.1, state.diff.speed + state.combo*0.035);
    newTarget();
  }
  btnTap.addEventListener('click', onTap);

  function endGame(){
    state.running = false;
    document.getElementById('goScore').textContent = state.score;
    document.getElementById('goBest').textContent = state.best;
    setTimeout(function(){ goOverlay.classList.add('show'); }, 200);
  }

  document.getElementById('btnRetry').addEventListener('click', function(){
    goOverlay.classList.remove('show');
    startGame();
  });
  document.getElementById('btnMenu').addEventListener('click', function(){
    state.running = false;
    goOverlay.classList.remove('show');
    screenGame.hidden = true;
    screenStart.hidden = false;
  });

})();
<\/script>

</body></html>`;export{e as default};
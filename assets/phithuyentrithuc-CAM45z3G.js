var e=`<!DOCTYPE html>\r
<html lang="vi">\r
<head>\r
<meta charset="UTF-8">\r
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">\r
<title>Phi Thuyền Tri Thức</title>\r
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&display=swap" rel="stylesheet">\r
<style>\r
  :root{--ink:#2a1a5e;--y:#ffd43b;--yD:#e0a100;--g:#51cf66;--gD:#2f9e44;--r:#ff6b6b;--b:#4dabf7;--o:#ffa94d;--cyan:#00f5ff}\r
  *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}\r
  html,body{height:100%;overflow:hidden;background:#05061a;color:#fff;font-family:"Baloo 2","Nunito","Segoe UI",system-ui,sans-serif;touch-action:none}\r
  canvas{position:fixed;inset:0;display:block;touch-action:none}\r
  button{font-family:inherit;cursor:pointer}\r
  button:focus-visible{outline:4px solid #fff;outline-offset:2px}\r
\r
  /* ===== HUD ===== */\r
  #hud{position:fixed;top:0;left:0;right:0;display:none;padding:calc(env(safe-area-inset-top) + 8px) calc(env(safe-area-inset-right) + 12px) 0 calc(env(safe-area-inset-left) + 12px);z-index:5;pointer-events:none}\r
  #hud.on{display:block}\r
  .hrow{display:flex;align-items:center;justify-content:space-between;gap:10px}\r
  .pill{display:flex;align-items:center;gap:6px;padding:4px 12px;border-radius:99px;background:rgba(10,20,60,.7);border:2px solid rgba(0,245,255,.5);backdrop-filter:blur(4px);font-weight:800;font-size:20px;line-height:1.1;box-shadow:0 0 12px rgba(0,245,255,.3)}\r
  #hearts{letter-spacing:1px}\r
  #pauseBtn{pointer-events:auto;width:42px;height:42px;border-radius:50%;border:3px solid #fff;background:rgba(0,245,255,.25);color:#fff;font-size:17px}\r
\r
  #say{position:fixed;left:50%;top:24%;transform:translate(-50%,0);opacity:0;pointer-events:none;font-size:38px;font-weight:800;font-style:italic;white-space:nowrap;z-index:6;text-shadow:0 4px 0 #7a2a00,0 0 24px rgba(255,200,60,.9)}\r
  #say.show{animation:say 1.3s ease-out}\r
  @keyframes say{0%{opacity:0;transform:translate(-50%,14px) scale(.5)}15%{opacity:1;transform:translate(-50%,0) scale(1.15)}28%{transform:translate(-50%,0) scale(1)}78%{opacity:1}100%{opacity:0;transform:translate(-50%,-34px)}}\r
  #tip{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 130px);transform:translateX(-50%);z-index:6;pointer-events:none;width:max-content;max-width:92vw;text-align:center;font-size:16px;font-weight:700;padding:8px 18px;border-radius:99px;background:rgba(10,20,60,.85);border:2px solid rgba(0,245,255,.5);opacity:0;transition:opacity .4s;color:#e0f7ff}\r
  #tip.show{opacity:1}\r
\r
  /* ===== CONTROLS ===== */\r
  #controls{\r
    position:fixed;left:0;right:0;bottom:0;z-index:7;display:none;\r
    padding:0 max(16px,env(safe-area-inset-left)) calc(env(safe-area-inset-bottom) + 20px) max(16px,env(safe-area-inset-right));\r
    justify-content:space-between;align-items:flex-end;pointer-events:none;touch-action:none;\r
  }\r
  #controls.on{display:flex}\r
  .cgroup{display:flex;gap:14px;align-items:flex-end;pointer-events:auto}\r
  .cbtn{\r
    width:84px;height:84px;border-radius:50%;border:4px solid rgba(0,245,255,.95);\r
    background:rgba(10,20,60,.75);color:#00f5ff;font-size:34px;font-weight:800;\r
    display:grid;place-items:center;backdrop-filter:blur(8px);\r
    user-select:none;-webkit-user-select:none;touch-action:none;\r
    box-shadow:0 5px 0 rgba(0,0,0,.5),0 0 20px rgba(0,245,255,.5);\r
    transition:transform .08s,background .08s;\r
    padding:0;line-height:1;text-shadow:0 0 10px currentColor;\r
  }\r
  .cbtn.press,.cbtn:active{background:rgba(0,245,255,.5);color:#05061a;transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.5)}\r
  @media (max-height:520px){.cbtn{width:64px;height:64px;font-size:26px;border-width:3px}.cgroup{gap:10px}}\r
  @media (max-width:380px){.cbtn{width:72px;height:72px;font-size:28px}.cgroup{gap:10px}}\r
\r
  .screen{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;gap:12px;overflow-y:auto;touch-action:pan-y;padding:calc(env(safe-area-inset-top) + 14px) calc(env(safe-area-inset-right) + 16px) calc(env(safe-area-inset-bottom) + 18px) calc(env(safe-area-inset-left) + 16px)}\r
  .screen.show{display:flex;animation:fade .3s}\r
  @keyframes fade{from{opacity:0}}\r
  .bgp{background:radial-gradient(circle at 20% 15%,#1a237e 0,transparent 50%),radial-gradient(circle at 85% 25%,#6a1b9a 0,transparent 45%),linear-gradient(160deg,#05061a,#0a1550 60%,#1a0b3a)}\r
  .bgp::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(2px 2px at 20% 30%,#fff,transparent),radial-gradient(2px 2px at 60% 70%,#fff,transparent),radial-gradient(1px 1px at 40% 10%,#fff,transparent),radial-gradient(1px 1px at 80% 50%,#fff,transparent),radial-gradient(2px 2px at 10% 80%,#fff,transparent);opacity:.8}\r
  .logo{margin-top:4px;text-align:center;font-weight:800;font-style:italic;line-height:.9;font-size:clamp(42px,11vw,76px);transform:skewX(-5deg);\r
    background:linear-gradient(#00f5ff,#4dabf7 50%,#b06ab3);-webkit-background-clip:text;background-clip:text;color:transparent;\r
    text-shadow:0 0 30px rgba(0,245,255,.6);filter:drop-shadow(0 4px 12px rgba(0,245,255,.5))}\r
  .logo small{display:block;font-size:.24em;font-style:normal;letter-spacing:1px;margin-top:14px;color:#a6e7ff;-webkit-text-fill-color:#a6e7ff;text-shadow:0 0 12px rgba(0,245,255,.8)}\r
  .btn{border:0;font-weight:800;font-size:24px;color:var(--ink);padding:12px 34px;border-radius:20px;background:linear-gradient(#ffe777,var(--y));box-shadow:0 6px 0 var(--yD),0 12px 16px rgba(0,0,0,.28);transition:transform .1s}\r
  .btn:active{transform:translateY(5px);box-shadow:0 1px 0 var(--yD)}\r
  .btn.g{background:linear-gradient(#8ff09b,var(--g));color:#073b12;box-shadow:0 6px 0 var(--gD),0 12px 16px rgba(0,0,0,.28)}\r
  .btn.g:active{box-shadow:0 1px 0 var(--gD)}\r
  .btn.w{background:linear-gradient(#fff,#d9d4ff);box-shadow:0 6px 0 #9a8fe0,0 12px 16px rgba(0,0,0,.28)}\r
  .btn.w:active{box-shadow:0 1px 0 #9a8fe0}\r
  .btn.sm{font-size:16px;padding:8px 18px;border-radius:14px;box-shadow:0 4px 0 var(--yD)}\r
  .btn.w.sm{box-shadow:0 4px 0 #9a8fe0}\r
  .btn.big{font-size:32px;padding:14px 60px;animation:pulse 1.6s ease-in-out infinite}\r
  @keyframes pulse{50%{transform:scale(1.05)}}\r
  .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center}\r
  .chip{padding:5px 14px;border-radius:99px;font-weight:800;font-size:17px;background:rgba(0,245,255,.15);border:2px solid rgba(0,245,255,.5);color:#a6e7ff}\r
  .heroBig{font-size:clamp(80px,20vw,120px);line-height:1;animation:float 2s ease-in-out infinite;filter:drop-shadow(0 12px 8px rgba(0,245,255,.4))}\r
  @keyframes float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-20px) rotate(2deg)}}\r
  h2.t{font-size:30px;font-weight:800;font-style:italic;text-shadow:0 0 20px rgba(0,245,255,.6);text-align:center;color:#a6e7ff}\r
  .top{display:flex;align-items:center;justify-content:space-between;width:min(100%,640px);gap:10px}\r
  .back{border:0;width:44px;height:44px;border-radius:50%;font-size:20px;background:rgba(0,245,255,.2);color:#fff;border:3px solid #00f5ff}\r
\r
  /* World chips */\r
  .wchips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:min(100%,600px)}\r
  .wc2{padding:10px 16px;border-radius:18px;border:3px solid rgba(0,245,255,.5);background:rgba(0,245,255,.1);color:#fff;font-weight:800;font-size:16px;display:flex;align-items:center;gap:8px;transition:all .15s}\r
  .wc2.sel{background:linear-gradient(135deg,#00f5ff,#4dabf7);color:#05061a;border-color:#fff;transform:scale(1.05);box-shadow:0 0 24px rgba(0,245,255,.7)}\r
  .wc2 .e{font-size:24px;line-height:1}\r
\r
  .grades{display:flex;gap:6px}\r
  .grades button{border:3px solid rgba(0,245,255,.6);background:rgba(0,245,255,.1);color:#fff;font-weight:800;font-size:16px;padding:5px 12px;border-radius:99px}\r
  .grades button.on{background:#00f5ff;color:#05061a;border-color:#fff;transform:scale(1.08)}\r
\r
  .panel{width:min(100%,440px);padding:20px 22px;border-radius:30px;background:linear-gradient(#0a1550,#1a0b3a);color:#fff;text-align:center;box-shadow:0 0 40px rgba(0,245,255,.4),0 16px 40px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:10px;align-items:center;border:3px solid rgba(0,245,255,.6)}\r
  .panel h2{font-size:32px;font-weight:800;font-style:italic;line-height:1;color:#00f5ff;text-shadow:0 0 16px rgba(0,245,255,.8)}\r
  .res2{display:flex;gap:16px;font-weight:800;font-size:14px;color:#a6e7ff;flex-wrap:wrap;justify-content:center}\r
  .res2 b{display:block;font-size:26px;color:#00f5ff;text-shadow:0 0 12px rgba(0,245,255,.8)}\r
  .col{display:flex;flex-direction:column;gap:10px;width:100%}\r
  #result,#pause{justify-content:center;background:rgba(5,6,26,.85);backdrop-filter:blur(6px)}\r
\r
  /* Question modal */\r
  #qm{justify-content:center;background:rgba(5,6,26,.85);backdrop-filter:blur(6px);z-index:30}\r
  .qcard{width:min(100%,640px);background:linear-gradient(#fff,#eef6ff);color:var(--ink);border-radius:32px;padding:16px 18px 18px;box-shadow:0 0 60px rgba(0,245,255,.6),0 20px 50px rgba(0,0,0,.5);border:4px solid #00f5ff;display:flex;flex-direction:column;gap:10px;position:relative;animation:qin .45s cubic-bezier(.2,1.3,.4,1)}\r
  @keyframes qin{from{transform:translateY(40px) scale(.85);opacity:0}}\r
  .qtop{display:flex;align-items:center;justify-content:space-between;gap:8px}\r
  .qchip{font-weight:800;font-size:14px;padding:3px 14px;border-radius:99px;background:linear-gradient(135deg,#00f5ff,#4dabf7);color:#05061a}\r
  .qpips{font-size:18px;letter-spacing:2px;color:#e8590c;font-weight:800}\r
  .qrow{display:flex;align-items:center;gap:12px}\r
  .qhero{font-size:52px;line-height:1;flex:none}\r
  .qhero.cheer{animation:cheer .7s ease-in-out 2}\r
  .qhero.sad{animation:sad .5s ease-in-out}\r
  @keyframes cheer{0%,100%{transform:translateY(0)}50%{transform:translateY(-16px) rotate(8deg)}}\r
  @keyframes sad{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}\r
  .qtext{flex:1;font-size:clamp(20px,4.5vw,28px);font-weight:800;line-height:1.2}\r
  .qicon{font-size:50px;text-align:center;line-height:1;min-height:0}\r
  .qtools{display:flex;gap:8px}\r
  .qtools button{border:0;font-weight:800;font-size:14px;padding:6px 14px;border-radius:99px;background:#e0f7ff;color:#0a1550;box-shadow:0 3px 0 #74c0fc}\r
  .qtools button:active{transform:translateY(2px)}\r
  .qtools button:disabled{opacity:.4}\r
  .qans{display:grid;grid-template-columns:1fr 1fr;gap:10px}\r
  .qa{display:flex;align-items:center;gap:10px;text-align:left;border:0;color:#fff;font-weight:800;font-size:clamp(16px,3.8vw,22px);padding:12px;border-radius:20px;min-height:64px;line-height:1.15;box-shadow:0 6px 0 rgba(0,0,0,.25);transition:transform .1s,opacity .2s}\r
  .qa:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.25)}\r
  .qa i{flex:none;width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.35);display:grid;place-items:center;font-style:normal;font-size:17px}\r
  .qa:nth-child(1){background:linear-gradient(#ff8787,var(--r))}.qa:nth-child(2){background:linear-gradient(#74c0fc,var(--b))}\r
  .qa:nth-child(3){background:linear-gradient(#8ce99a,var(--g))}.qa:nth-child(4){background:linear-gradient(#ffc078,var(--o))}\r
  .qa.ok{background:linear-gradient(#69db7c,#2b8a3e)!important;animation:okp .5s}\r
  .qa.bad{background:linear-gradient(#868e96,#495057)!important;animation:sad .5s}\r
  .qa.out{opacity:.18;pointer-events:none}\r
  .qa.lock{pointer-events:none}\r
  @keyframes okp{50%{transform:scale(1.06)}}\r
  .qfb{min-height:44px;font-size:16px;font-weight:700;line-height:1.3;text-align:center}\r
  .qfb.ok{color:#2b8a3e}.qfb.bad{color:#c92a2a}\r
  @media (max-height:520px){.qcard{padding:10px 14px 12px;gap:6px}.qa{min-height:48px;padding:8px 10px}.qhero{font-size:38px}.qicon{font-size:34px}.qfb{min-height:30px;font-size:14px}}\r
  @media (max-width:520px){.qans{grid-template-columns:1fr}}\r
\r
  #editor{background:#05061a;justify-content:flex-start}\r
  #bankText{width:min(100%,780px);flex:1;min-height:200px;border-radius:16px;border:3px solid #00f5ff;background:#0a1550;color:#a6e7ff;padding:10px;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre;overflow:auto;resize:none;user-select:text;-webkit-user-select:text;touch-action:pan-x pan-y}\r
  #bankErr{color:#ffb0a8;font-weight:700;font-size:14px;white-space:pre-line;min-height:18px;width:min(100%,780px)}\r
  .hint{width:min(100%,780px);font-size:14px;font-weight:600;opacity:.85;line-height:1.35}\r
  .hint code{background:rgba(0,245,255,.15);padding:0 5px;border-radius:5px;color:#a6e7ff}\r
\r
  /* Report */\r
  .rep{width:min(100%,560px);display:flex;flex-direction:column;gap:10px}\r
  .bar{display:flex;align-items:center;gap:10px;font-weight:800}\r
  .bar .n{flex:0 0 150px;font-size:16px}\r
  .bar .tr{flex:1;height:22px;border-radius:22px;background:rgba(0,0,0,.5);overflow:hidden;border:2px solid rgba(0,245,255,.4)}\r
  .bar .tr i{display:block;height:100%;border-radius:20px}\r
  .bar .p{flex:0 0 56px;text-align:right;font-size:16px;color:#a6e7ff}\r
  .wrongs{width:min(100%,560px);display:flex;flex-direction:column;gap:8px}\r
  .wi{background:rgba(0,245,255,.12);border-radius:16px;padding:8px 14px;font-weight:600;font-size:15px;line-height:1.3;border-left:4px solid #00f5ff}\r
  .wi b{color:#9bffb0}\r
  @media (prefers-reduced-motion:reduce){.heroBig,.btn.big,#say.show,.qcard,.logo{animation:none}}\r
</style>\r
</head>\r
<body>\r
<canvas id="c"></canvas>\r
\r
<div id="hud">\r
  <div class="hrow">\r
    <button id="pauseBtn" aria-label="Tạm dừng">⏸</button>\r
    <div class="row" style="gap:8px"><div class="pill" id="hearts">❤️❤️❤️</div><div class="pill">Lv <b id="lvlN">1</b></div></div>\r
    <div class="pill"><span>⭐</span><b id="scoreN">0</b></div>\r
  </div>\r
</div>\r
<div id="say"></div><div id="tip"></div>\r
\r
<div id="controls">\r
  <div class="cgroup"><button class="cbtn" id="btnL" aria-label="Trái">◀</button></div>\r
  <div class="cgroup"><button class="cbtn" id="btnR" aria-label="Phải">▶</button></div>\r
</div>\r
\r
<div class="screen show bgp" id="home">\r
  <div class="row"><div class="chip" id="hStreak">🔥 0 ngày</div><div class="chip" id="hWallet">⭐ 0</div><div class="chip" id="hBest">🏆 0</div></div>\r
  <div class="logo">PHI THUYỀN<br>TRI THỨC<small>BẮN · NÉ · TRẢ LỜI · SỐNG SÓT</small></div>\r
  <div class="heroBig">🚀</div>\r
  <h2 class="t" style="font-size:20px">Chọn môn học</h2>\r
  <div class="wchips" id="wSel"></div>\r
  <button class="btn g big" id="playBtn">PHÓNG!</button>\r
  <div class="row">\r
    <button class="btn w sm" id="repBtn">📊 Báo cáo</button>\r
    <button class="btn w sm" id="edBtn">🧑‍🏫 Thầy cô</button>\r
  </div>\r
  <div class="row"><button class="btn w sm" id="sndBtn">🔊 Âm thanh</button><button class="btn w sm" id="voiceBtn">🗣 Đọc câu hỏi</button></div>\r
</div>\r
\r
<div class="screen" id="qm"><div class="qcard">\r
  <div class="qtop"><span class="qchip" id="qChip"></span><span class="qpips" id="qPips"></span></div>\r
  <div class="qrow"><div class="qhero" id="qHero">🚀</div><div class="qtext" id="qText"></div></div>\r
  <div class="qicon" id="qIcon"></div>\r
  <div class="qtools"><button id="qSpeak">🔊 Nghe</button><button id="qHint">💡 Gợi ý (3⭐)</button></div>\r
  <div class="qans" id="qAns"></div>\r
  <div class="qfb" id="qFb"></div>\r
</div></div>\r
\r
<div class="screen" id="result">\r
  <div class="panel"><h2 id="rTitle">Kết thúc!</h2>\r
    <div class="res2">\r
      <div><b id="rScore">0</b>điểm</div>\r
      <div><b id="rLvl">1</b>cấp</div>\r
      <div><b id="rKills">0</b>hạ gục</div>\r
      <div><b id="rAcc">0%</b>đúng</div>\r
    </div>\r
    <div class="col"><button class="btn g" id="rRetry">↺ Chơi lại</button><button class="btn w sm" id="rHome">🏠 Trang chủ</button></div>\r
  </div>\r
</div>\r
\r
<div class="screen" id="pause">\r
  <div class="panel"><h2>Tạm dừng</h2><div class="col"><button class="btn g" id="resumeBtn">Tiếp tục ▶</button><button class="btn w sm" id="pRetry">↺ Chơi lại</button><button class="btn w sm" id="pHome">🏠 Trang chủ</button></div></div>\r
</div>\r
\r
<div class="screen bgp" id="report">\r
  <div class="top"><button class="back" id="repBack">◀</button><h2 class="t" style="flex:1">Báo cáo học tập</h2><span style="width:44px"></span></div>\r
  <div class="rep" id="repBars"></div>\r
  <h2 class="t" style="font-size:20px">Những câu cần ôn lại</h2>\r
  <div class="wrongs" id="repWrong"></div>\r
</div>\r
\r
<div class="screen" id="editor">\r
  <div class="top"><button class="back" id="edBack">◀</button><h2 class="t" style="flex:1;font-size:22px">Bộ câu hỏi</h2><span style="width:44px"></span></div>\r
  <div class="hint">Mỗi câu: <code>{"q":"Câu hỏi","a":["Đúng","Sai 1","Sai 2","Sai 3"],"c":0,"g":3,"icon":"🚀","e":"Giải thích"}</code>. <code>c</code> = vị trí đáp án đúng, <code>g</code> = lớp (1-5). Thêm vào mục <code>custom</code> để mở môn "Thầy cô ra đề".</div>\r
  <textarea id="bankText" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>\r
  <div id="bankErr"></div>\r
  <div class="row"><button class="btn g sm" id="bkApply">✅ Áp dụng</button><button class="btn w sm" id="bkReset">↺ Mặc định</button><button class="btn w sm" id="bkCopy">📋 Sao chép</button>\r
    <button class="btn w sm" id="bkDown">⬇️ Tải xuống</button><button class="btn w sm" id="bkLoad">📂 Nạp file</button><input type="file" id="bkFile" accept=".json,application/json" hidden></div>\r
</div>\r
\r
<script type="application/json" id="bankDefault">\r
{\r
  "viet": [\r
    {"q": "Từ nào chỉ con vật?", "a": ["mèo", "bàn", "sách", "bút"], "c": 0, "g": 1, "icon": "🐱", "e": "Mèo là con vật."},\r
    {"q": "Từ nào có vần \\"an\\"?", "a": ["bàn", "bóng", "bút", "bánh"], "c": 0, "g": 1, "e": "\\"bàn\\" có vần an."},\r
    {"q": "Từ trái nghĩa với \\"to\\" là:", "a": ["nhỏ", "cao", "dài", "rộng"], "c": 0, "g": 1, "e": "To trái nghĩa với nhỏ."},\r
    {"q": "Chọn từ viết đúng chính tả:", "a": ["giúp đỡ", "dúp đỡ", "giúp đở", "dúp đở"], "c": 0, "g": 2},\r
    {"q": "Chọn từ viết đúng chính tả:", "a": ["chăm chỉ", "trăm chỉ", "chăm chĩ", "chăm trỉ"], "c": 0, "g": 2},\r
    {"q": "Từ nào là từ chỉ hoạt động?", "a": ["chạy", "đẹp", "xanh", "cao"], "c": 0, "g": 2, "e": "Chạy là hoạt động."},\r
    {"q": "Từ nào chỉ màu sắc?", "a": ["xanh", "chạy", "bàn", "cười"], "c": 0, "g": 2},\r
    {"q": "Cuối câu hỏi ta đặt dấu gì?", "a": ["Dấu chấm hỏi", "Dấu chấm", "Dấu phẩy", "Dấu chấm than"], "c": 0, "g": 2},\r
    {"q": "Từ đồng nghĩa với \\"chăm chỉ\\" là:", "a": ["siêng năng", "lười biếng", "ham chơi", "mệt mỏi"], "c": 0, "g": 3},\r
    {"q": "Trong câu \\"Bé đang đọc sách\\", từ chỉ hoạt động là:", "a": ["đọc", "Bé", "sách", "đang"], "c": 0, "g": 3},\r
    {"q": "Từ nào là từ láy?", "a": ["long lanh", "bàn ghế", "xe cộ", "học hành"], "c": 0, "g": 3},\r
    {"q": "Câu \\"Trời mưa như trút nước\\" dùng biện pháp nào?", "a": ["So sánh", "Nhân hóa", "Điệp từ", "Ẩn dụ"], "c": 0, "g": 4},\r
    {"q": "Từ trái nghĩa với \\"dũng cảm\\" là:", "a": ["hèn nhát", "gan dạ", "anh hùng", "kiên cường"], "c": 0, "g": 4},\r
    {"q": "Từ nào là từ ghép?", "a": ["xe đạp", "đẹp đẽ", "xanh xanh", "nho nhỏ"], "c": 0, "g": 5},\r
    {"q": "Câu \\"Ăn quả nhớ kẻ trồng cây\\" khuyên ta điều gì?", "a": ["Biết ơn người đã giúp mình", "Trồng thật nhiều cây", "Ăn nhiều trái cây", "Chăm làm vườn"], "c": 0, "g": 5}\r
  ],\r
  "eng": [\r
    {"q": "\\"Apple\\" nghĩa là gì?", "a": ["Quả táo", "Quả cam", "Quả chuối", "Quả nho"], "c": 0, "g": 1, "icon": "🍎", "lang": "en-US"},\r
    {"q": "Con mèo tiếng Anh là gì?", "a": ["Cat", "Dog", "Bird", "Fish"], "c": 0, "g": 1, "icon": "🐱"},\r
    {"q": "\\"Red\\" là màu gì?", "a": ["Màu đỏ", "Màu xanh", "Màu vàng", "Màu trắng"], "c": 0, "g": 1},\r
    {"q": "What color is the sky?", "a": ["Blue", "Red", "Green", "Black"], "c": 0, "g": 1, "lang": "en-US", "icon": "🌤️"},\r
    {"q": "\\"Book\\" nghĩa là gì?", "a": ["Quyển sách", "Cái bàn", "Cái ghế", "Cây bút"], "c": 0, "g": 2, "icon": "📘"},\r
    {"q": "I ___ a student.", "a": ["am", "is", "are", "be"], "c": 0, "g": 2, "lang": "en-US", "e": "I đi với am."},\r
    {"q": "Trái nghĩa của \\"happy\\" là:", "a": ["sad", "big", "fast", "hot"], "c": 0, "g": 2},\r
    {"q": "What day comes after Monday?", "a": ["Tuesday", "Sunday", "Friday", "Wednesday"], "c": 0, "g": 3, "lang": "en-US"},\r
    {"q": "She ___ to school every day.", "a": ["goes", "go", "going", "gone"], "c": 0, "g": 3, "lang": "en-US", "e": "She đi với goes."},\r
    {"q": "\\"Thursday\\" là thứ mấy?", "a": ["Thứ Năm", "Thứ Tư", "Thứ Sáu", "Thứ Ba"], "c": 0, "g": 3},\r
    {"q": "Số nhiều của \\"child\\" là:", "a": ["children", "childs", "childes", "childrens"], "c": 0, "g": 4},\r
    {"q": "Quá khứ của \\"go\\" là:", "a": ["went", "goed", "gone", "going"], "c": 0, "g": 4},\r
    {"q": "I have learned English ___ three years.", "a": ["for", "since", "at", "in"], "c": 0, "g": 5, "lang": "en-US"},\r
    {"q": "Từ nào là động từ?", "a": ["run", "blue", "table", "happy"], "c": 0, "g": 5}\r
  ],\r
  "sci": [\r
    {"q": "Con vật nào sống dưới nước?", "a": ["Cá", "Gà", "Chó", "Mèo"], "c": 0, "g": 1, "icon": "🐟"},\r
    {"q": "Mặt Trời mọc ở hướng nào?", "a": ["Đông", "Tây", "Nam", "Bắc"], "c": 0, "g": 1, "icon": "🌅"},\r
    {"q": "Chúng ta nhìn bằng bộ phận nào?", "a": ["Mắt", "Tai", "Mũi", "Tay"], "c": 0, "g": 1, "icon": "👀"},\r
    {"q": "Cây cần gì để lớn lên?", "a": ["Nước và ánh sáng", "Chỉ bóng tối", "Kẹo", "Đá"], "c": 0, "g": 2, "icon": "🌱"},\r
    {"q": "Một tuần có bao nhiêu ngày?", "a": ["7 ngày", "5 ngày", "6 ngày", "8 ngày"], "c": 0, "g": 2},\r
    {"q": "Con vật nào đẻ trứng?", "a": ["Gà", "Chó", "Mèo", "Bò"], "c": 0, "g": 2, "icon": "🥚"},\r
    {"q": "Nước đóng băng ở bao nhiêu độ C?", "a": ["0°C", "10°C", "50°C", "100°C"], "c": 0, "g": 3, "icon": "🧊"},\r
    {"q": "Hành tinh nào gần Mặt Trời nhất?", "a": ["Sao Thủy", "Sao Hỏa", "Trái Đất", "Sao Kim"], "c": 0, "g": 3, "icon": "🪐"},\r
    {"q": "Bộ phận nào bơm máu đi khắp cơ thể?", "a": ["Tim", "Phổi", "Dạ dày", "Gan"], "c": 0, "g": 3, "icon": "❤️"},\r
    {"q": "Cây xanh hấp thụ khí nào để quang hợp?", "a": ["Khí cacbonic", "Khí oxi", "Khí ni-tơ", "Khí heli"], "c": 0, "g": 4},\r
    {"q": "Nước sôi ở bao nhiêu độ C (ở mực nước biển)?", "a": ["100°C", "50°C", "0°C", "200°C"], "c": 0, "g": 4, "icon": "♨️"},\r
    {"q": "Trái Đất quay quanh Mặt Trời hết khoảng bao lâu?", "a": ["Khoảng 365 ngày", "Khoảng 30 ngày", "Khoảng 24 giờ", "Khoảng 7 ngày"], "c": 0, "g": 5, "icon": "🌍"},\r
    {"q": "Nhật thực xảy ra khi nào?", "a": ["Mặt Trăng che Mặt Trời", "Trái Đất che Mặt Trăng", "Mặt Trời che Mặt Trăng", "Một ngôi sao che Mặt Trời"], "c": 0, "g": 5},\r
    {"q": "Kim loại nào dẫn điện tốt, hay dùng làm dây điện?", "a": ["Đồng", "Gỗ", "Nhựa", "Thủy tinh"], "c": 0, "g": 5, "icon": "🔌"}\r
  ],\r
  "geo": [\r
    {"q": "Thủ đô của Việt Nam là:", "a": ["Hà Nội", "TP. Hồ Chí Minh", "Đà Nẵng", "Huế"], "c": 0, "g": 1, "icon": "🏛️"},\r
    {"q": "Biển của nước ta nằm ở phía nào?", "a": ["Phía Đông", "Phía Tây", "Phía Bắc", "Nước ta không có biển"], "c": 0, "g": 1, "icon": "🌊"},\r
    {"q": "Giữa quốc kỳ Việt Nam có hình gì?", "a": ["Ngôi sao vàng năm cánh", "Mặt trời", "Hoa sen", "Con rồng"], "c": 0, "g": 2, "icon": "🇻🇳"},\r
    {"q": "Việt Nam nằm ở châu lục nào?", "a": ["Châu Á", "Châu Âu", "Châu Phi", "Châu Mỹ"], "c": 0, "g": 2},\r
    {"q": "Đồng bằng lớn nhất miền Nam nước ta là:", "a": ["Đồng bằng sông Cửu Long", "Đồng bằng sông Hồng", "Đồng bằng duyên hải miền Trung", "Tây Nguyên"], "c": 0, "g": 3},\r
    {"q": "Vịnh Hạ Long thuộc tỉnh nào?", "a": ["Quảng Ninh", "Hải Phòng", "Thanh Hóa", "Nghệ An"], "c": 0, "g": 3, "icon": "⛵"},\r
    {"q": "Cố đô Huế thuộc miền nào của nước ta?", "a": ["Miền Trung", "Miền Bắc", "Miền Nam", "Tây Nguyên"], "c": 0, "g": 3},\r
    {"q": "Ngày Quốc khánh của nước ta là ngày nào?", "a": ["2 tháng 9", "30 tháng 4", "1 tháng 5", "19 tháng 8"], "c": 0, "g": 4},\r
    {"q": "Đỉnh núi cao nhất Việt Nam là:", "a": ["Phan-xi-păng", "Bà Đen", "Ngọc Linh", "Lang Biang"], "c": 0, "g": 4, "icon": "⛰️"},\r
    {"q": "Ai lãnh đạo khởi nghĩa Lam Sơn chống quân Minh?", "a": ["Lê Lợi", "Quang Trung", "Trần Hưng Đạo", "Ngô Quyền"], "c": 0, "g": 5},\r
    {"q": "Chiến thắng Bạch Đằng năm 938 do ai chỉ huy?", "a": ["Ngô Quyền", "Lý Thường Kiệt", "Lê Hoàn", "Đinh Bộ Lĩnh"], "c": 0, "g": 5}\r
  ],\r
  "custom": []\r
}\r
<\/script>\r
\r
<script>\r
(() => {\r
'use strict';\r
const $ = id => document.getElementById(id);\r
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));\r
const rand = (a, b) => a + Math.random() * (b - a);\r
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;\r
const pick = a => a[Math.floor(Math.random() * a.length)];\r
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };\r
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';\r
const DEBUG = /debug/.test(location.search);\r
\r
/* ============ Persistence ============ */\r
const KEY = 'phieu-thuyen-tri-thuc-v1'; let mem = null;\r
const loadS = () => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {} return mem ? JSON.parse(mem) : {}; };\r
const S = Object.assign({ grade: 3, wallet: 0, subject: 'mix', stats: {}, streak: { last: '', n: 0 }, sfx: true, voice: true, wrong: [], bank: null, best: 0 }, loadS());\r
const persist = () => { const s = JSON.stringify(S); try { localStorage.setItem(KEY, s); } catch (e) { mem = s; } };\r
\r
/* ============ Data ============ */\r
const SUBN = { math: 'Toán', viet: 'Tiếng Việt', eng: 'Tiếng Anh', sci: 'Khoa học', geo: 'Địa lí – Lịch sử', custom: 'Thầy cô ra đề', mix: 'Tổng hợp' };\r
const SUBJ_ICON = { math: '🔢', viet: '📖', eng: '🔤', sci: '🔬', geo: '🗺️', mix: '🌈', custom: '🧑‍🏫' };\r
const THEMES = {\r
  math: { bg: ['#1a0540', '#4a1080'], stars: '#ffb3ff', accent: '#ff7eb3' },\r
  viet: { bg: ['#062a1a', '#0d5a35'], stars: '#c4ffcc', accent: '#56ab2f' },\r
  eng: { bg: ['#3a1a05', '#8a4a10'], stars: '#ffe0b2', accent: '#f2994a' },\r
  sci: { bg: ['#050b2e', '#1a2a6a'], stars: '#c4e0ff', accent: '#4568dc' },\r
  geo: { bg: ['#2a1500', '#6a3a10'], stars: '#fff3c4', accent: '#e65c00' },\r
  mix: { bg: ['#200a40', '#4a1560'], stars: '#fbc2eb', accent: '#a18cd1' },\r
  custom: { bg: ['#002a20', '#005a40'], stars: '#a6ffe0', accent: '#00b09b' }\r
};\r
\r
function validateBank(b) {\r
  const er = []; if (!b || typeof b !== 'object' || Array.isArray(b)) return ['JSON gốc phải là object'];\r
  ['viet', 'eng', 'sci', 'geo', 'custom'].forEach(k => {\r
    if (b[k] === undefined) return; if (!Array.isArray(b[k])) { er.push(\`"\${k}" phải là mảng\`); return; }\r
    b[k].forEach((q, i) => {\r
      const p = \`\${k} #\${i + 1}\`; if (!q || typeof q.q !== 'string' || !q.q.trim()) er.push(\`\${p}: thiếu "q"\`);\r
      if (!Array.isArray(q.a) || q.a.length < 2 || q.a.length > 4 || q.a.some(x => typeof x !== 'string')) er.push(\`\${p}: "a" cần 2-4 đáp án\`);\r
      else if (!Number.isInteger(q.c) || q.c < 0 || q.c >= q.a.length) er.push(\`\${p}: "c" sai\`);\r
      if (q.g !== undefined && !(Number.isInteger(q.g) && q.g >= 1 && q.g <= 5)) er.push(\`\${p}: "g" phải 1-5\`);\r
    });\r
  });\r
  return er;\r
}\r
const BANK_DEF = JSON.parse($('bankDefault').textContent);\r
let bank = (S.bank && !validateBank(S.bank).length) ? S.bank : BANK_DEF;\r
\r
/* ============ Math generator ============ */\r
const mq = (q, a, c, e, icon) => ({ q, a, c, e: e || '', icon: icon || '', lang: 'vi-VN', subj: 'math' });\r
const dec = v => String(+v.toFixed(2)).replace('.', ',');\r
function opts(correct, spread, fmt = String, min = -1e9, step = 1) {\r
  const set = new Set([+correct.toFixed(2)]); let g = 0; while (set.size < 4 && g++ < 90) { const v = +(correct + ri(-spread, spread) * step).toFixed(2); if (v !== +correct.toFixed(2) && v >= min) set.add(v); }\r
  let k = 1; while (set.size < 4) { set.add(+(correct + k * step).toFixed(2)); k++; } const arr = shuffle([...set]); return { a: arr.map(fmt), c: arr.indexOf(+correct.toFixed(2)) };\r
}\r
const M = {\r
  addsub(max) { let a, b, r, plus = Math.random() < .5; if (plus) { a = ri(0, max - 1); b = ri(1, max - a); r = a + b; } else { a = ri(2, max); b = ri(1, a); r = a - b; } const o = opts(r, Math.max(3, Math.round(max / 12)), String, 0); return mq(\`\${a} \${plus ? '+' : '−'} \${b} = ?\`, o.a, o.c, \`\${a} \${plus ? '+' : '−'} \${b} = \${r}\`, '🧮'); },\r
  count() { const e = pick(['🍎', '⭐', '🐟', '🍓', '🐥']), a = ri(1, 5), b = ri(1, 5), o = opts(a + b, 3, String, 0); return mq(\`\${e.repeat(a)} + \${e.repeat(b)} = ?\`, o.a, o.c, \`\${a} + \${b} = \${a + b}\`); },\r
  next() { const n = ri(1, 19), after = Math.random() < .6, r = after ? n + 1 : n - 1, o = opts(r, 3, String, 0); return mq(\`Số liền \${after ? 'sau' : 'trước'} của \${n} là số nào?\`, o.a, o.c, \`Số liền \${after ? 'sau' : 'trước'} của \${n} là \${r}.\`, '🔢'); },\r
  cmp() { const s = new Set(); while (s.size < 4) s.add(ri(1, 50)); const arr = [...s], big = Math.random() < .5, r = big ? Math.max(...arr) : Math.min(...arr); return mq(\`Số nào \${big ? 'lớn nhất' : 'bé nhất'}?\`, arr.map(String), arr.indexOf(r), \`Số \${big ? 'lớn nhất' : 'bé nhất'} là \${r}.\`, '⚖️'); },\r
  times(list) { const a = pick(list), b = ri(2, 9), r = a * b, o = opts(r, 6, String, 0); return mq(\`\${a} × \${b} = ?\`, o.a, o.c, \`\${a} × \${b} = \${r}\`, '✖️'); },\r
  seq() { const s = ri(1, 20), d = pick([2, 3, 5, 10]), r = s + 4 * d, o = opts(r, 4, String, 0); return mq(\`\${s}, \${s + d}, \${s + 2 * d}, \${s + 3 * d}, … Số tiếp theo là?\`, o.a, o.c, \`Mỗi số hơn số trước \${d}, nên số tiếp theo là \${r}.\`, '🔁'); },\r
  missing() { const x = ri(2, 40), a = ri(2, 40), t = x + a, o = opts(x, 6, String, 0); return mq(\`? + \${a} = \${t}\`, o.a, o.c, \`\${t} − \${a} = \${x}\`, '❓'); },\r
  div() { const b = ri(2, 9), r = ri(2, 9), o = opts(r, 5, String, 1); return mq(\`\${b * r} ÷ \${b} = ?\`, o.a, o.c, \`\${b * r} ÷ \${b} = \${r}\`, '➗'); },\r
  per() { if (Math.random() < .5) { const a = ri(3, 12), o = opts(4 * a, 6, String, 1); return mq(\`Hình vuông có cạnh \${a} cm. Chu vi hình vuông là bao nhiêu cm?\`, o.a, o.c, \`Chu vi = \${a} × 4 = \${4 * a} cm.\`, '🟦'); } const a = ri(5, 14), b = ri(2, a - 1), o = opts(2 * (a + b), 6, String, 1); return mq(\`Hình chữ nhật dài \${a} cm, rộng \${b} cm. Chu vi là bao nhiêu cm?\`, o.a, o.c, \`Chu vi = (\${a} + \${b}) × 2 = \${2 * (a + b)} cm.\`, '▭'); },\r
  mul2() { const a = ri(11, 49), b = ri(2, 9), o = opts(a * b, 12, String, 1); return mq(\`\${a} × \${b} = ?\`, o.a, o.c, \`\${a} × \${b} = \${a * b}\`, '✖️'); },\r
  solve() { if (Math.random() < .5) { const x = ri(10, 80), k = ri(10, 60), o = opts(x, 8, String, 0); return mq(\`Tìm x: x + \${k} = \${x + k}\`, o.a, o.c, \`x = \${x + k} − \${k} = \${x}\`, '🔍'); } const x = ri(3, 15), k = ri(2, 9), o = opts(x, 4, String, 1); return mq(\`Tìm x: x × \${k} = \${x * k}\`, o.a, o.c, \`x = \${x * k} ÷ \${k} = \${x}\`, '🔍'); },\r
  area() { const a = ri(5, 15), b = ri(3, 9), o = opts(a * b, 10, String, 1); return mq(\`Hình chữ nhật dài \${a} cm, rộng \${b} cm. Diện tích là bao nhiêu cm²?\`, o.a, o.c, \`Diện tích = \${a} × \${b} = \${a * b} cm².\`, '📐'); },\r
  div2() { const b = ri(11, 19), r = ri(3, 9), o = opts(r, 4, String, 1); return mq(\`\${b * r} ÷ \${b} = ?\`, o.a, o.c, \`\${b * r} ÷ \${b} = \${r}\`, '➗'); },\r
  decAdd() { const x = ri(10, 99) / 10, y = ri(10, 99) / 10, r = x + y, o = opts(r, 5, dec, 0, .1); return mq(\`\${dec(x)} + \${dec(y)} = ?\`, o.a, o.c, \`\${dec(x)} + \${dec(y)} = \${dec(r)}\`, '🔟'); },\r
  decMul() { const x = ri(11, 59) / 10, k = ri(2, 9), r = x * k, o = opts(r, 5, dec, 0, .1); return mq(\`\${dec(x)} × \${k} = ?\`, o.a, o.c, \`\${dec(x)} × \${k} = \${dec(r)}\`, '🔟'); },\r
  pct() { const p = pick([10, 20, 25, 50]), b = pick([40, 60, 80, 100, 120, 200]), r = p * b / 100, o = opts(r, 6, String, 1); return mq(\`\${p}% của \${b} là bao nhiêu?\`, o.a, o.c, \`\${b} × \${p} ÷ 100 = \${r}\`, '％'); },\r
  frac() { const d = pick([2, 3, 4, 5]), n = ri(1, d - 1), m = d * ri(2, 8), r = n * m / d, o = opts(r, 5, String, 1); return mq(\`\${n}/\${d} của \${m} là bao nhiêu?\`, o.a, o.c, \`\${m} ÷ \${d} × \${n} = \${r}\`, '🍕'); },\r
  avg() { const a = ri(5, 30), b = ri(5, 30); let c = ri(5, 30); c += (3 - (a + b + c) % 3) % 3; const r = (a + b + c) / 3, o = opts(r, 4, String, 1); return mq(\`Trung bình cộng của \${a}, \${b} và \${c} là bao nhiêu?\`, o.a, o.c, \`(\${a} + \${b} + \${c}) ÷ 3 = \${r}\`, '📊'); }\r
};\r
function genMath(g) {\r
  const lv = (Math.random() < .25 && g > 1) ? g - 1 : g;\r
  const T = { 1: [() => M.addsub(10), () => M.addsub(20), M.count, M.next, M.cmp], 2: [() => M.addsub(100), () => M.times([2, 3, 4, 5]), M.seq, M.missing],\r
    3: [() => M.times([2, 3, 4, 5, 6, 7, 8, 9]), M.div, () => M.addsub(1000), M.per], 4: [M.mul2, M.solve, M.area, () => M.addsub(10000), M.div2], 5: [M.decAdd, M.pct, M.frac, M.avg, M.decMul] };\r
  return pick(T[lv])();\r
}\r
\r
function pickQuestion() {\r
  let subj = S.subject;\r
  if (subj === 'mix') subj = pick(['math', 'math', 'viet', 'eng', 'sci', 'geo'].concat((bank.custom || []).length ? ['custom'] : []));\r
  if (subj === 'math') return genMath(S.grade);\r
  const all = bank[subj] || [], lo = Math.max(1, S.grade - 2);\r
  let pool = all.filter(q => (q.g || 1) <= S.grade && (q.g || 1) >= lo);\r
  if (!pool.length) pool = all.filter(q => (q.g || 1) <= S.grade);\r
  if (!pool.length) pool = all;\r
  if (!pool.length) return genMath(S.grade);\r
  const q = pick(pool);\r
  const idx = shuffle(q.a.map((_, i) => i));\r
  return { q: q.q, a: idx.map(i => q.a[i]), c: idx.indexOf(q.c), e: q.e || '', icon: q.icon || '', lang: q.lang || 'vi-VN', subj };\r
}\r
\r
/* ============ Audio ============ */\r
let ac = null;\r
const audio = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); };\r
function tone(f, d = .15, v = .1, type = 'sine', delay = 0, slide = 0) {\r
  if (!ac || !S.sfx) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);\r
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);\r
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .05);\r
}\r
const sfx = {\r
  shoot: () => tone(880, .08, .05, 'square', 0, -300),\r
  hit: () => tone(220, .1, .07, 'sawtooth', 0, -80),\r
  explode: () => { tone(140, .3, .12, 'sawtooth', 0, -80); tone(80, .4, .1, 'square', .04); },\r
  bigBoom: () => { tone(90, .6, .18, 'sawtooth', 0, -50); tone(60, .7, .15, 'square', .05); },\r
  hurt: () => { tone(200, .35, .14, 'sawtooth', 0, -120); },\r
  powerup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, .1, 'triangle', i * .06)),\r
  ok: () => [659, 784, 1046, 1318].forEach((f, i) => tone(f, .22, .11, 'triangle', i * .08)),\r
  bad: () => { tone(260, .25, .11, 'sawtooth', 0, -90); tone(180, .3, .1, 'sawtooth', .15, -80); },\r
  tap: () => tone(680, .07, .06, 'triangle'),\r
  start: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, .3, .11, 'triangle', i * .09)),\r
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .5, .12, 'sawtooth', i * .22))\r
};\r
function speak(t, lang) { if (!S.voice || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = lang || 'vi-VN'; u.rate = .92; speechSynthesis.speak(u); } catch (e) {} }\r
\r
/* ============ Canvas ============ */\r
const cv = $('c'), ctx = cv.getContext('2d', { alpha: false });\r
let W = 0, H = 0, DPR = 1, U = 1, skyGrad = null, gradTh = null;\r
function resize() {\r
  DPR = Math.min(window.devicePixelRatio || 1, 1.5);\r
  W = window.innerWidth; H = window.innerHeight;\r
  cv.width = W * DPR; cv.height = H * DPR;\r
  cv.style.width = W + 'px'; cv.style.height = H + 'px';\r
  U = Math.min(H / 640, W / 480);\r
  skyGrad = null; gradTh = null;\r
}\r
window.addEventListener('resize', resize); resize();\r
\r
/* ============ Emoji sprite cache ============ */\r
const emojiCache = new Map();\r
const EMO_BASE = 64, EMO_PAD = 12, EMO_TOTAL = EMO_BASE + EMO_PAD * 2;\r
function getSprite(e) {\r
  let spr = emojiCache.get(e);\r
  if (spr) return spr;\r
  const ss = 2;\r
  const c = document.createElement('canvas');\r
  c.width = c.height = EMO_TOTAL * ss;\r
  const g = c.getContext('2d');\r
  g.scale(ss, ss);\r
  g.font = EMO_BASE + 'px ' + EMO;\r
  g.textAlign = 'center';\r
  g.textBaseline = 'middle';\r
  g.fillText(e, EMO_TOTAL / 2, EMO_TOTAL / 2);\r
  spr = { canvas: c, total: EMO_TOTAL, base: EMO_BASE };\r
  emojiCache.set(e, spr);\r
  return spr;\r
}\r
function emoji(e, x, y, size, o) {\r
  const spr = getSprite(e);\r
  const w = spr.total * (size / spr.base);\r
  const needT = o && (o.rot || o.sx || o.sy);\r
  const alpha = (o && o.a !== undefined) ? o.a : 1;\r
  if (needT) {\r
    ctx.save();\r
    if (alpha !== 1) ctx.globalAlpha = alpha;\r
    ctx.translate(x, y);\r
    if (o.rot) ctx.rotate(o.rot);\r
    if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);\r
    ctx.drawImage(spr.canvas, -w / 2, -w / 2, w, w);\r
    ctx.restore();\r
  } else if (alpha !== 1) {\r
    const old = ctx.globalAlpha; ctx.globalAlpha = alpha;\r
    ctx.drawImage(spr.canvas, x - w / 2, y - w / 2, w, w);\r
    ctx.globalAlpha = old;\r
  } else {\r
    ctx.drawImage(spr.canvas, x - w / 2, y - w / 2, w, w);\r
  }\r
}\r
['🛸','👾','☄️','🪨','👽','🐙','🤖','🎯','❓','🛡️','💎','⭐','💥','🚀','💫','🌟','❤️','🖤','✨'].forEach(getSprite);\r
\r
/* ============ GAME STATE ============ */\r
const GS = {\r
  ship: null, bullets: [], enemies: [], eBullets: [], parts: [], floats: [], gems: [],\r
  score: 0, level: 1, kills: 0, asked: 0, correct: 0,\r
  spawnTimer: 0, spawnRate: 1.4, paused: false, over: false,\r
  starTimer: 0, stars: [], shake: 0, T: 0, message: '', msgT: 0,\r
  hp: 3, maxHp: 3, shield: 0, invuln: 0, qEnemyTimer: 0\r
};\r
const keys = { left: false, right: false };\r
\r
function say(t) { const e = $('say'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }\r
function tip(t, ms = 5000) { const e = $('tip'); e.textContent = t; e.classList.add('show'); clearTimeout(tip.t); tip.t = setTimeout(() => e.classList.remove('show'), ms); }\r
function burst(x, y, cols, n = 10, spd = 250) {\r
  if (GS.parts.length > 200) return;\r
  for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(.3, 1) * spd; GS.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.4, .9), max: .9, r: rand(2, 5), c: pick(cols) }); }\r
}\r
function float(x, y, t, life = 1) { if (GS.floats.length < 30) GS.floats.push({ x, y, t, life, max: life }); }\r
\r
/* ============ INIT LEVEL ============ */\r
function initStars() {\r
  GS.stars = [];\r
  for (let i = 0; i < 120; i++) GS.stars.push({ x: rand(0, W), y: rand(0, H), s: rand(.5, 2.2), sp: rand(15, 90), a: rand(.2, 1) });\r
}\r
function newGame() {\r
  const cx = W / 2, cy = H - 90 * U;\r
  GS.ship = { x: cx, y: cy, vx: 0, cooldown: 0, targetX: cx, thruster: 0 };\r
  GS.bullets = []; GS.enemies = []; GS.eBullets = []; GS.parts = []; GS.floats = []; GS.gems = [];\r
  GS.score = 0; GS.level = 1; GS.kills = 0; GS.asked = 0; GS.correct = 0;\r
  GS.spawnTimer = .8; GS.spawnRate = 1.4; GS.paused = false; GS.over = false;\r
  GS.shake = 0; GS.T = 0; GS.hp = 3; GS.maxHp = 3; GS.shield = 0; GS.invuln = 0; GS.qEnemyTimer = 8;\r
  initStars();\r
}\r
\r
/* ============ SPAWN ENEMIES ============ */\r
function spawnEnemy() {\r
  const lvl = GS.level;\r
  const x = rand(50 * U, W - 50 * U);\r
  const y = -40;\r
  const r = Math.random();\r
  let type;\r
  if (GS.qEnemyTimer <= 0) { type = 'question'; GS.qEnemyTimer = 12 + Math.random() * 8; }\r
  else if (r < .55) type = 'basic';\r
  else if (r < .75) type = 'tough';\r
  else if (r < .88) type = 'meteor';\r
  else type = 'shooter';\r
\r
  const conf = {\r
    basic:    { emo: '👾', hp: 1, vy: 70 + lvl * 12, pts: 10, size: 42 },\r
    tough:    { emo: '🐙', hp: 2 + Math.floor(lvl / 3), vy: 55 + lvl * 8, pts: 25, size: 52 },\r
    meteor:   { emo: '☄️', hp: 1, vy: 110 + lvl * 15, pts: 15, size: 40 },\r
    shooter:  { emo: '🛸', hp: 1, vy: 60 + lvl * 8, pts: 30, size: 46, shootTimer: rand(.8, 1.6) },\r
    question: { emo: '🎯', hp: 1, vy: 40, pts: 100, size: 56, isQ: true }\r
  }[type];\r
\r
  GS.enemies.push({\r
    x, y, type, ...conf, hp: conf.hp, maxHp: conf.hp,\r
    hitFlash: 0, wobble: rand(0, 6), wobbleSpd: rand(1, 2.5) * (Math.random() < .5 ? 1 : -1),\r
    shootTimer: conf.shootTimer || 0\r
  });\r
}\r
\r
/* ============ QUESTION HANDLING ============ */\r
let QA = null;\r
function closeModal() { $('qm').classList.remove('show'); try { speechSynthesis.cancel(); } catch (er) {} }\r
function ask(cb) {\r
  const q = pickQuestion(); GS.paused = true; GS.asked++;\r
  QA = { q, cb, done: false, fin: false, hinted: false };\r
  $('qChip').textContent = \`\${SUBN[q.subj] || ''} · Lớp \${S.grade}\`;\r
  $('qHero').textContent = '🚀'; $('qHero').className = 'qhero';\r
  $('qText').textContent = q.q; $('qIcon').textContent = q.icon || '';\r
  $('qIcon').style.display = q.icon ? '' : 'none';\r
  $('qFb').textContent = ''; $('qFb').className = 'qfb';\r
  $('qHint').disabled = false; $('qHint').textContent = '💡 Gợi ý (3⭐)';\r
  $('qSpeak').style.display = ('speechSynthesis' in window) ? '' : 'none';\r
  const box = $('qAns'); box.innerHTML = '';\r
  q.a.forEach((t, i) => {\r
    const b = document.createElement('button'); b.className = 'qa'; b.dataset.i = i;\r
    b.innerHTML = \`<i>\${['A','B','C','D'][i]}</i><span></span>\`; b.lastChild.textContent = t;\r
    box.appendChild(b);\r
  });\r
  $('qm').classList.add('show'); if (S.voice) speak(q.q, q.lang);\r
}\r
$('qAns').addEventListener('click', e => {\r
  const b = e.target.closest('.qa'); if (!b || !QA || QA.done) return;\r
  audio(); QA.done = true;\r
  const i = +b.dataset.i, ok = i === QA.q.c, q = QA.q;\r
  const st = S.stats[q.subj] || (S.stats[q.subj] = { a: 0, c: 0 }); st.a++; if (ok) st.c++;\r
  document.querySelectorAll('.qa').forEach(x => { x.classList.add('lock'); if (+x.dataset.i === q.c) x.classList.add('ok'); });\r
  const fb = $('qFb'), hero = $('qHero');\r
  if (ok) {\r
    GS.correct++; b.classList.add('ok'); sfx.ok();\r
    hero.className = 'qhero cheer'; fb.className = 'qfb ok';\r
    fb.textContent = pick(['Chính xác! 🎉', 'Tuyệt vời! ⭐', 'Giỏi quá! 👏', 'Đúng rồi! 🌟']) + (q.e ? ' ' + q.e : '');\r
    persist();\r
    setTimeout(() => { if (!QA || QA.fin) return; QA.fin = true; closeModal(); const cb = QA.cb; QA = null; cb(true); }, DEBUG ? 20 : 1250);\r
  } else {\r
    b.classList.add('bad'); sfx.bad(); hero.className = 'qhero sad'; fb.className = 'qfb bad';\r
    fb.textContent = \`Chưa đúng. Đáp án là: \${q.a[q.c]}.\` + (q.e ? ' ' + q.e : '');\r
    S.wrong.unshift({ q: q.q, a: q.a[q.c], s: q.subj }); S.wrong = S.wrong.slice(0, 30); persist();\r
    setTimeout(() => { if (!QA || QA.fin) return; QA.fin = true; closeModal(); const cb = QA.cb; QA = null; cb(false); }, DEBUG ? 20 : 1500);\r
  }\r
});\r
$('qSpeak').onclick = () => { audio(); if (QA) { const was = S.voice; S.voice = true; speak(QA.q.q + '. ' + QA.q.a.map((t, i) => ['A','B','C','D'][i] + ', ' + t).join('. '), QA.q.lang); S.voice = was; } };\r
$('qHint').onclick = () => {\r
  if (!QA || QA.done || QA.hinted) return; audio();\r
  if (S.wallet < 3) { sfx.bad(); $('qHint').textContent = 'Chưa đủ ⭐'; return; }\r
  S.wallet -= 3; persist(); QA.hinted = true; $('qHint').disabled = true; sfx.powerup();\r
  const wrong = shuffle(QA.q.a.map((_, i) => i).filter(i => i !== QA.q.c)).slice(0, Math.min(2, QA.q.a.length - 2));\r
  document.querySelectorAll('.qa').forEach(x => { if (wrong.includes(+x.dataset.i)) x.classList.add('out'); });\r
  updateHud();\r
};\r
\r
/* ============ UPDATE ============ */\r
function update(dt) {\r
  GS.T += dt;\r
  if (GS.shake > 0) GS.shake = Math.max(0, GS.shake - dt * 30);\r
\r
  // Update particles (in-place)\r
  let pn = 0;\r
  for (let i = 0; i < GS.parts.length; i++) {\r
    const p = GS.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;\r
    if (p.life > 0) GS.parts[pn++] = p;\r
  }\r
  GS.parts.length = pn;\r
\r
  let fn = 0;\r
  for (let i = 0; i < GS.floats.length; i++) {\r
    const f = GS.floats[i]; f.y -= 50 * dt; f.life -= dt;\r
    if (f.life > 0) GS.floats[fn++] = f;\r
  }\r
  GS.floats.length = fn;\r
\r
  // Stars scroll\r
  for (let i = 0; i < GS.stars.length; i++) {\r
    const s = GS.stars[i];\r
    s.y += s.sp * dt * (1 + GS.level * 0.1);\r
    if (s.y > H) { s.y = -4; s.x = rand(0, W); }\r
  }\r
\r
  if (GS.paused || GS.over || !GS.ship) return;\r
  const ship = GS.ship;\r
\r
  // Timers\r
  if (GS.invuln > 0) GS.invuln -= dt;\r
  if (GS.shield > 0) GS.shield -= dt;\r
  GS.qEnemyTimer -= dt;\r
  GS.spawnTimer -= dt;\r
  GS.spawnRate = Math.max(0.45, 1.4 - GS.level * 0.06);\r
\r
  // Ship movement\r
  const ACCEL = 2400 * U, MAXV = 400 * U;\r
  if (keys.left) ship.vx -= ACCEL * dt;\r
  if (keys.right) ship.vx += ACCEL * dt;\r
  ship.vx *= Math.pow(.001, dt); // friction\r
  ship.vx = clamp(ship.vx, -MAXV, MAXV);\r
  ship.x += ship.vx * dt;\r
  if (ship.x < 40 * U) { ship.x = 40 * U; ship.vx = 0; }\r
  if (ship.x > W - 40 * U) { ship.x = W - 40 * U; ship.vx = 0; }\r
\r
  // Auto-fire\r
  ship.cooldown -= dt;\r
  if (ship.cooldown <= 0) {\r
    GS.bullets.push({ x: ship.x, y: ship.y - 26 * U, vy: -950 * U });\r
    if (GS.level >= 4 && Math.random() < .5) {\r
      GS.bullets.push({ x: ship.x - 12 * U, y: ship.y - 18 * U, vy: -950 * U });\r
      GS.bullets.push({ x: ship.x + 12 * U, y: ship.y - 18 * U, vy: -950 * U });\r
    }\r
    ship.cooldown = Math.max(0.10, 0.20 - GS.level * 0.008);\r
    sfx.shoot();\r
    ship.thruster = .3;\r
  }\r
  if (ship.thruster > 0) ship.thruster -= dt;\r
\r
  // Spawn enemies\r
  if (GS.spawnTimer <= 0 && !GS.paused) {\r
    spawnEnemy();\r
    GS.spawnTimer = GS.spawnRate * rand(.8, 1.2);\r
  }\r
\r
  // Update bullets\r
  let bn = 0;\r
  for (let i = 0; i < GS.bullets.length; i++) {\r
    const b = GS.bullets[i]; b.y += b.vy * dt;\r
    if (b.y > -20) GS.bullets[bn++] = b;\r
  }\r
  GS.bullets.length = bn;\r
\r
  // Update enemies\r
  for (let i = GS.enemies.length - 1; i >= 0; i--) {\r
    const e = GS.enemies[i];\r
    e.wobble += dt * e.wobbleSpd;\r
    e.x += Math.sin(e.wobble) * 60 * U * dt;\r
    e.y += e.vy * dt;\r
    if (e.hitFlash > 0) e.hitFlash -= dt;\r
    if (e.shootTimer !== undefined && e.shootTimer > 0) {\r
      e.shootTimer -= dt;\r
      if (e.shootTimer <= 0 && e.y > 30) {\r
        // Shoot down toward ship\r
        const dx = ship.x - e.x, dy = ship.y - e.y, d = Math.hypot(dx, dy);\r
        GS.eBullets.push({ x: e.x, y: e.y + 20, vx: dx / d * 220 * U, vy: dy / d * 220 * U });\r
        e.shootTimer = rand(1.2, 2.2);\r
      }\r
    }\r
    // Collide with bullets\r
    let hit = false;\r
    for (let j = GS.bullets.length - 1; j >= 0; j--) {\r
      const b = GS.bullets[j];\r
      if (Math.abs(b.x - e.x) < e.size * .45 * U && Math.abs(b.y - e.y) < e.size * .45 * U) {\r
        GS.bullets.splice(j, 1);\r
        e.hp--; e.hitFlash = .15;\r
        if (e.hp <= 0) {\r
          if (e.isQ) {\r
            // Question enemy — ask question\r
            GS.enemies.splice(i, 1);\r
            hit = true;\r
            burst(e.x, e.y, ['#ffd43b', '#00f5ff', '#fff'], 20, 350);\r
            ask(ok => {\r
              GS.paused = false;\r
              if (ok) {\r
                GS.score += 100; float(e.x, e.y, '+100', 1.4);\r
                sfx.powerup(); burst(e.x, e.y, ['#00f5ff', '#ffd43b', '#fff'], 30, 400);\r
                GS.shield = 5; say('🛡️ Khiên 5 giây!');\r
              } else {\r
                damageShip();\r
                say('Trả lời sai! 💔');\r
              }\r
              updateHud();\r
            });\r
            return;\r
          }\r
          // Normal enemy\r
          sfx.explode();\r
          burst(e.x, e.y, ['#ffd43b', '#ff6b6b', '#fff'], 12, 300);\r
          GS.score += e.pts; GS.kills++;\r
          float(e.x, e.y, '+' + e.pts, .8);\r
          if (e.type === 'meteor' && Math.random() < .5) {\r
            for (let k = 0; k < 2; k++) {\r
              GS.enemies.push({\r
                x: e.x + rand(-30, 30), y: e.y, type: 'meteor', emo: '🪨', hp: 1, maxHp: 1,\r
                vy: 130 + GS.level * 12, pts: 5, size: 28, hitFlash: 0,\r
                wobble: rand(0, 6), wobbleSpd: rand(1, 3) * (Math.random() < .5 ? 1 : -1)\r
              });\r
            }\r
          }\r
          if (Math.random() < .08) GS.gems.push({ x: e.x, y: e.y, vy: 80 * U, type: 'heart' });\r
          else if (Math.random() < .15) GS.gems.push({ x: e.x, y: e.y, vy: 80 * U, type: 'star' });\r
          GS.enemies.splice(i, 1);\r
          hit = true;\r
          updateHud();\r
          break;\r
        }\r
      }\r
    }\r
    if (hit) continue;\r
    // Collide with ship\r
    if (!GS.over && GS.invuln <= 0 && Math.abs(e.x - ship.x) < (e.size * .5 + 24) * U && Math.abs(e.y - ship.y) < (e.size * .5 + 30) * U) {\r
      if (e.isQ) {\r
        GS.enemies.splice(i, 1);\r
        ask(ok => {\r
          GS.paused = false;\r
          if (ok) { GS.score += 100; sfx.powerup(); GS.shield = 5; say('🛡️ Khiên 5 giây!'); }\r
          else { damageShip(); say('Trả lời sai! 💔'); }\r
          updateHud();\r
        });\r
        return;\r
      }\r
      sfx.explode();\r
      burst(e.x, e.y, ['#ff6b6b', '#ffd43b', '#fff'], 12, 300);\r
      GS.enemies.splice(i, 1);\r
      damageShip();\r
      continue;\r
    }\r
    // Off screen (missed)\r
    if (e.y > H + 50) {\r
      if (!e.isQ) damageShip();\r
      GS.enemies.splice(i, 1);\r
    }\r
  }\r
\r
  // Update enemy bullets\r
  let en = 0;\r
  for (let i = 0; i < GS.eBullets.length; i++) {\r
    const b = GS.eBullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;\r
    if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) continue;\r
    if (!GS.over && GS.invuln <= 0 && Math.abs(b.x - ship.x) < 22 * U && Math.abs(b.y - ship.y) < 26 * U) {\r
      damageShip(); sfx.explode(); burst(b.x, b.y, ['#ff6b6b', '#fff'], 8);\r
      continue;\r
    }\r
    GS.eBullets[en++] = b;\r
  }\r
  GS.eBullets.length = en;\r
\r
  // Gems\r
  for (let i = GS.gems.length - 1; i >= 0; i--) {\r
    const g = GS.gems[i]; g.y += g.vy * dt;\r
    if (Math.abs(g.x - ship.x) < 40 * U && Math.abs(g.y - ship.y) < 40 * U) {\r
      if (g.type === 'heart') { if (GS.hp < GS.maxHp) { GS.hp++; say('❤️ +1 máu!'); } else GS.score += 50; }\r
      else { GS.score += 25; float(g.x, g.y, '+25', .8); }\r
      sfx.powerup(); burst(g.x, g.y, ['#ffd43b', '#fff'], 8);\r
      GS.gems.splice(i, 1); updateHud(); continue;\r
    }\r
    if (g.y > H + 50) GS.gems.splice(i, 1);\r
  }\r
\r
  // Level up\r
  const newLvl = 1 + Math.floor(GS.score / 500);\r
  if (newLvl > GS.level) { GS.level = newLvl; say(\`🚀 Cấp \${GS.level}!\`); sfx.start(); updateHud(); }\r
}\r
function damageShip() {\r
  if (GS.invuln > 0 || GS.over) return;\r
  if (GS.shield > 0) { GS.shield = 0; say('🛡️ Khiên vỡ!'); sfx.hit(); burst(GS.ship.x, GS.ship.y, ['#00f5ff', '#fff'], 20); return; }\r
  GS.hp--; GS.invuln = 1.5; sfx.hurt(); GS.shake = 12;\r
  burst(GS.ship.x, GS.ship.y, ['#ff6b6b', '#fff', '#ffd43b'], 20, 300);\r
  updateHud();\r
  if (GS.hp <= 0) gameOver();\r
}\r
function gameOver() {\r
  GS.over = true; GS.paused = true;\r
  $('controls').classList.remove('on');\r
  sfx.lose(); say('Hết máu! 💔');\r
  S.wallet += Math.floor(GS.score / 5); persist();\r
  if (GS.score > (S.best || 0)) { S.best = GS.score; persist(); }\r
  setTimeout(() => {\r
    $('hud').classList.remove('on');\r
    $('rTitle').textContent = 'Hạ cánh an toàn!';\r
    $('rScore').textContent = GS.score;\r
    $('rLvl').textContent = GS.level;\r
    $('rKills').textContent = GS.kills;\r
    $('rAcc').textContent = Math.round((GS.asked ? GS.correct / GS.asked : 1) * 100) + '%';\r
    $('result').classList.add('show');\r
  }, 1000);\r
}\r
\r
/* ============ DRAW ============ */\r
function ensureSky() {\r
  const th = THEMES[S.subject] || THEMES.mix;\r
  if (gradTh === th && skyGrad) return;\r
  gradTh = th;\r
  skyGrad = ctx.createLinearGradient(0, 0, 0, H);\r
  skyGrad.addColorStop(0, th.bg[0]);\r
  skyGrad.addColorStop(1, th.bg[1]);\r
}\r
function drawShip() {\r
  const ship = GS.ship;\r
  if (!ship) return;\r
  const x = ship.x, y = ship.y;\r
  // Shadow\r
  ctx.fillStyle = 'rgba(0,0,0,.35)';\r
  ctx.beginPath(); ctx.ellipse(x, y + 34 * U, 26 * U, 5 * U, 0, 0, 6.283); ctx.fill();\r
  // Invuln blink\r
  if (GS.invuln > 0 && Math.floor(GS.T * 16) % 2 === 0) return;\r
  // Thruster\r
  const thrust = ship.thruster > 0 ? 1.5 : 1;\r
  const flame = (14 + Math.random() * 12) * U * thrust;\r
  ctx.fillStyle = '#ffa500';\r
  ctx.beginPath();\r
  ctx.moveTo(x - 7 * U, y + 20 * U);\r
  ctx.lineTo(x, y + 20 * U + flame);\r
  ctx.lineTo(x + 7 * U, y + 20 * U);\r
  ctx.closePath(); ctx.fill();\r
  ctx.fillStyle = '#ffd43b';\r
  ctx.beginPath();\r
  ctx.moveTo(x - 4 * U, y + 20 * U);\r
  ctx.lineTo(x, y + 20 * U + flame * .6);\r
  ctx.lineTo(x + 4 * U, y + 20 * U);\r
  ctx.closePath(); ctx.fill();\r
  // Ship body\r
  const grad = ctx.createLinearGradient(x, y - 30 * U, x, y + 20 * U);\r
  grad.addColorStop(0, '#00f5ff');\r
  grad.addColorStop(1, '#1864ab');\r
  ctx.fillStyle = grad;\r
  ctx.beginPath();\r
  ctx.moveTo(x, y - 30 * U);\r
  ctx.lineTo(x - 20 * U, y + 14 * U);\r
  ctx.lineTo(x - 10 * U, y + 20 * U);\r
  ctx.lineTo(x + 10 * U, y + 20 * U);\r
  ctx.lineTo(x + 20 * U, y + 14 * U);\r
  ctx.closePath(); ctx.fill();\r
  // Cockpit\r
  ctx.fillStyle = '#e7f5ff';\r
  ctx.beginPath(); ctx.ellipse(x, y - 6 * U, 6 * U, 9 * U, 0, 0, 6.283); ctx.fill();\r
  ctx.fillStyle = 'rgba(0,245,255,.8)';\r
  ctx.beginPath(); ctx.ellipse(x - 1, y - 8 * U, 3 * U, 4 * U, 0, 0, 6.283); ctx.fill();\r
  // Shield\r
  if (GS.shield > 0) {\r
    const a = .35 + Math.sin(GS.T * 10) * .15;\r
    ctx.strokeStyle = \`rgba(0,245,255,\${a + .3})\`;\r
    ctx.lineWidth = 3 * U;\r
    ctx.beginPath(); ctx.arc(x, y, 42 * U, 0, 6.283); ctx.stroke();\r
    ctx.fillStyle = \`rgba(0,245,255,\${a * .3})\`;\r
    ctx.fill();\r
  }\r
}\r
function drawEnemies() {\r
  for (let i = 0; i < GS.enemies.length; i++) {\r
    const e = GS.enemies[i];\r
    const size = e.size * U;\r
    // Shadow\r
    ctx.fillStyle = 'rgba(0,0,0,.2)';\r
    ctx.beginPath(); ctx.ellipse(e.x, e.y + size * .5, size * .35, 4 * U, 0, 0, 6.283); ctx.fill();\r
    // Glow for question enemy\r
    if (e.isQ) {\r
      const a = .3 + Math.sin(GS.T * 6) * .2;\r
      ctx.fillStyle = \`rgba(255,212,59,\${a * .4})\`;\r
      ctx.beginPath(); ctx.arc(e.x, e.y, size * .7, 0, 6.283); ctx.fill();\r
    }\r
    // Hit flash\r
    if (e.hitFlash > 0) {\r
      ctx.globalAlpha = .5;\r
    }\r
    emoji(e.emo, e.x, e.y, size * 1.6);\r
    ctx.globalAlpha = 1;\r
    // HP bar for tough enemies\r
    if (e.maxHp > 1) {\r
      const bw = size * 1.1, bh = 4 * U;\r
      ctx.fillStyle = 'rgba(0,0,0,.5)';\r
      ctx.fillRect(e.x - bw / 2, e.y - size * .9, bw, bh);\r
      ctx.fillStyle = '#ff6b6b';\r
      ctx.fillRect(e.x - bw / 2, e.y - size * .9, bw * (e.hp / e.maxHp), bh);\r
    }\r
    // Question badge\r
    if (e.isQ) {\r
      emoji('❓', e.x + size * .55, e.y - size * .55, size * .6);\r
    }\r
  }\r
}\r
function drawGems() {\r
  for (let i = 0; i < GS.gems.length; i++) {\r
    const g = GS.gems[i];\r
    const s = (28 + Math.sin(GS.T * 6 + i) * 3) * U;\r
    if (g.type === 'heart') emoji('❤️', g.x, g.y, s);\r
    else emoji('⭐', g.x, g.y, s);\r
  }\r
}\r
function drawParticles() {\r
  for (let i = 0; i < GS.parts.length; i++) {\r
    const p = GS.parts[i];\r
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);\r
    ctx.fillStyle = p.c;\r
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * U, 0, 6.283); ctx.fill();\r
  }\r
  ctx.globalAlpha = 1;\r
}\r
function drawFloats() {\r
  if (!GS.floats.length) return;\r
  ctx.font = \`800 \${22 * U}px "Baloo 2",\${EMO}\`;\r
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';\r
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)';\r
  for (let i = 0; i < GS.floats.length; i++) {\r
    const f = GS.floats[i];\r
    ctx.globalAlpha = clamp(f.life * 1.6, 0, 1);\r
    ctx.strokeText(f.t, f.x, f.y);\r
    ctx.fillStyle = '#00f5ff'; ctx.fillText(f.t, f.x, f.y);\r
  }\r
  ctx.globalAlpha = 1;\r
}\r
function drawStars() {\r
  for (let i = 0; i < GS.stars.length; i++) {\r
    const s = GS.stars[i];\r
    ctx.globalAlpha = s.a;\r
    ctx.fillStyle = '#fff';\r
    ctx.fillRect(s.x, s.y, s.s, s.s);\r
  }\r
  ctx.globalAlpha = 1;\r
}\r
function drawBullets() {\r
  for (let i = 0; i < GS.bullets.length; i++) {\r
    const b = GS.bullets[i];\r
    ctx.fillStyle = '#00f5ff';\r
    ctx.shadowColor = '#00f5ff';\r
    ctx.shadowBlur = 8;\r
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 3 * U, 10 * U, 0, 0, 6.283); ctx.fill();\r
    ctx.shadowBlur = 0;\r
  }\r
  for (let i = 0; i < GS.eBullets.length; i++) {\r
    const b = GS.eBullets[i];\r
    ctx.fillStyle = '#ff6b6b';\r
    ctx.shadowColor = '#ff6b6b';\r
    ctx.shadowBlur = 8;\r
    ctx.beginPath(); ctx.arc(b.x, b.y, 6 * U, 0, 6.283); ctx.fill();\r
    ctx.shadowBlur = 0;\r
  }\r
}\r
function draw() {\r
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);\r
  if (!GS.ship) { ctx.fillStyle = '#05061a'; ctx.fillRect(0, 0, W, H); return; }\r
  ctx.save();\r
  if (GS.shake > .3) ctx.translate(rand(-GS.shake, GS.shake), rand(-GS.shake, GS.shake));\r
  ensureSky();\r
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, H);\r
  drawStars();\r
  drawGems();\r
  drawEnemies();\r
  drawBullets();\r
  drawShip();\r
  drawParticles();\r
  drawFloats();\r
  ctx.restore();\r
}\r
\r
/* ============ HUD ============ */\r
function updateHud() {\r
  $('hearts').textContent = GS.hp > 5 ? '❤️×' + GS.hp : '❤️'.repeat(Math.max(0, GS.hp)) + '🖤'.repeat(Math.max(0, GS.maxHp - GS.hp));\r
  $('scoreN').textContent = GS.score;\r
  $('lvlN').textContent = GS.level;\r
}\r
\r
/* ============ CONTROLS ============ */\r
function bindHold(id, key) {\r
  const el = $(id);\r
  const on = e => { e.preventDefault(); e.stopPropagation(); if (!ac) audio(); el.classList.add('press'); keys[key] = true;\r
    if (el.setPointerCapture && e.pointerId !== undefined) { try { el.setPointerCapture(e.pointerId); } catch (er) {} } };\r
  const off = e => { if (e) e.preventDefault(); el.classList.remove('press'); keys[key] = false; };\r
  el.addEventListener('pointerdown', on);\r
  el.addEventListener('pointerup', off);\r
  el.addEventListener('pointercancel', off);\r
  el.addEventListener('pointerleave', off);\r
  el.addEventListener('contextmenu', e => e.preventDefault());\r
  el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });\r
}\r
bindHold('btnL', 'left'); bindHold('btnR', 'right');\r
document.addEventListener('keydown', e => {\r
  if (e.repeat) return;\r
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;\r
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;\r
});\r
document.addEventListener('keyup', e => {\r
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;\r
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;\r
});\r
\r
/* ============ START / STOP ============ */\r
function startGame() {\r
  newGame();\r
  ['home', 'report', 'result', 'pause', 'editor'].forEach(s => $(s).classList.remove('show'));\r
  $('hud').classList.add('on');\r
  $('controls').classList.add('on');\r
  updateHud();\r
  say('🚀 Phóng!');\r
  sfx.start();\r
  tip('Né UFO, thiên thạch! Bắn 🎯 để mở câu hỏi. Trả lời đúng = khiên 5s!', 7000);\r
}\r
function stopGame() {\r
  $('hud').classList.remove('on');\r
  $('controls').classList.remove('on');\r
  GS.ship = null; GS.paused = false;\r
}\r
\r
/* ============ MENUS ============ */\r
function renderHome() {\r
  $('hStreak').textContent = \`🔥 \${S.streak.n || 0} ngày\`;\r
  $('hWallet').textContent = \`⭐ \${S.wallet}\`;\r
  $('hBest').textContent = \`🏆 \${S.best || 0}\`;\r
  $('sndBtn').textContent = '🔊 Âm thanh: ' + (S.sfx ? 'Bật' : 'Tắt');\r
  $('voiceBtn').textContent = '🗣 Đọc câu hỏi: ' + (S.voice ? 'Bật' : 'Tắt');\r
  const subs = ['mix', 'math', 'viet', 'eng', 'sci', 'geo'].concat((bank.custom || []).length ? ['custom'] : []);\r
  const el = $('wSel'); el.innerHTML = '';\r
  subs.forEach(s => {\r
    const b = document.createElement('button');\r
    b.className = 'wc2' + (S.subject === s ? ' sel' : '');\r
    b.innerHTML = \`<span class="e">\${SUBJ_ICON[s]}</span>\${SUBN[s]}\`;\r
    b.onclick = () => { audio(); S.subject = s; persist(); sfx.tap(); renderHome(); };\r
    el.appendChild(b);\r
  });\r
}\r
function touchStreak() {\r
  const d = new Date(), today = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); if (S.streak.last === today) return;\r
  const y = new Date(d.getTime() - 864e5), yest = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();\r
  S.streak.n = S.streak.last === yest ? S.streak.n + 1 : 1;\r
  S.streak.last = today; persist();\r
}\r
function renderReport() {\r
  const subs = ['math', 'viet', 'eng', 'sci', 'geo', 'custom'];\r
  const cols = ['#ff758c', '#7ed957', '#ffb347', '#8e9bff', '#ffd43b', '#4cd6b3'];\r
  let h = '';\r
  subs.forEach((k, i) => {\r
    const s = S.stats[k]; if (!s && k === 'custom') return;\r
    const a = s ? s.a : 0, p = a ? Math.round(s.c / a * 100) : 0;\r
    h += \`<div class="bar"><span class="n">\${SUBN[k]}</span><div class="tr"><i style="width:\${p}%;background:\${cols[i]}"></i></div><span class="p">\${a ? p + '%' : '—'}</span></div>\`;\r
  });\r
  const tot = Object.values(S.stats).reduce((a, s) => a + s.a, 0), cor = Object.values(S.stats).reduce((a, s) => a + s.c, 0);\r
  h = \`<div class="row"><div class="chip">🔥 \${S.streak.n || 0} ngày</div><div class="chip">📝 \${tot} câu</div><div class="chip">✅ \${cor} đúng</div></div>\` + h;\r
  $('repBars').innerHTML = h;\r
  $('repWrong').innerHTML = S.wrong.length\r
    ? S.wrong.slice(0, 12).map(w => \`<div class="wi">\${esc(w.q)}<br>→ <b>\${esc(w.a)}</b></div>\`).join('')\r
    : '<div class="wi">Chưa có câu sai. Giỏi lắm! 🌟</div>';\r
}\r
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));\r
const SCR = ['home', 'result', 'pause', 'report', 'editor'];\r
function show(id) { SCR.forEach(s => $(s).classList.toggle('show', s === id)); }\r
\r
/* ============ EVENTS ============ */\r
$('playBtn').onclick = () => { audio(); sfx.tap(); touchStreak(); startGame(); };\r
$('pauseBtn').onclick = () => { if (!GS.ship || GS.paused || GS.over) return; GS.paused = true; show('pause'); $('controls').classList.remove('on'); };\r
$('resumeBtn').onclick = () => { if (GS.ship) GS.paused = false; show(null); $('controls').classList.add('on'); };\r
$('pRetry').onclick = () => { audio(); startGame(); };\r
$('pHome').onclick = () => { audio(); stopGame(); renderHome(); show('home'); };\r
$('rRetry').onclick = () => { audio(); startGame(); };\r
$('rHome').onclick = () => { audio(); stopGame(); renderHome(); show('home'); };\r
$('repBtn').onclick = () => { audio(); renderReport(); show('report'); };\r
$('repBack').onclick = () => { renderHome(); show('home'); };\r
$('sndBtn').onclick = () => { audio(); S.sfx = !S.sfx; persist(); renderHome(); };\r
$('voiceBtn').onclick = () => { audio(); S.voice = !S.voice; persist(); renderHome(); };\r
document.addEventListener('visibilitychange', () => {\r
  if (document.hidden && GS.ship && !GS.paused && !GS.over) {\r
    GS.paused = true; show('pause'); $('controls').classList.remove('on');\r
  }\r
});\r
\r
/* ============ EDITOR ============ */\r
const pretty = o => {\r
  const one = v => JSON.stringify(v).replace(/,"/g, ', "').replace(/":/g, '": ');\r
  let s = '{\\n'; const ks = Object.keys(o);\r
  ks.forEach((k, i) => {\r
    s += \`  "\${k}": [\\n\` + o[k].map(q => '    ' + one(q)).join(',\\n') + \`\${o[k].length ? '\\n' : ''}  ]\` + (i < ks.length - 1 ? ',\\n' : '\\n');\r
  });\r
  return s + '}';\r
};\r
function bkErr(m) { $('bankErr').textContent = m; }\r
$('edBtn').onclick = () => { audio(); $('bankText').value = pretty(Object.assign({ viet: [], eng: [], sci: [], geo: [], custom: [] }, bank)); bkErr(''); show('editor'); };\r
$('edBack').onclick = () => { renderHome(); show('home'); };\r
$('bkApply').onclick = () => {\r
  let b; try { b = JSON.parse($('bankText').value); } catch (e) { bkErr('JSON sai cú pháp: ' + e.message); return; }\r
  const er = validateBank(b);\r
  if (er.length) { bkErr(er.slice(0, 6).join('\\n') + (er.length > 6 ? \`\\n... và \${er.length - 6} lỗi nữa\` : '')); return; }\r
  bank = b; S.bank = b; persist();\r
  bkErr('✅ Đã áp dụng!'); $('bankErr').style.color = '#9bffb0';\r
  setTimeout(() => $('bankErr').style.color = '', 1500);\r
};\r
$('bkReset').onclick = () => { $('bankText').value = pretty(BANK_DEF); bkErr('Đã nạp bộ mặc định.'); };\r
$('bkCopy').onclick = async () => { try { await navigator.clipboard.writeText($('bankText').value); bkErr('Đã sao chép.'); } catch (e) { $('bankText').select(); bkErr('Hãy chọn và sao chép thủ công.'); } };\r
$('bkDown').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('bankText').value], { type: 'application/json' })); a.download = 'bo-cau-hoi.json'; document.body.appendChild(a); a.click(); a.remove(); };\r
$('bkLoad').onclick = () => $('bkFile').click();\r
$('bkFile').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('bankText').value = r.result; bkErr('Đã nạp file.'); }; r.readAsText(f); e.target.value = ''; };\r
\r
/* ============ LOOP ============ */\r
let last = performance.now();\r
function loop(now) {\r
  const dt = Math.min(.033, (now - last) / 1000); last = now;\r
  update(dt); draw();\r
  requestAnimationFrame(loop);\r
}\r
renderHome();\r
initStars(); // for background stars in menu too\r
// Draw background stars even when no ship\r
GS.ship = null;\r
requestAnimationFrame(loop);\r
})();\r
<\/script>\r
</body>\r
</html>`;export{e as default};
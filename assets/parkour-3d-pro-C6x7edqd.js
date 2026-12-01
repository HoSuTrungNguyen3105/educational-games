var e=`<!DOCTYPE html>\r
<html lang="vi">\r
\r
<head>\r
  <meta charset="UTF-8">\r
  <meta name="viewport"\r
    content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\r
  <title>Parkour Leo Đỉnh</title>\r
  <style>\r
    * {\r
      margin: 0;\r
      padding: 0;\r
      box-sizing: border-box;\r
      -webkit-tap-highlight-color: transparent;\r
      user-select: none;\r
      -webkit-user-select: none\r
    }\r
\r
    html,\r
    body {\r
      width: 100%;\r
      height: 100%;\r
      overflow: hidden;\r
      background: #000;\r
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;\r
      touch-action: none\r
    }\r
\r
    canvas {\r
      position: fixed;\r
      inset: 0;\r
      width: 100%;\r
      height: 100%;\r
      display: block\r
    }\r
\r
    button {\r
      font-family: inherit;\r
      cursor: pointer;\r
      border: 0\r
    }\r
\r
    #hud {\r
      position: fixed;\r
      inset: 0;\r
      pointer-events: none;\r
      display: none;\r
      z-index: 5\r
    }\r
\r
    #hud.on {\r
      display: block\r
    }\r
\r
    .pill {\r
      position: absolute;\r
      padding: 4px 12px;\r
      border-radius: 99px;\r
      background: rgba(255, 255, 255, .92);\r
      border: 3px solid #fff;\r
      box-shadow: 0 4px 12px #0004;\r
      font-weight: 800;\r
      font-size: 17px;\r
      color: #7a3f00\r
    }\r
\r
    #coinP {\r
      left: calc(env(safe-area-inset-left, 0px) + 62px);\r
      top: calc(env(safe-area-inset-top, 0px) + 10px);\r
      font-size: 15px\r
    }\r
\r
    #windP {\r
      display: none;\r
      left: calc(env(safe-area-inset-left, 0px) + 62px);\r
      top: calc(env(safe-area-inset-top, 0px) + 54px);\r
      font-size: 13px;\r
      color: #0b5a8a\r
    }\r
\r
    #windA {\r
      display: inline-block;\r
      font-size: 17px;\r
      line-height: 1\r
    }\r
\r
    #chP {\r
      left: 50%;\r
      transform: translateX(-50%);\r
      top: calc(env(safe-area-inset-top, 0px) + 10px);\r
      background: linear-gradient(135deg, #a855f7, #ec4899);\r
      color: #fff;\r
      display: none;\r
      white-space: nowrap;\r
      font-size: 15px\r
    }\r
\r
    #chP.ok {\r
      background: linear-gradient(135deg, #22c55e, #16a34a)\r
    }\r
\r
    #chP.warn {\r
      background: linear-gradient(135deg, #ef4444, #dc2626)\r
    }\r
\r
    #pauseBtn {\r
      pointer-events: auto;\r
      position: absolute;\r
      right: calc(env(safe-area-inset-right, 0px) + 12px);\r
      top: calc(env(safe-area-inset-top, 0px) + 10px);\r
      width: 42px;\r
      height: 42px;\r
      border-radius: 12px;\r
      background: #fffe;\r
      border: 3px solid #fff;\r
      font-size: 20px\r
    }\r
\r
    #prog {\r
      position: absolute;\r
      right: calc(env(safe-area-inset-right, 0px) + 20px);\r
      top: calc(env(safe-area-inset-top, 0px) + 66px);\r
      width: 12px;\r
      height: min(46%, 260px);\r
      border-radius: 10px;\r
      background: #0006;\r
      border: 2px solid #fff;\r
      overflow: hidden;\r
      display: flex;\r
      align-items: flex-end\r
    }\r
\r
    #prog i {\r
      display: block;\r
      width: 100%;\r
      height: 0;\r
      background: linear-gradient(0deg, #ffd43b, #ff6a00)\r
    }\r
\r
    #say {\r
      position: fixed;\r
      left: 50%;\r
      top: 30%;\r
      transform: translate(-50%, 0);\r
      opacity: 0;\r
      pointer-events: none;\r
      font-size: 34px;\r
      font-weight: 800;\r
      font-style: italic;\r
      white-space: nowrap;\r
      z-index: 7;\r
      color: #fff;\r
      text-shadow: 0 4px 0 #7a2a00, 0 0 22px #ffc83c\r
    }\r
\r
    #say.show {\r
      animation: say 1.5s ease-out\r
    }\r
\r
    @keyframes say {\r
      0% {\r
        opacity: 0;\r
        transform: translate(-50%, 12px) scale(.5)\r
      }\r
\r
      15% {\r
        opacity: 1;\r
        transform: translate(-50%, 0) scale(1.15)\r
      }\r
\r
      78% {\r
        opacity: 1\r
      }\r
\r
      100% {\r
        opacity: 0;\r
        transform: translate(-50%, -30px)\r
      }\r
    }\r
\r
    #tip {\r
      position: fixed;\r
      left: 50%;\r
      bottom: 130px;\r
      transform: translateX(-50%);\r
      z-index: 7;\r
      pointer-events: none;\r
      max-width: 90%;\r
      text-align: center;\r
      font-size: 13px;\r
      font-weight: 700;\r
      padding: 6px 16px;\r
      border-radius: 99px;\r
      background: #000b;\r
      color: #fff;\r
      border: 2px solid #fff;\r
      opacity: 0;\r
      transition: opacity .3s\r
    }\r
\r
    #tip.show {\r
      opacity: 1\r
    }\r
\r
    #ctrl {\r
      position: fixed;\r
      inset: 0;\r
      pointer-events: none;\r
      display: none;\r
      z-index: 6\r
    }\r
\r
    #ctrl.on {\r
      display: block\r
    }\r
\r
    #jb,\r
    #jk {\r
      position: fixed;\r
      border-radius: 50%;\r
      display: none;\r
      pointer-events: none\r
    }\r
\r
    #jb {\r
      width: 110px;\r
      height: 110px;\r
      background: #fff3;\r
      border: 2px solid #fff8\r
    }\r
\r
    #jk {\r
      width: 50px;\r
      height: 50px;\r
      background: #fffc\r
    }\r
\r
    .b {\r
      pointer-events: auto;\r
      position: absolute;\r
      border-radius: 50%;\r
      border: 5px solid #fff;\r
      background: linear-gradient(#ffe066, #f59e0b);\r
      color: #fff;\r
      display: grid;\r
      place-items: center;\r
      font-weight: 800;\r
      box-shadow: 0 6px 0 #b45309, 0 10px 20px #0006;\r
      right: calc(env(safe-area-inset-right, 0px) + 22px);\r
      bottom: calc(env(safe-area-inset-bottom, 0px) + 22px);\r
      width: 96px;\r
      height: 96px;\r
      font-size: 42px;\r
      touch-action: none\r
    }\r
\r
    .b.press {\r
      transform: translateY(4px);\r
      box-shadow: 0 1px 0 #b45309\r
    }\r
\r
    .screen {\r
      position: fixed;\r
      inset: 0;\r
      display: none;\r
      flex-direction: column;\r
      align-items: center;\r
      justify-content: flex-start;\r
      gap: 10px;\r
      padding: 16px;\r
      z-index: 20;\r
      overflow-y: auto;\r
      touch-action: pan-y\r
    }\r
\r
    .screen.on {\r
      display: flex\r
    }\r
\r
    .screen>:first-child {\r
      margin-top: auto\r
    }\r
\r
    .screen>:last-child {\r
      margin-bottom: auto\r
    }\r
\r
    .bgp {\r
      background: radial-gradient(circle at 20% 20%, #ffb4dc88, transparent 40%), radial-gradient(circle at 80% 30%, #8cdcffa6, transparent 45%), linear-gradient(180deg, #89d4ff, #c4a8ff 55%, #7e3fd4)\r
    }\r
\r
    .logo {\r
      text-align: center;\r
      font-weight: 800;\r
      font-style: italic;\r
      line-height: .95;\r
      font-size: clamp(28px, 6vh, 50px);\r
      background: linear-gradient(180deg, #fff8b0, #ffb300 60%, #ff6a00);\r
      -webkit-background-clip: text;\r
      background-clip: text;\r
      color: transparent;\r
      -webkit-text-stroke: 3px #6b1a4a;\r
      paint-order: stroke fill;\r
      filter: drop-shadow(0 5px 0 #50093c)\r
    }\r
\r
    .logo small {\r
      display: block;\r
      font-size: .3em;\r
      font-style: normal;\r
      -webkit-text-stroke: 2px #6b1a4a;\r
      margin-top: 4px\r
    }\r
\r
    .btn {\r
      font-weight: 800;\r
      font-size: 19px;\r
      color: #4a2500;\r
      padding: 10px 30px;\r
      border-radius: 18px;\r
      background: linear-gradient(#fff0a0, #ffb300);\r
      box-shadow: 0 6px 0 #b86a00, 0 10px 18px #0005\r
    }\r
\r
    .btn:active {\r
      transform: translateY(5px);\r
      box-shadow: 0 1px 0 #b86a00\r
    }\r
\r
    .btn.g {\r
      background: linear-gradient(#b7ff8c, #2f9e44);\r
      color: #063b12;\r
      box-shadow: 0 6px 0 #1a6b2e, 0 10px 18px #0005\r
    }\r
\r
    .btn.w {\r
      background: linear-gradient(#fff, #e2dcff);\r
      color: #2a1a5e;\r
      box-shadow: 0 6px 0 #8a7dd0, 0 10px 18px #0005\r
    }\r
\r
    .btn.sm {\r
      font-size: 14px;\r
      padding: 7px 16px;\r
      border-radius: 12px\r
    }\r
\r
    .btn.big {\r
      font-size: 25px;\r
      padding: 12px 50px\r
    }\r
\r
    .row {\r
      display: flex;\r
      gap: 8px;\r
      flex-wrap: wrap;\r
      justify-content: center;\r
      align-items: center\r
    }\r
\r
    .chip {\r
      padding: 4px 12px;\r
      border-radius: 99px;\r
      background: #ffffff40;\r
      border: 2px solid #fff;\r
      color: #fff;\r
      font-weight: 800;\r
      font-size: 14px\r
    }\r
\r
    h3.sec {\r
      color: #fff;\r
      font-weight: 800;\r
      font-size: 15px;\r
      text-shadow: 0 2px 4px #0006\r
    }\r
\r
    .grid {\r
      display: flex;\r
      flex-wrap: wrap;\r
      gap: 10px;\r
      justify-content: center;\r
      max-width: min(100%, 820px)\r
    }\r
\r
    .card {\r
      flex: 0 0 auto;\r
      width: 124px;\r
      padding: 10px;\r
      border-radius: 16px;\r
      background: #ffffff2e;\r
      border: 3px solid #ffffff80;\r
      color: #fff;\r
      font-weight: 800;\r
      font-size: 12px;\r
      text-align: center;\r
      display: flex;\r
      flex-direction: column;\r
      gap: 3px;\r
      align-items: center\r
    }\r
\r
    .card .e {\r
      font-size: 30px;\r
      line-height: 1\r
    }\r
\r
    .card .d {\r
      font-size: 11px;\r
      opacity: .9\r
    }\r
\r
    .card.sel {\r
      background: linear-gradient(#ffe777, #ffb300);\r
      color: #4a2500;\r
      border-color: #fff;\r
      transform: scale(1.06);\r
      box-shadow: 0 0 20px #ffd43bb3\r
    }\r
\r
    .panel {\r
      width: min(100%, 480px);\r
      padding: 18px 22px;\r
      border-radius: 26px;\r
      background: linear-gradient(#fff, #eef3ff);\r
      color: #2a1a5e;\r
      text-align: center;\r
      box-shadow: 0 16px 40px #0008;\r
      display: flex;\r
      flex-direction: column;\r
      gap: 10px;\r
      align-items: center;\r
      border: 5px solid #fff\r
    }\r
\r
    .panel h2 {\r
      font-size: 26px;\r
      font-style: italic;\r
      color: #4a1670\r
    }\r
\r
    .res {\r
      display: flex;\r
      gap: 14px;\r
      justify-content: center;\r
      flex-wrap: wrap;\r
      font-weight: 800;\r
      font-size: 12px\r
    }\r
\r
    .res b {\r
      display: block;\r
      font-size: 22px;\r
      color: #e8590c\r
    }\r
\r
    #result,\r
    #pause {\r
      background: #140a32c7\r
    }\r
\r
    #homeBackBtn {\r
      position: fixed;\r
      z-index: 2147483000;\r
      top: calc(env(safe-area-inset-top, 0px) + 10px);\r
      left: calc(env(safe-area-inset-left, 0px) + 10px);\r
      width: 42px;\r
      height: 42px;\r
      border-radius: 14px;\r
      display: grid;\r
      place-items: center;\r
      font-size: 20px;\r
      font-weight: 800;\r
      color: #1d1340;\r
      background: #fffaf0;\r
      border: 3px solid #1d1340;\r
      box-shadow: 0 4px 0 #1d1340, 0 8px 14px #0003\r
    }\r
\r
    #homeBackBtn:active {\r
      transform: translateY(3px);\r
      box-shadow: 0 1px 0 #1d1340\r
    }\r
\r
    [hidden] {\r
      display: none !important\r
    }\r
\r
    #runInfo {\r
      font-size: 12px;\r
      opacity: .85;\r
      margin: -4px 0 2px;\r
      min-height: 1em;\r
      font-weight: 700;\r
      color: #fff\r
    }\r
\r
    #contBtn {\r
      background: linear-gradient(#b7f7c9, #2fd06b);\r
      box-shadow: 0 6px 0 #14713a, 0 10px 18px #0005\r
    }\r
  </style>\r
</head>\r
\r
<body>\r
  <canvas id="c"></canvas>\r
  <div id="hud">\r
    <div class="pill" id="coinP">🪙 0</div>\r
    <div class="pill" id="windP"><span id="windA">↑</span> gió</div>\r
    <div class="pill" id="chP"></div>\r
    <div id="prog"><i></i></div><button id="pauseBtn">⏸</button>\r
  </div>\r
  <div id="say"></div>\r
  <div id="tip"></div>\r
  <div id="jb"></div>\r
  <div id="jk"></div>\r
  <div id="ctrl"><button class="b" id="btnJ">⬆</button></div>\r
\r
  <div class="screen bgp on" id="home">\r
    <div class="row">\r
      <div class="chip" id="hWallet">⭐ 0</div>\r
      <div class="chip" id="hBest">🏆 0</div>\r
    </div>\r
    <div class="logo">Parkour Leo Đỉnh<small>⛰️ Nhảy · Né bẫy · Vượt gió · Thoát dung nham</small></div>\r
    <h3 class="sec">⚔️ CHỌN THỬ THÁCH</h3>\r
    <div class="grid" id="challenges"></div>\r
    <div id="runInfo"></div>\r
    <button class="btn g big" id="contBtn" hidden>CHƠI TIẾP ▶</button>\r
    <button class="btn g big" id="playBtn">LEO NGAY! ⛰️</button>\r
    <div class="row"><button class="btn w sm" id="sndBtn">🔊 Bật</button></div>\r
  </div>\r
\r
  <div class="screen" id="result">\r
    <div class="panel">\r
      <h2 id="rTitle"></h2>\r
      <div class="res">\r
        <div><b id="rCoin">0</b>🪙 xu</div>\r
        <div><b id="rDist">0</b>cao</div>\r
        <div><b id="rTime">0:00</b>thời gian</div>\r
      </div>\r
      <div id="rReward" style="font-weight:800;color:#7a3f00"></div>\r
      <button class="btn g" id="rRetry">↺ Chơi lại</button><button class="btn w sm" id="rHome">🏠 Trang chủ</button>\r
    </div>\r
  </div>\r
\r
  <div class="screen" id="pause">\r
    <div class="panel">\r
      <h2>Tạm dừng</h2>\r
      <button class="btn g" id="resumeBtn">Tiếp tục ▶</button><button class="btn w sm" id="pRetry">↺ Chơi\r
        lại</button><button class="btn w sm" id="pHome">🏠 Trang chủ</button>\r
    </div>\r
  </div>\r
\r
  <script>\r
    (() => {\r
      'use strict';\r
      const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];\r
      /* ===== Lưu ===== */\r
      const KEY = 'parkour-climb-v1'; let mem = null;\r
      const load = () => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch (e) { } return mem ? JSON.parse(mem) : {} };\r
      const S = Object.assign({ wallet: 0, challenge: 'free', sfx: true, best: 0 }, load());\r
      const persist = () => { const s = JSON.stringify(S); try { localStorage.setItem(KEY, s) } catch (e) { mem = s } };\r
      /* ===== Danh sách thử thách (sửa ở đây) =====\r
       * lv: độ khó 1-5 · timeLimit: giây · collectCoins: nhặt đủ xu là thắng · minDistance: leo đủ mét là thắng\r
       * noFall: không được rơi · noHit: không được va khối đỏ · lava: tốc độ dung nham dâng (m/giây)\r
       * minCoins: cần đủ xu khi lên tới đỉnh · reward: số ⭐ thưởng */\r
      const CH = [\r
        { id: 'free', name: 'Chinh phục', icon: '🏔️', lv: 1, desc: 'Leo lên đỉnh, không giới hạn', reward: 0 },\r
        { id: 'explorer', name: 'Chân núi', icon: '🥾', lv: 1, desc: 'Leo cao 50 mét', minDistance: 50, reward: 60 },\r
        { id: 'hiker', name: 'Sườn núi', icon: '🧗', lv: 2, desc: 'Leo cao 100 mét', minDistance: 100, reward: 140 },\r
        { id: 'collector', name: 'Sưu tập', icon: '🪙', lv: 2, desc: 'Nhặt 25 xu để thắng', collectCoins: 25, reward: 80 },\r
        { id: 'treasure', name: 'Kho báu', icon: '💰', lv: 3, desc: 'Nhặt 50 xu để thắng', collectCoins: 50, reward: 200 },\r
        { id: 'speedrun', name: 'Nước rút', icon: '⚡', lv: 3, desc: 'Lên đỉnh trong 7 phút', timeLimit: 420, reward: 150 },\r
        { id: 'nohit', name: 'Né tránh', icon: '🎯', lv: 3, desc: 'Lên đỉnh, không va khối đỏ', noHit: true, reward: 180 },\r
        { id: 'nofall', name: 'Không ngã', icon: '🛡️', lv: 3, desc: 'Lên đỉnh, không rơi lần nào', noFall: true, reward: 220 },\r
        { id: 'lava', name: 'Dung nham', icon: '🌋', lv: 4, desc: 'Chạy đua với dung nham đang dâng', lava: .42, reward: 250 },\r
        { id: 'sprint', name: 'Siêu tốc', icon: '💨', lv: 4, desc: 'Lên đỉnh trong 5 phút', timeLimit: 300, reward: 300 },\r
        { id: 'marathon', name: 'Everest', icon: '🏃', lv: 4, desc: 'Leo 120m, không rơi', minDistance: 120, noFall: true, reward: 350 },\r
        { id: 'volcano', name: 'Núi lửa', icon: '🔥', lv: 5, desc: 'Dung nham nhanh + không va khối đỏ', lava: .6, noHit: true, reward: 600 },\r
        { id: 'godspeed', name: 'Thần tốc', icon: '🌟', lv: 5, desc: '4,5 phút + không rơi + không va', timeLimit: 270, noFall: true, noHit: true, reward: 700 },\r
        { id: 'legend', name: 'Huyền thoại', icon: '👑', lv: 5, desc: 'Dung nham + 30 xu + không rơi + không va', lava: .5, minCoins: 30, noFall: true, noHit: true, reward: 1200 }\r
      ];\r
      /* ===== Âm thanh ===== */\r
      let ac = null; const audio = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { } if (ac && ac.state === 'suspended') ac.resume() };\r
      function tone(f, d = .15, v = .09, ty = 'sine', dl = 0, sl = 0) { if (!ac || !S.sfx) return; const t = ac.currentTime + dl, o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (sl) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + sl), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .05) }\r
      const sfx = { jump: () => tone(440, .14, .08, 'triangle', 0, 300), dj: () => { tone(660, .14, .08, 'triangle', 0, 280); tone(990, .12, .06, 'triangle', .04, 200) }, coin: () => { tone(988, .06, .06, 'square'); tone(1319, .1, .06, 'square', .04) }, ok: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, .1, 'triangle', i * .06)), bad: () => { tone(260, .2, .1, 'sawtooth', 0, -90); tone(180, .3, .09, 'sawtooth', .15, -80) }, tap: () => tone(620, .06, .06, 'triangle'), fall: () => { tone(440, .15, .08, 'triangle', 0, -300); tone(220, .25, .09, 'sawtooth', .1, -120) }, win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .3, .11, 'triangle', i * .1)), lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .4, .11, 'sawtooth', i * .2)), crack: () => tone(140, .12, .07, 'sawtooth', 0, -40) };\r
      /* ===== Canvas + camera góc nhìn thứ nhất ===== */\r
      const cv = $('c'), ctx = cv.getContext('2d', { alpha: false }); let W = 0, H = 0, F = 0;\r
      function resize() { const sc = Math.min(1, 1000 / innerWidth) * Math.min(devicePixelRatio || 1, 1.5); W = cv.width = Math.round(innerWidth * sc); H = cv.height = Math.round(innerHeight * sc); F = H * .92 }\r
      addEventListener('resize', resize); resize();\r
      const EYE = 1.6, NEAR = .12; let SKY = [168, 223, 255];\r
      let yaw = 0, pitch = 0, cyw = 1, syw = 0, cpt = 1, spt = 0, ex = 0, ey = 0, ez = 0;\r
      function cam(x, y, z) { const dx = x - ex, dy = y - ey, dz = z - ez, x1 = dx * cyw - dz * syw, z1 = dx * syw + dz * cyw; return [x1, -z1 * spt + dy * cpt, z1 * cpt + dy * spt] }\r
      function fog(c, s, d) { const f = clamp((d - 16) / 70, 0, .88); return \`rgb(\${(c[0] * s * (1 - f) + SKY[0] * f) | 0},\${(c[1] * s * (1 - f) + SKY[1] * f) | 0},\${(c[2] * s * (1 - f) + SKY[2] * f) | 0})\` }\r
      function face(pts, col, edge) {\r
        const p = pts.map(q => cam(q[0], q[1], q[2])), o = [];\r
        for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = a[2] > NEAR, ib = b[2] > NEAR; if (ia) o.push(a); if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]) } }\r
        if (o.length < 3) return; ctx.beginPath(); o.forEach((q, i) => { const x = W / 2 + q[0] * F / q[2], y = H / 2 - q[1] * F / q[2]; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); ctx.closePath(); ctx.fillStyle = col; ctx.fill();\r
        ctx.lineWidth = edge ? 2.5 : 1; ctx.strokeStyle = edge ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.25)'; ctx.stroke()\r
      }\r
      function box(b) {\r
        const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, y0 = b.y0, y1 = b.y1, d = Math.hypot(b.x - ex, b.z - ez, (y0 + y1) / 2 - ey), c = b.cr ? [225, 80, 50] : b.c, f = s => fog(c, s, d);\r
        if (ex < x0) face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], f(.78));\r
        if (ex > x1) face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], f(.6));\r
        if (ez < z0) face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], f(.7));\r
        if (ez > z1) face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], f(.52));\r
        if (ey < y0) face([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], f(.4));\r
        if (ey > y1) face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], f(1.12), 1)\r
      }\r
      function coin(o) {\r
        const m = cam(o.x, o.y, o.z); if (m[2] < NEAR) return; const r = F * .28 / m[2], sx = W / 2 + m[0] * F / m[2], sy = H / 2 - m[1] * F / m[2], sp = Math.abs(Math.cos(T * 3 + o.x));\r
        ctx.beginPath(); ctx.ellipse(sx, sy, r * sp + 2, r, 0, 0, 6.283); ctx.fillStyle = fog([255, 205, 40], 1, m[2]); ctx.fill(); ctx.lineWidth = Math.max(1, r / 5); ctx.strokeStyle = '#b8860b'; ctx.stroke()\r
      }\r
      function shadow(o) { const x = o.x, z = o.z, y = o.y + .02, r = .42; face([[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]], 'rgba(0,0,0,.4)') }\r
      function lavaPlane() { const y = G.lava, r = 90, g = 70 + ((Math.sin(T * 3) * 25) | 0); face([[ex - r, y, ez - r], [ex + r, y, ez - r], [ex + r, y, ez + r], [ex - r, y, ez + r]], \`rgb(255,\${g},20)\`) }\r
      /* Bầu trời đổi màu theo độ cao: 8 vùng */\r
      const Z = [\r
        { n: '🌿 Đồng cỏ', p: ['#4ade80', '#22c55e', '#a3e635', '#facc15'], t: '#5aaef7', b: '#d6f0ff' },\r
        { n: '🌲 Rừng sâu', p: ['#16a34a', '#15803d', '#a16207', '#65a30d'], t: '#3d8fd6', b: '#bfe3d0' },\r
        { n: '🏜️ Sa mạc', p: ['#f59e0b', '#d97706', '#fb923c', '#fcd34d'], t: '#e8924a', b: '#ffe2a8' },\r
        { n: '❄️ Băng giá', p: ['#7dd3fc', '#bae6fd', '#a5b4fc', '#e0f2fe'], t: '#6b8fd8', b: '#e6f3ff' },\r
        { n: '⚙️ Thành phố máy', p: ['#94a3b8', '#64748b', '#a78bfa', '#38bdf8'], t: '#5b4a9a', b: '#f29bb5' },\r
        { n: '🌋 Núi lửa', p: ['#ef4444', '#b91c1c', '#f97316', '#78350f'], t: '#4a1010', b: '#ff8c42' },\r
        { n: '☁️ Đỉnh mây', p: ['#e879f9', '#a855f7', '#f9a8d4', '#fde68a'], t: '#1a0f4d', b: '#8a5fe0' },\r
        { n: '🌌 Vũ trụ', p: ['#22d3ee', '#818cf8', '#f0abfc', '#fef08a'], t: '#050210', b: '#2b1b6e' }];\r
      const NZ = Z.length;\r
      const ZTIP = ['', '🪵 Cầu hẹp & bệ nhỏ — giữ thăng bằng!', '🟫 Bệ sụp nhanh · 🟥 khối đỏ tuần tra: nhảy qua!', '🧊 Băng trơn trượt — phanh sớm!', '🌬️ Có gió khi ở trên không (mũi tên góc trái) · bệ biến mất nhấp nháy', '🌋 Bệ di chuyển nhanh — chọn đúng nhịp!', '☁️ Gió mạnh hơn, bệ nhỏ dần', '🌌 Vùng cuối — mọi bẫy cùng lúc!'];\r
      const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];\r
      const ZT = Z.map(z => rgb(z.t)), ZB = Z.map(z => rgb(z.b)), lc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rs = a => \`rgb(\${a.map(Math.round)})\`;\r
      function drawSky(fr) {\r
        const f = clamp(fr * NZ - .5, 0, NZ - 1), i = Math.min(NZ - 2, f | 0), t = f - i, tp = lc(ZT[i], ZT[i + 1], t), bt = lc(ZB[i], ZB[i + 1], t); SKY = bt;\r
        const hy = H / 2 + Math.tan(pitch) * F, h = clamp(hy, 0, H);\r
        let g = ctx.createLinearGradient(0, 0, 0, h || 1); g.addColorStop(0, rs(tp)); g.addColorStop(1, rs(bt)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);\r
        if (h < H) { g = ctx.createLinearGradient(0, h, 0, H); g.addColorStop(0, rs(lc(bt, [255, 255, 255], .55))); g.addColorStop(1, rs(lc(bt, [90, 110, 190], .6))); ctx.fillStyle = g; ctx.fillRect(0, h, W, H - h) }\r
      }\r
      /* ===== Trạng thái ===== */\r
      const G = { over: false, paused: true, coins: 0, falls: 0, hits: 0, dist: 0, goalY: 100, ch: null, left: 0, seed: 1, zone: 0, time: 0, lava: -18 };\r
      let B = [], X = [], C = [], T = 0, P = null;\r
      const keys = { w: 0, a: 0, s: 0, d: 0, jump: 0 }, joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 }, lk = { id: null, x: 0, y: 0 };\r
      const mkB = (x, z, w, d, top, c) => ({ x, z, w, d, y0: top - 3, y1: top, c: rgb(c) });\r
      /* Loại bệ theo vùng: n=thường, beam=cầu hẹp, crumble=sụp, ice=băng trượt, mv=di động, fast=di động nhanh,\r
       * bounce=nảy, vanish=biến mất, tiny=bệ nhỏ, guard=bệ có khối đỏ tuần tra */\r
      const TY = [\r
        ['n', 'n', 'n', 'n', 'bounce'],\r
        ['n', 'n', 'beam', 'beam', 'tiny', 'bounce'],\r
        ['n', 'crumble', 'crumble', 'beam', 'bounce', 'guard', 'tiny'],\r
        ['n', 'ice', 'ice', 'ice', 'beam', 'guard', 'tiny'],\r
        ['n', 'mv', 'mv', 'fast', 'vanish', 'bounce', 'guard'],\r
        ['crumble', 'mv', 'fast', 'vanish', 'beam', 'tiny', 'guard', 'ice'],\r
        ['vanish', 'fast', 'mv', 'tiny', 'ice', 'crumble', 'guard', 'bounce'],\r
        ['vanish', 'fast', 'tiny', 'guard', 'crumble', 'beam', 'ice', 'mv']];\r
      const TC = { ice: '#a5e8ff', crumble: '#b8793a', bounce: '#22e06b', cp: '#ffd43b', mv: '#ff6b81', fast: '#ff3b5c', vanish: '#c4b5fd' };\r
      /* Tháp xoắn ốc 180 bệ, sinh theo seed (để lưu/tiếp tục ván) */\r
      function genLevel(seed) {\r
        B = []; X = []; C = []; G.seed = seed; let s = seed >>> 0;\r
        const rn = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }, rr = (a, b) => a + rn() * (b - a), pk = a => a[(rn() * a.length) | 0];\r
        B.push(mkB(0, 0, 8, 8, 1, '#ec4899'));\r
        const N = 180, R0 = 14, cx = -R0; let a = .3, top = 1, prev = 8, pt = 'n';\r
        const flag = (x, z, t, h, col) => { X.push({ x, z, w: .3, d: .3, y0: t, y1: t + h, c: [255, 80, 60] }); X.push({ x: x + .6, z, w: 1, d: .12, y0: t + h - 1.4, y1: t + h - .2, c: col }) };\r
        for (let i = 0; i < N; i++) {\r
          const df = i / (N - 1), zi = Math.min(NZ - 1, (i / N * NZ) | 0);\r
          let kind = i < 4 ? 'n' : i % 12 === 11 ? 'cp' : pk(TY[zi]);\r
          let t = (kind === 'guard' || kind === 'tiny') ? 'n' : kind === 'fast' ? 'mv' : kind;\r
          if (t === 'mv' && pt === 'mv') kind = t = 'n';\r
          let w = rr(1.5 + (1 - df) * 1.5, 2.3 + (1 - df) * 1.7), d = rr(1.5 + (1 - df) * 1.5, 2.3 + (1 - df) * 1.7);\r
          const Rr = R0 + 4 * Math.sin(i * .25) * Math.min(1, i / 10), tx = Math.abs(Math.sin(a)) > Math.abs(Math.cos(a));\r
          if (t === 'cp') w = d = 3.6;\r
          else if (kind === 'guard') w = d = 4.4;\r
          else if (kind === 'tiny') { w = rr(1.15, 1.45); d = rr(1.15, 1.45) }\r
          else if (t === 'mv') { w = Math.max(w, kind === 'fast' ? 2.6 : 2.2); d = Math.max(d, kind === 'fast' ? 2.6 : 2.2) }\r
          else if (t === 'vanish') { w = Math.max(w, 2); d = Math.max(d, 2) }\r
          else if (t === 'beam') { const L = rr(5, 7); if (tx) { w = L; d = 1.1 } else { d = L; w = 1.1 } }\r
          const ln = tx ? w : d; let gap = rr(.7, 1.3) + df * 3;\r
          if (t === 'ice' || t === 'mv') gap = Math.min(gap, 3); if (t === 'vanish') gap = Math.min(gap, 3.2); if (kind === 'tiny') gap = Math.min(gap, 3.4); if (kind === 'guard') gap = Math.min(gap, 2.6); if (pt === 'bounce') gap = rr(.5, 1.5);\r
          const rise = pt === 'bounce' ? rr(3, 4) : rr(.3, 1 + df * 1.1);\r
          a += (prev / 2 + ln / 2 + gap) / Rr; prev = ln; top += rise; pt = t;\r
          const x = cx + Rr * Math.cos(a), z = Rr * Math.sin(a), b = mkB(x, z, w, d, top, TC[kind] || pk(Z[zi].p)); b.t = t;\r
          if (t === 'mv') { b.bx = x; b.bz = z; b.amp = kind === 'fast' ? rr(2.2, 3) : rr(2, 3); b.sp = kind === 'fast' ? rr(1.7, 2.4) : rr(.7, 1.3); b.ph = rr(0, 6.28); b.ax = Math.cos(a); b.az = Math.sin(a); b.dx = b.dz = 0 }\r
          if (t === 'vanish') b.ph = rr(0, 3.4);\r
          if (t === 'cp') { b.cp = 1; flag(x, z, top, 3, [255, 215, 0]) }\r
          if (kind === 'guard') X.push({ x, z, w: tx ? .7 : w - .8, d: tx ? d - .8 : .7, y0: top, y1: top + 1.05, c: [255, 55, 55], hz: 1, bx: x, bz: z, ax: tx ? 1 : 0, az: tx ? 0 : 1, amp: 1.4, sp: rr(1.4, 2.2), ph: rr(0, 6.28) });\r
          B.push(b);\r
          const r = rn();\r
          if (t === 'bounce') { if (r < .6) C.push({ x, y: top + 4.3, z }) }\r
          else if (kind === 'guard') { if (r < .8) C.push({ x, y: top + 2.4, z }) }\r
          else if (t !== 'mv' && t !== 'vanish' && r < .55) C.push({ x, y: top + 1.1, z })\r
        }\r
        a += (prev / 2 + 5 + 1.5) / R0; top += 1; const gx = cx + R0 * Math.cos(a), gz = R0 * Math.sin(a);\r
        B.push(mkB(gx, gz, 10, 10, top, '#22c55e')); flag(gx, gz, top, 9, [255, 215, 0]); G.goalY = top - .2\r
      }\r
      function newP() { return { x: 0, y: 1, z: 0, vx: 0, vz: 0, vy: 0, on: true, hold: false, cy: 0, jb: 0, ju: 0, py: 1, lx: 0, ly: 1, lz: 0, ph: 0, inv: 0 } }\r
      /* Gió: từ vùng 5 trở đi, chỉ tác động khi đang ở trên không */\r
      function wind() { if (G.zone < 4) return [0, 0]; const ang = T * .35 + 1.3 * Math.sin(T * .17), ws = 1.8 + (G.zone - 4) * 1; return [Math.cos(ang) * ws, Math.sin(ang) * ws] }\r
      /* ===== Vòng cập nhật ===== */\r
      function update(dt) {\r
        T += dt; if (!P || G.paused || G.over) return; const ch = G.ch, R = .3; G.time += dt;\r
        if (ch.timeLimit) { G.left -= dt; if (G.left <= 0) { G.left = 0; return end(false, '⏰ Hết giờ!') } }\r
        if (ch.lava) { G.lava += ch.lava * dt; if (P.y + .3 < G.lava) return end(false, '🌋 Dung nham nuốt mất!') }\r
        if (P.inv > 0) P.inv -= dt;\r
        for (const b of B) {\r
          if (b.t === 'vanish') { const q = (T + b.ph) % 3.4; b.dead = q > 2.2 ? 1 : 0; b.cr = (q > 1.5 && q <= 2.2 && (((T * 9) | 0) & 1)) ? 1 : 0; continue }\r
          if (b.dead) { if ((b.rt -= dt) <= 0) { b.dead = 0; b.cr = 0 } continue }\r
          if (b.t === 'mv') { const ox = b.x, oz = b.z, s = Math.sin(T * b.sp + b.ph) * b.amp; b.x = b.bx + b.ax * s; b.z = b.bz + b.az * s; b.dx = b.x - ox; b.dz = b.z - oz }\r
        }\r
        for (const o of X) if (o.hz) { const s = Math.sin(T * o.sp + o.ph) * o.amp; o.x = o.bx + o.ax * s; o.z = o.bz + o.az * s }\r
        if (P.on && P.gb && P.gb.t === 'mv' && !P.gb.dead) { P.x += P.gb.dx; P.z += P.gb.dz }\r
        let f = -joy.y + keys.w - keys.s, s = joy.x + keys.d - keys.a; const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m }\r
        const sp = 7.6, sy = Math.sin(yaw), cy = Math.cos(yaw); let tx = (sy * f + cy * s) * sp, tz = (cy * f - sy * s) * sp; const k = Math.min(1, dt * (P.on ? (P.gb && P.gb.t === 'ice' ? 1.6 : 14) : 3.5));\r
        if (!P.on) { const w = wind(); tx += w[0]; tz += w[1] }\r
        P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k;\r
        const hit = b => !b.dead && b.y1 > P.y + .35 && b.y0 < P.y + 1.8 && P.x + R > b.x - b.w / 2 && P.x - R < b.x + b.w / 2 && P.z + R > b.z - b.d / 2 && P.z - R < b.z + b.d / 2;\r
        P.x += P.vx * dt; for (const b of B) if (hit(b)) { P.x = P.vx > 0 ? b.x - b.w / 2 - R : b.x + b.w / 2 + R; P.vx = 0 }\r
        P.z += P.vz * dt; for (const b of B) if (hit(b)) { P.z = P.vz > 0 ? b.z - b.d / 2 - R : b.z + b.d / 2 + R; P.vz = 0 }\r
        P.x = clamp(P.x, -60, 60); P.z = clamp(P.z, -60, 60); G.dist = Math.max(G.dist, P.y - 1);\r
        P.cy = P.on ? .13 : Math.max(0, P.cy - dt); if (keys.jump && !P.hold) P.jb = .14; else P.jb = Math.max(0, P.jb - dt);\r
        const c1 = P.on || P.cy > 0, c2 = !c1 && P.ju < 2;\r
        if (P.jb > 0 && (c1 || c2)) { if (c1) { P.vy = 10.8; P.ju = 1; sfx.jump() } else { P.vy = 9.2; P.ju = 2; sfx.dj() } P.on = false; P.cy = 0; P.jb = 0 }\r
        if (!keys.jump && P.hold && P.vy > 0) P.vy *= .55; P.hold = !!keys.jump;\r
        P.vy = Math.max(-26, P.vy - 24 * dt); P.py = P.y; P.y += P.vy * dt; P.on = false;\r
        let gy = -1e9, gb = null; for (const b of B) if (!b.dead && P.x > b.x - b.w / 2 - .2 && P.x < b.x + b.w / 2 + .2 && P.z > b.z - b.d / 2 - .2 && P.z < b.z + b.d / 2 + .2 && b.y1 <= P.py + .35 && b.y1 > gy) { gy = b.y1; gb = b }\r
        P.gy = gy; P.gb = gb;\r
        if (gb && P.vy <= 0 && P.y <= gy + .001) {\r
          P.y = gy;\r
          if (gb.t === 'bounce') { P.vy = 15.5; P.ju = 1; sfx.dj() }\r
          else {\r
            P.vy = 0; P.on = true; P.ju = 0;\r
            if (gb.t === 'crumble') { if (!gb.cr) sfx.crack(); gb.cr = (gb.cr || 0) + dt; if (gb.cr > .6) { gb.dead = 1; gb.rt = 4 } }\r
            if (gb.cp && !gb.got) { gb.got = 1; P.lx = gb.x; P.lz = gb.z; P.ly = gy; say('🚩 Điểm lưu!'); sfx.ok(); saveRun() }\r
          }\r
        }\r
        if (P.on && m > .1) P.ph += dt * 9;\r
        /* Khối đỏ nguy hiểm: hất văng người chơi */\r
        if (P.inv <= 0) for (const o of X) if (o.hz && Math.abs(P.x - o.x) < o.w / 2 + R && Math.abs(P.z - o.z) < o.d / 2 + R && P.y + 1.8 > o.y0 && P.y < o.y1) {\r
          const dx = P.x - o.x, dz = P.z - o.z, n = Math.hypot(dx, dz) || 1; P.vx = dx / n * 9; P.vz = dz / n * 9; P.vy = 8; P.on = false; P.ju = 1; P.inv = 1.2; G.hits++; sfx.bad(); say('💥 Va chạm!');\r
          if (ch.noHit) return end(false, '💥 Đã va khối đỏ!'); break\r
        }\r
        for (const o of C) if (!o.got && Math.hypot(P.x - o.x, P.z - o.z) < 1.1 && Math.abs(P.y + .9 - o.y) < 1.4) { o.got = true; G.coins++; sfx.coin(); hudUp() }\r
        if (P.y < P.ly - 16) { G.falls++; if (ch.noFall) return end(false, '💀 Rơi xuống!'); P.x = P.lx; P.z = P.lz; P.y = P.ly + .2; P.vx = P.vz = P.vy = 0; P.ju = 0; P.inv = 1; sfx.fall(); say('🔄 Về điểm lưu!') }\r
        const fr = clamp(P.y / G.goalY, 0, 1), zi = Math.min(NZ - 1, (fr * NZ) | 0); if (zi !== G.zone) { G.zone = zi; say(Z[zi].n); if (ZTIP[zi]) tip(ZTIP[zi], 6000) }\r
        $('prog').firstChild.style.height = clamp(G.dist / G.goalY * 100, 0, 100) + '%';\r
        if (ch.collectCoins && G.coins >= ch.collectCoins) return end(true, '🪙 Đủ xu rồi!');\r
        if (ch.minDistance && G.dist >= ch.minDistance) return end(true, '⛰️ Đủ độ cao!');\r
        if (P.y >= G.goalY) { if (ch.minCoins && G.coins < ch.minCoins) return end(false, \`🪙 Cần \${ch.minCoins} xu!\`); end(true, '🏔️ Chinh phục đỉnh!') }\r
        if (((T * 10) | 0) % 3 === 0) hudUp()\r
      }\r
      /* ===== Vẽ ===== */\r
      function draw() {\r
        ctx.setTransform(1, 0, 0, 1, 0, 0); drawSky(P ? clamp(P.y / G.goalY, 0, 1) : 0); if (!P) return;\r
        const bob = P.on ? Math.sin(P.ph) * .045 : 0; ex = P.x; ey = P.y + EYE + bob; ez = P.z; cyw = Math.cos(yaw); syw = Math.sin(yaw); cpt = Math.cos(pitch); spt = Math.sin(pitch);\r
        const L = [], d3 = (o, y) => (o.x - ex) ** 2 + (o.z - ez) ** 2 + (y - ey) ** 2, lv = (G.ch && G.ch.lava) ? G.lava : -1e9;\r
        for (const b of B) { if (b.dead || b.y1 < lv) continue; const dy = b.y1 - ey; if (dy > 80 || dy < -45) continue; L.push({ k: 0, o: b, d: d3(b, (b.y0 + b.y1) / 2) }) }\r
        for (const o of X) { if (o.y1 < lv) continue; const dy = o.y1 - ey; if (dy > 80 || dy < -45) continue; L.push({ k: 0, o, d: d3(o, (o.y0 + o.y1) / 2) }) }\r
        for (const o of C) if (!o.got && o.y > lv) { const dy = o.y - ey; if (dy < 60 && dy > -30) L.push({ k: 1, o, d: d3(o, o.y) }) }\r
        if (P.gb) L.push({ k: 2, o: { x: P.x, z: P.z, y: P.gy }, d: d3(P, P.gy) - 1 });\r
        if (lv > -1e8) L.push({ k: 3, d: 1e12 });\r
        L.sort((a, b) => b.d - a.d); for (const i of L) i.k === 0 ? box(i.o) : i.k === 1 ? coin(i.o) : i.k === 2 ? shadow(i.o) : lavaPlane();\r
        if (P.inv > 0 && P.inv <= 1.2 && G.hits > 0 && P.inv > .6) { ctx.fillStyle = \`rgba(255,0,0,\${(P.inv - .6) * .5})\`; ctx.fillRect(0, 0, W, H) }\r
        if (lv > -1e8) { const gap = P.y - G.lava; if (gap < 10) { ctx.fillStyle = \`rgba(255,80,0,\${(1 - gap / 10) * .3})\`; ctx.fillRect(0, 0, W, H) } }\r
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 2.5, 0, 6.283); ctx.fill()\r
      }\r
      let last = performance.now(), lastSave = 0; function loop(t) {\r
        const dt = Math.min(.033, (t - last) / 1000); last = t; update(dt); draw();\r
        if (P && !G.paused && !G.over && t - lastSave > 3000) { lastSave = t; saveRun() }\r
        requestAnimationFrame(loop)\r
      }\r
      /* ===== HUD ===== */\r
      const fmt = s => { s = Math.max(0, Math.floor(s)); return ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0') };\r
      function hudUp() {\r
        $('coinP').textContent = '🪙 ' + G.coins + ' · ⛰️ ' + Math.max(0, Math.floor(P ? P.y - 1 : 0)) + 'm';\r
        const wp = $('windP'); if (P && !G.over && G.zone >= 4) { const w = wind(), rr = w[0] * Math.cos(yaw) - w[1] * Math.sin(yaw), rf = w[0] * Math.sin(yaw) + w[1] * Math.cos(yaw); wp.style.display = 'block'; $('windA').style.transform = \`rotate(\${Math.atan2(rr, rf) * 180 / Math.PI}deg)\` } else wp.style.display = 'none';\r
        const ch = G.ch, p = $('chP'); if (!ch || ch.id === 'free' || G.over) { p.style.display = 'none'; return }\r
        const parts = []; let warn = false, ok = false;\r
        if (ch.timeLimit) { parts.push('⏱ ' + fmt(Math.ceil(G.left))); if (G.left <= 15) warn = true }\r
        if (ch.lava) { const g = Math.max(0, Math.floor(P.y - G.lava)); parts.push('🌋 ' + g + 'm'); if (g < 8) warn = true }\r
        if (ch.collectCoins) { parts.push(\`\${G.coins}/\${ch.collectCoins} 🪙\`); if (G.coins >= ch.collectCoins) ok = true }\r
        if (ch.minCoins) { parts.push(\`\${G.coins}/\${ch.minCoins} 🪙\`); if (G.coins >= ch.minCoins) ok = true }\r
        if (ch.minDistance) parts.push(\`\${Math.floor(G.dist)}/\${ch.minDistance}m\`);\r
        if (ch.noFall) parts.push('🛡️'); if (ch.noHit) parts.push('🎯');\r
        p.style.display = 'block'; p.className = 'pill' + (warn ? ' warn' : ok && !ch.lava && !ch.timeLimit ? ' ok' : ''); p.textContent = ch.icon + ' ' + (parts.join(' · ') || ch.name)\r
      }\r
      function say(t) { const e = $('say'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show') }\r
      function tip(t, ms = 6500) { const e = $('tip'); e.textContent = t; e.classList.add('show'); clearTimeout(tip.t); tip.t = setTimeout(() => e.classList.remove('show'), ms) }\r
      /* ===== Điều khiển ===== */\r
      const jb = $('jb'), jk = $('jk'), ign = '.b,.screen,#pauseBtn,#homeBackBtn';\r
      const playing = () => P && !G.paused && !G.over;\r
      document.body.addEventListener('pointerdown', e => {\r
        if (!playing() || e.target.closest(ign)) return; audio();\r
        if (e.pointerType === 'mouse') { try { cv.requestPointerLock() } catch (_) { } return }\r
        if (e.clientX < innerWidth * .42 && joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; jb.style.cssText = \`display:block;left:\${joy.ox - 55}px;top:\${joy.oy - 55}px\`; jk.style.cssText = \`display:block;left:\${joy.ox - 25}px;top:\${joy.oy - 25}px\` }\r
        else if (lk.id === null) { lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY }\r
      });\r
      document.body.addEventListener('pointermove', e => {\r
        if (!playing()) return;\r
        if (e.pointerType === 'mouse') { if (document.pointerLockElement) { yaw += e.movementX * .0026; pitch = clamp(pitch - e.movementY * .0022, -1.1, 1.4) } return }\r
        if (e.pointerId === joy.id) { let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy); if (d > 45) { dx *= 45 / d; dy *= 45 / d } jk.style.left = joy.ox + dx - 25 + 'px'; jk.style.top = joy.oy + dy - 25 + 'px'; joy.x = dx / 45; joy.y = dy / 45; if (Math.hypot(joy.x, joy.y) < .2) joy.x = joy.y = 0 }\r
        else if (e.pointerId === lk.id) { yaw += (e.clientX - lk.x) * .0055; pitch = clamp(pitch - (e.clientY - lk.y) * .004, -1.1, 1.4); lk.x = e.clientX; lk.y = e.clientY }\r
      });\r
      const pu = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; jb.style.display = jk.style.display = 'none' } if (e.pointerId === lk.id) lk.id = null };\r
      document.body.addEventListener('pointerup', pu); document.body.addEventListener('pointercancel', pu); document.body.addEventListener('contextmenu', e => e.preventDefault());\r
      const bj = $('btnJ'); bj.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); bj.classList.add('press'); keys.jump = 1; try { bj.setPointerCapture(e.pointerId) } catch (_) { } });\r
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => bj.addEventListener(n, () => { bj.classList.remove('press'); keys.jump = 0 }));\r
      const KM = { w: 'w', arrowup: 'w', s: 's', arrowdown: 's', a: 'a', arrowleft: 'a', d: 'd', arrowright: 'd', ' ': 'jump' };\r
      addEventListener('keydown', e => { const k = KM[e.key.toLowerCase()]; if (k) { e.preventDefault(); audio(); keys[k] = 1 } if (e.key === 'Escape' && playing()) pause() });\r
      addEventListener('keyup', e => { const k = KM[e.key.toLowerCase()]; if (k) keys[k] = 0 });\r
      /* ===== Màn hình ===== */\r
      function home() {\r
        const c = $('challenges'); c.innerHTML = ''; if (!CH.find(x => x.id === S.challenge)) S.challenge = CH[0].id;\r
        CH.forEach(x => { const b = document.createElement('button'); b.className = 'card' + (S.challenge === x.id ? ' sel' : ''); b.innerHTML = \`<span class="e">\${x.icon}</span><div>\${x.name}</div><div class="d">\${x.desc}</div><div class="d">\${'🔥'.repeat(x.lv || 1)}\${x.reward ? ' · +' + x.reward + '⭐' : ''}</div>\`; b.onclick = () => { audio(); S.challenge = x.id; persist(); sfx.tap(); home() }; c.appendChild(b) });\r
        $('hWallet').textContent = '⭐ ' + S.wallet; $('hBest').textContent = '🏆 ' + (S.best || 0); $('sndBtn').textContent = '🔊 ' + (S.sfx ? 'Bật' : 'Tắt'); refreshRunUi()\r
      }\r
      function show(id) { ['home', 'result', 'pause'].forEach(s => $(s).classList.remove('on')); if (id) $(id).classList.add('on') }\r
      function start() {\r
        clearRun(); genLevel((Math.random() * 1e9) | 0); P = newP(); yaw = 0; pitch = -.1; Object.assign(G, { over: false, paused: false, coins: 0, falls: 0, hits: 0, dist: 0, zone: 0, time: 0, lava: -18 });\r
        G.ch = CH.find(c => c.id === S.challenge) || CH[0]; G.left = G.ch.timeLimit || 0;\r
        show(); $('hud').classList.add('on'); $('ctrl').classList.add('on'); $('prog').firstChild.style.height = '0'; hudUp(); say('🏁 LEO LÊN!');\r
        tip('Trái: di chuyển · Phải: nhìn · ⬆ nhảy (2 lần = nhảy đôi) · 🚩 điểm lưu · 🟩 nảy · 🟫 sụp · 🧊 trượt · 🟥 NGUY HIỂM'); if (G.ch.id !== 'free') tip(\`\${G.ch.icon} \${G.ch.name} — \${G.ch.desc}\`, 7000); sfx.tap()\r
      }\r
      function pause() { if (!playing()) return; G.paused = true; try { document.exitPointerLock() } catch (e) { } show('pause'); $('ctrl').classList.remove('on'); saveRun() }\r
      function toHome() { saveRun(); show('home'); $('hud').classList.remove('on'); $('ctrl').classList.remove('on'); P = null; G.paused = true; home() }\r
      function end(won, why) {\r
        if (G.over) return; clearRun(); G.over = true; G.paused = true; try { document.exitPointerLock() } catch (e) { } $('ctrl').classList.remove('on'); const ch = G.ch; let rw = 0;\r
        if (won) { sfx.win(); say(why || '🏔️ Lên đỉnh!'); if (ch && ch.reward) { rw = ch.reward; S.wallet += rw } S.wallet += Math.floor(G.coins / 2); persist() } else { sfx.lose(); say(why || '💀 Thua!') }\r
        setTimeout(() => {\r
          $('hud').classList.remove('on'); $('rTitle').textContent = won ? '🏔️ Thắng!' : '💪 Thử lại nhé!'; $('rCoin').textContent = G.coins; $('rDist').textContent = Math.floor(G.dist) + 'm'; $('rTime').textContent = fmt(G.time);\r
          $('rReward').textContent = rw ? \`🏆 Thưởng thử thách: +\${rw} ⭐\` : ''; const sc = G.coins * 10 + Math.floor(G.dist) * 5 + (won ? 500 : 0); if (sc > (S.best || 0)) { S.best = sc; persist() } show('result')\r
        }, 700)\r
      }\r
      $('playBtn').onclick = () => { audio(); start() }; $('pauseBtn').onclick = pause;\r
      $('resumeBtn').onclick = () => { G.paused = false; show(); $('ctrl').classList.add('on') }; $('pRetry').onclick = () => { audio(); start() }; $('pHome').onclick = toHome; $('rRetry').onclick = () => { audio(); start() }; $('rHome').onclick = toHome;\r
      $('sndBtn').onclick = () => { audio(); S.sfx = !S.sfx; persist(); home() };\r
      /* ===== Lưu ván đang chơi =====\r
       * Địa hình sinh từ seed nên chỉ cần lưu seed + trạng thái người chơi.\r
       * __gqFlush / "gq:flush": app gọi để ghi trước khi thoát (FLUSH_BRIDGE trong OfflineGamePage.jsx). */\r
      const RK = 'parkour-climb-run-v3';\r
      function saveRun() {\r
        if (!P || G.over) return;\r
        try {\r
          localStorage.setItem(RK, JSON.stringify({\r
            v: 3, at: Date.now(), seed: G.seed, ch: G.ch ? G.ch.id : 'free',\r
            G: { coins: G.coins, falls: G.falls, hits: G.hits, dist: G.dist, left: G.left, zone: G.zone, time: G.time, lava: G.lava },\r
            cam: { yaw, pitch },\r
            P: { x: P.x, y: P.y, z: P.z, vx: P.vx, vy: P.vy, vz: P.vz, lx: P.lx, ly: P.ly, lz: P.lz, ju: P.ju },\r
            cg: C.map(o => o.got ? 1 : 0).join('')\r
          }))\r
        } catch (e) { }\r
      }\r
      function loadRun() { try { const s = JSON.parse(localStorage.getItem(RK) || 'null'); return s && s.v === 3 && s.seed != null && s.P && s.G && typeof s.cg === 'string' ? s : null } catch (e) { return null } }\r
      function clearRun() { try { localStorage.removeItem(RK) } catch (e) { } }\r
      function refreshRunUi() {\r
        const r = loadRun(), b = $('contBtn'); b.hidden = !r;\r
        $('runInfo').textContent = r ? \`Ván đang dở · 🪙 \${r.G.coins} · ⛰️ \${Math.floor(r.G.dist || 0)}m · ⏱ \${fmt(r.G.time || 0)}\` : '';\r
      }\r
      function resumeRun() {\r
        const r = loadRun(); if (!r) return;\r
        genLevel(r.seed);\r
        C.forEach((o, i) => { o.got = r.cg[i] === '1' });\r
        P = Object.assign(newP(), r.P); B.forEach(b => { if (b.cp && b.y1 <= P.ly + .01) b.got = 1 });\r
        yaw = r.cam ? r.cam.yaw : 0; pitch = r.cam ? r.cam.pitch : -.1;\r
        Object.assign(G, { over: false, paused: true, coins: r.G.coins | 0, falls: r.G.falls | 0, hits: r.G.hits | 0, dist: r.G.dist || 0, left: r.G.left || 0, zone: r.G.zone | 0, time: r.G.time || 0, lava: typeof r.G.lava === 'number' ? r.G.lava : -18 });\r
        G.ch = CH.find(c => c.id === r.ch) || CH[0];\r
        show(); $('hud').classList.add('on'); $('ctrl').classList.add('on'); hudUp();\r
        $('prog').firstChild.style.height = clamp(G.dist / G.goalY * 100, 0, 100) + '%';\r
        say('▶ Tiếp tục leo!'); lastSave = 0; G.paused = false;\r
      }\r
      $('contBtn').onclick = () => { audio(); resumeRun() };\r
      window.__gqFlush = saveRun;\r
      addEventListener('gq:flush', saveRun);\r
      addEventListener('pagehide', saveRun);\r
      document.addEventListener('visibilitychange', () => { if (document.hidden) pause() });\r
      home(); requestAnimationFrame(loop);\r
    })();\r
  <\/script>\r
\r
  <button id="homeBackBtn" type="button" aria-label="Về trang chủ" title="Về trang chủ"><span\r
      aria-hidden="true">&#8592;</span></button>\r
  <script>\r
    (function () {\r
      var b = document.getElementById('homeBackBtn'); if (!b) return;\r
      b.addEventListener('click', function () { try { if (window.parent && window.parent !== window) { window.parent.postMessage({ type: 'quit', data: {} }, '*'); return } } catch (e) { } try { window.location.href = '/' } catch (e) { } })\r
    })();\r
  <\/script>\r
</body>\r
\r
</html>`;export{e as default};
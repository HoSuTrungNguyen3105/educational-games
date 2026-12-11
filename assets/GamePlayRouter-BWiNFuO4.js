const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/PlayGameScreen-vf6yBBsP.js","assets/rolldown-runtime-C0FnF6B9.js","assets/jsx-runtime-CKeovgl0.js","assets/api-D0yEdIup.js","assets/x-BEXBNxn2.js","assets/createLucideIcon-DMZCQHJW.js","assets/index-DkD8By8a.js","assets/react-Dlsnd8OS.js","assets/socket-Drzhwc6i.js","assets/userAuth.store-BsF6_6io.js","assets/preload-helper-C7XEsXvV.js","assets/aiApi-BWnl1er3.js","assets/dressUpAvatar-DCqpWoJM.js","assets/PixelSprite-BOUJqUPW.js","assets/index-Bq2sAiCx.css","assets/AiExplainTrigger-CzoDw4Y0.js","assets/lightbulb-COOQN2IB.js","assets/HtmlGameLoader-C7QSRv2l.js","assets/chevron-up-CDC78rLf.js","assets/injectGameConfig-T9xd22zp.js","assets/gameConfigSchema-Caw9wLrK.js","assets/injectAnswerBridge-DjIAzOrD.js"])))=>i.map(i=>d[i]);
import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{R as r,g as i}from"./api-D0yEdIup.js";import{g as a}from"./x-BEXBNxn2.js";import{t as o}from"./preload-helper-C7XEsXvV.js";import{qt as s}from"./index-DkD8By8a.js";import{u as c}from"./gameConfigSchema-Caw9wLrK.js";var l=e(t(),1),u={"coop/math-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Giải Toán Cùng Nhau — Co-op Math</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --primary: #F59E0B;
      --primary-dark: #D97706;
      --success: #10B981;
      --danger: #EF4444;
      --bg: #0c1222;
      --card: #1a2332;
      --text: #f1f5f9;
      --text-dim: #64748b;
      --accent: #38bdf8;
      --gold: #fbbf24;
    }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      overflow: hidden;
      user-select: none;
    }
    #root {
      height: 100vh;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    button { font-family: inherit; cursor: pointer; border: none; background: none; touch-action: manipulation; }
    .hidden { display: none !important; }
    .font-mono { font-family: 'JetBrains Mono', 'Cascadia Code', monospace; }

    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.5; } }
    @keyframes shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }

    /* ---- HEADER ---- */
    .header { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; background: rgba(12,18,34,0.95); border-bottom: 1px solid rgba(255,255,255,0.06); z-index: 10; flex-shrink: 0; }
    .header .title { font-size: 1rem; font-weight: 700; background: linear-gradient(135deg, var(--gold), var(--primary)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .header .score-box { display: flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 8px; background: rgba(251,191,36,0.1); border: 1px solid rgba(251,191,36,0.2); }
    .header .score-num { font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--gold); font-size: 1rem; }
    .header .timer { font-family: 'JetBrains Mono', monospace; font-size: 1rem; font-weight: 700; color: var(--accent); }
    .header .timer.warning { color: var(--primary); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    /* ---- PLAYER BAR ---- */
    .player-bar { display: flex; justify-content: center; gap: 20px; padding: 10px 16px; background: rgba(26,35,50,0.5); border-bottom: 1px solid rgba(255,255,255,0.04); flex-shrink: 0; }
    .player-card { display: flex; align-items: center; gap: 10px; padding: 8px 16px; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); min-width: 130px; transition: all 0.3s; }
    .player-card.active { border-color: var(--accent); background: rgba(56,189,248,0.08); }
    .player-card .avatar { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem; color: #fff; }
    .player-card .info .name { font-size: 0.85rem; font-weight: 600; }
    .player-card .info .status { font-size: 0.75rem; color: var(--text-dim); }
    .player-card .info .status.solved { color: var(--success); font-weight: 600; }

    /* ---- LEVEL BAR ---- */
    .level-bar { display: flex; align-items: center; justify-content: center; gap: 16px; padding: 8px 16px; flex-shrink: 0; }
    .level-badge { padding: 4px 14px; border-radius: 20px; background: rgba(245,158,11,0.15); color: var(--gold); font-size: 0.8rem; font-weight: 700; }
    .level-progress { display: flex; gap: 4px; align-items: center; }
    .level-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.1); transition: all 0.3s; }
    .level-dot.done { background: var(--success); }
    .level-dot.current { background: var(--gold); box-shadow: 0 0 8px rgba(251,191,36,0.5); }

    /* ---- MATH AREA ---- */
    .math-area { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px; overflow-y: auto; }
    .equation-card { padding: 24px 32px; border-radius: 20px; background: linear-gradient(135deg, rgba(26,35,50,0.8), rgba(36,48,68,0.8)); border: 1px solid rgba(255,255,255,0.08); text-align: center; margin-bottom: 20px; animation: fadeIn 0.3s ease; min-width: 260px; }
    .equation-card .equation { font-size: 2rem; font-weight: 800; font-family: 'JetBrains Mono', monospace; letter-spacing: 2px; margin-bottom: 4px; background: linear-gradient(135deg, var(--gold), var(--accent)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .equation-card .eq-hint { font-size: 0.85rem; color: var(--text-dim); }

    /* ---- INPUT ---- */
    .input-area { width: 100%; max-width: 340px; }
    .input-row { display: flex; gap: 8px; margin-bottom: 8px; }
    .input-row input { flex: 1; padding: 16px; border-radius: 14px; background: var(--card); border: 2px solid rgba(255,255,255,0.08); color: var(--text); font-size: 1.2rem; font-weight: 700; text-align: center; font-family: 'JetBrains Mono', monospace; outline: none; transition: border-color 0.2s; }
    .input-row input:focus { border-color: var(--primary); }
    .input-row input.correct { border-color: var(--success); background: rgba(16,185,129,0.1); }
    .input-row input.wrong { border-color: var(--danger); background: rgba(239,68,68,0.08); animation: shake 0.3s; }
    .input-row input::placeholder { color: rgba(255,255,255,0.15); font-weight: 400; }
    .submit-btn { padding: 16px 24px; border-radius: 14px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff; font-size: 1.1rem; font-weight: 700; transition: all 0.2s; }
    .submit-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(245,158,11,0.3); }
    .submit-btn:disabled { opacity: 0.5; pointer-events: none; }

    /* ---- PROGRESS ---- */
    .progress-row { display: flex; align-items: center; gap: 10px; width: 100%; max-width: 340px; margin-bottom: 16px; }
    .progress-track { flex: 1; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.08); overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 3px; background: linear-gradient(90deg, var(--primary), var(--gold)); transition: width 0.3s ease; }
    .progress-label { font-size: 0.75rem; color: var(--text-dim); font-family: 'JetBrains Mono', monospace; white-space: nowrap; }

    /* ---- COMBO ---- */
    .combo-bar { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 4px 0; flex-shrink: 0; }
    .combo-bar .combo-text { font-size: 0.85rem; font-weight: 700; color: var(--gold); font-family: 'JetBrains Mono', monospace; }

    /* ---- TIMER BAR ---- */
    .timer-bar-wrap { width: 100%; max-width: 340px; height: 4px; background: rgba(255,255,255,0.06); border-radius: 2px; margin-bottom: 16px; overflow: hidden; }
    .timer-bar-fill { height: 100%; border-radius: 2px; background: var(--accent); transition: width 0.1s linear; }

    /* ---- RESULT ---- */
    .result-screen { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; }
    .result-icon { font-size: 4rem; margin-bottom: 16px; }
    .result-title { font-size: 1.5rem; font-weight: 800; margin-bottom: 8px; }
    .result-subtitle { font-size: 0.95rem; color: var(--text-dim); margin-bottom: 24px; }
    .result-stats { display: flex; gap: 16px; margin-bottom: 32px; flex-wrap: wrap; justify-content: center; }
    .result-stat { text-align: center; padding: 16px 20px; border-radius: 14px; background: var(--card); border: 1px solid rgba(255,255,255,0.06); min-width: 100px; }
    .result-stat .num { font-size: 1.6rem; font-weight: 800; font-family: 'JetBrains Mono', monospace; }
    .result-stat .label { font-size: 0.75rem; color: var(--text-dim); margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; }
    .result-btn { padding: 12px 28px; border-radius: 12px; font-size: 0.95rem; font-weight: 700; transition: all 0.2s; }
    .result-btn.primary { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff; }
    .result-btn.secondary { background: var(--card); color: var(--text); border: 1px solid rgba(255,255,255,0.1); }
    .result-btn:hover { transform: translateY(-1px); }

    /* ---- LOBBY ---- */
    .lobby { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; overflow-y: auto; }
    .lobby-icon { font-size: 3.5rem; margin-bottom: 12px; }
    .lobby-title { font-size: 1.4rem; font-weight: 800; margin-bottom: 6px; background: linear-gradient(135deg, var(--gold), var(--primary)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .lobby-subtitle { font-size: 0.85rem; color: var(--text-dim); margin-bottom: 16px; text-align: center; line-height: 1.5; }
    .lobby-btn { padding: 12px 32px; border-radius: 12px; font-size: 0.95rem; font-weight: 700; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff; transition: all 0.2s; }
    .lobby-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(245,158,11,0.3); }
    .lobby-btn:disabled { opacity: 0.5; pointer-events: none; }

    /* ---- COOP PANEL ---- */
    .coop-panel { width: 100%; max-width: 360px; margin-bottom: 16px; }
    .coop-tabs { display: flex; gap: 4px; margin-bottom: 12px; }
    .coop-tab { flex: 1; padding: 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600; text-align: center; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06); color: var(--text-dim); transition: all 0.2s; }
    .coop-tab.active { background: rgba(56,189,248,0.1); border-color: var(--accent); color: var(--accent); }
    .coop-search-row { display: flex; gap: 6px; margin-bottom: 8px; }
    .coop-search-row input { flex: 1; padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); color: var(--text); font-size: 0.85rem; outline: none; }
    .coop-search-row input:focus { border-color: var(--accent); }
    .coop-search-row button { padding: 10px 14px; border-radius: 8px; background: var(--accent); color: #0c1222; font-weight: 700; font-size: 0.8rem; }
    .coop-user-list { max-height: 160px; overflow-y: auto; }
    .coop-user-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 8px; cursor: pointer; transition: background 0.15s; margin-bottom: 4px; }
    .coop-user-item:hover { background: rgba(255,255,255,0.06); }
    .coop-user-item .avatar-sm { width: 32px; height: 32px; border-radius: 50%; background: linear-gradient(135deg, #ff6b6b, #4ecdc4); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.8rem; flex-shrink: 0; color: #fff; }
    .coop-user-item .uinfo { flex: 1; min-width: 0; text-align: left; }
    .coop-user-item .uname { font-size: 0.85rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .coop-user-item .uusername { font-size: 0.7rem; color: var(--text-dim); }
    .coop-invite-btn { padding: 5px 12px; border-radius: 6px; background: var(--success); color: #fff; font-weight: 700; font-size: 0.75rem; flex-shrink: 0; }
    .coop-invite-btn:disabled { opacity: 0.5; }
    .coop-status { padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.8rem; color: var(--text-dim); border-left: 3px solid var(--gold); margin-top: 8px; }
    .coop-join-row { display: flex; gap: 6px; margin-top: 8px; }
    .coop-join-row input { flex: 1; padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); color: var(--text); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 2px; font-family: 'JetBrains Mono', monospace; outline: none; text-align: center; }
    .coop-join-row input:focus { border-color: var(--accent); }
    .coop-join-row button { padding: 10px 14px; border-radius: 8px; background: var(--primary); color: #fff; font-weight: 700; font-size: 0.8rem; }
    .api-status { font-size: 0.75rem; margin-bottom: 12px; text-align: center; }
    .api-status.loading { color: var(--text-dim); }
    .api-status.ok { color: var(--success); }
    .api-status.fallback { color: var(--gold); }
    .api-status.error { color: var(--danger); }

    /* ---- TOAST ---- */
    .toast { position: fixed; top: 16px; left: 50%; transform: translateX(-50%) translateY(-60px); padding: 10px 20px; border-radius: 12px; background: var(--card); border: 1px solid rgba(255,255,255,0.1); font-size: 0.85rem; font-weight: 600; z-index: 999; transition: transform 0.3s ease; box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
    .toast.show { transform: translateX(-50%) translateY(0); }

    @media (max-width: 480px) {
      .equation-card .equation { font-size: 1.5rem; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var _apiBase = '';
      var _authToken = null;
      var _gameId = null;
      var _gameName = 'Giải Toán Co-op';

      var QUESTIONS_PER_ROUND = 10;
      var TIME_PER_Q = 15;
      var CORRECT_PTS = 100;
      var STREAK_FOR_COMBO = 3;
      var COMBO_BONUS = 50;

      var state = {
        screen: 'lobby',
        questions: [],
        questionIdx: 0,
        teamScore: 0,
        streak: 0,
        timer: TIME_PER_Q,
        timerInterval: null,
        player1: { name: 'Bạn', color: '#60a5fa', solved: false, answer: null, isCorrect: false },
        player2: { name: 'Đối thủ', color: '#f472b6', solved: false, answer: null, isCorrect: false },
        bothSolved: false,
        coopMode: false,
        _userId: null,
        totalCorrect: 0,
        totalWrong: 0,
        gameOver: false,
        apiStatus: 'loading',
        gameCode: null
      };

      function toast(msg) {
        var t = document.getElementById('toast');
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }

      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // câu hỏi/bàn/từ mở đầu; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          if ('aiActive' in state) state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      function randInt(a, b) { return Math.floor(coopRandom() * (b - a + 1)) + a; }

      function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }

      function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(coopRandom() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
        return a;
      }

      // ---- LOCAL QUESTION GENERATORS ----
      function genLevel1() {
        var a = randInt(10, 99), b = randInt(1, 50), op = coopRandom() > 0.5 ? '+' : '-';
        if (op === '-' && a < b) { var t = a; a = b; b = t; }
        return { text: a + ' ' + op + ' ' + b + ' = ?', answer: String(op === '+' ? a + b : a - b), hint: 'Phép ' + (op === '+' ? 'cộng' : 'trừ') };
      }
      function genLevel2() {
        var a = randInt(2, 12), b = randInt(2, 12), op = coopRandom() > 0.5 ? '×' : '÷';
        if (op === '×') return { text: a + ' × ' + b + ' = ?', answer: String(a * b), hint: 'Phép nhân' };
        var product = a * b;
        return { text: product + ' ÷ ' + a + ' = ?', answer: String(b), hint: 'Phép chia' };
      }
      function genLevel3() {
        var den = [2, 3, 4, 6, 8][randInt(0, 4)];
        var n1 = randInt(1, den - 1), n2 = randInt(1, den - 1);
        var sum = n1 + n2, g = gcd(sum, den);
        return { text: n1 + '/' + den + ' + ' + n2 + '/' + den + ' = ?', answer: (sum / g) + '/' + (den / g), hint: 'Cộng phân số' };
      }
      function genLevel4() {
        var a = randInt(2, 10), b = randInt(1, 20), x = randInt(1, 15);
        return { text: a + 'x + ' + b + ' = ' + (a * x + b) + ', x = ?', answer: String(x), hint: 'PT bậc 1' };
      }
      function genLevel5() {
        var start = randInt(1, 10), step = randInt(2, 5), seq = [];
        for (var i = 0; i < 4; i++) seq.push(start + step * i);
        return { text: seq.join(', ') + ', ?', answer: String(start + step * 4), hint: 'Quy luật cộng đều' };
      }
      var generators = [genLevel1, genLevel2, genLevel3, genLevel4, genLevel5];

      function generateLocalQuestions(count) {
        var qs = [];
        for (var i = 0; i < count; i++) qs.push(generators[randInt(0, 4)]());
        return qs;
      }

      // ---- FETCH QUESTIONS FROM API ----
      function fetchQuestionsFromAPI() {
        if (!_apiBase || !_authToken || !_gameId) {
          state.apiStatus = 'fallback';
          return Promise.resolve([]);
        }
        state.apiStatus = 'loading';
        var url = _apiBase + '/questions/game/' + _gameId + '?inputMode=input';
        return fetch(url, { headers: { 'Authorization': 'Bearer ' + _authToken } })
          .then(function(r) { return r.json(); })
          .then(function(res) {
            var data = res && res.data ? res.data : res;
            if (!Array.isArray(data) || data.length === 0) { state.apiStatus = 'fallback'; return []; }
            state.apiStatus = 'ok';
            return data.map(function(q) {
              return {
                text: q.text || q.question || q.content || '',
                answer: q.correctAnswer != null ? String(q.correctAnswer) : (q.answer != null ? String(q.answer) : ''),
                hint: q.hint || q.category || '',
                _apiId: q.id
              };
            }).filter(function(q) { return q.text && q.answer; });
          })
          .catch(function() { state.apiStatus = 'error'; return []; });
      }

      function loadQuestions() {
        if (state.apiQuestions && state.apiQuestions.length > 0) {
          return shuffle(state.apiQuestions).slice(0, QUESTIONS_PER_ROUND);
        }
        return generateLocalQuestions(QUESTIONS_PER_ROUND);
      }

      // ---- GAME LOGIC ----
      function startGame() {
        emitCoopStart();
        // Coop 2 máy: dùng câu tự sinh theo seed chung để hai máy trùng
        // câu hỏi; câu từ API mỗi máy tải riêng có thể lệch thứ tự.
        state.questions = state.coopMode ? generateLocalQuestions(10) : loadQuestions();
        state.questionIdx = 0;
        state.teamScore = 0;
        state.streak = 0;
        state.totalCorrect = 0;
        state.totalWrong = 0;
        state.gameOver = false;
        state.screen = 'playing';
        startQuestion();
      }

      function startQuestion() {
        state.player1 = { name: state.player1.name, color: state.player1.color, solved: false, answer: null, isCorrect: false };
        state.player2 = { name: state.player2.name, color: state.player2.color, solved: false, answer: null, isCorrect: false };
        state.bothSolved = false;
        state.timer = TIME_PER_Q;
        render();
        startTimer();
        if (state._pendingPartner && state._pendingPartner.questionIdx === state.questionIdx) {
          var pp = state._pendingPartner; state._pendingPartner = null;
          state.player2.solved = true; state.player2.answer = pp.answer || null; state.player2.isCorrect = pp.isCorrect || false;
          render(); checkBothSolved();
        }
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var fill = document.getElementById('timer-bar-fill');
          if (fill) fill.style.width = (state.timer / TIME_PER_Q * 100) + '%';
          var timerEl = document.getElementById('timer-display');
          if (timerEl) {
            timerEl.textContent = Math.ceil(state.timer) + 's';
            timerEl.className = 'timer font-mono' + (state.timer <= 5 ? ' danger' : state.timer <= 8 ? ' warning' : '');
          }
          if (state.timer <= 0) { clearInterval(state.timerInterval); timeUp(); }
        }, 100);
      }

      function timeUp() {
        if (state.bothSolved) return;
        state.streak = 0;
        state.totalWrong++;
        toast('⏱️ Hết giờ!');
        setTimeout(nextQuestion, 1500);
      }

      function checkAnswer(userAnswer) {
        if (state.player1.solved || state.bothSolved) return;
        var q = state.questions[state.questionIdx];
        var isCorrect = String(userAnswer).trim().toLowerCase() === String(q.answer).trim().toLowerCase();
        state.player1.solved = true;
        state.player1.answer = userAnswer;
        state.player1.isCorrect = isCorrect;
        if (isCorrect) {
          var combo = state.streak >= STREAK_FOR_COMBO ? COMBO_BONUS : 0;
          var pts = CORRECT_PTS + combo + Math.floor(state.timer * 5);
          state.teamScore += pts;
          state.streak++;
          state.totalCorrect++;
          toast('✅ Đúng! +' + pts);
        } else {
          state.streak = 0;
          state.totalWrong++;
          toast('❌ Sai! Đáp án: ' + q.answer);
        }
        var inp = document.getElementById('answer-input');
        if (inp) { inp.classList.add(isCorrect ? 'correct' : 'wrong'); inp.disabled = true; }
        emitCoopMove({ kind: 'answer', answer: userAnswer, isCorrect: isCorrect, questionIdx: state.questionIdx });
        checkBothSolved();
      }

      function checkBothSolved() {
        if (!state.player1.solved) return;
        // In coop, wait for opponent. If no coop, auto-solve opponent.
        if (!state.coopMode) {
          state.player2.solved = true;
          state.player2.isCorrect = true;
        }
        if (!state.player2.solved) return;
        state.bothSolved = true;
        clearInterval(state.timerInterval);
        setTimeout(nextQuestion, 1200);
      }

      function nextQuestion() {
        state.questionIdx++;
        if (state.questionIdx >= state.questions.length) {
          state.screen = 'result';
          state.gameOver = true;
          clearInterval(state.timerInterval);
          postToParent('game-over', {
            score: state.teamScore,
            correct: state.totalCorrect,
            totalQuestions: state.totalCorrect + state.totalWrong,
            timeUsed: 0,
            coinReward: Math.floor(state.teamScore / 10)
          });
          render();
          return;
        }
        startQuestion();
      }

      // ---- RENDER ----
      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var apiStatusHtml = '';
        if (state.apiStatus === 'loading') apiStatusHtml = '<div class="api-status loading">⏳ Đang tải câu hỏi từ hệ thống...</div>';
        else if (state.apiStatus === 'ok') apiStatusHtml = '<div class="api-status ok">✅ Đã tải ' + (state.apiQuestions || []).length + ' câu hỏi từ hệ thống</div>';
        else if (state.apiStatus === 'fallback') apiStatusHtml = '<div class="api-status fallback">🎲 Không có câu hỏi từ hệ thống — dùng câu ngẫu nhiên</div>';
        else apiStatusHtml = '<div class="api-status error">⚠️ Lỗi tải câu hỏi — dùng câu ngẫu nhiên</div>';

        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🔢</div>' +
          '<div class="lobby-title">GIẢI TOÁN CÙNG NHAU</div>' +
          '<div class="lobby-subtitle">Mời bạn cùng giải toán!<br>Hai người cùng nhập đáp án, tích điểm cho đội.</div>' +
          apiStatusHtml +
          '<div class="coop-panel" id="coop-panel">' +
          '<div class="coop-tabs">' +
          '<button class="coop-tab active" id="tab-search">🔍 Tìm bạn</button>' +
          '<button class="coop-tab" id="tab-code">🔑 Vào mã</button>' +
          '</div>' +
          '<div id="coop-content-search">' +
          '<div class="coop-search-row">' +
          '<input type="text" id="coop-search-input" placeholder="Nhập tên bạn cần tìm...">' +
          '<button id="btn-search">Tìm</button>' +
          '</div>' +
          '<div class="coop-user-list" id="coop-user-list"></div>' +
          '</div>' +
          '<div id="coop-content-code" class="hidden">' +
          '<div class="coop-join-row">' +
          '<input type="text" id="coop-code-input" placeholder="MÃ PHÒNG" maxlength="8">' +
          '<button id="btn-join-code">Vào phòng</button>' +
          '</div>' +
          '<div id="coop-code-error" style="color:var(--danger);font-size:0.8rem;margin-top:6px;"></div>' +
          '</div>' +
          '<div id="coop-status"></div>' +
          '</div>' +
          '<button class="lobby-btn" id="btn-start">' + (state.coopMode ? '▶ BẮT ĐẦU' : '▶ CHƠI MỘT MÌNH') + '</button>' +
          '</div>';

        // Tab switching
        document.getElementById('tab-search').onclick = function() {
          this.classList.add('active');
          document.getElementById('tab-code').classList.remove('active');
          document.getElementById('coop-content-search').classList.remove('hidden');
          document.getElementById('coop-content-code').classList.add('hidden');
        };
        document.getElementById('tab-code').onclick = function() {
          this.classList.add('active');
          document.getElementById('tab-search').classList.remove('active');
          document.getElementById('coop-content-code').classList.remove('hidden');
          document.getElementById('coop-content-search').classList.add('hidden');
        };

        // Search
        document.getElementById('btn-search').onclick = function() {
          var q = document.getElementById('coop-search-input').value.trim();
          if (q) postToParent('search-user', { query: q });
        };
        document.getElementById('coop-search-input').addEventListener('keydown', function(e) {
          if (e.key === 'Enter') { var q = this.value.trim(); if (q) postToParent('search-user', { query: q }); }
        });

        // Join by code
        document.getElementById('btn-join-code').onclick = function() {
          var code = document.getElementById('coop-code-input').value.trim().toUpperCase();
          if (!code) return;
          this.textContent = 'Đang vào...';
          this.disabled = true;
          postToParent('join-by-code', { code: code });
        };

        // Start button only enabled when coop
        if (state.coopMode) {
          var startBtn = document.getElementById('btn-start');
          if (startBtn) { startBtn.disabled = false; startBtn.textContent = '▶ BẮT ĐẦU'; }
        }
        document.getElementById('btn-start').onclick = function() {
          startGame();
        };
      }

      function renderPlaying() {
        var q = state.questions[state.questionIdx];
        if (!q) return;
        var progress = ((state.questionIdx + 1) / state.questions.length * 100).toFixed(0);
        var comboHtml = state.streak >= 2 ? '<div class="combo-bar"><span class="combo-text">🔥 Combo x' + state.streak + '!</span></div>' : '';

        root.innerHTML =
          '<div class="header">' +
          '<div class="title">GIẢI TOÁN</div>' +
          '<div class="score-box">⭐ <span class="score-num">' + state.teamScore + '</span></div>' +
          '<div class="timer font-mono" id="timer-display">' + Math.ceil(state.timer) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' +
          renderPlayerTag(state.player1, 1) +
          renderPlayerTag(state.player2, 2) +
          '</div>' +
          '<div class="level-bar">' +
          '<div class="level-badge">Câu ' + (state.questionIdx + 1) + '/' + state.questions.length + '</div>' +
          '</div>' +
          comboHtml +
          '<div class="math-area">' +
          '<div class="equation-card">' +
          '<div class="equation">' + q.text + '</div>' +
          (q.hint ? '<div class="eq-hint">' + q.hint + '</div>' : '') +
          '</div>' +
          '<div class="timer-bar-wrap"><div class="timer-bar-fill" id="timer-bar-fill" style="width:' + (state.timer / TIME_PER_Q * 100) + '%;"></div></div>' +
          '<div class="progress-row">' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + progress + '%;"></div></div>' +
          '<div class="progress-label">' + (state.questionIdx + 1) + '/' + state.questions.length + '</div>' +
          '</div>' +
          '<div class="input-area">' +
          '<div class="input-row">' +
          '<input type="text" id="answer-input" placeholder="Nhập đáp án..." autocomplete="off">' +
          '<button class="submit-btn" id="btn-submit">✓</button>' +
          '</div>' +
          '</div>' +
          '</div>';

        var inp = document.getElementById('answer-input');
        if (inp) {
          inp.focus();
          inp.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); checkAnswer(inp.value); }
          });
        }
        document.getElementById('btn-submit').onclick = function() {
          var inp2 = document.getElementById('answer-input');
          if (inp2) checkAnswer(inp2.value);
        };
      }

      function renderPlayerTag(p, num) {
        var active = num === 1 ? !state.player1.solved : !state.player2.solved;
        var statusText = '';
        if (num === 1) {
          statusText = state.player1.solved ? (state.player1.isCorrect ? '✅ Đúng' : '❌ Sai') : '⏳ Đang giải';
        } else {
          statusText = state.player2.solved ? '✅ xong' : '⏳';
        }
        var cls = active ? ' active' : '';
        return '<div class="player-card' + cls + '">' +
          '<div class="avatar" style="background:' + p.color + ';">' + (p.name[0] || '?') + '</div>' +
          '<div class="info"><div class="name">' + p.name + '</div>' +
          '<div class="status' + (state.player2.solved && num === 2 ? ' solved' : '') + '">' + statusText + '</div></div></div>';
      }

      function renderResult() {
        var totalQ = state.totalCorrect + state.totalWrong;
        var pct = totalQ > 0 ? Math.round(state.totalCorrect / totalQ * 100) : 0;
        var grade, icon;
        if (pct >= 80) { grade = 'Xuất sắc!'; icon = '🏆'; }
        else if (pct >= 60) { grade = 'Tốt lắm!'; icon = '🌟'; }
        else if (pct >= 40) { grade = 'Khá ổn!'; icon = '👍'; }
        else { grade = 'Cố gắng nhé!'; icon = '💪'; }

        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Hoàn thành ' + (state.totalCorrect + state.totalWrong) + ' câu hỏi!</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.teamScore + '</div><div class="label">Điểm</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + state.totalCorrect + '</div><div class="label">Đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + state.totalWrong + '</div><div class="label">Sai</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + Math.floor(state.teamScore / 10) + '</div><div class="label">Xu</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div></div>';

        document.getElementById('btn-home').onclick = function() { state.screen = 'lobby'; state.teamScore = 0; render(); };
        document.getElementById('btn-replay').onclick = function() { startGame(); };
      }

      // ---- MESSAGE HANDLER ----
      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;

        if (e.data.type === 'init' && e.data.data) {
          var d = e.data.data;
          _apiBase = d.apiBase || '';
          _authToken = d.authToken || null;
          _gameId = d.gameId || null;
          _gameName = d.gameName || 'Giải Toán Co-op';
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          applyCoopInit(d);

          // If questions passed from parent, use them
          if (d.questions && d.questions.length > 0) {
            state.apiQuestions = d.questions.map(function(q) {
              return {
                text: q.text || q.question || q.content || '',
                answer: q.correctAnswer != null ? String(q.correctAnswer) : (q.answer != null ? String(q.answer) : ''),
                hint: q.hint || q.category || ''
              };
            }).filter(function(q) { return q.text && q.answer; });
            state.apiStatus = state.apiQuestions.length > 0 ? 'ok' : 'fallback';
          }

          // Fetch from API
          fetchQuestionsFromAPI().then(function(apiQs) {
            if (apiQs.length > 0) state.apiQuestions = apiQs;
            render();
          });

          render();
        }

        else if (e.data.type === 'search-results' && e.data.data) {
          var users = e.data.data.users || [];
          var listEl = document.getElementById('coop-user-list');
          if (!listEl) return;
          listEl.innerHTML = '';
          if (users.length === 0) {
            listEl.innerHTML = '<div style="text-align:center;padding:12px;opacity:0.5;font-size:0.85rem;">Không tìm thấy</div>';
            return;
          }
          users.forEach(function(u) {
            var item = document.createElement('div');
            item.className = 'coop-user-item';
            item.innerHTML =
              '<div class="avatar-sm">' + (u.name || u.username || '?')[0].toUpperCase() + '</div>' +
              '<div class="uinfo"><div class="uname">' + (u.name || u.username) + '</div><div class="uusername">@' + (u.username || '') + '</div></div>';
            var btn = document.createElement('button');
            btn.className = 'coop-invite-btn';
            btn.textContent = 'Mời chơi';
            btn.onclick = function(ev) {
              ev.stopPropagation();
              btn.disabled = true;
              btn.textContent = 'Đang gửi...';
              var code = '';
              var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
              for (var ci = 0; ci < 6; ci++) code += chars[Math.floor(Math.random() * chars.length)];
              state.gameCode = code;
              postToParent('invite-user', { toUserId: u.id, gameId: _gameId, gameName: _gameName, gameCode: code });
              var statusEl = document.getElementById('coop-status');
              if (statusEl) statusEl.innerHTML = '<div class="coop-status">⏳ Đang chờ ' + (u.name || u.username) + '...<br>Mã: <b style="font-family:JetBrains Mono,monospace;letter-spacing:2px;">' + code + '</b></div>';
              listEl.innerHTML = '';
            };
            item.appendChild(btn);
            listEl.appendChild(item);
          });
        }

        else if (e.data.type === 'invite-accepted' && e.data.data) {
          var ad = e.data.data;
          state.coopMode = true;
          state.player2.name = ad.acceptedByName || 'Bạn';
          state.player2.color = '#f472b6';
          var overlay = document.getElementById('coop-panel');
          if (overlay) overlay.innerHTML = '<div class="coop-status" style="border-left-color:var(--success);">🎮 ' + state.player2.name + ' đã tham gia! Nhấn BẮT ĐẦU.</div>';
          var startBtn = document.getElementById('btn-start');
          if (startBtn) { startBtn.disabled = false; startBtn.textContent = '▶ BẮT ĐẦU'; }
          toast('🎮 ' + state.player2.name + ' đã tham gia!');
        }

        else if (e.data.type === 'game-joined' && e.data.data) {
          var jd = e.data.data;
          if (jd.ok) {
            state.coopMode = true;
            state.player2.name = jd.opponentName || 'Bạn';
            var overlay2 = document.getElementById('coop-panel');
            if (overlay2) overlay2.innerHTML = '<div class="coop-status" style="border-left-color:var(--success);">🎮 Đã vào phòng! Nhấn BẮT ĐẦU.</div>';
            var startBtn2 = document.getElementById('btn-start');
            if (startBtn2) { startBtn2.disabled = false; startBtn2.textContent = '▶ BẮT ĐẦU'; }
            toast('🎮 Đã vào phòng!');
          } else {
            var errEl = document.getElementById('coop-code-error');
            if (errEl) errEl.textContent = jd.error || 'Mã phòng không hợp lệ';
            var joinBtn = document.getElementById('btn-join-code');
            if (joinBtn) { joinBtn.textContent = 'Vào phòng'; joinBtn.disabled = false; }
          }
        }

        else if (e.data.type === 'opponent-move' && e.data.data) {
          var om = e.data.data;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          if (om.playerId && om.playerId !== (state._userId || '')) {
            state.coopMode = true;
            state.player2.name = om.playerName || state.player2.name;
            if (om.kind === 'partner-joined') { if (state.screen === 'lobby') render(); return; }
            if (om.kind === 'start') {
              if (state.screen !== 'playing') { _remoteStart = true; startGame(); }
              return;
            }
            if (om.questionIdx != null && om.questionIdx > state.questionIdx) { state._pendingPartner = om; return; }
            if (om.questionIdx != null && om.questionIdx < state.questionIdx) return;
            state.player2.solved = true;
            state.player2.answer = om.answer || null;
            state.player2.isCorrect = om.isCorrect || false;
            render();
            checkBothSolved();
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>`,"coop/memory-team.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Memory Team — Co-op Memorization</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --primary: #EC4899;
      --primary-dark: #DB2777;
      --success: #10B981;
      --danger: #EF4444;
      --bg: #0f172a;
      --card: #1e293b;
      --text: #f1f5f9;
      --text-dim: #94a3b8;
      --accent: #38bdf8;
      --gold: #fbbf24;
    }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      overflow: hidden;
      user-select: none;
    }
    #root {
      height: 100vh;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    button {
      font-family: inherit;
      cursor: pointer;
      border: none;
      background: none;
      touch-action: manipulation;
    }
    .hidden { display: none !important; }
    .font-mono { font-family: 'JetBrains Mono', 'Cascadia Code', monospace; }

    @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.5; } }
    @keyframes matchBounce { 0% { transform: scale(1); } 50% { transform: scale(1.1); } 100% { transform: scale(1); } }
    @keyframes wrongShake { 0%,100% { transform: rotateY(0); } 25% { transform: rotateY(10deg); } 75% { transform: rotateY(-10deg); } }

    /* ---- HEADER ---- */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 16px;
      background: rgba(15, 23, 42, 0.95);
      border-bottom: 1px solid rgba(255,255,255,0.06);
      z-index: 10;
      flex-shrink: 0;
    }
    .header .title {
      font-size: 1rem;
      font-weight: 700;
      background: linear-gradient(135deg, #f472b6, #ec4899);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .header .stats {
      display: flex;
      gap: 12px;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .header .stats span { display: flex; align-items: center; gap: 4px; }
    .header .timer {
      font-family: 'JetBrains Mono', monospace;
      font-size: 1rem;
      font-weight: 700;
      color: var(--accent);
    }
    .header .timer.warning { color: var(--gold); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    /* ---- PLAYER BAR ---- */
    .player-bar {
      display: flex;
      justify-content: center;
      gap: 20px;
      padding: 8px 16px;
      background: rgba(30, 41, 59, 0.5);
      border-bottom: 1px solid rgba(255,255,255,0.04);
      flex-shrink: 0;
    }
    .player-tag {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 10px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.06);
      font-size: 0.85rem;
      font-weight: 600;
      transition: all 0.3s;
    }
    .player-tag.active {
      border-color: var(--accent);
      background: rgba(56, 189, 248, 0.1);
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.15);
    }
    .player-tag .dot { width: 10px; height: 10px; border-radius: 50%; }

    /* ---- BOARD ---- */
    .board-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 12px;
      overflow: hidden;
    }
    .board {
      display: grid;
      gap: 8px;
      width: 100%;
      max-width: 400px;
    }
    .board-4x3 { grid-template-columns: repeat(4, 1fr); }
    .board-4x4 { grid-template-columns: repeat(4, 1fr); }
    .board-5x4 { grid-template-columns: repeat(5, 1fr); }

    .card {
      aspect-ratio: 1;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--card), #2d3a4f);
      border: 2px solid rgba(255,255,255,0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.8rem;
      cursor: pointer;
      transition: all 0.3s;
      position: relative;
      overflow: hidden;
    }
    .card:hover:not(.flipped):not(.matched) {
      border-color: var(--primary);
      transform: translateY(-2px);
    }
    .card .card-face {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s;
      backface-visibility: hidden;
    }
    .card .card-back {
      font-size: 1.4rem;
      color: rgba(255,255,255,0.15);
    }
    .card .card-front {
      transform: rotateY(180deg);
      background: linear-gradient(135deg, rgba(236, 72, 153, 0.15), rgba(139, 92, 246, 0.15));
    }
    .card.flipped {
      transform: rotateY(180deg);
    }
    .card.flipped .card-front {
      transform: rotateY(0);
    }
    .card.flipped .card-back {
      transform: rotateY(-180deg);
    }
    .card.matched {
      border-color: var(--success);
      background: rgba(16, 185, 129, 0.15);
      animation: matchBounce 0.4s ease;
      pointer-events: none;
    }
    .card.wrong {
      animation: wrongShake 0.4s;
      border-color: var(--danger);
    }
    .card .card-emoji {
      font-size: 2rem;
    }
    .card .card-label {
      font-size: 0.65rem;
      color: var(--text-dim);
      position: absolute;
      bottom: 4px;
    }

    /* ---- INFO BAR ---- */
    .info-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: 8px 16px;
      flex-shrink: 0;
    }
    .info-badge {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .info-badge.pairs {
      background: rgba(56, 189, 248, 0.15);
      color: var(--accent);
    }
    .info-badge.moves {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-dim);
    }

    /* ---- RESULT ---- */
    .result-screen {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .result-icon { font-size: 4rem; margin-bottom: 16px; }
    .result-title { font-size: 1.5rem; font-weight: 800; margin-bottom: 8px; }
    .result-subtitle { font-size: 0.95rem; color: var(--text-dim); margin-bottom: 24px; }
    .result-stats {
      display: flex;
      gap: 16px;
      margin-bottom: 32px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .result-stat {
      text-align: center;
      padding: 16px 20px;
      border-radius: 14px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.06);
      min-width: 100px;
    }
    .result-stat .num { font-size: 1.6rem; font-weight: 800; font-family: 'JetBrains Mono', monospace; }
    .result-stat .label { font-size: 0.75rem; color: var(--text-dim); margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; }
    .result-btn {
      padding: 12px 28px;
      border-radius: 12px;
      font-size: 0.95rem;
      font-weight: 700;
      transition: all 0.2s;
    }
    .result-btn.primary { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff; }
    .result-btn.secondary { background: var(--card); color: var(--text); border: 1px solid rgba(255,255,255,0.1); }
    .result-btn:hover { transform: translateY(-1px); }

    /* ---- LOBBY ---- */
    .lobby {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .lobby-icon { font-size: 4rem; margin-bottom: 16px; }
    .lobby-title {
      font-size: 1.5rem;
      font-weight: 800;
      margin-bottom: 8px;
      background: linear-gradient(135deg, #f472b6, #ec4899);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .lobby-subtitle { font-size: 0.9rem; color: var(--text-dim); margin-bottom: 20px; text-align: center; line-height: 1.6; }
    .theme-select {
      display: flex;
      gap: 8px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .theme-btn {
      padding: 10px 16px;
      border-radius: 10px;
      background: var(--card);
      border: 2px solid rgba(255,255,255,0.06);
      color: var(--text-dim);
      font-size: 0.85rem;
      font-weight: 600;
      transition: all 0.2s;
      min-width: 80px;
      text-align: center;
    }
    .theme-btn.selected {
      border-color: var(--primary);
      color: var(--primary);
      background: rgba(236, 72, 153, 0.1);
    }
    .theme-btn:hover:not(:disabled) { border-color: var(--primary); }
    .lobby-btn {
      padding: 14px 40px;
      border-radius: 14px;
      font-size: 1rem;
      font-weight: 700;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: #fff;
      transition: all 0.2s;
    }
    .lobby-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(236, 72, 153, 0.3); }

    /* ---- TOAST ---- */
    .toast {
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%) translateY(-60px);
      padding: 10px 20px;
      border-radius: 12px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.1);
      font-size: 0.85rem;
      font-weight: 600;
      z-index: 999;
      transition: transform 0.3s ease;
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    /* ---- TURN INDICATOR ---- */
    .turn-indicator {
      text-align: center;
      padding: 6px 0;
      font-size: 0.85rem;
      color: var(--text-dim);
      flex-shrink: 0;
    }
    .turn-indicator strong { color: var(--accent); }

    @media (max-width: 480px) {
      .card .card-emoji { font-size: 1.5rem; }
      .board { gap: 6px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var _apiBase = '';
      var _authToken = null;
      var _gameId = null;

      var THEMES = {
        animals: { name: 'Động vật', icon: '🐾', pairs: 8, emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔'] },
        fruits: { name: 'Trái cây', icon: '🍎', pairs: 8, emojis: ['🍎','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍑','🥝','🍒','🥭','🍍','🥥','🍈','🍐'] },
        flags: { name: 'Quốc gia', icon: '🌍', pairs: 8, emojis: ['🇻🇳','🇯🇵','🇰🇷','🇨🇳','🇺🇸','🇬🇧','🇫🇷','🇩🇪','🇮🇹','🇪🇸','🇧🇷','🇷🇺','🇮🇳','🇹🇭','🇲🇾','🇮🇩'] },
        space: { name: 'Vũ trụ', icon: '🚀', pairs: 8, emojis: ['🚀','🛸','🌍','🌙','⭐','☀️','☄️','🪐','🌌','🔭','👽','🛰️','💺','🌃','✨','💫'] },
        food: { name: 'Đồ ăn', icon: '🍕', pairs: 6, emojis: ['🍕','🍔','🍟','🌭','🌮','🌯','🥗','🍣','🍜','🍱','🍙','🍩','🍪','🎂','🍰','🧁'] }
      };

      var state = {
        screen: 'lobby',
        selectedTheme: 'animals',
        cards: [],
        flippedCards: [],
        matchedPairs: 0,
        totalPairs: 8,
        moves: 0,
        score: 0,
        timer: 120,
        timerInterval: null,
        currentPlayer: 1,
        player1: { name: 'Bạn 1', color: '#60a5fa', matched: 0 },
        player2: { name: 'Bạn 2', color: '#f472b6', matched: 0 },
        coopMode: false,
        aiActive: true,
        _userId: null,
        gameOver: false,
        lockBoard: false
      };

      function toast(msg) {
        var t = document.getElementById('toast');
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }

      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // câu hỏi/bàn/từ mở đầu; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          if ('aiActive' in state) state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(coopRandom() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }

      function createBoard(themeId) {
        var theme = THEMES[themeId];
        var numPairs = theme.pairs;
        var emojis = shuffle(theme.emojis).slice(0, numPairs);
        var cards = [];
        emojis.forEach(function(emoji, i) {
          cards.push({ id: i * 2, emoji: emoji, pairId: i, flipped: false, matched: false });
          cards.push({ id: i * 2 + 1, emoji: emoji, pairId: i, flipped: false, matched: false });
        });
        return shuffle(cards);
      }

      function startGame() {
        emitCoopStart({ theme: state.selectedTheme });
        state.cards = createBoard(state.selectedTheme);
        state.totalPairs = THEMES[state.selectedTheme].pairs;
        state.matchedPairs = 0;
        state.moves = 0;
        state.score = 0;
        state.timer = 120;
        state.currentPlayer = (state.coopMode && state._isHost === false) ? 2 : 1;
        state.flippedCards = [];
        state.gameOver = false;
        state.lockBoard = false;
        state.player1.matched = 0;
        state.player2.matched = 0;
        state.screen = 'playing';
        startTimer();
        render();
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 1);
          var timerEl = document.getElementById('timer-display');
          if (timerEl) {
            timerEl.textContent = state.timer + 's';
            timerEl.className = 'timer font-mono' + (state.timer <= 10 ? ' danger' : state.timer <= 20 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            endGame(false);
          }
        }, 1000);
      }

      function flipCard(cardId, remote) {
        if (state.lockBoard || state.gameOver) return;
        // Coop 2 máy: chỉ lật thẻ khi tới lượt mình; thẻ của đồng đội
        // đến qua opponent-move (remote) mới được lật ở lượt của họ.
        if (state.coopMode && !remote && state.currentPlayer !== 1) return;
        if (state.coopMode && remote && state.currentPlayer !== 2) return;
        var card = state.cards.find(function(c) { return c.id === cardId; });
        if (!card || card.flipped || card.matched) return;
        if (state.flippedCards.length >= 2) return;

        card.flipped = true;
        state.flippedCards.push(card);
        if (!remote) emitCoopMove({ kind: 'flip', cardId: cardId });
        render();

        if (state.flippedCards.length === 2) {
          state.moves++;
          state.lockBoard = true;
          var c1 = state.flippedCards[0];
          var c2 = state.flippedCards[1];

          if (c1.pairId === c2.pairId) {
            c1.matched = true;
            c2.matched = true;
            state.matchedPairs++;
            state.score += 100 + Math.floor(state.timer * 2);

            if (state.currentPlayer === 1) state.player1.matched++;
            else state.player2.matched++;

            toast('🎉 Đúng cặp! +' + (100 + Math.floor(state.timer * 2)));

            setTimeout(function() {
              state.flippedCards = [];
              state.lockBoard = false;
              render();

              if (state.matchedPairs >= state.totalPairs) {
                setTimeout(function() { endGame(true); }, 500);
              }
            }, 500);

            if (state.aiActive && state.currentPlayer === 2) {
              setTimeout(function() {
                state.currentPlayer = 1;
                render();
              }, 600);
            }
          } else {
            setTimeout(function() {
              c1.flipped = false;
              c2.flipped = false;
              state.flippedCards = [];
              state.lockBoard = false;
              state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
              render();

              if (state.aiActive && state.currentPlayer === 2) {
                scheduleAIAnswer();
              }
            }, 800);
          }
        }
      }

      function scheduleAIAnswer() {
        setTimeout(function() {
          if (state.screen !== 'playing' || state.gameOver || state.lockBoard) return;
          var unmatched = state.cards.filter(function(c) { return !c.matched && !c.flipped; });
          if (unmatched.length < 2) return;

          var pairs = {};
          unmatched.forEach(function(c) {
            if (!pairs[c.pairId]) pairs[c.pairId] = [];
            pairs[c.pairId].push(c);
          });

          var pairKeys = Object.keys(pairs).filter(function(k) { return pairs[k].length === 2; });
          var chosen;
          if (pairKeys.length > 0 && Math.random() < 0.4) {
            var pk = pairKeys[Math.floor(Math.random() * pairKeys.length)];
            chosen = pairs[pk];
          } else {
            chosen = [unmatched[0], unmatched[1]];
          }

          flipCard(chosen[0].id);
          setTimeout(function() {
            if (state.screen === 'playing' && !state.gameOver) {
              flipCard(chosen[1].id);
            }
          }, 600);
        }, 800);
      }

      function endGame(won) {
        state.gameOver = true;
        clearInterval(state.timerInterval);
        state.screen = 'result';
        var coins = won ? Math.floor(state.score / 10) + 20 : Math.floor(state.score / 10);
        postToParent('game-over', {
          score: state.score,
          correct: state.matchedPairs,
          totalQuestions: state.totalPairs,
          timeUsed: 120 - state.timer,
          coinReward: coins
        });
        render();
      }

      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var themeHtml = Object.keys(THEMES).map(function(key) {
          var t = THEMES[key];
          var sel = state.selectedTheme === key ? ' selected' : '';
          return '<button class="theme-btn' + sel + '" data-theme="' + key + '">' + t.icon + ' ' + t.name + '</button>';
        }).join('');

        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🧠</div>' +
          '<div class="lobby-title">MEMORY TEAM</div>' +
          '<div class="lobby-subtitle">Cùng nhau tìm cặp thẻ giống nhau!<br>Lật 2 thẻ mỗi lượt, tìm đủ cặp để thắng.</div>' +
          '<div style="font-size:0.85rem;color:var(--text-dim);margin-bottom:8px;">Chọn chủ đề:</div>' +
          '<div class="theme-select">' + themeHtml + '</div>' +
          '<button class="lobby-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';

        document.querySelectorAll('.theme-btn').forEach(function(btn) {
          btn.onclick = function() {
            state.selectedTheme = btn.dataset.theme;
            renderLobby();
          };
        });
        document.getElementById('btn-start').onclick = function() { startGame(); };
      }

      function renderPlaying() {
        var theme = THEMES[state.selectedTheme];
        var boardClass = theme.pairs === 6 ? 'board-4x3' : theme.pairs <= 8 ? 'board-4x4' : 'board-5x4';
        var cols = boardClass === 'board-4x3' ? 4 : 4;

        var cardsHtml = state.cards.map(function(card) {
          var cls = 'card';
          if (card.flipped) cls += ' flipped';
          if (card.matched) cls += ' matched';
          return '<div class="' + cls + '" data-card-id="' + card.id + '">' +
            '<div class="card-face card-back">❓</div>' +
            '<div class="card-face card-front"><span class="card-emoji">' + card.emoji + '</span></div>' +
            '</div>';
        }).join('');

        var currentPlayerName = state.currentPlayer === 1 ? state.player1.name : state.player2.name;

        root.innerHTML =
          '<div class="header">' +
          '<div class="title">MEMORY TEAM</div>' +
          '<div class="stats">' +
          '<span>⭐ ' + state.score + '</span>' +
          '<span>🔄 ' + state.moves + '</span>' +
          '</div>' +
          '<div class="timer font-mono" id="timer-display">' + state.timer + 's</div>' +
          '</div>' +
          '<div class="player-bar">' +
          '<div class="player-tag' + (state.currentPlayer === 1 ? ' active' : '') + '">' +
          '<div class="dot" style="background:' + state.player1.color + ';"></div>' +
          state.player1.name + ' (' + state.player1.matched + ')' +
          '</div>' +
          '<div class="player-tag' + (state.currentPlayer === 2 ? ' active' : '') + '">' +
          '<div class="dot" style="background:' + state.player2.color + ';"></div>' +
          state.player2.name + (state.aiActive ? ' 🤖' : '') + ' (' + state.player2.matched + ')' +
          '</div>' +
          '</div>' +
          '<div class="info-bar">' +
          '<div class="info-badge pairs">🃏 ' + state.matchedPairs + '/' + state.totalPairs + ' cặp</div>' +
          '</div>' +
          '<div class="turn-indicator">Lượt của: <strong>' + currentPlayerName + '</strong></div>' +
          '<div class="board-area">' +
          '<div class="board ' + boardClass + '" id="board">' + cardsHtml + '</div>' +
          '</div>';

        document.querySelectorAll('.card').forEach(function(cardEl) {
          cardEl.onclick = function() {
            var id = parseInt(cardEl.dataset.cardId, 10);
            if (!isNaN(id)) flipCard(id);
          };
        });

        if (state.aiActive && state.currentPlayer === 2 && !state.gameOver && state.matchedPairs < state.totalPairs) {
          scheduleAIAnswer();
        }
      }

      function renderResult() {
        var won = state.matchedPairs >= state.totalPairs;
        var icon = won ? '🏆' : '⏱️';
        var title = won ? 'Hoàn thành!' : 'Hết giờ!';
        var subtitle = won ? 'Cả đội đã tìm đủ cặp!' : 'Đã tìm được ' + state.matchedPairs + '/' + state.totalPairs + ' cặp';

        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + title + '</div>' +
          '<div class="result-subtitle">' + subtitle + '</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.score + '</div><div class="label">Điểm</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + state.matchedPairs + '</div><div class="label">Cặp</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--text-dim);">' + state.moves + '</div><div class="label">Lượt lật</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + (state.player1.matched + state.player2.matched) + '</div><div class="label">Đúng</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div>' +
          '</div>';

        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          state.score = 0;
          render();
        };
        document.getElementById('btn-replay').onclick = function() { startGame(); };
      }

      // ---- INIT ----
      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        if (e.data.type === 'init' && e.data.data) {
          var d = e.data.data;
          _apiBase = d.apiBase || '';
          _authToken = d.authToken || null;
          _gameId = d.gameId || null;
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            state.player2.name = d.players[1];
            state.coopMode = true;
            state.aiActive = false;
          }
          applyCoopInit(d);
          render();
        } else if (e.data.type === 'opponent-move' && e.data.data) {
          var om = e.data.data;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          if (om.playerId && om.playerId !== (state._userId || '')) {
            state.coopMode = true;
            state.aiActive = false;
            state.player2.name = om.playerName || 'Bạn';
            if (om.kind === 'partner-joined') { if (state.screen === 'lobby') render(); return; }
            if (om.kind === 'start') {
              if (state.screen === 'playing') return;
              if (om.theme) state.selectedTheme = om.theme;
              _remoteStart = true;
              startGame();
              return;
            }
            if (om.cardId != null) {
              flipCard(om.cardId, true);
            }
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>`,"coop/noi-tu-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Nối Từ Co-op — Thách Thức Từ Vựng</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --primary: #8B5CF6;
      --primary-dark: #7C3AED;
      --success: #10B981;
      --danger: #EF4444;
      --warning: #F59E0B;
      --bg: #0f172a;
      --card: #1e293b;
      --text: #f1f5f9;
      --text-dim: #94a3b8;
      --accent: #38bdf8;
      --gold: #fbbf24;
    }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      overflow: hidden;
      user-select: none;
    }
    #root {
      height: 100vh;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    button {
      font-family: inherit;
      cursor: pointer;
      border: none;
      background: none;
      touch-action: manipulation;
    }
    .hidden { display: none !important; }
    .font-mono { font-family: 'JetBrains Mono', 'Cascadia Code', monospace; }

    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.5; } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }

    /* ---- HEADER ---- */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 16px;
      background: rgba(15, 23, 42, 0.95);
      border-bottom: 1px solid rgba(255,255,255,0.06);
      z-index: 10;
      flex-shrink: 0;
    }
    .header .title {
      font-size: 1rem;
      font-weight: 700;
      background: linear-gradient(135deg, #a78bfa, #8b5cf6);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .header .stats {
      display: flex;
      gap: 12px;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .header .stats span { display: flex; align-items: center; gap: 4px; }
    .header .timer { font-family: 'JetBrains Mono', monospace; font-size: 1rem; font-weight: 700; color: var(--accent); }
    .header .timer.warning { color: var(--warning); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    /* ---- PLAYER BAR ---- */
    .player-bar {
      display: flex;
      justify-content: center;
      gap: 16px;
      padding: 8px 16px;
      background: rgba(30, 41, 59, 0.5);
      border-bottom: 1px solid rgba(255,255,255,0.04);
      flex-shrink: 0;
    }
    .player-tag {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 10px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.06);
      font-size: 0.85rem;
      font-weight: 600;
      transition: all 0.3s;
    }
    .player-tag.active {
      border-color: var(--accent);
      background: rgba(56, 189, 248, 0.1);
      box-shadow: 0 0 12px rgba(56, 189, 248, 0.15);
    }
    .player-tag .dot {
      width: 10px; height: 10px;
      border-radius: 50%;
    }
    .player-tag .lives {
      font-size: 0.8rem;
    }

    /* ---- CHAIN AREA ---- */
    .chain-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 16px;
      overflow-y: auto;
    }
    .chain-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      margin-bottom: 20px;
      width: 100%;
      max-width: 360px;
    }
    .chain-word {
      padding: 12px 28px;
      border-radius: 14px;
      background: var(--card);
      border: 2px solid rgba(255,255,255,0.08);
      font-size: 1.3rem;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      text-align: center;
      animation: fadeIn 0.3s ease;
      position: relative;
    }
    .chain-word.current {
      border-color: var(--accent);
      background: rgba(56, 189, 248, 0.1);
      box-shadow: 0 0 16px rgba(56, 189, 248, 0.2);
    }
    .chain-word.correct {
      border-color: var(--success);
      background: rgba(16, 185, 129, 0.15);
    }
    .chain-word.wrong {
      border-color: var(--danger);
      background: rgba(239, 68, 68, 0.1);
      animation: shake 0.3s;
    }
    .chain-arrow {
      font-size: 1.2rem;
      color: var(--text-dim);
    }
    .chain-hint {
      font-size: 0.85rem;
      color: var(--text-dim);
      margin-top: 4px;
      font-style: italic;
    }

    /* ---- INPUT ---- */
    .input-area {
      width: 100%;
      max-width: 360px;
      padding: 0 0 16px;
    }
    .input-row {
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
    }
    .input-row input {
      flex: 1;
      padding: 14px 16px;
      border-radius: 12px;
      background: var(--card);
      border: 2px solid rgba(255,255,255,0.08);
      color: var(--text);
      font-size: 1.1rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      text-align: center;
      outline: none;
      transition: border-color 0.2s;
    }
    .input-row input:focus { border-color: var(--primary); }
    .input-row input::placeholder { color: rgba(255,255,255,0.2); text-transform: none; font-weight: 400; letter-spacing: 0; }
    .submit-btn {
      padding: 14px 20px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: #fff;
      font-size: 1rem;
      font-weight: 700;
      transition: all 0.2s;
    }
    .submit-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(139, 92, 246, 0.3); }
    .submit-btn:disabled { opacity: 0.5; pointer-events: none; }

    /* ---- WORD SUGGESTIONS ---- */
    .suggestions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: center;
    }
    .sug-btn {
      padding: 6px 14px;
      border-radius: 8px;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.08);
      color: var(--text-dim);
      font-size: 0.8rem;
      font-weight: 600;
      transition: all 0.2s;
    }
    .sug-btn:hover { background: rgba(139, 92, 246, 0.15); border-color: var(--primary); color: var(--text); }

    /* ---- ROUND INFO ---- */
    .round-info {
      text-align: center;
      padding: 8px 16px;
      flex-shrink: 0;
    }
    .round-info .round-text {
      font-size: 0.8rem;
      color: var(--text-dim);
    }
    .round-info .target-text {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--gold);
    }

    /* ---- RESULT ---- */
    .result-screen {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .result-icon { font-size: 4rem; margin-bottom: 16px; }
    .result-title { font-size: 1.5rem; font-weight: 800; margin-bottom: 8px; }
    .result-subtitle { font-size: 0.95rem; color: var(--text-dim); margin-bottom: 24px; }
    .result-stats {
      display: flex;
      gap: 16px;
      margin-bottom: 32px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .result-stat {
      text-align: center;
      padding: 16px 20px;
      border-radius: 14px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.06);
      min-width: 100px;
    }
    .result-stat .num { font-size: 1.6rem; font-weight: 800; font-family: 'JetBrains Mono', monospace; }
    .result-stat .label { font-size: 0.75rem; color: var(--text-dim); margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; }
    .result-btn {
      padding: 12px 28px;
      border-radius: 12px;
      font-size: 0.95rem;
      font-weight: 700;
      transition: all 0.2s;
    }
    .result-btn.primary { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff; }
    .result-btn.secondary { background: var(--card); color: var(--text); border: 1px solid rgba(255,255,255,0.1); }
    .result-btn:hover { transform: translateY(-1px); }

    /* ---- LOBBY ---- */
    .lobby {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .lobby-icon { font-size: 4rem; margin-bottom: 16px; }
    .lobby-title {
      font-size: 1.5rem;
      font-weight: 800;
      margin-bottom: 8px;
      background: linear-gradient(135deg, #a78bfa, #8b5cf6);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .lobby-subtitle { font-size: 0.9rem; color: var(--text-dim); margin-bottom: 24px; text-align: center; line-height: 1.6; }
    .lobby-settings { display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; width: 100%; max-width: 300px; }
    .setting-row { display: flex; align-items: center; justify-content: space-between; }
    .setting-label { font-size: 0.85rem; color: var(--text-dim); }
    .setting-select {
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.1);
      color: var(--text);
      font-size: 0.85rem;
      font-weight: 600;
    }
    .lobby-btn {
      padding: 14px 40px;
      border-radius: 14px;
      font-size: 1rem;
      font-weight: 700;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: #fff;
      transition: all 0.2s;
    }
    .lobby-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(139, 92, 246, 0.3); }

    /* ---- TOAST ---- */
    .toast {
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%) translateY(-60px);
      padding: 10px 20px;
      border-radius: 12px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.1);
      font-size: 0.85rem;
      font-weight: 600;
      z-index: 999;
      transition: transform 0.3s ease;
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    /* ---- INPUT TIME BAR ---- */
    .time-bar {
      width: 100%;
      max-width: 360px;
      height: 4px;
      background: rgba(255,255,255,0.08);
      border-radius: 2px;
      margin-bottom: 12px;
      overflow: hidden;
    }
    .time-bar .fill {
      height: 100%;
      border-radius: 2px;
      background: var(--accent);
      transition: width 0.1s linear;
    }

    @media (max-width: 480px) {
      .chain-word { font-size: 1.1rem; padding: 10px 20px; }
      .result-stats { gap: 10px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var _apiBase = '';
      var _authToken = null;
      var _gameId = null;

      var MAX_ROUNDS = 15;
      var INPUT_TIME = 20;
      var MAX_LIVES = 3;
      var TARGET_WORDS = 20;

      var WORD_DICT = {
        'HỌC': ['HỌC', 'HỌC SINH', 'HỌC TẬP', 'HỌC BÀI', 'HỌC TRƯỜNG'],
        'CÔNG': ['CÔNG VIÊC', 'CÔNG TY', 'CÔNG NGHỆ', 'CÔNG AN', 'CÔNG VIÊN'],
        'NHÀ': ['NHÀ TRƯỜNG', 'NHÀ HÀNG', 'NHÀ SÁCH', 'NHÀ VĂN', 'NHÀ THỜI'],
        'TH𝐁Ọ': ['THẦN', 'THẦN KINH', 'THẦN TÀI', 'THẦN DÂN'],
        'BẠN': ['BẠN BÈ', 'BẠN HỌC', 'BẠN THÂN', 'BẠN GÁI', 'BẠN TRAI'],
        'TRƯỜNG': ['TRƯỜNG HỌC', 'TRƯỜNG HỌC'],
        'SÁCH': ['SÁCH VỞ', 'SÁCH VỞ'],
        'ĐỌC': ['ĐỌC SÁCH', 'ĐỌC HIỂU'],
        'VIẾT': ['VIẾT TẤT'],
        'TOÁN': ['TOÁN HỌC'],
        'ANH': ['ANH NGỮ'],
        'VĂN': ['VĂN HỌC'],
        'LỊCH': ['LỊCH SỬ'],
        'SỬ': ['SỬ HỌC'],
        'HOÁ': ['HOÁ HỌC'],
        'SINH': ['SINH HỌC'],
        'ĐỊA': ['ĐỊA LÝ'],
        'GIÁO': ['GIÁO DỤC'],
        'DỤC': ['DỤC HỌC'],
        'CHUYÊN': ['CHUYÊN NGÀNH'],
        'NGÀNH': ['NGÀNH HỌC'],
        'HỌC': ['HỌC KỲ', 'HỌC PHÍ', 'HỌC THUYẾT', 'HỌC BỔNG'],
        'KỲ': ['KỲ THI', 'KỲ NGHỈ'],
        'THI': ['THI ĐẤU', 'THI CUỐN'],
        'CÚNG': ['CÚNG DẤU'],
        'DẤU': ['DẤU ẤN'],
        'ẤN': ['ẤN TƯỢNG'],
        'ƯỚC': ['ƯỚC MƠ'],
        'MƠ': ['MƠ ƯỚC'],
        'ƯỚC': ['ƯỚC NGUYỆN'],
        'NGUYỆT': ['NGUYỆT ÁNH'],
        'ÁNH': ['ÁNH SÁNG'],
        'SÁNG': ['SÁNG TẠO'],
        'TẠO': ['TẠO DỰNG'],
        'DỰNG': ['DỰNG XÂY'],
        'XÂY': ['XÂY DỰNG'],
        'DỰNG': ['DỰ ÁN'],
        'ÁN': ['ÁN PHẠT'],
        'PHẠT': ['PHẠT TIỀN'],
        'TIỀN': ['TIỀN MẶT'],
        'MẶT': ['MẶT TRỜI'],
        'TRỜI': ['TRỜI MƠ'],
        'MƠ': ['MƠ HỒ'],
        'HỒ': ['HỒ BƠI'],
        'BƠI': ['BƠI LỘI'],
        'LỘI': ['LỘI NGỤC'],
        'NGỤC': ['NGỤC TỤC'],
        'TỤC': ['TỤC LỆ'],
        'LỆ': ['LỆ NHẬT'],
        'NHẬT': ['NHẬT KÝ'],
        'KÝ': ['KÝ ỨC'],
        'ỨC': ['ỨC CHẾ'],
        'CHẾ': ['CHẾ ĐỘ'],
        'ĐỘ': ['ĐỘ NHÂN'],
        'NHÂN': ['NHÂN DÂN'],
        'DÂN': ['DÂN SỐ'],
        'SỐ': ['SỐ LIỆU'],
        'LIỆU': ['LIỆU PHÁP'],
        'PHÁP': ['PHÁP LUẬT'],
        'LUẬT': ['LUẬT PHÁP'],
        'TÀI': ['TÀI NĂNG'],
        'NĂNG': ['NĂNG LƯỢNG'],
        'LƯỢNG': ['LƯỢNG THỰC'],
        'THỰC': ['THỰC HÀNH'],
        'HÀNH': ['HÀNH ĐỘNG'],
        'ĐỘNG': ['ĐỘNG LỰC'],
        'LỰC': ['LỰC LƯỢNG'],
        'LƯỢNG': ['LƯỢNG GIÁC'],
        'GIÁC': ['GIÁC QUAN'],
        'QUAN': ['QUAN TRỌNG'],
        'TRỌNG': ['TRỌNG TÂM'],
        'TÂM': ['TÂM HỌC'],
        'TRÍ': ['TRÍ TUỆ'],
        'TUỆ': ['TUỆ MỘNG'],
        'DŨNG': ['DŨNG CẢM'],
        'CẢM': ['CẢM THỨNG'],
        'THỨNG': ['THỨNG KÝ'],
        'KÝ': ['KÝ ỨC'],
        'CƠ': ['CƠ HỘI'],
        'HỘI': ['HỘI NGHỊ'],
        'NGHỊ': ['NGHỊ XUẤT'],
        'NGHỈ': ['NGHỈ MÁT'],
        'MÁT': ['MÁT MẺ'],
        'MẺ': ['MẺ NHÀ'],
        'NHÀ': ['NHÀ NƯỚC'],
        'NƯỚC': ['NƯỚC NGOÀI'],
        'NGOÀI': ['NGOÀI TRỜI'],
        'TRỜI': ['TRỜI CAO'],
        'CAO': ['CAO NGUYÊN'],
        'NGUYÊN': ['NGUYÊN TẮC'],
        'TẮC': ['TẮC NGHẼN'],
        'NGHẼN': ['NGHẼN MẠCH'],
        'MẠCH': ['MẠCH MÁU'],
        'MÁU': ['MÁU MIỆNG'],
        'MIỆNG': ['MIỆNG MIỆNG'],
        'TỪ': ['TỪ ĐIỂN'],
        'ĐIỂN': ['ĐIỂN HÌNH'],
        'HÌNH': ['HÌNH ẢNH'],
        'ẢNH': ['ẢNH CHỤP'],
        'CHỤP': ['CHỤP ẢNH'],
        'ẢNH': ['ẢNH HƯỚNG'],
        'HƯỚNG': ['HƯỚNG DẪN'],
        'DẪN': ['DẪN ĐẦU'],
        'ĐẦU': ['ĐẦU ĐỂU'],
        'ĐỂU': ['ĐỂU TRÁI'],
        'TRÁI': ['TRÁI NGƯỢC'],
        'NGƯỢC': ['NGƯỢC LẠI'],
        'LẠI': ['LẠI NHẬP'],
        'NHẬP': ['NHẬP HỌC'],
        'HỌC': ['HỌC VIÊN'],
        'VIÊN': ['VIÊN CHỨC'],
        'CHỨC': ['CHỨC NĂNG'],
        'NĂNG': ['NĂNG SUẤT'],
        'SUẤT': ['SUẤT ĂN'],
        'ĂN': ['ĂN UỐNG'],
        'UỐNG': ['UỐNG NƯỚC'],
        'NƯỚC': ['NƯỚC RƠI'],
        'RƠI': ['RƠI VÀO'],
        'VÀO': ['VÀO MÙA'],
        'MÙA': ['MÙA XUÂN'],
        'XUÂN': ['XUÂN NAM'],
        'NAM': ['NAM BẮC'],
        'BẮC': ['BẮC BỘ'],
        'BỘ': ['BỘ PHẬN'],
        'PHẬN': ['PHẬN SỰ'],
        'SỰ': ['SỰ KIỆN'],
        'KIỆN': ['KIỆN TỤC'],
        'TỤC': ['TỤC LỆ']
      };

      var state = {
        screen: 'lobby',
        words: [],
        currentIdx: 0,
        score: 0,
        lives: MAX_LIVES,
        timer: INPUT_TIME,
        timerInterval: null,
        player1: { name: 'Bạn 1', color: '#60a5fa' },
        player2: { name: 'Bạn 2', color: '#f472b6' },
        currentPlayer: 1,
        totalWords: 0,
        coopMode: false,
        aiActive: true,
        _userId: null,
        gameOver: false
      };

      var aiTimeout = null;

      function toast(msg) {
        var t = document.getElementById('toast');
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }

      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // câu hỏi/bàn/từ mở đầu; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          if ('aiActive' in state) state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      function randomWord() {
        var keys = Object.keys(WORD_DICT);
        return keys[Math.floor(coopRandom() * keys.length)];
      }

      function getStartingWord() {
        return randomWord();
      }

      function getWordHint(word) {
        var possibilities = WORD_DICT[word];
        if (possibilities && possibilities.length > 0) {
          var filtered = possibilities.filter(function(w) { return w !== word; });
          if (filtered.length > 0) return filtered[0];
        }
        var keys = Object.keys(WORD_DICT);
        for (var i = 0; i < keys.length; i++) {
          if (keys[i].startsWith(word.slice(-1))) return keys[i];
        }
        return word;
      }

      function findValidWord(prevWord) {
        var lastChar = prevWord.slice(-1);
        var matches = [];
        var keys = Object.keys(WORD_DICT);
        for (var i = 0; i < keys.length; i++) {
          if (keys[i].startsWith(lastChar)) {
            matches.push(keys[i]);
          }
        }
        if (matches.length > 0) return matches[Math.floor(Math.random() * matches.length)];
        return randomWord();
      }

      function validateWord(word) {
        return word && word.length > 0 && /^[A-ZÀ-Ỹ\\s]+$/i.test(word);
      }

      function startGame() {
         emitCoopStart();
         clearTimeout(aiTimeout);
        state.words = [];
        state.currentIdx = 0;
        state.score = 0;
        state.lives = MAX_LIVES;
        state.totalWords = 0;
        state.gameOver = false;
        state.currentPlayer = (state.coopMode && state._isHost === false) ? 2 : 1;
        var start = getStartingWord();
        state.words.push(start);
        state.screen = 'playing';
        startTimer();
        render();
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timer = INPUT_TIME;
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var fill = document.getElementById('timer-fill');
          if (fill) fill.style.width = (state.timer / INPUT_TIME * 100) + '%';
          var timerEl = document.getElementById('timer-display');
          if (timerEl) {
            timerEl.textContent = Math.ceil(state.timer) + 's';
            timerEl.className = 'timer font-mono' + (state.timer <= 5 ? ' danger' : state.timer <= 10 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            timeUp();
          }
        }, 100);
      }

      function timeUp() {
        state.lives--;
        state.totalWords = state.words.length;
        if (state.lives <= 0) {
          state.gameOver = true;
          state.screen = 'result';
          postToParent('game-over', {
            score: state.score,
            correct: state.totalWords,
            totalQuestions: state.totalWords,
            timeUsed: 0,
            coinReward: Math.floor(state.score / 10)
          });
          render();
          return;
        }
        toast('⏱️ Hết giờ! Mất 1 mạng');
        nextWord();
      }

      function submitWord(word) {
        var w = word.trim().toUpperCase();
        if (!validateWord(w)) {
          toast('❌ Từ không hợp lệ!');
          return;
        }
        var prev = state.words[state.words.length - 1];
        var lastChar = prev.slice(-1);
        if (!w.startsWith(lastChar)) {
          state.lives--;
          toast('❌ Từ phải bắt đầu bằng "' + lastChar + '"! Mất 1 mạng');
          shakeInput();
          if (state.lives <= 0) {
            state.gameOver = true;
            clearInterval(state.timerInterval);
            state.totalWords = state.words.length;
            state.screen = 'result';
            postToParent('game-over', {
              score: state.score,
              correct: state.totalWords,
              totalQuestions: state.totalWords,
              timeUsed: 0,
              coinReward: Math.floor(state.score / 10)
            });
            render();
            return;
          }
          renderLives();
          return;
        }
        state.words.push(w);
        emitCoopMove({ kind: 'word', word: w, score: state.score + 10 + Math.floor(state.timer) });
        state.score += 10 + Math.floor(state.timer);
        state.totalWords = state.words.length;
        state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
        toast('✅ +' + (10 + Math.floor(state.timer)) + ' điểm!');
        if (state.totalWords >= TARGET_WORDS) {
          state.gameOver = true;
          state.screen = 'result';
          clearInterval(state.timerInterval);
          postToParent('game-over', {
            score: state.score,
            correct: state.totalWords,
            totalQuestions: state.totalWords,
            timeUsed: 0,
            coinReward: Math.floor(state.score / 10)
          });
          render();
          return;
        }
        render();
        startTimer();
        if (state.aiActive && state.currentPlayer === 2) scheduleAIAnswer();
      }

      function nextWord() {
        var prev = state.words[state.words.length - 1];
        var next = findValidWord(prev);
        state.words.push(next);
        state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
        render();
        startTimer();
        if (state.aiActive && state.currentPlayer === 2) scheduleAIAnswer();
      }

     function scheduleAIAnswer() {
  clearTimeout(aiTimeout);              // hủy lịch cũ nếu có
  var turnLen = state.words.length;     // đánh dấu lượt hiện tại
  aiTimeout = setTimeout(function() {
    aiTimeout = null;
    if (state.screen !== 'playing' || state.gameOver) return;
    if (state.currentPlayer !== 2 || state.words.length !== turnLen) return; // lượt đã đổi thì bỏ qua

    var prev = state.words[state.words.length - 1];
    var lastChar = prev.slice(-1);
    var matches = Object.keys(WORD_DICT).filter(function(k) { return k.startsWith(lastChar); });
    var answer = matches.length > 0
      ? matches[Math.floor(Math.random() * matches.length)]
      : prev + 'ĐỜI';

    state.words.push(answer);
    state.score += 5;
    state.totalWords = state.words.length;
    state.currentPlayer = 1;
    toast('🤖 AI nối: ' + answer);

    if (state.totalWords >= TARGET_WORDS) {
      state.gameOver = true;
      state.screen = 'result';
      clearInterval(state.timerInterval);
      postToParent('game-over', {
        score: state.score,
        correct: state.totalWords,
        totalQuestions: state.totalWords,
        timeUsed: 0,
        coinReward: Math.floor(state.score / 10)
      });
      render();
      return;
    }
    render();
    startTimer();
  }, 1500 + Math.random() * 2000);
}

      function shakeInput() {
        var inp = document.getElementById('word-input');
        if (inp) {
          inp.style.animation = 'shake 0.3s';
          setTimeout(function() { inp.style.animation = ''; }, 300);
        }
      }

      function renderLives() {
        var el = document.getElementById('lives-display');
        if (el) el.textContent = '❤️'.repeat(state.lives) + '🖤'.repeat(Math.max(0, MAX_LIVES - state.lives));
      }

      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🔤</div>' +
          '<div class="lobby-title">NỐI TỪ CO-OP</div>' +
          '<div class="lobby-subtitle">Cùng nhau nối từ!<br>Từ tiếp phải bắt đầu bằng chữ cái cuối<br>của từ trước đó.<br><br>⏱️ ' + INPUT_TIME + 's mỗi lượt · ❤️ ' + MAX_LIVES + ' mạng · 🎯 ' + TARGET_WORDS + ' từ</div>' +
          '<div class="lobby-settings">' +
          '<div class="setting-row"><span class="setting-label">Người chơi</span><span style="color:var(--accent);font-weight:600;">vs AI Bot</span></div>' +
          '</div>' +
          '<button class="lobby-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';

        document.getElementById('btn-start').onclick = function() { startGame(); };
      }

      function renderPlaying() {
        var prevWord = state.words[state.words.length - 1];
        var lastChar = prevWord.slice(-1);
        var progress = Math.min(state.totalWords / TARGET_WORDS * 100, 100);
        var p1Active = state.currentPlayer === 1;
        var currentName = p1Active ? state.player1.name : state.player2.name;

        var wordsHtml = '';
        var startIdx = Math.max(0, state.words.length - 4);
        for (var i = startIdx; i < state.words.length; i++) {
          var w = state.words[i];
          var isCurrent = i === state.words.length - 1;
          if (i > startIdx) wordsHtml += '<div class="chain-arrow">↓</div>';
          wordsHtml += '<div class="chain-word' + (isCurrent ? ' current' : '') + '">' + w + '</div>';
        }

        root.innerHTML =
          '<div class="header">' +
          '<div class="title">NỐI TỪ</div>' +
          '<div class="stats">' +
          '<span>⭐ <span id="score-display">' + state.score + '</span></span>' +
          '<span id="lives-display">❤️'.repeat(state.lives) + '🖤'.repeat(Math.max(0, MAX_LIVES - state.lives)) + '</span>' +
          '</div>' +
          '<div class="timer font-mono" id="timer-display">' + Math.ceil(state.timer) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' +
          '<div class="player-tag' + (p1Active ? ' active' : '') + '">' +
          '<div class="dot" style="background:' + state.player1.color + ';"></div>' +
          state.player1.name +
          '</div>' +
          '<div class="player-tag' + (!p1Active ? ' active' : '') + '">' +
          '<div class="dot" style="background:' + state.player2.color + ';"></div>' +
          state.player2.name +
          (state.aiActive ? ' 🤖' : '') +
          '</div>' +
          '</div>' +
          '<div class="round-info">' +
          '<div class="target-text">🎯 Từ #' + (state.totalWords + 1) + ' / ' + TARGET_WORDS + '</div>' +
          '<div class="time-bar"><div class="fill" id="timer-fill" style="width:' + (state.timer / INPUT_TIME * 100) + '%;"></div></div>' +
          '</div>' +
          '<div class="chain-area">' +
          '<div class="chain-container" id="chain-container">' + wordsHtml + '</div>' +
          '<div class="chain-hint">Từ tiếp phải bắt đầu bằng chữ "<strong style="color:var(--accent);">' + lastChar + '</strong>"</div>' +
          '</div>' +
          '<div class="input-area" style="padding:16px;">' +
          '<div style="text-align:center;font-size:0.85rem;color:var(--text-dim);margin-bottom:8px;">' + currentName + ' nhập từ:</div>' +
          '<div class="input-row">' +
          '<input type="text" id="word-input" placeholder="Nhập từ bắt đầu bằng ' + lastChar + '..." autocomplete="off" maxlength="20" ' + (!p1Active && (state.aiActive || state.coopMode) ? 'disabled' : '') + '>' +
          '<button class="submit-btn" id="btn-submit"' + (!p1Active && (state.aiActive || state.coopMode) ? ' disabled' : '') + '>✓</button>' +
          '</div>' +
          '</div>';

        var inp = document.getElementById('word-input');
        if (inp && !inp.disabled) {
          inp.focus();
          inp.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitWord(inp.value);
            }
          });
        }

        document.getElementById('btn-submit').onclick = function() {
          var inp2 = document.getElementById('word-input');
          if (inp2) submitWord(inp2.value);
        };

        // if (state.aiActive && state.currentPlayer === 2) scheduleAIAnswer();
      }

      function renderResult() {
        var grade, icon;
        if (state.totalWords >= TARGET_WORDS) { grade = 'Hoàn thành xuất sắc!'; icon = '🏆'; }
        else if (state.totalWords >= 15) { grade = 'Tuyệt vời!'; icon = '🌟'; }
        else if (state.totalWords >= 10) { grade = 'Khá tốt!'; icon = '👍'; }
        else { grade = 'Cố gắng hơn nhé!'; icon = '💪'; }

        var lastWords = state.words.slice(-5).map(function(w) {
          return '<div style="padding:6px 14px;border-radius:8px;background:rgba(255,255,255,0.06);font-size:0.85rem;font-weight:600;letter-spacing:1px;">' + w + '</div>';
        }).join('<div style="color:var(--text-dim);font-size:0.8rem;">→</div>');

        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Đã nối được ' + state.totalWords + ' từ liên tiếp!</div>' +
          '<div style="display:flex;gap:4px;align-items:center;margin-bottom:20px;flex-wrap:wrap;justify-content:center;">' + lastWords + '</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.score + '</div><div class="label">Điểm</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + state.totalWords + '</div><div class="label">Từ</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + (MAX_LIVES - state.lives) + '</div><div class="label">Lỗi</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + Math.floor(state.score / 10) + '</div><div class="label">Xu</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div>' +
          '</div>';

        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          render();
        };
        document.getElementById('btn-replay').onclick = function() { startGame(); };
      }

      // ---- INIT ----
      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        if (e.data.type === 'init' && e.data.data) {
          var d = e.data.data;
          _apiBase = d.apiBase || '';
          _authToken = d.authToken || null;
          _gameId = d.gameId || null;
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            state.player2.name = d.players[1];
            state.coopMode = true;
            state.aiActive = false;
          }
          applyCoopInit(d);
          render();
        } else if (e.data.type === 'opponent-move' && e.data.data) {
          var om = e.data.data;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          if (om.playerId && om.playerId !== (state._userId || '')) {
            state.coopMode = true;
            state.aiActive = false;
            clearTimeout(aiTimeout);
            state.player2.name = om.playerName || 'Bạn';
            if (om.kind === 'partner-joined') { if (state.screen === 'lobby') render(); return; }
            if (om.kind === 'start') {
              if (state.screen !== 'playing') { _remoteStart = true; startGame(); }
              return;
            }
            if (om.word) {
              state.words.push(om.word.toUpperCase());
              if (typeof om.score === 'number') state.score = om.score;
              state.totalWords = state.words.length;
              state.currentPlayer = 1;
              if (state.totalWords >= TARGET_WORDS) {
                state.gameOver = true;
                state.screen = 'result';
                clearInterval(state.timerInterval);
                render();
                return;
              }
              render();
              startTimer();
            }
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>`,"coop/quiz-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Quiz Co-op — Trả Lời Cùng Nhau</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --primary: #6C63FF;
      --primary-dark: #5046e5;
      --success: #10B981;
      --danger: #EF4444;
      --warning: #F59E0B;
      --bg: #0f172a;
      --card: #1e293b;
      --card-light: #334155;
      --text: #f1f5f9;
      --text-dim: #94a3b8;
      --accent: #38bdf8;
      --gold: #fbbf24;
    }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--text);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      overflow: hidden;
      user-select: none;
    }
    #root {
      height: 100vh;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    button {
      font-family: inherit;
      cursor: pointer;
      border: none;
      background: none;
      touch-action: manipulation;
    }
    .hidden { display: none !important; }
    .font-mono { font-family: 'JetBrains Mono', 'Cascadia Code', monospace; }

    /* ---- HEADER ---- */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 16px;
      background: rgba(15, 23, 42, 0.95);
      border-bottom: 1px solid rgba(255,255,255,0.06);
      z-index: 10;
      flex-shrink: 0;
    }
    .header .title {
      font-size: 1rem;
      font-weight: 700;
      background: linear-gradient(135deg, var(--accent), var(--primary));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .header .team-score {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.95rem;
      font-weight: 600;
    }
    .header .team-score .score-num {
      color: var(--gold);
      font-family: 'JetBrains Mono', monospace;
      font-size: 1.1rem;
    }
    .header .timer {
      font-family: 'JetBrains Mono', monospace;
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--accent);
      min-width: 50px;
      text-align: right;
    }
    .header .timer.warning { color: var(--warning); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    @keyframes pulse { from { opacity: 1; } to { opacity: 0.5; } }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes scaleIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
    @keyframes correctFlash { 0% { background: var(--success); } 100% { background: transparent; } }
    @keyframes wrongFlash { 0% { background: var(--danger); } 100% { background: transparent; } }

    /* ---- PLAYER BAR ---- */
    .player-bar {
      display: flex;
      justify-content: center;
      gap: 24px;
      padding: 10px 16px;
      background: rgba(30, 41, 59, 0.5);
      border-bottom: 1px solid rgba(255,255,255,0.04);
      flex-shrink: 0;
    }
    .player-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px;
      border-radius: 12px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.06);
      min-width: 140px;
      transition: all 0.3s;
    }
    .player-card.active {
      border-color: var(--accent);
      background: rgba(56, 189, 248, 0.1);
      box-shadow: 0 0 16px rgba(56, 189, 248, 0.15);
    }
    .player-card .avatar {
      width: 36px; height: 36px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 0.85rem;
      flex-shrink: 0;
      color: #fff;
    }
    .player-card .info { text-align: left; }
    .player-card .info .name { font-size: 0.85rem; font-weight: 600; }
    .player-card .info .pts { font-size: 0.75rem; color: var(--gold); font-family: 'JetBrains Mono', monospace; }
    .player-card .status-icon { font-size: 1.1rem; }

    /* ---- PROGRESS BAR ---- */
    .progress-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      flex-shrink: 0;
    }
    .progress-bar .track {
      flex: 1;
      height: 6px;
      border-radius: 3px;
      background: rgba(255,255,255,0.08);
      overflow: hidden;
    }
    .progress-bar .fill {
      height: 100%;
      border-radius: 3px;
      background: linear-gradient(90deg, var(--primary), var(--accent));
      transition: width 0.4s ease;
    }
    .progress-bar .label {
      font-size: 0.75rem;
      color: var(--text-dim);
      font-family: 'JetBrains Mono', monospace;
      white-space: nowrap;
    }

    /* ---- QUESTION AREA ---- */
    .question-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px;
      overflow-y: auto;
    }
    .question-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 14px;
      border-radius: 20px;
      background: rgba(108, 99, 255, 0.15);
      color: var(--accent);
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 12px;
    }
    .question-text {
      font-size: 1.3rem;
      font-weight: 700;
      text-align: center;
      line-height: 1.5;
      margin-bottom: 24px;
      max-width: 500px;
    }
    .options-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      width: 100%;
      max-width: 500px;
    }
    .option-btn {
      padding: 14px 16px;
      border-radius: 14px;
      background: var(--card);
      border: 2px solid rgba(255,255,255,0.08);
      color: var(--text);
      font-size: 1rem;
      font-weight: 600;
      text-align: center;
      transition: all 0.2s;
      position: relative;
      overflow: hidden;
    }
    .option-btn:hover:not(:disabled) {
      border-color: var(--primary);
      background: rgba(108, 99, 255, 0.12);
      transform: translateY(-1px);
    }
    .option-btn:active:not(:disabled) { transform: scale(0.97); }
    .option-btn.correct {
      border-color: var(--success);
      background: rgba(16, 185, 129, 0.2);
      color: var(--success);
    }
    .option-btn.wrong {
      border-color: var(--danger);
      background: rgba(239, 68, 68, 0.15);
      color: var(--danger);
    }
    .option-btn.disabled { opacity: 0.4; pointer-events: none; }
    .option-btn .option-letter {
      position: absolute;
      top: 6px; left: 10px;
      font-size: 0.7rem;
      opacity: 0.5;
    }

    /* ---- ANSWER STATUS ---- */
    .answer-status {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 16px;
      font-size: 0.85rem;
      color: var(--text-dim);
    }
    .answer-status .dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: var(--text-dim);
    }
    .answer-status .dot.answered { background: var(--success); }
    .answer-status .dot.waiting { background: var(--warning); animation: pulse 1s infinite; }

    /* ---- RESULT SCREEN ---- */
    .result-screen {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .result-icon { font-size: 4rem; margin-bottom: 16px; }
    .result-title {
      font-size: 1.6rem;
      font-weight: 800;
      margin-bottom: 8px;
    }
    .result-subtitle {
      font-size: 1rem;
      color: var(--text-dim);
      margin-bottom: 24px;
    }
    .result-stats {
      display: flex;
      gap: 20px;
      margin-bottom: 32px;
    }
    .result-stat {
      text-align: center;
      padding: 16px 20px;
      border-radius: 16px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.06);
    }
    .result-stat .num {
      font-size: 1.8rem;
      font-weight: 800;
      font-family: 'JetBrains Mono', monospace;
    }
    .result-stat .label {
      font-size: 0.75rem;
      color: var(--text-dim);
      margin-top: 4px;
    }
    .result-buttons {
      display: flex;
      gap: 12px;
    }
    .result-btn {
      padding: 12px 28px;
      border-radius: 12px;
      font-size: 0.95rem;
      font-weight: 700;
      transition: all 0.2s;
    }
    .result-btn.primary {
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: #fff;
    }
    .result-btn.secondary {
      background: var(--card);
      color: var(--text);
      border: 1px solid rgba(255,255,255,0.1);
    }
    .result-btn:hover { transform: translateY(-1px); }

    /* ---- LOBBY ---- */
    .lobby {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .lobby-icon { font-size: 4rem; margin-bottom: 16px; }
    .lobby-title {
      font-size: 1.6rem;
      font-weight: 800;
      margin-bottom: 8px;
      background: linear-gradient(135deg, var(--accent), var(--primary));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .lobby-subtitle {
      font-size: 0.9rem;
      color: var(--text-dim);
      margin-bottom: 24px;
      text-align: center;
    }
    .lobby-players {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .lobby-player {
      width: 80px;
      text-align: center;
    }
    .lobby-player .avatar-lg {
      width: 56px; height: 56px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 1.4rem;
      margin: 0 auto 8px;
      border: 2px solid rgba(255,255,255,0.1);
      transition: all 0.3s;
    }
    .lobby-player.ready .avatar-lg {
      border-color: var(--success);
      box-shadow: 0 0 12px rgba(16, 185, 129, 0.3);
    }
    .lobby-player .pname { font-size: 0.8rem; font-weight: 600; }
    .lobby-player .pstatus { font-size: 0.7rem; color: var(--text-dim); }

    .lobby-subject {
      display: flex;
      gap: 8px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .subject-btn {
      padding: 8px 18px;
      border-radius: 10px;
      font-size: 0.85rem;
      font-weight: 600;
      background: var(--card);
      border: 2px solid rgba(255,255,255,0.08);
      color: var(--text-dim);
      transition: all 0.2s;
    }
    .subject-btn.selected {
      border-color: var(--accent);
      color: var(--accent);
      background: rgba(56, 189, 248, 0.1);
    }
    .subject-btn:hover:not(:disabled) { border-color: var(--primary); }

    .lobby-btn {
      padding: 14px 40px;
      border-radius: 14px;
      font-size: 1rem;
      font-weight: 700;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: #fff;
      transition: all 0.2s;
    }
    .lobby-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(108, 99, 255, 0.3); }
    .lobby-btn:disabled { opacity: 0.5; pointer-events: none; }

    /* ---- TOAST ---- */
    .toast {
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%) translateY(-60px);
      padding: 10px 20px;
      border-radius: 12px;
      background: var(--card);
      border: 1px solid rgba(255,255,255,0.1);
      font-size: 0.85rem;
      font-weight: 600;
      z-index: 999;
      transition: transform 0.3s ease;
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    /* ---- ANSWERED MARKERS ---- */
    .player-answered {
      position: absolute;
      bottom: 6px;
      right: 8px;
      font-size: 0.7rem;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 6px;
    }
    .player-answered.p1 { color: #60a5fa; }
    .player-answered.p2 { color: #f472b6; }

    /* ---- COMBO ---- */
    .combo-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 6px 0;
      flex-shrink: 0;
    }
    .combo-bar .combo-text {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--gold);
      font-family: 'JetBrains Mono', monospace;
    }

    /* ---- RESPONSIVE ---- */
    @media (max-width: 480px) {
      .options-grid { grid-template-columns: 1fr; gap: 8px; }
      .question-text { font-size: 1.1rem; }
      .result-stats { flex-direction: column; gap: 12px; }
      .player-bar { gap: 10px; padding: 8px 10px; }
      .player-card { min-width: 120px; padding: 6px 10px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>

  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var _apiBase = '';
      var _authToken = null;
      var _gameId = null;
      var _gameName = 'Quiz Co-op';

      var TIMER_PER_Q = 15;
      var TOTAL_QUESTIONS = 10;
      var CORRECT_PTS = 100;
      var COMBO_BONUS = 50;
      var STREAK_FOR_COMBO = 3;

      var SUBJECTS = [
        { id: 'math', name: 'Toán', icon: '📐' },
        { id: 'english', name: 'Tiếng Anh', icon: '🔤' },
        { id: 'science', name: 'Khoa học', icon: '🔬' },
        { id: 'history', name: 'Lịch sử', icon: '📜' },
        { id: 'general', name: 'Tổng hợp', icon: '🧠' }
      ];

      var SAMPLE_QUESTIONS = {
        math: [
          { q: '15 × 6 = ?', opts: ['80', '90', '96', '85'], correct: 1 },
          { q: '25 × 4 = ?', opts: ['100', '90', '110', '80'], correct: 0 },
          { q: '36 ÷ 9 = ?', opts: ['3', '4', '5', '6'], correct: 1 },
          { q: '125 + 275 = ?', opts: ['380', '400', '420', '450'], correct: 1 },
          { q: '7² = ?', opts: ['42', '49', '56', '64'], correct: 1 },
          { q: '√144 = ?', opts: ['11', '12', '13', '14'], correct: 1 },
          { q: '3/4 + 1/4 = ?', opts: ['4/8', '1', '2/4', '3/8'], correct: 1 },
          { q: '20% của 150 = ?', opts: ['25', '30', '35', '40'], correct: 1 },
          { q: '18 × 5 = ?', opts: ['80', '85', '90', '95'], correct: 2 },
          { q: '1000 - 375 = ?', opts: ['525', '575', '625', '675'], correct: 2 },
        ],
        english: [
          { q: 'What is the past tense of "go"?', opts: ['goed', 'went', 'gone', 'going'], correct: 1 },
          { q: '"Beautiful" means...', opts: ['Xấu', 'Đẹp', 'To', 'Nhỏ'], correct: 1 },
          { q: 'Opposite of "hot":', opts: ['warm', 'cold', 'cool', 'mild'], correct: 1 },
          { q: '"She ___ to school every day"', opts: ['go', 'goes', 'going', 'went'], correct: 1 },
          { q: 'Plural of "child":', opts: ['childs', 'childes', 'children', 'child'], correct: 2 },
          { q: '"I have ___ apple"', opts: ['a', 'an', 'the', 'one'], correct: 1 },
          { q: 'Which is a verb?', opts: ['happy', 'run', 'blue', 'fast'], correct: 1 },
          { q: '"Can" is a...', opts: ['noun', 'adjective', 'modal verb', 'adverb'], correct: 2 },
          { q: 'Opposite of "big":', opts: ['huge', 'tall', 'small', 'long'], correct: 2 },
          { q: '"They ___ playing"', opts: ['is', 'are', 'am', 'be'], correct: 1 },
        ],
        science: [
          { q: 'Nước sôi ở bao nhiêu độ C?', opts: ['90°C', '100°C', '110°C', '120°C'], correct: 1 },
          { q: 'Hành tinh nào gần mặt trời nhất?', opts: ['Sao Kim', 'Sao Thủy', 'Trái Đất', 'Sao Hỏa'], correct: 1 },
          { q: 'Quang hợp tạo ra...', opts: ['CO₂', 'O₂', 'N₂', 'H₂O'], correct: 1 },
          { q: 'Có bao nhiêu nguyên tố trong Bảng tuần hoàn?', opts: ['102', '112', '118', '126'], correct: 2 },
          { q: 'Ánh sáng đi nhanh nhất trong...', opts: ['Khí', 'Chất lỏng', 'Chất rắn', 'Chân không'], correct: 3 },
          { q: 'Trái Đất mất bao lâu để quay 1 vòng?', opts: ['24 giờ', '365 ngày', '30 ngày', '7 ngày'], correct: 0 },
          { q: 'Nước được tạo từ...', opts: ['C + O', 'H + O', 'N + H', 'C + H'], correct: 1 },
          { q: 'Mặt Trăng tự...', opts: ['Phát sáng', 'Phản chiếu ánh sáng', 'Tạo nhiệt', 'Tạo điện'], correct: 1 },
          { q: 'Chất nào dẫn điện tốt nhất?', opts: ['Gỗ', 'Đồng', 'Cao su', 'Thủy tinh'], correct: 1 },
          { q: 'Nguyên tố nào chiếm nhiều nhất trong không khí?', opts: ['O₂', 'CO₂', 'N₂', 'Ar'], correct: 2 },
        ],
        history: [
          { q: 'Việt Nam độc lập năm nào?', opts: ['1944', '1945', '1946', '1954'], correct: 1 },
          { q: 'Hồ Chí Minh mất năm nào?', opts: ['1967', '1968', '1969', '1970'], correct: 2 },
          { q: 'Chiến thắng Điện Biên Phủ năm?', opts: ['1952', '1953', '1954', '1955'], correct: 2 },
          { q: 'Thánh Giống đánh tan quân?', opts: ['Ân', 'Lý', 'Triệu', 'Ngô'], correct: 0 },
          { q: 'Hưng Yên nằm ở vùng nào?', opts: ['Tây Bắc', 'Đông Bắc', 'Đồng bằng sông Hồng', 'Bắc Trung Bộ'], correct: 2 },
          { q: 'Bà Triệu khởi nghĩa năm?', opts: ['247', '248', '249', '250'], correct: 1 },
          { q: 'Ngô Quyền đánh tan quân?', opts: ['Hán', 'Tống', 'Nam Hán', 'Minh'], correct: 2 },
          { q: 'Đại La đổi tên thành Thăng Long năm?', opts: ['1000', '1010', '1020', '1030'], correct: 1 },
          { q: 'Cuộc kháng chiến chống Pháp kéo dài bao lâu?', opts: ['7 năm', '8 năm', '9 năm', '10 năm'], correct: 2 },
          { q: 'Năm 1975 miền Nam hoàn toàn giải phóng ngày?', opts: ['30/4', '2/9', '19/8', '1/5'], correct: 0 },
        ],
        general: [
          { q: '3 + 5 × 2 = ?', opts: ['16', '13', '18', '21'], correct: 1 },
          { q: 'Thủ đô của Việt Nam?', opts: ['HCM', 'Hà Nội', 'Đà Nẵng', 'Hải Phòng'], correct: 1 },
          { q: 'Màu của bầu trời?', opts: ['Xanh lá', 'Xanh dương', 'Đỏ', 'Tím'], correct: 1 },
          { q: 'Con vật nào biết nói?', opts: ['Vẹt', 'Chó', 'Mèo', 'Cá'], correct: 0 },
          { q: '1 mét = bao nhiêu cm?', opts: ['50', '100', '200', '500'], correct: 1 },
          { q: 'Năm có 366 ngày gọi là...', opts: ['Năm thường', 'Năm nhuận', 'Năm kép', 'Năm đặc biệt'], correct: 1 },
          { q: 'Liên Hợp Quốc thành lập năm?', opts: ['1942', '1945', '1948', '1950'], correct: 1 },
          { q: 'Bảy ngày trong tuần, tên viết tắt T7 là...', opts: ['Thứ 6', 'Thứ 7', 'Chủ nhật', 'Thứ 2'], correct: 1 },
          { q: 'Thành phần chính của nước biển?', opts: ['Đường', 'Muối', 'Sắt', 'Đá'], correct: 1 },
          { q: 'Ngọn núi cao nhất thế giới?', opts: ['K2', 'Kangchenjunga', 'Everest', 'Lhotse'], correct: 2 },
        ]
      };

      var state = {
        screen: 'lobby',
        selectedSubject: 'general',
        teamScore: 0,
        questionIdx: 0,
        timer: TIMER_PER_Q,
        timerInterval: null,
        player1: { name: 'Bạn 1', score: 0, color: '#60a5fa', answered: false, answerIdx: -1 },
        player2: { name: 'Bạn 2', score: 0, color: '#f472b6', answered: false, answerIdx: -1 },
        questions: [],
        streak: 0,
        totalCorrect: 0,
        totalWrong: 0,
        gameOver: false,
        _userId: null,
        currentPlayer: 1,
        coopMode: false,
        ready: false,
        aiActive: true
      };

      function toast(msg) {
        var t = document.getElementById('toast');
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }

      function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(coopRandom() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }

      function getQuestions(subject) {
        var pool = SAMPLE_QUESTIONS[subject] || SAMPLE_QUESTIONS.general;
        return shuffle(pool).slice(0, TOTAL_QUESTIONS);
      }

      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // câu hỏi/bàn/từ mở đầu; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          if ('aiActive' in state) state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      function currentQ() {
        return state.questions[state.questionIdx] || null;
      }

      // ---- RENDER ----
      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var subHtml = SUBJECTS.map(function(s) {
          var sel = state.selectedSubject === s.id ? ' selected' : '';
          return '<button class="subject-btn' + sel + '" data-subject="' + s.id + '">' + s.icon + ' ' + s.name + '</button>';
        }).join('');

        var p1Ready = state.coopMode || state.aiActive;
        var p2Ready = state.coopMode;
        var p1Cls = p1Ready ? ' ready' : '';
        var p2Cls = p2Ready ? ' ready' : '';

        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🧠</div>' +
          '<div class="lobby-title">QUIZ CO-OP</div>' +
          '<div class="lobby-subtitle">Cùng nhau trả lời câu hỏi,<br>tích lũy điểm cho đội!</div>' +
          '<div class="lobby-players">' +
          '<div class="lobby-player' + p1Cls + '">' +
          '<div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">' + (state.player1.name[0] || '?') + '</div>' +
          '<div class="pname">' + state.player1.name + '</div>' +
          '<div class="pstatus">' + (p1Ready ? '✅ Sẵn sàng' : '⏳ Chờ...') + '</div>' +
          '</div>' +
          '<div class="lobby-player' + p2Cls + '">' +
          '<div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">' + (state.player2.name[0] || '?') + '</div>' +
          '<div class="pname">' + state.player2.name + '</div>' +
          '<div class="pstatus">' + (p2Ready ? '✅ Sẵn sàng' : '🤖 AI Bot') + '</div>' +
          '</div>' +
          '</div>' +
          '<div style="font-size:0.85rem;color:var(--text-dim);margin-bottom:12px;">Chọn chủ đề:</div>' +
          '<div class="lobby-subject">' + subHtml + '</div>' +
          '<div style="font-size:0.8rem;color:var(--text-dim);margin-bottom:20px;">🎮 Chế độ: ' + (state.coopMode ? 'Co-op 2 người' : ' vs AI Bot') + '</div>' +
          '<button class="lobby-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';

        document.querySelectorAll('.subject-btn').forEach(function(btn) {
          btn.onclick = function() {
            state.selectedSubject = btn.dataset.subject;
            renderLobby();
          };
        });

        document.getElementById('btn-start').onclick = function() {
          emitCoopStart({ subject: state.selectedSubject });
          state.questions = getQuestions(state.selectedSubject);
          state.screen = 'playing';
          state.questionIdx = 0;
          state.teamScore = 0;
          state.streak = 0;
          state.totalCorrect = 0;
          state.totalWrong = 0;
          state.player1.score = 0;
          state.player2.score = 0;
          state.gameOver = false;
          startQuestion();
        };
      }

      function applyPartnerAnswer(om) {
        if (state.player2.answered) return;
        state.player2.answered = true;
        state.player2.answerIdx = om.answerIdx != null ? om.answerIdx : -1;
        var q = currentQ();
        if (q && state.player2.answerIdx === q.correct) state.player2.score += CORRECT_PTS;
        renderPlayerStatus();
        var bar = document.querySelector('.player-bar');
        if (bar) bar.innerHTML = renderPlayerCard(state.player1, 1) + renderPlayerCard(state.player2, 2);
        if (q) checkBothAnswered(q.correct);
      }

      function startQuestion() {
        state.player1.answered = false;
        state.player1.answerIdx = -1;
        state.player2.answered = false;
        state.player2.answerIdx = -1;
        state.timer = TIMER_PER_Q;
        render();
        startTimer();
        if (state._pendingPartner && state._pendingPartner.questionIdx === state.questionIdx) {
          var pp = state._pendingPartner; state._pendingPartner = null; applyPartnerAnswer(pp);
        }
        if (state.aiActive) scheduleAIAnswer();
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var timerEl = document.getElementById('timer-display');
          if (timerEl) {
            timerEl.textContent = state.timer.toFixed(1) + 's';
            timerEl.className = 'timer font-mono' + (state.timer <= 5 ? ' danger' : state.timer <= 8 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            timeUp();
          }
        }, 100);
      }

      function timeUp() {
        if (state.player1.answered && state.player2.answered) return;
        // Một người đã trả lời đúng mà đồng đội chưa kịp: tính nửa điểm,
        // không ghi cả câu là sai.
        var q0 = currentQ();
        var anyCorrect = q0 && ((state.player1.answered && state.player1.answerIdx === q0.correct) || (state.player2.answered && state.player2.answerIdx === q0.correct));
        if (anyCorrect) { state.teamScore += CORRECT_PTS / 2; state.totalCorrect++; }
        else { state.streak = 0; state.totalWrong++; }
        var q = currentQ();
        var correctIdx = q ? q.correct : 0;
        showTimeUpFeedback(correctIdx);
        setTimeout(nextQuestion, 1500);
      }

      function showTimeUpFeedback(correctIdx) {
        var opts = document.querySelectorAll('.option-btn');
        opts.forEach(function(btn, i) {
          btn.disabled = true;
          if (i === correctIdx) btn.classList.add('correct');
        });
        var statusEl = document.getElementById('answer-status');
        if (statusEl) statusEl.innerHTML = '<span style="color:var(--danger);font-weight:600;">⏱️ Hết giờ!</span>';
      }

      function scheduleAIAnswer() {
        var delay = 1500 + Math.random() * 3000;
        setTimeout(function() {
          if (state.screen !== 'playing' || state.player2.answered) return;
          var q = currentQ();
          if (!q) return;
          var correctChance = 0.6 + Math.random() * 0.25;
          var aiAnswer;
          if (Math.random() < correctChance) {
            aiAnswer = q.correct;
          } else {
            var wrongOpts = [0, 1, 2, 3].filter(function(i) { return i !== q.correct; });
            aiAnswer = wrongOpts[Math.floor(Math.random() * wrongOpts.length)];
          }
          state.player2.answered = true;
          state.player2.answerIdx = aiAnswer;
          if (aiAnswer === q.correct) {
            state.player2.score += CORRECT_PTS;
            state.teamScore += CORRECT_PTS;
          }
          renderPlayerStatus();
          checkBothAnswered(q.correct);
        }, delay);
      }

      function renderPlayerStatus() {
        var el = document.getElementById('answer-status');
        if (!el) return;
        var p1Icon = state.player1.answered ? (state.player1.answerIdx === currentQ().correct ? '✅' : '❌') : '⏳';
        var p2Icon = state.player2.answered ? (state.player2.answerIdx === currentQ().correct ? '✅' : '❌') : '⏳';
        el.innerHTML =
          '<span>' + state.player1.name + ': ' + p1Icon + '</span>' +
          '<span style="margin:0 8px;opacity:0.3;">|</span>' +
          '<span>' + state.player2.name + ': ' + p2Icon + '</span>';
      }

      function checkBothAnswered(correctIdx) {
        if (!state.player1.answered || !state.player2.answered) return;
        var q = currentQ();
        var opts = document.querySelectorAll('.option-btn');
        opts.forEach(function(btn, i) {
          btn.disabled = true;
          if (i === correctIdx) btn.classList.add('correct');
        });

        var p1Correct = state.player1.answerIdx === q.correct;
        var p2Correct = state.player2.answerIdx === q.correct;

        if (p1Correct && p2Correct) {
          state.streak++;
          var combo = state.streak >= STREAK_FOR_COMBO ? COMBO_BONUS : 0;
          var pts = CORRECT_PTS + combo;
          state.teamScore += pts;
          state.totalCorrect++;
          toast('🎉 Đội trả lời đúng! +' + pts + (combo ? ' (combo x' + state.streak + '!)' : ''));
        } else if (p1Correct || p2Correct) {
          state.teamScore += CORRECT_PTS / 2;
          state.totalCorrect++;
          toast('👍 Một người đúng! +' + Math.floor(CORRECT_PTS / 2));
        } else {
          state.streak = 0;
          state.totalWrong++;
          toast('❌ Sai rồi!');
        }

        renderPlayerStatus();
        var ts = document.getElementById('team-score'); if (ts) ts.textContent = state.teamScore;
        clearInterval(state.timerInterval);
        setTimeout(nextQuestion, 1200);
      }

      function nextQuestion() {
        state.questionIdx++;
        if (state.questionIdx >= state.questions.length) {
          state.screen = 'result';
          state.gameOver = true;
          clearInterval(state.timerInterval);
          postToParent('game-over', {
            score: state.teamScore,
            correct: state.totalCorrect,
            totalQuestions: state.questions.length,
            timeUsed: 0,
            coinReward: Math.floor(state.teamScore / 10)
          });
          render();
          return;
        }
        startQuestion();
      }

      function handleAnswer(idx) {
        if (state.player1.answered) return;
        var q = currentQ();
        if (!q) return;
        state.player1.answered = true;
        state.player1.answerIdx = idx;
        var isCorrect = idx === q.correct;
        if (isCorrect) {
          state.player1.score += CORRECT_PTS;
        }

        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          if (i === idx) {
            btn.classList.add(isCorrect ? 'correct' : 'wrong');
          }
        });
        emitCoopMove({ kind: 'answer', answerIdx: idx, questionIdx: state.questionIdx });
        renderPlayerStatus();
        checkBothAnswered(q.correct);
      }

      function renderPlaying() {
        var q = currentQ();
        if (!q) { state.screen = 'result'; render(); return; }

        var letters = ['A', 'B', 'C', 'D'];
        var optsHtml = q.opts.map(function(opt, i) {
          return '<button class="option-btn" data-idx="' + i + '">' +
            '<span class="option-letter">' + letters[i] + '</span>' + opt + '</button>';
        }).join('');

        var progress = ((state.questionIdx + 1) / state.questions.length * 100).toFixed(0);
        var comboHtml = state.streak >= 2 ?
          '<div class="combo-bar"><span class="combo-text">🔥 Combo x' + state.streak + '!</span></div>' : '';

        root.innerHTML =
          '<div class="header">' +
          '<div class="title">QUIZ CO-OP</div>' +
          '<div class="team-score">🏆 <span class="score-num" id="team-score">' + state.teamScore + '</span></div>' +
          '<div class="timer font-mono" id="timer-display">' + state.timer.toFixed(1) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' +
          renderPlayerCard(state.player1, 1) +
          renderPlayerCard(state.player2, 2) +
          '</div>' +
          '<div class="progress-bar">' +
          '<div class="track"><div class="fill" style="width:' + progress + '%;"></div></div>' +
          '<div class="label">' + (state.questionIdx + 1) + '/' + state.questions.length + '</div>' +
          '</div>' +
          comboHtml +
          '<div class="question-area">' +
          '<div class="question-badge">📖 Câu ' + (state.questionIdx + 1) + '</div>' +
          '<div class="question-text">' + q.q + '</div>' +
          '<div class="options-grid" id="options-grid">' + optsHtml + '</div>' +
          '<div class="answer-status" id="answer-status">' +
          '<div class="dot waiting"></div> Đang chờ trả lời...' +
          '</div>' +
          '</div>';

        document.querySelectorAll('.option-btn').forEach(function(btn) {
          btn.onclick = function() {
            var idx = parseInt(btn.dataset.idx, 10);
            if (!isNaN(idx)) handleAnswer(idx);
          };
        });
      }

      function renderPlayerCard(p, num) {
        var active = (num === 1 && !state.player1.answered) || (num === 2 && !state.player2.answered);
        var cls = active ? ' active' : '';
        var statusIcon = '';
        if (num === 1) {
          statusIcon = state.player1.answered ? (state.player1.answerIdx === currentQ()?.correct ? '✅' : '❌') : '⏳';
        } else {
          statusIcon = state.player2.answered ? (state.player2.answerIdx === currentQ()?.correct ? '✅' : '❌') : (state.aiActive ? '🤖' : '⏳');
        }
        return '<div class="player-card' + cls + '">' +
          '<div class="avatar" style="background:' + p.color + ';">' + (p.name[0] || '?') + '</div>' +
          '<div class="info">' +
          '<div class="name">' + p.name + '</div>' +
          '<div class="pts">⭐ ' + p.score + '</div>' +
          '</div>' +
          '<div class="status-icon">' + statusIcon + '</div>' +
          '</div>';
      }

      function renderResult() {
        var maxScore = state.questions.length * CORRECT_PTS + COMBO_BONUS * Math.floor(state.questions.length / STREAK_FOR_COMBO);
        var pct = maxScore > 0 ? Math.round(state.teamScore / maxScore * 100) : 0;
        var grade, icon;
        if (pct >= 80) { grade = 'Xuất sắc!'; icon = '🏆'; }
        else if (pct >= 60) { grade = 'Tốt lắm!'; icon = '🌟'; }
        else if (pct >= 40) { grade = 'Khá ổn!'; icon = '👍'; }
        else { grade = 'Cố gắng nhé!'; icon = '💪'; }

        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Đội đã hoàn thành ' + state.questions.length + ' câu hỏi!</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.teamScore + '</div><div class="label">Điểm đội</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + state.totalCorrect + '</div><div class="label">Đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + state.totalWrong + '</div><div class="label">Sai</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + Math.floor(state.teamScore / 10) + '</div><div class="label">Xu nhận được</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div>' +
          '</div>';

        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          state.teamScore = 0;
          render();
        };
        document.getElementById('btn-replay').onclick = function() {
          emitCoopStart({ subject: state.selectedSubject });
          state.questions = getQuestions(state.selectedSubject);
          state.screen = 'playing';
          state.questionIdx = 0;
          state.teamScore = 0;
          state.streak = 0;
          state.totalCorrect = 0;
          state.totalWrong = 0;
          state.player1.score = 0;
          state.player2.score = 0;
          state.gameOver = false;
          startQuestion();
        };
      }

      // ---- INIT ----
      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        if (e.data.type === 'init' && e.data.data) {
          var d = e.data.data;
          _apiBase = d.apiBase || '';
          _authToken = d.authToken || null;
          _gameId = d.gameId || null;
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            state.player2.name = d.players[1];
            state.coopMode = true;
            state.aiActive = false;
          }
          applyCoopInit(d);
          render();
        } else if (e.data.type === 'opponent-move' && e.data.data) {
          var om = e.data.data;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          if (om.playerId && om.playerId !== (state._userId || '')) {
            state.coopMode = true;
            state.aiActive = false;
            state.player2.name = om.playerName || 'Bạn';
            if (om.kind === 'partner-joined') { if (state.screen === 'lobby') render(); return; }
            if (om.kind === 'start') {
              if (state.screen === 'playing') return;
              if (om.subject) state.selectedSubject = om.subject;
              _remoteStart = true;
              var sb = document.getElementById('btn-start');
              if (sb) sb.click(); else { _remoteStart = false; }
              return;
            }
            if (om.questionIdx != null && om.questionIdx > state.questionIdx) { state._pendingPartner = om; return; }
            if (om.questionIdx != null && om.questionIdx < state.questionIdx) return;
            applyPartnerAnswer(om);
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>`,"coop/english-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Đố Vui Tiếng Anh Cùng Nhau</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --accent: #7c3aed;
      --accent2: #db2777;
      --success: #16a34a;
      --danger: #dc2626;
      --warning: #d97706;
      --ink: #1e293b;
      --dim: #64748b;
      --card: #ffffff;
      --gold: #f59e0b;
    }
    html, body {
      min-height: 100%;
      background: linear-gradient(160deg, #e0f2fe 0%, #fef9c3 55%, #fce7f3 100%);
      color: var(--ink);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }
    #root { min-height: 100vh; display: flex; flex-direction: column; }
    button { font-family: inherit; cursor: pointer; border: none; background: none; touch-action: manipulation; }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.45; } }
    @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
    @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

    .header {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 16px; background: rgba(255,255,255,0.85);
      border-bottom: 3px solid var(--accent); flex-shrink: 0;
    }
    .header .title { font-size: 1rem; font-weight: 800; color: var(--accent); }
    .header .team-score { font-size: 1rem; font-weight: 800; }
    .header .team-score .score-num { color: var(--gold); font-size: 1.2rem; }
    .header .timer { font-size: 1.15rem; font-weight: 800; color: var(--accent); min-width: 54px; text-align: right; }
    .header .timer.warning { color: var(--warning); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    .player-bar { display: flex; justify-content: center; gap: 14px; padding: 10px 12px 2px; flex-wrap: wrap; }
    .player-card {
      display: flex; align-items: center; gap: 10px; padding: 8px 16px;
      border-radius: 999px; background: var(--card); border: 3px solid #e2e8f0; min-width: 150px;
    }
    .player-card .avatar {
      width: 36px; height: 36px; border-radius: 50%; color: #fff; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-weight: 800;
    }
    .player-card .name { font-size: 0.9rem; font-weight: 700; }
    .player-card .pts { font-size: 0.78rem; color: var(--gold); font-weight: 800; }
    .player-card .status-icon { font-size: 1.1rem; margin-left: auto; }

    .progress-bar { display: flex; align-items: center; gap: 8px; padding: 10px 16px 0; }
    .progress-bar .track { flex: 1; height: 10px; border-radius: 999px; background: rgba(255,255,255,0.8); overflow: hidden; }
    .progress-bar .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width 0.4s ease; }
    .progress-bar .label { font-size: 0.8rem; font-weight: 700; color: var(--dim); white-space: nowrap; }

    .question-area {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 14px 16px 22px; animation: popIn 0.25s ease;
    }
    .question-badge {
      padding: 4px 16px; border-radius: 999px; background: var(--accent); color: #fff;
      font-size: 0.82rem; font-weight: 800; margin-bottom: 12px;
    }
    .visual { text-align: center; margin-bottom: 14px; max-width: 560px; }
    .big-emoji { font-size: 6rem; line-height: 1.15; animation: bounce 1.6s ease-in-out infinite; }
    .count-grid {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 10px;
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 20px; font-size: 2.1rem; line-height: 1.25;
    }
    .sequence-line {
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 22px; font-size: 1.7rem; font-weight: 800;
      letter-spacing: 1px; word-break: break-word;
    }
    .question-text { font-size: 1.35rem; font-weight: 800; text-align: center; line-height: 1.45; margin-bottom: 20px; max-width: 540px; }
    .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; max-width: 520px; }
    .option-btn {
      padding: 16px 14px; border-radius: 18px; background: var(--card);
      border: 3px solid #e2e8f0; color: var(--ink); font-size: 1.08rem; font-weight: 800;
      text-align: center; transition: all 0.15s; position: relative;
      box-shadow: 0 4px 0 #e2e8f0;
    }
    .option-btn:hover:not(:disabled) { border-color: var(--accent); transform: translateY(-2px); }
    .option-btn:active:not(:disabled) { transform: scale(0.97); }
    .option-btn.correct { border-color: var(--success); background: #dcfce7; color: var(--success); }
    .option-btn.wrong { border-color: var(--danger); background: #fee2e2; color: var(--danger); }
    .option-btn:disabled { cursor: default; }
    .option-btn .option-letter { position: absolute; top: 5px; left: 10px; font-size: 0.7rem; opacity: 0.45; }
    .option-btn .partner-mark {
      position: absolute; bottom: 4px; right: 8px; font-size: 0.68rem; font-weight: 800; color: #db2777;
    }
    .answer-status { margin-top: 16px; font-size: 0.92rem; font-weight: 700; color: var(--dim); text-align: center; }
    .feedback { margin-top: 8px; font-size: 1rem; font-weight: 800; text-align: center; min-height: 1.4em; }
    .streak { margin-top: 4px; font-size: 0.9rem; font-weight: 800; color: var(--gold); }

    .lobby, .result-screen {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 24px; text-align: center; animation: popIn 0.3s ease;
    }
    .lobby-icon, .result-icon { font-size: 4.2rem; margin-bottom: 12px; animation: bounce 1.6s ease-in-out infinite; }
    .lobby-title, .result-title { font-size: 1.7rem; font-weight: 900; color: var(--accent); margin-bottom: 8px; }
    .lobby-subtitle, .result-subtitle { font-size: 0.98rem; color: var(--dim); font-weight: 600; margin-bottom: 22px; line-height: 1.55; }
    .lobby-players { display: flex; gap: 22px; margin-bottom: 22px; flex-wrap: wrap; justify-content: center; }
    .lobby-player { width: 92px; }
    .lobby-player .avatar-lg {
      width: 60px; height: 60px; border-radius: 50%; color: #fff; font-size: 1.5rem; font-weight: 800;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 8px;
      border: 3px solid #fff; box-shadow: 0 4px 14px rgba(0,0,0,0.15);
    }
    .lobby-player .pname { font-size: 0.85rem; font-weight: 800; word-break: break-word; }
    .lobby-player .pstatus { font-size: 0.72rem; color: var(--dim); font-weight: 700; }
    .big-btn {
      padding: 15px 42px; border-radius: 999px; font-size: 1.05rem; font-weight: 900; color: #fff;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      box-shadow: 0 6px 0 rgba(0,0,0,0.18); transition: all 0.15s;
    }
    .big-btn:hover { transform: translateY(-2px); }
    .big-btn:active { transform: scale(0.97); }
    .result-stats { display: flex; gap: 14px; margin-bottom: 28px; flex-wrap: wrap; justify-content: center; }
    .result-stat { padding: 16px 20px; border-radius: 20px; background: var(--card); border: 3px solid #e2e8f0; min-width: 104px; }
    .result-stat .num { font-size: 1.8rem; font-weight: 900; }
    .result-stat .label { font-size: 0.75rem; color: var(--dim); font-weight: 700; margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
    .result-btn { padding: 13px 30px; border-radius: 999px; font-size: 0.98rem; font-weight: 900; }
    .result-btn.primary { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: #fff; box-shadow: 0 5px 0 rgba(0,0,0,0.18); }
    .result-btn.secondary { background: var(--card); color: var(--ink); border: 3px solid #e2e8f0; }

    .toast {
      position: fixed; top: 16px; left: 50%; z-index: 999;
      transform: translateX(-50%) translateY(-70px); transition: transform 0.3s ease;
      padding: 11px 22px; border-radius: 999px; background: var(--ink); color: #fff;
      font-size: 0.9rem; font-weight: 800; box-shadow: 0 8px 24px rgba(0,0,0,0.3);
      max-width: 92vw; text-align: center;
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    @media (max-width: 480px) {
      .question-text { font-size: 1.15rem; }
      .big-emoji { font-size: 4.6rem; }
      .count-grid { font-size: 1.7rem; padding: 14px; }
      .sequence-line { font-size: 1.3rem; padding: 14px; }
      .option-btn { padding: 14px 8px; font-size: 1rem; }
      .player-card { min-width: 132px; padding: 7px 12px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var TIMER_PER_Q = 20;
      var TOTAL_ROUNDS = 10;
      var CORRECT_PTS = 100;

      var state = {
        screen: 'lobby',
        teamScore: 0,
        questionIdx: 0,
        timer: TIMER_PER_Q,
        timerInterval: null,
        advanceTimeout: null,
        aiTimeout: null,
        player1: { name: 'Bạn', score: 0, color: '#3b82f6', answered: false, answerIdx: -1 },
        player2: { name: 'AI Bot', score: 0, color: '#ec4899', answered: false, answerIdx: -1 },
        questions: [],
        streak: 0,
        totalCorrect: 0,
        totalWrong: 0,
        localCorrectCount: 0,
        partnerCorrectCount: 0,
        evaluated: false,
        gameOver: false,
        coopMode: false,
        aiActive: true,
        _userId: null,
        _isHost: null,
        pendingPartner: {}
      };

      function esc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }
      function toast(msg) {
        var t = document.getElementById('toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }
      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // nội dung/thứ tự vòng chơi; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      // Chơi một mình (không sessionId): coopRandom() = Math.random,
      // đồng đội là AI Bot tự trả lời sau một lúc.
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (!d) return;
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      // Mọi nội dung vòng chơi CHỈ sinh từ coopRandom() để hai máy giống hệt nhau.
      function shuffleCoop(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(coopRandom() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }
      function randIntCoop(min, max) {
        return min + Math.floor(coopRandom() * (max - min + 1));
      }
      // Trộn 4 đáp án, trả về {opts, correct} với correct là vị trí mới của đáp án đúng.
      function makeOptions(correctText, wrongTexts) {
        var items = [{ t: String(correctText), ok: true }];
        wrongTexts.forEach(function(t) { items.push({ t: String(t), ok: false }); });
        items = shuffleCoop(items);
        var correct = 0;
        items.forEach(function(it, i) { if (it.ok) correct = i; });
        return { opts: items.map(function(it) { return it.t; }), correct: correct };
      }

      // Ngân hàng câu hỏi tiếng Anh cho bé: từ vựng + ngữ pháp cơ bản.
      // correct = vị trí đáp án đúng trong opts trước khi trộn.
      var BANK = [
        { badge: '🔤 Từ vựng', e: '🍎', q: '"Apple" nghĩa là gì?', opts: ['Quả táo', 'Quả cam', 'Quả chuối', 'Quả nho'], correct: 0 },
        { badge: '🔤 Từ vựng', e: '🐶', q: '"Dog" nghĩa là gì?', opts: ['Con mèo', 'Con chó', 'Con gà', 'Con cá'], correct: 1 },
        { badge: '🔤 Từ vựng', e: '🐱', q: '"Cat" nghĩa là gì?', opts: ['Con mèo', 'Con thỏ', 'Con vịt', 'Con heo'], correct: 0 },
        { badge: '🔤 Từ vựng', e: '📚', q: '"Book" nghĩa là gì?', opts: ['Cây bút', 'Cái bàn', 'Quyển sách', 'Cái cặp'], correct: 2 },
        { badge: '🔤 Từ vựng', e: '💧', q: '"Water" nghĩa là gì?', opts: ['Sữa', 'Nước', 'Trà', 'Cà phê'], correct: 1 },
        { badge: '🔤 Từ vựng', e: '😊', q: '"Happy" nghĩa là gì?', opts: ['Buồn', 'Mệt', 'Vui vẻ', 'Đói'], correct: 2 },
        { badge: '🔤 Từ vựng', e: '☀️', q: '"Sun" nghĩa là gì?', opts: ['Mặt trăng', 'Ngôi sao', 'Mây', 'Mặt trời'], correct: 3 },
        { badge: '🔤 Từ vựng', e: '🍌', q: '"Banana" nghĩa là gì?', opts: ['Quả chuối', 'Quả xoài', 'Quả dưa', 'Quả lê'], correct: 0 },
        { badge: '🔤 Từ vựng', e: '👩‍🏫', q: '"Teacher" nghĩa là gì?', opts: ['Bác sĩ', 'Giáo viên', 'Nông dân', 'Ca sĩ'], correct: 1 },
        { badge: '🔤 Từ vựng', e: '👩', q: '"Mother" nghĩa là gì?', opts: ['Chị gái', 'Bà', 'Mẹ', 'Cô'], correct: 2 },
        { badge: '🔤 Từ vựng', e: '🔴', q: '"Red" là màu gì?', opts: ['Màu xanh', 'Màu vàng', 'Màu tím', 'Màu đỏ'], correct: 3 },
        { badge: '🔤 Từ vựng', e: '🙏', q: '"Thank you" nghĩa là gì?', opts: ['Cảm ơn', 'Xin lỗi', 'Tạm biệt', 'Xin chào'], correct: 0 },
        { badge: '🔤 Từ vựng', e: '🌅', q: '"Good morning" nghĩa là gì?', opts: ['Chúc ngủ ngon', 'Chào buổi sáng', 'Chào buổi tối', 'Hẹn gặp lại'], correct: 1 },
        { badge: '🔤 Từ vựng', e: '📅', q: '"Monday" là thứ mấy?', opts: ['Thứ Ba', 'Thứ Tư', 'Thứ Hai', 'Chủ Nhật'], correct: 2 },
        { badge: '🔤 Trái nghĩa', e: '🐘', q: 'Từ trái nghĩa của "big" (to) là gì?', opts: ['huge', 'tall', 'small', 'long'], correct: 2 },
        { badge: '🔤 Trái nghĩa', e: '🔥', q: 'Từ trái nghĩa của "hot" (nóng) là gì?', opts: ['warm', 'cold', 'cool', 'dry'], correct: 1 },
        { badge: '✏️ Ngữ pháp', e: '🏫', q: 'She ___ to school every day.', opts: ['go', 'goes', 'going', 'gone'], correct: 1, explain: 'She/He/It + goes' },
        { badge: '✏️ Ngữ pháp', e: '⚽', q: 'They ___ playing football.', opts: ['is', 'am', 'are', 'be'], correct: 2, explain: 'They + are' },
        { badge: '✏️ Ngữ pháp', e: '🍎', q: 'I have ___ apple.', opts: ['a', 'an', 'the', 'two'], correct: 1, explain: 'apple bắt đầu bằng nguyên âm nên dùng "an"' },
        { badge: '✏️ Ngữ pháp', e: '🎒', q: 'I ___ a student.', opts: ['is', 'are', 'am', 'be'], correct: 2, explain: 'I + am' },
        { badge: '✏️ Ngữ pháp', e: '🚶', q: 'Quá khứ của "go" là gì?', opts: ['goed', 'went', 'gone', 'going'], correct: 1 },
        { badge: '✏️ Ngữ pháp', e: '👧👦', q: 'Số nhiều của "child" là gì?', opts: ['childs', 'childes', 'children', 'child'], correct: 2 },
        { badge: '✏️ Ngữ pháp', e: '⚽', q: 'He ___ football yesterday.', opts: ['plays', 'played', 'playing', 'play'], correct: 1, explain: 'yesterday = hôm qua, dùng quá khứ' },
        { badge: '✏️ Ngữ pháp', e: '📺', q: 'We ___ TV last night.', opts: ['watch', 'watches', 'watched', 'watching'], correct: 2, explain: 'last night = tối qua, dùng quá khứ' },
        { badge: '✏️ Ngữ pháp', e: '📏', q: 'She is ___ than me.', opts: ['tall', 'taller', 'tallest', 'more tall'], correct: 1, explain: 'so sánh hơn: taller than' },
        { badge: '🔢 Số đếm', e: '🔢', q: 'One, two, three, ___ ?', opts: ['five', 'six', 'four', 'ten'], correct: 2 },
        { badge: '🔢 Số đếm', e: '📅', q: 'How many days are there in a week? (Một tuần có mấy ngày?)', opts: ['Five', 'Six', 'Seven', 'Eight'], correct: 2 },
        { badge: '🐾 Động vật', e: '🐘', q: 'Từ nào là tên một con vật?', opts: ['table', 'happy', 'elephant', 'run'], correct: 2 },
        { badge: '🐾 Động vật', e: '🐦', q: 'A bird can ___ . (Chim có thể...)', opts: ['fly', 'drive', 'read', 'cook'], correct: 0 },
        { badge: '🐾 Động vật', e: '🐟', q: 'Fish live in ___ . (Cá sống ở...)', opts: ['a tree', 'the sky', 'water', 'a house'], correct: 2 }
      ];

      function buildRounds() {
        return shuffleCoop(BANK).slice(0, TOTAL_ROUNDS).map(function(item) {
          var wrong = item.opts.filter(function(_, i) { return i !== item.correct; });
          var made = makeOptions(item.opts[item.correct], wrong);
          return {
            badge: item.badge,
            visualHtml: '<div class="big-emoji">' + item.e + '</div>',
            q: item.q,
            opts: made.opts,
            correct: made.correct,
            explain: item.explain || ''
          };
        });
      }

      function currentQ() { return state.questions[state.questionIdx] || null; }

      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var p2Status = state.coopMode ? '✅ Đồng đội sẵn sàng' : '🤖 Chơi cùng AI Bot';
        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🔤</div>' +
          '<div class="lobby-title">Đố Vui Tiếng Anh Cùng Nhau</div>' +
          '<div class="lobby-subtitle">Cùng nhau chinh phục từ vựng và ngữ pháp tiếng Anh!<br>Hai bạn cùng trả lời một câu hỏi — điểm cộng chung cho cả đội!</div>' +
          '<div class="lobby-players">' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">' + esc((state.player1.name || '?')[0]) + '</div>' +
          '<div class="pname">' + esc(state.player1.name) + '</div><div class="pstatus">✅ Sẵn sàng</div></div>' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">' + esc((state.player2.name || '?')[0]) + '</div>' +
          '<div class="pname" id="p2-name">' + esc(state.player2.name) + '</div><div class="pstatus">' + p2Status + '</div></div>' +
          '</div>' +
          '<div style="font-size:0.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 ' +
          (state.coopMode ? 'Chế độ: Đồng đội 2 người' : 'Chế độ: Chơi một mình với AI Bot') +
          ' • ' + TOTAL_ROUNDS + ' vòng • ' + TIMER_PER_Q + ' giây/vòng</div>' +
          '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';
        document.getElementById('btn-start').onclick = function() { startGame(false); };
      }

      function startGame(remote) {
        clearInterval(state.timerInterval);
        clearTimeout(state.advanceTimeout);
        clearTimeout(state.aiTimeout);
        if (!remote) state.pendingPartner = {};
        _remoteStart = !!remote;
        emitCoopStart();
        state.questions = buildRounds();
        state.screen = 'playing';
        state.questionIdx = 0;
        state.teamScore = 0;
        state.streak = 0;
        state.totalCorrect = 0;
        state.totalWrong = 0;
        state.localCorrectCount = 0;
        state.partnerCorrectCount = 0;
        state.player1.score = 0;
        state.player2.score = 0;
        state.gameOver = false;
        startQuestion();
      }

      function startQuestion() {
        state.player1.answered = false;
        state.player1.answerIdx = -1;
        state.player2.answered = false;
        state.player2.answerIdx = -1;
        state.evaluated = false;
        state.timer = TIMER_PER_Q;
        render();
        // Đáp án đồng đội đến sớm (vòng kế) đã được đệm lại — áp dụng ngay.
        var buffered = state.pendingPartner[state.questionIdx];
        if (buffered) {
          delete state.pendingPartner[state.questionIdx];
          applyPartnerAnswer(buffered);
        }
        if (!state.evaluated) {
          startTimer();
          if (state.aiActive && !state.coopMode) scheduleAIAnswer();
        }
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var el = document.getElementById('timer-display');
          if (el) {
            el.textContent = state.timer.toFixed(1) + 's';
            el.className = 'timer' + (state.timer <= 5 ? ' danger' : state.timer <= 8 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            evaluateRound(true);
          }
        }, 100);
      }

      function scheduleAIAnswer() {
        var idx = state.questionIdx;
        var delay = 1800 + Math.random() * 3200;
        clearTimeout(state.aiTimeout);
        state.aiTimeout = setTimeout(function() {
          if (state.screen !== 'playing' || state.questionIdx !== idx) return;
          if (state.player2.answered || state.evaluated) return;
          var q = currentQ();
          if (!q) return;
          var aiIdx;
          if (Math.random() < 0.7) {
            aiIdx = q.correct;
          } else {
            var wrong = [0, 1, 2, 3].filter(function(i) { return i !== q.correct; });
            aiIdx = wrong[Math.floor(Math.random() * wrong.length)];
          }
          applyPartnerAnswer({ answerIdx: aiIdx, questionIdx: idx, score: aiIdx === q.correct ? CORRECT_PTS : 0 });
        }, delay);
      }

      function updateScores() {
        state.teamScore = state.player1.score + state.player2.score;
        var team = document.getElementById('team-score');
        if (team) team.textContent = state.teamScore;
        var s1 = document.getElementById('p1-score');
        if (s1) s1.textContent = '⭐ ' + state.player1.score;
        var s2 = document.getElementById('p2-score');
        if (s2) s2.textContent = '⭐ ' + state.player2.score;
      }

      function statusText(p) {
        if (!p.answered) return '⏳ đang nghĩ...';
        if (!state.evaluated) return '✅ đã trả lời';
        var q = currentQ();
        return (q && p.answerIdx === q.correct) ? '🎉 trả lời đúng' : '💪 chưa đúng';
      }
      function renderPlayerStatus() {
        var el = document.getElementById('answer-status');
        if (el) {
          el.innerHTML = esc(state.player1.name) + ': ' + statusText(state.player1) +
            ' &nbsp;|&nbsp; ' + esc(state.player2.name) + ': ' + statusText(state.player2);
        }
        var i1 = document.getElementById('p1-icon');
        if (i1) i1.textContent = state.player1.answered ? '✅' : '⏳';
        var i2 = document.getElementById('p2-icon');
        if (i2) i2.textContent = state.player2.answered ? '✅' : (state.aiActive && !state.coopMode ? '🤖' : '⏳');
        updateScores();
      }

      function handleAnswer(idx) {
        if (state.screen !== 'playing' || state.player1.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player1.answered = true;
        state.player1.answerIdx = idx;
        var pts = idx === q.correct ? CORRECT_PTS : 0;
        state.player1.score += pts;
        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          if (i === idx) btn.classList.add(pts ? 'correct' : 'wrong');
        });
        emitCoopMove({ kind: 'answer', answerIdx: idx, questionIdx: state.questionIdx, score: pts });
        renderPlayerStatus();
        maybeEvaluate();
      }

      function applyPartnerAnswer(move) {
        if (state.player2.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player2.answered = true;
        state.player2.answerIdx = move.answerIdx != null ? move.answerIdx : -1;
        var pts = (typeof move.score === 'number' && isFinite(move.score))
          ? Math.max(0, Math.min(CORRECT_PTS, move.score))
          : (state.player2.answerIdx === q.correct ? CORRECT_PTS : 0);
        state.player2.score += pts;
        renderPlayerStatus();
        maybeEvaluate();
      }

      function maybeEvaluate() {
        if (state.player1.answered && state.player2.answered) evaluateRound(false);
      }

      // Chấm vòng chơi đúng một lần. Hết giờ mà một bạn đã đúng thì vẫn
      // được điểm của bạn đó (điểm đã cộng khi trả lời), không tính cả
      // vòng là sai.
      function evaluateRound(timedOut) {
        if (state.evaluated || state.screen !== 'playing') return;
        var q = currentQ();
        if (!q) return;
        state.evaluated = true;
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);

        var p1Correct = state.player1.answered && state.player1.answerIdx === q.correct;
        var p2Correct = state.player2.answered && state.player2.answerIdx === q.correct;
        if (p1Correct) state.localCorrectCount++;
        if (p2Correct) state.partnerCorrectCount++;

        var msg, color;
        if (p1Correct && p2Correct) {
          state.streak++;
          state.totalCorrect++;
          msg = '🎉 Cả đội trả lời đúng! +' + (CORRECT_PTS * 2) + ' điểm';
          color = 'var(--success)';
        } else if (p1Correct || p2Correct) {
          state.streak = 0;
          state.totalCorrect++;
          msg = timedOut
            ? '⏱️ Hết giờ! ' + (p1Correct ? 'Bạn' : esc(state.player2.name)) + ' đã đúng nên đội vẫn được +' + CORRECT_PTS + ' điểm'
            : '👍 Một bạn trả lời đúng! Đội được +' + CORRECT_PTS + ' điểm';
          color = 'var(--success)';
        } else {
          state.streak = 0;
          state.totalWrong++;
          msg = timedOut ? '⏱️ Hết giờ rồi!' : '💪 Chưa đúng, cố lên nhé!';
          color = 'var(--danger)';
        }

        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          btn.disabled = true;
          if (i === q.correct) btn.classList.add('correct');
          if (state.player2.answered && i === state.player2.answerIdx && typeof document.createElement === 'function') {
            var mark = document.createElement('span');
            mark.className = 'partner-mark';
            mark.textContent = '👥 đồng đội chọn';
            btn.appendChild(mark);
          }
        });
        var fb = document.getElementById('feedback');
        if (fb) {
          fb.style.color = color;
          fb.innerHTML = msg + '<br><span style="color:var(--ink);font-size:0.92rem;">Đáp án đúng: ' +
            esc(q.opts[q.correct]) + (q.explain ? ' — ' + esc(q.explain) : '') + '</span>';
        }
        var streakEl = document.getElementById('streak');
        if (streakEl) streakEl.textContent = state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '';
        renderPlayerStatus();
        toast(msg);
        clearTimeout(state.advanceTimeout);
        state.advanceTimeout = setTimeout(nextQuestion, timedOut ? 1800 : 1600);
      }

      function nextQuestion() {
        state.questionIdx++;
        if (state.questionIdx >= state.questions.length) {
          finishGame();
          return;
        }
        startQuestion();
      }

      function finishGame() {
        state.screen = 'result';
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);
        state.pendingPartner = {};
        updateScores();
        if (!state.gameOver) {
          state.gameOver = true;
          postToParent('game-over', {
            score: state.teamScore,
            correct: state.totalCorrect,
            totalQuestions: state.questions.length,
            timeUsed: 0,
            coinReward: Math.floor(state.teamScore / 10)
          });
        }
        render();
      }

      function renderPlayerCard(p, num) {
        return '<div class="player-card">' +
          '<div class="avatar" style="background:' + p.color + ';">' + esc((p.name || '?')[0]) + '</div>' +
          '<div><div class="name" id="p' + num + '-name">' + esc(p.name) + '</div>' +
          '<div class="pts" id="p' + num + '-score">⭐ ' + p.score + '</div></div>' +
          '<div class="status-icon" id="p' + num + '-icon">' +
          (p.answered ? '✅' : (num === 2 && state.aiActive && !state.coopMode ? '🤖' : '⏳')) + '</div>' +
          '</div>';
      }

      function renderPlaying() {
        var q = currentQ();
        if (!q) { finishGame(); return; }
        var letters = ['A', 'B', 'C', 'D'];
        var optsHtml = q.opts.map(function(opt, i) {
          return '<button class="option-btn" data-idx="' + i + '">' +
            '<span class="option-letter">' + letters[i] + '</span>' + esc(opt) + '</button>';
        }).join('');
        var progress = Math.round((state.questionIdx + 1) / state.questions.length * 100);
        root.innerHTML =
          '<div class="header">' +
          '<div class="title">🔤 Đố Vui Tiếng Anh Cùng Nhau</div>' +
          '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">' + state.teamScore + '</span></div>' +
          '<div class="timer" id="timer-display">' + state.timer.toFixed(1) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' + renderPlayerCard(state.player1, 1) + renderPlayerCard(state.player2, 2) + '</div>' +
          '<div class="progress-bar"><div class="track"><div class="fill" style="width:' + progress + '%;"></div></div>' +
          '<div class="label">Vòng ' + (state.questionIdx + 1) + '/' + state.questions.length + '</div></div>' +
          '<div class="question-area">' +
          '<div class="question-badge">' + esc(q.badge || ('Vòng ' + (state.questionIdx + 1))) + '</div>' +
          (q.visualHtml ? '<div class="visual">' + q.visualHtml + '</div>' : '') +
          '<div class="question-text">' + esc(q.q) + '</div>' +
          '<div class="options-grid">' + optsHtml + '</div>' +
          '<div class="answer-status" id="answer-status"></div>' +
          '<div class="feedback" id="feedback"></div>' +
          '<div class="streak" id="streak">' + (state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '') + '</div>' +
          '</div>';
        document.querySelectorAll('.option-btn').forEach(function(btn) {
          btn.onclick = function() {
            var idx = parseInt(btn.dataset.idx, 10);
            if (!isNaN(idx)) handleAnswer(idx);
          };
        });
        renderPlayerStatus();
      }

      function renderResult() {
        var total = state.questions.length || TOTAL_ROUNDS;
        var maxScore = total * CORRECT_PTS * 2;
        var pct = maxScore > 0 ? Math.round(state.teamScore / maxScore * 100) : 0;
        var grade, icon;
        if (pct >= 80) { grade = 'Đội siêu giỏi!'; icon = '🏆'; }
        else if (pct >= 60) { grade = 'Tốt lắm!'; icon = '🌟'; }
        else if (pct >= 40) { grade = 'Khá ổn!'; icon = '👍'; }
        else { grade = 'Cố gắng nhé!'; icon = '💪'; }
        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Đội đã hoàn thành ' + total + ' vòng chơi!<br>' +
          esc(state.player1.name) + ' đúng ' + state.localCorrectCount + '/' + total + ' • ' +
          esc(state.player2.name) + ' đúng ' + state.partnerCorrectCount + '/' + total + '</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.teamScore + '</div><div class="label">Điểm đội</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + state.totalCorrect + '</div><div class="label">Vòng có bạn đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + state.totalWrong + '</div><div class="label">Vòng chưa đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + Math.floor(state.teamScore / 10) + '</div><div class="label">Xu nhận được</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div></div>';
        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          render();
        };
        document.getElementById('btn-replay').onclick = function() { startGame(false); };
      }

      function nameOf(v) {
        if (!v) return '';
        if (typeof v === 'string') return v;
        return v.acceptedByName || v.name || v.playerName || '';
      }
      function setPartner(name) {
        state.coopMode = true;
        state.aiActive = false;
        if (name) state.player2.name = name;
        var el = document.getElementById('p2-name');
        if (el) el.textContent = state.player2.name;
        if (state.screen === 'lobby') render();
        else if (state.screen === 'playing') renderPlayerStatus();
      }

      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        var d = e.data.data || {};
        if (e.data.type === 'init') {
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            var partnerName = nameOf(d.players[1]);
            if (partnerName && partnerName !== state.player1.name) {
              state.player2.name = partnerName;
              state.coopMode = true;
              state.aiActive = false;
            }
          }
          applyCoopInit(d);
          if (state.screen === 'lobby') render();
          else if (state.screen === 'playing') renderPlayerStatus();
        } else if (e.data.type === 'multiplayer-start' || e.data.type === 'invite-accepted') {
          applyCoopInit({ sessionId: d.sessionId, opponent: d.opponent, playMode: 'multiplayer' });
          setPartner(nameOf(d.opponent));
        } else if (e.data.type === 'opponent-move') {
          var om = d;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          // Bỏ qua tiếng vọng nước đi của chính mình.
          if (om.playerId && state._userId && String(om.playerId) === String(state._userId)) return;
          if (om.kind === 'partner-joined') {
            setPartner(om.playerName || om.name || om.partnerName || '');
            return;
          }
          if (om.kind === 'start') {
            if (state.screen === 'playing') return;
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            startGame(true);
            return;
          }
          if (om.kind === 'answer') {
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            var qi = om.questionIdx;
            if (qi == null) return;
            if (state.screen === 'playing' && qi === state.questionIdx) {
              if (!state.evaluated) applyPartnerAnswer(om);
            } else if (qi > state.questionIdx || state.screen !== 'playing') {
              // Đồng đội nhanh hơn một vòng: đệm lại, không bỏ mất đáp án.
              if (!state.pendingPartner[qi]) state.pendingPartner[qi] = om;
            }
            // qi < vòng hiện tại: đáp án đến muộn của vòng đã qua, bỏ qua.
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/count-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Đếm Số Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --accent: #0284c7;
      --accent2: #16a34a;
      --success: #16a34a;
      --danger: #dc2626;
      --warning: #d97706;
      --ink: #1e293b;
      --dim: #64748b;
      --card: #ffffff;
      --gold: #f59e0b;
    }
    html, body {
      min-height: 100%;
      background: linear-gradient(160deg, #e0f2fe 0%, #fef9c3 55%, #fce7f3 100%);
      color: var(--ink);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }
    #root { min-height: 100vh; display: flex; flex-direction: column; }
    button { font-family: inherit; cursor: pointer; border: none; background: none; touch-action: manipulation; }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.45; } }
    @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
    @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

    .header {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 16px; background: rgba(255,255,255,0.85);
      border-bottom: 3px solid var(--accent); flex-shrink: 0;
    }
    .header .title { font-size: 1rem; font-weight: 800; color: var(--accent); }
    .header .team-score { font-size: 1rem; font-weight: 800; }
    .header .team-score .score-num { color: var(--gold); font-size: 1.2rem; }
    .header .timer { font-size: 1.15rem; font-weight: 800; color: var(--accent); min-width: 54px; text-align: right; }
    .header .timer.warning { color: var(--warning); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    .player-bar { display: flex; justify-content: center; gap: 14px; padding: 10px 12px 2px; flex-wrap: wrap; }
    .player-card {
      display: flex; align-items: center; gap: 10px; padding: 8px 16px;
      border-radius: 999px; background: var(--card); border: 3px solid #e2e8f0; min-width: 150px;
    }
    .player-card .avatar {
      width: 36px; height: 36px; border-radius: 50%; color: #fff; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-weight: 800;
    }
    .player-card .name { font-size: 0.9rem; font-weight: 700; }
    .player-card .pts { font-size: 0.78rem; color: var(--gold); font-weight: 800; }
    .player-card .status-icon { font-size: 1.1rem; margin-left: auto; }

    .progress-bar { display: flex; align-items: center; gap: 8px; padding: 10px 16px 0; }
    .progress-bar .track { flex: 1; height: 10px; border-radius: 999px; background: rgba(255,255,255,0.8); overflow: hidden; }
    .progress-bar .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width 0.4s ease; }
    .progress-bar .label { font-size: 0.8rem; font-weight: 700; color: var(--dim); white-space: nowrap; }

    .question-area {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 14px 16px 22px; animation: popIn 0.25s ease;
    }
    .question-badge {
      padding: 4px 16px; border-radius: 999px; background: var(--accent); color: #fff;
      font-size: 0.82rem; font-weight: 800; margin-bottom: 12px;
    }
    .visual { text-align: center; margin-bottom: 14px; max-width: 560px; }
    .big-emoji { font-size: 6rem; line-height: 1.15; animation: bounce 1.6s ease-in-out infinite; }
    .count-grid {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 10px;
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 20px; font-size: 2.1rem; line-height: 1.25;
    }
    .sequence-line {
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 22px; font-size: 1.7rem; font-weight: 800;
      letter-spacing: 1px; word-break: break-word;
    }
    .question-text { font-size: 1.35rem; font-weight: 800; text-align: center; line-height: 1.45; margin-bottom: 20px; max-width: 540px; }
    .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; max-width: 520px; }
    .option-btn {
      padding: 16px 14px; border-radius: 18px; background: var(--card);
      border: 3px solid #e2e8f0; color: var(--ink); font-size: 1.08rem; font-weight: 800;
      text-align: center; transition: all 0.15s; position: relative;
      box-shadow: 0 4px 0 #e2e8f0;
    }
    .option-btn:hover:not(:disabled) { border-color: var(--accent); transform: translateY(-2px); }
    .option-btn:active:not(:disabled) { transform: scale(0.97); }
    .option-btn.correct { border-color: var(--success); background: #dcfce7; color: var(--success); }
    .option-btn.wrong { border-color: var(--danger); background: #fee2e2; color: var(--danger); }
    .option-btn:disabled { cursor: default; }
    .option-btn .option-letter { position: absolute; top: 5px; left: 10px; font-size: 0.7rem; opacity: 0.45; }
    .option-btn .partner-mark {
      position: absolute; bottom: 4px; right: 8px; font-size: 0.68rem; font-weight: 800; color: #db2777;
    }
    .answer-status { margin-top: 16px; font-size: 0.92rem; font-weight: 700; color: var(--dim); text-align: center; }
    .feedback { margin-top: 8px; font-size: 1rem; font-weight: 800; text-align: center; min-height: 1.4em; }
    .streak { margin-top: 4px; font-size: 0.9rem; font-weight: 800; color: var(--gold); }

    .lobby, .result-screen {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 24px; text-align: center; animation: popIn 0.3s ease;
    }
    .lobby-icon, .result-icon { font-size: 4.2rem; margin-bottom: 12px; animation: bounce 1.6s ease-in-out infinite; }
    .lobby-title, .result-title { font-size: 1.7rem; font-weight: 900; color: var(--accent); margin-bottom: 8px; }
    .lobby-subtitle, .result-subtitle { font-size: 0.98rem; color: var(--dim); font-weight: 600; margin-bottom: 22px; line-height: 1.55; }
    .lobby-players { display: flex; gap: 22px; margin-bottom: 22px; flex-wrap: wrap; justify-content: center; }
    .lobby-player { width: 92px; }
    .lobby-player .avatar-lg {
      width: 60px; height: 60px; border-radius: 50%; color: #fff; font-size: 1.5rem; font-weight: 800;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 8px;
      border: 3px solid #fff; box-shadow: 0 4px 14px rgba(0,0,0,0.15);
    }
    .lobby-player .pname { font-size: 0.85rem; font-weight: 800; word-break: break-word; }
    .lobby-player .pstatus { font-size: 0.72rem; color: var(--dim); font-weight: 700; }
    .big-btn {
      padding: 15px 42px; border-radius: 999px; font-size: 1.05rem; font-weight: 900; color: #fff;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      box-shadow: 0 6px 0 rgba(0,0,0,0.18); transition: all 0.15s;
    }
    .big-btn:hover { transform: translateY(-2px); }
    .big-btn:active { transform: scale(0.97); }
    .result-stats { display: flex; gap: 14px; margin-bottom: 28px; flex-wrap: wrap; justify-content: center; }
    .result-stat { padding: 16px 20px; border-radius: 20px; background: var(--card); border: 3px solid #e2e8f0; min-width: 104px; }
    .result-stat .num { font-size: 1.8rem; font-weight: 900; }
    .result-stat .label { font-size: 0.75rem; color: var(--dim); font-weight: 700; margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
    .result-btn { padding: 13px 30px; border-radius: 999px; font-size: 0.98rem; font-weight: 900; }
    .result-btn.primary { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: #fff; box-shadow: 0 5px 0 rgba(0,0,0,0.18); }
    .result-btn.secondary { background: var(--card); color: var(--ink); border: 3px solid #e2e8f0; }

    .toast {
      position: fixed; top: 16px; left: 50%; z-index: 999;
      transform: translateX(-50%) translateY(-70px); transition: transform 0.3s ease;
      padding: 11px 22px; border-radius: 999px; background: var(--ink); color: #fff;
      font-size: 0.9rem; font-weight: 800; box-shadow: 0 8px 24px rgba(0,0,0,0.3);
      max-width: 92vw; text-align: center;
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    @media (max-width: 480px) {
      .question-text { font-size: 1.15rem; }
      .big-emoji { font-size: 4.6rem; }
      .count-grid { font-size: 1.7rem; padding: 14px; }
      .sequence-line { font-size: 1.3rem; padding: 14px; }
      .option-btn { padding: 14px 8px; font-size: 1rem; }
      .player-card { min-width: 132px; padding: 7px 12px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var TIMER_PER_Q = 20;
      var TOTAL_ROUNDS = 10;
      var CORRECT_PTS = 100;

      var state = {
        screen: 'lobby',
        teamScore: 0,
        questionIdx: 0,
        timer: TIMER_PER_Q,
        timerInterval: null,
        advanceTimeout: null,
        aiTimeout: null,
        player1: { name: 'Bạn', score: 0, color: '#3b82f6', answered: false, answerIdx: -1 },
        player2: { name: 'AI Bot', score: 0, color: '#ec4899', answered: false, answerIdx: -1 },
        questions: [],
        streak: 0,
        totalCorrect: 0,
        totalWrong: 0,
        localCorrectCount: 0,
        partnerCorrectCount: 0,
        evaluated: false,
        gameOver: false,
        coopMode: false,
        aiActive: true,
        _userId: null,
        _isHost: null,
        pendingPartner: {}
      };

      function esc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }
      function toast(msg) {
        var t = document.getElementById('toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }
      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // nội dung/thứ tự vòng chơi; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      // Chơi một mình (không sessionId): coopRandom() = Math.random,
      // đồng đội là AI Bot tự trả lời sau một lúc.
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (!d) return;
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      // Mọi nội dung vòng chơi CHỈ sinh từ coopRandom() để hai máy giống hệt nhau.
      function shuffleCoop(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(coopRandom() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }
      function randIntCoop(min, max) {
        return min + Math.floor(coopRandom() * (max - min + 1));
      }
      // Trộn 4 đáp án, trả về {opts, correct} với correct là vị trí mới của đáp án đúng.
      function makeOptions(correctText, wrongTexts) {
        var items = [{ t: String(correctText), ok: true }];
        wrongTexts.forEach(function(t) { items.push({ t: String(t), ok: false }); });
        items = shuffleCoop(items);
        var correct = 0;
        items.forEach(function(it, i) { if (it.ok) correct = i; });
        return { opts: items.map(function(it) { return it.t; }), correct: correct };
      }

      // Đếm đồ vật trong lưới emoji. Số lượng đúng được sinh trước,
      // lưới vẽ đúng bấy nhiêu hình nên đáp án luôn khớp hình.
      var ITEMS = [
        { e: '🍎', name: 'quả táo' },
        { e: '⭐', name: 'ngôi sao' },
        { e: '🐶', name: 'chú cún' },
        { e: '🎈', name: 'quả bóng bay' },
        { e: '🍓', name: 'quả dâu' },
        { e: '🚗', name: 'chiếc ô tô' },
        { e: '🌸', name: 'bông hoa' },
        { e: '🐟', name: 'con cá' },
        { e: '🍪', name: 'chiếc bánh quy' },
        { e: '🦋', name: 'con bướm' },
        { e: '🍊', name: 'quả cam' },
        { e: '🐱', name: 'chú mèo' }
      ];

      function buildRounds() {
        var rounds = [];
        var order = shuffleCoop(ITEMS);
        for (var r = 0; r < TOTAL_ROUNDS; r++) {
          var item = order[r % order.length];
          var count;
          if (r < 3) count = randIntCoop(3, 8);
          else if (r < 7) count = randIntCoop(6, 14);
          else count = randIntCoop(10, 18);

          var cells = [];
          var i;
          for (i = 0; i < count; i++) cells.push(item.e);
          // 3 vòng cuối trộn thêm hình khác: chỉ đếm đúng hình được hỏi.
          var mixed = r >= 7;
          if (mixed) {
            var others = shuffleCoop(ITEMS.filter(function(x) { return x.e !== item.e; }));
            var extra = randIntCoop(3, 6);
            for (i = 0; i < extra; i++) cells.push(others[i % others.length].e);
            cells = shuffleCoop(cells);
          }
          var grid = cells.map(function(e) { return '<span>' + e + '</span>'; }).join('');

          var wrong = [];
          var offsets = shuffleCoop([1, -1, 2, -2, 3, -3, 10, -10]);
          for (i = 0; i < offsets.length && wrong.length < 3; i++) {
            var cand = count + offsets[i];
            if (cand > 0 && cand !== count && wrong.indexOf(cand) === -1) wrong.push(cand);
          }
          var made = makeOptions(count, wrong);
          rounds.push({
            badge: '🔢 Đếm số • Vòng ' + (r + 1),
            visualHtml: '<div class="count-grid">' + grid + '</div>',
            q: mixed
              ? 'Chỉ đếm ' + item.e + ' thôi nhé! Có bao nhiêu ' + item.name + '?'
              : 'Có bao nhiêu ' + item.name + ' ' + item.e + '?',
            opts: made.opts,
            correct: made.correct,
            explain: 'Có đúng ' + count + ' ' + item.name
          });
        }
        return rounds;
      }

      function currentQ() { return state.questions[state.questionIdx] || null; }

      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var p2Status = state.coopMode ? '✅ Đồng đội sẵn sàng' : '🤖 Chơi cùng AI Bot';
        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🔢</div>' +
          '<div class="lobby-title">Đếm Số Đồng Đội</div>' +
          '<div class="lobby-subtitle">Đếm thật nhanh, đếm thật đúng cùng đồng đội!<br>Hai bạn cùng trả lời một câu hỏi — điểm cộng chung cho cả đội!</div>' +
          '<div class="lobby-players">' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">' + esc((state.player1.name || '?')[0]) + '</div>' +
          '<div class="pname">' + esc(state.player1.name) + '</div><div class="pstatus">✅ Sẵn sàng</div></div>' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">' + esc((state.player2.name || '?')[0]) + '</div>' +
          '<div class="pname" id="p2-name">' + esc(state.player2.name) + '</div><div class="pstatus">' + p2Status + '</div></div>' +
          '</div>' +
          '<div style="font-size:0.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 ' +
          (state.coopMode ? 'Chế độ: Đồng đội 2 người' : 'Chế độ: Chơi một mình với AI Bot') +
          ' • ' + TOTAL_ROUNDS + ' vòng • ' + TIMER_PER_Q + ' giây/vòng</div>' +
          '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';
        document.getElementById('btn-start').onclick = function() { startGame(false); };
      }

      function startGame(remote) {
        clearInterval(state.timerInterval);
        clearTimeout(state.advanceTimeout);
        clearTimeout(state.aiTimeout);
        if (!remote) state.pendingPartner = {};
        _remoteStart = !!remote;
        emitCoopStart();
        state.questions = buildRounds();
        state.screen = 'playing';
        state.questionIdx = 0;
        state.teamScore = 0;
        state.streak = 0;
        state.totalCorrect = 0;
        state.totalWrong = 0;
        state.localCorrectCount = 0;
        state.partnerCorrectCount = 0;
        state.player1.score = 0;
        state.player2.score = 0;
        state.gameOver = false;
        startQuestion();
      }

      function startQuestion() {
        state.player1.answered = false;
        state.player1.answerIdx = -1;
        state.player2.answered = false;
        state.player2.answerIdx = -1;
        state.evaluated = false;
        state.timer = TIMER_PER_Q;
        render();
        // Đáp án đồng đội đến sớm (vòng kế) đã được đệm lại — áp dụng ngay.
        var buffered = state.pendingPartner[state.questionIdx];
        if (buffered) {
          delete state.pendingPartner[state.questionIdx];
          applyPartnerAnswer(buffered);
        }
        if (!state.evaluated) {
          startTimer();
          if (state.aiActive && !state.coopMode) scheduleAIAnswer();
        }
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var el = document.getElementById('timer-display');
          if (el) {
            el.textContent = state.timer.toFixed(1) + 's';
            el.className = 'timer' + (state.timer <= 5 ? ' danger' : state.timer <= 8 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            evaluateRound(true);
          }
        }, 100);
      }

      function scheduleAIAnswer() {
        var idx = state.questionIdx;
        var delay = 1800 + Math.random() * 3200;
        clearTimeout(state.aiTimeout);
        state.aiTimeout = setTimeout(function() {
          if (state.screen !== 'playing' || state.questionIdx !== idx) return;
          if (state.player2.answered || state.evaluated) return;
          var q = currentQ();
          if (!q) return;
          var aiIdx;
          if (Math.random() < 0.7) {
            aiIdx = q.correct;
          } else {
            var wrong = [0, 1, 2, 3].filter(function(i) { return i !== q.correct; });
            aiIdx = wrong[Math.floor(Math.random() * wrong.length)];
          }
          applyPartnerAnswer({ answerIdx: aiIdx, questionIdx: idx, score: aiIdx === q.correct ? CORRECT_PTS : 0 });
        }, delay);
      }

      function updateScores() {
        state.teamScore = state.player1.score + state.player2.score;
        var team = document.getElementById('team-score');
        if (team) team.textContent = state.teamScore;
        var s1 = document.getElementById('p1-score');
        if (s1) s1.textContent = '⭐ ' + state.player1.score;
        var s2 = document.getElementById('p2-score');
        if (s2) s2.textContent = '⭐ ' + state.player2.score;
      }

      function statusText(p) {
        if (!p.answered) return '⏳ đang nghĩ...';
        if (!state.evaluated) return '✅ đã trả lời';
        var q = currentQ();
        return (q && p.answerIdx === q.correct) ? '🎉 trả lời đúng' : '💪 chưa đúng';
      }
      function renderPlayerStatus() {
        var el = document.getElementById('answer-status');
        if (el) {
          el.innerHTML = esc(state.player1.name) + ': ' + statusText(state.player1) +
            ' &nbsp;|&nbsp; ' + esc(state.player2.name) + ': ' + statusText(state.player2);
        }
        var i1 = document.getElementById('p1-icon');
        if (i1) i1.textContent = state.player1.answered ? '✅' : '⏳';
        var i2 = document.getElementById('p2-icon');
        if (i2) i2.textContent = state.player2.answered ? '✅' : (state.aiActive && !state.coopMode ? '🤖' : '⏳');
        updateScores();
      }

      function handleAnswer(idx) {
        if (state.screen !== 'playing' || state.player1.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player1.answered = true;
        state.player1.answerIdx = idx;
        var pts = idx === q.correct ? CORRECT_PTS : 0;
        state.player1.score += pts;
        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          if (i === idx) btn.classList.add(pts ? 'correct' : 'wrong');
        });
        emitCoopMove({ kind: 'answer', answerIdx: idx, questionIdx: state.questionIdx, score: pts });
        renderPlayerStatus();
        maybeEvaluate();
      }

      function applyPartnerAnswer(move) {
        if (state.player2.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player2.answered = true;
        state.player2.answerIdx = move.answerIdx != null ? move.answerIdx : -1;
        var pts = (typeof move.score === 'number' && isFinite(move.score))
          ? Math.max(0, Math.min(CORRECT_PTS, move.score))
          : (state.player2.answerIdx === q.correct ? CORRECT_PTS : 0);
        state.player2.score += pts;
        renderPlayerStatus();
        maybeEvaluate();
      }

      function maybeEvaluate() {
        if (state.player1.answered && state.player2.answered) evaluateRound(false);
      }

      // Chấm vòng chơi đúng một lần. Hết giờ mà một bạn đã đúng thì vẫn
      // được điểm của bạn đó (điểm đã cộng khi trả lời), không tính cả
      // vòng là sai.
      function evaluateRound(timedOut) {
        if (state.evaluated || state.screen !== 'playing') return;
        var q = currentQ();
        if (!q) return;
        state.evaluated = true;
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);

        var p1Correct = state.player1.answered && state.player1.answerIdx === q.correct;
        var p2Correct = state.player2.answered && state.player2.answerIdx === q.correct;
        if (p1Correct) state.localCorrectCount++;
        if (p2Correct) state.partnerCorrectCount++;

        var msg, color;
        if (p1Correct && p2Correct) {
          state.streak++;
          state.totalCorrect++;
          msg = '🎉 Cả đội trả lời đúng! +' + (CORRECT_PTS * 2) + ' điểm';
          color = 'var(--success)';
        } else if (p1Correct || p2Correct) {
          state.streak = 0;
          state.totalCorrect++;
          msg = timedOut
            ? '⏱️ Hết giờ! ' + (p1Correct ? 'Bạn' : esc(state.player2.name)) + ' đã đúng nên đội vẫn được +' + CORRECT_PTS + ' điểm'
            : '👍 Một bạn trả lời đúng! Đội được +' + CORRECT_PTS + ' điểm';
          color = 'var(--success)';
        } else {
          state.streak = 0;
          state.totalWrong++;
          msg = timedOut ? '⏱️ Hết giờ rồi!' : '💪 Chưa đúng, cố lên nhé!';
          color = 'var(--danger)';
        }

        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          btn.disabled = true;
          if (i === q.correct) btn.classList.add('correct');
          if (state.player2.answered && i === state.player2.answerIdx && typeof document.createElement === 'function') {
            var mark = document.createElement('span');
            mark.className = 'partner-mark';
            mark.textContent = '👥 đồng đội chọn';
            btn.appendChild(mark);
          }
        });
        var fb = document.getElementById('feedback');
        if (fb) {
          fb.style.color = color;
          fb.innerHTML = msg + '<br><span style="color:var(--ink);font-size:0.92rem;">Đáp án đúng: ' +
            esc(q.opts[q.correct]) + (q.explain ? ' — ' + esc(q.explain) : '') + '</span>';
        }
        var streakEl = document.getElementById('streak');
        if (streakEl) streakEl.textContent = state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '';
        renderPlayerStatus();
        toast(msg);
        clearTimeout(state.advanceTimeout);
        state.advanceTimeout = setTimeout(nextQuestion, timedOut ? 1800 : 1600);
      }

      function nextQuestion() {
        state.questionIdx++;
        if (state.questionIdx >= state.questions.length) {
          finishGame();
          return;
        }
        startQuestion();
      }

      function finishGame() {
        state.screen = 'result';
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);
        state.pendingPartner = {};
        updateScores();
        if (!state.gameOver) {
          state.gameOver = true;
          postToParent('game-over', {
            score: state.teamScore,
            correct: state.totalCorrect,
            totalQuestions: state.questions.length,
            timeUsed: 0,
            coinReward: Math.floor(state.teamScore / 10)
          });
        }
        render();
      }

      function renderPlayerCard(p, num) {
        return '<div class="player-card">' +
          '<div class="avatar" style="background:' + p.color + ';">' + esc((p.name || '?')[0]) + '</div>' +
          '<div><div class="name" id="p' + num + '-name">' + esc(p.name) + '</div>' +
          '<div class="pts" id="p' + num + '-score">⭐ ' + p.score + '</div></div>' +
          '<div class="status-icon" id="p' + num + '-icon">' +
          (p.answered ? '✅' : (num === 2 && state.aiActive && !state.coopMode ? '🤖' : '⏳')) + '</div>' +
          '</div>';
      }

      function renderPlaying() {
        var q = currentQ();
        if (!q) { finishGame(); return; }
        var letters = ['A', 'B', 'C', 'D'];
        var optsHtml = q.opts.map(function(opt, i) {
          return '<button class="option-btn" data-idx="' + i + '">' +
            '<span class="option-letter">' + letters[i] + '</span>' + esc(opt) + '</button>';
        }).join('');
        var progress = Math.round((state.questionIdx + 1) / state.questions.length * 100);
        root.innerHTML =
          '<div class="header">' +
          '<div class="title">🔢 Đếm Số Đồng Đội</div>' +
          '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">' + state.teamScore + '</span></div>' +
          '<div class="timer" id="timer-display">' + state.timer.toFixed(1) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' + renderPlayerCard(state.player1, 1) + renderPlayerCard(state.player2, 2) + '</div>' +
          '<div class="progress-bar"><div class="track"><div class="fill" style="width:' + progress + '%;"></div></div>' +
          '<div class="label">Vòng ' + (state.questionIdx + 1) + '/' + state.questions.length + '</div></div>' +
          '<div class="question-area">' +
          '<div class="question-badge">' + esc(q.badge || ('Vòng ' + (state.questionIdx + 1))) + '</div>' +
          (q.visualHtml ? '<div class="visual">' + q.visualHtml + '</div>' : '') +
          '<div class="question-text">' + esc(q.q) + '</div>' +
          '<div class="options-grid">' + optsHtml + '</div>' +
          '<div class="answer-status" id="answer-status"></div>' +
          '<div class="feedback" id="feedback"></div>' +
          '<div class="streak" id="streak">' + (state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '') + '</div>' +
          '</div>';
        document.querySelectorAll('.option-btn').forEach(function(btn) {
          btn.onclick = function() {
            var idx = parseInt(btn.dataset.idx, 10);
            if (!isNaN(idx)) handleAnswer(idx);
          };
        });
        renderPlayerStatus();
      }

      function renderResult() {
        var total = state.questions.length || TOTAL_ROUNDS;
        var maxScore = total * CORRECT_PTS * 2;
        var pct = maxScore > 0 ? Math.round(state.teamScore / maxScore * 100) : 0;
        var grade, icon;
        if (pct >= 80) { grade = 'Đội siêu giỏi!'; icon = '🏆'; }
        else if (pct >= 60) { grade = 'Tốt lắm!'; icon = '🌟'; }
        else if (pct >= 40) { grade = 'Khá ổn!'; icon = '👍'; }
        else { grade = 'Cố gắng nhé!'; icon = '💪'; }
        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Đội đã hoàn thành ' + total + ' vòng chơi!<br>' +
          esc(state.player1.name) + ' đúng ' + state.localCorrectCount + '/' + total + ' • ' +
          esc(state.player2.name) + ' đúng ' + state.partnerCorrectCount + '/' + total + '</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.teamScore + '</div><div class="label">Điểm đội</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + state.totalCorrect + '</div><div class="label">Vòng có bạn đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + state.totalWrong + '</div><div class="label">Vòng chưa đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + Math.floor(state.teamScore / 10) + '</div><div class="label">Xu nhận được</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div></div>';
        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          render();
        };
        document.getElementById('btn-replay').onclick = function() { startGame(false); };
      }

      function nameOf(v) {
        if (!v) return '';
        if (typeof v === 'string') return v;
        return v.acceptedByName || v.name || v.playerName || '';
      }
      function setPartner(name) {
        state.coopMode = true;
        state.aiActive = false;
        if (name) state.player2.name = name;
        var el = document.getElementById('p2-name');
        if (el) el.textContent = state.player2.name;
        if (state.screen === 'lobby') render();
        else if (state.screen === 'playing') renderPlayerStatus();
      }

      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        var d = e.data.data || {};
        if (e.data.type === 'init') {
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            var partnerName = nameOf(d.players[1]);
            if (partnerName && partnerName !== state.player1.name) {
              state.player2.name = partnerName;
              state.coopMode = true;
              state.aiActive = false;
            }
          }
          applyCoopInit(d);
          if (state.screen === 'lobby') render();
          else if (state.screen === 'playing') renderPlayerStatus();
        } else if (e.data.type === 'multiplayer-start' || e.data.type === 'invite-accepted') {
          applyCoopInit({ sessionId: d.sessionId, opponent: d.opponent, playMode: 'multiplayer' });
          setPartner(nameOf(d.opponent));
        } else if (e.data.type === 'opponent-move') {
          var om = d;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          // Bỏ qua tiếng vọng nước đi của chính mình.
          if (om.playerId && state._userId && String(om.playerId) === String(state._userId)) return;
          if (om.kind === 'partner-joined') {
            setPartner(om.playerName || om.name || om.partnerName || '');
            return;
          }
          if (om.kind === 'start') {
            if (state.screen === 'playing') return;
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            startGame(true);
            return;
          }
          if (om.kind === 'answer') {
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            var qi = om.questionIdx;
            if (qi == null) return;
            if (state.screen === 'playing' && qi === state.questionIdx) {
              if (!state.evaluated) applyPartnerAnswer(om);
            } else if (qi > state.questionIdx || state.screen !== 'playing') {
              // Đồng đội nhanh hơn một vòng: đệm lại, không bỏ mất đáp án.
              if (!state.pendingPartner[qi]) state.pendingPartner[qi] = om;
            }
            // qi < vòng hiện tại: đáp án đến muộn của vòng đã qua, bỏ qua.
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/picture-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Đoán Hình Cùng Nhau</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --accent: #ea580c;
      --accent2: #db2777;
      --success: #16a34a;
      --danger: #dc2626;
      --warning: #d97706;
      --ink: #1e293b;
      --dim: #64748b;
      --card: #ffffff;
      --gold: #f59e0b;
    }
    html, body {
      min-height: 100%;
      background: linear-gradient(160deg, #e0f2fe 0%, #fef9c3 55%, #fce7f3 100%);
      color: var(--ink);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }
    #root { min-height: 100vh; display: flex; flex-direction: column; }
    button { font-family: inherit; cursor: pointer; border: none; background: none; touch-action: manipulation; }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.45; } }
    @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
    @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

    .header {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 16px; background: rgba(255,255,255,0.85);
      border-bottom: 3px solid var(--accent); flex-shrink: 0;
    }
    .header .title { font-size: 1rem; font-weight: 800; color: var(--accent); }
    .header .team-score { font-size: 1rem; font-weight: 800; }
    .header .team-score .score-num { color: var(--gold); font-size: 1.2rem; }
    .header .timer { font-size: 1.15rem; font-weight: 800; color: var(--accent); min-width: 54px; text-align: right; }
    .header .timer.warning { color: var(--warning); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    .player-bar { display: flex; justify-content: center; gap: 14px; padding: 10px 12px 2px; flex-wrap: wrap; }
    .player-card {
      display: flex; align-items: center; gap: 10px; padding: 8px 16px;
      border-radius: 999px; background: var(--card); border: 3px solid #e2e8f0; min-width: 150px;
    }
    .player-card .avatar {
      width: 36px; height: 36px; border-radius: 50%; color: #fff; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-weight: 800;
    }
    .player-card .name { font-size: 0.9rem; font-weight: 700; }
    .player-card .pts { font-size: 0.78rem; color: var(--gold); font-weight: 800; }
    .player-card .status-icon { font-size: 1.1rem; margin-left: auto; }

    .progress-bar { display: flex; align-items: center; gap: 8px; padding: 10px 16px 0; }
    .progress-bar .track { flex: 1; height: 10px; border-radius: 999px; background: rgba(255,255,255,0.8); overflow: hidden; }
    .progress-bar .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width 0.4s ease; }
    .progress-bar .label { font-size: 0.8rem; font-weight: 700; color: var(--dim); white-space: nowrap; }

    .question-area {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 14px 16px 22px; animation: popIn 0.25s ease;
    }
    .question-badge {
      padding: 4px 16px; border-radius: 999px; background: var(--accent); color: #fff;
      font-size: 0.82rem; font-weight: 800; margin-bottom: 12px;
    }
    .visual { text-align: center; margin-bottom: 14px; max-width: 560px; }
    .big-emoji { font-size: 6rem; line-height: 1.15; animation: bounce 1.6s ease-in-out infinite; }
    .count-grid {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 10px;
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 20px; font-size: 2.1rem; line-height: 1.25;
    }
    .sequence-line {
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 22px; font-size: 1.7rem; font-weight: 800;
      letter-spacing: 1px; word-break: break-word;
    }
    .question-text { font-size: 1.35rem; font-weight: 800; text-align: center; line-height: 1.45; margin-bottom: 20px; max-width: 540px; }
    .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; max-width: 520px; }
    .option-btn {
      padding: 16px 14px; border-radius: 18px; background: var(--card);
      border: 3px solid #e2e8f0; color: var(--ink); font-size: 1.08rem; font-weight: 800;
      text-align: center; transition: all 0.15s; position: relative;
      box-shadow: 0 4px 0 #e2e8f0;
    }
    .option-btn:hover:not(:disabled) { border-color: var(--accent); transform: translateY(-2px); }
    .option-btn:active:not(:disabled) { transform: scale(0.97); }
    .option-btn.correct { border-color: var(--success); background: #dcfce7; color: var(--success); }
    .option-btn.wrong { border-color: var(--danger); background: #fee2e2; color: var(--danger); }
    .option-btn:disabled { cursor: default; }
    .option-btn .option-letter { position: absolute; top: 5px; left: 10px; font-size: 0.7rem; opacity: 0.45; }
    .option-btn .partner-mark {
      position: absolute; bottom: 4px; right: 8px; font-size: 0.68rem; font-weight: 800; color: #db2777;
    }
    .answer-status { margin-top: 16px; font-size: 0.92rem; font-weight: 700; color: var(--dim); text-align: center; }
    .feedback { margin-top: 8px; font-size: 1rem; font-weight: 800; text-align: center; min-height: 1.4em; }
    .streak { margin-top: 4px; font-size: 0.9rem; font-weight: 800; color: var(--gold); }

    .lobby, .result-screen {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 24px; text-align: center; animation: popIn 0.3s ease;
    }
    .lobby-icon, .result-icon { font-size: 4.2rem; margin-bottom: 12px; animation: bounce 1.6s ease-in-out infinite; }
    .lobby-title, .result-title { font-size: 1.7rem; font-weight: 900; color: var(--accent); margin-bottom: 8px; }
    .lobby-subtitle, .result-subtitle { font-size: 0.98rem; color: var(--dim); font-weight: 600; margin-bottom: 22px; line-height: 1.55; }
    .lobby-players { display: flex; gap: 22px; margin-bottom: 22px; flex-wrap: wrap; justify-content: center; }
    .lobby-player { width: 92px; }
    .lobby-player .avatar-lg {
      width: 60px; height: 60px; border-radius: 50%; color: #fff; font-size: 1.5rem; font-weight: 800;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 8px;
      border: 3px solid #fff; box-shadow: 0 4px 14px rgba(0,0,0,0.15);
    }
    .lobby-player .pname { font-size: 0.85rem; font-weight: 800; word-break: break-word; }
    .lobby-player .pstatus { font-size: 0.72rem; color: var(--dim); font-weight: 700; }
    .big-btn {
      padding: 15px 42px; border-radius: 999px; font-size: 1.05rem; font-weight: 900; color: #fff;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      box-shadow: 0 6px 0 rgba(0,0,0,0.18); transition: all 0.15s;
    }
    .big-btn:hover { transform: translateY(-2px); }
    .big-btn:active { transform: scale(0.97); }
    .result-stats { display: flex; gap: 14px; margin-bottom: 28px; flex-wrap: wrap; justify-content: center; }
    .result-stat { padding: 16px 20px; border-radius: 20px; background: var(--card); border: 3px solid #e2e8f0; min-width: 104px; }
    .result-stat .num { font-size: 1.8rem; font-weight: 900; }
    .result-stat .label { font-size: 0.75rem; color: var(--dim); font-weight: 700; margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
    .result-btn { padding: 13px 30px; border-radius: 999px; font-size: 0.98rem; font-weight: 900; }
    .result-btn.primary { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: #fff; box-shadow: 0 5px 0 rgba(0,0,0,0.18); }
    .result-btn.secondary { background: var(--card); color: var(--ink); border: 3px solid #e2e8f0; }

    .toast {
      position: fixed; top: 16px; left: 50%; z-index: 999;
      transform: translateX(-50%) translateY(-70px); transition: transform 0.3s ease;
      padding: 11px 22px; border-radius: 999px; background: var(--ink); color: #fff;
      font-size: 0.9rem; font-weight: 800; box-shadow: 0 8px 24px rgba(0,0,0,0.3);
      max-width: 92vw; text-align: center;
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    @media (max-width: 480px) {
      .question-text { font-size: 1.15rem; }
      .big-emoji { font-size: 4.6rem; }
      .count-grid { font-size: 1.7rem; padding: 14px; }
      .sequence-line { font-size: 1.3rem; padding: 14px; }
      .option-btn { padding: 14px 8px; font-size: 1rem; }
      .player-card { min-width: 132px; padding: 7px 12px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var TIMER_PER_Q = 15;
      var TOTAL_ROUNDS = 10;
      var CORRECT_PTS = 100;

      var state = {
        screen: 'lobby',
        teamScore: 0,
        questionIdx: 0,
        timer: TIMER_PER_Q,
        timerInterval: null,
        advanceTimeout: null,
        aiTimeout: null,
        player1: { name: 'Bạn', score: 0, color: '#3b82f6', answered: false, answerIdx: -1 },
        player2: { name: 'AI Bot', score: 0, color: '#ec4899', answered: false, answerIdx: -1 },
        questions: [],
        streak: 0,
        totalCorrect: 0,
        totalWrong: 0,
        localCorrectCount: 0,
        partnerCorrectCount: 0,
        evaluated: false,
        gameOver: false,
        coopMode: false,
        aiActive: true,
        _userId: null,
        _isHost: null,
        pendingPartner: {}
      };

      function esc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }
      function toast(msg) {
        var t = document.getElementById('toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }
      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // nội dung/thứ tự vòng chơi; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      // Chơi một mình (không sessionId): coopRandom() = Math.random,
      // đồng đội là AI Bot tự trả lời sau một lúc.
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (!d) return;
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      // Mọi nội dung vòng chơi CHỈ sinh từ coopRandom() để hai máy giống hệt nhau.
      function shuffleCoop(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(coopRandom() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }
      function randIntCoop(min, max) {
        return min + Math.floor(coopRandom() * (max - min + 1));
      }
      // Trộn 4 đáp án, trả về {opts, correct} với correct là vị trí mới của đáp án đúng.
      function makeOptions(correctText, wrongTexts) {
        var items = [{ t: String(correctText), ok: true }];
        wrongTexts.forEach(function(t) { items.push({ t: String(t), ok: false }); });
        items = shuffleCoop(items);
        var correct = 0;
        items.forEach(function(it, i) { if (it.ok) correct = i; });
        return { opts: items.map(function(it) { return it.t; }), correct: correct };
      }

      // Đoán hình emoji lớn. Đáp án nhiễu lấy từ tên các hình khác
      // trong ngân hàng nên không bao giờ trùng đáp án đúng.
      var BANK = [
        { e: '🦁', name: 'Con sư tử' },
        { e: '🐘', name: 'Con voi' },
        { e: '🍕', name: 'Bánh pizza' },
        { e: '🚀', name: 'Tên lửa' },
        { e: '🎸', name: 'Đàn guitar' },
        { e: '🍎', name: 'Quả táo' },
        { e: '🐧', name: 'Chim cánh cụt' },
        { e: '🌻', name: 'Hoa hướng dương' },
        { e: '🚲', name: 'Xe đạp' },
        { e: '🦋', name: 'Con bướm' },
        { e: '🍦', name: 'Cây kem' },
        { e: '⚽', name: 'Quả bóng đá' },
        { e: '🐢', name: 'Con rùa' },
        { e: '🍌', name: 'Quả chuối' },
        { e: '✈️', name: 'Máy bay' },
        { e: '🎂', name: 'Bánh sinh nhật' },
        { e: '🐙', name: 'Con bạch tuộc' },
        { e: '🌈', name: 'Cầu vồng' },
        { e: '🚗', name: 'Xe ô tô' },
        { e: '🍓', name: 'Quả dâu tây' },
        { e: '🦉', name: 'Con cú mèo' },
        { e: '⛄', name: 'Người tuyết' },
        { e: '🎈', name: 'Quả bóng bay' },
        { e: '🐳', name: 'Cá voi' },
        { e: '🍇', name: 'Chùm nho' },
        { e: '🏠', name: 'Ngôi nhà' },
        { e: '🐰', name: 'Con thỏ' },
        { e: '🍉', name: 'Quả dưa hấu' }
      ];

      function buildRounds() {
        return shuffleCoop(BANK).slice(0, TOTAL_ROUNDS).map(function(item) {
          var wrong = shuffleCoop(BANK.filter(function(x) { return x.name !== item.name; }))
            .slice(0, 3)
            .map(function(x) { return x.name; });
          var made = makeOptions(item.name, wrong);
          return {
            badge: '🖼️ Đoán hình',
            visualHtml: '<div class="big-emoji">' + item.e + '</div>',
            q: 'Đây là hình gì?',
            opts: made.opts,
            correct: made.correct,
            explain: 'Đó là ' + item.name.toLowerCase()
          };
        });
      }

      function currentQ() { return state.questions[state.questionIdx] || null; }

      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var p2Status = state.coopMode ? '✅ Đồng đội sẵn sàng' : '🤖 Chơi cùng AI Bot';
        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🖼️</div>' +
          '<div class="lobby-title">Đoán Hình Cùng Nhau</div>' +
          '<div class="lobby-subtitle">Nhìn hình thật kỹ và đoán xem đó là gì nhé!<br>Hai bạn cùng trả lời một câu hỏi — điểm cộng chung cho cả đội!</div>' +
          '<div class="lobby-players">' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">' + esc((state.player1.name || '?')[0]) + '</div>' +
          '<div class="pname">' + esc(state.player1.name) + '</div><div class="pstatus">✅ Sẵn sàng</div></div>' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">' + esc((state.player2.name || '?')[0]) + '</div>' +
          '<div class="pname" id="p2-name">' + esc(state.player2.name) + '</div><div class="pstatus">' + p2Status + '</div></div>' +
          '</div>' +
          '<div style="font-size:0.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 ' +
          (state.coopMode ? 'Chế độ: Đồng đội 2 người' : 'Chế độ: Chơi một mình với AI Bot') +
          ' • ' + TOTAL_ROUNDS + ' vòng • ' + TIMER_PER_Q + ' giây/vòng</div>' +
          '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';
        document.getElementById('btn-start').onclick = function() { startGame(false); };
      }

      function startGame(remote) {
        clearInterval(state.timerInterval);
        clearTimeout(state.advanceTimeout);
        clearTimeout(state.aiTimeout);
        if (!remote) state.pendingPartner = {};
        _remoteStart = !!remote;
        emitCoopStart();
        state.questions = buildRounds();
        state.screen = 'playing';
        state.questionIdx = 0;
        state.teamScore = 0;
        state.streak = 0;
        state.totalCorrect = 0;
        state.totalWrong = 0;
        state.localCorrectCount = 0;
        state.partnerCorrectCount = 0;
        state.player1.score = 0;
        state.player2.score = 0;
        state.gameOver = false;
        startQuestion();
      }

      function startQuestion() {
        state.player1.answered = false;
        state.player1.answerIdx = -1;
        state.player2.answered = false;
        state.player2.answerIdx = -1;
        state.evaluated = false;
        state.timer = TIMER_PER_Q;
        render();
        // Đáp án đồng đội đến sớm (vòng kế) đã được đệm lại — áp dụng ngay.
        var buffered = state.pendingPartner[state.questionIdx];
        if (buffered) {
          delete state.pendingPartner[state.questionIdx];
          applyPartnerAnswer(buffered);
        }
        if (!state.evaluated) {
          startTimer();
          if (state.aiActive && !state.coopMode) scheduleAIAnswer();
        }
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var el = document.getElementById('timer-display');
          if (el) {
            el.textContent = state.timer.toFixed(1) + 's';
            el.className = 'timer' + (state.timer <= 5 ? ' danger' : state.timer <= 8 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            evaluateRound(true);
          }
        }, 100);
      }

      function scheduleAIAnswer() {
        var idx = state.questionIdx;
        var delay = 1800 + Math.random() * 3200;
        clearTimeout(state.aiTimeout);
        state.aiTimeout = setTimeout(function() {
          if (state.screen !== 'playing' || state.questionIdx !== idx) return;
          if (state.player2.answered || state.evaluated) return;
          var q = currentQ();
          if (!q) return;
          var aiIdx;
          if (Math.random() < 0.7) {
            aiIdx = q.correct;
          } else {
            var wrong = [0, 1, 2, 3].filter(function(i) { return i !== q.correct; });
            aiIdx = wrong[Math.floor(Math.random() * wrong.length)];
          }
          applyPartnerAnswer({ answerIdx: aiIdx, questionIdx: idx, score: aiIdx === q.correct ? CORRECT_PTS : 0 });
        }, delay);
      }

      function updateScores() {
        state.teamScore = state.player1.score + state.player2.score;
        var team = document.getElementById('team-score');
        if (team) team.textContent = state.teamScore;
        var s1 = document.getElementById('p1-score');
        if (s1) s1.textContent = '⭐ ' + state.player1.score;
        var s2 = document.getElementById('p2-score');
        if (s2) s2.textContent = '⭐ ' + state.player2.score;
      }

      function statusText(p) {
        if (!p.answered) return '⏳ đang nghĩ...';
        if (!state.evaluated) return '✅ đã trả lời';
        var q = currentQ();
        return (q && p.answerIdx === q.correct) ? '🎉 trả lời đúng' : '💪 chưa đúng';
      }
      function renderPlayerStatus() {
        var el = document.getElementById('answer-status');
        if (el) {
          el.innerHTML = esc(state.player1.name) + ': ' + statusText(state.player1) +
            ' &nbsp;|&nbsp; ' + esc(state.player2.name) + ': ' + statusText(state.player2);
        }
        var i1 = document.getElementById('p1-icon');
        if (i1) i1.textContent = state.player1.answered ? '✅' : '⏳';
        var i2 = document.getElementById('p2-icon');
        if (i2) i2.textContent = state.player2.answered ? '✅' : (state.aiActive && !state.coopMode ? '🤖' : '⏳');
        updateScores();
      }

      function handleAnswer(idx) {
        if (state.screen !== 'playing' || state.player1.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player1.answered = true;
        state.player1.answerIdx = idx;
        var pts = idx === q.correct ? CORRECT_PTS : 0;
        state.player1.score += pts;
        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          if (i === idx) btn.classList.add(pts ? 'correct' : 'wrong');
        });
        emitCoopMove({ kind: 'answer', answerIdx: idx, questionIdx: state.questionIdx, score: pts });
        renderPlayerStatus();
        maybeEvaluate();
      }

      function applyPartnerAnswer(move) {
        if (state.player2.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player2.answered = true;
        state.player2.answerIdx = move.answerIdx != null ? move.answerIdx : -1;
        var pts = (typeof move.score === 'number' && isFinite(move.score))
          ? Math.max(0, Math.min(CORRECT_PTS, move.score))
          : (state.player2.answerIdx === q.correct ? CORRECT_PTS : 0);
        state.player2.score += pts;
        renderPlayerStatus();
        maybeEvaluate();
      }

      function maybeEvaluate() {
        if (state.player1.answered && state.player2.answered) evaluateRound(false);
      }

      // Chấm vòng chơi đúng một lần. Hết giờ mà một bạn đã đúng thì vẫn
      // được điểm của bạn đó (điểm đã cộng khi trả lời), không tính cả
      // vòng là sai.
      function evaluateRound(timedOut) {
        if (state.evaluated || state.screen !== 'playing') return;
        var q = currentQ();
        if (!q) return;
        state.evaluated = true;
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);

        var p1Correct = state.player1.answered && state.player1.answerIdx === q.correct;
        var p2Correct = state.player2.answered && state.player2.answerIdx === q.correct;
        if (p1Correct) state.localCorrectCount++;
        if (p2Correct) state.partnerCorrectCount++;

        var msg, color;
        if (p1Correct && p2Correct) {
          state.streak++;
          state.totalCorrect++;
          msg = '🎉 Cả đội trả lời đúng! +' + (CORRECT_PTS * 2) + ' điểm';
          color = 'var(--success)';
        } else if (p1Correct || p2Correct) {
          state.streak = 0;
          state.totalCorrect++;
          msg = timedOut
            ? '⏱️ Hết giờ! ' + (p1Correct ? 'Bạn' : esc(state.player2.name)) + ' đã đúng nên đội vẫn được +' + CORRECT_PTS + ' điểm'
            : '👍 Một bạn trả lời đúng! Đội được +' + CORRECT_PTS + ' điểm';
          color = 'var(--success)';
        } else {
          state.streak = 0;
          state.totalWrong++;
          msg = timedOut ? '⏱️ Hết giờ rồi!' : '💪 Chưa đúng, cố lên nhé!';
          color = 'var(--danger)';
        }

        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          btn.disabled = true;
          if (i === q.correct) btn.classList.add('correct');
          if (state.player2.answered && i === state.player2.answerIdx && typeof document.createElement === 'function') {
            var mark = document.createElement('span');
            mark.className = 'partner-mark';
            mark.textContent = '👥 đồng đội chọn';
            btn.appendChild(mark);
          }
        });
        var fb = document.getElementById('feedback');
        if (fb) {
          fb.style.color = color;
          fb.innerHTML = msg + '<br><span style="color:var(--ink);font-size:0.92rem;">Đáp án đúng: ' +
            esc(q.opts[q.correct]) + (q.explain ? ' — ' + esc(q.explain) : '') + '</span>';
        }
        var streakEl = document.getElementById('streak');
        if (streakEl) streakEl.textContent = state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '';
        renderPlayerStatus();
        toast(msg);
        clearTimeout(state.advanceTimeout);
        state.advanceTimeout = setTimeout(nextQuestion, timedOut ? 1800 : 1600);
      }

      function nextQuestion() {
        state.questionIdx++;
        if (state.questionIdx >= state.questions.length) {
          finishGame();
          return;
        }
        startQuestion();
      }

      function finishGame() {
        state.screen = 'result';
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);
        state.pendingPartner = {};
        updateScores();
        if (!state.gameOver) {
          state.gameOver = true;
          postToParent('game-over', {
            score: state.teamScore,
            correct: state.totalCorrect,
            totalQuestions: state.questions.length,
            timeUsed: 0,
            coinReward: Math.floor(state.teamScore / 10)
          });
        }
        render();
      }

      function renderPlayerCard(p, num) {
        return '<div class="player-card">' +
          '<div class="avatar" style="background:' + p.color + ';">' + esc((p.name || '?')[0]) + '</div>' +
          '<div><div class="name" id="p' + num + '-name">' + esc(p.name) + '</div>' +
          '<div class="pts" id="p' + num + '-score">⭐ ' + p.score + '</div></div>' +
          '<div class="status-icon" id="p' + num + '-icon">' +
          (p.answered ? '✅' : (num === 2 && state.aiActive && !state.coopMode ? '🤖' : '⏳')) + '</div>' +
          '</div>';
      }

      function renderPlaying() {
        var q = currentQ();
        if (!q) { finishGame(); return; }
        var letters = ['A', 'B', 'C', 'D'];
        var optsHtml = q.opts.map(function(opt, i) {
          return '<button class="option-btn" data-idx="' + i + '">' +
            '<span class="option-letter">' + letters[i] + '</span>' + esc(opt) + '</button>';
        }).join('');
        var progress = Math.round((state.questionIdx + 1) / state.questions.length * 100);
        root.innerHTML =
          '<div class="header">' +
          '<div class="title">🖼️ Đoán Hình Cùng Nhau</div>' +
          '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">' + state.teamScore + '</span></div>' +
          '<div class="timer" id="timer-display">' + state.timer.toFixed(1) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' + renderPlayerCard(state.player1, 1) + renderPlayerCard(state.player2, 2) + '</div>' +
          '<div class="progress-bar"><div class="track"><div class="fill" style="width:' + progress + '%;"></div></div>' +
          '<div class="label">Vòng ' + (state.questionIdx + 1) + '/' + state.questions.length + '</div></div>' +
          '<div class="question-area">' +
          '<div class="question-badge">' + esc(q.badge || ('Vòng ' + (state.questionIdx + 1))) + '</div>' +
          (q.visualHtml ? '<div class="visual">' + q.visualHtml + '</div>' : '') +
          '<div class="question-text">' + esc(q.q) + '</div>' +
          '<div class="options-grid">' + optsHtml + '</div>' +
          '<div class="answer-status" id="answer-status"></div>' +
          '<div class="feedback" id="feedback"></div>' +
          '<div class="streak" id="streak">' + (state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '') + '</div>' +
          '</div>';
        document.querySelectorAll('.option-btn').forEach(function(btn) {
          btn.onclick = function() {
            var idx = parseInt(btn.dataset.idx, 10);
            if (!isNaN(idx)) handleAnswer(idx);
          };
        });
        renderPlayerStatus();
      }

      function renderResult() {
        var total = state.questions.length || TOTAL_ROUNDS;
        var maxScore = total * CORRECT_PTS * 2;
        var pct = maxScore > 0 ? Math.round(state.teamScore / maxScore * 100) : 0;
        var grade, icon;
        if (pct >= 80) { grade = 'Đội siêu giỏi!'; icon = '🏆'; }
        else if (pct >= 60) { grade = 'Tốt lắm!'; icon = '🌟'; }
        else if (pct >= 40) { grade = 'Khá ổn!'; icon = '👍'; }
        else { grade = 'Cố gắng nhé!'; icon = '💪'; }
        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Đội đã hoàn thành ' + total + ' vòng chơi!<br>' +
          esc(state.player1.name) + ' đúng ' + state.localCorrectCount + '/' + total + ' • ' +
          esc(state.player2.name) + ' đúng ' + state.partnerCorrectCount + '/' + total + '</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.teamScore + '</div><div class="label">Điểm đội</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + state.totalCorrect + '</div><div class="label">Vòng có bạn đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + state.totalWrong + '</div><div class="label">Vòng chưa đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + Math.floor(state.teamScore / 10) + '</div><div class="label">Xu nhận được</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div></div>';
        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          render();
        };
        document.getElementById('btn-replay').onclick = function() { startGame(false); };
      }

      function nameOf(v) {
        if (!v) return '';
        if (typeof v === 'string') return v;
        return v.acceptedByName || v.name || v.playerName || '';
      }
      function setPartner(name) {
        state.coopMode = true;
        state.aiActive = false;
        if (name) state.player2.name = name;
        var el = document.getElementById('p2-name');
        if (el) el.textContent = state.player2.name;
        if (state.screen === 'lobby') render();
        else if (state.screen === 'playing') renderPlayerStatus();
      }

      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        var d = e.data.data || {};
        if (e.data.type === 'init') {
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            var partnerName = nameOf(d.players[1]);
            if (partnerName && partnerName !== state.player1.name) {
              state.player2.name = partnerName;
              state.coopMode = true;
              state.aiActive = false;
            }
          }
          applyCoopInit(d);
          if (state.screen === 'lobby') render();
          else if (state.screen === 'playing') renderPlayerStatus();
        } else if (e.data.type === 'multiplayer-start' || e.data.type === 'invite-accepted') {
          applyCoopInit({ sessionId: d.sessionId, opponent: d.opponent, playMode: 'multiplayer' });
          setPartner(nameOf(d.opponent));
        } else if (e.data.type === 'opponent-move') {
          var om = d;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          // Bỏ qua tiếng vọng nước đi của chính mình.
          if (om.playerId && state._userId && String(om.playerId) === String(state._userId)) return;
          if (om.kind === 'partner-joined') {
            setPartner(om.playerName || om.name || om.partnerName || '');
            return;
          }
          if (om.kind === 'start') {
            if (state.screen === 'playing') return;
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            startGame(true);
            return;
          }
          if (om.kind === 'answer') {
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            var qi = om.questionIdx;
            if (qi == null) return;
            if (state.screen === 'playing' && qi === state.questionIdx) {
              if (!state.evaluated) applyPartnerAnswer(om);
            } else if (qi > state.questionIdx || state.screen !== 'playing') {
              // Đồng đội nhanh hơn một vòng: đệm lại, không bỏ mất đáp án.
              if (!state.pendingPartner[qi]) state.pendingPartner[qi] = om;
            }
            // qi < vòng hiện tại: đáp án đến muộn của vòng đã qua, bỏ qua.
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/sequence-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Nối Dãy Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --accent: #0d9488;
      --accent2: #7c3aed;
      --success: #16a34a;
      --danger: #dc2626;
      --warning: #d97706;
      --ink: #1e293b;
      --dim: #64748b;
      --card: #ffffff;
      --gold: #f59e0b;
    }
    html, body {
      min-height: 100%;
      background: linear-gradient(160deg, #e0f2fe 0%, #fef9c3 55%, #fce7f3 100%);
      color: var(--ink);
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }
    #root { min-height: 100vh; display: flex; flex-direction: column; }
    button { font-family: inherit; cursor: pointer; border: none; background: none; touch-action: manipulation; }
    @keyframes pulse { from { opacity: 1; } to { opacity: 0.45; } }
    @keyframes popIn { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
    @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

    .header {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 16px; background: rgba(255,255,255,0.85);
      border-bottom: 3px solid var(--accent); flex-shrink: 0;
    }
    .header .title { font-size: 1rem; font-weight: 800; color: var(--accent); }
    .header .team-score { font-size: 1rem; font-weight: 800; }
    .header .team-score .score-num { color: var(--gold); font-size: 1.2rem; }
    .header .timer { font-size: 1.15rem; font-weight: 800; color: var(--accent); min-width: 54px; text-align: right; }
    .header .timer.warning { color: var(--warning); }
    .header .timer.danger { color: var(--danger); animation: pulse 0.5s infinite alternate; }

    .player-bar { display: flex; justify-content: center; gap: 14px; padding: 10px 12px 2px; flex-wrap: wrap; }
    .player-card {
      display: flex; align-items: center; gap: 10px; padding: 8px 16px;
      border-radius: 999px; background: var(--card); border: 3px solid #e2e8f0; min-width: 150px;
    }
    .player-card .avatar {
      width: 36px; height: 36px; border-radius: 50%; color: #fff; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center; font-weight: 800;
    }
    .player-card .name { font-size: 0.9rem; font-weight: 700; }
    .player-card .pts { font-size: 0.78rem; color: var(--gold); font-weight: 800; }
    .player-card .status-icon { font-size: 1.1rem; margin-left: auto; }

    .progress-bar { display: flex; align-items: center; gap: 8px; padding: 10px 16px 0; }
    .progress-bar .track { flex: 1; height: 10px; border-radius: 999px; background: rgba(255,255,255,0.8); overflow: hidden; }
    .progress-bar .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent), var(--accent2)); transition: width 0.4s ease; }
    .progress-bar .label { font-size: 0.8rem; font-weight: 700; color: var(--dim); white-space: nowrap; }

    .question-area {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 14px 16px 22px; animation: popIn 0.25s ease;
    }
    .question-badge {
      padding: 4px 16px; border-radius: 999px; background: var(--accent); color: #fff;
      font-size: 0.82rem; font-weight: 800; margin-bottom: 12px;
    }
    .visual { text-align: center; margin-bottom: 14px; max-width: 560px; }
    .big-emoji { font-size: 6rem; line-height: 1.15; animation: bounce 1.6s ease-in-out infinite; }
    .count-grid {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 10px;
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 20px; font-size: 2.1rem; line-height: 1.25;
    }
    .sequence-line {
      background: rgba(255,255,255,0.85); border: 3px dashed var(--accent);
      border-radius: 24px; padding: 18px 22px; font-size: 1.7rem; font-weight: 800;
      letter-spacing: 1px; word-break: break-word;
    }
    .question-text { font-size: 1.35rem; font-weight: 800; text-align: center; line-height: 1.45; margin-bottom: 20px; max-width: 540px; }
    .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; max-width: 520px; }
    .option-btn {
      padding: 16px 14px; border-radius: 18px; background: var(--card);
      border: 3px solid #e2e8f0; color: var(--ink); font-size: 1.08rem; font-weight: 800;
      text-align: center; transition: all 0.15s; position: relative;
      box-shadow: 0 4px 0 #e2e8f0;
    }
    .option-btn:hover:not(:disabled) { border-color: var(--accent); transform: translateY(-2px); }
    .option-btn:active:not(:disabled) { transform: scale(0.97); }
    .option-btn.correct { border-color: var(--success); background: #dcfce7; color: var(--success); }
    .option-btn.wrong { border-color: var(--danger); background: #fee2e2; color: var(--danger); }
    .option-btn:disabled { cursor: default; }
    .option-btn .option-letter { position: absolute; top: 5px; left: 10px; font-size: 0.7rem; opacity: 0.45; }
    .option-btn .partner-mark {
      position: absolute; bottom: 4px; right: 8px; font-size: 0.68rem; font-weight: 800; color: #db2777;
    }
    .answer-status { margin-top: 16px; font-size: 0.92rem; font-weight: 700; color: var(--dim); text-align: center; }
    .feedback { margin-top: 8px; font-size: 1rem; font-weight: 800; text-align: center; min-height: 1.4em; }
    .streak { margin-top: 4px; font-size: 0.9rem; font-weight: 800; color: var(--gold); }

    .lobby, .result-screen {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 24px; text-align: center; animation: popIn 0.3s ease;
    }
    .lobby-icon, .result-icon { font-size: 4.2rem; margin-bottom: 12px; animation: bounce 1.6s ease-in-out infinite; }
    .lobby-title, .result-title { font-size: 1.7rem; font-weight: 900; color: var(--accent); margin-bottom: 8px; }
    .lobby-subtitle, .result-subtitle { font-size: 0.98rem; color: var(--dim); font-weight: 600; margin-bottom: 22px; line-height: 1.55; }
    .lobby-players { display: flex; gap: 22px; margin-bottom: 22px; flex-wrap: wrap; justify-content: center; }
    .lobby-player { width: 92px; }
    .lobby-player .avatar-lg {
      width: 60px; height: 60px; border-radius: 50%; color: #fff; font-size: 1.5rem; font-weight: 800;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 8px;
      border: 3px solid #fff; box-shadow: 0 4px 14px rgba(0,0,0,0.15);
    }
    .lobby-player .pname { font-size: 0.85rem; font-weight: 800; word-break: break-word; }
    .lobby-player .pstatus { font-size: 0.72rem; color: var(--dim); font-weight: 700; }
    .big-btn {
      padding: 15px 42px; border-radius: 999px; font-size: 1.05rem; font-weight: 900; color: #fff;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      box-shadow: 0 6px 0 rgba(0,0,0,0.18); transition: all 0.15s;
    }
    .big-btn:hover { transform: translateY(-2px); }
    .big-btn:active { transform: scale(0.97); }
    .result-stats { display: flex; gap: 14px; margin-bottom: 28px; flex-wrap: wrap; justify-content: center; }
    .result-stat { padding: 16px 20px; border-radius: 20px; background: var(--card); border: 3px solid #e2e8f0; min-width: 104px; }
    .result-stat .num { font-size: 1.8rem; font-weight: 900; }
    .result-stat .label { font-size: 0.75rem; color: var(--dim); font-weight: 700; margin-top: 4px; }
    .result-buttons { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
    .result-btn { padding: 13px 30px; border-radius: 999px; font-size: 0.98rem; font-weight: 900; }
    .result-btn.primary { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: #fff; box-shadow: 0 5px 0 rgba(0,0,0,0.18); }
    .result-btn.secondary { background: var(--card); color: var(--ink); border: 3px solid #e2e8f0; }

    .toast {
      position: fixed; top: 16px; left: 50%; z-index: 999;
      transform: translateX(-50%) translateY(-70px); transition: transform 0.3s ease;
      padding: 11px 22px; border-radius: 999px; background: var(--ink); color: #fff;
      font-size: 0.9rem; font-weight: 800; box-shadow: 0 8px 24px rgba(0,0,0,0.3);
      max-width: 92vw; text-align: center;
    }
    .toast.show { transform: translateX(-50%) translateY(0); }

    @media (max-width: 480px) {
      .question-text { font-size: 1.15rem; }
      .big-emoji { font-size: 4.6rem; }
      .count-grid { font-size: 1.7rem; padding: 14px; }
      .sequence-line { font-size: 1.3rem; padding: 14px; }
      .option-btn { padding: 14px 8px; font-size: 1rem; }
      .player-card { min-width: 132px; padding: 7px 12px; }
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>

  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var TIMER_PER_Q = 25;
      var TOTAL_ROUNDS = 10;
      var CORRECT_PTS = 100;

      var state = {
        screen: 'lobby',
        teamScore: 0,
        questionIdx: 0,
        timer: TIMER_PER_Q,
        timerInterval: null,
        advanceTimeout: null,
        aiTimeout: null,
        player1: { name: 'Bạn', score: 0, color: '#3b82f6', answered: false, answerIdx: -1 },
        player2: { name: 'AI Bot', score: 0, color: '#ec4899', answered: false, answerIdx: -1 },
        questions: [],
        streak: 0,
        totalCorrect: 0,
        totalWrong: 0,
        localCorrectCount: 0,
        partnerCorrectCount: 0,
        evaluated: false,
        gameOver: false,
        coopMode: false,
        aiActive: true,
        _userId: null,
        _isHost: null,
        pendingPartner: {}
      };

      function esc(s) {
        return String(s == null ? '' : s)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }
      function toast(msg) {
        var t = document.getElementById('toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        setTimeout(function() { t.classList.remove('show'); }, 2200);
      }
      function postToParent(type, data) {
        try { window.parent.postMessage({ type: type, data: data || {} }, '*'); } catch (e) {}
      }

      // ── Coop 2 máy: seed chung theo sessionId để hai máy sinh cùng
      // nội dung/thứ tự vòng chơi; nước đi gửi qua bridge của trang cha
      // (postMessage 'game-move' → socket room coop → 'opponent-move').
      // Chơi một mình (không sessionId): coopRandom() = Math.random,
      // đồng đội là AI Bot tự trả lời sau một lúc.
      var _coopSeed = null, _coopRng = null, _remoteStart = false;
      function coopRandom() {
        if (!_coopRng) return Math.random();
        _coopRng |= 0; _coopRng = (_coopRng + 0x6D2B79F5) | 0;
        var t = Math.imul(_coopRng ^ (_coopRng >>> 15), 1 | _coopRng);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      function resetCoopRng() { _coopRng = _coopSeed; }
      function applyCoopInit(d) {
        if (!d) return;
        if (d.sessionId) {
          var h = 2166136261, s = String(d.sessionId);
          for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
          _coopSeed = h | 0;
        }
        if (d.playMode === 'multiplayer' || d.opponent) {
          state.coopMode = true;
          state.aiActive = false;
          var n = d.opponent && (d.opponent.acceptedByName || d.opponent.name);
          if (n) state.player2.name = n;
        }
      }
      function emitCoopMove(move) {
        if (state.coopMode) postToParent('game-move', move);
      }
      function emitCoopStart(extra) {
        resetCoopRng();
        if (!_remoteStart) {
          var m = { kind: 'start' };
          if (extra) for (var k in extra) m[k] = extra[k];
          emitCoopMove(m);
        }
        _remoteStart = false;
      }

      // Mọi nội dung vòng chơi CHỈ sinh từ coopRandom() để hai máy giống hệt nhau.
      function shuffleCoop(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(coopRandom() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }
      function randIntCoop(min, max) {
        return min + Math.floor(coopRandom() * (max - min + 1));
      }
      // Trộn 4 đáp án, trả về {opts, correct} với correct là vị trí mới của đáp án đúng.
      function makeOptions(correctText, wrongTexts) {
        var items = [{ t: String(correctText), ok: true }];
        wrongTexts.forEach(function(t) { items.push({ t: String(t), ok: false }); });
        items = shuffleCoop(items);
        var correct = 0;
        items.forEach(function(it, i) { if (it.ok) correct = i; });
        return { opts: items.map(function(it) { return it.t; }), correct: correct };
      }

      // Nối dãy: số tiếp theo của dãy số / hình tiếp theo của mẫu hình.
      // Đáp án được tính bằng công thức khi sinh dãy nên luôn đúng.
      var EMOJI_PATTERNS = [
        ['🔴', '🔵'],
        ['⭐', '⭐', '🌙'],
        ['🍎', '🍌', '🍇'],
        ['🐶', '🐱'],
        ['🌸', '🌸', '🌼', '🌼'],
        ['🟢', '🟡', '🔴']
      ];
      var EMOJI_POOL = ['🔴', '🔵', '⭐', '🌙', '🍎', '🍌', '🍇', '🐶', '🐱', '🌸', '🌼', '🟢', '🟡', '❤️', '☀️'];

      function numericRound(terms, answer, explain) {
        var wrong = [];
        var offsets = shuffleCoop([1, -1, 2, -2, 3, -3, 10, -10]);
        for (var i = 0; i < offsets.length && wrong.length < 3; i++) {
          var cand = answer + offsets[i];
          if (cand > 0 && cand !== answer && wrong.indexOf(cand) === -1) wrong.push(cand);
        }
        var made = makeOptions(answer, wrong);
        return {
          badge: '🔢 Dãy số',
          visualHtml: '<div class="sequence-line">' + terms.join(' , ') + ' , ?</div>',
          q: 'Số tiếp theo trong dãy là số nào?',
          opts: made.opts,
          correct: made.correct,
          explain: explain
        };
      }

      function buildRounds() {
        var types = shuffleCoop(['add', 'sub', 'mul', 'square', 'alt', 'fib', 'emoji', 'add', 'mul', 'alt']);
        return types.map(function(type) {
          var i, terms, start, d;
          if (type === 'add') {
            start = randIntCoop(2, 20); d = randIntCoop(2, 9);
            terms = [0, 1, 2, 3, 4].map(function(k) { return start + k * d; });
            return numericRound(terms, start + 5 * d, 'Mỗi số tăng thêm ' + d);
          }
          if (type === 'sub') {
            d = randIntCoop(2, 6);
            var answer = randIntCoop(3, 20);
            start = answer + 5 * d;
            terms = [0, 1, 2, 3, 4].map(function(k) { return start - k * d; });
            return numericRound(terms, answer, 'Mỗi số giảm đi ' + d);
          }
          if (type === 'mul') {
            var ratio = randIntCoop(2, 3);
            start = ratio === 3 ? randIntCoop(1, 2) : randIntCoop(1, 4);
            terms = [0, 1, 2, 3, 4].map(function(k) { return start * Math.pow(ratio, k); });
            return numericRound(terms, start * Math.pow(ratio, 5), 'Mỗi số nhân với ' + ratio);
          }
          if (type === 'square') {
            start = randIntCoop(1, 4);
            terms = [0, 1, 2, 3, 4].map(function(k) { var n = start + k; return n * n; });
            var last = start + 5;
            return numericRound(terms, last * last, 'Dãy số chính phương: ' + last + ' × ' + last + ' = ' + (last * last));
          }
          if (type === 'alt') {
            start = randIntCoop(3, 15);
            var a = randIntCoop(2, 5), b = randIntCoop(6, 10);
            // Bước nhảy xen kẽ +a, +b, +a, +b rồi tiếp theo là +a.
            terms = [start, start + a, start + a + b, start + 2 * a + b, start + 2 * a + 2 * b];
            return numericRound(terms, start + 3 * a + 2 * b, 'Cộng ' + a + ' rồi cộng ' + b + ', lặp lại');
          }
          if (type === 'fib') {
            var x = randIntCoop(1, 5), y = randIntCoop(2, 7);
            terms = [x, y];
            for (i = 2; i < 5; i++) terms.push(terms[i - 1] + terms[i - 2]);
            return numericRound(terms, terms[4] + terms[3], 'Mỗi số bằng tổng hai số trước nó');
          }
          // emoji pattern
          var pattern = EMOJI_PATTERNS[randIntCoop(0, EMOJI_PATTERNS.length - 1)];
          var shown = [];
          for (i = 0; i < 6; i++) shown.push(pattern[i % pattern.length]);
          var nextEmoji = pattern[6 % pattern.length];
          var wrongEmoji = shuffleCoop(EMOJI_POOL.filter(function(e) { return e !== nextEmoji; })).slice(0, 3);
          var made = makeOptions(nextEmoji, wrongEmoji);
          return {
            badge: '🎨 Mẫu hình',
            visualHtml: '<div class="sequence-line">' + shown.join(' ') + ' ?</div>',
            q: 'Hình tiếp theo trong mẫu là hình nào?',
            opts: made.opts,
            correct: made.correct,
            explain: 'Mẫu lặp lại: ' + pattern.join(' ')
          };
        });
      }

      function currentQ() { return state.questions[state.questionIdx] || null; }

      function render() {
        if (state.screen === 'lobby') renderLobby();
        else if (state.screen === 'playing') renderPlaying();
        else if (state.screen === 'result') renderResult();
      }

      function renderLobby() {
        var p2Status = state.coopMode ? '✅ Đồng đội sẵn sàng' : '🤖 Chơi cùng AI Bot';
        root.innerHTML =
          '<div class="lobby">' +
          '<div class="lobby-icon">🧩</div>' +
          '<div class="lobby-title">Nối Dãy Đồng Đội</div>' +
          '<div class="lobby-subtitle">Tìm quy luật của dãy và nối tiếp cùng đồng đội!<br>Hai bạn cùng trả lời một câu hỏi — điểm cộng chung cho cả đội!</div>' +
          '<div class="lobby-players">' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">' + esc((state.player1.name || '?')[0]) + '</div>' +
          '<div class="pname">' + esc(state.player1.name) + '</div><div class="pstatus">✅ Sẵn sàng</div></div>' +
          '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">' + esc((state.player2.name || '?')[0]) + '</div>' +
          '<div class="pname" id="p2-name">' + esc(state.player2.name) + '</div><div class="pstatus">' + p2Status + '</div></div>' +
          '</div>' +
          '<div style="font-size:0.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 ' +
          (state.coopMode ? 'Chế độ: Đồng đội 2 người' : 'Chế độ: Chơi một mình với AI Bot') +
          ' • ' + TOTAL_ROUNDS + ' vòng • ' + TIMER_PER_Q + ' giây/vòng</div>' +
          '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button>' +
          '</div>';
        document.getElementById('btn-start').onclick = function() { startGame(false); };
      }

      function startGame(remote) {
        clearInterval(state.timerInterval);
        clearTimeout(state.advanceTimeout);
        clearTimeout(state.aiTimeout);
        if (!remote) state.pendingPartner = {};
        _remoteStart = !!remote;
        emitCoopStart();
        state.questions = buildRounds();
        state.screen = 'playing';
        state.questionIdx = 0;
        state.teamScore = 0;
        state.streak = 0;
        state.totalCorrect = 0;
        state.totalWrong = 0;
        state.localCorrectCount = 0;
        state.partnerCorrectCount = 0;
        state.player1.score = 0;
        state.player2.score = 0;
        state.gameOver = false;
        startQuestion();
      }

      function startQuestion() {
        state.player1.answered = false;
        state.player1.answerIdx = -1;
        state.player2.answered = false;
        state.player2.answerIdx = -1;
        state.evaluated = false;
        state.timer = TIMER_PER_Q;
        render();
        // Đáp án đồng đội đến sớm (vòng kế) đã được đệm lại — áp dụng ngay.
        var buffered = state.pendingPartner[state.questionIdx];
        if (buffered) {
          delete state.pendingPartner[state.questionIdx];
          applyPartnerAnswer(buffered);
        }
        if (!state.evaluated) {
          startTimer();
          if (state.aiActive && !state.coopMode) scheduleAIAnswer();
        }
      }

      function startTimer() {
        clearInterval(state.timerInterval);
        state.timerInterval = setInterval(function() {
          state.timer = Math.max(0, state.timer - 0.1);
          var el = document.getElementById('timer-display');
          if (el) {
            el.textContent = state.timer.toFixed(1) + 's';
            el.className = 'timer' + (state.timer <= 5 ? ' danger' : state.timer <= 8 ? ' warning' : '');
          }
          if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            evaluateRound(true);
          }
        }, 100);
      }

      function scheduleAIAnswer() {
        var idx = state.questionIdx;
        var delay = 1800 + Math.random() * 3200;
        clearTimeout(state.aiTimeout);
        state.aiTimeout = setTimeout(function() {
          if (state.screen !== 'playing' || state.questionIdx !== idx) return;
          if (state.player2.answered || state.evaluated) return;
          var q = currentQ();
          if (!q) return;
          var aiIdx;
          if (Math.random() < 0.7) {
            aiIdx = q.correct;
          } else {
            var wrong = [0, 1, 2, 3].filter(function(i) { return i !== q.correct; });
            aiIdx = wrong[Math.floor(Math.random() * wrong.length)];
          }
          applyPartnerAnswer({ answerIdx: aiIdx, questionIdx: idx, score: aiIdx === q.correct ? CORRECT_PTS : 0 });
        }, delay);
      }

      function updateScores() {
        state.teamScore = state.player1.score + state.player2.score;
        var team = document.getElementById('team-score');
        if (team) team.textContent = state.teamScore;
        var s1 = document.getElementById('p1-score');
        if (s1) s1.textContent = '⭐ ' + state.player1.score;
        var s2 = document.getElementById('p2-score');
        if (s2) s2.textContent = '⭐ ' + state.player2.score;
      }

      function statusText(p) {
        if (!p.answered) return '⏳ đang nghĩ...';
        if (!state.evaluated) return '✅ đã trả lời';
        var q = currentQ();
        return (q && p.answerIdx === q.correct) ? '🎉 trả lời đúng' : '💪 chưa đúng';
      }
      function renderPlayerStatus() {
        var el = document.getElementById('answer-status');
        if (el) {
          el.innerHTML = esc(state.player1.name) + ': ' + statusText(state.player1) +
            ' &nbsp;|&nbsp; ' + esc(state.player2.name) + ': ' + statusText(state.player2);
        }
        var i1 = document.getElementById('p1-icon');
        if (i1) i1.textContent = state.player1.answered ? '✅' : '⏳';
        var i2 = document.getElementById('p2-icon');
        if (i2) i2.textContent = state.player2.answered ? '✅' : (state.aiActive && !state.coopMode ? '🤖' : '⏳');
        updateScores();
      }

      function handleAnswer(idx) {
        if (state.screen !== 'playing' || state.player1.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player1.answered = true;
        state.player1.answerIdx = idx;
        var pts = idx === q.correct ? CORRECT_PTS : 0;
        state.player1.score += pts;
        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          if (i === idx) btn.classList.add(pts ? 'correct' : 'wrong');
        });
        emitCoopMove({ kind: 'answer', answerIdx: idx, questionIdx: state.questionIdx, score: pts });
        renderPlayerStatus();
        maybeEvaluate();
      }

      function applyPartnerAnswer(move) {
        if (state.player2.answered || state.evaluated) return;
        var q = currentQ();
        if (!q) return;
        state.player2.answered = true;
        state.player2.answerIdx = move.answerIdx != null ? move.answerIdx : -1;
        var pts = (typeof move.score === 'number' && isFinite(move.score))
          ? Math.max(0, Math.min(CORRECT_PTS, move.score))
          : (state.player2.answerIdx === q.correct ? CORRECT_PTS : 0);
        state.player2.score += pts;
        renderPlayerStatus();
        maybeEvaluate();
      }

      function maybeEvaluate() {
        if (state.player1.answered && state.player2.answered) evaluateRound(false);
      }

      // Chấm vòng chơi đúng một lần. Hết giờ mà một bạn đã đúng thì vẫn
      // được điểm của bạn đó (điểm đã cộng khi trả lời), không tính cả
      // vòng là sai.
      function evaluateRound(timedOut) {
        if (state.evaluated || state.screen !== 'playing') return;
        var q = currentQ();
        if (!q) return;
        state.evaluated = true;
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);

        var p1Correct = state.player1.answered && state.player1.answerIdx === q.correct;
        var p2Correct = state.player2.answered && state.player2.answerIdx === q.correct;
        if (p1Correct) state.localCorrectCount++;
        if (p2Correct) state.partnerCorrectCount++;

        var msg, color;
        if (p1Correct && p2Correct) {
          state.streak++;
          state.totalCorrect++;
          msg = '🎉 Cả đội trả lời đúng! +' + (CORRECT_PTS * 2) + ' điểm';
          color = 'var(--success)';
        } else if (p1Correct || p2Correct) {
          state.streak = 0;
          state.totalCorrect++;
          msg = timedOut
            ? '⏱️ Hết giờ! ' + (p1Correct ? 'Bạn' : esc(state.player2.name)) + ' đã đúng nên đội vẫn được +' + CORRECT_PTS + ' điểm'
            : '👍 Một bạn trả lời đúng! Đội được +' + CORRECT_PTS + ' điểm';
          color = 'var(--success)';
        } else {
          state.streak = 0;
          state.totalWrong++;
          msg = timedOut ? '⏱️ Hết giờ rồi!' : '💪 Chưa đúng, cố lên nhé!';
          color = 'var(--danger)';
        }

        var btns = document.querySelectorAll('.option-btn');
        btns.forEach(function(btn, i) {
          btn.disabled = true;
          if (i === q.correct) btn.classList.add('correct');
          if (state.player2.answered && i === state.player2.answerIdx && typeof document.createElement === 'function') {
            var mark = document.createElement('span');
            mark.className = 'partner-mark';
            mark.textContent = '👥 đồng đội chọn';
            btn.appendChild(mark);
          }
        });
        var fb = document.getElementById('feedback');
        if (fb) {
          fb.style.color = color;
          fb.innerHTML = msg + '<br><span style="color:var(--ink);font-size:0.92rem;">Đáp án đúng: ' +
            esc(q.opts[q.correct]) + (q.explain ? ' — ' + esc(q.explain) : '') + '</span>';
        }
        var streakEl = document.getElementById('streak');
        if (streakEl) streakEl.textContent = state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '';
        renderPlayerStatus();
        toast(msg);
        clearTimeout(state.advanceTimeout);
        state.advanceTimeout = setTimeout(nextQuestion, timedOut ? 1800 : 1600);
      }

      function nextQuestion() {
        state.questionIdx++;
        if (state.questionIdx >= state.questions.length) {
          finishGame();
          return;
        }
        startQuestion();
      }

      function finishGame() {
        state.screen = 'result';
        clearInterval(state.timerInterval);
        clearTimeout(state.aiTimeout);
        state.pendingPartner = {};
        updateScores();
        if (!state.gameOver) {
          state.gameOver = true;
          postToParent('game-over', {
            score: state.teamScore,
            correct: state.totalCorrect,
            totalQuestions: state.questions.length,
            timeUsed: 0,
            coinReward: Math.floor(state.teamScore / 10)
          });
        }
        render();
      }

      function renderPlayerCard(p, num) {
        return '<div class="player-card">' +
          '<div class="avatar" style="background:' + p.color + ';">' + esc((p.name || '?')[0]) + '</div>' +
          '<div><div class="name" id="p' + num + '-name">' + esc(p.name) + '</div>' +
          '<div class="pts" id="p' + num + '-score">⭐ ' + p.score + '</div></div>' +
          '<div class="status-icon" id="p' + num + '-icon">' +
          (p.answered ? '✅' : (num === 2 && state.aiActive && !state.coopMode ? '🤖' : '⏳')) + '</div>' +
          '</div>';
      }

      function renderPlaying() {
        var q = currentQ();
        if (!q) { finishGame(); return; }
        var letters = ['A', 'B', 'C', 'D'];
        var optsHtml = q.opts.map(function(opt, i) {
          return '<button class="option-btn" data-idx="' + i + '">' +
            '<span class="option-letter">' + letters[i] + '</span>' + esc(opt) + '</button>';
        }).join('');
        var progress = Math.round((state.questionIdx + 1) / state.questions.length * 100);
        root.innerHTML =
          '<div class="header">' +
          '<div class="title">🧩 Nối Dãy Đồng Đội</div>' +
          '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">' + state.teamScore + '</span></div>' +
          '<div class="timer" id="timer-display">' + state.timer.toFixed(1) + 's</div>' +
          '</div>' +
          '<div class="player-bar">' + renderPlayerCard(state.player1, 1) + renderPlayerCard(state.player2, 2) + '</div>' +
          '<div class="progress-bar"><div class="track"><div class="fill" style="width:' + progress + '%;"></div></div>' +
          '<div class="label">Vòng ' + (state.questionIdx + 1) + '/' + state.questions.length + '</div></div>' +
          '<div class="question-area">' +
          '<div class="question-badge">' + esc(q.badge || ('Vòng ' + (state.questionIdx + 1))) + '</div>' +
          (q.visualHtml ? '<div class="visual">' + q.visualHtml + '</div>' : '') +
          '<div class="question-text">' + esc(q.q) + '</div>' +
          '<div class="options-grid">' + optsHtml + '</div>' +
          '<div class="answer-status" id="answer-status"></div>' +
          '<div class="feedback" id="feedback"></div>' +
          '<div class="streak" id="streak">' + (state.streak >= 2 ? '🔥 Chuỗi đúng cả đội: x' + state.streak : '') + '</div>' +
          '</div>';
        document.querySelectorAll('.option-btn').forEach(function(btn) {
          btn.onclick = function() {
            var idx = parseInt(btn.dataset.idx, 10);
            if (!isNaN(idx)) handleAnswer(idx);
          };
        });
        renderPlayerStatus();
      }

      function renderResult() {
        var total = state.questions.length || TOTAL_ROUNDS;
        var maxScore = total * CORRECT_PTS * 2;
        var pct = maxScore > 0 ? Math.round(state.teamScore / maxScore * 100) : 0;
        var grade, icon;
        if (pct >= 80) { grade = 'Đội siêu giỏi!'; icon = '🏆'; }
        else if (pct >= 60) { grade = 'Tốt lắm!'; icon = '🌟'; }
        else if (pct >= 40) { grade = 'Khá ổn!'; icon = '👍'; }
        else { grade = 'Cố gắng nhé!'; icon = '💪'; }
        root.innerHTML =
          '<div class="result-screen">' +
          '<div class="result-icon">' + icon + '</div>' +
          '<div class="result-title">' + grade + '</div>' +
          '<div class="result-subtitle">Đội đã hoàn thành ' + total + ' vòng chơi!<br>' +
          esc(state.player1.name) + ' đúng ' + state.localCorrectCount + '/' + total + ' • ' +
          esc(state.player2.name) + ' đúng ' + state.partnerCorrectCount + '/' + total + '</div>' +
          '<div class="result-stats">' +
          '<div class="result-stat"><div class="num" style="color:var(--gold);">' + state.teamScore + '</div><div class="label">Điểm đội</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--success);">' + state.totalCorrect + '</div><div class="label">Vòng có bạn đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--danger);">' + state.totalWrong + '</div><div class="label">Vòng chưa đúng</div></div>' +
          '<div class="result-stat"><div class="num" style="color:var(--accent);">' + Math.floor(state.teamScore / 10) + '</div><div class="label">Xu nhận được</div></div>' +
          '</div>' +
          '<div class="result-buttons">' +
          '<button class="result-btn secondary" id="btn-home">🏠 Menu</button>' +
          '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button>' +
          '</div></div>';
        document.getElementById('btn-home').onclick = function() {
          state.screen = 'lobby';
          render();
        };
        document.getElementById('btn-replay').onclick = function() { startGame(false); };
      }

      function nameOf(v) {
        if (!v) return '';
        if (typeof v === 'string') return v;
        return v.acceptedByName || v.name || v.playerName || '';
      }
      function setPartner(name) {
        state.coopMode = true;
        state.aiActive = false;
        if (name) state.player2.name = name;
        var el = document.getElementById('p2-name');
        if (el) el.textContent = state.player2.name;
        if (state.screen === 'lobby') render();
        else if (state.screen === 'playing') renderPlayerStatus();
      }

      window.addEventListener('message', function(e) {
        if (!e.data || typeof e.data !== 'object') return;
        var d = e.data.data || {};
        if (e.data.type === 'init') {
          state._userId = d.userId || null;
          if (d.playerName) state.player1.name = d.playerName;
          if (d.players && d.players.length >= 2) {
            var partnerName = nameOf(d.players[1]);
            if (partnerName && partnerName !== state.player1.name) {
              state.player2.name = partnerName;
              state.coopMode = true;
              state.aiActive = false;
            }
          }
          applyCoopInit(d);
          if (state.screen === 'lobby') render();
          else if (state.screen === 'playing') renderPlayerStatus();
        } else if (e.data.type === 'multiplayer-start' || e.data.type === 'invite-accepted') {
          applyCoopInit({ sessionId: d.sessionId, opponent: d.opponent, playMode: 'multiplayer' });
          setPartner(nameOf(d.opponent));
        } else if (e.data.type === 'opponent-move') {
          var om = d;
          if (om.kind === 'coop-role') { state._isHost = om.isHost; return; }
          // Bỏ qua tiếng vọng nước đi của chính mình.
          if (om.playerId && state._userId && String(om.playerId) === String(state._userId)) return;
          if (om.kind === 'partner-joined') {
            setPartner(om.playerName || om.name || om.partnerName || '');
            return;
          }
          if (om.kind === 'start') {
            if (state.screen === 'playing') return;
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            startGame(true);
            return;
          }
          if (om.kind === 'answer') {
            state.coopMode = true;
            state.aiActive = false;
            if (om.playerName) state.player2.name = om.playerName;
            var qi = om.questionIdx;
            if (qi == null) return;
            if (state.screen === 'playing' && qi === state.questionIdx) {
              if (!state.evaluated) applyPartnerAnswer(om);
            } else if (qi > state.questionIdx || state.screen !== 'playing') {
              // Đồng đội nhanh hơn một vòng: đệm lại, không bỏ mất đáp án.
              if (!state.pendingPartner[qi]) state.pendingPartner[qi] = om;
            }
            // qi < vòng hiện tại: đáp án đến muộn của vòng đã qua, bỏ qua.
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/draw-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Vẽ Đoán Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#db2777; --accent2:#7c3aed; --success:#16a34a; --danger:#dc2626;
      --warning:#d97706; --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .team-score { font-size:1rem; font-weight:800; }
    .header .team-score .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .player-bar { display:flex; justify-content:center; gap:14px; padding:10px 12px 2px; flex-wrap:wrap; }
    .player-card { display:flex; align-items:center; gap:10px; padding:8px 16px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; min-width:150px; }
    .player-card.turn { border-color:var(--gold); box-shadow:0 0 0 3px #fde68a; }
    .player-card .avatar { width:36px; height:36px; border-radius:50%; color:#fff; flex-shrink:0;
      display:flex; align-items:center; justify-content:center; font-weight:800; }
    .player-card .name { font-size:.9rem; font-weight:700; }
    .player-card .pts { font-size:.78rem; color:var(--gold); font-weight:800; }
    .player-card .status-icon { font-size:1.1rem; margin-left:auto; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 22px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; }
    .big-text { font-size:1.35rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:560px; }
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; }
    .status-line { margin-top:8px; font-size:.92rem; font-weight:700; color:var(--dim); text-align:center; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:520px; }
    .option-btn { padding:16px 14px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.08rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.65; }
    .option-btn:disabled{ cursor:default; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:22px; line-height:1.55; }
    .lobby-players { display:flex; gap:22px; margin-bottom:22px; flex-wrap:wrap; justify-content:center; }
    .lobby-player { width:92px; }
    .lobby-player .avatar-lg { width:60px; height:60px; border-radius:50%; color:#fff; font-size:1.5rem; font-weight:800;
      display:flex; align-items:center; justify-content:center; margin:0 auto 8px; border:3px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,.15); }
    .lobby-player .pname { font-size:.85rem; font-weight:800; word-break:break-word; }
    .lobby-player .pstatus { font-size:.72rem; color:var(--dim); font-weight:700; }
    .big-btn { padding:15px 42px; border-radius:999px; font-size:1.05rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .big-btn:active{ transform:scale(.97); }
    .result-stats { display:flex; gap:14px; margin-bottom:28px; flex-wrap:wrap; justify-content:center; }
    .result-stat { padding:16px 20px; border-radius:20px; background:var(--card); border:3px solid #e2e8f0; min-width:104px; }
    .result-stat .num { font-size:1.8rem; font-weight:900; }
    .result-stat .label { font-size:.75rem; color:var(--dim); font-weight:700; margin-top:4px; }
    .result-buttons { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .result-btn { padding:13px 30px; border-radius:999px; font-size:.98rem; font-weight:900; }
    .result-btn.primary{ background:linear-gradient(135deg,var(--accent),var(--accent2)); color:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .result-btn.secondary{ background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .toast { position:fixed; top:16px; left:50%; z-index:999; transform:translateX(-50%) translateY(-70px);
      transition:transform .3s ease; padding:11px 22px; border-radius:999px; background:var(--ink); color:#fff;
      font-size:.9rem; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.3); max-width:92vw; text-align:center; }
    .toast.show{ transform:translateX(-50%) translateY(0); }
    
    .draw-wrap { background:#fff; border:3px dashed var(--accent); border-radius:24px; padding:10px; width:min(92vw,480px); }
    #draw-canvas { width:100%; height:300px; display:block; background:#fffdf5; border-radius:16px; touch-action:none; }
    .draw-tools { display:flex; gap:10px; margin:12px 0; flex-wrap:wrap; justify-content:center; }
    .tool-btn { padding:10px 20px; border-radius:999px; background:var(--card); border:3px solid #e2e8f0; font-weight:900; }
    .bot-emoji { font-size:7rem; text-align:center; line-height:1.3; transition:opacity 1s; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var state = {
        screen:'lobby', teamScore:0, gameOver:false, coopMode:false, aiActive:true,
        player1:{ name:'Bạn', score:0, color:'#3b82f6' },
        player2:{ name:'AI Bot', score:0, color:'#ec4899' },
        _userId:null, _isHost:null, pendingMoves:[]
      };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }

      // Coop 2 máy: seed chung theo sessionId (FNV+mulberry32) để hai máy
      // sinh nội dung giống hệt; nước đi qua bridge trang cha
      // ('game-move' -> socket room coop -> 'opponent-move').
      var _coopSeed=null,_coopRng=null,_remoteStart=false;
      function coopRandom(){ if(!_coopRng) return Math.random();
        _coopRng|=0; _coopRng=(_coopRng+0x6D2B79F5)|0;
        var t=Math.imul(_coopRng^(_coopRng>>>15),1|_coopRng);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296; }
      function resetCoopRng(){ _coopRng=_coopSeed; }
      function shuffleCoop(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(coopRandom()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function randIntCoop(min,max){ return min+Math.floor(coopRandom()*(max-min+1)); }
      function applyCoopInit(d){ if(!d) return;
        if(d.sessionId){ var h=2166136261,s=String(d.sessionId);
          for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
          _coopSeed=h|0; }
        if(d.playMode==='multiplayer'||d.opponent){ state.coopMode=true; state.aiActive=false;
          var n=d.opponent&&(d.opponent.acceptedByName||d.opponent.name);
          if(n) state.player2.name=n; } }
      function emitCoopMove(move){ if(state.coopMode) postToParent('game-move',move); }
      function emitCoopStart(){ resetCoopRng();
        if(!_remoteStart) emitCoopMove({kind:'start'});
        _remoteStart=false; }
      // Lượt đầu thuộc chủ phòng; chưa biết vai (chơi một mình) thì mình đi trước.
      function iAmFirst(){ return state._isHost!==false; }
      function updateScores(){ state.teamScore=state.player1.score+state.player2.score;
        var team=document.getElementById('team-score'); if(team) team.textContent=state.teamScore;
        var s1=document.getElementById('p1-score'); if(s1) s1.textContent='⭐ '+state.player1.score;
        var s2=document.getElementById('p2-score'); if(s2) s2.textContent='⭐ '+state.player2.score; }
      function playerCard(p,num,isTurn,icon){
        return '<div class="player-card'+(isTurn?' turn':'')+'">'+
        '<div class="avatar" style="background:'+p.color+';">'+esc((p.name||'?')[0])+'</div>'+
        '<div><div class="name" id="p'+num+'-name">'+esc(p.name)+'</div>'+
        '<div class="pts" id="p'+num+'-score">⭐ '+p.score+'</div></div>'+
        '<div class="status-icon" id="p'+num+'-icon">'+icon+'</div></div>'; }
      function headerHtml(icon,title,timerText){
        return '<div class="header"><div class="title">'+icon+' '+title+'</div>'+
        '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">'+state.teamScore+'</span></div>'+
        '<div class="timer" id="timer-display">'+(timerText||'')+'</div></div>'; }
      function renderLobby(icon,title,subtitle,meta){
        var p2Status=state.coopMode?'✅ Đồng đội sẵn sàng':'🤖 Chơi cùng AI Bot';
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus">'+p2Status+'</div></div></div>'+
        '<div style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+
        (state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(false); }; }
      function renderResult(icon,subtitle,stats){
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">'+subtitle+'</div>'+
        '<div class="result-stats">'+stats.map(function(s){
          return '<div class="result-stat"><div class="num" style="color:'+s[2]+';">'+s[0]+
          '</div><div class="label">'+s[1]+'</div></div>'; }).join('')+'</div>'+
        '<div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; render(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(false); }; }
      function finishGame(correct,total){
        state.screen='result'; updateScores();
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.teamScore, correct:correct||0,
            totalQuestions:total||0, timeUsed:0,
            coinReward:Math.floor(state.teamScore/10) }); }
        render(); }
      function nameOf(v){ if(!v) return ''; if(typeof v==='string') return v;
        return v.acceptedByName||v.name||v.playerName||''; }
      function setPartner(name){ state.coopMode=true; state.aiActive=false;
        if(name) state.player2.name=name;
        var el=document.getElementById('p2-name'); if(el) el.textContent=state.player2.name;
        if(state.screen==='lobby') render(); else render(); }
      // Game đăng ký handler nước đi đồng đội qua biến này.
      var onPartnerMove=null;
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          state._userId=d.userId||null;
          if(d.playerName) state.player1.name=d.playerName;
          if(d.players&&d.players.length>=2){ var pn=nameOf(d.players[1]);
            if(pn&&pn!==state.player1.name){ state.player2.name=pn;
              state.coopMode=true; state.aiActive=false; } }
          applyCoopInit(d); render();
        } else if(e.data.type==='multiplayer-start'||e.data.type==='invite-accepted'){
          applyCoopInit({sessionId:d.sessionId,opponent:d.opponent,playMode:'multiplayer'});
          setPartner(nameOf(d.opponent));
        } else if(e.data.type==='opponent-move'){
          var om=d;
          if(om.kind==='coop-role'){ state._isHost=om.isHost; render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });


      var ROUNDS=6, ROUND_TIME=60;
      var WORDS=[
        {w:'Con mèo',e:'🐱'},{w:'Quả táo',e:'🍎'},{w:'Ngôi nhà',e:'🏠'},{w:'Chiếc xe',e:'🚗'},
        {w:'Con cá',e:'🐟'},{w:'Bông hoa',e:'🌸'},{w:'Mặt trời',e:'☀️'},{w:'Cây kem',e:'🍦'},
        {w:'Con voi',e:'🐘'},{w:'Chiếc thuyền',e:'⛵'},{w:'Quả bóng',e:'⚽'},{w:'Con bướm',e:'🦋'},
        {w:'Chiếc máy bay',e:'✈️'},{w:'Củ cà rốt',e:'🥕'},{w:'Con rùa',e:'🐢'},{w:'Cái ô',e:'☂️'}];
      var g={ round:0, rounds:[], strokes:[], guessed:false, wrongIdx:{}, timer:ROUND_TIME,
        timerInt:null, aiTimeout:null, drawing:false, lastPt:null, strokeBuf:[], flushInt:null,
        correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🎨','Vẽ Đoán Đồng Đội',
          'Một bạn vẽ, một bạn đoán!<br>Đổi vai mỗi vòng — đoán đúng cả đội được điểm.','6 vòng • 60 giây/vòng');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🎨', esc(state.player1.name)+' + '+esc(state.player2.name)+
          ' đoán đúng '+g.correctCount+'/'+ROUNDS+' vòng!',
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Vòng đoán đúng','var(--success)'],
           [ROUNDS-g.correctCount,'Vòng chưa đoán được','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function iDraw(){ var firstDrawerIsHost=(g.round%2===0);
        return firstDrawerIsHost===iAmFirst(); }
      function buildRounds(){ var order=shuffleCoop(WORDS); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var others=shuffleCoop(WORDS.filter(function(x){return x.w!==item.w;}));
          var opts=shuffleCoop([item.w,others[0].w,others[1].w,others[2].w]);
          out.push({word:item.w,emoji:item.e,opts:opts,correct:opts.indexOf(item.w)}); }
        return out; }
      function startGame(remote){ _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.screen='playing'; startRound(); }
      function startRound(){ g.strokes=[]; g.guessed=false; g.wrongIdx={};
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot(); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); endRound(false,'⏱️ Hết giờ! Đáp án là: '+cur().word); }
        },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        if(iDraw()){ // mình vẽ, bot đoán sau vài giây
          g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.guessed) return;
            var ok=Math.random()<0.75;
            applyGuess(ok?cur().correct:(cur().correct+1)%4,true); },7000+Math.random()*5000);
        } }
      function applyGuess(idx,fromPartner){ if(g.guessed||state.screen!=='playing') return;
        var c=cur(); if(!c) return;
        if(idx===c.correct){ g.guessed=true; g.correctCount++;
          var pts=100+Math.round(g.timer);
          // Điểm chia cho người đoán; người vẽ nhận nửa điểm thưởng.
          if(fromPartner){ state.player2.score+=pts; state.player1.score+=50; }
          else { state.player1.score+=pts; state.player2.score+=50; }
          endRound(true,'🎉 Đoán đúng "'+c.word+'"! Đội +'+(pts+50)+' điểm');
        } else { g.wrongIdx[idx]=true; g.feedback='💪 Chưa đúng, đoán lại nhé!';
          render(); if(!state.coopMode&&iDraw()&&fromPartner) scheduleBot(); } }
      function endRound(ok,msg){ if(state.screen!=='playing') return;
        clearInterval(g.timerInt); clearTimeout(g.aiTimeout);
        g.feedback=msg; g.guessed=true; render(); toast(msg);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },2200); }
      function handleGuess(idx){ if(iDraw()||g.guessed||g.wrongIdx[idx]) return;
        emitCoopMove({kind:'guess',round:g.round,idx:idx});
        applyGuess(idx,false); }
      onPartnerMove=function(om){
        if(om.kind==='stroke'&&om.round===g.round&&!iDraw()){
          g.strokes.push(om.pts); drawStrokes(); }
        else if(om.kind==='clear'&&om.round===g.round){ g.strokes=[]; drawStrokes(); }
        else if(om.kind==='guess'&&om.round===g.round){ applyGuess(om.idx,true); }
        else if(om.kind==='guess'&&om.round>g.round){ state.pendingMoves.push(om); }
      };
      function canvasEl(){ return document.getElementById('draw-canvas'); }
      function drawStrokes(){ var cv=canvasEl(); if(!cv||!cv.getContext) return;
        var ctx=cv.getContext('2d'); if(!ctx) return;
        var W=cv.width,H=cv.height; ctx.clearRect(0,0,W,H);
        ctx.strokeStyle='#1e293b'; ctx.lineWidth=Math.max(3,W/110);
        ctx.lineCap='round'; ctx.lineJoin='round';
        g.strokes.forEach(function(pts){ if(!pts||pts.length<2) return;
          ctx.beginPath(); ctx.moveTo(pts[0][0]/1000*W,pts[0][1]/1000*H);
          for(var i=1;i<pts.length;i++) ctx.lineTo(pts[i][0]/1000*W,pts[i][1]/1000*H);
          ctx.stroke(); }); }
      function flushStroke(){ if(g.strokeBuf.length<2) { g.strokeBuf=[]; return; }
        var pts=g.strokeBuf; g.strokeBuf=[]; g.strokes.push(pts);
        emitCoopMove({kind:'stroke',round:g.round,pts:pts}); }
      function bindCanvas(){ var cv=canvasEl(); if(!cv) return;
        cv.width=cv.clientWidth||440; cv.height=300; drawStrokes();
        if(!iDraw()||g.guessed) return;
        function pt(e){ var r=cv.getBoundingClientRect();
          var x=(e.touches?e.touches[0].clientX:e.clientX)-r.left;
          var y=(e.touches?e.touches[0].clientY:e.clientY)-r.top;
          return [Math.round(x/r.width*1000),Math.round(y/r.height*1000)]; }
        cv.onpointerdown=function(e){ g.drawing=true; g.lastPt=pt(e);
          g.strokeBuf=[g.lastPt]; };
        cv.onpointermove=function(e){ if(!g.drawing) return; var p=pt(e);
          var dx=p[0]-g.lastPt[0],dy=p[1]-g.lastPt[1];
          if(dx*dx+dy*dy<36) return; g.lastPt=p; g.strokeBuf.push(p);
          var keep=g.strokes; g.strokes=keep.concat([g.strokeBuf]); drawStrokes(); g.strokes=keep;
          if(g.strokeBuf.length>=14) flushStroke(), g.strokeBuf=[p]; };
        function up(){ if(!g.drawing) return; g.drawing=false; flushStroke(); drawStrokes(); }
        cv.onpointerup=up; cv.onpointerleave=up; }
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var draw=iDraw();
        var botDrawing=!state.coopMode&&!draw;
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn'+(g.guessed&&i===c.correct?' correct':(g.wrongIdx[i]?' wrong':''));
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((draw||g.guessed||g.wrongIdx[i])?' disabled':'')+'>'+esc(o)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🎨','Vẽ Đoán Đồng Đội',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,draw,draw?'✏️':'🤔')+
        playerCard(state.player2,2,!draw,!draw?'✏️':'🤔')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Vòng '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">'+(draw?'✏️ Lượt bạn vẽ':'🤔 Lượt bạn đoán')+'</div>'+
        '<div class="big-text">'+(draw?'Vẽ: <span style="color:var(--accent)">'+esc(c.word)+'</span> '+c.emoji+
          '<br><span style="font-size:.9rem;color:var(--dim)">Đừng viết chữ nhé, chỉ vẽ hình thôi!</span>'
          :esc(state.player2.name)+' đang vẽ... Bạn đoán là gì?')+'</div>'+
        (botDrawing?'<div class="draw-wrap"><div class="bot-emoji" id="bot-emoji" style="opacity:.12">'+c.emoji+'</div></div>'
          :'<div class="draw-wrap"><canvas id="draw-canvas"></canvas></div>')+
        (draw?'<div class="draw-tools"><button class="tool-btn" id="btn-clear">🧽 Xoá vẽ lại</button></div>':'')+
        '<div class="options-grid" style="margin-top:14px">'+optsHtml+'</div>'+
        '<div class="feedback" id="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleGuess(parseInt(btn.dataset.idx,10)); }; });
        var clr=document.getElementById('btn-clear');
        if(clr) clr.onclick=function(){ g.strokes=[]; drawStrokes();
          emitCoopMove({kind:'clear',round:g.round}); };
        bindCanvas();
        if(botDrawing){ var be=document.getElementById('bot-emoji');
          if(be) setTimeout(function(){ be.style.opacity='.55'; },2500); }
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleGuess:handleGuess,iDraw:iDraw};

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/tangram-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Xếp Hình Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#0284c7; --accent2:#16a34a; --success:#16a34a; --danger:#dc2626;
      --warning:#d97706; --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .team-score { font-size:1rem; font-weight:800; }
    .header .team-score .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .player-bar { display:flex; justify-content:center; gap:14px; padding:10px 12px 2px; flex-wrap:wrap; }
    .player-card { display:flex; align-items:center; gap:10px; padding:8px 16px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; min-width:150px; }
    .player-card.turn { border-color:var(--gold); box-shadow:0 0 0 3px #fde68a; }
    .player-card .avatar { width:36px; height:36px; border-radius:50%; color:#fff; flex-shrink:0;
      display:flex; align-items:center; justify-content:center; font-weight:800; }
    .player-card .name { font-size:.9rem; font-weight:700; }
    .player-card .pts { font-size:.78rem; color:var(--gold); font-weight:800; }
    .player-card .status-icon { font-size:1.1rem; margin-left:auto; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 22px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; }
    .big-text { font-size:1.35rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:560px; }
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; }
    .status-line { margin-top:8px; font-size:.92rem; font-weight:700; color:var(--dim); text-align:center; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:520px; }
    .option-btn { padding:16px 14px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.08rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.65; }
    .option-btn:disabled{ cursor:default; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:22px; line-height:1.55; }
    .lobby-players { display:flex; gap:22px; margin-bottom:22px; flex-wrap:wrap; justify-content:center; }
    .lobby-player { width:92px; }
    .lobby-player .avatar-lg { width:60px; height:60px; border-radius:50%; color:#fff; font-size:1.5rem; font-weight:800;
      display:flex; align-items:center; justify-content:center; margin:0 auto 8px; border:3px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,.15); }
    .lobby-player .pname { font-size:.85rem; font-weight:800; word-break:break-word; }
    .lobby-player .pstatus { font-size:.72rem; color:var(--dim); font-weight:700; }
    .big-btn { padding:15px 42px; border-radius:999px; font-size:1.05rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .big-btn:active{ transform:scale(.97); }
    .result-stats { display:flex; gap:14px; margin-bottom:28px; flex-wrap:wrap; justify-content:center; }
    .result-stat { padding:16px 20px; border-radius:20px; background:var(--card); border:3px solid #e2e8f0; min-width:104px; }
    .result-stat .num { font-size:1.8rem; font-weight:900; }
    .result-stat .label { font-size:.75rem; color:var(--dim); font-weight:700; margin-top:4px; }
    .result-buttons { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .result-btn { padding:13px 30px; border-radius:999px; font-size:.98rem; font-weight:900; }
    .result-btn.primary{ background:linear-gradient(135deg,var(--accent),var(--accent2)); color:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .result-btn.secondary{ background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .toast { position:fixed; top:16px; left:50%; z-index:999; transform:translateX(-50%) translateY(-70px);
      transition:transform .3s ease; padding:11px 22px; border-radius:999px; background:var(--ink); color:#fff;
      font-size:.9rem; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.3); max-width:92vw; text-align:center; }
    .toast.show{ transform:translateX(-50%) translateY(0); }
    
    .board { display:grid; grid-template-columns:repeat(6,44px); gap:4px; justify-content:center; }
    .cell { width:44px; height:44px; border-radius:10px; background:rgba(255,255,255,.45);
      border:2px dashed #cbd5e1; font-size:1.2rem; }
    .cell.target { background:#fef3c7; border:2px solid var(--gold); }
    .cell.filled { background:var(--accent); border-color:var(--accent); color:#fff; }
    .cell.preview-ok { outline:3px solid var(--success); }
    .cell.preview-bad { outline:3px solid var(--danger); }
    .tray { display:flex; gap:14px; margin-top:16px; flex-wrap:wrap; justify-content:center; }
    .piece { padding:10px; border-radius:16px; background:var(--card); border:3px solid #e2e8f0; }
    .piece.sel { border-color:var(--accent); box-shadow:0 0 0 3px #bae6fd; }
    .piece-grid { display:grid; gap:2px; }
    .piece-cell { width:20px; height:20px; border-radius:5px; }
    .tool-row { display:flex; gap:10px; margin-top:12px; flex-wrap:wrap; justify-content:center; }
    .tool-btn { padding:10px 20px; border-radius:999px; background:var(--card); border:3px solid #e2e8f0; font-weight:900; }
    @media (max-width:480px){ .board{grid-template-columns:repeat(6,40px)} .cell{width:40px;height:40px} }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var state = {
        screen:'lobby', teamScore:0, gameOver:false, coopMode:false, aiActive:true,
        player1:{ name:'Bạn', score:0, color:'#3b82f6' },
        player2:{ name:'AI Bot', score:0, color:'#ec4899' },
        _userId:null, _isHost:null, pendingMoves:[]
      };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }

      // Coop 2 máy: seed chung theo sessionId (FNV+mulberry32) để hai máy
      // sinh nội dung giống hệt; nước đi qua bridge trang cha
      // ('game-move' -> socket room coop -> 'opponent-move').
      var _coopSeed=null,_coopRng=null,_remoteStart=false;
      function coopRandom(){ if(!_coopRng) return Math.random();
        _coopRng|=0; _coopRng=(_coopRng+0x6D2B79F5)|0;
        var t=Math.imul(_coopRng^(_coopRng>>>15),1|_coopRng);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296; }
      function resetCoopRng(){ _coopRng=_coopSeed; }
      function shuffleCoop(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(coopRandom()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function randIntCoop(min,max){ return min+Math.floor(coopRandom()*(max-min+1)); }
      function applyCoopInit(d){ if(!d) return;
        if(d.sessionId){ var h=2166136261,s=String(d.sessionId);
          for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
          _coopSeed=h|0; }
        if(d.playMode==='multiplayer'||d.opponent){ state.coopMode=true; state.aiActive=false;
          var n=d.opponent&&(d.opponent.acceptedByName||d.opponent.name);
          if(n) state.player2.name=n; } }
      function emitCoopMove(move){ if(state.coopMode) postToParent('game-move',move); }
      function emitCoopStart(){ resetCoopRng();
        if(!_remoteStart) emitCoopMove({kind:'start'});
        _remoteStart=false; }
      // Lượt đầu thuộc chủ phòng; chưa biết vai (chơi một mình) thì mình đi trước.
      function iAmFirst(){ return state._isHost!==false; }
      function updateScores(){ state.teamScore=state.player1.score+state.player2.score;
        var team=document.getElementById('team-score'); if(team) team.textContent=state.teamScore;
        var s1=document.getElementById('p1-score'); if(s1) s1.textContent='⭐ '+state.player1.score;
        var s2=document.getElementById('p2-score'); if(s2) s2.textContent='⭐ '+state.player2.score; }
      function playerCard(p,num,isTurn,icon){
        return '<div class="player-card'+(isTurn?' turn':'')+'">'+
        '<div class="avatar" style="background:'+p.color+';">'+esc((p.name||'?')[0])+'</div>'+
        '<div><div class="name" id="p'+num+'-name">'+esc(p.name)+'</div>'+
        '<div class="pts" id="p'+num+'-score">⭐ '+p.score+'</div></div>'+
        '<div class="status-icon" id="p'+num+'-icon">'+icon+'</div></div>'; }
      function headerHtml(icon,title,timerText){
        return '<div class="header"><div class="title">'+icon+' '+title+'</div>'+
        '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">'+state.teamScore+'</span></div>'+
        '<div class="timer" id="timer-display">'+(timerText||'')+'</div></div>'; }
      function renderLobby(icon,title,subtitle,meta){
        var p2Status=state.coopMode?'✅ Đồng đội sẵn sàng':'🤖 Chơi cùng AI Bot';
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus">'+p2Status+'</div></div></div>'+
        '<div style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+
        (state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(false); }; }
      function renderResult(icon,subtitle,stats){
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">'+subtitle+'</div>'+
        '<div class="result-stats">'+stats.map(function(s){
          return '<div class="result-stat"><div class="num" style="color:'+s[2]+';">'+s[0]+
          '</div><div class="label">'+s[1]+'</div></div>'; }).join('')+'</div>'+
        '<div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; render(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(false); }; }
      function finishGame(correct,total){
        state.screen='result'; updateScores();
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.teamScore, correct:correct||0,
            totalQuestions:total||0, timeUsed:0,
            coinReward:Math.floor(state.teamScore/10) }); }
        render(); }
      function nameOf(v){ if(!v) return ''; if(typeof v==='string') return v;
        return v.acceptedByName||v.name||v.playerName||''; }
      function setPartner(name){ state.coopMode=true; state.aiActive=false;
        if(name) state.player2.name=name;
        var el=document.getElementById('p2-name'); if(el) el.textContent=state.player2.name;
        if(state.screen==='lobby') render(); else render(); }
      // Game đăng ký handler nước đi đồng đội qua biến này.
      var onPartnerMove=null;
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          state._userId=d.userId||null;
          if(d.playerName) state.player1.name=d.playerName;
          if(d.players&&d.players.length>=2){ var pn=nameOf(d.players[1]);
            if(pn&&pn!==state.player1.name){ state.player2.name=pn;
              state.coopMode=true; state.aiActive=false; } }
          applyCoopInit(d); render();
        } else if(e.data.type==='multiplayer-start'||e.data.type==='invite-accepted'){
          applyCoopInit({sessionId:d.sessionId,opponent:d.opponent,playMode:'multiplayer'});
          setPartner(nameOf(d.opponent));
        } else if(e.data.type==='opponent-move'){
          var om=d;
          if(om.kind==='coop-role'){ state._isHost=om.isHost; render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });


      var N=6;
      var SHAPES=[ [[0,0],[1,0]], [[0,0],[0,1]], [[0,0],[1,0],[2,0]], [[0,0],[0,1],[0,2]],
        [[0,0],[1,0],[0,1]], [[0,0],[1,0],[1,1]], [[0,0],[1,0],[2,0],[1,1]],
        [[0,0],[1,0],[0,1],[1,1]], [[0,0],[1,0],[2,0],[3,0]] ];
      var TARGETS=[
        [7,8,9,10,13,14,15,16,19,20,21,22,25,26,27,28],
        [8,9,14,15,16,20,21,22,26,27,28,32],
        [7,8,13,14,15,19,20,21,25,26,31,32],
        [9,10,14,15,16,17,20,21,22,23,27,28]];
      var g={ target:{}, filled:{}, targetCount:0, filledCount:0, tray:[], seq:[], seqIdx:0,
        sel:-1, rot:0, myTurn:true, moves:0, feedback:'', aiTimeout:null, done:false };
      function render(){
        if(state.screen==='lobby') renderLobby('🧩','Xếp Hình Đồng Đội',
          'Cùng nhau xếp các mảnh vào hình mẫu!<br>Hai bạn thay phiên đặt mảnh, lấp đầy hình để thắng.','Theo lượt • Không giới hạn giờ');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🧩','Đội đã lấp đầy hình mẫu trong '+g.moves+' nước đặt!',
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.moves,'Nước đặt','var(--accent)'],
           [g.filledCount+'/'+g.targetCount,'Ô đã lấp','var(--success)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function startGame(remote){ _remoteStart=!!remote; emitCoopStart();
        var t=TARGETS[randIntCoop(0,TARGETS.length-1)];
        g.target={}; t.forEach(function(c){ g.target[c]=true; });
        g.targetCount=t.length; g.filled={}; g.filledCount=0; g.moves=0;
        g.seq=[]; for(var i=0;i<60;i++) g.seq.push(randIntCoop(0,SHAPES.length-1));
        g.seqIdx=0; g.tray=[nextPiece(),nextPiece(),nextPiece()];
        g.sel=-1; g.rot=0; g.done=false; g.feedback='';
        g.myTurn=iAmFirst();
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.screen='playing'; render(); scheduleBot(); }
      function nextPiece(){ return g.seq[g.seqIdx++%g.seq.length]; }
      function rotated(shape,rot){ var cells=shape.map(function(c){return c.slice();});
        for(var r=0;r<rot;r++){ cells=cells.map(function(c){return [c[1],-c[0]];});
          var minX=Math.min.apply(null,cells.map(function(c){return c[0];}));
          var minY=Math.min.apply(null,cells.map(function(c){return c[1];}));
          cells=cells.map(function(c){return [c[0]-minX,c[1]-minY];}); }
        return cells; }
      function placementCells(shapeIdx,rot,origin){ var ox=origin%N, oy=Math.floor(origin/N);
        return rotated(SHAPES[shapeIdx],rot).map(function(c){
          var x=ox+c[0],y=oy+c[1]; return (x<0||x>=N||y<0||y>=N)?-1:y*N+x; }); }
      function canPlace(cells){ return cells.every(function(c){
        return c>=0&&g.target[c]&&!g.filled[c]; }); }
      function applyPlace(trayIdx,origin,rot,fromPartner){
        if(g.done||trayIdx<0||trayIdx>=g.tray.length) return false;
        var cells=placementCells(g.tray[trayIdx],rot,origin);
        if(!canPlace(cells)) return false;
        cells.forEach(function(c){ g.filled[c]=true; });
        g.filledCount+=cells.length; g.moves++;
        var pts=cells.length*20;
        if(fromPartner) state.player2.score+=pts; else state.player1.score+=pts;
        g.tray[trayIdx]=nextPiece(); g.sel=-1; g.rot=0;
        g.myTurn=fromPartner; // người vừa đặt xong thì tới lượt người kia
        g.feedback='🧩 Đặt đẹp! +'+pts+' điểm';
        if(g.filledCount>=g.targetCount){ g.done=true;
          state.player1.score+=100; state.player2.score+=100;
          render(); toast('🎉 Lấp đầy hình mẫu!');
          setTimeout(function(){ finishGame(g.targetCount,g.targetCount); },1800);
          return true; }
        render(); scheduleBot(); return true; }
      function handleCell(origin){ if(!g.myTurn||g.done) return;
        if(g.sel<0){ toast('Chọn một mảnh ở dưới trước nhé!'); return; }
        var cells=placementCells(g.tray[g.sel],g.rot,origin);
        if(!canPlace(cells)){ toast('Mảnh không vừa ở đây, thử xoay hoặc chọn chỗ khác!'); return; }
        emitCoopMove({kind:'place',trayIdx:g.sel,origin:origin,rot:g.rot});
        applyPlace(g.sel,origin,g.rot,false); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.myTurn||g.done) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.myTurn||g.done) return;
          for(var ti=0;ti<g.tray.length;ti++) for(var rot=0;rot<4;rot++)
            for(var o=0;o<N*N;o++){ var cells=placementCells(g.tray[ti],rot,o);
              if(canPlace(cells)){ applyPlace(ti,o,rot,true); return; } }
          // Không mảnh nào vừa: bot bỏ lượt, đổi khay mới.
          g.tray=[nextPiece(),nextPiece(),nextPiece()]; g.myTurn=true;
          g.feedback='🤖 AI Bot đổi mảnh mới, tới lượt bạn!'; render();
        },1200); }
      onPartnerMove=function(om){
        if(om.kind==='place'){ applyPlace(om.trayIdx,om.origin,om.rot||0,true); }
        else if(om.kind==='skip'){ g.tray=[nextPiece(),nextPiece(),nextPiece()];
          g.myTurn=true; g.feedback='🔄 Đồng đội đổi mảnh, tới lượt bạn!'; render(); } };
      function pieceHtml(shapeIdx,sel,idx){ var cells=rotated(SHAPES[shapeIdx],idx===g.sel?g.rot:0);
        var maxX=Math.max.apply(null,cells.map(function(c){return c[0];}))+1;
        var maxY=Math.max.apply(null,cells.map(function(c){return c[1];}))+1;
        var set={}; cells.forEach(function(c){ set[c[1]*10+c[0]]=true; });
        var html='<button class="piece'+(sel?' sel':'')+'" data-tray="'+idx+'">'+
          '<span class="piece-grid" style="grid-template-columns:repeat('+maxX+',20px)">';
        for(var y=0;y<maxY;y++) for(var x=0;x<maxX;x++)
          html+='<span class="piece-cell" style="background:'+(set[y*10+x]?'var(--accent)':'transparent')+'"></span>';
        return html+'</span></button>'; }
      function renderPlaying(){
        var cellsHtml='';
        for(var i=0;i<N*N;i++){ var cls='cell'+(g.filled[i]?' filled':(g.target[i]?' target':''));
          cellsHtml+='<button class="'+cls+'" data-cell="'+i+'">'+(g.filled[i]?'⭐':'')+'</button>'; }
        root.innerHTML=headerHtml('🧩','Xếp Hình Đồng Đội','')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myTurn,g.myTurn?'🧩':'⏳')+
        playerCard(state.player2,2,!g.myTurn,!g.myTurn?'🧩':'⏳')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round(g.filledCount/g.targetCount*100)+'%"></div></div>'+
        '<div class="label">'+g.filledCount+'/'+g.targetCount+' ô</div></div>'+
        '<div class="stage"><div class="badge">'+(g.myTurn?'🧩 Lượt của bạn':'⏳ Lượt của '+esc(state.player2.name))+'</div>'+
        '<div class="board">'+cellsHtml+'</div>'+
        '<div class="tray">'+g.tray.map(function(s,i){ return pieceHtml(s,i===g.sel,i); }).join('')+'</div>'+
        '<div class="tool-row"><button class="tool-btn" id="btn-rot">🔄 Xoay mảnh</button>'+
        '<button class="tool-btn" id="btn-skip">⏭️ Đổi mảnh / bỏ lượt</button></div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div>'+
        '<div class="status-line">Chọn mảnh, bấm ô vàng để đặt. Lấp đầy hình mẫu là thắng!</div></div>';
        document.querySelectorAll('[data-cell]').forEach(function(b){
          b.onclick=function(){ handleCell(parseInt(b.dataset.cell,10)); }; });
        document.querySelectorAll('[data-tray]').forEach(function(b){
          b.onclick=function(){ g.sel=parseInt(b.dataset.tray,10); render(); }; });
        document.getElementById('btn-rot').onclick=function(){ g.rot=(g.rot+1)%4; render(); };
        document.getElementById('btn-skip').onclick=function(){ if(!g.myTurn||g.done) return;
          emitCoopMove({kind:'skip'});
          g.tray=[nextPiece(),nextPiece(),nextPiece()]; g.sel=-1; g.myTurn=false;
          g.feedback='🔄 Đã đổi mảnh, tới lượt đồng đội!'; render(); scheduleBot(); };
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleCell:handleCell,applyPlace:applyPlace,canPlace:canPlace,placementCells:placementCells};

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/treasure-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Săn Kho Báu Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#b45309; --accent2:#16a34a; --success:#16a34a; --danger:#dc2626;
      --warning:#d97706; --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .team-score { font-size:1rem; font-weight:800; }
    .header .team-score .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .player-bar { display:flex; justify-content:center; gap:14px; padding:10px 12px 2px; flex-wrap:wrap; }
    .player-card { display:flex; align-items:center; gap:10px; padding:8px 16px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; min-width:150px; }
    .player-card.turn { border-color:var(--gold); box-shadow:0 0 0 3px #fde68a; }
    .player-card .avatar { width:36px; height:36px; border-radius:50%; color:#fff; flex-shrink:0;
      display:flex; align-items:center; justify-content:center; font-weight:800; }
    .player-card .name { font-size:.9rem; font-weight:700; }
    .player-card .pts { font-size:.78rem; color:var(--gold); font-weight:800; }
    .player-card .status-icon { font-size:1.1rem; margin-left:auto; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 22px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; }
    .big-text { font-size:1.35rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:560px; }
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; }
    .status-line { margin-top:8px; font-size:.92rem; font-weight:700; color:var(--dim); text-align:center; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:520px; }
    .option-btn { padding:16px 14px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.08rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.65; }
    .option-btn:disabled{ cursor:default; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:22px; line-height:1.55; }
    .lobby-players { display:flex; gap:22px; margin-bottom:22px; flex-wrap:wrap; justify-content:center; }
    .lobby-player { width:92px; }
    .lobby-player .avatar-lg { width:60px; height:60px; border-radius:50%; color:#fff; font-size:1.5rem; font-weight:800;
      display:flex; align-items:center; justify-content:center; margin:0 auto 8px; border:3px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,.15); }
    .lobby-player .pname { font-size:.85rem; font-weight:800; word-break:break-word; }
    .lobby-player .pstatus { font-size:.72rem; color:var(--dim); font-weight:700; }
    .big-btn { padding:15px 42px; border-radius:999px; font-size:1.05rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .big-btn:active{ transform:scale(.97); }
    .result-stats { display:flex; gap:14px; margin-bottom:28px; flex-wrap:wrap; justify-content:center; }
    .result-stat { padding:16px 20px; border-radius:20px; background:var(--card); border:3px solid #e2e8f0; min-width:104px; }
    .result-stat .num { font-size:1.8rem; font-weight:900; }
    .result-stat .label { font-size:.75rem; color:var(--dim); font-weight:700; margin-top:4px; }
    .result-buttons { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .result-btn { padding:13px 30px; border-radius:999px; font-size:.98rem; font-weight:900; }
    .result-btn.primary{ background:linear-gradient(135deg,var(--accent),var(--accent2)); color:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .result-btn.secondary{ background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .toast { position:fixed; top:16px; left:50%; z-index:999; transform:translateX(-50%) translateY(-70px);
      transition:transform .3s ease; padding:11px 22px; border-radius:999px; background:var(--ink); color:#fff;
      font-size:.9rem; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.3); max-width:92vw; text-align:center; }
    .toast.show{ transform:translateX(-50%) translateY(0); }
    
    .map { display:grid; grid-template-columns:repeat(6,48px); gap:5px; justify-content:center; }
    .plot { width:48px; height:48px; border-radius:12px; font-size:1.35rem;
      background:linear-gradient(160deg,#bbf7d0,#86efac); border:2px solid #4ade80; }
    .plot.dug { background:#fef3c7; border-color:var(--gold); }
    .plot.treasure { background:#fde68a; border-color:var(--gold); }
    .plot.trap { background:#fecaca; border-color:var(--danger); }
    .clue { font-size:1.15rem; font-weight:900; margin-top:14px; min-height:1.4em; text-align:center; }
    @media (max-width:480px){ .map{grid-template-columns:repeat(6,42px)} .plot{width:42px;height:42px} }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var state = {
        screen:'lobby', teamScore:0, gameOver:false, coopMode:false, aiActive:true,
        player1:{ name:'Bạn', score:0, color:'#3b82f6' },
        player2:{ name:'AI Bot', score:0, color:'#ec4899' },
        _userId:null, _isHost:null, pendingMoves:[]
      };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }

      // Coop 2 máy: seed chung theo sessionId (FNV+mulberry32) để hai máy
      // sinh nội dung giống hệt; nước đi qua bridge trang cha
      // ('game-move' -> socket room coop -> 'opponent-move').
      var _coopSeed=null,_coopRng=null,_remoteStart=false;
      function coopRandom(){ if(!_coopRng) return Math.random();
        _coopRng|=0; _coopRng=(_coopRng+0x6D2B79F5)|0;
        var t=Math.imul(_coopRng^(_coopRng>>>15),1|_coopRng);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296; }
      function resetCoopRng(){ _coopRng=_coopSeed; }
      function shuffleCoop(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(coopRandom()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function randIntCoop(min,max){ return min+Math.floor(coopRandom()*(max-min+1)); }
      function applyCoopInit(d){ if(!d) return;
        if(d.sessionId){ var h=2166136261,s=String(d.sessionId);
          for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
          _coopSeed=h|0; }
        if(d.playMode==='multiplayer'||d.opponent){ state.coopMode=true; state.aiActive=false;
          var n=d.opponent&&(d.opponent.acceptedByName||d.opponent.name);
          if(n) state.player2.name=n; } }
      function emitCoopMove(move){ if(state.coopMode) postToParent('game-move',move); }
      function emitCoopStart(){ resetCoopRng();
        if(!_remoteStart) emitCoopMove({kind:'start'});
        _remoteStart=false; }
      // Lượt đầu thuộc chủ phòng; chưa biết vai (chơi một mình) thì mình đi trước.
      function iAmFirst(){ return state._isHost!==false; }
      function updateScores(){ state.teamScore=state.player1.score+state.player2.score;
        var team=document.getElementById('team-score'); if(team) team.textContent=state.teamScore;
        var s1=document.getElementById('p1-score'); if(s1) s1.textContent='⭐ '+state.player1.score;
        var s2=document.getElementById('p2-score'); if(s2) s2.textContent='⭐ '+state.player2.score; }
      function playerCard(p,num,isTurn,icon){
        return '<div class="player-card'+(isTurn?' turn':'')+'">'+
        '<div class="avatar" style="background:'+p.color+';">'+esc((p.name||'?')[0])+'</div>'+
        '<div><div class="name" id="p'+num+'-name">'+esc(p.name)+'</div>'+
        '<div class="pts" id="p'+num+'-score">⭐ '+p.score+'</div></div>'+
        '<div class="status-icon" id="p'+num+'-icon">'+icon+'</div></div>'; }
      function headerHtml(icon,title,timerText){
        return '<div class="header"><div class="title">'+icon+' '+title+'</div>'+
        '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">'+state.teamScore+'</span></div>'+
        '<div class="timer" id="timer-display">'+(timerText||'')+'</div></div>'; }
      function renderLobby(icon,title,subtitle,meta){
        var p2Status=state.coopMode?'✅ Đồng đội sẵn sàng':'🤖 Chơi cùng AI Bot';
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus">'+p2Status+'</div></div></div>'+
        '<div style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+
        (state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(false); }; }
      function renderResult(icon,subtitle,stats){
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">'+subtitle+'</div>'+
        '<div class="result-stats">'+stats.map(function(s){
          return '<div class="result-stat"><div class="num" style="color:'+s[2]+';">'+s[0]+
          '</div><div class="label">'+s[1]+'</div></div>'; }).join('')+'</div>'+
        '<div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; render(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(false); }; }
      function finishGame(correct,total){
        state.screen='result'; updateScores();
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.teamScore, correct:correct||0,
            totalQuestions:total||0, timeUsed:0,
            coinReward:Math.floor(state.teamScore/10) }); }
        render(); }
      function nameOf(v){ if(!v) return ''; if(typeof v==='string') return v;
        return v.acceptedByName||v.name||v.playerName||''; }
      function setPartner(name){ state.coopMode=true; state.aiActive=false;
        if(name) state.player2.name=name;
        var el=document.getElementById('p2-name'); if(el) el.textContent=state.player2.name;
        if(state.screen==='lobby') render(); else render(); }
      // Game đăng ký handler nước đi đồng đội qua biến này.
      var onPartnerMove=null;
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          state._userId=d.userId||null;
          if(d.playerName) state.player1.name=d.playerName;
          if(d.players&&d.players.length>=2){ var pn=nameOf(d.players[1]);
            if(pn&&pn!==state.player1.name){ state.player2.name=pn;
              state.coopMode=true; state.aiActive=false; } }
          applyCoopInit(d); render();
        } else if(e.data.type==='multiplayer-start'||e.data.type==='invite-accepted'){
          applyCoopInit({sessionId:d.sessionId,opponent:d.opponent,playMode:'multiplayer'});
          setPartner(nameOf(d.opponent));
        } else if(e.data.type==='opponent-move'){
          var om=d;
          if(om.kind==='coop-role'){ state._isHost=om.isHost; render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });


      var N=6, TREASURES=3, MAX_DIGS=24;
      var g={ treasures:{}, traps:{}, dug:{}, found:0, digs:0, myTurn:true,
        clue:'', feedback:'', aiTimeout:null, done:false, lastClueDist:99 };
      function render(){
        if(state.screen==='lobby') renderLobby('🗺️','Săn Kho Báu Đồng Đội',
          'Cùng nhau đào tìm 3 kho báu giấu dưới đảo!<br>Thay phiên đào, nghe gợi ý nóng/lạnh để tìm nhanh hơn.','24 lượt đào • 3 kho báu');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🏴‍☠️','Đội tìm được '+g.found+'/'+TREASURES+' kho báu sau '+g.digs+' lượt đào!',
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.found+'/'+TREASURES,'Kho báu','var(--success)'],
           [g.digs,'Lượt đào','var(--accent)'],[Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function startGame(remote){ _remoteStart=!!remote; emitCoopStart();
        var cells=shuffleCoop(Array.from({length:N*N},function(_,i){return i;}));
        g.treasures={}; g.traps={};
        cells.slice(0,TREASURES).forEach(function(c){ g.treasures[c]=true; });
        cells.slice(TREASURES,TREASURES+2).forEach(function(c){ g.traps[c]=true; });
        g.dug={}; g.found=0; g.digs=0; g.done=false; g.clue=''; g.feedback='';
        g.myTurn=iAmFirst();
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.screen='playing'; render(); scheduleBot(); }
      function distToTreasure(cell){ var x=cell%N,y=Math.floor(cell/N),best=99;
        Object.keys(g.treasures).forEach(function(t){ if(g.dug[t]) return;
          var tx=t%N,ty=Math.floor(t/N);
          best=Math.min(best,Math.abs(tx-x)+Math.abs(ty-y)); });
        return best; }
      function clueText(d){ if(d===0) return '💎 KHO BÁU ĐÂY RỒI!';
        if(d===1) return '🔥 Rất nóng! Kho báu ngay bên cạnh!';
        if(d===2) return '🌡️ Ấm rồi, kho báu ở gần đây!';
        if(d===3) return '🍃 Hơi mát, đi xa thêm chút nữa!';
        return '❄️ Lạnh quá, kho báu còn xa lắm!'; }
      function applyDig(cell,fromPartner){ if(g.done||g.dug[cell]) return false;
        g.dug[cell]=true; g.digs++;
        if(g.treasures[cell]){ g.found++;
          if(fromPartner) state.player2.score+=200; else state.player1.score+=200;
          g.clue=clueText(0); g.feedback='🎉 Tìm thấy kho báu! +200 điểm';
          toast('💎 Kho báu! +200 điểm');
        } else if(g.traps[cell]){
          if(fromPartner) state.player2.score=Math.max(0,state.player2.score-50);
          else state.player1.score=Math.max(0,state.player1.score-50);
          g.clue='💥 Ôi! Đào trúng bẫy, đội mất 50 điểm!';
          g.feedback='💥 Bẫy! -50 điểm';
        } else { var d=distToTreasure(cell); g.lastClueDist=d;
          g.clue=clueText(d); g.feedback='⛏️ Đào hụt rồi...'; }
        g.myTurn=fromPartner;
        if(g.found>=TREASURES||g.digs>=MAX_DIGS){ g.done=true;
          if(g.found>=TREASURES){ state.player1.score+=100; state.player2.score+=100; }
          render(); setTimeout(function(){ finishGame(g.found,TREASURES); },2000);
          return true; }
        render(); scheduleBot(); return true; }
      function handleDig(cell){ if(!g.myTurn||g.done||g.dug[cell]) return;
        emitCoopMove({kind:'dig',cell:cell}); applyDig(cell,false); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.myTurn||g.done) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.myTurn||g.done) return;
          var undug=[]; for(var i=0;i<N*N;i++) if(!g.dug[i]) undug.push(i);
          if(!undug.length) return;
          // Bot đào gần ô "nóng" nhất đã biết, thỉnh thoảng đào ngẫu nhiên.
          var pick=undug[Math.floor(Math.random()*undug.length)];
          if(Math.random()<0.65){ var best=99;
            undug.forEach(function(c){ var d=distToTreasure(c)+Math.random()*2;
              if(d<best){ best=d; pick=c; } }); }
          applyDig(pick,true); },1300); }
      onPartnerMove=function(om){ if(om.kind==='dig') applyDig(om.cell,true); };
      function renderPlaying(){
        var html='';
        for(var i=0;i<N*N;i++){ var cls='plot',icon='🌴';
          if(g.dug[i]){ if(g.treasures[i]){ cls+=' treasure'; icon='💎'; }
            else if(g.traps[i]){ cls+=' trap'; icon='💥'; }
            else { cls+=' dug'; icon='🕳️'; } }
          html+='<button class="'+cls+'" data-cell="'+i+'"'+(g.dug[i]?' disabled':'')+'>'+icon+'</button>'; }
        root.innerHTML=headerHtml('🗺️','Săn Kho Báu Đồng Đội','')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myTurn,g.myTurn?'⛏️':'⏳')+
        playerCard(state.player2,2,!g.myTurn,!g.myTurn?'⛏️':'⏳')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round(g.digs/MAX_DIGS*100)+'%"></div></div>'+
        '<div class="label">Đào '+g.digs+'/'+MAX_DIGS+' • 💎 '+g.found+'/'+TREASURES+'</div></div>'+
        '<div class="stage"><div class="badge">'+(g.myTurn?'⛏️ Lượt đào của bạn':'⏳ Lượt đào của '+esc(state.player2.name))+'</div>'+
        '<div class="map">'+html+'</div>'+
        '<div class="clue">'+esc(g.clue||'Bấm một ô cây để đào tìm kho báu!')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('[data-cell]').forEach(function(b){
          b.onclick=function(){ handleDig(parseInt(b.dataset.cell,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleDig:handleDig,applyDig:applyDig};

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/rhythm-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Nhịp Điệu Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#7c3aed; --accent2:#db2777; --success:#16a34a; --danger:#dc2626;
      --warning:#d97706; --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .team-score { font-size:1rem; font-weight:800; }
    .header .team-score .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .player-bar { display:flex; justify-content:center; gap:14px; padding:10px 12px 2px; flex-wrap:wrap; }
    .player-card { display:flex; align-items:center; gap:10px; padding:8px 16px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; min-width:150px; }
    .player-card.turn { border-color:var(--gold); box-shadow:0 0 0 3px #fde68a; }
    .player-card .avatar { width:36px; height:36px; border-radius:50%; color:#fff; flex-shrink:0;
      display:flex; align-items:center; justify-content:center; font-weight:800; }
    .player-card .name { font-size:.9rem; font-weight:700; }
    .player-card .pts { font-size:.78rem; color:var(--gold); font-weight:800; }
    .player-card .status-icon { font-size:1.1rem; margin-left:auto; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 22px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; }
    .big-text { font-size:1.35rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:560px; }
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; }
    .status-line { margin-top:8px; font-size:.92rem; font-weight:700; color:var(--dim); text-align:center; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:520px; }
    .option-btn { padding:16px 14px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.08rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.65; }
    .option-btn:disabled{ cursor:default; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:22px; line-height:1.55; }
    .lobby-players { display:flex; gap:22px; margin-bottom:22px; flex-wrap:wrap; justify-content:center; }
    .lobby-player { width:92px; }
    .lobby-player .avatar-lg { width:60px; height:60px; border-radius:50%; color:#fff; font-size:1.5rem; font-weight:800;
      display:flex; align-items:center; justify-content:center; margin:0 auto 8px; border:3px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,.15); }
    .lobby-player .pname { font-size:.85rem; font-weight:800; word-break:break-word; }
    .lobby-player .pstatus { font-size:.72rem; color:var(--dim); font-weight:700; }
    .big-btn { padding:15px 42px; border-radius:999px; font-size:1.05rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .big-btn:active{ transform:scale(.97); }
    .result-stats { display:flex; gap:14px; margin-bottom:28px; flex-wrap:wrap; justify-content:center; }
    .result-stat { padding:16px 20px; border-radius:20px; background:var(--card); border:3px solid #e2e8f0; min-width:104px; }
    .result-stat .num { font-size:1.8rem; font-weight:900; }
    .result-stat .label { font-size:.75rem; color:var(--dim); font-weight:700; margin-top:4px; }
    .result-buttons { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .result-btn { padding:13px 30px; border-radius:999px; font-size:.98rem; font-weight:900; }
    .result-btn.primary{ background:linear-gradient(135deg,var(--accent),var(--accent2)); color:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .result-btn.secondary{ background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .toast { position:fixed; top:16px; left:50%; z-index:999; transform:translateX(-50%) translateY(-70px);
      transition:transform .3s ease; padding:11px 22px; border-radius:999px; background:var(--ink); color:#fff;
      font-size:.9rem; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.3); max-width:92vw; text-align:center; }
    .toast.show{ transform:translateX(-50%) translateY(0); }
    
    .pads { display:grid; grid-template-columns:1fr 1fr; gap:16px; width:min(88vw,380px); }
    .pad { height:130px; border-radius:28px; font-size:3rem; opacity:.55; transition:all .12s;
      border:4px solid rgba(255,255,255,.8); box-shadow:0 6px 0 rgba(0,0,0,.15); }
    .pad.lit { opacity:1; transform:scale(1.06); box-shadow:0 0 34px rgba(245,158,11,.85); }
    .pad:disabled { cursor:default; }
    .lives { font-size:1.4rem; letter-spacing:4px; margin-bottom:10px; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var state = {
        screen:'lobby', teamScore:0, gameOver:false, coopMode:false, aiActive:true,
        player1:{ name:'Bạn', score:0, color:'#3b82f6' },
        player2:{ name:'AI Bot', score:0, color:'#ec4899' },
        _userId:null, _isHost:null, pendingMoves:[]
      };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }

      // Coop 2 máy: seed chung theo sessionId (FNV+mulberry32) để hai máy
      // sinh nội dung giống hệt; nước đi qua bridge trang cha
      // ('game-move' -> socket room coop -> 'opponent-move').
      var _coopSeed=null,_coopRng=null,_remoteStart=false;
      function coopRandom(){ if(!_coopRng) return Math.random();
        _coopRng|=0; _coopRng=(_coopRng+0x6D2B79F5)|0;
        var t=Math.imul(_coopRng^(_coopRng>>>15),1|_coopRng);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296; }
      function resetCoopRng(){ _coopRng=_coopSeed; }
      function shuffleCoop(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(coopRandom()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function randIntCoop(min,max){ return min+Math.floor(coopRandom()*(max-min+1)); }
      function applyCoopInit(d){ if(!d) return;
        if(d.sessionId){ var h=2166136261,s=String(d.sessionId);
          for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
          _coopSeed=h|0; }
        if(d.playMode==='multiplayer'||d.opponent){ state.coopMode=true; state.aiActive=false;
          var n=d.opponent&&(d.opponent.acceptedByName||d.opponent.name);
          if(n) state.player2.name=n; } }
      function emitCoopMove(move){ if(state.coopMode) postToParent('game-move',move); }
      function emitCoopStart(){ resetCoopRng();
        if(!_remoteStart) emitCoopMove({kind:'start'});
        _remoteStart=false; }
      // Lượt đầu thuộc chủ phòng; chưa biết vai (chơi một mình) thì mình đi trước.
      function iAmFirst(){ return state._isHost!==false; }
      function updateScores(){ state.teamScore=state.player1.score+state.player2.score;
        var team=document.getElementById('team-score'); if(team) team.textContent=state.teamScore;
        var s1=document.getElementById('p1-score'); if(s1) s1.textContent='⭐ '+state.player1.score;
        var s2=document.getElementById('p2-score'); if(s2) s2.textContent='⭐ '+state.player2.score; }
      function playerCard(p,num,isTurn,icon){
        return '<div class="player-card'+(isTurn?' turn':'')+'">'+
        '<div class="avatar" style="background:'+p.color+';">'+esc((p.name||'?')[0])+'</div>'+
        '<div><div class="name" id="p'+num+'-name">'+esc(p.name)+'</div>'+
        '<div class="pts" id="p'+num+'-score">⭐ '+p.score+'</div></div>'+
        '<div class="status-icon" id="p'+num+'-icon">'+icon+'</div></div>'; }
      function headerHtml(icon,title,timerText){
        return '<div class="header"><div class="title">'+icon+' '+title+'</div>'+
        '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">'+state.teamScore+'</span></div>'+
        '<div class="timer" id="timer-display">'+(timerText||'')+'</div></div>'; }
      function renderLobby(icon,title,subtitle,meta){
        var p2Status=state.coopMode?'✅ Đồng đội sẵn sàng':'🤖 Chơi cùng AI Bot';
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus">'+p2Status+'</div></div></div>'+
        '<div style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+
        (state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(false); }; }
      function renderResult(icon,subtitle,stats){
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">'+subtitle+'</div>'+
        '<div class="result-stats">'+stats.map(function(s){
          return '<div class="result-stat"><div class="num" style="color:'+s[2]+';">'+s[0]+
          '</div><div class="label">'+s[1]+'</div></div>'; }).join('')+'</div>'+
        '<div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; render(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(false); }; }
      function finishGame(correct,total){
        state.screen='result'; updateScores();
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.teamScore, correct:correct||0,
            totalQuestions:total||0, timeUsed:0,
            coinReward:Math.floor(state.teamScore/10) }); }
        render(); }
      function nameOf(v){ if(!v) return ''; if(typeof v==='string') return v;
        return v.acceptedByName||v.name||v.playerName||''; }
      function setPartner(name){ state.coopMode=true; state.aiActive=false;
        if(name) state.player2.name=name;
        var el=document.getElementById('p2-name'); if(el) el.textContent=state.player2.name;
        if(state.screen==='lobby') render(); else render(); }
      // Game đăng ký handler nước đi đồng đội qua biến này.
      var onPartnerMove=null;
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          state._userId=d.userId||null;
          if(d.playerName) state.player1.name=d.playerName;
          if(d.players&&d.players.length>=2){ var pn=nameOf(d.players[1]);
            if(pn&&pn!==state.player1.name){ state.player2.name=pn;
              state.coopMode=true; state.aiActive=false; } }
          applyCoopInit(d); render();
        } else if(e.data.type==='multiplayer-start'||e.data.type==='invite-accepted'){
          applyCoopInit({sessionId:d.sessionId,opponent:d.opponent,playMode:'multiplayer'});
          setPartner(nameOf(d.opponent));
        } else if(e.data.type==='opponent-move'){
          var om=d;
          if(om.kind==='coop-role'){ state._isHost=om.isHost; render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });


      var PADS=[{e:'🔴',c:'#ef4444',f:262},{e:'🟢',c:'#22c55e',f:330},
                {e:'🔵',c:'#3b82f6',f:392},{e:'🟡',c:'#eab308',f:523}];
      var MAX_LEVEL=8;
      var g={ seq:[], level:1, inputIdx:0, lives:3, phase:'watch', feedback:'',
        aiTimeout:null, audio:null, done:false, levelsDone:0 };
      function render(){
        if(state.screen==='lobby') renderLobby('🎵','Nhịp Điệu Đồng Đội',
          'Nghe và nhớ chuỗi âm thanh, hai bạn thay phiên bấm lại!<br>Chuỗi dài dần mỗi màn, đội có 3 mạng.','8 màn • Thay phiên bấm');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🎵','Đội qua được '+g.levelsDone+'/'+MAX_LEVEL+' màn nhịp điệu!',
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.levelsDone,'Màn đã qua','var(--success)'],
           [Math.max(0,g.lives),'Mạng còn lại','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function tone(f){ try{ if(!g.audio) g.audio=new (window.AudioContext||window.webkitAudioContext)();
        var o=g.audio.createOscillator(),gn=g.audio.createGain();
        o.frequency.value=f; o.type='sine'; gn.gain.value=0.12;
        o.connect(gn); gn.connect(g.audio.destination); o.start();
        gn.gain.exponentialRampToValueAtTime(0.001,g.audio.currentTime+0.35);
        o.stop(g.audio.currentTime+0.36); }catch(e){} }
      function startGame(remote){ _remoteStart=!!remote; emitCoopStart();
        g.seq=[]; for(var i=0;i<MAX_LEVEL+2;i++) g.seq.push(randIntCoop(0,3));
        g.level=1; g.lives=3; g.done=false; g.levelsDone=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.screen='playing'; startLevel(); }
      function myPadTurn(){ // lượt bấm xen kẽ theo vị trí trong chuỗi
        return (g.inputIdx%2===0)===iAmFirst(); }
      function startLevel(){ g.inputIdx=0; g.phase='watch';
        g.feedback='👀 Nghe và nhớ chuỗi '+g.level+' nốt nhé!'; render();
        var i=0;
        function step(){ if(state.screen!=='playing'||g.done) return;
          if(i>=g.level){ g.phase='input'; g.feedback=turnText(); render(); scheduleBot(); return; }
          lightPad(g.seq[i]); i++; setTimeout(step,650); }
        setTimeout(step,700); }
      function turnText(){ return myPadTurn()?'👆 Lượt bạn bấm nốt '+(g.inputIdx+1)+'/'+g.level
        :'⏳ Lượt '+state.player2.name+' bấm nốt '+(g.inputIdx+1)+'/'+g.level; }
      function lightPad(p){ tone(PADS[p].f);
        var el=document.getElementById('pad-'+p);
        if(el){ el.classList.add('lit'); setTimeout(function(){ el.classList.remove('lit'); },380); } }
      function applyPad(p,fromPartner){ if(g.phase!=='input'||g.done) return;
        lightPad(p);
        if(p!==g.seq[g.inputIdx]){ g.lives--; g.feedback='💥 Sai nốt rồi! Đội mất 1 mạng.';
          render(); toast('💥 Sai nốt! Còn '+g.lives+' mạng');
          if(g.lives<=0){ g.done=true;
            setTimeout(function(){ finishGame(g.levelsDone,MAX_LEVEL); },1800); }
          else setTimeout(startLevel,1800);
          return; }
        if(fromPartner) state.player2.score+=10; else state.player1.score+=10;
        g.inputIdx++;
        if(g.inputIdx>=g.level){ g.levelsDone++; g.phase='watch';
          var bonus=g.level*50;
          state.player1.score+=bonus/2; state.player2.score+=bonus/2;
          g.feedback='🎉 Qua màn '+g.level+'! Đội +'+bonus+' điểm thưởng';
          render(); toast(g.feedback);
          if(g.level>=MAX_LEVEL){ g.done=true;
            setTimeout(function(){ finishGame(g.levelsDone,MAX_LEVEL); },2000); return; }
          g.level++; setTimeout(startLevel,2000); return; }
        g.feedback=turnText(); render(); scheduleBot(); }
      function handlePad(p){ if(g.phase!=='input'||!myPadTurn()||g.done) return;
        emitCoopMove({kind:'pad',level:g.level,index:g.inputIdx,pad:p});
        applyPad(p,false); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.phase!=='input'||myPadTurn()||g.done) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.phase!=='input'||myPadTurn()) return;
          var correct=g.seq[g.inputIdx];
          var p=Math.random()<0.9?correct:(correct+1+Math.floor(Math.random()*3))%4;
          applyPad(p,true); },900); }
      onPartnerMove=function(om){ if(om.kind!=='pad') return;
        if(om.level===g.level&&om.index===g.inputIdx&&g.phase==='input') applyPad(om.pad,true);
        else state.pendingMoves.push(om); };
      function renderPlaying(){
        var padsHtml=PADS.map(function(p,i){
          return '<button class="pad" id="pad-'+i+'" data-pad="'+i+'" style="background:'+p.c+'"'+
          ((g.phase!=='input'||!myPadTurn())?' disabled':'')+'>'+p.e+'</button>'; }).join('');
        root.innerHTML=headerHtml('🎵','Nhịp Điệu Đồng Đội','')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.phase==='input'&&myPadTurn(),'🎵')+
        playerCard(state.player2,2,g.phase==='input'&&!myPadTurn(),'🎵')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round(g.level/MAX_LEVEL*100)+'%"></div></div>'+
        '<div class="label">Màn '+g.level+'/'+MAX_LEVEL+'</div></div>'+
        '<div class="stage"><div class="lives">'+'❤️'.repeat(Math.max(0,g.lives))+'🖤'.repeat(3-Math.max(0,g.lives))+'</div>'+
        '<div class="badge">'+(g.phase==='watch'?'👀 Đang phát chuỗi':'👆 Bấm lại chuỗi')+'</div>'+
        '<div class="pads">'+padsHtml+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('[data-pad]').forEach(function(b){
          b.onclick=function(){ handlePad(parseInt(b.dataset.pad,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handlePad:handlePad,applyPad:applyPad,myPadTurn:myPadTurn};

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/tower-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Xây Tháp Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#ea580c; --accent2:#0284c7; --success:#16a34a; --danger:#dc2626;
      --warning:#d97706; --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .team-score { font-size:1rem; font-weight:800; }
    .header .team-score .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .player-bar { display:flex; justify-content:center; gap:14px; padding:10px 12px 2px; flex-wrap:wrap; }
    .player-card { display:flex; align-items:center; gap:10px; padding:8px 16px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; min-width:150px; }
    .player-card.turn { border-color:var(--gold); box-shadow:0 0 0 3px #fde68a; }
    .player-card .avatar { width:36px; height:36px; border-radius:50%; color:#fff; flex-shrink:0;
      display:flex; align-items:center; justify-content:center; font-weight:800; }
    .player-card .name { font-size:.9rem; font-weight:700; }
    .player-card .pts { font-size:.78rem; color:var(--gold); font-weight:800; }
    .player-card .status-icon { font-size:1.1rem; margin-left:auto; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 22px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; }
    .big-text { font-size:1.35rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:560px; }
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; }
    .status-line { margin-top:8px; font-size:.92rem; font-weight:700; color:var(--dim); text-align:center; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:520px; }
    .option-btn { padding:16px 14px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.08rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.65; }
    .option-btn:disabled{ cursor:default; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:22px; line-height:1.55; }
    .lobby-players { display:flex; gap:22px; margin-bottom:22px; flex-wrap:wrap; justify-content:center; }
    .lobby-player { width:92px; }
    .lobby-player .avatar-lg { width:60px; height:60px; border-radius:50%; color:#fff; font-size:1.5rem; font-weight:800;
      display:flex; align-items:center; justify-content:center; margin:0 auto 8px; border:3px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,.15); }
    .lobby-player .pname { font-size:.85rem; font-weight:800; word-break:break-word; }
    .lobby-player .pstatus { font-size:.72rem; color:var(--dim); font-weight:700; }
    .big-btn { padding:15px 42px; border-radius:999px; font-size:1.05rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .big-btn:active{ transform:scale(.97); }
    .result-stats { display:flex; gap:14px; margin-bottom:28px; flex-wrap:wrap; justify-content:center; }
    .result-stat { padding:16px 20px; border-radius:20px; background:var(--card); border:3px solid #e2e8f0; min-width:104px; }
    .result-stat .num { font-size:1.8rem; font-weight:900; }
    .result-stat .label { font-size:.75rem; color:var(--dim); font-weight:700; margin-top:4px; }
    .result-buttons { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .result-btn { padding:13px 30px; border-radius:999px; font-size:.98rem; font-weight:900; }
    .result-btn.primary{ background:linear-gradient(135deg,var(--accent),var(--accent2)); color:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .result-btn.secondary{ background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .toast { position:fixed; top:16px; left:50%; z-index:999; transform:translateX(-50%) translateY(-70px);
      transition:transform .3s ease; padding:11px 22px; border-radius:999px; background:var(--ink); color:#fff;
      font-size:.9rem; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.3); max-width:92vw; text-align:center; }
    .toast.show{ transform:translateX(-50%) translateY(0); }
    
    .tower-wrap { width:min(92vw,420px); background:linear-gradient(180deg,#bae6fd,#e0f2fe);
      border:3px dashed var(--accent); border-radius:24px; padding:14px 10px 10px; }
    .tower { display:flex; flex-direction:column-reverse; align-items:center; min-height:300px; justify-content:flex-start; }
    .block { height:26px; border-radius:7px; border:2px solid rgba(0,0,0,.18); position:relative; }
    .ground { height:14px; background:#65a30d; border-radius:7px; width:100%; margin-top:2px; }
    .drop-btn { margin-top:16px; padding:16px 54px; border-radius:999px; font-size:1.15rem; font-weight:900;
      color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .drop-btn:disabled { opacity:.45; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var state = {
        screen:'lobby', teamScore:0, gameOver:false, coopMode:false, aiActive:true,
        player1:{ name:'Bạn', score:0, color:'#3b82f6' },
        player2:{ name:'AI Bot', score:0, color:'#ec4899' },
        _userId:null, _isHost:null, pendingMoves:[]
      };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }

      // Coop 2 máy: seed chung theo sessionId (FNV+mulberry32) để hai máy
      // sinh nội dung giống hệt; nước đi qua bridge trang cha
      // ('game-move' -> socket room coop -> 'opponent-move').
      var _coopSeed=null,_coopRng=null,_remoteStart=false;
      function coopRandom(){ if(!_coopRng) return Math.random();
        _coopRng|=0; _coopRng=(_coopRng+0x6D2B79F5)|0;
        var t=Math.imul(_coopRng^(_coopRng>>>15),1|_coopRng);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296; }
      function resetCoopRng(){ _coopRng=_coopSeed; }
      function shuffleCoop(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(coopRandom()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function randIntCoop(min,max){ return min+Math.floor(coopRandom()*(max-min+1)); }
      function applyCoopInit(d){ if(!d) return;
        if(d.sessionId){ var h=2166136261,s=String(d.sessionId);
          for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
          _coopSeed=h|0; }
        if(d.playMode==='multiplayer'||d.opponent){ state.coopMode=true; state.aiActive=false;
          var n=d.opponent&&(d.opponent.acceptedByName||d.opponent.name);
          if(n) state.player2.name=n; } }
      function emitCoopMove(move){ if(state.coopMode) postToParent('game-move',move); }
      function emitCoopStart(){ resetCoopRng();
        if(!_remoteStart) emitCoopMove({kind:'start'});
        _remoteStart=false; }
      // Lượt đầu thuộc chủ phòng; chưa biết vai (chơi một mình) thì mình đi trước.
      function iAmFirst(){ return state._isHost!==false; }
      function updateScores(){ state.teamScore=state.player1.score+state.player2.score;
        var team=document.getElementById('team-score'); if(team) team.textContent=state.teamScore;
        var s1=document.getElementById('p1-score'); if(s1) s1.textContent='⭐ '+state.player1.score;
        var s2=document.getElementById('p2-score'); if(s2) s2.textContent='⭐ '+state.player2.score; }
      function playerCard(p,num,isTurn,icon){
        return '<div class="player-card'+(isTurn?' turn':'')+'">'+
        '<div class="avatar" style="background:'+p.color+';">'+esc((p.name||'?')[0])+'</div>'+
        '<div><div class="name" id="p'+num+'-name">'+esc(p.name)+'</div>'+
        '<div class="pts" id="p'+num+'-score">⭐ '+p.score+'</div></div>'+
        '<div class="status-icon" id="p'+num+'-icon">'+icon+'</div></div>'; }
      function headerHtml(icon,title,timerText){
        return '<div class="header"><div class="title">'+icon+' '+title+'</div>'+
        '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">'+state.teamScore+'</span></div>'+
        '<div class="timer" id="timer-display">'+(timerText||'')+'</div></div>'; }
      function renderLobby(icon,title,subtitle,meta){
        var p2Status=state.coopMode?'✅ Đồng đội sẵn sàng':'🤖 Chơi cùng AI Bot';
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus">'+p2Status+'</div></div></div>'+
        '<div style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+
        (state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(false); }; }
      function renderResult(icon,subtitle,stats){
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">'+subtitle+'</div>'+
        '<div class="result-stats">'+stats.map(function(s){
          return '<div class="result-stat"><div class="num" style="color:'+s[2]+';">'+s[0]+
          '</div><div class="label">'+s[1]+'</div></div>'; }).join('')+'</div>'+
        '<div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; render(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(false); }; }
      function finishGame(correct,total){
        state.screen='result'; updateScores();
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.teamScore, correct:correct||0,
            totalQuestions:total||0, timeUsed:0,
            coinReward:Math.floor(state.teamScore/10) }); }
        render(); }
      function nameOf(v){ if(!v) return ''; if(typeof v==='string') return v;
        return v.acceptedByName||v.name||v.playerName||''; }
      function setPartner(name){ state.coopMode=true; state.aiActive=false;
        if(name) state.player2.name=name;
        var el=document.getElementById('p2-name'); if(el) el.textContent=state.player2.name;
        if(state.screen==='lobby') render(); else render(); }
      // Game đăng ký handler nước đi đồng đội qua biến này.
      var onPartnerMove=null;
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          state._userId=d.userId||null;
          if(d.playerName) state.player1.name=d.playerName;
          if(d.players&&d.players.length>=2){ var pn=nameOf(d.players[1]);
            if(pn&&pn!==state.player1.name){ state.player2.name=pn;
              state.coopMode=true; state.aiActive=false; } }
          applyCoopInit(d); render();
        } else if(e.data.type==='multiplayer-start'||e.data.type==='invite-accepted'){
          applyCoopInit({sessionId:d.sessionId,opponent:d.opponent,playMode:'multiplayer'});
          setPartner(nameOf(d.opponent));
        } else if(e.data.type==='opponent-move'){
          var om=d;
          if(om.kind==='coop-role'){ state._isHost=om.isHost; render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });


      var TARGET_FLOORS=10, FIELD=100;
      var COLORS=['#ef4444','#f97316','#eab308','#22c55e','#06b6d4','#3b82f6','#8b5cf6','#ec4899'];
      var g={ blocks:[], width:44, myTurn:true, lives:3, feedback:'', anim:null,
        movingX:0, dir:1, aiTimeout:null, done:false, floors:0 };
      function render(){
        if(state.screen==='lobby') renderLobby('🏗️','Xây Tháp Đồng Đội',
          'Thay phiên thả khối xây tháp thật cao!<br>Thả lệch là khối bị cắt ngắn dần — xây đủ 10 tầng nhé.','10 tầng • 3 mạng');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🏗️','Đội xây được tháp '+g.floors+'/'+TARGET_FLOORS+' tầng!',
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.floors,'Tầng đã xây','var(--success)'],
           [Math.max(0,g.lives),'Mạng còn lại','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function startGame(remote){ _remoteStart=!!remote; emitCoopStart();
        // Màu khối theo seed chung để hai máy thấy tháp giống nhau.
        g.colorOrder=[]; for(var i=0;i<TARGET_FLOORS+6;i++) g.colorOrder.push(randIntCoop(0,COLORS.length-1));
        g.blocks=[{x:28,w:44}]; g.width=44; g.lives=3; g.floors=0; g.done=false;
        g.feedback=''; g.myTurn=iAmFirst();
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.screen='playing'; render(); startMoving(); scheduleBot(); }
      function topBlock(){ return g.blocks[g.blocks.length-1]; }
      function startMoving(){ cancelAnimationFrame(g.anim);
        g.movingX=0; g.dir=1;
        var speed=0.55+g.floors*0.07;
        function tick(){ if(state.screen!=='playing'||g.done) return;
          g.movingX+=g.dir*speed;
          if(g.movingX+g.width>=FIELD){ g.movingX=FIELD-g.width; g.dir=-1; }
          if(g.movingX<=0){ g.movingX=0; g.dir=1; }
          var el=document.getElementById('moving-block');
          if(el) el.style.left=g.movingX+'%';
          g.anim=requestAnimationFrame(tick); }
        g.anim=requestAnimationFrame(tick); }
      function applyDrop(x,fromPartner){ if(g.done) return;
        var top=topBlock();
        var left=Math.max(x,top.x), right=Math.min(x+g.width,top.x+top.w);
        var overlap=right-left;
        if(overlap<=2){ g.lives--;
          g.feedback='💥 Khối rơi mất rồi! Đội còn '+g.lives+' mạng.';
          toast(g.feedback);
          if(g.lives<=0){ g.done=true; cancelAnimationFrame(g.anim); render();
            setTimeout(function(){ finishGame(g.floors,TARGET_FLOORS); },1800); return; }
        } else { var perfect=Math.abs(x-top.x)<2;
          g.blocks.push({x:left,w:overlap}); g.width=overlap; g.floors++;
          var pts=50+(perfect?50:0);
          if(fromPartner) state.player2.score+=pts; else state.player1.score+=pts;
          g.feedback=perfect?'🎯 Thả chuẩn xác! +'+pts+' điểm':'🧱 Thêm một tầng! +'+pts+' điểm';
          if(g.floors>=TARGET_FLOORS){ g.done=true; cancelAnimationFrame(g.anim);
            state.player1.score+=100; state.player2.score+=100; render();
            toast('🏆 Tháp đủ 10 tầng!');
            setTimeout(function(){ finishGame(g.floors,TARGET_FLOORS); },2000); return; }
        }
        g.myTurn=fromPartner; render(); startMoving(); scheduleBot(); }
      function handleDrop(){ if(!g.myTurn||g.done) return;
        var x=Math.round(g.movingX*10)/10;
        emitCoopMove({kind:'drop',floor:g.floors,x:x});
        applyDrop(x,false); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.myTurn||g.done) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.myTurn||g.done) return;
          var top=topBlock();
          var err=(Math.random()-0.5)*Math.min(26,g.width*0.9);
          var x=Math.max(0,Math.min(FIELD-g.width,top.x+err));
          applyDrop(Math.round(x*10)/10,true); },1600); }
      onPartnerMove=function(om){ if(om.kind==='drop') applyDrop(om.x,true); };
      function renderPlaying(){
        var blocksHtml=g.blocks.map(function(b,i){
          return '<div class="block" style="left:'+(b.x-50)+'%;width:'+b.w+'%;background:'+
            COLORS[g.colorOrder[i%g.colorOrder.length]]+'"></div>'; }).join('');
        root.innerHTML=headerHtml('🏗️','Xây Tháp Đồng Đội','')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myTurn,g.myTurn?'🏗️':'⏳')+
        playerCard(state.player2,2,!g.myTurn,!g.myTurn?'🏗️':'⏳')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round(g.floors/TARGET_FLOORS*100)+'%"></div></div>'+
        '<div class="label">Tầng '+g.floors+'/'+TARGET_FLOORS+' • ❤️ '+Math.max(0,g.lives)+'</div></div>'+
        '<div class="stage"><div class="badge">'+(g.myTurn?'🏗️ Lượt thả của bạn':'⏳ Lượt thả của '+esc(state.player2.name))+'</div>'+
        '<div class="tower-wrap"><div style="position:relative;height:34px">'+
        '<div class="block" id="moving-block" style="position:absolute;left:0;width:'+g.width+
        '%;background:'+COLORS[g.colorOrder[g.blocks.length%g.colorOrder.length]]+'"></div></div>'+
        '<div class="tower">'+blocksHtml+'</div><div class="ground"></div></div>'+
        '<button class="drop-btn" id="btn-drop"'+(g.myTurn?'':' disabled')+'>⬇️ THẢ KHỐI</button>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.getElementById('btn-drop').onclick=handleDrop;
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleDrop:handleDrop,applyDrop:applyDrop};

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`,"coop/cipher-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Giải Mã Mật Thư</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#334155; --accent2:#b45309; --success:#16a34a; --danger:#dc2626;
      --warning:#d97706; --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .team-score { font-size:1rem; font-weight:800; }
    .header .team-score .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .player-bar { display:flex; justify-content:center; gap:14px; padding:10px 12px 2px; flex-wrap:wrap; }
    .player-card { display:flex; align-items:center; gap:10px; padding:8px 16px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; min-width:150px; }
    .player-card.turn { border-color:var(--gold); box-shadow:0 0 0 3px #fde68a; }
    .player-card .avatar { width:36px; height:36px; border-radius:50%; color:#fff; flex-shrink:0;
      display:flex; align-items:center; justify-content:center; font-weight:800; }
    .player-card .name { font-size:.9rem; font-weight:700; }
    .player-card .pts { font-size:.78rem; color:var(--gold); font-weight:800; }
    .player-card .status-icon { font-size:1.1rem; margin-left:auto; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 22px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; }
    .big-text { font-size:1.35rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:560px; }
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; }
    .status-line { margin-top:8px; font-size:.92rem; font-weight:700; color:var(--dim); text-align:center; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:520px; }
    .option-btn { padding:16px 14px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.08rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.65; }
    .option-btn:disabled{ cursor:default; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:22px; line-height:1.55; }
    .lobby-players { display:flex; gap:22px; margin-bottom:22px; flex-wrap:wrap; justify-content:center; }
    .lobby-player { width:92px; }
    .lobby-player .avatar-lg { width:60px; height:60px; border-radius:50%; color:#fff; font-size:1.5rem; font-weight:800;
      display:flex; align-items:center; justify-content:center; margin:0 auto 8px; border:3px solid #fff; box-shadow:0 4px 14px rgba(0,0,0,.15); }
    .lobby-player .pname { font-size:.85rem; font-weight:800; word-break:break-word; }
    .lobby-player .pstatus { font-size:.72rem; color:var(--dim); font-weight:700; }
    .big-btn { padding:15px 42px; border-radius:999px; font-size:1.05rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 6px 0 rgba(0,0,0,.18); }
    .big-btn:active{ transform:scale(.97); }
    .result-stats { display:flex; gap:14px; margin-bottom:28px; flex-wrap:wrap; justify-content:center; }
    .result-stat { padding:16px 20px; border-radius:20px; background:var(--card); border:3px solid #e2e8f0; min-width:104px; }
    .result-stat .num { font-size:1.8rem; font-weight:900; }
    .result-stat .label { font-size:.75rem; color:var(--dim); font-weight:700; margin-top:4px; }
    .result-buttons { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .result-btn { padding:13px 30px; border-radius:999px; font-size:.98rem; font-weight:900; }
    .result-btn.primary{ background:linear-gradient(135deg,var(--accent),var(--accent2)); color:#fff; box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .result-btn.secondary{ background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .toast { position:fixed; top:16px; left:50%; z-index:999; transform:translateX(-50%) translateY(-70px);
      transition:transform .3s ease; padding:11px 22px; border-radius:999px; background:var(--ink); color:#fff;
      font-size:.9rem; font-weight:800; box-shadow:0 8px 24px rgba(0,0,0,.3); max-width:92vw; text-align:center; }
    .toast.show{ transform:translateX(-50%) translateY(0); }
    
    .cipher-card { background:#1e293b; color:#fde68a; border-radius:24px; padding:22px 26px;
      text-align:center; max-width:520px; width:100%; box-shadow:0 10px 24px rgba(0,0,0,.25); }
    .cipher-text { font-size:1.9rem; font-weight:900; letter-spacing:4px; word-break:break-word; }
    .clue-line { margin-top:10px; font-size:1rem; font-weight:700; color:#e2e8f0; line-height:1.6; }
    .alpha-table { display:flex; flex-wrap:wrap; gap:5px; justify-content:center; margin-top:12px; }
    .alpha-cell { background:rgba(255,255,255,.12); border-radius:8px; padding:4px 7px;
      font-size:.78rem; font-weight:800; color:#fff; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';

      var root = document.getElementById('root');
      var state = {
        screen:'lobby', teamScore:0, gameOver:false, coopMode:false, aiActive:true,
        player1:{ name:'Bạn', score:0, color:'#3b82f6' },
        player2:{ name:'AI Bot', score:0, color:'#ec4899' },
        _userId:null, _isHost:null, pendingMoves:[]
      };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }

      // Coop 2 máy: seed chung theo sessionId (FNV+mulberry32) để hai máy
      // sinh nội dung giống hệt; nước đi qua bridge trang cha
      // ('game-move' -> socket room coop -> 'opponent-move').
      var _coopSeed=null,_coopRng=null,_remoteStart=false;
      function coopRandom(){ if(!_coopRng) return Math.random();
        _coopRng|=0; _coopRng=(_coopRng+0x6D2B79F5)|0;
        var t=Math.imul(_coopRng^(_coopRng>>>15),1|_coopRng);
        t=(t+Math.imul(t^(t>>>7),61|t))^t;
        return ((t^(t>>>14))>>>0)/4294967296; }
      function resetCoopRng(){ _coopRng=_coopSeed; }
      function shuffleCoop(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(coopRandom()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function randIntCoop(min,max){ return min+Math.floor(coopRandom()*(max-min+1)); }
      function applyCoopInit(d){ if(!d) return;
        if(d.sessionId){ var h=2166136261,s=String(d.sessionId);
          for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
          _coopSeed=h|0; }
        if(d.playMode==='multiplayer'||d.opponent){ state.coopMode=true; state.aiActive=false;
          var n=d.opponent&&(d.opponent.acceptedByName||d.opponent.name);
          if(n) state.player2.name=n; } }
      function emitCoopMove(move){ if(state.coopMode) postToParent('game-move',move); }
      function emitCoopStart(){ resetCoopRng();
        if(!_remoteStart) emitCoopMove({kind:'start'});
        _remoteStart=false; }
      // Lượt đầu thuộc chủ phòng; chưa biết vai (chơi một mình) thì mình đi trước.
      function iAmFirst(){ return state._isHost!==false; }
      function updateScores(){ state.teamScore=state.player1.score+state.player2.score;
        var team=document.getElementById('team-score'); if(team) team.textContent=state.teamScore;
        var s1=document.getElementById('p1-score'); if(s1) s1.textContent='⭐ '+state.player1.score;
        var s2=document.getElementById('p2-score'); if(s2) s2.textContent='⭐ '+state.player2.score; }
      function playerCard(p,num,isTurn,icon){
        return '<div class="player-card'+(isTurn?' turn':'')+'">'+
        '<div class="avatar" style="background:'+p.color+';">'+esc((p.name||'?')[0])+'</div>'+
        '<div><div class="name" id="p'+num+'-name">'+esc(p.name)+'</div>'+
        '<div class="pts" id="p'+num+'-score">⭐ '+p.score+'</div></div>'+
        '<div class="status-icon" id="p'+num+'-icon">'+icon+'</div></div>'; }
      function headerHtml(icon,title,timerText){
        return '<div class="header"><div class="title">'+icon+' '+title+'</div>'+
        '<div class="team-score">🏆 Đội: <span class="score-num" id="team-score">'+state.teamScore+'</span></div>'+
        '<div class="timer" id="timer-display">'+(timerText||'')+'</div></div>'; }
      function renderLobby(icon,title,subtitle,meta){
        var p2Status=state.coopMode?'✅ Đồng đội sẵn sàng':'🤖 Chơi cùng AI Bot';
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus">'+p2Status+'</div></div></div>'+
        '<div style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+
        (state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(false); }; }
      function renderResult(icon,subtitle,stats){
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">'+subtitle+'</div>'+
        '<div class="result-stats">'+stats.map(function(s){
          return '<div class="result-stat"><div class="num" style="color:'+s[2]+';">'+s[0]+
          '</div><div class="label">'+s[1]+'</div></div>'; }).join('')+'</div>'+
        '<div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; render(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(false); }; }
      function finishGame(correct,total){
        state.screen='result'; updateScores();
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.teamScore, correct:correct||0,
            totalQuestions:total||0, timeUsed:0,
            coinReward:Math.floor(state.teamScore/10) }); }
        render(); }
      function nameOf(v){ if(!v) return ''; if(typeof v==='string') return v;
        return v.acceptedByName||v.name||v.playerName||''; }
      function setPartner(name){ state.coopMode=true; state.aiActive=false;
        if(name) state.player2.name=name;
        var el=document.getElementById('p2-name'); if(el) el.textContent=state.player2.name;
        if(state.screen==='lobby') render(); else render(); }
      // Game đăng ký handler nước đi đồng đội qua biến này.
      var onPartnerMove=null;
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          state._userId=d.userId||null;
          if(d.playerName) state.player1.name=d.playerName;
          if(d.players&&d.players.length>=2){ var pn=nameOf(d.players[1]);
            if(pn&&pn!==state.player1.name){ state.player2.name=pn;
              state.coopMode=true; state.aiActive=false; } }
          applyCoopInit(d); render();
        } else if(e.data.type==='multiplayer-start'||e.data.type==='invite-accepted'){
          applyCoopInit({sessionId:d.sessionId,opponent:d.opponent,playMode:'multiplayer'});
          setPartner(nameOf(d.opponent));
        } else if(e.data.type==='opponent-move'){
          var om=d;
          if(om.kind==='coop-role'){ state._isHost=om.isHost; render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });


      var ROUNDS=8, ROUND_TIME=45;
      // Từ tiếng Anh đơn giản, mã hoá Caesar; hai máy thấy hai nửa gợi ý khác nhau.
      var WORDS=[
        {w:'CAT',vi:'con mèo',e:'🐱'},{w:'DOG',vi:'con chó',e:'🐶'},{w:'SUN',vi:'mặt trời',e:'☀️'},
        {w:'FISH',vi:'con cá',e:'🐟'},{w:'BIRD',vi:'con chim',e:'🐦'},{w:'CAKE',vi:'bánh ngọt',e:'🍰'},
        {w:'BOOK',vi:'quyển sách',e:'📚'},{w:'STAR',vi:'ngôi sao',e:'⭐'},{w:'APPLE',vi:'quả táo',e:'🍎'},
        {w:'HOUSE',vi:'ngôi nhà',e:'🏠'},{w:'WATER',vi:'nước',e:'💧'},{w:'HAPPY',vi:'vui vẻ',e:'😊'},
        {w:'TIGER',vi:'con hổ',e:'🐯'},{w:'BANANA',vi:'quả chuối',e:'🍌'},{w:'SCHOOL',vi:'trường học',e:'🏫'},
        {w:'FLOWER',vi:'bông hoa',e:'🌸'}];
      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🕵️','Giải Mã Mật Thư',
          'Mỗi bạn giữ một nửa manh mối!<br>Ghép gợi ý của cả hai để giải mã từ bí mật.','8 mật thư • 45 giây/mật thư');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🕵️','Đội giải mã đúng '+g.correctCount+'/'+ROUNDS+' mật thư!',
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Mật thư đã phá','var(--success)'],
           [ROUNDS-g.correctCount,'Mật thư chưa phá','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function encode(word,shift){ return word.split('').map(function(ch){
        return String.fromCharCode(65+(ch.charCodeAt(0)-65+shift)%26); }).join(''); }
      function buildRounds(){ var order=shuffleCoop(WORDS); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var shift=randIntCoop(1,5);
          var others=shuffleCoop(WORDS.filter(function(x){return x.w!==item.w;}));
          var opts=shuffleCoop([item.w,others[0].w,others[1].w,others[2].w]);
          out.push({word:item.w,vi:item.vi,emoji:item.e,shift:shift,
            cipher:encode(item.w,shift),opts:opts,correct:opts.indexOf(item.w)}); }
        return out; }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot(); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%4;
          applyPartnerVote(idx); },3500+Math.random()*4000); }
      function handleVote(idx){ if(g.myVote>=0||g.evaluated) return;
        g.myVote=idx; emitCoopMove({kind:'vote',round:g.round,idx:idx});
        render(); maybeEvaluate(); }
      function applyPartnerVote(idx){ if(g.partnerVote>=0||g.evaluated) return;
        g.partnerVote=idx; render(); maybeEvaluate(); }
      function maybeEvaluate(){ if(g.myVote>=0&&g.partnerVote>=0) evaluate(false); }
      function evaluate(timedOut){ if(g.evaluated||state.screen!=='playing') return;
        g.evaluated=true; clearInterval(g.timerInt); clearTimeout(g.aiTimeout);
        var c=cur();
        var meOk=g.myVote===c.correct, partnerOk=g.partnerVote===c.correct;
        if(meOk) state.player1.score+=100;
        if(partnerOk) state.player2.score+=100;
        if(meOk&&partnerOk){ g.correctCount++;
          state.player1.score+=50; state.player2.score+=50;
          g.feedback='🎉 Phá mã thành công! "'+c.word+'" nghĩa là '+c.vi+' '+c.emoji+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã giải đúng! Từ bí mật là "'+c.word+'" ('+c.vi+') '+c.emoji;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+
          'Từ bí mật là "'+c.word+'" ('+c.vi+') '+c.emoji;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },2600); }
      onPartnerMove=function(om){ if(om.kind==='vote'&&om.round===g.round) applyPartnerVote(om.idx);
        else if(om.kind==='vote'&&om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        // Manh mối bất đối xứng: chủ phòng thấy mật thư + nghĩa;
        // khách thấy khoá dịch + chữ đầu. Chơi một mình thấy cả hai.
        var seeCipher=!state.coopMode||iAmFirst();
        var seeKey=!state.coopMode||!iAmFirst();
        var alpha='';
        if(seeKey){ alpha='<div class="alpha-table">';
          for(var i=0;i<26;i++){ var plain=String.fromCharCode(65+i);
            alpha+='<span class="alpha-cell">'+plain+'→'+encode(plain,c.shift)+'</span>'; }
          alpha+='</div>'; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🕵️','Giải Mã Mật Thư',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🕵️')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🕵️')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Mật thư '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🕵️ Manh mối của bạn</div>'+
        '<div class="cipher-card">'+
        (seeCipher?'<div class="cipher-text">'+esc(c.cipher)+'</div>'+
          '<div class="clue-line">Nghĩa tiếng Việt: <b>'+esc(c.vi)+'</b> '+c.emoji+
          '<br>'+(state.coopMode?'Đồng đội giữ khoá giải mã — hãy bàn nhau nhé!':'')+'</div>'
          :'<div class="cipher-text">🔑 Khoá dịch: +'+c.shift+'</div>'+
          '<div class="clue-line">Từ bí mật có '+c.word.length+' chữ cái, bắt đầu bằng chữ <b>'+c.word[0]+'</b>'+
          '<br>Đồng đội đang giữ mật thư — hãy bàn nhau nhé!</div>')+
        alpha+'</div>'+
        '<div class="big-text" style="margin-top:16px">Từ bí mật là gì?</div>'+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang giải mã')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang giải mã')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>
`};function d(e){return e?.fileName&&u[e.fileName]||null}var f=n(),p=(0,l.lazy)(()=>o(()=>import(`./PlayGameScreen-vf6yBBsP.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]))),m=(0,l.lazy)(()=>o(()=>import(`./HtmlGameLoader-C7QSRv2l.js`),__vite__mapDeps([17,1,2,3,4,5,18,8,12,9,7,10,6,11,13,14,15,16,19,20,21]))),h={key:null,schemaVersion:0,values:{}};function g({game:e,questions:t,players:n,playerName:o,onFinish:u,onQuit:g,onStateUpdate:_,template:v,userAuth:y,coopSession:b}){let[x,S]=(0,l.useState)(v||null),C=e?.templateId?typeof e.templateId==`string`?e.templateId:e.templateId?.$oid||String(e.templateId):null,[w,T]=(0,l.useState)(!!C);(0,l.useEffect)(()=>{if(!C){S(null),T(!1);return}let e=!0;return T(!0),r.get(C).then(t=>{e&&S(t||null)}).catch(()=>{e&&S(null)}).finally(()=>{e&&T(!1)}),()=>{e=!1}},[C]);let E=(0,l.useMemo)(()=>c({game:e,template:x}),[e,x]),[D,O]=(0,l.useState)(h),[k,A]=(0,l.useState)(null),j=e?._id?.toString()||e?.id||null,M=E&&j?`${j}:${E}`:null,N=!!M&&k!==M;(0,l.useEffect)(()=>{if(!M)return;let e=!0;return i.getConfig(j).then(t=>{if(!e)return;let n=t?.config;O(n&&n.key===E?n:{...h,key:E}),A(M)}).catch(()=>{e&&(O({...h,key:E}),A(M))}),()=>{e=!1}},[M,j,E]);let{html:P,loading:F}=a(x),I=d(x),L=I||P;return w||N||!I&&F?(0,f.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,f.jsx)(s,{label:`Đang tải trò chơi...`})}):L&&L.trim()!==``?(0,f.jsx)(`div`,{className:`relative flex-1 flex flex-col min-h-0`,children:(0,f.jsx)(l.Suspense,{fallback:(0,f.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,f.jsx)(s,{label:`Đang tải trò chơi...`})}),children:(0,f.jsx)(m,{htmlContent:L,game:e,questions:t,players:n,playerName:o,playMode:b?`multiplayer`:x.playMode||`solo`,onFinish:u,onQuit:g,onStateUpdate:_,userAuth:y,coopSessionId:b?.sessionId,coopOpponent:b?{acceptedBy:b.fromUserId,acceptedByName:b.fromName}:null,gameKey:E,gameConfig:D})})}):(0,f.jsx)(l.Suspense,{fallback:(0,f.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,f.jsx)(s,{label:`Đang tải câu hỏi...`})}),children:(0,f.jsx)(p,{game:e,questions:t,onFinish:u})})}export{g as GamePlayRouter,g as default};
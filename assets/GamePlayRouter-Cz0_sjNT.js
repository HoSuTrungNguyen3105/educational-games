const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/PlayGameScreen-DYIbrR1n.js","assets/rolldown-runtime-C0FnF6B9.js","assets/jsx-runtime-CKeovgl0.js","assets/api-D0yEdIup.js","assets/x-BEXBNxn2.js","assets/createLucideIcon-DMZCQHJW.js","assets/index-CvFKj45B.js","assets/react-Dlsnd8OS.js","assets/socket-DXjCGuvr.js","assets/userAuth.store-DIG2IWB-.js","assets/preload-helper-C7XEsXvV.js","assets/aiApi-BWnl1er3.js","assets/dressUpAvatar-8jF1VWlF.js","assets/PixelSprite-BOUJqUPW.js","assets/index-Bq2sAiCx.css","assets/AiExplainTrigger-B6uXy2kR.js","assets/lightbulb-COOQN2IB.js","assets/HtmlGameLoader-Ko7Fup35.js","assets/chevron-up-CDC78rLf.js","assets/injectGameConfig-T9xd22zp.js","assets/gameConfigSchema-Caw9wLrK.js","assets/injectAnswerBridge-DjIAzOrD.js"])))=>i.map(i=>d[i]);
import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{R as r,g as i}from"./api-D0yEdIup.js";import{g as a}from"./x-BEXBNxn2.js";import{t as o}from"./preload-helper-C7XEsXvV.js";import{qt as s}from"./index-CvFKj45B.js";import{u as c}from"./gameConfigSchema-Caw9wLrK.js";var l=e(t(),1),u={"coop/math-coop.html":`<!DOCTYPE html>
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
        var a = randInt(10, 99), b = randInt(1, 50), op = Math.random() > 0.5 ? '+' : '-';
        if (op === '-' && a < b) { var t = a; a = b; b = t; }
        return { text: a + ' ' + op + ' ' + b + ' = ?', answer: String(op === '+' ? a + b : a - b), hint: 'Phép ' + (op === '+' ? 'cộng' : 'trừ') };
      }
      function genLevel2() {
        var a = randInt(2, 12), b = randInt(2, 12), op = Math.random() > 0.5 ? '×' : '÷';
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
            if (om.questionIdx != null && om.questionIdx !== state.questionIdx) return;
            state.player2.solved = true;
            state.player2.answer = om.answer || null;
            state.player2.isCorrect = om.isCorrect || false;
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
          { q: '15 × 6 = ?', opts: ['80', '90', '96', '85'], correct: 2 },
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
          { q: 'Chất nào dẫn điện tốt nhất?', opts: ['Gỗ', 'Sắt', 'Cao su', 'Glasses'], correct: 1 },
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
          { q: '3 + 5 × 2 = ?', opts: ['16', '13', '18', '21'], correct: 0 },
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

      function startQuestion() {
        state.player1.answered = false;
        state.player1.answerIdx = -1;
        state.player2.answered = false;
        state.player2.answerIdx = -1;
        state.timer = TIMER_PER_Q;
        render();
        startTimer();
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
        state.streak = 0;
        state.totalWrong++;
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
          checkBothAnswered(correctIdx);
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
            if (om.questionIdx != null && om.questionIdx !== state.questionIdx) return;
            state.player2.answered = true;
            state.player2.answerIdx = om.answerIdx != null ? om.answerIdx : -1;
            renderPlayerStatus();
            var q = currentQ();
            if (q) checkBothAnswered(q.correct);
          }
        }
      });

      postToParent('ready');
      render();
    })();
  <\/script>
</body>
</html>`};function d(e){return e?.fileName&&u[e.fileName]||null}var f=n(),p=(0,l.lazy)(()=>o(()=>import(`./PlayGameScreen-DYIbrR1n.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]))),m=(0,l.lazy)(()=>o(()=>import(`./HtmlGameLoader-Ko7Fup35.js`),__vite__mapDeps([17,1,2,3,4,5,18,8,12,9,7,10,6,11,13,14,15,16,19,20,21]))),h={key:null,schemaVersion:0,values:{}};function g({game:e,questions:t,players:n,playerName:o,onFinish:u,onQuit:g,onStateUpdate:_,template:v,userAuth:y,coopSession:b}){let[x,S]=(0,l.useState)(v||null),C=e?.templateId?typeof e.templateId==`string`?e.templateId:e.templateId?.$oid||String(e.templateId):null,[w,T]=(0,l.useState)(!!C);(0,l.useEffect)(()=>{if(!C){S(null),T(!1);return}let e=!0;return T(!0),r.get(C).then(t=>{e&&S(t||null)}).catch(()=>{e&&S(null)}).finally(()=>{e&&T(!1)}),()=>{e=!1}},[C]);let E=(0,l.useMemo)(()=>c({game:e,template:x}),[e,x]),[D,O]=(0,l.useState)(h),[k,A]=(0,l.useState)(null),j=e?._id?.toString()||e?.id||null,M=E&&j?`${j}:${E}`:null,N=!!M&&k!==M;(0,l.useEffect)(()=>{if(!M)return;let e=!0;return i.getConfig(j).then(t=>{if(!e)return;let n=t?.config;O(n&&n.key===E?n:{...h,key:E}),A(M)}).catch(()=>{e&&(O({...h,key:E}),A(M))}),()=>{e=!1}},[M,j,E]);let{html:P,loading:F}=a(x),I=d(x),L=I||P;return w||N||!I&&F?(0,f.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,f.jsx)(s,{label:`Đang tải trò chơi...`})}):L&&L.trim()!==``?(0,f.jsx)(`div`,{className:`relative flex-1 flex flex-col min-h-0`,children:(0,f.jsx)(l.Suspense,{fallback:(0,f.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,f.jsx)(s,{label:`Đang tải trò chơi...`})}),children:(0,f.jsx)(m,{htmlContent:L,game:e,questions:t,players:n,playerName:o,playMode:b?`multiplayer`:x.playMode||`solo`,onFinish:u,onQuit:g,onStateUpdate:_,userAuth:y,coopSessionId:b?.sessionId,coopOpponent:b?{acceptedBy:b.fromUserId,acceptedByName:b.fromName}:null,gameKey:E,gameConfig:D})})}):(0,f.jsx)(l.Suspense,{fallback:(0,f.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,f.jsx)(s,{label:`Đang tải câu hỏi...`})}),children:(0,f.jsx)(p,{game:e,questions:t,onFinish:u})})}export{g as GamePlayRouter,g as default};
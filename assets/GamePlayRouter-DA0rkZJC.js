const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/PlayGameScreen-Dtu_M8om.js","assets/rolldown-runtime-C0FnF6B9.js","assets/jsx-runtime-CKeovgl0.js","assets/api-B-lfM0Fp.js","assets/x-CaVwPSu2.js","assets/createLucideIcon-DMZCQHJW.js","assets/index-BEFJwxSq.js","assets/react-Dlsnd8OS.js","assets/socket-BXaA3Qvk.js","assets/userAuth.store-Dxh_zKQ3.js","assets/preload-helper-C7XEsXvV.js","assets/aiApi-DRnYQ2KX.js","assets/dressUpAvatar-Drujmc-_.js","assets/PixelSprite-DuR1tGut.js","assets/index-Bq2sAiCx.css","assets/AiExplainTrigger-CU6ss9S3.js","assets/lightbulb-COOQN2IB.js","assets/HtmlGameLoader-CMna_niK.js","assets/chevron-up-CDC78rLf.js","assets/injectGameConfig-T9xd22zp.js","assets/gameConfigSchema-Caw9wLrK.js","assets/injectAnswerBridge-DjIAzOrD.js"])))=>i.map(i=>d[i]);
import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{R as r,g as i}from"./api-B-lfM0Fp.js";import{g as a}from"./x-CaVwPSu2.js";import{t as o}from"./preload-helper-C7XEsXvV.js";import{Jt as s}from"./index-BEFJwxSq.js";import{u as c}from"./gameConfigSchema-Caw9wLrK.js";var l=e(t(),1),u={"coop/math-coop.html":`<!DOCTYPE html>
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        } else if ((e.data.type === 'invite-accepted' || e.data.type === 'multiplayer-start') && e.data.data) {
          // Đồng đội thật xuất hiện sau khi đã ở lobby (presence/invite):
          // bật coopMode + tên thật, tắt bot — thiếu handler này lobby kẹt
          // "vs AI Bot" và start bị emitCoopMove nuốt (test live 12/12).
          var dd = e.data.data;
          applyCoopInit({ sessionId: dd.sessionId, opponent: dd.opponent || dd, playMode: 'multiplayer' });
          if (state.screen === 'lobby') render();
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        } else if ((e.data.type === 'invite-accepted' || e.data.type === 'multiplayer-start') && e.data.data) {
          // Đồng đội thật xuất hiện sau khi đã ở lobby (presence/invite):
          // bật coopMode + tên thật, tắt bot — thiếu handler này lobby kẹt
          // "vs AI Bot" và start bị emitCoopMove nuốt (test live 12/12).
          var dd = e.data.data;
          applyCoopInit({ sessionId: dd.sessionId, opponent: dd.opponent || dd, playMode: 'multiplayer' });
          if (state.screen === 'lobby') render();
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        if (state.aiActive && !state.coopMode) scheduleAIAnswer();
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
          // Đồng đội thật vào giữa chừng (coopMode bật sau khi đã hẹn bot)
          // thì bot phải huỷ — không đội tên đồng đội trả lời thay.
          if (state.coopMode || !state.aiActive) return;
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
        } else if ((e.data.type === 'invite-accepted' || e.data.type === 'multiplayer-start') && e.data.data) {
          // Đồng đội thật xuất hiện sau khi đã ở lobby (presence/invite):
          // bật coopMode + tên thật, tắt bot — thiếu handler này lobby kẹt
          // "vs AI Bot" và start bị emitCoopMove nuốt (test live 12/12).
          var dd = e.data.data;
          applyCoopInit({ sessionId: dd.sessionId, opponent: dd.opponent || dd, playMode: 'multiplayer' });
          if (state.screen === 'lobby') render();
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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
        if (d.playMode === 'multiplayer' || d.opponent || d.sessionId) {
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

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án / thả khối / canvas) nằm trong khung,
       không phải cuộn. Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .draw-wrap{padding:6px;width:min(92vw,440px)}
      #draw-canvas{height:min(300px,36dvh)}
      .bot-emoji{font-size:3.6rem;line-height:1.15}
      .draw-tools{margin:6px 0}
      .tool-btn{padding:7px 16px}
      .options-grid{margin-top:8px !important}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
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
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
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
        cv.width=cv.clientWidth||440; cv.height=cv.clientHeight||300; drawStrokes();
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

      render();
      postToParent('ready');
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

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án / thả khối / canvas) nằm trong khung,
       không phải cuộn. Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .board{grid-template-columns:repeat(6,min(44px,6.8dvh));gap:3px}
      .cell{width:min(44px,6.8dvh);height:min(44px,6.8dvh);font-size:1rem}
      .tray{margin-top:9px;gap:9px}
      .piece{padding:6px}
      .piece-cell{width:14px;height:14px}
      .tool-row{margin-top:8px}
      .tool-btn{padding:7px 16px}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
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
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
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

      render();
      postToParent('ready');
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

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án / thả khối / canvas) nằm trong khung,
       không phải cuộn. Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .map{grid-template-columns:repeat(6,min(48px,7.4dvh));gap:4px}
      .plot{width:min(48px,7.4dvh);height:min(48px,7.4dvh);font-size:1rem;border-radius:9px}
      .clue{margin-top:8px;font-size:1rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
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
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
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

      render();
      postToParent('ready');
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

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án / thả khối / canvas) nằm trong khung,
       không phải cuộn. Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .pads{gap:10px}
      .pad{height:min(130px,17dvh);font-size:2.1rem;border-radius:20px}
      .lives{font-size:1.1rem;margin-bottom:5px}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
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
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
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

      render();
      postToParent('ready');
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

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án / thả khối / canvas) nằm trong khung,
       không phải cuộn. Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    .moving-row{position:relative;height:34px}
    @media (max-height:640px){
      .tower-wrap{padding:8px 10px 6px}
      .moving-row{height:min(34px,4.2dvh)}
      .tower{min-height:0;height:min(300px,33dvh)}
      .block{height:min(26px,3dvh)}
      .ground{height:9px}
      .drop-btn{margin-top:9px;padding:11px 44px;font-size:1.02rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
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
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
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
        '<div class="tower-wrap"><div class="moving-row">'+
        '<div class="block" id="moving-block" style="position:absolute;left:0;width:'+g.width+
        '%;background:'+COLORS[g.colorOrder[g.blocks.length%g.colorOrder.length]]+'"></div></div>'+
        '<div class="tower">'+blocksHtml+'</div><div class="ground"></div></div>'+
        '<button class="drop-btn" id="btn-drop"'+(g.myTurn?'':' disabled')+'>⬇️ THẢ KHỐI</button>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.getElementById('btn-drop').onclick=handleDrop;
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleDrop:handleDrop,applyDrop:applyDrop};

      render();
      postToParent('ready');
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

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án / thả khối / canvas) nằm trong khung,
       không phải cuộn. Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .cipher-card{padding:12px 16px;border-radius:18px}
      .cipher-text{font-size:1.35rem;letter-spacing:3px}
      .clue-line{margin-top:6px;font-size:.88rem;line-height:1.4}
      .alpha-table{margin-top:7px;gap:3px}
      .alpha-cell{padding:2px 5px;font-size:.68rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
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
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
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

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/lab-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Phòng Thí Nghiệm Chung</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#0e7490; --accent2:#7c3aed; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=45;

      // Thí nghiệm an toàn cho trẻ: mỗi công thức 2-3 nguyên liệu.
      var RECIPES=[
        {name:'Núi lửa mini',e:'🌋',clue:'Muốn núi lửa phun trào sủi bọt đỏ rực, cần chất chua gặp bột nở!',
         combo:['Giấm','Baking soda','Màu thực phẩm đỏ'],
         why:'Giấm (axit) gặp baking soda tạo khí CO₂ sủi bọt, đẩy dung dịch đỏ trào ra như núi lửa.'},
        {name:'Bóng bay tự thổi',e:'🎈',clue:'Không cần thổi bằng miệng, bóng vẫn phồng lên nhờ khí sinh ra trong chai!',
         combo:['Giấm','Baking soda'],
         why:'Giấm + baking soda sinh khí CO₂, khí này thổi phồng quả bóng bay.'},
        {name:'Mực vô hình',e:'✉️',clue:'Viết chữ không ai thấy, hơ nóng lên chữ mới hiện ra!',
         combo:['Nước chanh','Nước'],
         why:'Nước chanh khô thì trong suốt, khi hơ nóng nó cháy sém trước giấy nên chữ hiện màu nâu.'},
        {name:'Đèn lava',e:'🫧',clue:'Những giọt màu nhảy lên nhảy xuống trong chai như dung nham!',
         combo:['Dầu ăn','Nước màu','Viên sủi'],
         why:'Dầu nhẹ hơn nước nên nổi trên; viên sủi tạo bọt khí kéo giọt nước màu lên rồi lại chìm xuống.'},
        {name:'Cầu vồng trong cốc',e:'🌈',clue:'Xếp các chất lỏng thành từng lớp màu không trộn lẫn vào nhau!',
         combo:['Mật ong','Nước màu','Dầu ăn'],
         why:'Mật ong nặng nhất chìm đáy, dầu nhẹ nhất nổi trên, nước màu ở giữa — các lớp xếp theo độ nặng nhẹ.'},
        {name:'Tinh thể muối',e:'💎',clue:'Treo sợi chỉ vào nước muối, vài ngày sau tinh thể lấp lánh bám đầy!',
         combo:['Muối','Nước nóng'],
         why:'Nước nóng hoà tan nhiều muối; khi nước bay hơi, muối kết tinh lại thành tinh thể bám trên sợi chỉ.'},
        {name:'Trứng nảy',e:'🥚',clue:'Ngâm trứng vài ngày, vỏ cứng biến mất, trứng nảy như quả bóng!',
         combo:['Trứng','Giấm'],
         why:'Giấm (axit) hoà tan vỏ trứng chứa canxi, chỉ còn màng mềm nên trứng nảy được.'},
        {name:'Hoa đổi màu',e:'🌸',clue:'Bông hoa trắng uống nước màu rồi cánh hoa đổi màu theo!',
         combo:['Hoa trắng','Nước màu'],
         why:'Thân hoa hút nước màu lên cánh hoa qua các ống dẫn nhỏ, nên cánh hoa đổi màu.'},
        {name:'Nước bắp cải đổi màu',e:'🥬',clue:'Nước tím kỳ diệu: nhỏ chất chua vào là chuyển sang màu hồng!',
         combo:['Bắp cải tím','Nước chanh'],
         why:'Chất màu trong bắp cải tím đổi màu khi gặp axit trong nước chanh: tím chuyển thành hồng.'},
        {name:'Pháo hoa trong nước',e:'🎆',clue:'Giọt màu rơi từ lớp dầu xuống, nở bung như pháo hoa trong cốc nước!',
         combo:['Dầu ăn','Màu thực phẩm','Nước'],
         why:'Màu thực phẩm không tan trong dầu, chìm qua lớp dầu rồi tan vào nước thành tia màu như pháo hoa.'},
        {name:'Tuyết nhân tạo',e:'❄️',clue:'Trộn hai thứ trong bếp là có tuyết mềm mịn để nặn, không cần trời lạnh!',
         combo:['Baking soda','Dầu xả tóc'],
         why:'Baking soda trộn dầu xả tạo hỗn hợp trắng xốp, mát lạnh như tuyết thật.'},
        {name:'Cây cầu vồng giấy',e:'🌉',clue:'Nước màu tự leo qua cầu giấy sang cốc bên cạnh, không cần đổ!',
         combo:['Giấy ăn','Nước màu'],
         why:'Nước leo qua các sợi giấy nhỏ li ti (hiện tượng mao dẫn) nên màu tự chạy sang cốc bên.'}];
      var POOL=['Giấm','Baking soda','Nước chanh','Nước','Dầu ăn','Màu thực phẩm đỏ',
        'Mật ong','Muối','Trứng','Hoa trắng','Bắp cải tím','Giấy ăn','Viên sủi','Dầu xả tóc'];
      function comboText(c){ return c.join(' + '); }
      function buildRounds(){ var order=shuffleCoop(RECIPES); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var seen={}; seen[comboText(item.combo)]=1; var opts=[comboText(item.combo)];
          var guard=0;
          while(opts.length<4&&guard++<60){
            var mutant=item.combo.slice();
            var pos=randIntCoop(0,mutant.length-1);
            var repl=POOL[randIntCoop(0,POOL.length-1)];
            if(mutant.indexOf(repl)>=0) continue;
            mutant[pos]=repl;
            var txt=comboText(mutant);
            if(seen[txt]) continue;
            seen[txt]=1; opts.push(txt); }
          opts=shuffleCoop(opts);
          out.push({name:item.name,emoji:item.e,clue:item.clue,why:item.why,
            opts:opts,correct:opts.indexOf(comboText(item.combo))}); }
        return out; }
      function questionHtml(c){
        return '<div class="clue-card"><div class="clue-emoji">'+c.emoji+'</div>'+
        '<div class="clue-main">Thí nghiệm: '+esc(c.name)+'</div>'+
        '<div class="clue-sub">'+esc(c.clue)+'<br>Hai bạn bàn nhau rồi cùng chọn nhé!</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🧪','Phòng Thí Nghiệm Chung',
          'Hai nhà khoa học nhí cùng pha chế!<br>Đọc gợi ý thí nghiệm và chọn đúng bộ nguyên liệu.','8 thí nghiệm • 45 giây/thí nghiệm');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🧪','Đội pha chế đúng {c}/{t} thí nghiệm!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Thí nghiệm thành công','var(--success)'],
           [ROUNDS-g.correctCount,'Thí nghiệm chưa đúng','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🧪','Phòng Thí Nghiệm Chung',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🧪')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🧪')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Thí nghiệm '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🧪 Chọn bộ nguyên liệu đúng</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/vietnam-map-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Thám Hiểm Bản Đồ Việt Nam</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#b91c1c; --accent2:#d97706; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=40;

      // Địa danh -> tỉnh/thành (tên tỉnh giữ nguyên sau sáp nhập 2025).
      var PLACES=[
        {e:'⛵',clue:'Vịnh biển có hàng nghìn đảo đá vôi, được UNESCO công nhận là Di sản thiên nhiên thế giới.',
         place:'Quảng Ninh',why:'Vịnh Hạ Long ở Quảng Ninh có hàng nghìn đảo đá vôi nhô lên mặt biển.'},
        {e:'🏯',clue:'Cố đô xưa với Đại Nội, lăng tẩm các vua Nguyễn và dòng sông Hương thơ mộng.',
         place:'Huế',why:'Huế là cố đô của triều Nguyễn, có sông Hương và Đại Nội cổ kính.'},
        {e:'🐢',clue:'Thủ đô nghìn năm văn hiến, có Hồ Gươm, tháp Rùa và Lăng Bác.',
         place:'Hà Nội',why:'Hà Nội là thủ đô của Việt Nam, có Hồ Gươm với tháp Rùa ở giữa hồ.'},
        {e:'🐉',clue:'Thành phố biển có cây cầu Rồng phun lửa vào cuối tuần và bãi biển Mỹ Khê.',
         place:'Đà Nẵng',why:'Cầu Rồng và bãi biển Mỹ Khê đều ở Đà Nẵng, miền Trung Việt Nam.'},
        {e:'🌸',clue:'Thành phố ngàn hoa trên cao nguyên mát lạnh, có hồ Xuân Hương.',
         place:'Lâm Đồng',why:'Đà Lạt thuộc tỉnh Lâm Đồng, nổi tiếng mát mẻ quanh năm và nhiều hoa.'},
        {e:'🏖️',clue:'Thành phố biển có tháp Bà Ponagar cổ và những bãi cát trắng dài.',
         place:'Khánh Hòa',why:'Nha Trang thuộc Khánh Hòa, có tháp Bà Ponagar của người Chăm xưa.'},
        {e:'🛶',clue:'Thành phố miền Tây có bến Ninh Kiều và chợ nổi Cái Răng trên sông.',
         place:'Cần Thơ',why:'Bến Ninh Kiều và chợ nổi Cái Răng ở Cần Thơ, vùng đồng bằng sông Cửu Long.'},
        {e:'🏔️',clue:'Nơi có đỉnh Fansipan — nóc nhà Đông Dương — và thị trấn Sa Pa trong mây.',
         place:'Lào Cai',why:'Fansipan và Sa Pa thuộc tỉnh Lào Cai ở vùng núi phía Bắc.'},
        {e:'💧',clue:'Thác nước lớn nhất Việt Nam, nằm ngay biên giới, đổ xuống như dải lụa trắng.',
         place:'Cao Bằng',why:'Thác Bản Giốc ở Cao Bằng là thác nước tự nhiên lớn nhất Việt Nam.'},
        {e:'🌾',clue:'Quê hương của Bác Hồ, có làng Sen và núi Chung.',
         place:'Nghệ An',why:'Làng Sen quê Bác Hồ thuộc tỉnh Nghệ An, miền Trung Việt Nam.'},
        {e:'🏳️',clue:'Nơi bộ đội ta cắm cờ chiến thắng trên nóc hầm tướng Đờ Cát năm 1954.',
         place:'Điện Biên',why:'Chiến thắng Điện Biên Phủ năm 1954 diễn ra ở tỉnh Điện Biên.'},
        {e:'🌿',clue:'Cao nguyên Mộc Châu với đồi chè xanh mướt và thác Dải Yếm.',
         place:'Sơn La',why:'Mộc Châu thuộc tỉnh Sơn La, nổi tiếng với đồi chè và sữa bò.'},
        {e:'🗼',clue:'Thành phố lớn nhất nước, có chợ Bến Thành và tòa nhà Landmark 81 cao nhất Việt Nam.',
         place:'TP. Hồ Chí Minh',why:'Chợ Bến Thành và Landmark 81 đều ở TP. Hồ Chí Minh.'},
        {e:'🧭',clue:'Điểm cực Nam của Tổ quốc, nơi có cột mốc Mũi Cà Mau và rừng đước ngập mặn.',
         place:'Cà Mau',why:'Mũi Cà Mau là điểm cực Nam của Việt Nam, thuộc tỉnh Cà Mau.'},
        {e:'🏖️',clue:'Bãi biển Sầm Sơn đông vui và thành nhà Hồ bằng đá cổ kính.',
         place:'Thanh Hóa',why:'Sầm Sơn và thành nhà Hồ đều thuộc tỉnh Thanh Hóa.'},
        {e:'🕳️',clue:'Động Tam Thanh và chợ Kỳ Lừa nổi tiếng trong câu ca dao "Đồng Đăng có phố Kỳ Lừa".',
         place:'Lạng Sơn',why:'Động Tam Thanh và phố Kỳ Lừa thuộc tỉnh Lạng Sơn ở phía Bắc.'}];
      function buildRounds(){ var order=shuffleCoop(PLACES); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var others=shuffleCoop(PLACES.filter(function(x){return x.place!==item.place;}));
          var opts=shuffleCoop([item.place,others[0].place,others[1].place,others[2].place]);
          out.push({emoji:item.e,clue:item.clue,why:item.why,
            opts:opts,correct:opts.indexOf(item.place)}); }
        return out; }
      function questionHtml(c){
        return '<div class="clue-card"><div class="clue-emoji">'+c.emoji+'</div>'+
        '<div class="clue-main">'+esc(c.clue)+'</div>'+
        '<div class="clue-sub">Địa danh này thuộc tỉnh/thành phố nào?</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🗺️','Thám Hiểm Bản Đồ Việt Nam',
          'Cùng nhau thám hiểm đất nước!<br>Đọc manh mối và đoán đúng tỉnh/thành phố.','8 địa danh • 40 giây/địa danh');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🗺️','Đội thám hiểm đúng {c}/{t} địa danh!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Địa danh đã khám phá','var(--success)'],
           [ROUNDS-g.correctCount,'Địa danh chưa đúng','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🗺️','Thám Hiểm Bản Đồ Việt Nam',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🗺️')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🗺️')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Địa danh '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🗺️ Địa danh này ở đâu?</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/astro-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Nhà Thiên Văn Đồng Đội</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#1e3a8a; --accent2:#7c3aed; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=40;

      var PLANETS=['Sao Thủy','Sao Kim','Trái Đất','Sao Hỏa','Sao Mộc','Sao Thổ','Sao Thiên Vương','Sao Hải Vương'];
      var FACTS=[
        {e:'☀️',q:'Mặt Trời là gì?',a:'Một ngôi sao',wrong:['Một hành tinh','Mặt Trăng lớn','Một đám mây lửa'],
         why:'Mặt Trời là một ngôi sao — quả cầu khí nóng sáng ở trung tâm hệ Mặt Trời.'},
        {e:'🌙',q:'Mặt Trăng quay quanh vật nào?',a:'Trái Đất',wrong:['Mặt Trời','Sao Hỏa','Sao Kim'],
         why:'Mặt Trăng là vệ tinh tự nhiên, quay quanh Trái Đất khoảng 27 ngày một vòng.'},
        {e:'🔴',q:'Hành tinh nào có màu đỏ, được gọi là "hành tinh đỏ"?',a:'Sao Hỏa',wrong:['Sao Kim','Sao Mộc','Sao Thủy'],
         why:'Sao Hỏa có đất chứa nhiều sắt gỉ nên trông đỏ như gỉ sắt.'},
        {e:'🪐',q:'Hành tinh lớn nhất trong hệ Mặt Trời là?',a:'Sao Mộc',wrong:['Sao Thổ','Trái Đất','Sao Hải Vương'],
         why:'Sao Mộc lớn nhất — chứa vừa hơn 1.300 Trái Đất bên trong!'},
        {e:'💍',q:'Hành tinh nào có vành đai băng đá đẹp nhất?',a:'Sao Thổ',wrong:['Sao Hỏa','Sao Thủy','Trái Đất'],
         why:'Vành đai của Sao Thổ gồm vô số hạt băng và đá quay quanh hành tinh.'},
        {e:'🌍',q:'Trái Đất mất bao lâu để quay một vòng quanh Mặt Trời?',a:'365 ngày (1 năm)',wrong:['30 ngày','7 ngày','24 giờ'],
         why:'Một vòng quanh Mặt Trời mất 365 ngày — đó là một năm. 24 giờ là Trái Đất tự quay một vòng.'},
        {e:'🌅',q:'Mặt Trời mọc ở hướng nào?',a:'Hướng đông',wrong:['Hướng tây','Hướng bắc','Hướng nam'],
         why:'Trái Đất tự quay từ tây sang đông nên ta thấy Mặt Trời mọc ở hướng đông, lặn ở hướng tây.'},
        {e:'✨',q:'Dải sáng mờ vắt ngang bầu trời đêm chứa hệ Mặt Trời của ta tên là?',a:'Dải Ngân Hà',wrong:['Cầu vồng đêm','Sông sao băng','Vành đai Sao Thổ'],
         why:'Hệ Mặt Trời nằm trong thiên hà Dải Ngân Hà với hàng trăm tỉ ngôi sao.'},
        {e:'☄️',q:'Vệt sáng loé lên rồi tắt trên trời đêm, thường gọi là "sao băng", thật ra là?',a:'Hạt bụi đá cháy trong khí quyển',wrong:['Ngôi sao rơi xuống','Máy bay phát sáng','Mặt Trăng vỡ ra'],
         why:'Sao băng là hạt bụi đá nhỏ lao vào khí quyển và cháy sáng, không phải ngôi sao rơi.'},
        {e:'🔵',q:'Hành tinh xa Mặt Trời nhất là?',a:'Sao Hải Vương',wrong:['Sao Thổ','Sao Thiên Vương','Sao Mộc'],
         why:'Sao Hải Vương ở xa nhất, lạnh giá và có màu xanh dương đậm.'},
        {e:'🌡️',q:'Hành tinh gần Mặt Trời nhất là?',a:'Sao Thủy',wrong:['Sao Kim','Trái Đất','Sao Hỏa'],
         why:'Sao Thủy gần Mặt Trời nhất và quay quanh Mặt Trời nhanh nhất.'},
        {e:'🧑‍🚀',q:'Người đầu tiên đặt chân lên Mặt Trăng là ai?',a:'Neil Armstrong',wrong:['Yuri Gagarin','Phạm Tuân','Albert Einstein'],
         why:'Neil Armstrong đặt chân lên Mặt Trăng năm 1969. Yuri Gagarin là người đầu tiên bay vào vũ trụ.'}];
      function buildRounds(){ var out=[];
        var facts=shuffleCoop(FACTS);
        for(var r=0;r<ROUNDS;r++){
          if(r%2===1){ // câu thứ tự hành tinh
            var pos=randIntCoop(1,8);
            var others=shuffleCoop(PLANETS.filter(function(p){return p!==PLANETS[pos-1];}));
            var opts=shuffleCoop([PLANETS[pos-1],others[0],others[1],others[2]]);
            out.push({emoji:'🪐',q:'Hành tinh thứ '+pos+' tính từ Mặt Trời là hành tinh nào?',
              why:'Thứ tự từ Mặt Trời: '+PLANETS.join(' → ')+'. Thứ '+pos+' là '+PLANETS[pos-1]+'.',
              opts:opts,correct:opts.indexOf(PLANETS[pos-1])});
          } else { var f=facts[Math.floor(r/2)%facts.length];
            var o2=shuffleCoop([f.a].concat(f.wrong));
            out.push({emoji:f.e,q:f.q,why:f.why,opts:o2,correct:o2.indexOf(f.a)}); } }
        return out; }
      function questionHtml(c){
        return '<div class="clue-card"><div class="clue-emoji">'+c.emoji+'</div>'+
        '<div class="clue-main">'+esc(c.q)+'</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🔭','Nhà Thiên Văn Đồng Đội',
          'Cùng nhau ngắm bầu trời!<br>Trả lời câu hỏi về Mặt Trời, các hành tinh và ngôi sao.','8 câu hỏi vũ trụ • 40 giây/câu');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🔭','Đội thiên văn trả lời đúng {c}/{t} câu!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Câu trả lời đúng','var(--success)'],
           [ROUNDS-g.correctCount,'Câu chưa đúng','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🔭','Nhà Thiên Văn Đồng Đội',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🔭')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🔭')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Câu hỏi '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🔭 Khám phá vũ trụ</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/plant-doctor-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Bác Sĩ Cây Xanh</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#15803d; --accent2:#65a30d; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=40;

      var CASES=[
        {e:'🥀',sym:'Lá cây rũ xuống héo queo, đất trong chậu khô nứt nẻ.',
         a:'Tưới nước cho cây',wrong:['Bón thật nhiều phân','Đưa cây vào chỗ tối','Cắt bỏ hết lá'],
         why:'Đất khô nứt và lá héo là dấu hiệu cây khát nước — tưới đủ ẩm cây sẽ tươi lại.'},
        {e:'🍂',sym:'Lá vàng úa, đất ướt sũng, chậu đọng nước mấy ngày không thoát.',
         a:'Ngừng tưới, đổ nước đọng, để đất khô bớt',wrong:['Tưới thêm nước mỗi ngày','Phun nước lên lá liên tục','Bón phân ngay'],
         why:'Tưới quá nhiều làm rễ úng, thiếu oxy nên lá vàng. Cần thoát nước và tưới ít lại.'},
        {e:'🌿',sym:'Cây trong nhà nghiêng hẳn về phía cửa sổ, thân cong queo.',
         a:'Xoay chậu và đưa cây gần ánh sáng hơn',wrong:['Buộc dây kéo cây thẳng','Tưới nước lạnh','Cắt ngọn cây'],
         why:'Cây nghiêng về phía sáng để quang hợp. Xoay chậu đều và cho cây đủ sáng cây sẽ thẳng.'},
        {e:'🐛',sym:'Lá cây bị cắn thủng lỗ chỗ, mặt dưới lá có sâu nhỏ bám.',
         a:'Bắt sâu và rửa sạch lá',wrong:['Tưới nước muối','Đem cây phơi nắng gắt cả ngày','Bón phân đạm thật nhiều'],
         why:'Sâu ăn lá làm cây yếu. Bắt sâu bằng tay và rửa lá là cách an toàn cho cây và người.'},
        {e:'📏',sym:'Cây cao gầy, thân mảnh yếu, lá thưa và nhạt màu trong góc phòng tối.',
         a:'Đưa cây ra nơi có nắng nhẹ',wrong:['Tưới nước đá','Che kín cây bằng túi nilon','Cắt bỏ rễ'],
         why:'Thiếu sáng cây vươn cao tìm nắng nên gầy yếu. Cây cần ánh sáng để quang hợp tạo thức ăn.'},
        {e:'☀️',sym:'Lá có vết cháy nâu khô sau khi để cây ngoài nắng gắt buổi trưa.',
         a:'Chuyển cây vào chỗ nắng nhẹ, tránh nắng trưa gắt',wrong:['Tưới nước lên lá lúc trưa nắng','Đưa ra nắng gắt hơn','Bón phân nóng'],
         why:'Nắng trưa quá gắt làm cháy lá. Cây con cần nắng sáng dịu, tránh nắng trưa.'},
        {e:'🪴',sym:'Rễ cây lòi ra khỏi lỗ thoát nước, chậu nhỏ xíu so với cây.',
         a:'Sang cây sang chậu lớn hơn',wrong:['Cắt hết rễ lòi ra','Ép đất thật chặt','Ngừng tưới hẳn'],
         why:'Chậu quá nhỏ khiến rễ chật, cây không lớn được. Sang chậu lớn giúp rễ có chỗ phát triển.'},
        {e:'🌫️',sym:'Lá cây phủ lớp bụi dày, cây trông xỉn màu dù vẫn tưới đều.',
         a:'Lau sạch bụi trên lá bằng khăn ẩm',wrong:['Phun sơn bóng lên lá','Rắc bột lên lá','Đưa cây vào tủ kín'],
         why:'Bụi che lá làm cây khó quang hợp. Lau lá sạch giúp lá đón sáng tốt hơn.'},
        {e:'🌱',sym:'Hạt mới gieo nứt vỏ, mầm nhỏ nhú lên, đất bắt đầu khô.',
         a:'Giữ đất ẩm nhẹ và để nơi sáng dịu',wrong:['Phơi hạt nắng gắt cả ngày','Ngâm hạt ngập nước','Bón phân đậm ngay'],
         why:'Hạt nảy mầm cần ẩm và ấm; đất khô mầm sẽ héo, ngập nước hạt sẽ thối.'},
        {e:'🍃',sym:'Cây lớn chậm, lá nhỏ nhạt màu dù đủ nước và đủ sáng.',
         a:'Bón một ít phân bón vừa đủ',wrong:['Bón thật nhiều phân một lúc','Tưới nước đường','Cắt bỏ lá nhạt'],
         why:'Cây thiếu dinh dưỡng nên lá nhạt. Bón phân vừa đủ giúp cây xanh tốt; bón quá nhiều lại cháy rễ.'},
        {e:'💨',sym:'Cây để cạnh máy lạnh thổi thẳng, lá khô mép và rụng dần.',
         a:'Dời cây tránh luồng gió lạnh thổi trực tiếp',wrong:['Tưới nước nóng','Phun nước liên tục lên lá','Bọc kín cây bằng nilon'],
         why:'Gió lạnh khô làm lá mất nước. Đặt cây nơi thoáng nhưng tránh gió lạnh thổi thẳng.'},
        {e:'🌻',sym:'Hoa hướng dương trong vườn luôn quay mặt về một phía suốt buổi sáng.',
         a:'Đó là bình thường: hoa hướng về phía Mặt Trời',wrong:['Cây đang bị bệnh nặng','Cần buộc hoa quay lại','Cần cắt bỏ hoa'],
         why:'Hướng dương trẻ quay theo Mặt Trời để đón nhiều sáng nhất — cây hoàn toàn khoẻ mạnh!'}];
      function buildRounds(){ var order=shuffleCoop(CASES); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var opts=shuffleCoop([item.a].concat(item.wrong));
          out.push({emoji:item.e,sym:item.sym,why:item.why,
            opts:opts,correct:opts.indexOf(item.a)}); }
        return out; }
      function questionHtml(c){
        return '<div class="clue-card"><div class="clue-emoji">'+c.emoji+'</div>'+
        '<div class="clue-main">'+esc(c.sym)+'</div>'+
        '<div class="clue-sub">Bác sĩ cây nên làm gì?</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🌱','Bác Sĩ Cây Xanh',
          'Hai bác sĩ cây cùng khám bệnh!<br>Nhìn triệu chứng và chọn cách chăm sóc đúng.','8 ca khám cây • 40 giây/ca');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🌱','Đội bác sĩ chữa đúng {c}/{t} ca bệnh cây!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Ca chữa đúng','var(--success)'],
           [ROUNDS-g.correctCount,'Ca chưa đúng','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🌱','Bác Sĩ Cây Xanh',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🌱')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🌱')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Ca khám '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🌱 Cây đang cần gì?</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/fraction-chef-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Đầu Bếp Phân Số</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#c2410c; --accent2:#db2777; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=45;

      var FOODS=[['đường','🍬'],['bột mì','🌾'],['sữa','🥛'],['bơ','🧈'],['cacao','🍫'],['mật ong','🍯']];
      function frac(n,d){ return n+'/'+d; }
      function buildRounds(){ var out=[];
        for(var r=0;r<ROUNDS;r++){
          var food=FOODS[randIntCoop(0,FOODS.length-1)];
          var den=[2,3,4,6,8][randIntCoop(0,4)];
          var type=r%3, q='', ansN=0, why='';
          if(type===0){ // đã có a/den, cần tổng c/den -> thêm (c-a)/den
            var have=randIntCoop(1,den-1);
            var need=randIntCoop(have+1,den);
            ansN=need-have;
            q='Công thức cần '+frac(need,den)+' cốc '+food[0]+'. Đội đã đong '+frac(have,den)+
              ' cốc. Cần đong thêm bao nhiêu cốc '+food[0]+'?';
            why=frac(need,den)+' − '+frac(have,den)+' = '+frac(ansN,den)+
              ' cốc '+food[0]+' (cùng mẫu số, chỉ trừ tử số).';
          } else if(type===1){ // còn lại 1 - a/den
            var used=randIntCoop(1,den-1);
            ansN=den-used;
            q='Chiếc bánh được cắt thành '+den+' phần bằng nhau. Đội đã dùng '+frac(used,den)+
              ' chiếc bánh. Còn lại bao nhiêu phần chiếc bánh?';
            why='Cả chiếc bánh là '+frac(den,den)+'. '+frac(den,den)+' − '+frac(used,den)+
              ' = '+frac(ansN,den)+' chiếc bánh còn lại.';
          } else { // phân số bằng nhau: a/den = ?/(den*k)
            var num=randIntCoop(1,den-1);
            var k=randIntCoop(2,3);
            var den2=den*k; ansN=num*k;
            q='Đầu bếp đong '+frac(num,den)+' cốc '+food[0]+' bằng cốc đo chia '+den2+
              ' vạch. Vậy '+frac(num,den)+' bằng bao nhiêu phần '+den2+'?';
            why='Nhân cả tử và mẫu với '+k+': '+frac(num,den)+' = '+frac(ansN,den2)+'.';
            den=den2;
          }
          var seen={}; seen[frac(ansN,den)]=1; var opts=[frac(ansN,den)];
          var guard=0;
          while(opts.length<4&&guard++<80){
            var cand=randIntCoop(1,den+2);
            if(cand===ansN) continue;
            var txt=frac(cand,den);
            if(seen[txt]) continue;
            seen[txt]=1; opts.push(txt); }
          opts=shuffleCoop(opts);
          out.push({emoji:food[1],q:q,why:why,opts:opts,correct:opts.indexOf(frac(ansN,den))}); }
        return out; }
      function questionHtml(c){
        return '<div class="clue-card"><div class="clue-emoji">'+c.emoji+'</div>'+
        '<div class="clue-main">'+esc(c.q)+'</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🍰','Đầu Bếp Phân Số',
          'Hai đầu bếp cùng vào bếp!<br>Tính đúng phân số để hoàn thành công thức bánh.','8 công thức • 45 giây/công thức');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🍰','Đội đầu bếp làm đúng {c}/{t} công thức!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Công thức đúng','var(--success)'],
           [ROUNDS-g.correctCount,'Công thức chưa đúng','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🍰','Đầu Bếp Phân Số',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🍰')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🍰')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Công thức '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🍰 Cần thêm bao nhiêu?</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/animal-rescue-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Giải Cứu Động Vật</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#0f766e; --accent2:#f59e0b; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=40;

      var ANIMALS=[
        {e:'🐬',name:'Cá heo',home:'Biển khơi',food:'Cá và mực',
         whyHome:'Cá heo sống ở biển, bơi rất nhanh và nhảy lên mặt nước để thở.',
         whyFood:'Cá heo ăn cá và mực, săn mồi bằng sóng âm định vị.'},
        {e:'🐼',name:'Gấu trúc',home:'Rừng tre ở Trung Quốc',food:'Lá và thân tre',
         whyHome:'Gấu trúc sống trong rừng tre ở Trung Quốc.',
         whyFood:'Gấu trúc ăn chủ yếu là tre — mỗi ngày ăn rất nhiều lá và thân tre.'},
        {e:'🐧',name:'Chim cánh cụt',home:'Vùng băng lạnh Nam Cực',food:'Cá và tôm nhỏ dưới biển',
         whyHome:'Chim cánh cụt sống ở vùng băng lạnh quanh Nam Cực, không biết bay nhưng bơi rất giỏi.',
         whyFood:'Chim cánh cụt lặn xuống biển bắt cá và tôm nhỏ để ăn.'},
        {e:'🐪',name:'Lạc đà',home:'Sa mạc nóng khô',food:'Cỏ và lá cây khô',
         whyHome:'Lạc đà sống ở sa mạc, bướu chứa mỡ giúp nhịn khát nhiều ngày.',
         whyFood:'Lạc đà ăn cỏ và lá cây khô nơi sa mạc ít thức ăn.'},
        {e:'🐸',name:'Ếch',home:'Ao hồ, ruộng nước',food:'Côn trùng nhỏ',
         whyHome:'Ếch sống gần ao hồ, da luôn cần ẩm ướt.',
         whyFood:'Ếch phóng lưỡi dài dính bắt côn trùng nhỏ để ăn.'},
        {e:'🐒',name:'Khỉ',home:'Rừng cây nhiệt đới',food:'Quả chín và lá cây',
         whyHome:'Khỉ sống trên cây trong rừng, chuyền cành rất nhanh.',
         whyFood:'Khỉ thích ăn quả chín, lá cây và thỉnh thoảng côn trùng.'},
        {e:'🦈',name:'Cá mập',home:'Đại dương sâu',food:'Cá và sinh vật biển',
         whyHome:'Cá mập sống ở đại dương, là loài cá sụn bơi không ngừng nghỉ.',
         whyFood:'Cá mập săn cá và các sinh vật biển khác bằng hàm răng sắc.'},
        {e:'🐝',name:'Ong mật',home:'Tổ ong trên cây',food:'Mật và phấn hoa',
         whyHome:'Ong mật sống thành đàn trong tổ ong, mỗi tổ có một ong chúa.',
         whyFood:'Ong hút mật và phấn hoa, đồng thời giúp hoa thụ phấn.'},
        {e:'🐰',name:'Thỏ',home:'Hang đất trên đồng cỏ',food:'Cỏ và cà rốt',
         whyHome:'Thỏ đào hang dưới đất trên đồng cỏ để trú ẩn.',
         whyFood:'Thỏ ăn cỏ, rau và cà rốt; răng cửa mọc dài liên tục nên phải gặm thường xuyên.'},
        {e:'🐘',name:'Voi',home:'Rừng và đồng cỏ',food:'Cỏ, lá và quả cây',
         whyHome:'Voi sống ở rừng và đồng cỏ châu Phi, châu Á; là động vật trên cạn lớn nhất.',
         whyFood:'Voi ăn cỏ, lá và quả cây, dùng vòi để cuốn thức ăn đưa vào miệng.'},
        {e:'🦇',name:'Dơi',home:'Hang tối',food:'Côn trùng bay đêm',
         whyHome:'Dơi ngủ treo ngược trong hang tối vào ban ngày.',
         whyFood:'Ban đêm dơi bay săn côn trùng bằng sóng âm, không cần nhìn rõ.'},
        {e:'🦒',name:'Hươu cao cổ',home:'Thảo nguyên châu Phi',food:'Lá cây trên cao',
         whyHome:'Hươu cao cổ sống ở thảo nguyên châu Phi, cổ dài nhất trong các loài thú.',
         whyFood:'Cổ dài giúp hươu cao cổ ăn lá trên ngọn cây mà loài khác không với tới.'},
        {e:'🐙',name:'Bạch tuộc',home:'Đáy biển, hang đá',food:'Cua và sò ốc',
         whyHome:'Bạch tuộc sống ở đáy biển, trốn trong hang đá và đổi màu ngụy trang.',
         whyFood:'Bạch tuộc dùng 8 xúc tu bắt cua, sò và ốc để ăn.'},
        {e:'🦘',name:'Kangaroo',home:'Đồng cỏ nước Úc',food:'Cỏ và lá cây',
         whyHome:'Kangaroo sống ở nước Úc, nhảy bằng hai chân sau rất xa.',
         whyFood:'Kangaroo ăn cỏ và lá cây; kangaroo con lớn lên trong túi của mẹ.'}];
      function buildRounds(){ var order=shuffleCoop(ANIMALS); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var askHome=(r%2===0);
          var key=askHome?'home':'food';
          var others=shuffleCoop(ANIMALS.filter(function(x){return x[key]!==item[key];}));
          var opts=shuffleCoop([item[key],others[0][key],others[1][key],others[2][key]]);
          out.push({emoji:item.e,name:item.name,askHome:askHome,
            why:askHome?item.whyHome:item.whyFood,
            opts:opts,correct:opts.indexOf(item[key])}); }
        return out; }
      function questionHtml(c){
        return '<div class="clue-card"><div class="clue-emoji">'+c.emoji+'</div>'+
        '<div class="clue-main">'+esc(c.name)+(c.askHome?' sống ở đâu?':' ăn gì?')+'</div>'+
        '<div class="clue-sub">'+(c.askHome?'Đưa bạn ấy về đúng nhà nhé!':'Chọn đúng món ăn cho bạn ấy nhé!')+'</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🐾','Giải Cứu Động Vật',
          'Hai bạn cùng giải cứu động vật!<br>Đưa mỗi bạn thú về đúng nhà và đúng món ăn.','8 bạn thú • 40 giây/bạn thú');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🐾','Đội giải cứu đúng {c}/{t} bạn thú!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Bạn thú đã về nhà','var(--success)'],
           [ROUNDS-g.correctCount,'Chưa đúng nhà','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🐾','Giải Cứu Động Vật',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🐾')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🐾')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Bạn thú '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🐾 Giải cứu động vật</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/letter-detective-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Thám Tử Chữ Cái</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#be185d; --accent2:#7c3aed; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=8, ROUND_TIME=45;

      // clueA: gợi ý nghĩa (chủ phòng) — clueB: gợi ý chữ cái (khách).
      var CASES=[
        {q:'Từ nào viết đúng chính tả?',opts:['nghỉ ngơi','nghĩ ngơi','ngỉ ngơi','nghỉ ngoi'],a:'nghỉ ngơi',
         clueA:'Nghĩa: dừng làm việc để thư giãn, lấy lại sức.',clueB:'Từ đúng bắt đầu bằng "ngh" và có dấu hỏi ở chữ đầu.',
         why:'"Nghỉ ngơi" viết với dấu hỏi; "nghĩ" là suy nghĩ trong đầu.'},
        {q:'Từ nào viết đúng chính tả?',opts:['sạch sẽ','xạch sẽ','sạch xẽ','xạch xẽ'],a:'sạch sẽ',
         clueA:'Nghĩa: không còn bụi bẩn, gọn gàng.',clueB:'Chữ đầu là "s", chữ thứ hai là "sẽ" dấu ngã.',
         why:'"Sạch sẽ": sạch viết s, sẽ viết dấu ngã.'},
        {q:'Từ nào viết đúng chính tả?',opts:['trường học','chường học','trườn học','chườn học'],a:'trường học',
         clueA:'Nghĩa: nơi học sinh đến học mỗi ngày.',clueB:'Từ đúng bắt đầu bằng "tr", không phải "ch".',
         why:'"Trường học" bắt đầu bằng tr; "chường" không có nghĩa này.'},
        {q:'Từ nào viết đúng chính tả?',opts:['gia đình','da đình','gia đìn','da đìn'],a:'gia đình',
         clueA:'Nghĩa: những người thân yêu sống cùng nhà.',clueB:'Từ đúng bắt đầu bằng "gi".',
         why:'"Gia đình" viết gi; "da" là da thịt trên cơ thể.'},
        {q:'Từ nào viết đúng chính tả?',opts:['suy nghĩ','suy nghỉ','xuy nghĩ','xuy nghỉ'],a:'suy nghĩ',
         clueA:'Nghĩa: động não, cân nhắc trong đầu.',clueB:'Chữ cuối có dấu ngã, chữ đầu là "s".',
         why:'"Suy nghĩ" viết dấu ngã; "nghỉ" là nghỉ ngơi.'},
        {q:'Từ nào viết đúng chính tả?',opts:['vui vẻ','vui vẽ','vui vẹ','vui vè'],a:'vui vẻ',
         clueA:'Nghĩa: cảm thấy thích thú, tươi cười.',clueB:'Chữ cuối mang dấu hỏi.',
         why:'"Vui vẻ" dấu hỏi; "vẽ" là vẽ tranh.'},
        {q:'Từ nào viết đúng chính tả?',opts:['chăm chỉ','trăm chỉ','chăm trỉ','trăm trỉ'],a:'chăm chỉ',
         clueA:'Nghĩa: siêng năng học tập, làm việc.',clueB:'Từ đúng bắt đầu bằng "ch".',
         why:'"Chăm chỉ" bắt đầu bằng ch; "trăm" là số một trăm.'},
        {q:'Từ nào viết đúng chính tả?',opts:['ngôi sao','ngôi xao','ngôi xao sáng','ngôi sao xáng'],a:'ngôi sao',
         clueA:'Nghĩa: chấm sáng lấp lánh trên trời đêm.',clueB:'Chữ thứ hai bắt đầu bằng "s".',
         why:'"Ngôi sao" viết s; "xao" như trong xao xuyến.'},
        {q:'Từ nào viết đúng chính tả?',opts:['xe đạp','se đạp','xe đặp','se đặp'],a:'xe đạp',
         clueA:'Nghĩa: phương tiện hai bánh, đạp chân để đi.',clueB:'Chữ đầu bắt đầu bằng "x".',
         why:'"Xe đạp" viết x; "se" như se lạnh.'},
        {q:'Cụm từ nào viết đúng?',opts:['nắng vàng','lắng vàng','nắng vàn','lắng vàn'],a:'nắng vàng',
         clueA:'Nghĩa: ánh nắng màu vàng ấm áp.',clueB:'Chữ đầu bắt đầu bằng "n".',
         why:'"Nắng vàng" viết n; "lắng" như lắng nghe.'},
        {q:'Câu nào viết đúng thứ tự từ?',opts:['Em đi học.','Học em đi.','Đi học em.','Em học đi.'],a:'Em đi học.',
         clueA:'Câu kể về việc em đến trường.',clueB:'Câu đúng bắt đầu bằng chủ ngữ "Em".',
         why:'Câu đúng: "Em đi học." — chủ ngữ đứng trước, rồi đến hành động.'},
        {q:'Câu nào viết đúng thứ tự từ?',opts:['Mẹ nấu cơm ngon.','Cơm mẹ ngon nấu.','Ngon mẹ nấu cơm.','Nấu cơm mẹ ngon.'],a:'Mẹ nấu cơm ngon.',
         clueA:'Câu khen món cơm mẹ nấu.',clueB:'Câu đúng bắt đầu bằng "Mẹ".',
         why:'Câu đúng: "Mẹ nấu cơm ngon." — ai làm gì, kết quả ra sao.'},
        {q:'Từ trái nghĩa với "cao" là?',opts:['thấp','dài','to','rộng'],a:'thấp',
         clueA:'Nghĩ đến chiếc thang và cái ghế nhỏ.',clueB:'Từ đúng có dấu sắc và bắt đầu bằng "th".',
         why:'Trái nghĩa của "cao" là "thấp".'},
        {q:'Từ nào cùng nghĩa với "vui"?',opts:['hớn hở','buồn bã','mệt mỏi','lo lắng'],a:'hớn hở',
         clueA:'Cảm giác khi được điểm mười.',clueB:'Từ đúng bắt đầu bằng "h" và có dấu hỏi.',
         why:'"Hớn hở" cùng nghĩa với vui mừng, phấn khởi.'},
        {q:'Điền từ đúng: "Con mèo ___ sữa."',opts:['uống','ăn','nhai','cắn'],a:'uống',
         clueA:'Sữa là chất lỏng trong bát.',clueB:'Từ đúng bắt đầu bằng nguyên âm "u".',
         why:'Chất lỏng thì "uống": con mèo uống sữa.'},
        {q:'Điền từ đúng: "Bầu trời ___ xanh, không một gợn mây."',opts:['trong','đục','tối','đỏ'],a:'trong',
         clueA:'Ngày đẹp trời, nhìn xa rõ ràng.',clueB:'Từ đúng bắt đầu bằng "tr".',
         why:'"Bầu trời trong xanh" là cụm từ đúng để tả ngày đẹp trời.'}];
      function buildRounds(){ var order=shuffleCoop(CASES); var out=[];
        for(var r=0;r<ROUNDS;r++){ var item=order[r%order.length];
          var opts=shuffleCoop(item.opts);
          out.push({q:item.q,clueA:item.clueA,clueB:item.clueB,why:item.why,
            opts:opts,correct:opts.indexOf(item.a)}); }
        return out; }
      function questionHtml(c){
        // Manh mối bất đối xứng: chủ phòng thấy gợi ý nghĩa,
        // khách thấy gợi ý chữ cái. Chơi một mình thấy cả hai.
        var seeA=!state.coopMode||iAmFirst();
        var seeB=!state.coopMode||!iAmFirst();
        return '<div class="clue-card"><div class="clue-emoji">🔎</div>'+
        '<div class="clue-main">'+esc(c.q)+'</div>'+
        '<div class="clue-sub">'+
        (seeA?'💡 Manh mối nghĩa: '+esc(c.clueA)+'<br>':'')+
        (seeB?'🔤 Manh mối chữ cái: '+esc(c.clueB)+'<br>':'')+
        (state.coopMode?'Đồng đội giữ nửa manh mối còn lại — hãy bàn nhau nhé!':'')+
        '</div></div>'; }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        myVote:-1, partnerVote:-1, evaluated:false, correctCount:0, feedback:'' };
      function render(){
        if(state.screen==='lobby') renderLobby('🔎','Thám Tử Chữ Cái',
          'Mỗi thám tử giữ một nửa manh mối!<br>Ghép gợi ý của cả hai để tìm từ viết đúng.','8 vụ án chữ • 45 giây/vụ');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🔎','Đội thám tử phá đúng {c}/{t} vụ án chữ!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Vụ án đã phá','var(--success)'],
           [ROUNDS-g.correctCount,'Vụ án chưa phá','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.myVote=-1; g.partnerVote=-1; g.evaluated=false;
        g.feedback=''; g.timer=ROUND_TIME; render(); startTimer(); scheduleBot();
        // Nước đi đồng đội đến sớm (vòng sau) đã được đệm: áp ngay.
        var early=state.pendingMoves.filter(function(m){ return m.round===g.round; });
        state.pendingMoves=state.pendingMoves.filter(function(m){ return m.round>g.round; });
        early.forEach(function(m){ applyPartnerVote(m.idx); }); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); evaluate(true); } },250); }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated) return;
          var c=cur(); var idx=Math.random()<0.7?c.correct:(c.correct+1)%c.opts.length;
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
          g.feedback='🎉 Cả đội đúng! '+c.why+' — đội +300 điểm';
        } else if(meOk||partnerOk){
          g.feedback='👍 Một bạn đã đúng! '+c.why;
        } else g.feedback=(timedOut?'⏱️ Hết giờ! ':'💪 Chưa đúng! ')+c.why;
        render(); toast(g.feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3400); }
      onPartnerMove=function(om){ if(om.kind!=='vote') return;
        if(om.round===g.round) applyPartnerVote(om.idx);
        else if(om.round>g.round) state.pendingMoves.push(om); };
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var optsHtml=c.opts.map(function(o,i){
          var cls='option-btn';
          if(g.evaluated&&i===c.correct) cls+=' correct';
          else if(g.evaluated&&i===g.myVote) cls+=' wrong';
          var mark=(g.myVote===i?' 👤 bạn chọn':'')+(g.evaluated&&g.partnerVote===i?' 👥 đồng đội chọn':'');
          return '<button class="'+cls+'" data-idx="'+i+'"'+
            ((g.myVote>=0||g.evaluated)?' disabled':'')+'>'+esc(o)+esc(mark)+'</button>'; }).join('');
        root.innerHTML=headerHtml('🔎','Thám Tử Chữ Cái',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,g.myVote<0,g.myVote>=0?'✅':'🔎')+
        playerCard(state.player2,2,g.partnerVote<0,g.partnerVote>=0?'✅':'🔎')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Vụ án '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">🔎 Manh mối của bạn</div>'+
        questionHtml(c)+
        '<div class="options-grid">'+optsHtml+'</div>'+
        '<div class="status-line">'+esc(state.player1.name)+': '+(g.myVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+
        ' | '+esc(state.player2.name)+': '+(g.partnerVote>=0?'✅ đã chọn':'⏳ đang nghĩ')+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>';
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ handleVote(parseInt(btn.dataset.idx,10)); }; });
        updateScores(); }
      window.__coopTest={state:state,g:g,startGame:startGame,handleVote:handleVote,applyPartnerVote:applyPartnerVote};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/bridge-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Thợ Xây Cầu</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#92400e; --accent2:#0369a1; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    .bridge-wrap { width:100%; max-width:540px; margin-bottom:12px; }
    .bridge-track { display:flex; height:44px; border-radius:12px; overflow:hidden;
      border:3px solid var(--accent); background:repeating-linear-gradient(45deg,#bae6fd 0 10px,#e0f2fe 10px 20px); }
    .beam { height:100%; display:flex; align-items:center; justify-content:center;
      color:#fff; font-weight:900; font-size:.95rem; border-right:2px dashed rgba(255,255,255,.7); }
    .beam.mine { background:linear-gradient(135deg,#60a5fa,#3b82f6); }
    .beam.partner { background:linear-gradient(135deg,#f472b6,#ec4899); }
    .bridge-banks { display:flex; justify-content:space-between; font-size:1.5rem; margin-top:4px; }
    .beam-btns { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .beam-btn { padding:14px 22px; border-radius:16px; background:var(--card);
      border:3px solid var(--accent); font-size:1.05rem; font-weight:900; color:var(--ink);
      box-shadow:0 4px 0 var(--accent); }
    .beam-btn:hover:not(:disabled){ transform:translateY(-2px); }
    .beam-btn:disabled{ opacity:.45; cursor:default; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .bridge-track{height:32px}
      .bridge-wrap{margin-bottom:7px}
      .beam-btn{padding:10px 18px;font-size:.98rem}
      .bridge-banks{font-size:1.15rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=6, ROUND_TIME=90;

      // Dầm dài 2, 3 hoặc 4 mét; đặt vừa khít khe sông mới qua được.
      // Đặt quá dài hoặc để lại khe 1 mét (không dầm nào vừa) thì dầm bị
      // trả lại và mất lượt — phải tính trước!
      var BEAMS=[2,3,4], MAX_MOVES=12;
      var rs={ placed:[], built:0 }; // rs: trạng thái vòng hiện tại (hai máy giống hệt)
      function buildRounds(){ var out=[];
        for(var r=0;r<ROUNDS;r++) out.push({gap:randIntCoop(9,15)});
        return out; }
      function initRoundState(){ rs={ placed:[], built:0 }; }
      function timeoutMsg(){ return '⏱️ Hết giờ! Cầu còn thiếu '+(cur().gap-rs.built)+
        ' mét nữa. Lần sau tính trước độ dài dầm nhé!'; }
      function gameApply(payload,isMine){
        var c=cur(), len=payload.len, remain=c.gap-rs.built;
        if(len>remain){ g.feedback='💦 Dầm '+len+' mét dài hơn khe còn lại '+remain+
          ' mét nên rơi xuống sông! Mất lượt.'; }
        else if(remain-len===1){ g.feedback='⚠️ Đặt dầm '+len+' mét sẽ còn khe 1 mét — '+
          'không dầm nào vừa! Thợ xây trả dầm lại, mất lượt.'; }
        else { rs.placed.push({len:len,mine:isMine}); rs.built+=len;
          addScore(isMine,30);
          if(rs.built===c.gap){ addScore(isMine,150);
            state.player1.score+=50; state.player2.score+=50; updateScores();
            endRound(true,'🎉 Cầu dài đúng '+c.gap+' mét, bắc vừa khít qua sông! '+
              'Đội cộng thêm điểm thưởng hoàn thành.');
            return; }
          g.feedback='🔨 Đặt dầm '+len+' mét. Đã xây '+rs.built+'/'+c.gap+
            ' mét, còn thiếu '+(c.gap-rs.built)+' mét.'; }
        if(g.moveIdx+1>=MAX_MOVES)
          endRound(false,'🧱 Hết lượt đặt dầm! Cầu mới xây được '+rs.built+'/'+c.gap+' mét.'); }
      function gameBotPayload(){ var c=cur(), remain=c.gap-rs.built;
        var good=BEAMS.filter(function(l){ return l<=remain&&remain-l!==1; });
        if(Math.random()<0.75&&good.length)
          return {len:good[Math.floor(Math.random()*good.length)]};
        return {len:BEAMS[Math.floor(Math.random()*BEAMS.length)]}; }
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var beamsHtml=rs.placed.map(function(b){
          return '<div class="beam '+(b.mine?'mine':'partner')+'" style="width:'+
            (b.len/c.gap*100)+'%">'+b.len+'m</div>'; }).join('');
        var btns=BEAMS.map(function(l){
          return '<button class="beam-btn" data-len="'+l+'"'+
            ((myTurn()&&!g.evaluated)?'':' disabled')+'>🪵 Dầm '+l+' mét</button>'; }).join('');
        var html='<div class="clue-card"><div class="clue-main">Khe sông rộng '+c.gap+
          ' mét — đã xây '+rs.built+' mét, còn thiếu '+(c.gap-rs.built)+' mét</div>'+
          '<div class="clue-sub">Chọn dầm 2, 3 hay 4 mét. Đừng để lại khe 1 mét nhé!</div></div>'+
          '<div class="bridge-wrap"><div class="bridge-track">'+beamsHtml+'</div>'+
          '<div class="bridge-banks"><span>🏠</span><span>🌊🌊🌊</span><span>🏫</span></div></div>'+
          '<div class="beam-btns">'+btns+'</div>';
        root.innerHTML=turnChrome('🌉 Bắc cầu qua sông',html);
        document.querySelectorAll('.beam-btn').forEach(function(btn){
          btn.onclick=function(){ doMove({len:parseInt(btn.dataset.len,10)}); }; });
        updateScores(); }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        moveIdx:0, evaluated:false, correctCount:0, feedback:'', graceUsed:false };
      function render(){
        if(state.screen==='lobby') renderLobby('🌉','Thợ Xây Cầu',
          'Hai thợ xây thay phiên đặt dầm!<br>Chọn độ dài dầm để bắc cầu vừa khít qua sông.','6 cây cầu • 90 giây/cầu');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🌉','Đội xây xong {c}/{t} cây cầu!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Cầu đã xây xong','var(--success)'],
           [ROUNDS-g.correctCount,'Cầu chưa xong','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      // Lượt chẵn thuộc chủ phòng, lượt lẻ thuộc khách; một mình thì
      // mình đi lượt chẵn, AI Bot đi lượt lẻ.
      function myTurn(){ if(g.evaluated) return false;
        return ((g.moveIdx%2)===0)===iAmFirst(); }
      function addScore(isMine,pts){ if(isMine) state.player1.score+=pts;
        else state.player2.score+=pts; updateScores(); }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.moveIdx=0; g.evaluated=false; g.feedback='';
        g.graceUsed=false; g.timer=ROUND_TIME; initRoundState(); render();
        startTimer(); scheduleBot(); drainPending(); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0) onTimeout(); },250); }
      function onTimeout(){ if(g.evaluated||state.screen!=='playing') return;
        // Chỉ máy của người đang tới lượt (hoặc chơi một mình) mới phát
        // tín hiệu hết giờ để hai máy kết thúc vòng giống nhau; máy kia
        // chờ thêm 5 giây phòng khi tín hiệu đến chậm.
        if(!state.coopMode||myTurn()||g.graceUsed){
          clearInterval(g.timerInt);
          emitCoopMove({kind:'timeout',round:g.round});
          endRound(false,timeoutMsg());
        } else { g.graceUsed=true; g.timer=5; } }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.evaluated||myTurn()) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated||myTurn()) return;
          var p=gameBotPayload(); if(p) applyMove(p,false); },1400+Math.random()*1600); }
      function doMove(payload){ if(!myTurn()||state.screen!=='playing') return;
        var move={kind:'move',round:g.round,move:g.moveIdx};
        for(var k in payload) move[k]=payload[k];
        emitCoopMove(move);
        applyMove(payload,true); }
      function applyMove(payload,isMine){ if(g.evaluated) return;
        gameApply(payload,isMine);
        if(!g.evaluated){ g.moveIdx++; render(); scheduleBot(); drainPending(); } }
      function drainPending(){ var again=true;
        while(again&&!g.evaluated){ again=false;
          for(var i=0;i<state.pendingMoves.length;i++){ var m=state.pendingMoves[i];
            if(m.round===g.round&&m.move===g.moveIdx){
              state.pendingMoves.splice(i,1); applyMove(m,false); again=true; break; } } } }
      function endRound(success,feedback){ if(g.evaluated) return;
        g.evaluated=true; clearInterval(g.timerInt); clearTimeout(g.aiTimeout);
        if(success) g.correctCount++;
        g.feedback=feedback; render(); toast(feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3200); }
      onPartnerMove=function(om){
        if(om.kind==='timeout'){ if(om.round===g.round&&!g.evaluated){
          clearInterval(g.timerInt); endRound(false,timeoutMsg()); } return; }
        if(om.kind!=='move') return;
        if(om.round===g.round&&om.move===g.moveIdx) applyMove(om,false);
        else if(om.round>g.round||(om.round===g.round&&om.move>g.moveIdx))
          state.pendingMoves.push(om); };
      function turnChrome(badge,stageHtml){
        return headerHtml('🌉','Thợ Xây Cầu',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,myTurn(),myTurn()?'🎯':'⏳')+
        playerCard(state.player2,2,!myTurn()&&!g.evaluated,(!myTurn()&&!g.evaluated)?'🎯':'⏳')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Cây cầu '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">'+badge+'</div>'+stageHtml+
        '<div class="status-line">'+(g.evaluated?'':(myTurn()?'🎯 Lượt của bạn!':
          '⏳ Lượt của '+esc(state.player2.name)+'...'))+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>'; }
      window.__coopTest={state:state,g:g,startGame:startGame,doMove:doMove,
        applyPartnerMove:function(om){ if(onPartnerMove) onPartnerMove(om); },myTurn:myTurn};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/duet-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Nhạc Sĩ Nhí Song Tấu</title>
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    .song-line { display:flex; gap:7px; flex-wrap:wrap; justify-content:center;
      max-width:540px; margin-bottom:14px; }
    .note-chip { padding:9px 13px; border-radius:14px; background:var(--card);
      border:3px solid #e2e8f0; font-weight:900; font-size:1rem; color:var(--dim); }
    .note-chip.done { border-color:var(--success); background:#dcfce7; color:var(--success); }
    .note-chip.now { border-color:var(--gold); background:#fef3c7; color:var(--ink);
      box-shadow:0 0 0 3px #fde68a; transform:scale(1.12); }
    .piano { display:flex; gap:6px; flex-wrap:wrap; justify-content:center; max-width:560px; }
    .key-btn { width:64px; height:104px; border-radius:0 0 12px 12px; background:#fff;
      border:3px solid #cbd5e1; border-top:none; display:flex; flex-direction:column;
      align-items:center; justify-content:flex-end; padding-bottom:10px;
      font-weight:900; color:var(--ink); box-shadow:0 5px 0 #cbd5e1; }
    .key-btn .kletter { font-size:.78rem; color:var(--dim); font-weight:800; }
    .key-btn:hover:not(:disabled){ border-color:var(--accent); }
    .key-btn:disabled{ opacity:.55; cursor:default; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .song-line{gap:5px;margin-bottom:8px}
      .note-chip{padding:6px 10px;font-size:.9rem}
      .key-btn{width:52px;height:72px;padding-bottom:6px}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=6, ROUND_TIME=60;

      // Nốt nhạc: Đô Rê Mi Fa Sol La Si = C D E F G A B.
      var NOTES=[['Đô','C'],['Rê','D'],['Mi','E'],['Fa','F'],['Sol','G'],['La','A'],['Si','B']];
      var SONGS=[
        {name:'Ngôi Sao Nhỏ (Twinkle Twinkle)',seq:[0,0,4,4,5,5,4]},
        {name:'Chú Cừu Nhỏ (Mary Had a Little Lamb)',seq:[2,1,0,1,2,2,2]},
        {name:'Khúc Ca Vui (Ode to Joy)',seq:[2,2,3,4,4,3,2,1]},
        {name:'Chúc Mừng Sinh Nhật',seq:[4,4,5,4,0,6]},
        {name:'Bánh Nóng (Hot Cross Buns)',seq:[2,1,0,2,1,0]},
        {name:'Chèo Thuyền Nhẹ (Lightly Row)',seq:[0,2,4,4,2,4]}];
      var rs={ pos:0 };
      function buildRounds(){ return shuffleCoop(SONGS).slice(0,ROUNDS)
        .map(function(s){ return {name:s.name,seq:s.seq.slice()}; }); }
      function initRoundState(){ rs={ pos:0 }; }
      function timeoutMsg(){ var c=cur();
        return '⏱️ Hết giờ! Bài "'+c.name+'" mới chơi được '+rs.pos+'/'+c.seq.length+
          ' nốt. Đọc nốt tiếp theo thật nhanh nhé!'; }
      function gameApply(payload,isMine){ var c=cur();
        var want=c.seq[rs.pos];
        if(payload.note===want){ rs.pos++; addScore(isMine,40);
          if(rs.pos>=c.seq.length){ addScore(isMine,100);
            state.player1.score+=50; state.player2.score+=50; updateScores();
            endRound(true,'🎉 Chơi xong bài "'+c.name+'"! Hai nhạc sĩ song tấu thật ăn ý.');
            return; }
          g.feedback='🎶 Đúng nốt '+NOTES[want][0]+' ('+NOTES[want][1]+')! '+
            'Nốt tiếp theo là '+NOTES[c.seq[rs.pos]][0]+'.';
        } else {
          g.feedback='🎺 Sai nốt rồi! Cần nốt '+NOTES[want][0]+' ('+NOTES[want][1]+
            '), bạn bấm '+NOTES[payload.note][0]+'. Lượt chuyển cho đồng đội.'; } }
      function gameBotPayload(){ var c=cur(), want=c.seq[rs.pos];
        if(Math.random()<0.8) return {note:want};
        return {note:(want+1+Math.floor(Math.random()*6))%7}; }
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var chips=c.seq.map(function(n,i){
          var cls='note-chip'+(i<rs.pos?' done':(i===rs.pos&&!g.evaluated?' now':''));
          return '<span class="'+cls+'">'+NOTES[n][0]+'</span>'; }).join('');
        var keys=NOTES.map(function(n,i){
          return '<button class="key-btn" data-note="'+i+'"'+
            ((myTurn()&&!g.evaluated)?'':' disabled')+'>'+n[0]+
            '<span class="kletter">'+n[1]+'</span></button>'; }).join('');
        var html='<div class="clue-card"><div class="clue-main">🎼 '+esc(c.name)+'</div>'+
          '<div class="clue-sub">Thay phiên bấm đúng nốt được tô vàng. Sai nốt thì mất lượt!</div></div>'+
          '<div class="song-line">'+chips+'</div>'+
          '<div class="piano">'+keys+'</div>';
        root.innerHTML=turnChrome('🎵 Song tấu cùng nhau',html);
        document.querySelectorAll('.key-btn').forEach(function(btn){
          btn.onclick=function(){ doMove({note:parseInt(btn.dataset.note,10)}); }; });
        updateScores(); }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        moveIdx:0, evaluated:false, correctCount:0, feedback:'', graceUsed:false };
      function render(){
        if(state.screen==='lobby') renderLobby('🎵','Nhạc Sĩ Nhí Song Tấu',
          'Hai nhạc sĩ thay phiên bấm nốt!<br>Đọc dãy nốt nhạc và chơi hết bài hát cùng nhau.','6 bài hát • 60 giây/bài');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🎵','Đội chơi xong {c}/{t} bài hát!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Bài hát đã chơi xong','var(--success)'],
           [ROUNDS-g.correctCount,'Bài chưa xong','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      // Lượt chẵn thuộc chủ phòng, lượt lẻ thuộc khách; một mình thì
      // mình đi lượt chẵn, AI Bot đi lượt lẻ.
      function myTurn(){ if(g.evaluated) return false;
        return ((g.moveIdx%2)===0)===iAmFirst(); }
      function addScore(isMine,pts){ if(isMine) state.player1.score+=pts;
        else state.player2.score+=pts; updateScores(); }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.moveIdx=0; g.evaluated=false; g.feedback='';
        g.graceUsed=false; g.timer=ROUND_TIME; initRoundState(); render();
        startTimer(); scheduleBot(); drainPending(); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0) onTimeout(); },250); }
      function onTimeout(){ if(g.evaluated||state.screen!=='playing') return;
        // Chỉ máy của người đang tới lượt (hoặc chơi một mình) mới phát
        // tín hiệu hết giờ để hai máy kết thúc vòng giống nhau; máy kia
        // chờ thêm 5 giây phòng khi tín hiệu đến chậm.
        if(!state.coopMode||myTurn()||g.graceUsed){
          clearInterval(g.timerInt);
          emitCoopMove({kind:'timeout',round:g.round});
          endRound(false,timeoutMsg());
        } else { g.graceUsed=true; g.timer=5; } }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.evaluated||myTurn()) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated||myTurn()) return;
          var p=gameBotPayload(); if(p) applyMove(p,false); },1400+Math.random()*1600); }
      function doMove(payload){ if(!myTurn()||state.screen!=='playing') return;
        var move={kind:'move',round:g.round,move:g.moveIdx};
        for(var k in payload) move[k]=payload[k];
        emitCoopMove(move);
        applyMove(payload,true); }
      function applyMove(payload,isMine){ if(g.evaluated) return;
        gameApply(payload,isMine);
        if(!g.evaluated){ g.moveIdx++; render(); scheduleBot(); drainPending(); } }
      function drainPending(){ var again=true;
        while(again&&!g.evaluated){ again=false;
          for(var i=0;i<state.pendingMoves.length;i++){ var m=state.pendingMoves[i];
            if(m.round===g.round&&m.move===g.moveIdx){
              state.pendingMoves.splice(i,1); applyMove(m,false); again=true; break; } } } }
      function endRound(success,feedback){ if(g.evaluated) return;
        g.evaluated=true; clearInterval(g.timerInt); clearTimeout(g.aiTimeout);
        if(success) g.correctCount++;
        g.feedback=feedback; render(); toast(feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3200); }
      onPartnerMove=function(om){
        if(om.kind==='timeout'){ if(om.round===g.round&&!g.evaluated){
          clearInterval(g.timerInt); endRound(false,timeoutMsg()); } return; }
        if(om.kind!=='move') return;
        if(om.round===g.round&&om.move===g.moveIdx) applyMove(om,false);
        else if(om.round>g.round||(om.round===g.round&&om.move>g.moveIdx))
          state.pendingMoves.push(om); };
      function turnChrome(badge,stageHtml){
        return headerHtml('🎵','Nhạc Sĩ Nhí Song Tấu',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,myTurn(),myTurn()?'🎯':'⏳')+
        playerCard(state.player2,2,!myTurn()&&!g.evaluated,(!myTurn()&&!g.evaluated)?'🎯':'⏳')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Bài hát '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">'+badge+'</div>'+stageHtml+
        '<div class="status-line">'+(g.evaluated?'':(myTurn()?'🎯 Lượt của bạn!':
          '⏳ Lượt của '+esc(state.player2.name)+'...'))+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>'; }
      window.__coopTest={state:state,g:g,startGame:startGame,doMove:doMove,
        applyPartnerMove:function(om){ if(onPartnerMove) onPartnerMove(om); },myTurn:myTurn};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"coop/robot-coop.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Kỹ Sư Robot</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#0369a1; --accent2:#0891b2; --success:#16a34a; --danger:#dc2626;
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
    .feedback { margin-top:12px; font-size:1rem; font-weight:800; text-align:center; min-height:1.4em; max-width:560px; }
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
    .clue-card { background:var(--card); border:3px solid var(--accent); border-radius:24px;
      padding:18px 22px; text-align:center; max-width:540px; width:100%;
      box-shadow:0 10px 24px rgba(0,0,0,.12); margin-bottom:14px; }
    .clue-emoji { font-size:2.6rem; line-height:1.15; }
    .clue-main { font-size:1.18rem; font-weight:800; line-height:1.5; margin-top:6px; }
    .clue-sub { margin-top:8px; font-size:.95rem; font-weight:700; color:var(--dim); line-height:1.55; }

    .grid-board { display:grid; grid-template-columns:repeat(5,54px); gap:5px;
      margin-bottom:12px; }
    .cell { width:54px; height:54px; border-radius:12px; background:rgba(255,255,255,.85);
      border:2px solid #bae6fd; display:flex; align-items:center; justify-content:center;
      font-size:1.7rem; }
    .cell.target { background:#fef3c7; border-color:var(--gold); }
    .cmd-btns { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; }
    .cmd-btn { width:66px; height:60px; border-radius:16px; background:var(--card);
      border:3px solid var(--accent); font-size:1.5rem; font-weight:900; color:var(--ink);
      box-shadow:0 4px 0 var(--accent); }
    .cmd-btn:hover:not(:disabled){ transform:translateY(-2px); }
    .cmd-btn:disabled{ opacity:.45; cursor:default; }

    @media (max-width:480px){ .big-text{font-size:1.15rem} .player-card{min-width:132px;padding:7px 12px} }

    /* Màn thấp (~550px): nén header/player/stage/lobby theo chiều cao để
       nút chính (BẮT ĐẦU / đáp án) nằm trong khung, không phải cuộn.
       Chỉ áp khi iframe thấp, màn thường giữ nguyên. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .team-score{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .player-bar{padding:6px 8px 0;gap:8px}
      .player-card{min-width:0;padding:4px 11px;gap:7px;border-width:2px}
      .player-card .avatar{width:26px;height:26px;font-size:.8rem}
      .player-card .name{font-size:.8rem}
      .player-card .pts{font-size:.68rem}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .options-grid{gap:8px}
      .option-btn{padding:10px;font-size:.98rem;border-radius:14px}
      .feedback{margin-top:6px;font-size:.92rem}
      .status-line{margin-top:5px;font-size:.84rem}
      .clue-card{padding:10px 14px;border-radius:18px;margin-bottom:8px}
      .clue-emoji{font-size:1.8rem}
      .clue-main{font-size:1rem;margin-top:3px;line-height:1.35}
      .clue-sub{margin-top:4px;font-size:.84rem;line-height:1.4}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:11px;line-height:1.4}
      .lobby-players{gap:16px;margin-bottom:11px}
      .lobby-player .avatar-lg{width:44px;height:44px;font-size:1.1rem;margin-bottom:4px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
    }

    @media (max-height:640px){
      .grid-board{grid-template-columns:repeat(5,42px);gap:4px;margin-bottom:7px}
      .cell{width:42px;height:42px;font-size:1.3rem;border-radius:9px}
      .cmd-btn{width:56px;height:48px;font-size:1.25rem}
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
        if(d.playMode==='multiplayer'||d.opponent||d.sessionId){ state.coopMode=true; state.aiActive=false;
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
        var modeText=(state.coopMode?'Chế độ: Đồng đội 2 người':'Chế độ: Chơi một mình với AI Bot')+' • '+meta;
        // Lobby đã hiện thì CHỈ cập nhật chữ tại chỗ, không thay DOM:
        // init/coop-role/partner-joined đến muộn (handleInit cha bất đồng bộ)
        // mà render lại sẽ thay node nút BẮT ĐẦU giữa mousedown/mouseup,
        // click đầu tiên rơi mất (no-op), phải bấm lần hai mới vào ván.
        if(document.getElementById('btn-start')&&document.querySelector('.lobby')){
          var setT=function(id,v){ var el=document.getElementById(id); if(el) el.textContent=v; };
          setT('p1-avatar-lobby',(state.player1.name||'?')[0]);
          setT('p1-name-lobby',state.player1.name);
          setT('p2-avatar-lobby',(state.player2.name||'?')[0]);
          setT('p2-name',state.player2.name);
          setT('p2-status-lobby',p2Status);
          setT('lobby-mode','🎮 '+modeText);
          return; }
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+icon+'</div>'+
        '<div class="lobby-title">'+title+'</div>'+
        '<div class="lobby-subtitle">'+subtitle+'</div>'+
        '<div class="lobby-players">'+
        '<div class="lobby-player"><div class="avatar-lg" id="p1-avatar-lobby" style="background:linear-gradient(135deg,#60a5fa,#3b82f6);">'+esc((state.player1.name||'?')[0])+'</div>'+
        '<div class="pname" id="p1-name-lobby">'+esc(state.player1.name)+'</div><div class="pstatus">✅ Sẵn sàng</div></div>'+
        '<div class="lobby-player"><div class="avatar-lg" id="p2-avatar-lobby" style="background:linear-gradient(135deg,#f472b6,#ec4899);">'+esc((state.player2.name||'?')[0])+'</div>'+
        '<div class="pname" id="p2-name">'+esc(state.player2.name)+'</div><div class="pstatus" id="p2-status-lobby">'+p2Status+'</div></div></div>'+
        '<div id="lobby-mode" style="font-size:.85rem;color:var(--dim);font-weight:700;margin-bottom:18px;">🎮 '+modeText+'</div>'+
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
          if(om.kind==='coop-role'){ state._isHost=om.isHost;
            if(state.screen==='playing') render(); return; }
          if(om.playerId&&state._userId&&String(om.playerId)===String(state._userId)) return;
          if(om.kind==='partner-joined'){ setPartner(om.playerName||om.name||om.partnerName||''); return; }
          state.coopMode=true; state.aiActive=false;
          if(om.playerName) state.player2.name=om.playerName;
          if(om.kind==='start'){ if(state.screen!=='playing') startGame(true); return; }
          if(onPartnerMove) onPartnerMove(om);
        } });

      var ROUNDS=6, ROUND_TIME=90;

      // Lưới 5x5: robot 🤖 đến ngôi sao ⭐, tránh đá 🪨.
      // Bản đồ sinh bằng coopRandom + kiểm tra có đường đi (BFS) nên
      // hai máy luôn giống hệt và luôn giải được.
      var SIZE=5, MAX_MOVES=24;
      var DIRS={up:[0,-1,'⬆️','lên'],down:[0,1,'⬇️','xuống'],
        left:[-1,0,'⬅️','trái'],right:[1,0,'➡️','phải']};
      var rs={ x:0, y:0 };
      function key(x,y){ return x+','+y; }
      function hasPath(start,target,rocks){
        var seen={}, queue=[start]; seen[key(start[0],start[1])]=1;
        while(queue.length){ var cur2=queue.shift();
          if(cur2[0]===target[0]&&cur2[1]===target[1]) return true;
          for(var d in DIRS){ var nx=cur2[0]+DIRS[d][0], ny=cur2[1]+DIRS[d][1];
            if(nx<0||ny<0||nx>=SIZE||ny>=SIZE) continue;
            if(seen[key(nx,ny)]||rocks[key(nx,ny)]) continue;
            seen[key(nx,ny)]=1; queue.push([nx,ny]); } }
        return false; }
      function buildRounds(){ var out=[];
        for(var r=0;r<ROUNDS;r++){ var map=null, guard=0;
          while(!map&&guard++<200){
            var start=[randIntCoop(0,SIZE-1),randIntCoop(0,SIZE-1)];
            var target=[randIntCoop(0,SIZE-1),randIntCoop(0,SIZE-1)];
            var dist=Math.abs(start[0]-target[0])+Math.abs(start[1]-target[1]);
            if(dist<4) continue;
            var rocks={}, nRock=randIntCoop(3,5), tries=0;
            while(Object.keys(rocks).length<nRock&&tries++<40){
              var rx=randIntCoop(0,SIZE-1), ry=randIntCoop(0,SIZE-1);
              if((rx===start[0]&&ry===start[1])||(rx===target[0]&&ry===target[1])) continue;
              rocks[key(rx,ry)]=1; }
            if(hasPath(start,target,rocks))
              map={start:start,target:target,rocks:Object.keys(rocks)}; }
          out.push(map); }
        return out; }
      function initRoundState(){ var c=cur(); rs={ x:c.start[0], y:c.start[1] }; }
      function timeoutMsg(){ return '⏱️ Hết giờ! Robot chưa tới ngôi sao. '+
        'Hãy lên kế hoạch đường đi trước khi ra lệnh nhé!'; }
      function gameApply(payload,isMine){ var c=cur(), d=DIRS[payload.dir];
        var nx=rs.x+d[0], ny=rs.y+d[1];
        var rocks={}; c.rocks.forEach(function(k){ rocks[k]=1; });
        if(nx<0||ny<0||nx>=SIZE||ny>=SIZE){
          g.feedback='🧱 Robot đụng tường phía '+d[3]+'! Mất lượt, thử hướng khác nhé.';
        } else if(rocks[key(nx,ny)]){
          g.feedback='🪨 Phía '+d[3]+' có đá chắn! Robot không qua được, mất lượt.';
        } else { rs.x=nx; rs.y=ny; addScore(isMine,20);
          if(nx===c.target[0]&&ny===c.target[1]){ addScore(isMine,150);
            state.player1.score+=50; state.player2.score+=50; updateScores();
            endRound(true,'🎉 Robot đã tới ngôi sao! Hai kỹ sư lập trình thật ăn ý.');
            return; }
          var dist=Math.abs(nx-c.target[0])+Math.abs(ny-c.target[1]);
          g.feedback='🤖 Robot đi '+d[3]+'. Còn cách ngôi sao '+dist+' ô nữa.'; }
        if(g.moveIdx+1>=MAX_MOVES)
          endRound(false,'🔋 Robot hết pin sau '+MAX_MOVES+' lệnh! Lần sau đi đường ngắn hơn nhé.'); }
      function gameBotPayload(){ var c=cur();
        var rocks={}; c.rocks.forEach(function(k){ rocks[k]=1; });
        // BFS tìm bước đi ngắn nhất tới đích.
        var prev={}, queue=[[rs.x,rs.y]]; prev[key(rs.x,rs.y)]=null;
        while(queue.length){ var cur2=queue.shift();
          if(cur2[0]===c.target[0]&&cur2[1]===c.target[1]) break;
          for(var d in DIRS){ var nx=cur2[0]+DIRS[d][0], ny=cur2[1]+DIRS[d][1];
            if(nx<0||ny<0||nx>=SIZE||ny>=SIZE) continue;
            if(prev[key(nx,ny)]!==undefined||rocks[key(nx,ny)]) continue;
            prev[key(nx,ny)]={from:key(cur2[0],cur2[1]),dir:d}; queue.push([nx,ny]); } }
        var node=key(c.target[0],c.target[1]), firstDir=null, guard=0;
        while(prev[node]&&guard++<50){ firstDir=prev[node].dir; node=prev[node].from; }
        if(firstDir&&Math.random()<0.85) return {dir:firstDir};
        var dirs=Object.keys(DIRS);
        return {dir:dirs[Math.floor(Math.random()*dirs.length)]}; }
      function renderPlaying(){ var c=cur(); if(!c){ finishGame(g.correctCount,ROUNDS); return; }
        var rocks={}; c.rocks.forEach(function(k){ rocks[k]=1; });
        var cells='';
        for(var y=0;y<SIZE;y++) for(var x=0;x<SIZE;x++){
          var content='', cls='cell';
          if(x===rs.x&&y===rs.y) content='🤖';
          else if(x===c.target[0]&&y===c.target[1]){ content='⭐'; cls+=' target'; }
          else if(rocks[key(x,y)]) content='🪨';
          cells+='<div class="'+cls+'">'+content+'</div>'; }
        var btns=Object.keys(DIRS).map(function(d){
          return '<button class="cmd-btn" data-dir="'+d+'" title="Đi '+DIRS[d][3]+'"'+
            ((myTurn()&&!g.evaluated)?'':' disabled')+'>'+DIRS[d][2]+'</button>'; }).join('');
        var html='<div class="grid-board">'+cells+'</div>'+
          '<div class="cmd-btns">'+btns+'</div>';
        root.innerHTML=turnChrome('🤖 Ra lệnh cho robot',html);
        document.querySelectorAll('.cmd-btn').forEach(function(btn){
          btn.onclick=function(){ doMove({dir:btn.dataset.dir}); }; });
        updateScores(); }

      var g={ round:0, rounds:[], timer:ROUND_TIME, timerInt:null, aiTimeout:null,
        moveIdx:0, evaluated:false, correctCount:0, feedback:'', graceUsed:false };
      function render(){
        if(state.screen==='lobby') renderLobby('🤖','Kỹ Sư Robot',
          'Hai kỹ sư thay phiên ra lệnh!<br>Điều khiển robot tránh đá, đến đích ngôi sao.','6 bản đồ • 90 giây/bản đồ');
        else if(state.screen==='playing') renderPlaying();
        else renderResult('🤖','Đội đưa robot về đích {c}/{t} bản đồ!'.replace('{c}',g.correctCount).replace('{t}',ROUNDS),
          [[state.teamScore,'Điểm đội','var(--gold)'],[g.correctCount,'Bản đồ đã về đích','var(--success)'],
           [ROUNDS-g.correctCount,'Bản đồ chưa xong','var(--danger)'],
           [Math.floor(state.teamScore/10),'Xu nhận được','var(--accent)']]);
      }
      function cur(){ return g.rounds[g.round]||null; }
      // Lượt chẵn thuộc chủ phòng, lượt lẻ thuộc khách; một mình thì
      // mình đi lượt chẵn, AI Bot đi lượt lẻ.
      function myTurn(){ if(g.evaluated) return false;
        return ((g.moveIdx%2)===0)===iAmFirst(); }
      function addScore(isMine,pts){ if(isMine) state.player1.score+=pts;
        else state.player2.score+=pts; updateScores(); }
      function startGame(remote){ if(state.screen==='playing') return;
        _remoteStart=!!remote; emitCoopStart();
        g.rounds=buildRounds(); g.round=0; g.correctCount=0;
        state.player1.score=0; state.player2.score=0; state.gameOver=false;
        state.pendingMoves=[];
        state.screen='playing'; startRound(); }
      function startRound(){ g.moveIdx=0; g.evaluated=false; g.feedback='';
        g.graceUsed=false; g.timer=ROUND_TIME; initRoundState(); render();
        startTimer(); scheduleBot(); drainPending(); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0) onTimeout(); },250); }
      function onTimeout(){ if(g.evaluated||state.screen!=='playing') return;
        // Chỉ máy của người đang tới lượt (hoặc chơi một mình) mới phát
        // tín hiệu hết giờ để hai máy kết thúc vòng giống nhau; máy kia
        // chờ thêm 5 giây phòng khi tín hiệu đến chậm.
        if(!state.coopMode||myTurn()||g.graceUsed){
          clearInterval(g.timerInt);
          emitCoopMove({kind:'timeout',round:g.round});
          endRound(false,timeoutMsg());
        } else { g.graceUsed=true; g.timer=5; } }
      function scheduleBot(){ clearTimeout(g.aiTimeout);
        if(state.coopMode||!state.aiActive||g.evaluated||myTurn()) return;
        g.aiTimeout=setTimeout(function(){ if(state.screen!=='playing'||g.evaluated||myTurn()) return;
          var p=gameBotPayload(); if(p) applyMove(p,false); },1400+Math.random()*1600); }
      function doMove(payload){ if(!myTurn()||state.screen!=='playing') return;
        var move={kind:'move',round:g.round,move:g.moveIdx};
        for(var k in payload) move[k]=payload[k];
        emitCoopMove(move);
        applyMove(payload,true); }
      function applyMove(payload,isMine){ if(g.evaluated) return;
        gameApply(payload,isMine);
        if(!g.evaluated){ g.moveIdx++; render(); scheduleBot(); drainPending(); } }
      function drainPending(){ var again=true;
        while(again&&!g.evaluated){ again=false;
          for(var i=0;i<state.pendingMoves.length;i++){ var m=state.pendingMoves[i];
            if(m.round===g.round&&m.move===g.moveIdx){
              state.pendingMoves.splice(i,1); applyMove(m,false); again=true; break; } } } }
      function endRound(success,feedback){ if(g.evaluated) return;
        g.evaluated=true; clearInterval(g.timerInt); clearTimeout(g.aiTimeout);
        if(success) g.correctCount++;
        g.feedback=feedback; render(); toast(feedback);
        setTimeout(function(){ g.round++;
          if(g.round>=ROUNDS) finishGame(g.correctCount,ROUNDS); else startRound(); },3200); }
      onPartnerMove=function(om){
        if(om.kind==='timeout'){ if(om.round===g.round&&!g.evaluated){
          clearInterval(g.timerInt); endRound(false,timeoutMsg()); } return; }
        if(om.kind!=='move') return;
        if(om.round===g.round&&om.move===g.moveIdx) applyMove(om,false);
        else if(om.round>g.round||(om.round===g.round&&om.move>g.moveIdx))
          state.pendingMoves.push(om); };
      function turnChrome(badge,stageHtml){
        return headerHtml('🤖','Kỹ Sư Robot',Math.ceil(g.timer)+'s')+
        '<div class="player-bar">'+playerCard(state.player1,1,myTurn(),myTurn()?'🎯':'⏳')+
        playerCard(state.player2,2,!myTurn()&&!g.evaluated,(!myTurn()&&!g.evaluated)?'🎯':'⏳')+'</div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/ROUNDS*100)+'%"></div></div>'+
        '<div class="label">Bản đồ '+(g.round+1)+'/'+ROUNDS+'</div></div>'+
        '<div class="stage"><div class="badge">'+badge+'</div>'+stageHtml+
        '<div class="status-line">'+(g.evaluated?'':(myTurn()?'🎯 Lượt của bạn!':
          '⏳ Lượt của '+esc(state.player2.name)+'...'))+'</div>'+
        '<div class="feedback">'+esc(g.feedback)+'</div></div>'; }
      window.__coopTest={state:state,g:g,startGame:startGame,doMove:doMove,
        applyPartnerMove:function(om){ if(onPartnerMove) onPartnerMove(om); },myTurn:myTurn};

      render();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`};function d(e){return e?.fileName&&u[e.fileName]||null}var f={"learning/river-mountain.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Sông Núi Việt Nam</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#0284c7; --accent2:#16a34a; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .vn-map { display:flex; flex-direction:column; gap:6px; width:100%; max-width:420px; }
    .region-btn { padding:14px; border-radius:16px; border:3px solid #e2e8f0; background:#fff;
      font-size:1.05rem; font-weight:900; text-align:center; box-shadow:0 4px 0 #e2e8f0; transition:all .15s; }
    .region-btn:hover:not(:disabled){ transform:translateY(-2px); }
    .region-btn small{ display:block; font-size:.75rem; color:var(--dim); font-weight:700; margin-top:2px; }
    .region-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .region-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); animation:wiggle .3s; }
    .place-card { background:linear-gradient(135deg,#0c4a6e,#0369a1); color:#fff; border-radius:22px;
      padding:16px 22px; text-align:center; max-width:480px; width:100%; margin-bottom:14px;
      box-shadow:0 10px 24px rgba(2,132,199,.35); }
    .place-card .place-name{ font-size:1.55rem; font-weight:900; }
    .place-card .place-clue{ font-size:.92rem; font-weight:700; color:#bae6fd; margin-top:5px; line-height:1.5; }
    @media (max-height:640px){ .place-card{padding:10px 16px;margin-bottom:9px}
      .place-card .place-name{font-size:1.2rem} .region-btn{padding:9px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🏞️',title:'Sông Núi Việt Nam',subtitle:'Việt Nam có những dòng sông và ngọn núi nổi tiếng khắp ba miền!<br>Đọc tên sông/núi rồi chạm vào đúng vùng trên bản đồ nhé.',meta:'10 câu • 30 giây/câu',subject:'Địa lý'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      var PLACES=[
        {name:'Sông Hồng',icon:'🌊',region:0,clue:'Dòng sông mang phù sa bồi đắp đồng bằng lớn ở phía Bắc.',
         explain:'Sông Hồng chảy qua miền <b>Bắc</b>, bồi đắp đồng bằng sông Hồng và chảy qua Hà Nội.'},
        {name:'Sông Cửu Long',icon:'🌊',region:2,clue:'Dòng sông chia thành nhiều nhánh đổ ra biển ở phía Nam.',
         explain:'Sông Cửu Long ở miền <b>Nam</b>, là phần cuối của sông Mê Kông, bồi đắp đồng bằng sông Cửu Long.'},
        {name:'Sông Hương',icon:'🌊',region:1,clue:'Dòng sông thơ mộng chảy qua cố đô Huế.',
         explain:'Sông Hương chảy qua thành phố Huế ở miền <b>Trung</b>.'},
        {name:'Sông Đà',icon:'🌊',region:0,clue:'Dòng sông ở vùng núi Tây Bắc, có nhà máy thủy điện Hòa Bình.',
         explain:'Sông Đà chảy qua vùng Tây Bắc của miền <b>Bắc</b>, nơi có thủy điện Hòa Bình và Sơn La.'},
        {name:'Sông Đồng Nai',icon:'🌊',region:2,clue:'Dòng sông lớn chảy qua vùng Đông Nam Bộ.',
         explain:'Sông Đồng Nai chảy qua miền <b>Nam</b> (vùng Đông Nam Bộ) rồi đổ ra biển.'},
        {name:'Sông Gianh',icon:'🌊',region:1,clue:'Dòng sông ở Quảng Bình, từng là ranh giới Đàng Trong – Đàng Ngoài.',
         explain:'Sông Gianh ở tỉnh Quảng Bình, thuộc miền <b>Trung</b>.'},
        {name:'Đỉnh Fansipan',icon:'⛰️',region:0,clue:'Ngọn núi cao nhất Việt Nam, ở Lào Cai.',
         explain:'Fansipan ở Lào Cai, miền <b>Bắc</b>, cao 3.143 m — được gọi là nóc nhà Đông Dương.'},
        {name:'Núi Bạch Mã',icon:'⛰️',region:1,clue:'Ngọn núi gần Huế, có vườn quốc gia cùng tên.',
         explain:'Núi Bạch Mã nằm ở miền <b>Trung</b>, gần thành phố Huế.'},
        {name:'Núi Bà Đen',icon:'⛰️',region:2,clue:'Ngọn núi cao nhất miền Nam, ở Tây Ninh.',
         explain:'Núi Bà Đen ở Tây Ninh, miền <b>Nam</b>, là ngọn núi cao nhất khu vực phía Nam.'},
        {name:'Dãy Trường Sơn',icon:'🏔️',region:1,clue:'Dãy núi dài chạy dọc theo miền Trung đất nước.',
         explain:'Dãy Trường Sơn chạy dọc miền <b>Trung</b>, là xương sống của đất nước.'},
        {name:'Sông Thái Bình',icon:'🌊',region:0,clue:'Dòng sông chảy qua Hải Dương, Hải Phòng ở phía Bắc.',
         explain:'Sông Thái Bình ở miền <b>Bắc</b>, chảy qua Hải Dương và Hải Phòng.'},
        {name:'Sông Tiền',icon:'🌊',region:2,clue:'Một nhánh lớn của sông Cửu Long ở miền Tây.',
         explain:'Sông Tiền là một nhánh của sông Cửu Long ở miền <b>Nam</b>.'}];
      var REGIONS=[
        {name:'🧭 Miền Bắc',sub:'Hà Nội • Lào Cai • Hải Phòng'},
        {name:'🧭 Miền Trung',sub:'Huế • Quảng Bình • Đà Nẵng'},
        {name:'🧭 Miền Nam',sub:'TP. Hồ Chí Minh • Tây Ninh • Cần Thơ'}];
      function buildRounds(){ return shuffle(PLACES).slice(0,10); }
      function renderStage(c){
        return '<div class="badge">🗺️ Địa lý Việt Nam</div>'+
        '<div class="place-card"><div class="place-name">'+c.icon+' '+esc(c.name)+'</div>'+
        '<div class="place-clue">'+esc(c.clue)+'</div></div>'+
        '<div class="big-text">'+esc(c.name)+' nằm ở miền nào?</div>'+
        '<div class="vn-map">'+REGIONS.map(function(r,i){
          return '<button class="region-btn" data-i="'+i+'">'+r.name+'<small>'+r.sub+'</small></button>';
        }).join('')+'</div>'; }
      function bindStage(c){
        document.querySelectorAll('.region-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.region-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.region) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.region,c.explain); }; }); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/young-heroes.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Anh Hùng Nhí Lịch Sử</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#b45309; --accent2:#dc2626; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .hero-cards { display:flex; flex-direction:column; gap:10px; width:100%; max-width:500px; }
    .hero-card { display:flex; align-items:center; gap:12px; padding:13px 16px; border-radius:18px;
      background:#fff; border:3px solid #e2e8f0; text-align:left; box-shadow:0 4px 0 #e2e8f0; transition:all .15s; }
    .hero-card:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .hero-card .h-icon{ font-size:1.7rem; }
    .hero-card .h-name{ font-size:1.05rem; font-weight:900; }
    .hero-card .h-desc{ font-size:.82rem; color:var(--dim); font-weight:700; line-height:1.4; }
    .hero-card .h-order{ margin-left:auto; width:34px; height:34px; border-radius:50%; flex-shrink:0;
      border:3px dashed #cbd5e1; display:flex; align-items:center; justify-content:center;
      font-weight:900; color:var(--dim); }
    .hero-card.picked{ border-color:var(--success); background:#f0fdf4; }
    .hero-card.picked .h-order{ border-style:solid; border-color:var(--success); background:var(--success); color:#fff; }
    .hero-card.shake{ animation:wiggle .3s; border-color:var(--danger); }
    @media (max-height:640px){ .hero-card{padding:9px 13px} .hero-cards{gap:7px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🦸',title:'Anh Hùng Nhí Lịch Sử',subtitle:'Các anh hùng Việt Nam sống ở những thời kỳ khác nhau!<br>Chạm vào thẻ theo thứ tự từ <b>xưa nhất đến gần nhất</b> nhé.',meta:'8 vòng • 45 giây/vòng',subject:'Lịch sử'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=45;
      // Mỗi vòng: 3 thẻ, chạm theo thứ tự thời gian tăng dần.
      var SETS=[
        {cards:[
          {name:'Hai Bà Trưng',icon:'🐘',year:40,label:'Năm 40',desc:'Khởi nghĩa chống quân Đông Hán, xưng vương ở Mê Linh'},
          {name:'Bà Triệu',icon:'⚔️',year:248,label:'Năm 248',desc:'Khởi nghĩa chống quân Đông Ngô ở Thanh Hóa'},
          {name:'Ngô Quyền',icon:'🛶',year:938,label:'Năm 938',desc:'Đánh thắng quân Nam Hán trên sông Bạch Đằng'}],
         explain:'Hai Bà Trưng (năm 40) → Bà Triệu (248) → Ngô Quyền (938). Ngô Quyền thắng trận Bạch Đằng, mở ra thời kỳ độc lập lâu dài.'},
        {cards:[
          {name:'Lý Thường Kiệt',icon:'📜',year:1077,label:'Năm 1077',desc:'Đánh thắng quân Tống bên sông Như Nguyệt, bài thơ Nam quốc sơn hà'},
          {name:'Trần Hưng Đạo',icon:'🌊',year:1288,label:'Năm 1288',desc:'Ba lần đánh thắng quân Nguyên – Mông, trận Bạch Đằng 1288'},
          {name:'Lê Lợi',icon:'🗡️',year:1427,label:'Năm 1427',desc:'Khởi nghĩa Lam Sơn thắng quân Minh, lập nhà Lê'}],
         explain:'Lý Thường Kiệt (1077) → Trần Hưng Đạo (1288) → Lê Lợi (1427).'},
        {cards:[
          {name:'Ngô Quyền',icon:'🛶',year:938,label:'Năm 938',desc:'Trận Bạch Đằng đánh thắng quân Nam Hán'},
          {name:'Đinh Bộ Lĩnh',icon:'👑',year:968,label:'Năm 968',desc:'Dẹp loạn 12 sứ quân, lên ngôi hoàng đế, đặt tên nước Đại Cồ Việt'},
          {name:'Lý Thái Tổ',icon:'🏯',year:1010,label:'Năm 1010',desc:'Dời đô về Thăng Long (Hà Nội ngày nay)'}],
         explain:'Ngô Quyền (938) → Đinh Bộ Lĩnh (968) → Lý Thái Tổ dời đô về Thăng Long (1010).'},
        {cards:[
          {name:'Quang Trung',icon:'🐎',year:1789,label:'Năm 1789',desc:'Đại phá quân Thanh trong trận Ngọc Hồi – Đống Đa'},
          {name:'Kim Đồng',icon:'📬',year:1943,label:'Năm 1943',desc:'Đội viên nhỏ tuổi dũng cảm hy sinh khi làm liên lạc'},
          {name:'Võ Thị Sáu',icon:'🌺',year:1952,label:'Năm 1952',desc:'Nữ anh hùng trẻ tuổi hy sinh ở Côn Đảo'}],
         explain:'Quang Trung (1789) → Kim Đồng (1943) → Võ Thị Sáu (1952).'},
        {cards:[
          {name:'Trần Hưng Đạo',icon:'🌊',year:1288,label:'Năm 1288',desc:'Chiến thắng Bạch Đằng trước quân Nguyên – Mông'},
          {name:'Lê Lợi',icon:'🗡️',year:1427,label:'Năm 1427',desc:'Khởi nghĩa Lam Sơn thắng lợi'},
          {name:'Nguyễn Trãi',icon:'✍️',year:1428,label:'Năm 1428',desc:'Viết Bình Ngô đại cáo sau khi thắng quân Minh'}],
         explain:'Trần Hưng Đạo (1288) → Lê Lợi thắng quân Minh (1427) → Nguyễn Trãi viết Bình Ngô đại cáo (1428).'},
        {cards:[
          {name:'Hai Bà Trưng',icon:'🐘',year:40,label:'Năm 40',desc:'Hai chị em Trưng Trắc, Trưng Nhị khởi nghĩa'},
          {name:'Lý Thái Tổ',icon:'🏯',year:1010,label:'Năm 1010',desc:'Dời đô về Thăng Long'},
          {name:'Quang Trung',icon:'🐎',year:1789,label:'Năm 1789',desc:'Đại phá quân Thanh dịp Tết Kỷ Dậu'}],
         explain:'Hai Bà Trưng (năm 40) → Lý Thái Tổ (1010) → Quang Trung (1789).'},
        {cards:[
          {name:'Kim Đồng',icon:'📬',year:1943,label:'Năm 1943',desc:'Anh hùng nhỏ tuổi của Đội Thiếu niên Tiền phong'},
          {name:'Võ Thị Sáu',icon:'🌺',year:1952,label:'Năm 1952',desc:'Hy sinh ở Côn Đảo khi mới 19 tuổi'},
          {name:'Nguyễn Văn Trỗi',icon:'🔥',year:1964,label:'Năm 1964',desc:'Anh hùng trẻ tuổi hy sinh ở Sài Gòn'}],
         explain:'Kim Đồng (1943) → Võ Thị Sáu (1952) → Nguyễn Văn Trỗi (1964).'},
        {cards:[
          {name:'Bà Triệu',icon:'⚔️',year:248,label:'Năm 248',desc:'Nữ tướng cưỡi voi đánh giặc Đông Ngô'},
          {name:'Lý Thường Kiệt',icon:'📜',year:1077,label:'Năm 1077',desc:'Phòng tuyến sông Như Nguyệt chống quân Tống'},
          {name:'Đinh Bộ Lĩnh',icon:'👑',year:968,label:'Năm 968',desc:'Thống nhất đất nước, lập nhà Đinh'}],
         explain:'Bà Triệu (248) → Đinh Bộ Lĩnh (968) → Lý Thường Kiệt (1077).'}];
      var pickState={next:0,mistakes:0};
      function buildRounds(){ return shuffle(SETS).map(function(s){
        return {cards:shuffle(s.cards),explain:s.explain,
          order:s.cards.slice().sort(function(a,b){return a.year-b.year;}).map(function(x){return x.name;})}; }); }
      function onRoundStart(){ pickState={next:0,mistakes:0}; }
      function renderStage(c){
        return '<div class="badge">⏳ Dòng thời gian lịch sử</div>'+
        '<div class="big-text">Chạm theo thứ tự: xưa nhất → gần nhất</div>'+
        '<div class="hero-cards">'+c.cards.map(function(h,i){
          return '<button class="hero-card" data-i="'+i+'"><span class="h-icon">'+h.icon+'</span>'+
          '<span><span class="h-name">'+esc(h.name)+'</span><br><span class="h-desc">'+esc(h.desc)+'</span></span>'+
          '<span class="h-order" id="ord-'+i+'">?</span></button>'; }).join('')+'</div>'; }
      function bindStage(c){
        document.querySelectorAll('.hero-card').forEach(function(btn){
          btn.onclick=function(){ if(g.answered||btn.disabled) return;
            var h=c.cards[parseInt(btn.dataset.i,10)];
            if(h.name===c.order[pickState.next]){
              pickState.next++; btn.disabled=true; btn.classList.add('picked');
              document.getElementById('ord-'+btn.dataset.i).textContent=pickState.next;
              if(pickState.next>=3){
                var pts=pickState.mistakes===0?100:(pickState.mistakes===1?70:40);
                answer(true,c.explain+' Bạn sắp xếp đúng thứ tự: <b>'+c.order.join(' → ')+'</b>.',pts); }
            } else {
              pickState.mistakes++;
              btn.classList.add('shake');
              setTimeout(function(){ btn.classList.remove('shake'); },350);
              toast('Chưa đúng thứ tự, thử thẻ khác nhé! 💪');
              if(pickState.mistakes>=3)
                answer(false,'Thứ tự đúng là: <b>'+c.order.join(' → ')+'</b>. '+c.explain,0);
            } }; }); }
      function handleTimeout(c){
        answer(false,'⏱️ Hết giờ! Thứ tự đúng là: <b>'+c.order.join(' → ')+'</b>. '+c.explain,0); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/body-explorer.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Khám Phá Cơ Thể Người</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#db2777; --accent2:#7c3aed; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .body-wrap { background:#fff; border:3px solid #e2e8f0; border-radius:24px; padding:8px 18px;
      box-shadow:0 6px 0 #e2e8f0; }
    .zone { cursor:pointer; }
    .zone circle { fill:rgba(219,39,119,.10); stroke:rgba(219,39,119,.45); stroke-width:2; stroke-dasharray:4 3; }
    .zone:hover circle { fill:rgba(219,39,119,.28); }
    .zone text { font-size:19px; text-anchor:middle; dominant-baseline:central; pointer-events:none; }
    .zone.right circle { fill:#bbf7d0; stroke:var(--success); stroke-dasharray:none; }
    .zone.wrong circle { fill:#fecaca; stroke:var(--danger); stroke-dasharray:none; }
    @media (max-height:640px){ .body-wrap svg{ height:212px; } }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🧠',title:'Khám Phá Cơ Thể Người',subtitle:'Cơ thể chúng mình thật kỳ diệu!<br>Nghe yêu cầu rồi chạm đúng bộ phận trên hình nhé.',meta:'10 câu • 30 giây/câu',subject:'Khoa học'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      // Tọa độ vùng chạm trên hình SVG 220x340.
      var PARTS=[
        {id:'brain',name:'bộ não',icon:'🧠',x:110,y:38,r:24,
         explain:'<b>Bộ não</b> nằm trong hộp sọ, giúp chúng ta suy nghĩ, ghi nhớ và điều khiển cơ thể.'},
        {id:'eye',name:'mắt',icon:'👁️',x:88,y:72,r:15,
         explain:'<b>Mắt</b> giúp chúng ta nhìn thấy mọi vật xung quanh.'},
        {id:'ear',name:'tai',icon:'👂',x:146,y:72,r:15,
         explain:'<b>Tai</b> giúp chúng ta nghe âm thanh và giữ thăng bằng.'},
        {id:'nose',name:'mũi',icon:'👃',x:110,y:88,r:14,
         explain:'<b>Mũi</b> giúp chúng ta ngửi mùi và hít thở không khí.'},
        {id:'mouth',name:'miệng',icon:'👄',x:110,y:106,r:14,
         explain:'<b>Miệng</b> giúp chúng ta ăn, uống và nói chuyện.'},
        {id:'heart',name:'trái tim',icon:'❤️',x:92,y:150,r:19,
         explain:'<b>Trái tim</b> bơm máu đi khắp cơ thể, đập khoảng 100 nghìn lần mỗi ngày!'},
        {id:'lungs',name:'phổi',icon:'🫁',x:132,y:150,r:19,
         explain:'<b>Phổi</b> giúp chúng ta hít vào khí ô-xi và thở ra khí các-bô-níc.'},
        {id:'stomach',name:'dạ dày',icon:'🍽️',x:110,y:192,r:19,
         explain:'<b>Dạ dày</b> nghiền và tiêu hóa thức ăn chúng ta ăn vào.'},
        {id:'hand',name:'bàn tay',icon:'✋',x:38,y:205,r:18,
         explain:'<b>Bàn tay</b> có 5 ngón, giúp chúng ta cầm nắm và viết chữ.'},
        {id:'foot',name:'bàn chân',icon:'🦶',x:82,y:322,r:17,
         explain:'<b>Bàn chân</b> nâng đỡ cơ thể và giúp chúng ta đi, chạy, nhảy.'},
        {id:'bone',name:'xương chân',icon:'🦴',x:140,y:268,r:17,
         explain:'<b>Xương</b> là bộ khung cứng nâng đỡ cơ thể. Người lớn có 206 chiếc xương!'}];
      function buildRounds(){ return shuffle(PARTS).slice(0,10); }
      function bodySvg(){
        var zones=PARTS.map(function(p){
          return '<g class="zone" data-id="'+p.id+'"><circle cx="'+p.x+'" cy="'+p.y+'" r="'+p.r+'"/>'+
          '<text x="'+p.x+'" y="'+(p.y+1)+'">'+p.icon+'</text></g>'; }).join('');
        return '<svg viewBox="0 0 220 340" width="220" height="340" role="img" aria-label="Hình cơ thể người">'+
        '<circle cx="110" cy="72" r="46" fill="#fde68a" stroke="#f59e0b" stroke-width="3"/>'+
        '<path d="M70 128 Q110 112 150 128 L156 215 Q110 232 64 215 Z" fill="#bfdbfe" stroke="#3b82f6" stroke-width="3"/>'+
        '<path d="M66 138 L40 200" stroke="#f59e0b" stroke-width="15" stroke-linecap="round"/>'+
        '<path d="M154 138 L180 200" stroke="#f59e0b" stroke-width="15" stroke-linecap="round"/>'+
        '<path d="M88 222 L82 312" stroke="#6366f1" stroke-width="19" stroke-linecap="round"/>'+
        '<path d="M132 222 L138 312" stroke="#6366f1" stroke-width="19" stroke-linecap="round"/>'+
        zones+'</svg>'; }
      function renderStage(c){
        return '<div class="badge">🔬 Khoa học — Cơ thể người</div>'+
        '<div class="big-text">Chạm vào <b>'+esc(c.name)+'</b> '+c.icon+'</div>'+
        '<div class="body-wrap">'+bodySvg()+'</div>'; }
      function bindStage(c){
        document.querySelectorAll('.zone').forEach(function(z){
          z.addEventListener('click',function(){ if(g.answered) return;
            var ok=z.dataset.id===c.id;
            document.querySelectorAll('.zone').forEach(function(zz){
              if(zz.dataset.id===c.id) zz.classList.add('right'); });
            if(!ok) z.classList.add('wrong');
            answer(ok,c.explain); }); }); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/music-notes.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Nốt Nhạc Vui</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#7c3aed; --accent2:#db2777; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .staff-wrap { background:#fff; border:3px solid #e2e8f0; border-radius:20px; padding:10px 16px;
      margin-bottom:14px; box-shadow:0 5px 0 #e2e8f0; }
    .piano { display:flex; gap:4px; width:100%; max-width:520px; }
    .key { flex:1; height:128px; border-radius:0 0 12px 12px; background:#fff; border:3px solid #cbd5e1;
      display:flex; flex-direction:column; align-items:center; justify-content:flex-end; padding-bottom:10px;
      font-weight:900; font-size:.95rem; color:var(--ink); box-shadow:0 5px 0 #cbd5e1; transition:all .12s; }
    .key small{ font-size:.68rem; color:var(--dim); font-weight:800; }
    .key:active{ transform:translateY(3px); }
    .key.correct{ background:#dcfce7; border-color:var(--success); color:var(--success); }
    .key.wrong{ background:#fee2e2; border-color:var(--danger); color:var(--danger); animation:wiggle .3s; }
    @media (max-height:640px){ .key{height:80px} .staff-wrap{margin-bottom:9px;padding:6px 12px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🎵',title:'Nốt Nhạc Vui',subtitle:'Bảy nốt nhạc Đồ – Rê – Mi – Fa – Sol – La – Si thật vui!<br>Nhìn khuông nhạc hoặc nghe tiếng đàn rồi chạm đúng phím nhé.',meta:'10 câu • 30 giây/câu',subject:'Âm nhạc'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      // step: vị trí trên khuông (0 = dòng kẻ dưới cùng = Mi). Đồ nằm dưới khuông có dòng kẻ phụ.
      var NOTES=[
        {name:'Đồ',letter:'C',freq:261.63,step:-2},
        {name:'Rê',letter:'D',freq:293.66,step:-1},
        {name:'Mi',letter:'E',freq:329.63,step:0},
        {name:'Fa',letter:'F',freq:349.23,step:1},
        {name:'Sol',letter:'G',freq:392.00,step:2},
        {name:'La',letter:'A',freq:440.00,step:3},
        {name:'Si',letter:'B',freq:493.88,step:4}];
      var audioCtx=null;
      function playTone(freq){
        try{
          if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
          if(audioCtx.state==='suspended') audioCtx.resume();
          var osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
          osc.type='sine'; osc.frequency.value=freq;
          gain.gain.setValueAtTime(0.0001,audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.35,audioCtx.currentTime+0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+0.9);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(); osc.stop(audioCtx.currentTime+0.95);
        }catch(e){} }
      function buildRounds(){
        var rounds=[];
        for(var i=0;i<10;i++){
          var note=NOTES[Math.floor(Math.random()*NOTES.length)];
          rounds.push({note:note,mode:(i%2===0)?'staff':'listen',
            explain:'Đó là nốt <b>'+note.name+'</b> ('+note.letter+'). Thứ tự 7 nốt: Đồ – Rê – Mi – Fa – Sol – La – Si.'});
        }
        return rounds; }
      function staffSvg(note){
        // 5 dòng kẻ, khoảng cách 14px; dòng dưới cùng y=84 (Mi), mỗi bước lên 7px.
        var lines='';
        for(var i=0;i<5;i++){ var y=84-i*14;
          lines+='<line x1="16" y1="'+y+'" x2="244" y2="'+y+'" stroke="#334155" stroke-width="2"/>'; }
        var ny=84-note.step*7;
        var ledger='';
        if(note.step===-2) ledger='<line x1="112" y1="'+ny+'" x2="148" y2="'+ny+'" stroke="#334155" stroke-width="2"/>';
        return '<svg viewBox="0 0 260 118" width="260" height="118">'+lines+ledger+
        '<text x="22" y="92" font-size="52">𝄞</text>'+
        '<ellipse cx="160" cy="'+ny+'" rx="13" ry="9" fill="#7c3aed" transform="rotate(-18 160 '+ny+')"/>'+
        '<line x1="172" y1="'+ny+'" x2="172" y2="'+(ny-42)+'" stroke="#7c3aed" stroke-width="3"/></svg>'; }
      function renderStage(c){
        var top = c.mode==='staff'
          ? '<div class="big-text">Nốt nhạc trên khuông là nốt gì?</div><div class="staff-wrap">'+staffSvg(c.note)+'</div>'
          : '<div class="big-text">Nghe tiếng đàn, đó là nốt gì?</div>'+
            '<button class="action-btn" id="btn-listen" style="margin-bottom:14px">🔊 Nghe lại tiếng đàn</button>';
        return '<div class="badge">🎼 Âm nhạc — 7 nốt nhạc</div>'+top+
        '<div class="piano">'+NOTES.map(function(n,i){
          return '<button class="key" data-i="'+i+'">'+n.name+'<small>'+n.letter+'</small></button>';
        }).join('')+'</div>'+
        '<div class="sub-text" style="margin-top:10px">Chạm phím đàn để trả lời — mỗi phím phát ra tiếng của nốt đó 🎹</div>'; }
      function afterRender(c){ if(c.mode==='listen') playTone(c.note.freq); }
      function bindStage(c){
        var lb=document.getElementById('btn-listen');
        if(lb) lb.onclick=function(){ playTone(c.note.freq); };
        document.querySelectorAll('.key').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var n=NOTES[parseInt(btn.dataset.i,10)];
            playTone(n.freq);
            var ok=n.name===c.note.name;
            document.querySelectorAll('.key').forEach(function(b,j){
              b.disabled=true;
              if(NOTES[j].name===c.note.name) b.classList.add('correct');
              else if(j===parseInt(btn.dataset.i,10)) b.classList.add('wrong'); });
            if(ok) setTimeout(function(){ playTone(c.note.freq*2); },180);
            answer(ok,c.explain); }; }); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/color-mixer.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Pha Màu Họa Sĩ Nhí</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#ea580c; --accent2:#db2777; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .mix-row { display:flex; align-items:center; gap:16px; margin-bottom:14px; }
    .swatch { width:84px; height:84px; border-radius:50%; border:4px solid #fff;
      box-shadow:0 6px 16px rgba(0,0,0,.22); display:flex; align-items:center; justify-content:center;
      font-weight:900; color:#fff; text-shadow:0 1px 3px rgba(0,0,0,.45); font-size:.85rem; text-align:center; padding:6px; }
    .bowl { width:104px; height:104px; border-radius:50%; border:5px dashed #cbd5e1; background:#f8fafc;
      display:flex; align-items:center; justify-content:center; font-size:2rem; transition:background .3s; }
    .mix-label { font-size:.78rem; font-weight:800; color:var(--dim); text-align:center; margin-top:5px; }
    .drops { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; max-width:520px; }
    .drop { width:72px; padding:8px 4px 6px; border-radius:18px; background:#fff; border:3px solid #e2e8f0;
      font-weight:900; font-size:.82rem; box-shadow:0 4px 0 #e2e8f0; transition:all .15s; }
    .drop .blob{ width:38px; height:38px; border-radius:50% 50% 50% 4px; transform:rotate(-45deg);
      margin:2px auto 6px; border:2px solid rgba(0,0,0,.12); }
    .drop.picked{ border-color:var(--accent); background:#fff7ed; transform:translateY(-3px); }
    .recipe-line { font-size:1rem; font-weight:900; min-height:1.4em; text-align:center; margin-top:10px; }
    @media (max-height:640px){ .swatch{width:64px;height:64px} .bowl{width:80px;height:80px}
      .mix-row{margin-bottom:9px} .drop{width:62px} .drop .blob{width:30px;height:30px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🎨',title:'Pha Màu Họa Sĩ Nhí',subtitle:'Họa sĩ nhí ơi, hãy pha màu như thật!<br>Chạm vào 2 giọt màu để trộn trong bát, rồi bấm Kiểm tra nhé.',meta:'8 câu • 45 giây/câu',subject:'Mỹ thuật'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=45;
      var PAINTS=[
        {id:'red',name:'Đỏ',hex:'#ef4444',rgb:[239,68,68]},
        {id:'yellow',name:'Vàng',hex:'#facc15',rgb:[250,204,21]},
        {id:'blue',name:'Xanh dương',hex:'#3b82f6',rgb:[59,130,246]},
        {id:'white',name:'Trắng',hex:'#ffffff',rgb:[255,255,255]},
        {id:'black',name:'Đen',hex:'#1f2937',rgb:[31,41,55]}];
      var TARGETS=[
        {name:'Cam',hex:'#f97316',recipe:['red','yellow'],
         explain:'<b>Đỏ + Vàng = Cam</b> 🍊. Ba màu gốc là đỏ, vàng, xanh dương.'},
        {name:'Xanh lá',hex:'#22c55e',recipe:['yellow','blue'],
         explain:'<b>Vàng + Xanh dương = Xanh lá</b> 🍃.'},
        {name:'Tím',hex:'#a855f7',recipe:['red','blue'],
         explain:'<b>Đỏ + Xanh dương = Tím</b> 🍇.'},
        {name:'Hồng',hex:'#f9a8d4',recipe:['red','white'],
         explain:'<b>Đỏ + Trắng = Hồng</b> 🌸. Thêm trắng làm màu nhạt đi.'},
        {name:'Xanh da trời nhạt',hex:'#93c5fd',recipe:['blue','white'],
         explain:'<b>Xanh dương + Trắng = Xanh da trời nhạt</b> ☁️.'},
        {name:'Xám',hex:'#9ca3af',recipe:['black','white'],
         explain:'<b>Đen + Trắng = Xám</b> 🐘.'},
        {name:'Vàng nhạt',hex:'#fef08a',recipe:['yellow','white'],
         explain:'<b>Vàng + Trắng = Vàng nhạt</b> 🍋.'},
        {name:'Đỏ sẫm',hex:'#991b1b',recipe:['red','black'],
         explain:'<b>Đỏ + Đen = Đỏ sẫm</b> 🍒. Thêm đen làm màu đậm tối đi.'}];
      var mixState={picked:[]};
      function paintById(id){ for(var i=0;i<PAINTS.length;i++) if(PAINTS[i].id===id) return PAINTS[i]; return null; }
      function buildRounds(){ return shuffle(TARGETS); }
      function onRoundStart(){ mixState={picked:[]}; }
      function mixedHex(){
        if(!mixState.picked.length) return '#f8fafc';
        var r=0,gr=0,b=0;
        mixState.picked.forEach(function(id){ var p=paintById(id); r+=p.rgb[0]; gr+=p.rgb[1]; b+=p.rgb[2]; });
        var n=mixState.picked.length;
        return 'rgb('+Math.round(r/n)+','+Math.round(gr/n)+','+Math.round(b/n)+')'; }
      function renderStage(c){
        return '<div class="badge">🖌️ Mỹ thuật — Pha màu</div>'+
        '<div class="big-text">Pha màu <b>'+esc(c.name)+'</b> cho họa sĩ nhé!</div>'+
        '<div class="mix-row"><div><div class="swatch" style="background:'+c.hex+'">'+esc(c.name)+'</div>'+
        '<div class="mix-label">Màu cần pha</div></div><div style="font-size:1.6rem;font-weight:900">➡️</div>'+
        '<div><div class="bowl" id="bowl">🥣</div><div class="mix-label">Bát màu của bạn</div></div></div>'+
        '<div class="drops">'+PAINTS.map(function(p){
          return '<button class="drop" data-id="'+p.id+'"><div class="blob" style="background:'+p.hex+'"></div>'+p.name+'</button>';
        }).join('')+'</div>'+
        '<div class="recipe-line" id="recipe-line">Chạm 2 giọt màu để trộn…</div>'+
        '<div class="btn-row"><button class="ghost-btn" id="btn-clear">🧽 Đổ bát</button>'+
        '<button class="action-btn" id="btn-check" disabled>✔ Kiểm tra</button></div>'; }
      function refreshMix(){
        var bowl=document.getElementById('bowl');
        bowl.style.background=mixedHex();
        bowl.textContent=mixState.picked.length?'':'🥣';
        document.querySelectorAll('.drop').forEach(function(d){
          d.classList.toggle('picked',mixState.picked.indexOf(d.dataset.id)>=0); });
        var line=document.getElementById('recipe-line');
        line.textContent=mixState.picked.length
          ? mixState.picked.map(function(id){return paintById(id).name;}).join(' + ')+(mixState.picked.length<2?' + …':'')
          : 'Chạm 2 giọt màu để trộn…';
        document.getElementById('btn-check').disabled=mixState.picked.length!==2; }
      function bindStage(c){
        document.querySelectorAll('.drop').forEach(function(d){
          d.onclick=function(){ if(g.answered) return;
            var id=d.dataset.id, idx=mixState.picked.indexOf(id);
            if(idx>=0) mixState.picked.splice(idx,1);
            else if(mixState.picked.length<2) mixState.picked.push(id);
            else { toast('Chỉ trộn 2 màu thôi nhé! Bấm 🧽 để pha lại.'); return; }
            refreshMix(); }; });
        document.getElementById('btn-clear').onclick=function(){
          if(g.answered) return; mixState.picked=[]; refreshMix(); };
        document.getElementById('btn-check').onclick=function(){
          if(g.answered||mixState.picked.length!==2) return;
          var got=mixState.picked.slice().sort().join('+');
          var want=c.recipe.slice().sort().join('+');
          answer(got===want,c.explain); }; }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/safety-kids.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Kỹ Năng An Toàn</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#16a34a; --accent2:#0284c7; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .scenario-card { background:linear-gradient(135deg,#14532d,#166534); color:#fff; border-radius:22px;
      padding:16px 20px; text-align:center; max-width:540px; width:100%; margin-bottom:14px;
      box-shadow:0 10px 24px rgba(22,163,74,.3); }
    .scenario-card .sc-icon{ font-size:2.4rem; }
    .scenario-card .sc-text{ font-size:1.08rem; font-weight:800; line-height:1.55; margin-top:6px; }
    @media (max-height:640px){ .scenario-card{padding:10px 14px;margin-bottom:9px}
      .scenario-card .sc-icon{font-size:1.7rem} .scenario-card .sc-text{font-size:.95rem} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🦺',title:'Kỹ Năng An Toàn',subtitle:'Gặp tình huống nguy hiểm, bạn sẽ làm gì?<br>Chọn cách xử lý an toàn nhất nhé!',meta:'10 tình huống • 30 giây/tình huống',subject:'Kỹ năng sống'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      var SCENARIOS=[
        {icon:'🧑‍🤝‍🧑',text:'Một người lạ nói: "Chú là bạn của bố, lên xe chú chở về nhà nhé!" Bạn làm gì?',
         opts:['Lên xe ngay cho nhanh','Từ chối, chạy tới chỗ đông người và báo người lớn','Đi theo một đoạn xem sao','Nhận kẹo rồi mới quyết định'],correct:1,
         explain:'Không đi theo người lạ! Hãy từ chối, đến nơi đông người và báo ngay cho bố mẹ, thầy cô hoặc chú công an.'},
        {icon:'🚦',text:'Đèn dành cho người đi bộ đang màu đỏ, đường lại vắng. Bạn làm gì?',
         opts:['Chạy nhanh qua đường','Đứng chờ đèn xanh rồi mới qua','Qua đường nhưng đi thật chậm','Nhắm mắt chạy qua'],correct:1,
         explain:'Đèn đỏ là dừng lại. Chỉ qua đường khi đèn người đi bộ màu xanh và nhìn trái – phải cẩn thận.'},
        {icon:'🔥',text:'Bạn thấy khói và lửa trong bếp, không có người lớn ở nhà. Bạn làm gì?',
         opts:['Trốn vào tủ quần áo','Chạy ra ngoài an toàn rồi gọi 114','Đứng xem lửa cháy','Mở cửa sổ cho khói bay vào phòng'],correct:1,
         explain:'Khi có cháy: chạy ra ngoài nơi an toàn, không quay lại lấy đồ, gọi <b>114</b> (cứu hỏa) hoặc nhờ người lớn.'},
        {icon:'🔌',text:'Tay bạn đang ướt mà muốn cắm phích điện. Bạn nên làm gì?',
         opts:['Cắm thật nhanh','Lau khô tay rồi mới chạm vào điện, tốt nhất nhờ người lớn','Cầm phích bằng hai tay cho chắc','Đứng trên nền ướt cắm điện'],correct:1,
         explain:'Nước dẫn điện rất nguy hiểm! Tay ướt tuyệt đối không chạm vào điện, hãy nhờ người lớn giúp.'},
        {icon:'🏊',text:'Bạn muốn xuống hồ bơi chơi nhưng không có người lớn đi cùng. Bạn làm gì?',
         opts:['Xuống bơi một mình cho mát','Chờ người lớn đi cùng và mặc áo phao','Nhảy xuống chỗ sâu nhất','Bơi ra giữa hồ'],correct:1,
         explain:'Không bao giờ bơi một mình. Luôn có người lớn trông và mặc áo phao khi chưa bơi giỏi.'},
        {icon:'🔐',text:'Một người trên mạng hỏi mật khẩu và địa chỉ nhà của bạn. Bạn làm gì?',
         opts:['Gửi ngay cho bạn ấy','Không gửi, chặn lại và báo bố mẹ','Gửi địa chỉ thôi, giấu mật khẩu','Hỏi lại mật khẩu của họ'],correct:1,
         explain:'Mật khẩu và địa chỉ nhà là bí mật! Không chia sẻ với người lạ trên mạng, hãy báo bố mẹ ngay.'},
        {icon:'🪖',text:'Bố chở bạn đi xe máy ra đầu ngõ gần nhà. Bạn cần làm gì?',
         opts:['Không cần đội mũ vì đi gần','Đội mũ bảo hiểm và cài quai đúng cách','Đội mũ nhưng không cài quai','Ngồi quay mặt về phía sau'],correct:1,
         explain:'Đi xe máy dù gần hay xa cũng phải đội mũ bảo hiểm cài quai cẩn thận để bảo vệ đầu.'},
        {icon:'🛒',text:'Bạn bị lạc bố mẹ trong siêu thị đông người. Bạn làm gì?',
         opts:['Chạy khắp nơi tìm bố mẹ','Đứng yên một chỗ, nhờ nhân viên siêu thị hoặc chú bảo vệ giúp','Đi theo người lạ ra ngoài','Khóc thật to rồi về nhà một mình'],correct:1,
         explain:'Khi bị lạc: đứng yên, tìm nhân viên/bảo vệ mặc đồng phục nhờ giúp, đọc tên và số điện thoại của bố mẹ.'},
        {icon:'🔪',text:'Bạn thấy con dao sắc trên bàn bếp. Bạn làm gì?',
         opts:['Cầm lên chơi như kiếm','Không chạm vào, báo người lớn cất đi','Giấu dao vào cặp sách','Đưa cho em bé chơi'],correct:1,
         explain:'Dao kéo rất sắc, dễ gây đứt tay. Không tự cầm, hãy báo người lớn cất vào nơi an toàn.'},
        {icon:'💊',text:'Bạn thấy viên thuốc màu đẹp giống kẹo trên bàn. Bạn làm gì?',
         opts:['Ăn thử xem có ngọt không','Không ăn, đưa cho người lớn cất','Chia cho bạn cùng ăn','Ngậm một lúc rồi nhả'],correct:1,
         explain:'Thuốc không phải kẹo! Uống nhầm thuốc rất nguy hiểm, chỉ uống khi người lớn cho phép.'},
        {icon:'🐕',text:'Một chú chó lạ đang gầm gừ, nhe răng trước mặt bạn. Bạn làm gì?',
         opts:['Chạy thật nhanh','Đứng yên, tránh nhìn thẳng vào mắt chó, từ từ lùi lại','Vuốt đầu chú chó','La hét thật to'],correct:1,
         explain:'Chó đang giận thì đừng chạy hay la hét. Đứng yên, quay mặt đi chỗ khác và lùi lại từ từ.'},
        {icon:'🌩️',text:'Trời đang mưa giông, sấm chớp đùng đùng. Bạn nên ở đâu?',
         opts:['Đứng dưới gốc cây to','Vào trong nhà, tránh xa cửa sổ và đồ điện','Ra sân chơi mưa','Đứng cạnh cột điện'],correct:1,
         explain:'Khi có sấm sét: vào trong nhà, không đứng dưới cây cao hay gần cột điện, tránh tắm và dùng đồ điện.'}];
      function buildRounds(){
        return shuffle(SCENARIOS).slice(0,10).map(function(s){
          var order=shuffle(s.opts.map(function(o,i){return {t:o,ok:i===s.correct};}));
          return {icon:s.icon,text:s.text,explain:s.explain,
            opts:order.map(function(o){return esc(o.t);}),
            correct:order.map(function(o){return o.ok;}).indexOf(true)}; }); }
      function renderStage(c){
        return '<div class="badge">🦺 Kỹ năng sống — An toàn</div>'+
        '<div class="scenario-card"><div class="sc-icon">'+c.icon+'</div>'+
        '<div class="sc-text">'+esc(c.text)+'</div></div>'+
        optionsHtml(c.opts); }
      function bindStage(c){ bindOptions(c); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/coding-thinking.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Tư Duy Lập Trình Nhí</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#0891b2; --accent2:#7c3aed; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .grid { display:grid; grid-template-columns:repeat(4,62px); gap:5px; margin-bottom:12px; }
    .cell { width:62px; height:62px; border-radius:14px; background:#fff; border:3px solid #e2e8f0;
      display:flex; align-items:center; justify-content:center; font-size:1.8rem; }
    .cell.wall{ background:#e2e8f0; }
    .cell.goal{ background:#fef9c3; border-color:var(--gold); }
    .cmd-strip { display:flex; gap:5px; flex-wrap:wrap; justify-content:center; min-height:42px;
      width:100%; max-width:520px; padding:7px; border-radius:16px; background:rgba(255,255,255,.75);
      border:3px dashed #cbd5e1; margin-bottom:10px; }
    .cmd-chip { width:36px; height:36px; border-radius:10px; background:var(--accent); color:#fff;
      display:flex; align-items:center; justify-content:center; font-size:1.1rem; font-weight:900; }
    .cmd-chip.done{ background:var(--success); }
    .cmd-chip.bad{ background:var(--danger); }
    .cmd-empty{ color:var(--dim); font-weight:700; font-size:.88rem; align-self:center; }
    .pad { display:flex; gap:8px; justify-content:center; }
    .pad-btn { width:58px; height:52px; border-radius:14px; background:#fff; border:3px solid #e2e8f0;
      font-size:1.35rem; box-shadow:0 4px 0 #e2e8f0; }
    .pad-btn:active{ transform:translateY(2px); }
    @media (max-height:640px){ .grid{grid-template-columns:repeat(4,42px);margin-bottom:8px}
      .cell{width:42px;height:42px;font-size:1.25rem} .pad-btn{width:50px;height:44px}
      .cmd-strip{min-height:36px;margin-bottom:7px} .cmd-chip{width:30px;height:30px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🤖',title:'Tư Duy Lập Trình Nhí',subtitle:'Robot cần bạn lập trình đường đi!<br>Chạm các nút mũi tên để xếp lệnh, rồi bấm ▶ Chạy để robot đi tới ngôi sao ⭐',meta:'8 màn • 90 giây/màn',subject:'Tin học'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=90;
      // Tọa độ [x,y], y=0 là hàng trên cùng. max = số lệnh tối đa.
      var LEVELS=[
        {start:[0,3],goal:[3,3],walls:[],max:5,
         explain:'Robot chỉ cần đi <b>phải → phải → phải</b> là tới ngôi sao. Lập trình là xếp các lệnh theo đúng thứ tự!'},
        {start:[0,3],goal:[0,0],walls:[],max:5,
         explain:'Đi <b>lên → lên → lên</b>. Mỗi lệnh mũi tên làm robot di chuyển 1 ô.'},
        {start:[0,3],goal:[2,1],walls:[[1,3]],max:6,
         explain:'Có tường chắn đường thẳng nên robot phải đi vòng: <b>lên → phải → phải → lên</b>.'},
        {start:[0,0],goal:[3,2],walls:[[1,0],[1,1]],max:7,
         explain:'Đường đúng: <b>xuống → xuống → phải → phải → phải</b>, đi vòng qua bức tường.'},
        {start:[0,1],goal:[3,1],walls:[[1,1],[2,1]],max:7,
         explain:'Tường chắn ngang nên robot đi vòng lên trên: <b>lên → phải → phải → phải → xuống</b>.'},
        {start:[3,3],goal:[0,0],walls:[[1,1],[2,2]],max:8,
         explain:'Một đường đúng: <b>lên → lên → lên → trái → trái → trái</b>, tránh hai bức tường ở giữa.'},
        {start:[1,3],goal:[3,0],walls:[[1,1],[2,2]],max:7,
         explain:'Đường đúng: <b>phải → phải → lên → lên → lên</b>.'},
        {start:[0,3],goal:[3,0],walls:[[1,3],[1,1],[2,1]],max:8,
         explain:'Đường đúng: <b>lên → lên → lên → phải → phải → phải</b> — đi dọc cột trái rồi ngang hàng trên.'}];
      var DIRS={U:[0,-1,'⬆️'],D:[0,1,'⬇️'],L:[-1,0,'⬅️'],R:[1,0,'➡️']};
      var codeState={cmds:[],pos:null,running:false};
      function buildRounds(){ return LEVELS; }
      function onRoundStart(c){ codeState={cmds:[],pos:c.start.slice(),running:false}; }
      function cellHtml(c,x,y){
        var isWall=c.walls.some(function(w){return w[0]===x&&w[1]===y;});
        var isGoal=c.goal[0]===x&&c.goal[1]===y;
        var isRobot=codeState.pos[0]===x&&codeState.pos[1]===y;
        var cls='cell'+(isWall?' wall':'')+(isGoal?' goal':'');
        var content=isRobot?'🤖':(isWall?'🧱':(isGoal?'⭐':''));
        return '<div class="'+cls+'" id="cell-'+x+'-'+y+'">'+content+'</div>'; }
      function renderStage(c){
        var cells='';
        for(var y=0;y<4;y++) for(var x=0;x<4;x++) cells+=cellHtml(c,x,y);
        return '<div class="badge">💻 Tin học — Lập trình robot</div>'+
        '<div class="big-text">Đưa robot 🤖 tới ngôi sao ⭐ (tối đa '+c.max+' lệnh)</div>'+
        '<div class="grid">'+cells+'</div>'+
        '<div class="cmd-strip" id="cmd-strip"><span class="cmd-empty">Chuỗi lệnh của bạn sẽ hiện ở đây…</span></div>'+
        '<div class="pad">'+['U','L','D','R'].map(function(d){
          return '<button class="pad-btn" data-dir="'+d+'">'+DIRS[d][2]+'</button>'; }).join('')+'</div>'+
        '<div class="btn-row"><button class="ghost-btn" id="btn-undo">↩ Xóa lệnh cuối</button>'+
        '<button class="ghost-btn" id="btn-clear">🧽 Xóa hết</button>'+
        '<button class="action-btn" id="btn-run">▶ Chạy</button></div>'; }
      function refreshCmds(){
        var strip=document.getElementById('cmd-strip');
        strip.innerHTML=codeState.cmds.length
          ? codeState.cmds.map(function(d,i){
              return '<span class="cmd-chip" id="chip-'+i+'">'+DIRS[d][2]+'</span>'; }).join('')
          : '<span class="cmd-empty">Chuỗi lệnh của bạn sẽ hiện ở đây…</span>'; }
      function drawRobot(c){
        for(var y=0;y<4;y++) for(var x=0;x<4;x++){
          var el=document.getElementById('cell-'+x+'-'+y); if(!el) continue;
          var isWall=c.walls.some(function(w){return w[0]===x&&w[1]===y;});
          var isGoal=c.goal[0]===x&&c.goal[1]===y;
          el.textContent=(codeState.pos[0]===x&&codeState.pos[1]===y)?'🤖':(isWall?'🧱':(isGoal?'⭐':'')); } }
      function bindStage(c){
        document.querySelectorAll('.pad-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered||codeState.running) return;
            if(codeState.cmds.length>=c.max){ toast('Đã đủ '+c.max+' lệnh rồi!'); return; }
            codeState.cmds.push(btn.dataset.dir); refreshCmds(); }; });
        document.getElementById('btn-undo').onclick=function(){
          if(g.answered||codeState.running) return; codeState.cmds.pop(); refreshCmds(); };
        document.getElementById('btn-clear').onclick=function(){
          if(g.answered||codeState.running) return; codeState.cmds=[]; refreshCmds(); };
        document.getElementById('btn-run').onclick=function(){
          if(g.answered||codeState.running) return;
          if(!codeState.cmds.length){ toast('Hãy xếp ít nhất 1 lệnh đã nhé!'); return; }
          runProgram(c); }; }
      function runProgram(c){
        codeState.running=true; codeState.pos=c.start.slice(); drawRobot(c);
        var i=0;
        var stepFn=function(){
          if(g.answered) return;
          if(i>=codeState.cmds.length){
            codeState.running=false;
            var ok=codeState.pos[0]===c.goal[0]&&codeState.pos[1]===c.goal[1];
            answer(ok,(ok?'Robot đã tới ngôi sao! ':'Robot chưa tới ngôi sao. ')+c.explain);
            return; }
          var d=DIRS[codeState.cmds[i]];
          var nx=codeState.pos[0]+d[0], ny=codeState.pos[1]+d[1];
          var chip=document.getElementById('chip-'+i);
          var blocked=nx<0||nx>3||ny<0||ny>3||
            c.walls.some(function(w){return w[0]===nx&&w[1]===ny;});
          if(blocked){
            if(chip) chip.classList.add('bad');
            codeState.running=false;
            answer(false,'💥 Robot đâm vào '+(nx<0||nx>3||ny<0||ny>3?'bờ tường':'bức tường 🧱')+
              ' ở lệnh thứ '+(i+1)+'! '+c.explain);
            return; }
          codeState.pos=[nx,ny]; drawRobot(c);
          if(chip) chip.classList.add('done');
          i++; setTimeout(stepFn,420); };
        setTimeout(stepFn,300); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/idiom-quest.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Thành Ngữ Việt Nam</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#b91c1c; --accent2:#d97706; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .idiom-card { background:linear-gradient(135deg,#7f1d1d,#991b1b); color:#fef3c7; border-radius:22px;
      padding:20px 22px; text-align:center; max-width:560px; width:100%; margin-bottom:16px;
      box-shadow:0 10px 24px rgba(153,27,27,.35); }
    .idiom-text{ font-size:1.35rem; font-weight:900; line-height:1.6; }
    .idiom-text .blank{ display:inline-block; margin:0 .18em; min-width:74px; border-bottom:4px dashed #fbbf24; color:#fbbf24; }
    @media (max-height:640px){ .idiom-card{padding:13px 16px;margin-bottom:10px} .idiom-text{font-size:1.12rem} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'📖',title:'Thành Ngữ Việt Nam',subtitle:'Thành ngữ, tục ngữ là kho báu của tiếng Việt!<br>Chạm vào từ còn thiếu để hoàn thành câu nhé.',meta:'10 câu • 30 giây/câu',subject:'Tiếng Việt'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      var IDIOMS=[
        {text:'Ăn quả nhớ kẻ trồng ___',answer:'cây',wrong:['hoa','lá','quả'],
         explain:'"Ăn quả nhớ kẻ trồng <b>cây</b>" nhắc chúng ta biết ơn người đã tạo ra thành quả mình hưởng.'},
        {text:'Có công mài sắt, có ngày nên ___',answer:'kim',wrong:['dao','kiếm','kéo'],
         explain:'"Có công mài sắt, có ngày nên <b>kim</b>": kiên trì cố gắng sẽ thành công.'},
        {text:'Lá lành đùm lá ___',answer:'rách',wrong:['xanh','vàng','non'],
         explain:'"Lá lành đùm lá <b>rách</b>": người khá giả giúp đỡ người khó khăn.'},
        {text:'Uống nước nhớ ___',answer:'nguồn',wrong:['sông','suối','giếng'],
         explain:'"Uống nước nhớ <b>nguồn</b>": nhớ ơn người đi trước, nhớ cội nguồn quê hương.'},
        {text:'Học thầy không tày học ___',answer:'bạn',wrong:['sách','vở','chơi'],
         explain:'"Học thầy không tày học <b>bạn</b>": học từ bạn bè xung quanh cũng rất bổ ích.'},
        {text:'Đi một ngày đàng, học một sàng ___',answer:'khôn',wrong:['gạo','thóc','sách'],
         explain:'"Đi một ngày đàng, học một sàng <b>khôn</b>": đi nhiều nơi sẽ học được nhiều điều hay.'},
        {text:'Chim có tổ, người có ___',answer:'tông',wrong:['nhà','quê','bạn'],
         explain:'"Chim có tổ, người có <b>tông</b>": ai cũng có quê hương, dòng họ, cội nguồn.'},
        {text:'Một con ngựa đau, cả tàu bỏ ___',answer:'cỏ',wrong:['nước','chuồng','ăn'],
         explain:'"Một con ngựa đau, cả tàu bỏ <b>cỏ</b>": người thân gặp hoạn nạn, cả nhà đều lo lắng, thương xót.'},
        {text:'Gần mực thì đen, gần đèn thì ___',answer:'sáng',wrong:['tối','nóng','ấm'],
         explain:'"Gần mực thì đen, gần đèn thì <b>sáng</b>": chơi với người tốt sẽ học được điều tốt.'},
        {text:'Tốt gỗ hơn tốt ___',answer:'nước sơn',wrong:['lá cây','màu vẽ','bề ngoài'],
         explain:'"Tốt gỗ hơn tốt <b>nước sơn</b>": phẩm chất bên trong quan trọng hơn vẻ đẹp bên ngoài.'},
        {text:'Kiến tha lâu cũng đầy ___',answer:'tổ',wrong:['bụng','nhà','kho'],
         explain:'"Kiến tha lâu cũng đầy <b>tổ</b>": chăm chỉ tích lũy từng chút sẽ có kết quả lớn.'},
        {text:'Thương người như thể thương ___',answer:'thân',wrong:['mình','nhà','bạn'],
         explain:'"Thương người như thể thương <b>thân</b>": yêu thương người khác như chính bản thân mình.'}];
      function buildRounds(){
        return shuffle(IDIOMS).slice(0,10).map(function(it){
          var opts=shuffle([it.answer].concat(it.wrong));
          return {text:it.text,explain:it.explain,
            opts:opts.map(function(o){return esc(o);}),correct:opts.indexOf(it.answer)}; }); }
      function renderStage(c){
        return '<div class="badge">📖 Tiếng Việt — Thành ngữ, tục ngữ</div>'+
        '<div class="idiom-card"><div class="idiom-text">'+
        esc(c.text).replace('___','<span class="blank">?</span>')+'</div></div>'+
        '<div class="big-text">Từ còn thiếu là gì?</div>'+
        optionsHtml(c.opts); }
      function bindStage(c){ bindOptions(c); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/geometry-fun.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Hình Học Vui</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#2563eb; --accent2:#0891b2; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .shape-wrap { background:#fff; border:3px solid #e2e8f0; border-radius:22px; padding:14px 22px;
      margin-bottom:14px; box-shadow:0 5px 0 #e2e8f0; }
    .mini-shapes { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:460px; }
    .mini-btn { padding:12px; border-radius:18px; background:#fff; border:3px solid #e2e8f0;
      box-shadow:0 4px 0 #e2e8f0; transition:all .15s; }
    .mini-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .mini-btn.correct{ border-color:var(--success); background:#dcfce7; }
    .mini-btn.wrong{ border-color:var(--danger); background:#fee2e2; animation:wiggle .3s; }
    @media (max-height:640px){ .shape-wrap{padding:8px 16px;margin-bottom:9px}
      .shape-wrap svg{height:104px} .mini-btn svg{height:64px} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🔷',title:'Hình Học Vui',subtitle:'Các hình học đang chờ bạn khám phá!<br>Nhìn hình thật kỹ, đếm cạnh và góc rồi trả lời nhé.',meta:'10 câu • 30 giây/câu',subject:'Toán'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      function poly(points,fill){
        return '<svg viewBox="0 0 200 150" width="200" height="150">'+
        '<polygon points="'+points+'" fill="'+fill+'" stroke="#1e40af" stroke-width="4" stroke-linejoin="round"/></svg>'; }
      function shapeSvg(kind){
        switch(kind){
          case 'triangle': return poly('100,18 178,132 22,132','#93c5fd');
          case 'square': return poly('45,22 155,22 155,132 45,132','#fca5a5');
          case 'rectangle': return poly('22,38 178,38 178,118 22,118','#86efac');
          case 'pentagon': return poly('100,14 182,74 150,138 50,138 18,74','#fcd34d');
          case 'hexagon': return poly('58,22 142,22 184,76 142,132 58,132 16,76','#c4b5fd');
          case 'trapezoid': return poly('58,36 142,36 180,122 20,122','#fdba74');
          case 'right-triangle': return poly('38,20 38,130 172,130','#67e8f9');
          case 'circle': return '<svg viewBox="0 0 200 150" width="200" height="150">'+
            '<circle cx="100" cy="75" r="58" fill="#f9a8d4" stroke="#9d174d" stroke-width="4"/></svg>';
          case 'diamond': return poly('100,12 168,75 100,138 32,75','#a5b4fc');
        } return ''; }
      var QUESTIONS=[
        {shape:'triangle',q:'Hình tam giác có mấy cạnh?',opts:['2 cạnh','3 cạnh','4 cạnh','5 cạnh'],correct:1,
         explain:'Hình tam giác có <b>3 cạnh</b> và 3 góc. "Tam" nghĩa là ba!'},
        {shape:'pentagon',q:'Hình này có mấy cạnh?',opts:['4 cạnh','5 cạnh','6 cạnh','7 cạnh'],correct:1,
         explain:'Đây là hình ngũ giác, có <b>5 cạnh</b> và 5 góc. "Ngũ" nghĩa là năm.'},
        {shape:'hexagon',q:'Hình lục giác có mấy góc?',opts:['5 góc','6 góc','7 góc','8 góc'],correct:1,
         explain:'Hình lục giác có <b>6 góc</b> và 6 cạnh, giống tổ ong 🐝. "Lục" nghĩa là sáu.'},
        {shape:'square',q:'Hình vuông có mấy góc vuông?',opts:['2 góc vuông','3 góc vuông','4 góc vuông','0 góc vuông'],correct:2,
         explain:'Hình vuông có <b>4 góc vuông</b> và 4 cạnh bằng nhau.'},
        {shape:'rectangle',q:'Hình này tên là gì?',opts:['Hình vuông','Hình chữ nhật','Hình thang','Hình thoi'],correct:1,
         explain:'Đây là <b>hình chữ nhật</b>: 4 góc vuông, hai cạnh dài bằng nhau, hai cạnh ngắn bằng nhau.'},
        {shape:'circle',q:'Hình tròn có mấy cạnh thẳng?',opts:['1 cạnh','2 cạnh','4 cạnh','0 cạnh thẳng'],correct:3,
         explain:'Hình tròn <b>không có cạnh thẳng</b> nào, chỉ có một đường cong khép kín.'},
        {shape:'trapezoid',q:'Hình thang có mấy cạnh?',opts:['3 cạnh','4 cạnh','5 cạnh','6 cạnh'],correct:1,
         explain:'Hình thang có <b>4 cạnh</b>, trong đó hai cạnh đối diện song song với nhau.'},
        {shape:'right-triangle',q:'Hình tam giác vuông có mấy góc vuông?',opts:['0 góc vuông','1 góc vuông','2 góc vuông','3 góc vuông'],correct:1,
         explain:'Hình tam giác vuông có đúng <b>1 góc vuông</b> (góc ở góc dưới bên trái).'},
        {shape:'diamond',q:'Hình này tên là gì?',opts:['Hình thoi','Hình thang','Hình ngũ giác','Hình tròn'],correct:0,
         explain:'Đây là <b>hình thoi</b>: 4 cạnh bằng nhau, trông giống cánh diều 🪁.'},
        {shape:'square',q:'Hình vuông có mấy cạnh bằng nhau?',opts:['2 cạnh','3 cạnh','Cả 4 cạnh','Không cạnh nào'],correct:2,
         explain:'Hình vuông có <b>cả 4 cạnh bằng nhau</b>. Hình chữ nhật thì chỉ có các cạnh đối diện bằng nhau.'}];
      function buildRounds(){
        var rounds=shuffle(QUESTIONS).slice(0,9).map(function(it){
          var order=shuffle(it.opts.map(function(o,i){return {t:o,ok:i===it.correct};}));
          return {kind:'quiz',shape:it.shape,q:it.q,explain:it.explain,
            opts:order.map(function(o){return esc(o.t);}),
            correct:order.map(function(o){return o.ok;}).indexOf(true)}; });
        // Vòng đặc biệt: chọn hình có 5 cạnh trong 4 hình vẽ.
        var kinds=shuffle(['pentagon','triangle','square','hexagon']);
        rounds.push({kind:'pick',q:'Chạm vào hình có đúng 5 cạnh!',
          explain:'Hình ngũ giác có <b>5 cạnh</b>. Hình tam giác có 3, hình vuông có 4, hình lục giác có 6 cạnh.',
          kinds:kinds,correct:kinds.indexOf('pentagon')});
        return shuffle(rounds); }
      function renderStage(c){
        if(c.kind==='pick'){
          return '<div class="badge">📐 Toán — Hình học</div>'+
          '<div class="big-text">'+esc(c.q)+'</div>'+
          '<div class="mini-shapes">'+c.kinds.map(function(k,i){
            return '<button class="mini-btn" data-i="'+i+'">'+shapeSvg(k)+'</button>'; }).join('')+'</div>'; }
        return '<div class="badge">📐 Toán — Hình học</div>'+
        '<div class="shape-wrap">'+shapeSvg(c.shape)+'</div>'+
        '<div class="big-text">'+esc(c.q)+'</div>'+
        optionsHtml(c.opts); }
      function bindStage(c){
        if(c.kind==='pick'){
          document.querySelectorAll('.mini-btn').forEach(function(btn){
            btn.onclick=function(){ if(g.answered) return;
              var i=parseInt(btn.dataset.i,10);
              document.querySelectorAll('.mini-btn').forEach(function(b,j){
                b.disabled=true;
                if(j===c.correct) b.classList.add('correct');
                else if(j===i) b.classList.add('wrong'); });
              answer(i===c.correct,c.explain); }; });
        } else bindOptions(c); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`,"learning/english-space.html":`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Tiếng Anh Vũ Trụ & Thời Tiết</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root { --accent:#4338ca; --accent2:#0891b2; --success:#16a34a; --danger:#dc2626;
      --ink:#1e293b; --dim:#64748b; --card:#fff; --gold:#f59e0b; }
    html,body { min-height:100%; background:linear-gradient(160deg,#e0f2fe 0%,#fef9c3 55%,#fce7f3 100%);
      color:var(--ink); font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; }
    #root { min-height:100vh; display:flex; flex-direction:column; }
    button { font-family:inherit; cursor:pointer; border:none; background:none; touch-action:manipulation; }
    @keyframes popIn { from{opacity:0;transform:scale(.85)} to{opacity:1;transform:scale(1)} }
    @keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
    @keyframes pulse { from{opacity:1} to{opacity:.45} }
    @keyframes wiggle { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-4deg)} 75%{transform:rotate(4deg)} }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:10px 16px; background:rgba(255,255,255,.85); border-bottom:3px solid var(--accent); }
    .header .title { font-size:1rem; font-weight:800; color:var(--accent); }
    .header .score-box { font-size:1rem; font-weight:800; white-space:nowrap; }
    .header .score-num { color:var(--gold); font-size:1.2rem; }
    .header .timer { font-size:1.15rem; font-weight:800; color:var(--accent); min-width:54px; text-align:right; }
    .header .timer.danger { color:var(--danger); animation:pulse .5s infinite alternate; }
    .progress-bar { display:flex; align-items:center; gap:8px; padding:10px 16px 0; }
    .progress-bar .track { flex:1; height:10px; border-radius:999px; background:rgba(255,255,255,.8); overflow:hidden; }
    .progress-bar .fill { height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent2)); transition:width .4s; }
    .progress-bar .label { font-size:.8rem; font-weight:700; color:var(--dim); white-space:nowrap; }
    .stage { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:14px 16px 18px; animation:popIn .25s ease; }
    .badge { padding:4px 16px; border-radius:999px; background:var(--accent); color:#fff;
      font-size:.82rem; font-weight:800; margin-bottom:12px; text-align:center; }
    .big-text { font-size:1.3rem; font-weight:800; text-align:center; line-height:1.45; margin-bottom:14px; max-width:580px; }
    .sub-text { font-size:.95rem; font-weight:700; color:var(--dim); text-align:center; margin-bottom:12px; line-height:1.5; max-width:540px; }
    .options-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; max-width:540px; }
    .option-btn { padding:15px 12px; border-radius:18px; background:var(--card); border:3px solid #e2e8f0;
      color:var(--ink); font-size:1.05rem; font-weight:800; text-align:center; transition:all .15s; box-shadow:0 4px 0 #e2e8f0; line-height:1.35; }
    .option-btn:hover:not(:disabled){ border-color:var(--accent); transform:translateY(-2px); }
    .option-btn.correct{ border-color:var(--success); background:#dcfce7; color:var(--success); }
    .option-btn.wrong{ border-color:var(--danger); background:#fee2e2; color:var(--danger); opacity:.7; animation:wiggle .3s; }
    .option-btn:disabled{ cursor:default; }
    .feedback-box { display:none; width:100%; max-width:560px; margin-top:14px; padding:13px 16px;
      border-radius:18px; background:#fff; border:3px solid var(--gold); font-size:.98rem;
      font-weight:700; line-height:1.55; text-align:center; animation:popIn .25s ease; }
    .feedback-box.show{ display:block; }
    .feedback-box.good{ border-color:var(--success); background:#f0fdf4; }
    .feedback-box.bad{ border-color:var(--danger); background:#fef2f2; }
    .next-btn { display:none; margin-top:12px; padding:13px 38px; border-radius:999px; font-size:1rem;
      font-weight:900; color:#fff; background:linear-gradient(135deg,var(--accent),var(--accent2));
      box-shadow:0 5px 0 rgba(0,0,0,.18); }
    .next-btn.show{ display:block; }
    .next-btn:active{ transform:scale(.97); }
    .locked { pointer-events:none; opacity:.92; }
    .lobby,.result-screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:24px; text-align:center; animation:popIn .3s ease; }
    .lobby-icon,.result-icon { font-size:4.2rem; margin-bottom:12px; animation:bounce 1.6s ease-in-out infinite; }
    .lobby-title,.result-title { font-size:1.7rem; font-weight:900; color:var(--accent); margin-bottom:8px; }
    .lobby-subtitle,.result-subtitle { font-size:.98rem; color:var(--dim); font-weight:600; margin-bottom:18px; line-height:1.6; max-width:520px; }
    .lobby-player { display:flex; align-items:center; gap:10px; padding:8px 18px 8px 8px; border-radius:999px;
      background:var(--card); border:3px solid #e2e8f0; margin-bottom:14px; }
    .lobby-player .avatar { width:38px; height:38px; border-radius:50%; color:#fff; font-weight:800;
      display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,var(--accent),var(--accent2)); }
    .lobby-player .pname { font-size:.95rem; font-weight:800; }
    .lobby-meta { font-size:.85rem; color:var(--dim); font-weight:700; margin-bottom:18px; }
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
    .action-btn { padding:11px 24px; border-radius:999px; font-size:.95rem; font-weight:900; color:#fff;
      background:linear-gradient(135deg,var(--accent),var(--accent2)); box-shadow:0 4px 0 rgba(0,0,0,.18); }
    .action-btn:disabled{ opacity:.45; cursor:default; }
    .ghost-btn { padding:11px 22px; border-radius:999px; font-size:.95rem; font-weight:900;
      background:var(--card); color:var(--ink); border:3px solid #e2e8f0; }
    .btn-row { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; margin-top:14px; }
    @media (max-width:480px){ .big-text{font-size:1.12rem} .option-btn{font-size:.98rem;padding:13px 8px} }
    /* Màn thấp (~550px): nén theo chiều cao để nút chính nằm trong khung, không phải cuộn. */
    @media (max-height:640px){
      .header{padding:6px 12px}
      .header .title{font-size:.9rem}
      .header .score-box{font-size:.88rem}
      .header .timer{font-size:1rem;min-width:44px}
      .progress-bar{padding:6px 12px 0}
      .stage{padding:8px 12px 10px;justify-content:flex-start}
      .badge{padding:3px 12px;margin-bottom:7px;font-size:.76rem}
      .big-text{font-size:1.02rem;margin-bottom:8px;line-height:1.35}
      .sub-text{font-size:.85rem;margin-bottom:8px}
      .options-grid{gap:8px}
      .option-btn{padding:10px 8px;font-size:.95rem;border-radius:14px}
      .feedback-box{margin-top:8px;padding:9px 12px;font-size:.88rem}
      .next-btn{margin-top:8px;padding:10px 32px}
      .lobby,.result-screen{padding:12px 16px;justify-content:flex-start}
      .lobby-icon,.result-icon{font-size:2.5rem;margin-bottom:5px}
      .lobby-title,.result-title{font-size:1.32rem;margin-bottom:4px}
      .lobby-subtitle,.result-subtitle{font-size:.88rem;margin-bottom:10px;line-height:1.45}
      .lobby-player{margin-bottom:9px;padding:5px 14px 5px 5px}
      .lobby-player .avatar{width:30px;height:30px}
      .lobby-meta{margin-bottom:10px}
      .big-btn{padding:12px 38px;font-size:1rem}
      .result-stats{gap:9px;margin-bottom:14px}
      .result-stat{padding:10px 14px;min-width:88px}
      .result-stat .num{font-size:1.35rem}
      .btn-row{margin-top:9px}
    }

    .word-card { background:linear-gradient(135deg,#1e1b4b,#312e81); color:#fff; border-radius:22px;
      padding:18px 24px; text-align:center; max-width:480px; width:100%; margin-bottom:14px;
      box-shadow:0 10px 24px rgba(67,56,202,.4); }
    .word-card .w-emoji{ font-size:3.4rem; line-height:1.15; }
    .word-card .w-vi{ font-size:1.05rem; font-weight:800; color:#c7d2fe; margin-top:4px; }
    @media (max-height:640px){ .word-card{padding:11px 16px;margin-bottom:9px}
      .word-card .w-emoji{font-size:2.4rem} }
  </style>
</head>
<body>
  <div id="root"></div>
  <div class="toast" id="toast"></div>
  <script>
    (function() {
      'use strict';
var GAME={icon:'🚀',title:'Tiếng Anh Vũ Trụ & Thời Tiết',subtitle:'Bay vào vũ trụ học tiếng Anh nào!<br>Nhìn hình, nghe phát âm rồi chọn từ tiếng Anh đúng nhé.',meta:'10 câu • 30 giây/câu',subject:'Tiếng Anh'};

      var root = document.getElementById('root');
      var state = { screen:'lobby', score:0, gameOver:false, playerName:'Bạn' };
      var g = { round:0, rounds:[], correct:0, answered:false, timer:0, timerInt:null, startedAt:0 };
      function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
      function toast(msg){ var t=document.getElementById('toast'); if(!t) return;
        t.textContent=msg; t.classList.add('show');
        setTimeout(function(){ t.classList.remove('show'); },2200); }
      function postToParent(type,data){ try{ window.parent.postMessage({type:type,data:data||{}},'*'); }catch(e){} }
      function shuffle(arr){ var a=arr.slice();
        for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1));
          var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
      function pick(arr,n){ return shuffle(arr).slice(0,n); }
      function cur(){ return g.rounds[g.round]||null; }
      window.addEventListener('message',function(e){
        if(!e.data||typeof e.data!=='object') return;
        var d=e.data.data||{};
        if(e.data.type==='init'){
          var name=d.playerName||(d.players&&d.players[0]&&(d.players[0].name||d.players[0].playerName));
          if(name){ state.playerName=name;
            // Cập nhật tại chỗ, không render lại lobby (tránh thay node nút BẮT ĐẦU giữa click).
            var pn=document.getElementById('player-name'); if(pn) pn.textContent=name;
            var av=document.getElementById('player-avatar'); if(av) av.textContent=name[0]; }
        } });
      function renderLobby(){
        root.innerHTML='<div class="lobby"><div class="lobby-icon">'+GAME.icon+'</div>'+
        '<div class="lobby-title">'+GAME.title+'</div>'+
        '<div class="lobby-subtitle">'+GAME.subtitle+'</div>'+
        '<div class="lobby-player"><div class="avatar" id="player-avatar">'+esc((state.playerName||'?')[0])+'</div>'+
        '<div class="pname" id="player-name">'+esc(state.playerName)+'</div></div>'+
        '<div class="lobby-meta">🎮 Chơi một mình • '+GAME.meta+'</div>'+
        '<button class="big-btn" id="btn-start">▶ BẮT ĐẦU</button></div>';
        document.getElementById('btn-start').onclick=function(){ startGame(); }; }
      function renderResult(){
        var total=g.rounds.length;
        var msg = g.correct>=total*0.8 ? 'Xuất sắc! Bạn là ngôi sao của môn '+GAME.subject+'! 🌟'
          : g.correct>=total*0.5 ? 'Giỏi lắm! Cố thêm chút nữa là đạt điểm tuyệt đối nhé! 💪'
          : 'Đừng nản nhé! Chơi lại để nhớ bài tốt hơn nào! 🌱';
        root.innerHTML='<div class="result-screen"><div class="result-icon">'+GAME.icon+'</div>'+
        '<div class="result-title">Kết thúc!</div>'+
        '<div class="result-subtitle">Bạn trả lời đúng '+g.correct+'/'+total+' câu. '+msg+'</div>'+
        '<div class="result-stats">'+
        '<div class="result-stat"><div class="num" style="color:var(--gold)">'+state.score+'</div><div class="label">Điểm</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--success)">'+g.correct+'</div><div class="label">Câu đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--danger)">'+(total-g.correct)+'</div><div class="label">Câu chưa đúng</div></div>'+
        '<div class="result-stat"><div class="num" style="color:var(--accent)">'+Math.floor(state.score/10)+'</div><div class="label">Xu nhận được</div></div>'+
        '</div><div class="result-buttons"><button class="result-btn secondary" id="btn-home">🏠 Menu</button>'+
        '<button class="result-btn primary" id="btn-replay">🔄 Chơi lại</button></div></div>';
        document.getElementById('btn-home').onclick=function(){ state.screen='lobby'; renderLobby(); };
        document.getElementById('btn-replay').onclick=function(){ startGame(); }; }
      function startGame(){
        g.rounds=buildRounds(); g.round=0; g.correct=0;
        state.score=0; state.gameOver=false; state.screen='playing';
        g.startedAt=Date.now(); startRound(); }
      function startRound(){
        g.answered=false; g.timer=ROUND_TIME;
        if(typeof onRoundStart==='function') onRoundStart(cur());
        renderPlaying(); startTimer();
        if(typeof afterRender==='function') afterRender(cur()); }
      function startTimer(){ clearInterval(g.timerInt);
        g.timerInt=setInterval(function(){ g.timer=Math.max(0,g.timer-0.25);
          var el=document.getElementById('timer-display');
          if(el){ el.textContent=Math.ceil(g.timer)+'s';
            el.className='timer'+(g.timer<=10?' danger':''); }
          if(g.timer<=0){ clearInterval(g.timerInt); onTimeout(); } },250); }
      function onTimeout(){ if(g.answered||state.screen!=='playing') return;
        var c=cur();
        if(typeof handleTimeout==='function'){ handleTimeout(c); return; }
        answer(false,'⏱️ Hết giờ rồi! '+((c&&c.explain)||'')); }
      // Chấm một vòng: hiện giải thích để học, bấm Tiếp theo mới qua vòng sau.
      function answer(ok,explain,points){
        if(g.answered||state.screen!=='playing') return;
        g.answered=true; clearInterval(g.timerInt);
        if(ok){ g.correct++; state.score+=(points||100); }
        var sc=document.getElementById('score-num'); if(sc) sc.textContent=state.score;
        var body=document.getElementById('stage-body'); if(body) body.classList.add('locked');
        var fb=document.getElementById('feedback');
        if(fb){ fb.innerHTML=(ok?'🎉 <b>Đúng rồi!</b> ':'💡 <b>Cùng học nhé!</b> ')+explain;
          fb.className='feedback-box show '+(ok?'good':'bad'); }
        var nb=document.getElementById('btn-next');
        if(nb){ nb.textContent=(g.round>=g.rounds.length-1)?'🏁 Xem kết quả':'Tiếp theo ➜';
          nb.classList.add('show'); nb.focus(); } }
      function nextRound(){ g.round++;
        if(g.round>=g.rounds.length) finishGame(); else startRound(); }
      function finishGame(){
        state.screen='result'; clearInterval(g.timerInt);
        if(!state.gameOver){ state.gameOver=true;
          postToParent('game-over',{ score:state.score, correct:g.correct,
            totalQuestions:g.rounds.length,
            timeUsed:Math.round((Date.now()-g.startedAt)/1000),
            coinReward:Math.floor(state.score/10) }); }
        renderResult(); }
      function renderPlaying(){
        var c=cur(); if(!c){ finishGame(); return; }
        root.innerHTML=
        '<div class="header"><div class="title">'+GAME.icon+' '+GAME.title+'</div>'+
        '<div class="score-box">⭐ <span class="score-num" id="score-num">'+state.score+'</span></div>'+
        '<div class="timer" id="timer-display">'+Math.ceil(g.timer)+'s</div></div>'+
        '<div class="progress-bar"><div class="track"><div class="fill" style="width:'+
          Math.round((g.round+1)/g.rounds.length*100)+'%"></div></div>'+
        '<div class="label">Câu '+(g.round+1)+'/'+g.rounds.length+'</div></div>'+
        '<div class="stage"><div id="stage-body" style="display:flex;flex-direction:column;align-items:center;width:100%">'+
        renderStage(c)+'</div>'+
        '<div class="feedback-box" id="feedback"></div>'+
        '<button class="next-btn" id="btn-next">Tiếp theo ➜</button></div>';
        document.getElementById('btn-next').onclick=function(){ nextRound(); };
        if(typeof bindStage==='function') bindStage(c); }
      // Lưới đáp án 4 lựa chọn dùng chung cho các vòng trắc nghiệm.
      function optionsHtml(opts){
        return '<div class="options-grid">'+opts.map(function(o,i){
          return '<button class="option-btn" data-i="'+i+'">'+o+'</button>'; }).join('')+'</div>'; }
      function bindOptions(c){
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            answer(i===c.correct,c.explain); }; }); }


      var ROUND_TIME=30;
      var WORDS=[
        {en:'sun',vi:'mặt trời',emoji:'☀️'},{en:'moon',vi:'mặt trăng',emoji:'🌙'},
        {en:'star',vi:'ngôi sao',emoji:'⭐'},{en:'planet',vi:'hành tinh',emoji:'🪐'},
        {en:'rocket',vi:'tên lửa',emoji:'🚀'},{en:'earth',vi:'Trái Đất',emoji:'🌍'},
        {en:'rain',vi:'mưa',emoji:'🌧️'},{en:'snow',vi:'tuyết',emoji:'❄️'},
        {en:'cloud',vi:'đám mây',emoji:'☁️'},{en:'wind',vi:'gió',emoji:'💨'},
        {en:'rainbow',vi:'cầu vồng',emoji:'🌈'},{en:'storm',vi:'bão',emoji:'⛈️'}];
      function speak(text){
        try{
          if(!('speechSynthesis' in window)) return;
          window.speechSynthesis.cancel();
          var u=new SpeechSynthesisUtterance(text);
          u.lang='en-US'; u.rate=0.85;
          window.speechSynthesis.speak(u);
        }catch(e){} }
      function buildRounds(){
        return shuffle(WORDS).slice(0,10).map(function(w,i){
          var others=pick(WORDS.filter(function(x){return x.en!==w.en;}),3);
          var opts=shuffle([w].concat(others));
          return {word:w,mode:(i%2===0)?'picture':'listen',
            opts:opts.map(function(o){return esc(o.en);}),
            correct:opts.map(function(o){return o.en;}).indexOf(w.en),
            explain:'<b>'+w.en+'</b> nghĩa là '+w.vi+' '+w.emoji+'. Đọc theo nhé: "'+w.en+'"!'}; }); }
      function renderStage(c){
        var top = c.mode==='picture'
          ? '<div class="word-card"><div class="w-emoji">'+c.word.emoji+'</div>'+
            '<div class="w-vi">'+esc(c.word.vi)+'</div></div>'+
            '<div class="big-text">Từ tiếng Anh nào nghĩa là "'+esc(c.word.vi)+'"?</div>'
          : '<div class="word-card"><div class="w-emoji">🎧</div>'+
            '<div class="w-vi">Nghe và chọn từ đúng</div></div>'+
            '<button class="action-btn" id="btn-listen" style="margin-bottom:14px">🔊 Nghe phát âm</button>';
        return '<div class="badge">🚀 Tiếng Anh — Vũ trụ &amp; Thời tiết</div>'+top+
        optionsHtml(c.opts); }
      function afterRender(c){ if(c.mode==='listen') speak(c.word.en); }
      function bindStage(c){
        var lb=document.getElementById('btn-listen');
        if(lb) lb.onclick=function(){ speak(c.word.en); };
        document.querySelectorAll('.option-btn').forEach(function(btn){
          btn.onclick=function(){ if(g.answered) return;
            var i=parseInt(btn.dataset.i,10);
            document.querySelectorAll('.option-btn').forEach(function(b,j){
              b.disabled=true;
              if(j===c.correct) b.classList.add('correct');
              else if(j===i) b.classList.add('wrong'); });
            speak(c.word.en);
            answer(i===c.correct,c.explain); }; }); }

      renderLobby();
      postToParent('ready');
    })();
  <\/script>
</body>
</html>
`};function p(e){return e?.fileName&&f[e.fileName]||null}var m=n(),h=(0,l.lazy)(()=>o(()=>import(`./PlayGameScreen-Dtu_M8om.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]))),g=(0,l.lazy)(()=>o(()=>import(`./HtmlGameLoader-CMna_niK.js`),__vite__mapDeps([17,1,2,3,4,5,18,8,12,9,7,10,6,11,13,14,15,16,19,20,21]))),_={key:null,schemaVersion:0,values:{}};function v({game:e,questions:t,players:n,playerName:o,onFinish:u,onQuit:f,onStateUpdate:v,template:y,userAuth:b,coopSession:x}){let[S,C]=(0,l.useState)(y||null),w=e?.templateId?typeof e.templateId==`string`?e.templateId:e.templateId?.$oid||String(e.templateId):null,[T,E]=(0,l.useState)(!!w);(0,l.useEffect)(()=>{if(!w){C(null),E(!1);return}let e=!0;return E(!0),r.get(w).then(t=>{e&&C(t||null)}).catch(()=>{e&&C(null)}).finally(()=>{e&&E(!1)}),()=>{e=!1}},[w]);let D=(0,l.useMemo)(()=>c({game:e,template:S}),[e,S]),[O,k]=(0,l.useState)(_),[A,j]=(0,l.useState)(null),M=e?._id?.toString()||e?.id||null,N=D&&M?`${M}:${D}`:null,P=!!N&&A!==N;(0,l.useEffect)(()=>{if(!N)return;let e=!0;return i.getConfig(M).then(t=>{if(!e)return;let n=t?.config;k(n&&n.key===D?n:{..._,key:D}),j(N)}).catch(()=>{e&&(k({..._,key:D}),j(N))}),()=>{e=!1}},[N,M,D]);let{html:F,loading:I}=a(S),L=d(S),R=p(S),z=L||R||F;return T||P||!(L||R)&&I?(0,m.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,m.jsx)(s,{label:`Đang tải trò chơi...`})}):z&&z.trim()!==``?(0,m.jsx)(`div`,{className:`relative flex-1 flex flex-col min-h-0`,children:(0,m.jsx)(l.Suspense,{fallback:(0,m.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,m.jsx)(s,{label:`Đang tải trò chơi...`})}),children:(0,m.jsx)(g,{htmlContent:z,game:e,questions:t,players:n,playerName:o,playMode:x?`multiplayer`:S?.playMode||`solo`,onFinish:u,onQuit:f,onStateUpdate:v,userAuth:b,coopSessionId:x?.sessionId,coopOpponent:x?{acceptedBy:x.fromUserId,acceptedByName:x.fromName}:null,gameKey:D,gameConfig:O})})}):(0,m.jsx)(l.Suspense,{fallback:(0,m.jsx)(`div`,{className:`flex-1 flex items-center justify-center bg-paper py-16`,children:(0,m.jsx)(s,{label:`Đang tải câu hỏi...`})}),children:(0,m.jsx)(h,{game:e,questions:t,onFinish:u})})}export{v as GamePlayRouter,v as default};
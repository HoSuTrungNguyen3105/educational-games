import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import { API_BASE, apiFetch, authService, myPetService, walletService, userService, gameProgressService, classService, gamePlayService, ticketService, uid } from "../../services/api.js";
import { trackTaskEvent, taskService } from "../../services/taskService.js";
import { socket, joinCoopRoom, getCoopInstanceId } from "../../socket/socket.js";
import { SOCKET_EVENTS } from "../../socket/socket.events.js";
import { addPetExp } from "../../pet/petApi.js";
import CoopInvitePanel from "../../components/CoopInvitePanel.jsx";
import AiExplainTrigger from "../../components/ai/AiExplainTrigger.jsx";
import GameHud from "./GameHud.jsx";
import { normalizeGameResult, normalizeGameProgress } from "./gameResult.js";
import { injectGameConfig } from "./injectGameConfig.js";
import { injectAnswerBridge } from "./injectAnswerBridge.js";
import { injectDressUpAvatar } from "./injectDressUpAvatar.js";
import { renderDressUpSvg, resolveOutfit } from "../../lib/dressUpAvatar.js";

/**
 * HtmlGameLoader - Renders a self-contained HTML game in an iframe.
 * Includes CoopInvitePanel for multiplayer mode selection + invite flow.
 *
 * Communication via postMessage:
 *
 * React → iframe: { type: "init", data: { gameId, playerName, questions, apiBase, userCoins, authToken, playMode, gameMode, gameConfig, savedProgress, loggedIn } }
 * React → iframe: { type: "progress", data: { level, progress, state } | null }
 * React → iframe: { type: "progress-saved", data: { ok, level } }
 * React → iframe: { type: "opponent-move", data: { ... } }
 * React → iframe: { type: "invite-accepted", data: { acceptedBy, acceptedByName, sessionId } }
 * React → iframe: { type: "multiplayer-start", data: { opponent, sessionId } }
 * React → iframe: { type: "game-joined", data: { ok, gameId, sessionId } }
 *
 * iframe → React: { type: "ready" }
 * iframe → React: { type: "bridge-ready" }
 * iframe → React: { type: "show-coop-panel" }
 * iframe → React: { type: "answer-recorded", data: { questionId } }
 * iframe → React: { type: "save-progress", data: { level, progress, state } }   ← lưu màn chơi
 * iframe → React: { type: "get-progress" }                                    ← xin tiến độ
 * iframe → React: { type: "search-user", data: { query } }
 * iframe → React: { type: "invite-user", data: { toUserId, gameId, gameName, gameCode } }
 * iframe → React: { type: "game-move", data: { ... } }
 * iframe → React: { type: "game-over", data: { score, timeUsed, coinReward } }
 * iframe → React: { type: "state-update", data: { ... } }
 * iframe → React: { type: "outfit-save", data: { scope: "avatar"|"pet", value, updatedAt } }
 * React → iframe: { type: "outfit-saved", data: { ok, scope, value, updatedAt } }
 * iframe → React: { type: "quit" }
 *
 * init còn mang `avatar` + `pet` (bộ đồ đã lưu trong hồ sơ /api/auth/me) để game
 * tạo avatar nạp vào.
 */
export default function HtmlGameLoader({
  htmlContent, game, questions, players, playerName,
  playMode, onFinish, onQuit, onStateUpdate, userAuth,
  coopSessionId, coopOpponent, onCoopReady, gameKey, gameConfig,
}) {
  const iframeRef = useRef(null);
  const [showCoopPanel, setShowCoopPanel] = useState(false);
  const [coopMode, setCoopMode] = useState(playMode || "solo");
  const [pendingOpponent, setPendingOpponent] = useState(coopOpponent || null);
  // null = chưa biết số xu (ví đang tải) → GameHud hiện "…" thay vì 0.
  // Có sẵn số xu trong phiên đăng nhập thì dùng ngay làm giá trị đầu.
  const [hudCoins, setHudCoins] = useState(
    () => (typeof userAuth?.user?.coins === "number" ? userAuth.user.coins : userAuth?.user ? null : 0)
  );
  const [petMessage, setPetMessage] = useState("Chúc bạn chơi vui vẻ!");
  // Game tự render header (stats/pet) thì tắt HUD nổi của app để không trùng lặp
  const [hudHidden, setHudHidden] = useState(false);
  // Câu trả lời game HTML báo lên (EG_ANSWER). Server sẽ chấm lại từ đây.
  const answersRef = useRef([]);
  // Nước start gần nhất của đồng đội: iframe tải lại / lỡ nhịp postMessage
  // thì phát lại sau init và mỗi nhịp hỏi trạng thái, guest không kẹt sảnh.
  const lastStartRef = useRef(null);
  // playId: khóa idempotency để double-submit không cộng XP hai lần.
  // Gán lại mỗi lần game nạp (xem handleInit).
  const playIdRef = useRef(null);
  // game-over chỉ xử lí một lần mỗi ván: nhiều game báo trùng (chơi lại,
  // hết giờ + nộp cùng lúc) từng cộng vé/nhiệm vụ nhiều lần.
  const finishedPlayRef = useRef(null);
  const lastProgressRef = useRef(-1);

  const gameId = game?._id?.toString() || game?.id;
  const gameName = game?.name || "Trò chơi";
  const gameCode = game?.code || "";

  // Câu vừa trả lời, để học sinh mở được phần giải thích của AI ngay trong game.
  // Không chặn game: game HTML trong iframe vẫn chạy bình thường.
  const [aiQuestion, setAiQuestion] = useState(null);

  // Đáp án do EG_ANSWER trong iframe gửi lên. Game cũ không dùng bridge thì
  // mảng này rỗng → server chấm từ answers rỗng (không câu nào đúng).
  const recordAnswer = useCallback((questionId, value, timeSpent) => {
    if (questionId == null) return;
    const id = String(questionId);
    const list = answersRef.current;
    const idx = list.findIndex(a => a.questionId === id);
    const entry = { questionId: id, value: value ?? null, timeSpent: typeof timeSpent === "number" ? timeSpent : undefined };
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);

    // Chơi tới đâu lưu tiến độ tới đó: đã trả lời n/tổng câu của ván.
    // progress chuẩn hệ thống là tỉ lệ 0–1, Trang của bé đổi sang %.
    if (gameId && userAuth?.user && (questions || []).length > 0) {
      gameProgressService.upsertGame(gameId, {
        progress: Math.min(1, list.length / questions.length),
        gameName,
      }).catch(() => {});
    }
    const q = (questions || []).find(x => String(x?.id) === id);
    setAiQuestion({
      questionId: id,
      value: entry.value,
      content: q?.content || q?.question || null,
    });
  }, [questions, gameId, gameName, userAuth]);

  // Nhúng config của riêng game này vào HTML trước khi nạp vào iframe
  const injectedHtml = useMemo(() => {
    if (!htmlContent) return htmlContent;
    const withConfig = gameKey ? injectGameConfig(htmlContent, { key: gameKey, config: gameConfig }) : htmlContent;
    const withBridge = injectAnswerBridge(withConfig);
    // Chỉ 2 game tạo avatar mới có marker EG_DRESSUP_HOST nên mới được tiêm data SVG.
    return injectDressUpAvatar(withBridge);
  }, [htmlContent, gameKey, gameConfig]);

  useEffect(() => {
    if (!socket.connected && userAuth?.user) {
      // With BFF, auth is via HttpOnly cookie, no need to set socket.auth
      socket.connect();
    }
  }, [userAuth?.user]);

  const handleInit = useCallback(async () => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;
    // Mỗi lần game nạp lại = 1 lượt chơi mới → reset đáp án và khóa idempotency.
    answersRef.current = [];
    playIdRef.current = uid("play");
    finishedPlayRef.current = null;
    lastProgressRef.current = -1;
    setAiQuestion(null);
    const playerNames = (players || []).map(p => (typeof p === "string" ? p : p?.name)).filter(Boolean);

    // Giá trị đầu từ phiên đăng nhập (nếu có); ví thật nạp ở dưới sẽ ghi đè.
    let userCoins = typeof userAuth?.user?.coins === "number" ? userAuth.user.coins : 0;
    let userStars = typeof userAuth?.user?.stars === "number" ? userAuth.user.stars : 0;
    let spinsLeft = 3;
    let authToken = null;
    let userId = null;
    let loadout = null;
    let avatarSvg = null;
    // Bộ đồ avatar + thú cưng đã lưu trong hồ sơ (PUT/GET /api/auth/me).
    let profileAvatar = null;
    let profilePet = null;
    // Tiến độ đã lưu (màn chơi hiện tại + state tuỳ chọn) để game render đúng màn
    let savedProgress = null;

    try {
      if (gameId) {
        const progress = await gameProgressService.getGame(gameId);
        if (progress?.loadout) loadout = progress.loadout;
        if (progress && (progress.level > 1 || progress.gameState)) {
          savedProgress = {
            level: Number(progress.level) || 1,
            progress: Number(progress.progress) || 0,
            gamesPlayed: Number(progress.gamesPlayed) || 0,
            state: progress.gameState || null,
            lastPlayedAt: progress.lastPlayedAt || null,
          };
        }
      }
    } catch { /* ignore */ }

    if (userAuth?.user) {
      // Token game và ví nạp ĐỘC LẬP: trước đây chung một try nên
      // getGameToken lỗi là ví không bao giờ được gọi → game nhận
      // xu/sao 0/0 dù tài khoản có số dư thật.
      try {
        // Get short-lived token for game iframe from BFF
        const gameTokenRes = await authService.getGameToken();
        authToken = gameTokenRes?.token || null;
        userId = gameTokenRes?.userId || userAuth.user?.id;
      } catch { /* ignore */ }
      try {
        const wallet = await walletService.get();
        if (typeof wallet?.coins === "number") userCoins = wallet.coins;
        if (typeof wallet?.stars === "number") userStars = wallet.stars;
        setHudCoins(userCoins);
        try {
          const taskData = await taskService.getTasks("DAILY");
          const spinTask = (taskData?.tasks || []).find(t => t.code === "SPIN_WHEEL");
          if (spinTask) spinsLeft = taskData.spinsLeft ?? Math.max(0, spinTask.target - (spinTask.progress || 0));
        } catch { /* ignore */ }
        try {
          // Hồ sơ thật từ API — authService.me() là phiên BFF không có avatar.
          const me = await userService.getProfile();
          profileAvatar = me?.avatar || null;
          // /auth/me không còn kèm pet (#278) — diện mạo thú cưng đọc ở
          // API riêng, cùng nguồn với trang Hồ sơ để game hiện đồng nhất.
          const myPet = await myPetService.get().catch(() => null);
          profilePet = myPet?.look || null;
        } catch { /* ignore */ }
        // Avatar gửi cho game = SVG bộ đồ trong hồ sơ, KHÔNG gọi /api/avatar/*.
        // Bỏ vỏ <svg> để game bọc lại bằng viewBox 512×700 như trước.
        try {
          const outfit = resolveOutfit(profileAvatar, profilePet, { serverIsTruth: true });
          const inner = renderDressUpSvg("avatar", outfit.avatar.value)
            .replace(/^<svg[^>]*>/, "")
            .replace(/<\/svg>$/, "");
          if (inner) avatarSvg = inner;
        } catch { /* ignore */ }
      } catch {
        // Ví tải lỗi: chốt HUD về giá trị phiên (hoặc 0) thay vì "…" mãi.
        setHudCoins(userCoins);
      }
    }

    const effectivePlayMode = coopMode || playMode || "solo";

    iframe.contentWindow.postMessage(
      {
        type: "init",
        data: {
          gameId,
          playerName: playerName || "Player",
          players: playerNames,
          questions: questions || [],
          apiBase: API_BASE,
          playMode: effectivePlayMode,
          questionsTotal: questions?.length || 0,
          userCoins,
          coins: userCoins,
          userStars,
          stars: userStars,
          spinsLeft,
          authToken,
          userId,
          loadout,
          avatarSvg,
          avatar: profileAvatar,
          pet: profilePet,
          gameName,
          gameCode,
          sessionId: coopSessionId || null,
          instanceId: getCoopInstanceId(),
          opponent: pendingOpponent || null,
          gameKey: gameKey || null,
          gameConfig: gameConfig || null,
          // Game tự sinh nội dung từ config (gameMode = "custom") không dùng questions
          gameMode: game?.gameMode || "quiz",
          // Tiến độ đã lưu → game render đúng màn đang chơi dở
          savedProgress,
          loggedIn: !!userAuth?.user,
        }
      },
      "*"
    );
    // Iframe vừa (tải) lại mà đồng đội đã bắt đầu: phát lại start ngay
    // sau init, không chờ nhịp hỏi trạng thái kế tiếp.
    if (lastStartRef.current) {
      iframe.contentWindow.postMessage(
        { type: "opponent-move", data: { ...lastStartRef.current, replayed: true } },
        "*"
      );
    }
  }, [game, playerName, questions, players, playMode, userAuth, coopMode, coopSessionId, pendingOpponent, gameKey, gameConfig]);

  const postToIframe = useCallback((msg) => {
    const iframe = iframeRef.current;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(msg, "*");
    }
  }, []);

  const handleSearchUser = useCallback(async (query) => {
    try {
      const results = await userService.searchDirectory(query);
      postToIframe({ type: "search-results", data: { users: results || [] } });
    } catch (e) {
      console.error("[HtmlGameLoader] Search error:", e);
      postToIframe({ type: "search-results", data: { users: [] } });
    }
  }, [postToIframe]);

  const handleInviteUser = useCallback(async (data) => {
    if (!data) return;
    const { toUserId, gameName: gName, gameCode: gCode } = data;
    const payload = {
      toUserId,
      gameId,
      gameName: gName || gameName,
      gameCode: gCode || gameCode,
    };
    // HTTP API trước để tạo notification + push (kể cả khi target offline / socket chưa connect).
    // API lỗi thì DỪNG, không emit socket và không báo "đã gửi" giả.
    try {
      await apiFetch("/game-invites", { method: "POST", body: payload });
    } catch (e) {
      console.error("[HtmlGameLoader] game-invites API error:", e.message);
      postToIframe({ type: "invite-sent", data: { ok: false, toUserId, error: e.message } });
      return;
    }
    // Socket realtime cho target đang online
    if (socket.connected) {
      socket.emit(SOCKET_EVENTS.GAME_INVITE_SEND, payload);
    } else {
      try { socket.connect(); } catch { /* ignore */ }
      setTimeout(() => {
        if (socket.connected) socket.emit(SOCKET_EVENTS.GAME_INVITE_SEND, payload);
      }, 500);
    }
    postToIframe({ type: "invite-sent", data: { ok: true, toUserId } });
  }, [gameId, gameName, gameCode, postToIframe]);

  const handleGameMove = useCallback((data) => {
    if (!data) return;
    // Coop 2 máy: có session của lời mời → gửi qua bridge coop (room riêng
    // theo sessionId, server kiểm tra host/guest). Không có session thì
    // giữ đường cũ theo gameId (game đối kháng lớp học).
    const sessionId = pendingOpponent?.sessionId || coopSessionId;
    if (sessionId) {
      if (!socket.connected) socket.connect();
      socket.emit(SOCKET_EVENTS.COOP_MOVE, { sessionId, move: { ...data, instanceId: getCoopInstanceId(), playerName: data.playerName || playerName || undefined } });
    } else {
      socket.emit(SOCKET_EVENTS.GAME_MOVE, { gameId, ...data });
    }
  }, [gameId, pendingOpponent, coopSessionId, playerName]);

  const handleXoMove = useCallback((data) => {
    if (!data) return;
    const sessionId = pendingOpponent?.sessionId || coopSessionId;
    if (!sessionId) return;
    socket.emit(SOCKET_EVENTS.XO_MOVE, { sessionId, row: data.row, col: data.col });
  }, [pendingOpponent, coopSessionId]);

  const handleXoRematch = useCallback(() => {
    const sessionId = pendingOpponent?.sessionId || coopSessionId;
    if (!sessionId) return;
    socket.emit(SOCKET_EVENTS.XO_REMATCH, { sessionId });
  }, [pendingOpponent, coopSessionId]);

  const handleJoinByCode = useCallback((data) => {
    if (!data) return;
    if (!socket.connected && userAuth?.user) {
      // With BFF, auth is via HttpOnly cookie
      socket.connect();
    }
    socket.emit(SOCKET_EVENTS.GAME_JOIN_BY_CODE, { code: data.code });
    setTimeout(() => {
      if (!socket.connected && userAuth?.user) {
        socket.emit(SOCKET_EVENTS.GAME_JOIN_BY_CODE, { code: data.code });
      }
    }, 1500);
  }, [userAuth?.user]);

  const handleRequestClasses = useCallback(async (requestId) => {
    try {
      const classes = await classService.list();
      postToIframe({ type: "classes-data", requestId, data: { classrooms: classes || [] } });
    } catch (e) {
      console.error("[HtmlGameLoader] request-classes error:", e);
      postToIframe({ type: "classes-data", requestId, data: { error: "Không thể tải danh sách lớp học", classrooms: [] } });
    }
  }, [postToIframe]);

  const handleRequestStudents = useCallback(async (classId, requestId) => {
    try {
      const students = await classService.getStudents(classId);
      postToIframe({ type: "students-data", requestId, data: { students: students || [] } });
    } catch (e) {
      console.error("[HtmlGameLoader] request-students error:", e);
      postToIframe({ type: "students-data", requestId, data: { error: "Không thể tải danh sách học sinh", students: [] } });
    }
  }, [postToIframe]);

  useEffect(() => {
    const onMessage = (e) => {
      // Chỉ tin message đến từ đúng iframe game này — chặn mọi script khác
      // trên trang (hoặc iframe khác) giả mạo "add-coins", "game-over"...
      if (e.source !== iframeRef.current?.contentWindow) return;

      const msg = e.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.source === "game" && msg.type) {
        const gId = gameId || msg.data?.gameId;
        trackTaskEvent(msg.type, { gameId: gId, ...msg.data }).catch(() => {});
        return;
      }

      if (msg.type === "ready" || msg.type === "bridge-ready") {
        handleInit();
      } else if (msg.type === "show-coop-panel") {
        setShowCoopPanel(true);
      } else if (msg.type === "answer" || msg.type === "answer-recorded") {
        // Game HTML báo đã trả lời 1 câu — giữ lại để server chấm lại.
        const d = msg.data || {};
        recordAnswer(d.questionId ?? d.id, d.value ?? d.answer, d.timeSpent);
      } else if (msg.type === "check-answer") {
        const d = msg.data || {};
        gameService.answer(d.questionId, d.value)
          .then((res) => postToIframe({ type: "check-answer-result", data: { requestId: d.requestId, correct: !!res?.correct, points: res?.points || 0 } }))
          .catch(() => postToIframe({ type: "check-answer-result", data: { requestId: d.requestId, correct: false, points: 0, error: true } }));
      } else if (msg.type === "answers") {
        const list = Array.isArray(msg.data?.answers) ? msg.data.answers : [];
        for (const a of list) recordAnswer(a?.questionId, a?.value, a?.timeSpent);
      } else if (msg.type === "save-progress") {
        // Game báo "đang ở màn nào" → lưu để vào lại render đúng màn.
        // payload: { level, progress, state, experience?, gamesPlayedDelta? }
        const d = msg.data || {};
        if (!gameId || !userAuth?.user) {
          postToIframe({ type: "progress-saved", data: { ok: false, reason: "not-logged-in" } });
        } else {
          const patch = {};
          if (d.level != null) patch.level = Math.max(1, Math.floor(Number(d.level) || 1));
          if (d.progress != null) { const raw = Number(d.progress) || 0; patch.progress = Math.max(0, Math.min(1, raw > 1 ? raw / 100 : raw)); }
          if (d.experience != null) patch.experience = Math.max(0, Math.floor(Number(d.experience) || 0));
          if (d.state !== undefined) patch.gameState = d.state;
          gameProgressService.upsertGame(gameId, patch)
            .then(() => postToIframe({ type: "progress-saved", data: { ok: true, level: patch.level } }))
            .catch((e) => {
              console.error("[HtmlGameLoader] Lưu tiến độ lỗi:", e);
              postToIframe({ type: "progress-saved", data: { ok: false, reason: e.message } });
            });
        }
      } else if (msg.type === "get-progress") {
        // Game chủ động hỏi lại tiến độ (dùng khi chuyển màn)
        if (!gameId || !userAuth?.user) {
          postToIframe({ type: "progress", data: null });
        } else {
          gameProgressService.getGame(gameId)
            .then((p) => postToIframe({
              type: "progress",
              data: p ? { level: Number(p.level) || 1, progress: Number(p.progress) || 0, state: p.gameState || null } : null
            }))
            .catch(() => postToIframe({ type: "progress", data: null }));
        }
      } else if (msg.type === "add-coins") {
        const amount = msg.data?.amount || 0;
        if (amount > 0 && userAuth?.user) {
          // Qua endpoint có trần/ngày — iframe không thể spam vô hạn.
          gamePlayService.rewardCoins(amount).then(res => {
            postToIframe({ type: "coins-added", data: { success: true, coins: res?.coins ?? 0 } });
            setHudCoins(res?.coins ?? 0);
            setPetMessage(`🎉 Tuyệt vời! +${amount} coin`);
            // Pet: cộng EXP qua API (petApi tự lưu cache + fallback offline)
            addPetExp(Math.min(10, amount), { correct: 1 });
            onStateUpdate?.({ coins: res?.coins ?? 0 });
          }).catch(() => {
            postToIframe({ type: "coins-added", data: { success: false } });
          });
        }
      } else if (msg.type === "spin-wheel") {
        if (userAuth?.user) {
          trackTaskEvent("SPIN", {}).then(res => {
            const spinTask = res?.completedTasks?.find(t => t.code === "SPIN_WHEEL");
            const newSpinsLeft = spinTask ? Math.max(0, 3 - (spinTask.progress || 0)) : undefined;
            postToIframe({ type: "spin-tracked", data: { success: true, spinsLeft: newSpinsLeft } });
          }).catch(() => {
            postToIframe({ type: "spin-tracked", data: { success: false } });
          });
        }
      } else if (msg.type === "exchange-stars") {
        if (userAuth?.user) {
          walletService.exchange("starToCoin")
            .then(d => {
              postToIframe({ type: "exchange-stars-result", data: { success: true, coins: d.coins || 0, stars: d.stars || 0, exchanged: d.gained || 0 } });
              if (d.coins) onStateUpdate?.({ coins: d.coins });
            })
            .catch(() => {
              postToIframe({ type: "exchange-stars-result", data: { success: false } });
            });
        }
      } else if (msg.type === "save-loadout") {
        const loadoutData = msg.data?.loadout;
        if (loadoutData && gameId && userAuth?.user) {
          gameProgressService.upsertGame(gameId, { loadout: loadoutData }).catch(() => {});
        }
      } else if (msg.type === "outfit-save") {
        // Game tạo avatar (Tiệm thời trang cho Bé / Tiệm thay đồ thú cưng) đã lưu
        // bộ đồ vào máy, xin đẩy lên hồ sơ. Token nằm ở frame cha nên iframe
        // không cần tự gọi API.
        const d = msg.data || {};
        if (!userAuth?.user) {
          postToIframe({ type: "outfit-saved", data: { ok: false, scope: d.scope, reason: "not-logged-in" } });
        } else {
          const scope = d.scope === "pet" ? "pet" : "avatar";
          const body = { [scope]: d.value };
          apiFetch("/auth/me", { method: "PUT", body })
            .then((updated) => {
              // Server trả về `avatar` / `pet` dạng object phẳng kèm updatedAt.
              const saved = updated?.[scope];
              postToIframe({
                type: "outfit-saved",
                data: {
                  ok: true,
                  scope,
                  value: saved ?? d.value,
                  updatedAt: saved?.updatedAt ?? null,
                },
              });
            })
            .catch((e) => {
              console.error("[HtmlGameLoader] Lưu avatar lỗi:", e);
              postToIframe({ type: "outfit-saved", data: { ok: false, scope, reason: e.message } });
            });
        }
      } else if (msg.type === "game-progress" || msg.type === "answer-result") {
        // Tiến độ giữa ván (game học tập/coop chuẩn): lưu tỉ lệ 0–1 để
        // Trang của bé/phụ huynh thấy đang học tới đâu, bỏ qua nhịp trùng.
        const ratio = normalizeGameProgress(msg.data || {});
        if (userAuth?.user && gameId && ratio > 0 && Math.abs(ratio - lastProgressRef.current) >= 0.01) {
          lastProgressRef.current = ratio;
          gameProgressService.upsertGame(gameId, { progress: ratio, gameName }).catch(() => {});
        }
      } else if (msg.type === "game-over") {
        if (finishedPlayRef.current === playIdRef.current) return;
        finishedPlayRef.current = playIdRef.current;
        const data = msg.data || {};
        // Tính nhiệm vụ/báo cáo ngay tại loader (một lần mỗi ván): ván coop
        // kết thúc mà onFinish lỗi/không chạy thì tiến độ vẫn được ghi.
        if (userAuth?.user && gameId && lastStartRef.current?.__countedPlayId !== playIdRef.current) {
          if (lastStartRef.current) lastStartRef.current.__countedPlayId = playIdRef.current;
          trackTaskEvent("GAME_PLAYED", { gameId, score: data.score || 0 }).catch(() => {});
        }
        // Game có thể gửi kèm answers; nếu không thì lấy những gì EG_ANSWER đã ghi.
        const answers = Array.isArray(data.answers) && data.answers.length > 0
          ? data.answers
          : answersRef.current;
        const result = normalizeGameResult(data, answers.length);
        const { totalQuestions: total, correct, accuracy } = result;
        if (userAuth?.user && gameId) {
          gameProgressService.upsertGame(gameId, { progress: result.progress, gameName }).catch(() => {});
        }
        setPetMessage(
          total > 0 && correct / total >= 0.8
            ? "🌟 Giỏi quá! Tui tự hào về bạn!"
            : "💪 Khéo lắm! Hẹn gặp lại nha~"
        );

        // Ticket reward: cộng 1 vé khi thắng (accuracy >= 80%)
        if (userAuth?.user && total > 0 && accuracy >= 80) {
          ticketService.add(1).catch(e => console.error("[Ticket] Failed to add ticket:", e));
        }

        onFinish?.({
          score: result.score,
          correct,
          totalQuestions: total,
          timeUsed: result.timeUsed,
          coinReward: result.coinReward,
          accuracy,
          stars: result.stars,
          studentId: data.studentId || null,
          studentName: data.studentName || null,
          answers,
          playId: playIdRef.current,
          questionIds: (questions || []).map(q => q?.id).filter(Boolean),
        });
      } else if (msg.type === "state-update") {
        onStateUpdate?.(msg.data);
      } else if (msg.type === "quit") {
        onQuit?.();
      } else if (msg.type === "hide-hud") {
        setHudHidden(true);
      } else if (msg.type === "search-user") {
        handleSearchUser(msg.data?.query);
      } else if (msg.type === "invite-user") {
        handleInviteUser(msg.data);
      } else if (msg.type === "game-move") {
        handleGameMove(msg.data);
      } else if (msg.type === "xo-move") {
        handleXoMove(msg.data);
      } else if (msg.type === "xo-rematch") {
        handleXoRematch();
      } else if (msg.type === "join-by-code") {
        handleJoinByCode(msg.data);
      } else if (msg.type === "request-classes") {
        handleRequestClasses(msg.requestId);
      } else if (msg.type === "request-students") {
        handleRequestStudents(msg.data?.classId, msg.requestId);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [handleInit, onFinish, onQuit, onStateUpdate, handleSearchUser, handleInviteUser, handleGameMove, handleXoMove, handleXoRematch, handleJoinByCode, handleRequestClasses, handleRequestStudents, userAuth, postToIframe, gameId, recordAnswer, questions, postToIframe]);

  useEffect(() => {
    const onOpponentMove = (data) => {
      // Ack vào room coop: server xác nhận mình thật sự trong room; nếu
      // đồng đội đã bắt đầu trước khi mình vào, startMove là nước start
      // phát lại — đưa vào iframe để tự vào ván ngay (khách vào muộn).
      if (data?.kind === "coop-joined") {
        // Chỉ phát lại start của ĐỒNG ĐỘI: start của chính mình phát lại
        // khiến game ghi tên mình đè tên đồng đội (trùng tên 2 phía).
        if (data.started && data.startMove && (data.startedByInstance ? data.startedByInstance !== getCoopInstanceId() : String(data.startedBy || "") !== String(userAuth?.user?.id || ""))) {
          // PHẢI kèm playerId: thiếu nó iframe Quiz/Math/Memory/Nối Từ
          // lọc bỏ start phát lại, guest kẹt sảnh (test live 13/12).
          const start = { ...data.startMove, sessionId: data.sessionId, playerId: data.startedByInstance || data.startedBy || undefined, instanceId: data.startedByInstance || undefined, playerName: data.startedByName || "Bạn", replayed: true };
          lastStartRef.current = start;
          postToIframe({ type: "opponent-move", data: start });
        }
        return;
      }
      if (data?.kind === "coop-join-denied") return; // socket.js tự phục hồi + vào lại
      if (data?.kind === "start") lastStartRef.current = data;
      postToIframe({ type: "opponent-move", data });
    };

    const onInviteAccepted = (data) => {
      setPendingOpponent(data);
      setCoopMode("multiplayer");
      postToIframe({ type: "invite-accepted", data });
      postToIframe({ type: "multiplayer-start", data: { opponent: data, sessionId: data.sessionId } });
      postToIframe({ type: "init", data: { gameId, userId: userAuth?.user?.id, instanceId: getCoopInstanceId(), playerName: playerName || "Player", playMode: "multiplayer", gameName, gameCode, sessionId: data.sessionId, opponent: data } });
    };

    const onGameJoined = (data) => {
      if (data.ok) {
        setPendingOpponent({ acceptedByName: data.hostUserId });
        setCoopMode("multiplayer");
        postToIframe({ type: "game-joined", data });
        postToIframe({ type: "init", data: { gameId: data.gameId || gameId, userId: userAuth?.user?.id, instanceId: getCoopInstanceId(), playerName: playerName || "Player", playMode: "multiplayer", gameName, gameCode, sessionId: data.sessionId, opponent: { acceptedBy: data.hostUserId } } });
      } else {
        postToIframe({ type: "game-joined", data });
      }
    };

    // Presence theo session: đồng đội thật xuất hiện (kể cả khi vào sau
    // lúc mình đã ở lobby) → thay AI Bot bằng tên thật trong iframe.
    const onPresence = (data) => {
      if (coopSessionId && data?.sessionId !== coopSessionId) return; // session cũ
      // Host đã bắt đầu: chuyển start vào iframe qua đường presence
      // (đường dự phòng nếu nước start relay bị lỡ — guest kẹt sảnh
      // dù presence đủ 2 người, test live Render 13/12). Game tự bỏ
      // qua nếu đã playing hoặc start là của chính mình.
      if (data?.started && data?.startMove && (data.startedByInstance ? data.startedByInstance !== getCoopInstanceId() : String(data.startedBy || "") !== String(userAuth?.user?.id || ""))) {
        const start = { ...data.startMove, sessionId: data.sessionId, playerId: data.startedByInstance || data.startedBy, instanceId: data.startedByInstance || undefined, playerName: data.startedByName || "Bạn", replayed: true };
        lastStartRef.current = start;
        postToIframe({ type: "opponent-move", data: start });
      }
      const partner = data?.players?.find(p => p.name && (p.instanceId ? p.instanceId !== getCoopInstanceId() : String(p.userId || '') !== String(userAuth?.user?.id || '')));
      if (!partner) return;
      // Tín hiệu đồng đội THẬT đang trong phòng (presence), tách khỏi
      // invite-accepted (chỉ biết đã mời ai): game dùng để biết partner
      // ngoại tuyến/chưa vào mà cho AI Bot thay thay vì chờ vô hạn.
      postToIframe({ type: "opponent-move", data: { kind: "partner-joined", playerName: partner.name, sessionId: data.sessionId } });
      setPendingOpponent(prev => {
        if (prev?.acceptedByName === partner.name) return prev;
        const next = { ...(prev || {}), acceptedBy: partner.userId, acceptedByName: partner.name, sessionId: data.sessionId };
        postToIframe({ type: "invite-accepted", data: next });
        // Nhiều game chỉ bật coopMode ở multiplayer-start/init; thiếu nó
        // lobby kẹt "vs AI Bot" và emitCoopMove nuốt start (test 12/12).
        postToIframe({ type: "multiplayer-start", data: { opponent: next, sessionId: data.sessionId } });
        return next;
      });
      setCoopMode("multiplayer");
    };

    socket.on(SOCKET_EVENTS.SESSION_PRESENCE, onPresence);
    socket.on(SOCKET_EVENTS.GAME_MOVE, onOpponentMove);
    socket.on(SOCKET_EVENTS.COOP_MOVE, onOpponentMove);
    socket.on(SOCKET_EVENTS.GAME_INVITE_ACCEPTED, onInviteAccepted);
    socket.on(SOCKET_EVENTS.GAME_JOINED, onGameJoined);

    const onXoSync = (data) => postToIframe({ type: "xo-sync", data });
    const onXoMoveResult = (data) => postToIframe({ type: "xo-move-result", data });
    const onXoResult = (data) => postToIframe({ type: "xo-result", data });
    socket.on(SOCKET_EVENTS.XO_SYNC, onXoSync);
    socket.on(SOCKET_EVENTS.XO_MOVE_RESULT, onXoMoveResult);
    socket.on(SOCKET_EVENTS.XO_RESULT, onXoResult);

    return () => {
      socket.off(SOCKET_EVENTS.SESSION_PRESENCE, onPresence);
      socket.off(SOCKET_EVENTS.GAME_MOVE, onOpponentMove);
      socket.off(SOCKET_EVENTS.COOP_MOVE, onOpponentMove);
      socket.off(SOCKET_EVENTS.GAME_INVITE_ACCEPTED, onInviteAccepted);
      socket.off(SOCKET_EVENTS.GAME_JOINED, onGameJoined);
      socket.off(SOCKET_EVENTS.XO_SYNC, onXoSync);
      socket.off(SOCKET_EVENTS.XO_MOVE_RESULT, onXoMoveResult);
      socket.off(SOCKET_EVENTS.XO_RESULT, onXoResult);
    };
  }, [postToIframe, gameId, playerName, gameName, gameCode, coopSessionId, userAuth?.user?.id]);

  // Xin đồng bộ lại bàn cờ XO từ server khi vừa vào trận và mỗi khi socket
  // reconnect (mất mạng / tải lại) — tránh ván đấu bị "mất trắng" phía
  // client trong khi server vẫn còn giữ trạng thái chuẩn.
  useEffect(() => {
    const sessionId = pendingOpponent?.sessionId || coopSessionId;
    if (!sessionId) return;
    const requestSync = () => socket.emit(SOCKET_EVENTS.XO_SYNC_REQUEST, { sessionId });
    requestSync();
    socket.on("connect", requestSync);
    return () => socket.off("connect", requestSync);
  }, [pendingOpponent, coopSessionId]);

  // Vào room coop của session (bridge 2 máy) ngay khi biết sessionId và
  // mỗi khi socket reconnect — server chỉ nhận host/guest của session.
  useEffect(() => {
    const sessionId = pendingOpponent?.sessionId || coopSessionId;
    if (!sessionId) return;
    // ready=true: đã ở lobby trong game — phòng chờ của đồng đội hiện
    // "✅ sẵn sàng" qua game:presence, không còn cảnh chủ phòng thấy
    // "1 người" trong khi đồng đội đã chờ ở lobby.
    // joinCoopRoom: có ack, tự đăng ký lại khi reconnect và tự nối lại
    // với phiên BFF mới nếu server từ chối (danh tính socket cũ/ẩn danh).
    joinCoopRoom(sessionId, true, playerName);
    // Tự phục hồi chủ động: start là push một chiều, lỡ một nhịp (tab bị
    // treo, socket rớt đúng lúc host bấm, iframe tải lại) là guest kẹt
    // sảnh mãi dù presence đủ 2 người (test live 13/12 phòng JKGUDW).
    // Hỏi lại trạng thái mỗi 3 giây: server ack coop-joined kèm
    // started/startMove, loader chuyển vào iframe; đồng thời phát lại
    // start đã nhớ phòng iframe vừa tải lại mất listener. Game tự bỏ
    // qua khi đã playing nên nhịp này vô hại trong ván.
    const timer = setInterval(() => {
      joinCoopRoom(sessionId, true, playerName);
      if (lastStartRef.current) {
        postToIframe({ type: "opponent-move", data: { ...lastStartRef.current, replayed: true } });
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [pendingOpponent, coopSessionId, postToIframe, playerName]);

  useEffect(() => {
    if (coopSessionId && coopOpponent) {
      setPendingOpponent(coopOpponent);
      setCoopMode("multiplayer");
      postToIframe({ type: "invite-accepted", data: coopOpponent });
      postToIframe({ type: "multiplayer-start", data: { opponent: coopOpponent, sessionId: coopSessionId } });
      // Init lại kèm sessionId: iframe có thể đã render lobby (AI Bot) từ
      // init đầu chưa có session — init này chốt seed chung + tên đồng đội.
      postToIframe({ type: "init", data: { gameId, userId: userAuth?.user?.id, instanceId: getCoopInstanceId(), playerName: playerName || "Player", playMode: "multiplayer", gameName, gameCode, sessionId: coopSessionId, opponent: coopOpponent } });
    }
  }, [coopSessionId, coopOpponent]);

  const handleCoopModeSelected = useCallback((mode) => {
    if (mode === "solo") {
      setShowCoopPanel(false);
      setCoopMode("solo");
      postToIframe({ type: "mode-selected", data: { mode: "solo" } });
    }
    setCoopMode(mode);
  }, [postToIframe]);

  const handleCoopInviteAccepted = useCallback((data) => {
    setShowCoopPanel(false);
    setPendingOpponent(data);
    setCoopMode("multiplayer");
    postToIframe({ type: "invite-accepted", data });
    postToIframe({ type: "multiplayer-start", data: { opponent: data, sessionId: data.sessionId } });
    onCoopReady?.(data);
  }, [postToIframe, onCoopReady]);

  const handleCoopGameJoined = useCallback((data) => {
    setShowCoopPanel(false);
    setCoopMode("multiplayer");
    postToIframe({ type: "game-joined", data });
    onCoopReady?.(data);
  }, [postToIframe, onCoopReady]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const onLoad = () => {};
    iframe.addEventListener("load", onLoad);
    return () => iframe.removeEventListener("load", onLoad);
  }, [htmlContent]);

  if (!injectedHtml) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-paper">
        <p className="text-sm text-[#8A7C63]">Đang tải game...</p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-paper">
      {/* Thanh trạng thái nằm TRONG flow phía trên iframe (không phủ nổi):
          bản cũ absolute đè lên tiêu đề/header của game trong iframe
          (Vẽ Đoán/Xây Tháp/Săn Kho Báu...). Iframe flex-1 min-h-0 nhận
          phần chiều cao còn lại. */}
      {!hudHidden && (
        <GameHud
          coins={hudCoins}
          gameName={gameName}
          petMessage={petMessage}
          onQuit={onQuit}
        />
      )}
      <iframe
        ref={iframeRef}
        srcDoc={injectedHtml}
        /* PHẢI có allow-same-origin: nếu không, iframe chạy ở "opaque origin" và
           mọi thao tác localStorage bên trong game đều ném SecurityError. Điều đó
           làm hỏng 2 thứ cùng lúc:
             1. game-core.js gọi _loadState() lúc initCore() → lỗi ngay, không render card nào
             2. _saveState() không lưu được tiến độ
           Đánh đổi: game có cùng origin với trang cha nên script trong game về lý
           thuyết đọc được localStorage của app (chứa token). Chấp nhận được vì
           HTML game do admin tự soạn, cùng nguồn với app.
           allow-same-origin + allow-scripts là combo nguy hiểm với nội dung
           không tin cậy — không dùng 2 điều này cho template tải từ bên thứ ba. */
        sandbox="allow-scripts allow-same-origin allow-modals allow-pointer-lock"
        className="flex-1 min-h-0 w-full border-0"
        title={game?.title || "Game"}
      />
      <CoopInvitePanel
        gameId={gameId}
        gameName={gameName}
        gameCode={gameCode}
        visible={showCoopPanel}
        mode={coopMode}
        onModeSelected={handleCoopModeSelected}
        onInviteAccepted={handleCoopInviteAccepted}
        onGameJoined={handleCoopGameJoined}
        onClose={() => setShowCoopPanel(false)}
      />

      {/* AI Bạn Học: nút nổi xuất hiện sau khi học sinh đã trả lời ít nhất một câu.
          Không chặn game — iframe vẫn chạy, học sinh mở panel bất cứ lúc nào. */}
      {aiQuestion && !hudHidden && (
        <AiExplainTrigger
          gameId={gameId}
          questionId={aiQuestion.questionId}
          answer={aiQuestion.value}
          questionText={aiQuestion.content}
          label="🤖"
          className="fixed bottom-24 right-4 z-40 w-12 h-12 p-0 rounded-full text-xl
                     bg-ink text-paper border-0 shadow-xl hover:bg-ink2"
        />
      )}
    </div>
  );
}
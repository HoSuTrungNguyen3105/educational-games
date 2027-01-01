import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { uid, apiFetch, resultService, questionService, gameService, gameProgressService, gamePlayService, walletService, gameEventService, ticketService } from '../../services/api.js'
import { gameResultService } from '../../services/gameResultService.js'
import { useTemplate, useTemplates } from '../../lib/hooks.js'
import { gameThumbnail } from '../../lib/gameThumbnail.js'
import { rankMedal } from '../../lib/utils.js'
import { PrimaryButton, GhostButton, StampToken, TemplateThumb, Loader, ErrorState, EmptyState, Toast } from '../../components/ui'
import { EnterCodeModal } from '../../components/EnterCodeModal.jsx'
import ParentInviteModal from '../../components/ParentInviteModal.jsx'
import CoopRoomInvite from '../../components/CoopRoomInvite.jsx'
import { socket, joinCoopRoom, leaveCoopRoom, getCoopInstanceId, sendCoopEnter } from '../../socket/socket.js'
import { SOCKET_EVENTS } from '../../socket/socket.events.js'
import { useSocketEvent, useSocketConnected } from '../../socket/socket.listeners.js'
import { useGameStore } from '../../stores/game.store.js'
import { useChatStore } from '../../stores/chat.store.js'
import { useToastStore, toastFromItems } from '../../stores/toast.store.js'
import { Clapperboard, Gamepad2, KeyRound, Lock, PartyPopper, Rocket, Trophy, User, Users } from 'lucide-react'

const GamePlayRouter = lazy(() => import('../../games/_shared/GamePlayRouter.jsx'));

export default function StudentApp({ initialGame, coopSession, onExit, toast: toastProp, userAuth, onUserLogin, onUserLogout }) {
  // Toast tự lấy từ store để App không render lại khi có thông báo.
  const toastItems = useToastStore((s) => s.items);
  const toast = toastProp ?? toastFromItems(toastItems);
  const [screen, setScreen] = useState(() => {
    if (initialGame && userAuth?.user) return "waiting";
    return initialGame ? "name" : "join";
  });
  const [game, setGame] = useState(initialGame || null);
  const [questions, setQuestions] = useState([]);
  const [playerName, setPlayerName] = useState(userAuth?.user?.name || "");
  const [finalResult, setFinalResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [pendingInvite, setPendingInvite] = useState(null);
  // Nhận phiên coop ngay từ lần render đầu (khách: ParentPage/ParentDashboard
  // ghi edu_coop_session trước khi sang /play) — không chờ effect, và
  // KHÔNG xoá sessionStorage sau khi đọc: StudentApp remount (đổi route/
  // tải lại) vẫn giữ đúng sessionId, nếu không khách rơi về chơi một mình
  // với bot trong khi chủ phòng chờ ở room thật (test live 11/12).
  const [activeCoopSession, setActiveCoopSessionState] = useState(() => {
    if (coopSession?.sessionId) return coopSession;
    try {
      const stored = JSON.parse(sessionStorage.getItem("edu_coop_session") || "null");
      const gid = initialGame?._id?.toString() || initialGame?.id;
      if (stored?.sessionId && (!gid || String(stored.gameId) === String(gid))) {
        return {
          sessionId: stored.sessionId,
          fromUserId: stored.hostUserId || stored.fromUserId,
          fromName: stored.hostName || stored.fromName,
          gameCode: stored.gameCode,
        };
      }
    } catch { /* ignore */ }
    return coopSession || null;
  });
  const setActiveCoopSession = (next) => {
    setActiveCoopSessionState(next);
    try {
      if (next?.sessionId) {
        const gid = game?._id?.toString() || game?.id || initialGame?._id?.toString() || initialGame?.id;
        sessionStorage.setItem("edu_coop_session", JSON.stringify({
          sessionId: next.sessionId, gameId: gid,
          hostUserId: next.fromUserId, hostName: next.fromName,
          gameCode: next.gameCode,
        }));
      } else {
        sessionStorage.removeItem("edu_coop_session");
      }
    } catch { /* ignore */ }
  };

  // ── Cổng phụ huynh: tài khoản role "parent" chỉ XEM giới thiệu game,
  // không tự vào chơi. Chỉ mở khoá khi có HỌC SINH MỜI: (a) nhập đúng mã
  // game ở "Nhập mã vé" / màn hình khoá, (b) chấp nhận lời mời qua socket
  // từ học sinh, (c) nhập mã ở trang Góc phụ huynh (sessionStorage
  // edu_parent_invite). Khoá theo từng game.
  const isParent = userAuth?.user?.role === "parent";
  const [inviteGameId, setInviteGameId] = useState(() => {
    try { return sessionStorage.getItem("edu_parent_invite") || null; } catch { return null; }
  });
  const unlockByInvite = (g) => {
    const id = g?._id?.toString() || g?.id;
    if (!id) return;
    setInviteGameId(String(id));
    try { sessionStorage.setItem("edu_parent_invite", String(id)); } catch { /* ignore */ }
  };
  const currentGameId = game?._id?.toString() || game?.id;
  const parentLocked = Boolean(
    isParent && game && currentGameId && String(inviteGameId || "") !== String(currentGameId)
  );

  const resetStore = () => useGameStore.getState().resetGame();

  const templates = useTemplates();
  const tplIdOf = (g) => {
    if (!g?.templateId) return null;
    return typeof g.templateId === "string" ? g.templateId : g.templateId?.$oid || String(g.templateId);
  };
  const template = game ? templates.find(t => t._id === tplIdOf(game)) || null : null;
  const isPlayToWin = template ? template.type === "play-to-win" : game?.type === "play-to-win";
  const players = useGameStore(s => s.players);

  const restart = () => {
    resetStore();
    setScreen(initialGame && userAuth?.user ? "waiting" : initialGame ? "name" : "join");
    setGame(initialGame || null); setQuestions([]); setPlayerName(userAuth?.user?.name || ""); setFinalResult(null); setLeaderboard(null);
  };
  const goHome = () => { leaveCoopRoom(activeCoopSession?.sessionId); resetStore(); setActiveCoopSession(null); setGame(null); setQuestions([]); setFinalResult(null); setLeaderboard(null); onExit(); };

  const initChat = useChatStore((s) => s.init);
  const resetChat = useChatStore((s) => s.reset);
  const senderId = userAuth?.user?.id || null;
  const displayName = userAuth?.user?.name || playerName;
  const gameGid = game?._id?.toString() || game?.id;
  useEffect(() => {
    if (gameGid && senderId) {
      initChat(gameGid, senderId, displayName);
    }
    return () => resetChat();
  }, [gameGid, senderId, displayName]);

  useEffect(() => {
    const gid = initialGame?._id?.toString() || initialGame?.id;
    const currentGid = game?._id?.toString() || game?.id;
    if (initialGame && gid && gid !== currentGid) {
      setGame(initialGame);
      setQuestions([]);
      setScreen(userAuth?.user ? "waiting" : "name");
    }
  }, [initialGame, game, userAuth]);

  // Listen for game invite notifications via socket
  useEffect(() => {
    if (!userAuth?.user) return;

    const onInviteReceived = (data) => {
      setPendingInvite(data);
    };

    const onInviteAccepted = (data) => {
      if (data.gameId) {
        if (data.sessionId) {
          setActiveCoopSession({
            sessionId: data.sessionId,
            fromUserId: data.acceptedBy,
            fromName: data.acceptedByName,
          });
        }
        gameService.get(data.gameId).then(g => {
          if (g) {
            setGame(g);
            setQuestions([]);
            setScreen("waiting");
          }
        }).catch(() => { });
      }
    };

    socket.on(SOCKET_EVENTS.GAME_INVITE_RECEIVED, onInviteReceived);
    socket.on(SOCKET_EVENTS.GAME_INVITE_ACCEPTED, onInviteAccepted);

    return () => {
      socket.off(SOCKET_EVENTS.GAME_INVITE_RECEIVED, onInviteReceived);
      socket.off(SOCKET_EVENTS.GAME_INVITE_ACCEPTED, onInviteAccepted);
    };
  }, [userAuth]);

  const handleAcceptInvite = () => {
    if (!pendingInvite) return;
    socket.emit(SOCKET_EVENTS.GAME_INVITE_ACCEPTED, {
      fromUserId: pendingInvite.fromUserId,
      gameId: pendingInvite.gameId,
      sessionId: pendingInvite.sessionId,
    });
    if (pendingInvite.sessionId) {
      setActiveCoopSession({
        sessionId: pendingInvite.sessionId,
        fromUserId: pendingInvite.fromUserId,
        fromName: pendingInvite.fromName,
        gameCode: pendingInvite.gameCode,
      });
    }
    gameService.get(pendingInvite.gameId).then(g => {
      if (g) {
        unlockByInvite(g);
        setGame(g);
        setQuestions([]);
        setScreen("waiting");
      }
    }).catch(() => { });
    setPendingInvite(null);
  };

  // Vào phòng bằng MÃ PHÒNG (nhập ở EnterCodeModal): server đã ghi nhận
  // guest + báo cho chủ phòng — ở đây chỉ nhận phiên, mở khoá phụ huynh
  // (nếu là phụ huynh) và sang phòng chờ.
  const handleJoinInviteByCode = (session) => {
    if (!session?.gameId) return;
    setActiveCoopSession({
      sessionId: session.sessionId,
      fromUserId: session.hostUserId,
      fromName: session.hostName,
      gameCode: session.gameCode,
    });
    gameService.get(session.gameId).then(g => {
      if (g) {
        unlockByInvite(g);
        setGame(g);
        setQuestions([]);
        setScreen("waiting");
      }
    }).catch(() => { });
  };

  // Link mời coop (#/play/<gameId>?coop=<mã>): người nhận mở link là tự
  // vào đúng phòng. Chưa đăng nhập thì giữ mã, hiện nút đăng nhập; đăng
  // nhập xong effect này chạy lại và join luôn, không phải nhập mã tay.
  const [pendingCoopCode, setPendingCoopCode] = useState(() => {
    try {
      const hash = window.location.hash || "";
      const m = hash.match(/[?&]coop=([A-Za-z0-9]{4,10})/);
      if (m) {
        sessionStorage.setItem("edu_pending_coop_code", m[1].toUpperCase());
        return m[1].toUpperCase();
      }
      return sessionStorage.getItem("edu_pending_coop_code") || null;
    } catch { return null; }
  });
  const [coopJoinState, setCoopJoinState] = useState(""); // joining | error text
  useEffect(() => {
    if (!pendingCoopCode || !userAuth?.user) return;
    let cancelled = false;
    setCoopJoinState("joining");
    apiFetch("/game-invites/join-by-code", { method: "POST", body: { code: pendingCoopCode } })
      .then((joined) => {
        if (cancelled) return;
        try {
          sessionStorage.removeItem("edu_pending_coop_code");
          const clean = (window.location.hash || "").replace(/([?&])coop=[A-Za-z0-9]+&?/, "$1").replace(/[?&]$/, "");
          window.history.replaceState(null, "", clean || "#/");
        } catch { /* ignore */ }
        setPendingCoopCode(null);
        setCoopJoinState("");
        handleJoinInviteByCode(joined);
      })
      .catch((e) => {
        if (cancelled) return;
        try { sessionStorage.removeItem("edu_pending_coop_code"); } catch { /* ignore */ }
        setPendingCoopCode(null);
        setCoopJoinState(e?.message || "Chưa vào được phòng mời này.");
      });
    return () => { cancelled = true; };
    // handleJoinInviteByCode ổn định theo game hiện tại; chỉ chạy khi mã/user đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCoopCode, userAuth?.user?.id]);

  // Phụ huynh vào phòng từ Góc phụ huynh: ParentPage nhét phiên vào
  // sessionStorage trước khi chuyển sang /play/:id → nhận phiên ở đây.
  useEffect(() => {
    if (!game || activeCoopSession) return;
    try {
      const raw = sessionStorage.getItem("edu_coop_session");
      if (!raw) return;
      const stored = JSON.parse(raw);
      if (stored && String(stored.gameId) === String(currentGameId)) {
        setActiveCoopSession({
          sessionId: stored.sessionId,
          fromUserId: stored.hostUserId,
          fromName: stored.hostName,
          gameCode: stored.gameCode,
        });
        // Không xoá edu_coop_session: remount/tải lại vẫn cần sessionId.
      }
    } catch { /* ignore */ }
  }, [game, currentGameId, activeCoopSession]);

  const handleDeclineInvite = () => {
    if (!pendingInvite) return;
    socket.emit(SOCKET_EVENTS.GAME_INVITE_DECLINED, {
      fromUserId: pendingInvite.fromUserId,
    });
    setPendingInvite(null);
  };

  const handleFound = async (g) => {
    setGame(g);
    setQuestions([]);
    setScreen(userAuth?.user ? "waiting" : "name");
  };

  const handleStart = async () => {
    const gid = game?._id?.toString() || game?.id;
    // Game custom tự sinh nội dung từ config → không gọi API câu hỏi.
    // Play-to-win vẫn nạp câu hỏi: game quiz bị gỡ template sai (Khám Phá
    // Vũ Trụ) không có HTML nên PlayGameScreen cần câu hỏi thật — trước
    // đây vào thẳng với questions=[] làm crash "Ôi, có lỗi rồi" (12/12).
    // Game custom (học tập/coop đóng gói) vẫn nạp câu hỏi admin cấu hình
    // theo API: có câu thì game dùng câu API, chưa có thì game tự dùng bộ
    // câu tích hợp sẵn. Trước đây custom bỏ qua API nên admin sửa câu hỏi
    // không có tác dụng với các game này.
    const qs = await questionService.listByGame(gid).catch(() => []);
    setQuestions(Array.isArray(qs) ? qs : []); setScreen("play");
  };

  const handleFinish = async (sessionResult) => {
    const correct = sessionResult.correct || 0;
    const total = isPlayToWin ? 0 : questions.length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    let entry;
    if (userAuth?.user) {
      // Đã đăng nhập → chấm điểm ở server (không tin score/answers từ client).
      // playId giữ nguyên khi bấm chơi lại để không cộng XP hai lần cho 1 lượt.
      try {
        entry = await gamePlayService.complete({
          gameId: gameGid,
          playerName,
          playId: sessionResult.playId,
          answers: sessionResult.answers || [],
          questionIds: sessionResult.questionIds || null,
          clientScore: sessionResult.score,
          // Số câu đúng game tự đếm — server chỉ lưu ở field riêng khi ván
          // không chấm lại được (game HTML không gửi đáp án), cho bản đồ
          // nhiệt điểm mù tính ở mức chủ đề.
          clientCorrectAnswers: correct,
          timeUsed: sessionResult.timeUsed,
          gameType: isPlayToWin ? "play-to-win" : "play-to-learn",
          playMode: activeCoopSession ? "multiplayer" : (game?.playMode || "solo"),
        });
      } catch (err) {
        // Mất mạng giữa chừng (GĐ5): đưa kết quả vào hàng đợi offline để sync sau.
        // attemptId RIÊNG biệt với playId — nếu tái dùng playId, dòng verified:false
        // trong results sẽ nuốt luôn lượt chơi lại online của gamePlayService.
        if (!err.status || err.status >= 500) {
          gameResultService
            .submit({
              attemptId: `attempt-${sessionResult.playId}`,
              templateId: gameGid,
              gameVersion: 0,
              score: sessionResult.score || 0,
              details: {
                correct,
                total,
                durationMs: sessionResult.timeUsed || 0,
                completedAt: new Date().toISOString(),
              },
            })
            .catch(() => {});
          entry = { offlineQueued: true };
        } else {
          throw err;
        }
      }
      entry = entry || {};
      setFinalResult({
        ...entry,
        // Fallback: server trả totalQuestions=0 cho play-to-win
        totalQuestions: entry.totalQuestions ?? total,
        completionTime: entry.completionTime ?? sessionResult.timeUsed ?? 0,
        accuracy: entry.accuracy ?? accuracy,
      });
    } else {
      // Khách / chưa đăng nhập → giữ đường cũ (POST /api/results) như trước.
      entry = await resultService.submit({
        gameId: gameGid, playerId: uid("player"), playerName,
        gameType: isPlayToWin ? "play-to-win" : "play-to-learn",
        score: sessionResult.score, correctAnswers: correct,
        totalQuestions: total, accuracy,
        completionTime: sessionResult.timeUsed,
      });
      setFinalResult(entry);
    }

    if (userAuth?.user) {
      const evtBase = { gameId: gameGid, gameType: game?.code || gameGid };
      try {
        await gameEventService.send({ ...evtBase, event: "GAME_COMPLETED", score: sessionResult.score, won: correct > 0 });
        if (correct > 0) {
          await gameEventService.send({ ...evtBase, event: "GAME_WON", score: sessionResult.score, won: true });
        }
        if (total > 0) {
          await gameEventService.send({ ...evtBase, event: "QUESTION_ANSWERED", questionsAnswered: total });
        }
        if (correct > 0) {
          await gameEventService.send({ ...evtBase, event: "QUESTION_CORRECT", questionsCorrect: correct });
        }
        if (sessionResult.score > 0) {
          await gameEventService.send({ ...evtBase, event: "SCORE_ACHIEVED", score: sessionResult.score });
        }
      } catch (e) {
        console.error("[GameEvent] Failed to send events:", e);
      }
    }

    // Coin reward: game có thể tự yêu cầu (add-coins, đã qua endpoint có trần).
    // Ở đây chỉ xử lý phần coinReward mà game trả về kèm game-over.
    const coinReward = sessionResult.coinReward || 0;
    if (userAuth?.user && game?.code && (coinReward > 0 || (isPlayToWin && sessionResult.score > 0))) {
      try {
        // play-to-win không báo coinReward → dùng điểm làm mức thưởng như cũ,
        // giờ đã qua endpoint có trần/ngày nên không thể spam.
        const amount = coinReward > 0 ? coinReward : (sessionResult.score || 0);
        await gamePlayService.rewardCoins(amount);
        await gameProgressService.incrementPlay(game._id || game.id || game.code);
      } catch (e) {
        console.error("[Coin] Failed to save coin reward:", e);
      }
    }

    // Ticket reward: cộng 1 vé khi thắng (đúng > 0 và accuracy >= 80% hoặc play-to-win thắng)
    if (userAuth?.user && ((total > 0 && accuracy >= 80) || (isPlayToWin && sessionResult.score > 0))) {
      try {
        await ticketService.add(1);
      } catch (e) {
        console.error("[Ticket] Failed to add ticket reward:", e);
      }
    }

    setScreen("result");
  };

  const handleStateUpdate = async (data) => {
    if (!data || !isPlayToWin || !userAuth?.user) return;
    try {
      const newCoins = data.coins || 0;
      if (newCoins > 0) {
        const current = await walletService.get();
        const currentCoins = current?.coins || 0;
        const diff = newCoins - currentCoins;
        if (diff > 0) {
          await walletService.addCoins(diff);
        }
      }
    } catch (e) {
      console.error("[Coin] Failed to save state-update:", e);
    }
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <StudentTopBar onExit={goHome} userAuth={userAuth} pendingInvite={pendingInvite} onAcceptInvite={handleAcceptInvite} onDeclineInvite={handleDeclineInvite} />
      <main className="flex-1 flex flex-col">
        {pendingCoopCode && !userAuth?.user && (
          <div className="mx-4 mt-4 rounded-2xl bg-teal/10 border border-teal/30 px-4 py-3 flex flex-wrap items-center gap-3 justify-center text-center">
            <p className="text-sm text-ink">Bạn được mời vào phòng chơi cùng nhau (mã <b className="font-mono tracking-widest">{pendingCoopCode}</b>). Đăng nhập để vào phòng nhé!</p>
            <PrimaryButton onClick={onUserLogin}>Đăng nhập vào phòng</PrimaryButton>
          </div>
        )}
        {coopJoinState === "joining" && (
          <p className="mx-4 mt-4 text-center text-sm text-teal font-semibold">Đang vào phòng chơi cùng nhau…</p>
        )}
        {coopJoinState && coopJoinState !== "joining" && (
          <p className="mx-4 mt-4 text-center text-sm text-red-600">{coopJoinState}</p>
        )}
        {screen === "join" && <JoinGameScreen onFound={handleFound} onFoundViaCode={unlockByInvite} onInviteFound={handleJoinInviteByCode} />}
        {screen === "name" && game && !parentLocked && (
          <EnterNameScreen
            game={game}
            onBack={initialGame ? goHome : restart}
            onSubmit={async (name) => {
              setPlayerName(name);
              setScreen("waiting");
            }}
            userAuth={userAuth}
          />
        )}
        {screen === "waiting" && game && !parentLocked && (
          <WaitingRoomScreen game={game} playerName={playerName} coopSession={activeCoopSession}
            onStart={handleStart} userAuth={userAuth} onUserLogin={onUserLogin} onUserLogout={onUserLogout} onCoopSession={setActiveCoopSession} />
        )}
        {screen === "play" && game && !parentLocked && (isPlayToWin || game?.gameMode === "custom" || questions.length > 0) && (
          <Suspense fallback={<div className="flex-1 flex items-center justify-center py-16"><Loader label="Đang tải trò chơi..." /></div>}>
            <GamePlayRouter game={game} questions={questions} players={players} playerName={playerName} onQuit={goHome} onFinish={handleFinish} onStateUpdate={handleStateUpdate} template={template} userAuth={userAuth} coopSession={activeCoopSession} />
          </Suspense>
        )}
        {parentLocked && game && screen !== "join" && (
          <ParentLockScreen
            game={game}
            template={template}
            onInvite={handleJoinInviteByCode}
            onUnlock={(g) => {
              unlockByInvite(g);
              const nid = g?._id?.toString() || g?.id;
              if (String(nid) !== String(currentGameId)) {
                setGame(g);
                setQuestions([]);
                setScreen(userAuth?.user ? "waiting" : "name");
              }
            }}
            onExit={goHome}
          />
        )}
        {screen === "result" && finalResult && (
          <ResultScreen result={finalResult} onSeeLeaderboard={async () => { const r = await resultService.listByGame(gameGid); setLeaderboard(r); setScreen("leaderboard"); }} />
        )}
        {screen === "leaderboard" && leaderboard && <LeaderboardScreen results={leaderboard} playerName={playerName} onPlayAgain={restart} />}
      </main>
      <Toast toast={toast} />
    </div>
  );
}

export function StudentTopBar({ onExit, userAuth, pendingInvite, onAcceptInvite, onDeclineInvite }) {
  return (
    <div className="flex items-center justify-between px-3 md:px-6 py-2 md:py-3 border-b border-ink/5 shrink-0">
      <div className="flex items-center gap-1.5 min-w-0">
        <PartyPopper className="w-5 h-5 text-ticket" />
        <span className="font-display text-sm md:text-base text-ink truncate">Lớp Học Vui</span>
      </div>
      <div className="flex items-center gap-2">
        {/* Invite notification bell */}
        {pendingInvite && userAuth?.user && (
          <div className="relative">
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-ticket rounded-full animate-pulse"></div>
            <div className="note-card p-3 max-w-xs anim-pop shadow-lg border-ticket/30">
              <p className="text-xs text-[#8A7C63] mb-1 inline-flex items-center gap-1"><Gamepad2 className="w-3 h-3" /> Lời mời chơi game</p>
              <p className="text-sm font-semibold text-ink mb-2">
                <span className="text-ticket">{pendingInvite.fromName}</span> mời bạn chơi "{pendingInvite.gameName}"
              </p>
              <div className="flex gap-2">
                <PrimaryButton onClick={onAcceptInvite} className="flex-1 text-xs py-1.5">Chấp nhận</PrimaryButton>
                <GhostButton onClick={onDeclineInvite} className="flex-1 text-xs py-1.5">Từ chối</GhostButton>
              </div>
            </div>
          </div>
        )}
        <button onClick={onExit} className="text-xs md:text-sm text-[#8A7C63] hover:text-ink shrink-0 ml-2">Thoát</button>
      </div>
    </div>
  );
}

function JoinGameScreen({ onFound, onFoundViaCode, onInviteFound }) {
  const [games, setGames] = useState(null);
  const [error, setError] = useState(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const templates = useTemplates();

  const loadGames = async () => {
    setGames(null); setError(null);
    try {
      setGames(await gameService.list({ status: "published" }));
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => { loadGames(); }, []);

  return (
    <div className="flex-1 px-6 py-10">
      <div className="max-w-4xl mx-auto anim-pop">
        <div className="flex items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="font-display text-2xl md:text-3xl text-ink">Chọn trò chơi</h1>
            <p className="text-sm text-[#8A7C63] mt-1">Chọn một trò chơi để tham gia, hoặc nhập mã vé nếu bạn quên trò chơi ở đâu 😉</p>
          </div>
          <button onClick={() => setShowCodeModal(true)}
            className="shrink-0 note-card px-4 py-2.5 text-sm font-semibold text-ink flex items-center gap-2 hover:bg-ink/5 transition">
            <KeyRound className="w-4 h-4 text-ink/50" /> Nhập mã vé
          </button>
        </div>

        {games === null ? (
          <Loader label="Đang tải danh sách trò chơi..." />
        ) : error ? (
          <ErrorState title="Không tải được danh sách" subtitle={error} onRetry={loadGames} />
        ) : games.length === 0 ? (
          <EmptyState icon={<Gamepad2 />} title="Chưa có trò chơi nào" subtitle="Giáo viên chưa xuất bản trò chơi nào. Hãy thử nhập mã vé hoặc quay lại sau nhé!" />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {games.map(g => {
              const gid = g._id?.toString() || g.id;
              const tplId = g.templateId ? (typeof g.templateId === "string" ? g.templateId : g.templateId?.$oid || g.templateId) : null;
              const tpl = tplId ? templates.find(t => t._id === tplId) : templates.find(t => t.slug === g.template);
              return (
                <button key={gid} onClick={() => onFound(g)}
                  className="note-card p-5 text-left flex flex-col gap-3 hover:-translate-y-1 hover:shadow-[0_8px_0_rgba(0,0,0,0.1)] transition shadow-[0_3px_0_rgba(0,0,0,0.09)] group anim-pop bg-paper2">
                  <div className="flex items-center justify-between">
                    <TemplateThumb thumbnail={gameThumbnail(gid, g.name) || tpl?.thumbnail} name={tpl?.name || g.name} ring={tpl ? tpl.ring : "#1D2E4A"} size={46} />
                    <span className="font-mono text-[11px] text-[#8A7C63] bg-ink/5 rounded-full px-2.5 py-1">{g.code}</span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-ink leading-snug clamp-2">{g.name}</h3>
                    <p className="text-sm text-[#8A7C63] mt-1 clamp-2">{g.description}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#8A7C63] font-mono flex-wrap">
                    <span>{g.subject}</span><span>·</span>{g.questionsCount > 0 && (<><span>{g.questionsCount} câu hỏi</span><span>·</span></>)}<span>{g.playersCount} lượt chơi</span>
                  </div>
                  <div className="mt-auto pt-2">
                    <span className="inline-block text-sm font-semibold text-teal group-hover:translate-x-1 transition">Chơi ngay →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal nhập mã vé */}
      <EnterCodeModal open={showCodeModal} onClose={() => setShowCodeModal(false)} onFound={(g) => { onFoundViaCode?.(g); onFound(g); }} onInviteFound={onInviteFound} />
    </div>
  );
}

// Màn hình khoá cho phụ huynh: chỉ xem giới thiệu game, muốn chơi phải
// nhập MÃ GAME do học sinh đưa (đúng yêu cầu "học sinh mời mới được chơi").
function ParentLockScreen({ game, template, onUnlock, onExit, onInvite }) {
  const [showCodeModal, setShowCodeModal] = useState(false);
  const gameId = game?._id?.toString() || game?.id;
  return (
    <div className="flex-1 px-4 py-8 md:py-12">
      <div className="max-w-3xl mx-auto note-card p-5 md:p-7 anim-pop">
        <div className="flex flex-col sm:flex-row gap-5">
          <div className="shrink-0 mx-auto sm:mx-0">
            <TemplateThumb thumbnail={gameThumbnail(gameId, game.name) || template?.thumbnail} name={template?.name || game.name} ring={template ? template.ring : "#1D2E4A"} size={168} />
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h1 className="font-display text-2xl text-ink">{game.name}</h1>
            <p className="text-sm text-ink/50 mt-0.5">
              {[game.subject, game.topic].filter(Boolean).join(" · ") || "Trò chơi học tập"}
            </p>
            <p className="text-sm text-ink/70 mt-3 leading-relaxed">
              {game.description || "Trò chơi học tập trên EduPlay — bé chọn trò chơi, trả lời câu hỏi và nhận xu thưởng khi làm đúng."}
            </p>
            <p className="text-xs text-ink/45 mt-3">
              {game.questionsCount > 0 ? `${game.questionsCount} câu hỏi · ` : ""}{game.playMode === "classroom" ? "Chơi theo lớp" : "Chơi một mình"} · {(game.playersCount || 0).toLocaleString()} lượt chơi
            </p>
          </div>
        </div>
        <div className="mt-6 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex items-start gap-3">
          <Lock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 leading-relaxed">
            Tài khoản <b>phụ huynh</b> chỉ xem giới thiệu, không tự vào chơi được.
            Muốn chơi cùng bé, hãy nhờ bé đưa <b>mã game</b> rồi nhập mã tại đây — có mã mời của bé là vào chơi ngay.
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5 justify-center sm:justify-start">
          <PrimaryButton onClick={() => setShowCodeModal(true)}>
            <span className="flex items-center gap-2"><KeyRound className="w-4 h-4" /> Nhập mã game từ bé</span>
          </PrimaryButton>
          <GhostButton onClick={onExit}>← Thoát ra</GhostButton>
        </div>
      </div>
      <EnterCodeModal open={showCodeModal} onClose={() => setShowCodeModal(false)} onFound={onUnlock} onInviteFound={onInvite} />
    </div>
  );
}

function EnterNameScreen({ game, onBack, onSubmit, userAuth }) {
  const [name, setName] = useState(userAuth?.user?.name || "");
  const tpl = useTemplate(game);
  return (
    <div className="flex-1 flex items-start sm:items-center justify-center px-6 pt-[14dvh] sm:pt-10 pb-10">
      <form onSubmit={e => { e.preventDefault(); if (name.trim()) onSubmit(name.trim()); }} className="max-w-sm w-full text-center anim-pop">
        <TemplateThumb thumbnail={gameThumbnail(game._id?.toString() || game.id, game.name) || tpl?.thumbnail} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#F4B942"} size={72} className="mx-auto mb-4" />
        <h1 className="font-display text-2xl text-ink mb-1">{game.name}</h1>
        <p className="text-sm text-[#8A7C63] mb-6">{game.subject} · {game.topic}</p>
        {userAuth?.user ? (
          <div className="note-card px-4 py-3 text-lg text-ink bg-ink/5 text-center">
            <User className="mr-1 inline h-4 w-4" /> {userAuth.user.name}
          </div>
        ) : (
          <input value={name} onChange={e => setName(e.target.value)} maxLength={24} autoFocus placeholder="Nhập tên của bạn"
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (name.trim()) onSubmit(name.trim()); } }}
            className="w-full text-center note-card px-4 py-3 text-lg border-ink/10 focus:border-ticket" />
        )}
        <div className="flex gap-3 mt-5">
          <GhostButton onClick={onBack} className="flex-1">← Quay lại</GhostButton>
          <PrimaryButton type="submit" className="flex-1" disabled={!name.trim()}>{game.playMode === "solo" ? "Tiếp tục →" : "Vào phòng chờ →"}</PrimaryButton>
        </div>
      </form>
    </div>
  );
}

function WaitingRoomScreen({ game, playerName, onStart, userAuth, onUserLogin, onUserLogout, onCoopSession, coopSession }) {
  const [showInvite, setShowInvite] = useState(false);
  const tpl = useTemplate(game);
  const connected = useSocketConnected();
  const players = useGameStore(s => s.players);
  const gameStatus = useGameStore(s => s.gameStatus);
  const started = gameStatus === "playing";
  const gameGid = game?._id?.toString() || game?.id;
  const coopSessionId = coopSession?.sessionId || null;
  const myUserId = userAuth?.user?.id || null;

  // Hiện diện theo SESSION coop qua socket (game:presence): server giữ
  // danh sách host+guest, phát lại mỗi khi đồng đội vào phòng chờ, vào
  // lobby (sẵn sàng) hoặc ngắt kết nối. Không phụ thuộc mount màn hình
  // phòng chờ của máy kia — trước đây phụ huynh bấm "Vào chơi" là chủ
  // phòng tụt về "1 người" dù đồng đội đã ở lobby (test live 11/12).
  const [presence, setPresence] = useState(null); // { sessionId, players, count }
  const autoEnteredRef = useRef(false);
  useEffect(() => {
    if (!coopSessionId) { setPresence(null); return; }
    const joinCoop = () => joinCoopRoom(coopSessionId, false, playerName);
    const autoEnter = () => {
      if (autoEnteredRef.current) return;
      autoEnteredRef.current = true;
      onStart();
    };
    const isPartner = (byInstance, by) => byInstance
      ? byInstance !== getCoopInstanceId()
      : by && by !== myUserId;
    const onPresence = (data) => {
      if (data?.sessionId === coopSessionId && Array.isArray(data.players)) setPresence(data);
      // Đồng đội bấm "Bắt đầu vào chơi" ở phòng chờ: tự vào game luôn.
      if (data?.sessionId === coopSessionId && data.entered && isPartner(data.enteredByInstance, data.enteredBy)) autoEnter();
      // Đồng đội đã bấm BẮT ĐẦU trong lobby mà mình còn ở phòng chờ:
      // tự vào game luôn, loader sẽ nhận start phát lại qua ack
      // coop-joined. Trước đây guest đứng phòng chờ mãi không ai kéo vào.
      if (data?.sessionId === coopSessionId && data.started && (data.startedByInstance ? data.startedByInstance !== getCoopInstanceId() : data.startedBy && data.startedBy !== myUserId) && !autoEnteredRef.current) {
        autoEnteredRef.current = true;
        onStart();
      }
    };
    // Ack hỏi-trạng-thái cũng mang started: lỡ presence push vẫn tự vào.
    const onCoopAck = (data) => {
      if (data?.sessionId === coopSessionId && data.kind === "coop-joined" && data.started && (data.startedByInstance ? data.startedByInstance !== getCoopInstanceId() : data.startedBy && data.startedBy !== myUserId) && !autoEnteredRef.current) {
        autoEnteredRef.current = true;
        onStart();
      }
      // Ack hỏi-trạng-thái mang entered: lỡ push enter vẫn tự vào game.
      if (data?.sessionId === coopSessionId && data.kind === "coop-joined" && data.entered && isPartner(data.enteredByInstance, data.enteredBy)) autoEnter();
      // Tín hiệu enter trực tiếp từ đồng đội ở phòng chờ.
      if (data?.sessionId === coopSessionId && data.kind === "enter" && isPartner(data.instanceId, data.userId)) autoEnter();
    };
    joinCoop();
    socket.on("connect", joinCoop);
    socket.on(SOCKET_EVENTS.SESSION_PRESENCE, onPresence);
    socket.on(SOCKET_EVENTS.COOP_MOVE, onCoopAck);
    const timer = setInterval(joinCoop, 3000);
    return () => {
      clearInterval(timer);
      socket.off("connect", joinCoop);
      socket.off(SOCKET_EVENTS.SESSION_PRESENCE, onPresence);
      socket.off(SOCKET_EVENTS.COOP_MOVE, onCoopAck);
      // KHÔNG rời session khi unmount phòng chờ: bấm "Vào chơi" chuyển
      // sang lobby vẫn là cùng một người trong session (HtmlGameLoader
      // đăng ký tiếp với ready=true). Chỉ ngắt kết nối mới rời.
    };
  }, [coopSessionId]);

  const presencePlayers = presence?.sessionId === coopSessionId ? presence.players : null;
  const presenceOthers = presencePlayers
    ? presencePlayers.filter(p => (p.instanceId ? p.instanceId !== getCoopInstanceId() : p.userId !== myUserId && p.name !== playerName))
    : null;
  // Ưu tiên presence theo session; chưa có session (chưa mời ai / chơi
  // lớp) thì dùng danh sách room gameId như cũ.
  const joined = players.length > 0 && connected;
  const others = presenceOthers
    ? presenceOthers.map(p => p.name).slice(0, 6)
    : joined
      ? players.filter(p => p.name !== playerName).map(p => p.name).slice(0, 6)
      : [];
  const partnerReady = !!presenceOthers?.some(p => p.ready);
  // Đủ người thật trong phòng (presence theo instance): cả học sinh lẫn
  // phụ huynh/guest đều bấm được "Bắt đầu vào chơi", ai bấm trước thì
  // bên còn lại tự vào game qua tín hiệu enter (Nguyên 14/12).
  const enoughPlayers = (presencePlayers?.length || 0) >= 2 && (presenceOthers?.length || 0) >= 1;
  const startTogether = () => {
    if (coopSessionId) sendCoopEnter(coopSessionId, playerName);
    autoEnteredRef.current = true;
    onStart();
  };

  // Tham gia trò chơi qua socket khi vào phòng chờ. Cleanup chỉ chạy khi
  // rời hẳn phòng chờ — trước đây effect phụ thuộc `connected` nên mỗi
  // lần socket nối lại là emit LEAVE rồi JOIN, làm danh sách chớp/xoá.
  useEffect(() => {
    const joinGame = () => {
      if (!socket.connected) socket.connect(); /* giữ nguyên auth callback (phiên BFF) */
      socket.emit(SOCKET_EVENTS.JOIN_GAME, { gameId: gameGid, playerName });
    };
    joinGame();
    socket.on("connect", joinGame);
    return () => {
      socket.off("connect", joinGame);
      socket.emit(SOCKET_EVENTS.LEAVE_CLASSROOM, { gameId: gameGid });
    };
  }, [gameGid, playerName]);

  // Backend gửi game:started → tự động vào chơi
  useSocketEvent(SOCKET_EVENTS.GAME_STARTED, () => onStart());

  /* Solo: KHÔNG vào phòng chờ — hiện trang giới thiệu game (ảnh trái, mô tả
     phải, nút Vào chơi ngay). Số người tham gia chỉ thuộc về coop/lớp học. */
  const isSolo = (game?.playMode || "solo") === "solo";
  // Chỉ game CHƠI CÙNG NHAU mới hiện "Mời bố/mẹ chơi cùng": bản đối kháng
  // (playMode classroom — Thi đấu cùng bạn) hoặc template coop/multiplayer
  // (vd Cờ XO). Game solo mời cũng không vào chung phòng được nên ẩn hẳn
  // (Nguyên chốt 2026-12-11).
  const isCoopGame = game?.playMode === "classroom"
    || ["coop", "multiplayer", "classroom"].includes(tpl?.playMode);
  // Game coop đồng đội (vd Giải Mã Mật Thư): không có giáo viên bắt đầu hộ —
  // chữ phòng chờ phải theo lối đồng đội/AI Bot như lobby trong game,
  // chỉ game theo lớp (classroom) mới "chờ giáo viên".
  const isCoopTemplate = ["coop", "multiplayer"].includes(tpl?.playMode);
  const inviteBtn = userAuth?.user?.role === "student" && isCoopGame ? (
    <button type="button" onClick={() => setShowInvite(true)}
      className="mt-3 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-teal hover:underline">
      <Users className="w-4 h-4" /> Mời bố/mẹ chơi cùng
    </button>
  ) : null;
  const inviteModal = showInvite ? (
    <ParentInviteModal game={game} onClose={() => setShowInvite(false)} onCreated={onCoopSession} />
  ) : null;
  const ownThumb = gameThumbnail(gameGid, game?.name) || tpl?.thumbnail;
  if (isSolo) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="max-w-3xl w-full note-card p-6 md:p-8 anim-pop">
          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <div className="shrink-0">
              <TemplateThumb thumbnail={ownThumb} name={game.name} ring={tpl ? tpl.ring : "#F4B942"} size={180} />
            </div>
            <div className="flex-1 min-w-0 text-center sm:text-left">
              <h1 className="font-display text-2xl md:text-3xl text-ink mb-2">{game.name}</h1>
              <p className="text-sm text-[#8A7C63] mb-3">{game.subject} · {game.topic}</p>
              <p className="text-[15px] text-ink/80 leading-relaxed mb-4">{game.description || "Trò chơi học tập dành cho bé — bấm Vào chơi ngay để bắt đầu nhé!"}</p>
              <p className="text-xs font-mono text-[#8A7C63] mb-6">{game.questionsCount > 0 ? `${game.questionsCount} câu hỏi · ` : ""}Chơi một mình · {game.playersCount} lượt chơi</p>
              <PrimaryButton onClick={onStart} className="inline-flex items-center justify-center gap-1.5">Vào chơi ngay <Rocket className="w-4 h-4" /></PrimaryButton>
              <div>{inviteBtn}</div>
            </div>
          </div>
        </div>
        {inviteModal}
      </div>
    );
  }

  const showInvitePanel = isCoopGame && !!userAuth?.user;
  return (
    <div className="flex-1 flex min-h-0 overflow-y-auto">
      {/* Phòng chờ trái + Mời người chơi cùng phải (desktop một trang,
          không cuộn; mobile xếp dọc) — Nguyên chốt 14/12/2026. */}
      <div className="flex-1 flex items-start lg:items-center justify-center px-4 sm:px-6 py-5 lg:py-6 min-w-0">
        <div className={`w-full anim-pop grid gap-5 items-start ${showInvitePanel ? "max-w-5xl lg:grid-cols-[minmax(0,1fr)_380px]" : "max-w-md"}`}>
        <div className="text-center min-w-0">
          <TemplateThumb thumbnail={ownThumb} name={tpl?.name || game.name} ring={tpl ? tpl.ring : "#F4B942"} size={64} className="mx-auto mb-3 float-slow" />
          <h1 className="font-display text-2xl text-ink mb-1">Phòng chờ</h1>
          <p className="text-sm text-[#8A7C63] mb-4">{isCoopTemplate
            ? <>Chơi cùng đồng đội hoặc AI Bot trong "{game.name}" — bấm Vào chơi khi sẵn sàng nhé!</>
            : <>Chờ giáo viên bắt đầu trò chơi "{game.name}"</>}</p>
          <div className="note-card p-4 mb-4">
            <p className="text-xs font-mono text-[#8A7C63] uppercase mb-3">{Math.max(presencePlayers?.length || 0, others.length + 1)} người đã tham gia{connected && <span className="ml-2 text-teal">● realtime</span>}</p>
            <div className="flex flex-wrap gap-2 justify-center">
              <span className="px-3 py-1.5 rounded-full bg-ticket/10 text-ticket text-sm font-semibold">{playerName} (bạn)</span>
              {presenceOthers
                ? presenceOthers.map(p => (
                  <span key={p.userId} className="px-3 py-1.5 rounded-full bg-teal/10 text-teal text-sm font-semibold anim-pop">
                    {p.name}{p.ready ? " ✅ sẵn sàng" : " đã vào phòng"}
                  </span>
                ))
                : others.map(n => <span key={n} className="px-3 py-1.5 rounded-full bg-ink/5 text-ink text-sm anim-pop">{n}</span>)}
            </div>
            {partnerReady && <p className="text-xs text-teal font-semibold mt-3">Đồng đội đã vào game và sẵn sàng — bấm Vào chơi nhé!</p>}
          </div>
          {!started && (coopSessionId && isCoopTemplate ? (
            enoughPlayers ? (
              <>
                <PrimaryButton onClick={startTogether} className="w-full inline-flex items-center justify-center gap-1.5">Bắt đầu vào chơi <Rocket className="w-4 h-4" /></PrimaryButton>
                <p className="text-xs text-teal font-semibold mt-2">Đủ người rồi — một trong hai bấm Bắt đầu là cả hai cùng vào game!</p>
              </>
            ) : (
              <>
                <PrimaryButton disabled className="w-full inline-flex items-center justify-center gap-1.5">Chờ đồng đội vào phòng…</PrimaryButton>
                <button type="button" onClick={onStart} className="mt-2 text-sm font-semibold text-teal hover:underline">Vào chơi một mình với AI Bot</button>
              </>
            )
          ) : (
            <PrimaryButton onClick={onStart} className="w-full inline-flex items-center justify-center gap-1.5">Vào chơi <Rocket className="w-4 h-4" /></PrimaryButton>
          ))}
          <div className="text-center">{inviteBtn}</div>
          {inviteModal}
          {started && <p className="text-xs text-[#8A7C63] font-mono inline-flex items-center gap-1">{isCoopTemplate ? "Đồng đội đã bắt đầu — đang vào trò chơi..." : "Giáo viên đã bắt đầu — đang vào trò chơi..."} <Clapperboard className="w-3 h-3" /></p>}
        </div>
        {showInvitePanel && (
          <div className="min-w-0 lg:sticky lg:top-0">
            <CoopRoomInvite game={game} coopSession={coopSession} onCoopSession={onCoopSession} />
          </div>
        )}
        </div>
      </div>

      {/* Chat sidebar (desktop) / overlay (mobile) */}
    </div>
  );
}

export function ResultScreen({ result, onSeeLeaderboard }) {
  const hasAccuracy = result.totalQuestions > 0;
  const isGreat = hasAccuracy ? result.accuracy >= 80 : result.score > 0;
  const xpGained = result.xpGained || 0;
  const profile = result.profile || null;
  return (
    <div className="flex-1 flex items-center justify-center px-6 py-10">
      <div className="max-w-md w-full text-center anim-pop">
        <div className="text-7xl mb-4 float-slow">{isGreat ? "🏆" : hasAccuracy && result.accuracy >= 50 ? "🌟" : "💪"}</div>
        <h1 className="font-display text-3xl text-ink mb-1">{result.score} điểm</h1>
        {hasAccuracy ? (
          <p className="text-[#8A7C63] mb-8">{result.correctAnswers}/{result.totalQuestions} câu đúng · độ chính xác {result.accuracy}%</p>
        ) : (
          <p className="text-[#8A7C63] mb-8">Hoàn thành trong {result.completionTime}s</p>
        )}
        <div className={`grid gap-4 mb-8 ${hasAccuracy ? "grid-cols-2" : "grid-cols-1"}`}>
          {hasAccuracy && (
            <div className="note-card p-4"><div className="font-display text-2xl text-teal">{result.correctAnswers}</div><div className="text-xs text-[#8A7C63] font-mono uppercase mt-1">Câu đúng</div></div>
          )}
          <div className="note-card p-4"><div className="font-display text-2xl text-ticket">{result.completionTime}s</div><div className="text-xs text-[#8A7C63] font-mono uppercase mt-1">Thời gian</div></div>
        </div>
        {(result.rankPointsGained > 0 || result.classRank) && (
          <div className="note-card p-4 mb-8">
            <p className="font-display text-xl text-amber-600">
              🏅 +{result.rankPointsGained || 0} điểm rank{result.rankWin ? " · Thắng!" : ""}
            </p>
            <p className="text-xs text-[#8A7C63] font-mono mt-1">
              Tổng {result.rankTotal ?? 0} điểm
              {result.classRank ? ` · Hạng #${result.classRank}${result.classSize ? `/${result.classSize}` : ""} trong lớp` : ""}
              {result.rankCapped ? " · Đã đạt trần điểm game hôm nay" : ""}
            </p>
          </div>
        )}
        {(xpGained > 0 || profile) && (
          <div className="note-card p-4 mb-8">
            <p className="font-display text-xl text-ticket">+{xpGained} XP</p>
            {profile && (
              <p className="text-xs text-[#8A7C63] font-mono mt-1">
                Cấp {profile.level}
                {profile.leveledUp && " · Lên cấp mới!"}
              </p>
            )}
          </div>
        )}
        <PrimaryButton onClick={onSeeLeaderboard} className="w-full">Xem bảng xếp hạng →</PrimaryButton>
      </div>
    </div>
  );
}

export function LeaderboardScreen({ results, playerName, onPlayAgain }) {
  return (
    <div className="flex-1 flex items-center justify-center px-6 py-10">
      <div className="max-w-md w-full anim-pop">
        <h1 className="font-display text-2xl text-ink text-center mb-6 inline-flex items-center justify-center gap-2 w-full"><Trophy className="w-6 h-6 text-amber-500" /> Bảng xếp hạng</h1>
        <div className="note-card divide-y divide-ink/5 overflow-hidden mb-6">
          {results.map((r, i) => {
            const medal = rankMedal(i + 1);
            const isMe = r.playerName === playerName;
            return (
              <div key={r.id} className={`flex items-center gap-3 px-4 py-3 ${isMe ? "bg-ticket/5" : ""}`}>
                <StampToken icon={medal.icon} ring={medal.ring} size={34} fontSize={i < 3 ? 16 : 13} />
                <span className={`flex-1 font-body ${isMe ? "font-semibold text-ticket" : "text-ink"}`}>{r.playerName}{isMe && " (bạn)"}</span>
                <span className="font-display text-ink">{r.score}</span>
              </div>
            );
          })}
        </div>
        <PrimaryButton onClick={onPlayAgain} className="w-full">Chơi trò chơi khác</PrimaryButton>
      </div>
    </div>
  );
}
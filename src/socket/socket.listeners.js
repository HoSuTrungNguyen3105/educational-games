import { useEffect, useRef, useState } from "react";
import { socket, ensureSocketConnected, reconnectSocketWithFreshAuth } from "./socket.js";
import { SOCKET_EVENTS } from "./socket.events.js";
import { useGameStore } from "../stores/game.store.js";

// Đăng ký listener một lần duy nhất trong toàn app.
// Trả về hàm cleanup để gọi khi logout / tháo app.
export function registerSocketListeners() {
  const game = () => useGameStore.getState();

  const onGameStarted = ({ gameId } = {}) => {
    if (gameId) game().setGame(gameId);
    game().startGame();
  };

  const onQuestionStarted = ({ question, index, duration } = {}) => {
    game().setQuestion(question, index, duration);
  };

  const onScoreUpdated = ({ score } = {}) => {
    game().setScore(score ?? 0);
  };

  const onLeaderboardUpdated = ({ players, leaderboard } = {}) => {
    if (Array.isArray(players)) game().setPlayers(players);
    if (Array.isArray(leaderboard)) {
      game().setLeaderboard(leaderboard);
      if (!Array.isArray(players)) game().setPlayers(leaderboard);
    }
  };

  // Ack của game:join cũng mang danh sách người chơi — trước đây client
  // không nghe nên người vào sau phải chờ broadcast mới thấy đủ người.
  const onJoinGameAck = ({ ok, players } = {}) => {
    if (ok && Array.isArray(players)) game().setPlayers(players);
  };

  const onPlayerJoined = ({ players } = {}) => {
    if (Array.isArray(players)) game().setPlayers(players);
  };

  const onPlayerLeft = ({ players } = {}) => {
    if (Array.isArray(players)) game().setPlayers(players);
  };

  const onFinished = () => game().finishGame();

  socket.on(SOCKET_EVENTS.GAME_STARTED, onGameStarted);
  socket.on(SOCKET_EVENTS.QUESTION_STARTED, onQuestionStarted);
  socket.on(SOCKET_EVENTS.SCORE_UPDATED, onScoreUpdated);
  socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATED, onLeaderboardUpdated);
  socket.on(SOCKET_EVENTS.JOIN_GAME, onJoinGameAck);
  socket.on(SOCKET_EVENTS.PLAYER_JOINED, onPlayerJoined);
  socket.on(SOCKET_EVENTS.PLAYER_LEFT, onPlayerLeft);
  socket.on(SOCKET_EVENTS.GAME_FINISHED, onFinished);

  return () => {
    socket.off(SOCKET_EVENTS.GAME_STARTED, onGameStarted);
    socket.off(SOCKET_EVENTS.QUESTION_STARTED, onQuestionStarted);
    socket.off(SOCKET_EVENTS.SCORE_UPDATED, onScoreUpdated);
    socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATED, onLeaderboardUpdated);
    socket.off(SOCKET_EVENTS.JOIN_GAME, onJoinGameAck);
    socket.off(SOCKET_EVENTS.PLAYER_JOINED, onPlayerJoined);
    socket.off(SOCKET_EVENTS.PLAYER_LEFT, onPlayerLeft);
    socket.off(SOCKET_EVENTS.GAME_FINISHED, onFinished);
  };
}

// Hook dùng trong component: subscribe một event, tự cleanup khi unmount.
// Chỉ dùng cho các listener cục bộ (không trùng với registerSocketListeners).
export function useSocketEvent(event, handler) {
  useEffect(() => {
    if (!handler) return;
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [event, handler]);
}

/**
 * Trạng thái kết nối realtime THẬT, đọc từ sự kiện của chính socket:
 * "connected" | "connecting" (đang handshake / manager đang nối lại theo
 * backoff) | "disconnected".
 *
 * - ensureConnected: tự nối khi mount (dashboard admin trước đây chỉ nghe
 *   sự kiện mà socket autoConnect=false nên nhãn đứng "Chưa kết nối" mãi;
 *   bản vá sau gọi socket.connect() ngay trong connect_error, giành nhịp
 *   backoff của manager). Ở đây connect_error chỉ cập nhật trạng thái,
 *   manager tự nối lại.
 * - userId: đổi tài khoản khi socket đang nối bằng danh tính cũ → nối lại
 *   để handshake đọc phiên BFF mới; mới đăng nhập (null → userId) mà chưa
 *   nối → nối ngay.
 */
export function useSocketConnectionState({ ensureConnected = false, userId = null } = {}) {
  const [state, setState] = useState(() => (socket.connected ? "connected" : "disconnected"));
  const prevUserIdRef = useRef(userId);

  useEffect(() => {
    const sync = () => setState(socket.connected ? "connected" : "connecting");
    const onConnect = () => setState("connected");
    const onDisconnect = (reason) => {
      // "io client disconnect" = chủ động ngắt (đăng xuất/nối lại danh
      // tính); còn lại manager sẽ tự nối lại → đang kết nối.
      setState(reason === "io client disconnect" ? "disconnected" : "connecting");
    };
    const onError = () => setState(socket.connected ? "connected" : "connecting");
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    if (socket.connected) setState("connected");
    else if (ensureConnected) { sync(); ensureSocketConnected(); }
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
    };
  }, [ensureConnected]);

  useEffect(() => {
    const prev = prevUserIdRef.current;
    prevUserIdRef.current = userId;
    if (!ensureConnected || prev === userId) return;
    if (userId && prev && socket.connected) {
      setState("connecting");
      reconnectSocketWithFreshAuth();
    } else if (userId && !socket.connected) {
      setState("connecting");
      ensureSocketConnected();
    }
  }, [ensureConnected, userId]);

  return state;
}

export function useSocketConnected(options) {
  return useSocketConnectionState(options) === "connected";
}
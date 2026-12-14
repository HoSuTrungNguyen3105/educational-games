import { Server } from "socket.io";
import { config } from "./config.js";
import { verifyToken, addCoins } from "./services/authService.js";
import * as gameService from "./services/gameService.js";
import * as questionService from "./services/questionService.js";
import * as resultService from "./services/resultService.js";
import * as chatService from "./services/chatService.js";
import * as notificationService from "./services/notificationService.js";
import * as gameSessionService from "./services/gameSessionService.js";
import * as friendService from "./services/friendService.js";
import * as parentService from "./services/parentService.js";
import * as conversationService from "./services/conversationService.js";
import { isBlockedBetween } from "./services/blockService.js";
import { getSession as getBffSession } from "../bff/sessionStore.js";

// Event names — PHẢI khớp với frontend src/socket/socket.events.js
export const EVENTS = {
  JOIN_CLASSROOM: "classroom:join",
  LEAVE_CLASSROOM: "classroom:leave",

  JOIN_GAME: "game:join",

  START_GAME: "game:start",
  GAME_STARTED: "game:started",

  QUESTION_STARTED: "question:started",
  QUESTION_ENDED: "question:ended",
  NEXT_QUESTION: "question:next",

  SUBMIT_ANSWER: "answer:submit",
  ANSWER_RESULT: "answer:result",

  SCORE_UPDATED: "score:updated",
  LEADERBOARD_UPDATED: "leaderboard:updated",

  GAME_FINISHED: "game:finished",

  PLAYER_JOINED: "player:joined",
  PLAYER_LEFT: "player:left",

  CHAT_MESSAGE: "chat:message",
  CHAT_TYPING: "chat:typing",
  CHAT_READ: "chat:read",

  // Hiện diện online (presence) — chỉ trong vòng bạn bè + đối tác DM 1-1
  PRESENCE_ONLINE: "presence:online",
  PRESENCE_OFFLINE: "presence:offline",
  PRESENCE_SNAPSHOT: "presence:snapshot",

  // Game invite events
  GAME_INVITE_SEND: "game:invite:send",
  GAME_INVITE_RECEIVED: "game:invite:received",
  GAME_INVITE_ACCEPTED: "game:invite:accepted",
  GAME_INVITE_DECLINED: "game:invite:declined",
  GAME_MOVE: "game:move",
  GAME_STATE_SYNC: "game:state:sync",
  GAME_JOIN_BY_CODE: "game:join-by-code",
  GAME_JOINED: "game:joined",

  // Coop 2 máy (học sinh + phụ huynh) — bridge chung cho game coop HTML:
  // client vào room theo sessionId của lời mời, nước đi relay cho người kia.
  COOP_JOIN: "game:coop:join",
  COOP_MOVE: "game:coop:move",
  COOP_LEAVE: "game:coop:leave",
  // Hiện diện phòng chờ/lobby theo SESSION coop (host+guest) — server là
  // nguồn sự thật, phát cho cả room coop:<sessionId> mỗi khi vào/ra/đổi
  // trạng thái sẵn sàng. Trước đây phòng chờ đếm theo room gameId gắn với
  // mount màn hình: phụ huynh bấm "Vào chơi" (unmount phòng chờ) là bị
  // xoá khỏi danh sách → chủ phòng thấy "1 người" dù đồng đội đã ở lobby
  // (test live 11/12/2026 22:30).
  SESSION_PRESENCE: "game:presence",

  // XO (Caro) — giao thức realtime có server xác thực nước đi/thắng thua
  XO_MOVE: "game:xo:move",
  XO_MOVE_RESULT: "game:xo:move-result",
  XO_SYNC: "game:xo:sync",
  XO_SYNC_REQUEST: "game:xo:sync:request",
  XO_RESULT: "game:xo:result",
  XO_REMATCH: "game:xo:rematch",

  // Notification events
  NOTIFICATION_NEW: "notification:new",

  // Game version — bắn khi giáo viên publish bản mới (refactor_game.md GĐ4)
  GAME_VERSION_UPDATED: "game.version.updated",
};

const roomName = (gameId) => `game:${gameId}`;

// ===== Hiện diện online (presence) =====
// Trạng thái nằm trong bộ nhớ của TIẾN TRÌNH server này (giả định một
// instance Render duy nhất — nếu scale nhiều instance phải chuyển sang
// adapter/store dùng chung). Một user có thể có nhiều socket (nhiều tab /
// thiết bị): chỉ socket ĐẦU TIÊN mới tính là "vừa online", chỉ khi socket
// CUỐI CÙNG ngắt mới tính là "offline".
const onlineSocketsByUser = new Map(); // userId -> Set<socketId>

const isOnline = (userId) => (onlineSocketsByUser.get(userId)?.size || 0) > 0;

/**
 * Vòng nhận tin hiện diện của một user: BẠN BÈ (friendships ACCEPTED) +
 * đối tác trò chuyện DM 1-1 gần đây (conversations type "dm"). KHÔNG
 * broadcast toàn hệ thống. Cặp nào đã chặn nhau (một trong hai chiều) bị
 * loại khỏi vòng — chặn ở PR An toàn cho bé 1 đã hủy bạn bè, nhưng quan hệ
 * đối tác DM vẫn còn trong conversations nên phải lọc thêm ở đây, tránh
 * hiện diện làm lộ trạng thái cho người đã bị chặn.
 */
async function presenceAudience(userId) {
  const ids = new Set();
  try {
    const friends = await friendService.listFriends(userId);
    for (const f of friends) if (f?.user?.id) ids.add(f.user.id);
  } catch (e) {
    console.error("[presence] listFriends failed:", e.message);
  }
  try {
    const convs = await conversationService.listConversations(userId);
    for (const c of convs) {
      if (c?.type !== "dm" || !Array.isArray(c.memberIds)) continue;
      for (const m of c.memberIds) if (m && m !== userId) ids.add(m);
    }
  } catch (e) {
    console.error("[presence] listConversations failed:", e.message);
  }
  ids.delete(userId);
  const audience = [];
  for (const id of ids) {
    if (await isBlockedBetween(userId, id).catch(() => false)) continue;
    audience.push(id);
  }
  return audience;
}

async function handlePresenceConnect(io, socket, userId) {
  // Đăng ký socket vào set NGAY (đồng bộ) để handler disconnect luôn thấy
  // đúng trạng thái dù phần tính audience ở dưới chạy bất đồng bộ.
  let set = onlineSocketsByUser.get(userId);
  const isFirst = !set || set.size === 0;
  if (!set) {
    set = new Set();
    onlineSocketsByUser.set(userId, set);
  }
  set.add(socket.id);

  const audience = await presenceAudience(userId);
  // Snapshot cho chính socket vừa nối: trong vòng của mình, ai đang online.
  // (Socket có thể đã ngắt trong lúc chờ DB — emit vào socket chết là vô hại.)
  socket.emit(EVENTS.PRESENCE_SNAPSHOT, {
    userIds: audience.filter((id) => isOnline(id)),
  });
  if (!isFirst) return;
  for (const id of audience) {
    if (isOnline(id)) io.to(`user:${id}`).emit(EVENTS.PRESENCE_ONLINE, { userId });
  }
}

async function handlePresenceDisconnect(io, socket, userId) {
  const set = onlineSocketsByUser.get(userId);
  if (!set) return;
  set.delete(socket.id);
  if (set.size > 0) return; // còn tab/thiết bị khác — vẫn online
  onlineSocketsByUser.delete(userId);
  const audience = await presenceAudience(userId);
  for (const id of audience) {
    if (isOnline(id)) io.to(`user:${id}`).emit(EVENTS.PRESENCE_OFFLINE, { userId });
  }
}

// Session game realtime (in-memory). Mỗi game một session.
const sessions = new Map(); // gameId -> session

// Code -> gameId mapping for co-op join by code
const gameCodes = new Map(); // code -> { gameId, hostUserId, createdAt }

// ===== Trạng thái chuẩn (authoritative) cho ván XO (Caro) =====
// Trước đây bàn cờ/lượt đi chỉ tồn tại trong bộ nhớ của mỗi trình duyệt,
// server chỉ "relay" nước đi mù — không xác thực đúng lượt, không xác
// thực người gửi có thuộc trận đó không, và cả 2 người chơi luôn bị gán
// cứng là "X" (bug). Giờ server giữ 1 bản ghi cho mỗi trận (theo sessionId
// — mã trận duy nhất của từng cặp người chơi, khác với gameId là ID
// của "trò chơi XO" dùng chung cho mọi người).
const xoMatches = new Map(); // sessionId -> { grid, turn, players:{X,O}, scores:{X,O}, over, lastActivityAt }
const xoRoomName = (sessionId) => `xo:${sessionId}`;
const xoCellKey = (row, col) => `${row},${col}`;

// ===== Hiện diện session coop (phòng chờ + lobby) =====
// sessionId -> Map(instanceId -> { instanceId, userId, name, role, ready, sockets:Set })
// Khoá theo INSTANCE (tab), không theo userId: hai tab cùng trình duyệt
// chung phiên đăng nhập thì userId trùng nhau — khoá userId gộp hai người
// thành một, guest thấy 1 người và start bị guard chặn (test 14/12).
const coopPresence = new Map();
// Trạng thái "đã bắt đầu" theo session: host bấm BẮT ĐẦU trước khi khách
// kịp vào room (hoặc khách tải lại trang) thì COOP_JOIN phải phát lại
// start cho khách vào ván ngay — trước đây start là fire-and-forget,
// khách chờ ở lobby mãi không tự vào (test live 11/12 22:30-22:46).
const coopStarted = new Map(); // sessionId -> { move, by, at }
// "Vào game chung" từ phòng chờ: đủ người, học sinh HOẶC phụ huynh bấm
// Bắt đầu vào chơi thì bên còn lại tự vào game luôn (Nguyên 14/12).
// Tách khỏi coopStarted (start ván + qOrder trong lobby) để không phá
// bộ câu hỏi: enter chỉ kéo cả hai vào lobby, BẮT ĐẦU ván như cũ.
const coopEntered = new Map(); // sessionId -> { by, byName, byInstance, at }
const coopRoomName = (sessionId) => `coop:${sessionId}`;

function coopPresencePayload(sessionId) {
  const members = coopPresence.get(sessionId);
  const players = members
    ? [...members.values()].map(({ instanceId, userId, name, role, ready }) => ({ instanceId, userId, name, role, ready: !!ready }))
    : [];
  // Chủ phòng trước, khách sau — thứ tự ổn định cho UI.
  players.sort((a, b) => (a.role === "host" ? 0 : 1) - (b.role === "host" ? 0 : 1));
  const started = coopStarted.get(sessionId) || null;
  const entered = coopEntered.get(sessionId) || null;
  return {
    sessionId, players, count: players.length,
    entered: !!entered,
    enteredBy: entered?.by || null,
    enteredByName: entered?.byName || null,
    enteredByInstance: entered?.byInstance || null,
    // Trạng thái đã bắt đầu đi kèm presence: guest đang ở sảnh mà lỡ
    // nước start relay (test live Render 13/12 phòng 9MRSYJ: presence
    // đủ 2 người, host vào câu 1, guest kẹt sảnh) vẫn nhận được start
    // qua presence kế tiếp và tự vào ván.
    started: !!started,
    startMove: started?.move || null,
    startedBy: started?.by || null,
    startedByName: started?.byName || null,
    startedByInstance: started?.byInstance || null,
  };
}

function emitCoopPresence(io, sessionId) {
  io.to(coopRoomName(sessionId)).emit(EVENTS.SESSION_PRESENCE, coopPresencePayload(sessionId));
}

// Ghi nhận socket thuộc session + phát presence cho cả room (kể cả người
// vừa vào — đó là "ack" để người vào sau cũng thấy đủ 2 người).
function registerCoopPresence(io, socket, session, ready, meta = {}) {
  const sessionId = session.id || session.sessionId;
  const userId = socket.data.user?.sub || socket.data.playerId;
  if (!sessionId || !userId) return;
  const instanceId = meta.instanceId || socket.id;
  socket.join(coopRoomName(sessionId));
  if (!socket.data.coopSessions) socket.data.coopSessions = new Set();
  socket.data.coopSessions.add(sessionId);
  let members = coopPresence.get(sessionId);
  if (!members) { members = new Map(); coopPresence.set(sessionId, members); }
  const displayName = typeof meta.displayName === "string" && meta.displayName.trim() ? meta.displayName.trim().slice(0, 60) : null;
  const isHost = session.hostUserId === userId
    || (!!displayName && session.hostName === displayName && session.guestName !== displayName);
  const existing = members.get(instanceId);
  // Chỉ phát presence khi thật sự đổi: client nay hỏi lại trạng thái mỗi
  // 3 giây (tự phục hồi khi lỡ nước start), phát presence mỗi lần hỏi sẽ
  // làm cả hai máy render lại liên tục.
  let changed = false;
  if (existing) {
    if (!existing.sockets.has(socket.id)) changed = true;
    existing.sockets.add(socket.id);
    const name = displayName || socket.data.user?.name || existing.name;
    if (name !== existing.name) { existing.name = name; changed = true; }
    existing.role = isHost ? "host" : "guest";
    if (ready && !existing.ready) { existing.ready = true; changed = true; } // đã vào lobby thì không tụt xuống chưa sẵn sàng
  } else {
    changed = true;
    members.set(instanceId, {
      instanceId,
      userId,
      name: displayName || socket.data.user?.name || (isHost ? session.hostName : session.guestName) || "Bạn",
      role: isHost ? "host" : "guest",
      ready: !!ready,
      sockets: new Set([socket.id]),
    });
  }
  if (changed) emitCoopPresence(io, sessionId);
}

// Socket ngắt/rời session: chỉ xoá người chơi khi không còn socket nào
// (nhiều tab OK), rồi phát presence mới cho người còn lại.
function unregisterCoopPresence(io, socket, sessionId) {
  const members = coopPresence.get(sessionId);
  socket.data.coopSessions?.delete(sessionId);
  socket.leave(coopRoomName(sessionId));
  if (!members) return;
  let changed = false;
  for (const [userId, m] of members) {
    if (m.sockets.delete(socket.id) && m.sockets.size === 0) {
      members.delete(userId);
      changed = true;
    }
  }
  if (members.size === 0) { coopPresence.delete(sessionId); coopStarted.delete(sessionId); coopEntered.delete(sessionId); }
  if (changed) emitCoopPresence(io, sessionId);
}

function checkXoWin(grid, row, col, player) {
  const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (const [dr, dc] of directions) {
    let count = 1;
    for (let step = 1; step < 5; step++) {
      if (grid.get(xoCellKey(row + dr * step, col + dc * step)) === player) count++;
      else break;
    }
    for (let step = 1; step < 5; step++) {
      if (grid.get(xoCellKey(row - dr * step, col - dc * step)) === player) count++;
      else break;
    }
    if (count >= 5) return true;
  }
  return false;
}

function startXoMatch(sessionId, hostUserId, guestUserId) {
  const match = {
    grid: new Map(),
    turn: "X",
    players: { X: hostUserId, O: guestUserId },
    scores: { X: 0, O: 0 },
    over: false,
    lastActivityAt: Date.now(),
  };
  xoMatches.set(sessionId, match);
  return match;
}

function xoSyncPayload(sessionId, match, forUserId) {
  return {
    sessionId,
    youAre: match.players.X === forUserId ? "X" : match.players.O === forUserId ? "O" : null,
    cells: [...match.grid.entries()].map(([key, player]) => {
      const [row, col] = key.split(",").map(Number);
      return { row, col, player };
    }),
    turn: match.turn,
    scores: match.scores,
    over: match.over,
  };
}

// Dọn các trận XO không hoạt động quá lâu — tránh rò rỉ bộ nhớ vì có thể
// không bao giờ nhận được sự kiện "kết thúc" tường minh nếu người chơi chỉ
// đơn giản đóng tab thay vì bấm thoát game.
setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000; // 2 giờ không hoạt động
  for (const [sessionId, match] of xoMatches) {
    if (match.lastActivityAt < cutoff) xoMatches.delete(sessionId);
  }
}, 15 * 60 * 1000).unref();
function generateGameCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: config.socketCorsOrigins.length > 0 ? config.socketCorsOrigins : true,
      methods: ["GET", "POST"],
      // Client bật withCredentials (cookie phiên BFF chéo origin github.io
      // → onrender.com): thiếu credentials:true, response polling không có
      // Access-Control-Allow-Credentials nên trình duyệt chặn handshake —
      // socket không bao giờ nối, coop không relay start, Realtime admin
      // kẹt "Đang kết nối…" dù API HTTP chạy (test live tối 12/12/2026).
      credentials: true,
    },
  });

  // Xác thực tùy chọn: JWT trực tiếp, hoặc phiên BFF (handshake.auth.bffSession
  // — SPA gửi cùng session token của header x-bff-session, hoặc cookie
  // bff_session). BẮT BUỘC có danh tính cho room coop/invite theo user:
  // trước đây client không gửi gì, socket ẩn danh nên COOP_JOIN bị host/guest
  // check từ chối lặng và nước đi 2 máy không relay (test live 11/12/2026).
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        socket.data.user = verifyToken(token);
        return next();
      } catch {
        return next(new Error("Phiên đăng nhập hết hạn"));
      }
    }
    const cookieSession = /(?:^|;\s*)bff_session=([^;]+)/.exec(socket.handshake.headers?.cookie || "")?.[1];
    const bffSessionId = socket.handshake.auth?.bffSession || (cookieSession && decodeURIComponent(cookieSession));
    if (bffSessionId) {
      try {
        const sess = await getBffSession(bffSessionId);
        if (sess?.userId && (!sess.expiresAt || new Date(sess.expiresAt) > new Date())) {
          socket.data.user = {
            sub: sess.userId,
            name: sess.name || sess.username || "Bạn",
            username: sess.username || "",
            role: sess.role || "student",
          };
        }
      } catch { /* store chưa sẵn sàng → socket ẩn danh như cũ */ }
    }
    next();
  });

  io.on("connection", (socket) => {
    const role = socket.data.user?.role || "student";
    socket.data.role = role;

    // Join user room for targeted notification emit (requires JWT on connect)
    const userId = socket.data.user?.sub;
    if (userId) {
      socket.join(`user:${userId}`);
      // Hiện diện: ghi nhận socket này thuộc phiên của user (nhiều tab OK).
      handlePresenceConnect(io, socket, userId).catch((e) =>
        console.error("[presence] connect failed:", e.message)
      );
    }

    // Teacher mở lớp / tham gia vào phòng game
    socket.on(EVENTS.JOIN_CLASSROOM, (data = {}) => {
      const gameId = data.gameId;
      if (!gameId) return;
      socket.join(roomName(gameId));
      socket.data.gameId = gameId;
      socket.emit(EVENTS.JOIN_CLASSROOM, { ok: true, gameId });
    });

    socket.on(EVENTS.LEAVE_CLASSROOM, (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      if (gameId) removePlayer(io, socket, gameId);
    });

    // Học sinh tham gia trò chơi
    socket.on(EVENTS.JOIN_GAME, async (data = {}) => {
      const gameId = data.gameId;
      if (!gameId) return;
      let game;
      try {
        game = await gameService.get(gameId);
      } catch (_) { /* ignore */ }
      if (!game) {
        socket.emit(EVENTS.JOIN_GAME, { ok: false, message: "Không tìm thấy trò chơi" });
        return;
      }
      socket.join(roomName(gameId));
      socket.data.gameId = gameId;

      let session = sessions.get(gameId);
      if (!session) session = createSession(gameId);

      const playerId = socket.id;
      const playerName = String(data.playerName || "Học sinh").slice(0, 24);
      const existing = session.players.get(playerId);
      session.players.set(playerId, {
        id: playerId,
        name: existing ? existing.name : playerName,
        score: existing ? existing.score : 0,
        correctAnswers: existing ? existing.correctAnswers : 0,
      });
      socket.data.playerId = playerId;

      socket.emit(EVENTS.JOIN_GAME, { ok: true, gameId, playerId, players: playersList(session) });
      io.to(roomName(gameId)).emit(EVENTS.PLAYER_JOINED, { players: playersList(session) });
    });

    // Teacher bắt đầu trò chơi
    socket.on(EVENTS.START_GAME, async (data = {}) => {
      if (role !== "teacher" && role !== "admin") return;
      const gameId = data.gameId;
      if (!gameId) return;
      socket.join(roomName(gameId));
      socket.data.gameId = gameId;

      let session = sessions.get(gameId);
      if (!session) session = createSession(gameId);
      if (session.status === "playing") return;

      const questions = await questionService.listByGame(gameId);
      if (!questions.length) {
        socket.emit(EVENTS.START_GAME, { ok: false, message: "Trò chơi chưa có câu hỏi nào" });
        return;
      }
      session.status = "playing";
      session.questions = questions;
      session.index = 0;
      session.answered = new Set();

      io.to(roomName(gameId)).emit(EVENTS.GAME_STARTED, { gameId, totalQuestions: questions.length });
      startQuestion(io, gameId);
    });

    // Teacher bấm câu kế tiếp sớm hơn (optional)
    socket.on(EVENTS.NEXT_QUESTION, (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      const session = gameId && sessions.get(gameId);
      if (!session || session.status !== "playing") return;
      clearTimeout(session.timer);
      advance(io, gameId);
    });

    // Học sinh nộp đáp án — server tự validate + tính điểm
    socket.on(EVENTS.SUBMIT_ANSWER, (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      const session = gameId && sessions.get(gameId);
      const playerId = socket.data.playerId;
      if (!session || session.status !== "playing" || !playerId) return;

      const player = session.players.get(playerId);
      if (!player) return;
      if (session.answered.has(playerId)) return; // mỗi câu chỉ nộp 1 lần
      session.answered.add(playerId);

      const question = session.questions?.[session.index];
      if (!question || question.id !== data.questionId) return;

      const correct = data.answerId === question.correctAnswer;
      const duration = question.timeLimit || 20;
      const elapsed = session.questionStart ? (Date.now() - session.questionStart) / 1000 : 0;
      const remaining = Math.max(0, duration - elapsed);
      const bonus = correct ? Math.round((remaining / duration) * 40) : 0;
      const earned = correct ? (question.points || 100) + bonus : 0;

      player.score += earned;
      if (correct) player.correctAnswers += 1;

      socket.emit(EVENTS.ANSWER_RESULT, {
        correct,
        correctAnswerId: question.correctAnswer,
        explanation: question.explanation || null,
        earned,
        score: player.score,
      });
      io.to(roomName(gameId)).emit(EVENTS.SCORE_UPDATED, {
        playerId,
        name: player.name,
        score: player.score,
        correctAnswers: player.correctAnswers,
      });
      io.to(roomName(gameId)).emit(EVENTS.LEADERBOARD_UPDATED, {
        leaderboard: sortedPlayers(session),
      });
    });

    // --- CHAT EVENTS ---

    // Gửi tin nhắn qua socket (realtime)
    socket.on(EVENTS.CHAT_MESSAGE, async (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      if (!gameId) return;
      // JWT payload dùng `sub` làm id (không có field `id`) — trước đây đọc
      // `user?.id` nên user đăng nhập gửi DM qua socket bị rơi xuống
      // socket.id: tin ghi sai người gửi VÀ né được kiểm tra chặn trong
      // chatService (senderId không khớp một phía nào của "dm:a:b").
      const senderId = socket.data.user?.sub || socket.data.playerId || socket.id;
      const playerName = data.playerName || socket.data.user?.name || socket.data.playerId || "Ẩn danh";
      try {
        const msg = await chatService.sendMessage({
          conversationId: gameId,
          senderId,
          playerName,
          content: data.content,
          // Tin mã hóa đầu-cuối gửi qua socket: chuyển tiếp nguyên payload
          // enc (chuỗi Binary) — server không đọc được nội dung.
          enc: data.enc,
          clientMessageId: data.clientMessageId,
          type: data.type || "text",
        });
        // Broadcast tin nhắn: DM → user rooms; game → game room
        if (gameId.startsWith("dm:")) {
          const parts = gameId.split(":");
          if (parts.length === 3) {
            io.to(`user:${parts[1]}`).to(`user:${parts[2]}`).emit(EVENTS.CHAT_MESSAGE, msg);
          }
        } else {
          io.to(roomName(gameId)).emit(EVENTS.CHAT_MESSAGE, msg);
        }

        // NOTE: DM notification is already created by the HTTP POST route
        // (/chat/dm/:targetUserId/messages) to avoid duplicates.
      } catch (e) {
        socket.emit(EVENTS.CHAT_MESSAGE, { error: e.message || "Không gửi được tin nhắn" });
      }
    });

    // Typing indicator
    socket.on(EVENTS.CHAT_TYPING, (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      if (!gameId) return;
      socket.to(roomName(gameId)).emit(EVENTS.CHAT_TYPING, {
        playerId: socket.data.playerId || socket.id,
        playerName: socket.data.playerName || "Ẩn danh",
        isTyping: !!data.isTyping,
      });
    });

    // Đánh dấu đã đọc
    socket.on(EVENTS.CHAT_READ, async (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      const playerId = socket.data.playerId || socket.id;
      if (!gameId || !data.messageId) return;
      try {
        await chatService.markRead(gameId, playerId, data.messageId);
      } catch (_) { /* ignore */ }
    });

    // --- GAME INVITE EVENTS ---

    // Player A sends invite to Player B
    socket.on(EVENTS.GAME_INVITE_SEND, async (data = {}) => {
      const { toUserId, gameId, gameName, gameCode } = data;
      const fromUserId = socket.data.user?.sub || socket.data.playerId;
      const fromUsername = socket.data.user?.username || "";
      const fromName = socket.data.user?.name || socket.data.playerId || "Ẩn danh";
      if (!toUserId || !gameId) return;
      // Chưa kết bạn vẫn mời chơi được như HTTP /api/game-invites.

      // Create game session
      let session = null;
      try {
        session = await gameSessionService.createSession({
          gameId, gameName, gameCode,
          hostUserId: fromUserId,
          hostName: fromName,
        });
        console.log(`[socket] Created game session ${session.id} for game ${gameId}`);
      } catch (e) {
        console.error("[socket] Failed to create game session:", e.message);
      }

      const sessionId = session?.id || null;

      // Save notification to DB
      try {
        await notificationService.createNotification({
          fromUserId, fromUsername, fromName,
          toUserId, gameId, gameName, gameCode,
          type: "game_invite",
          title: `👥 ${fromName} mời chơi`,
          message: gameName || "Tham gia trò chơi",
          data: { sessionId, gameCode, link: "#/parent/play" },
        });
      } catch (e) {
        console.error("[socket] Failed to create invite notification:", e.message);
      }

      // Try to deliver via socket (if target is online)
      const targetSocket = findSocketByUserId(io, toUserId);
      if (targetSocket) {
        targetSocket.emit(EVENTS.GAME_INVITE_RECEIVED, {
          fromUserId, fromUsername, fromName,
          gameId, gameName, gameCode, sessionId,
        });
      }

      socket.emit(EVENTS.GAME_INVITE_SEND, { ok: true, toUserId, sessionId });

      // Register game code for join-by-code flow
      if (gameCode) {
        gameCodes.set(gameCode, { gameId, hostUserId: fromUserId, sessionId, createdAt: Date.now() });
      }
    });

    // Player B accepts invite
    socket.on(EVENTS.GAME_INVITE_ACCEPTED, async (data = {}) => {
      const { fromUserId, gameId, sessionId } = data;
      const acceptedBy = socket.data.user?.sub || socket.data.playerId;
      const acceptedByName = socket.data.user?.name || socket.data.playerId || "Ẩn danh";

      // Join game session in DB
      if (sessionId) {
        try {
          await gameSessionService.joinSession(sessionId, {
            guestUserId: acceptedBy,
            guestName: acceptedByName,
          });
        } catch (e) {
          console.error("[socket] Failed to join game session:", e.message);
        }
      }

      // Notify the inviter
      const inviterSocket = findSocketByUserId(io, fromUserId);
      if (inviterSocket) {
        inviterSocket.emit(EVENTS.GAME_INVITE_ACCEPTED, {
          acceptedBy, acceptedByName, gameId, sessionId,
        });
      }

      // Both join the game room
      socket.join(roomName(gameId));
      socket.data.gameId = gameId;
      if (inviterSocket) {
        inviterSocket.join(roomName(gameId));
        inviterSocket.data.gameId = gameId;
      }

      // Presence session: khách vừa chấp nhận → chủ phòng thấy ngay ở
      // phòng chờ qua socket, không chờ khách mount màn hình nào.
      if (sessionId) {
        const sess = { id: sessionId, hostUserId: fromUserId, guestUserId: acceptedBy, guestName: acceptedByName };
        registerCoopPresence(io, socket, sess, false);
        if (inviterSocket) registerCoopPresence(io, inviterSocket, sess, false);
      }

      // Khởi tạo trận XO chuẩn (nếu game này dùng giao thức XO) — vô hại
      // với các game khác vì chỉ được tra cứu khi có sự kiện game:xo:*.
      if (sessionId) {
        socket.join(xoRoomName(sessionId));
        if (inviterSocket) inviterSocket.join(xoRoomName(sessionId));
        const match = startXoMatch(sessionId, fromUserId, acceptedBy);
        socket.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, acceptedBy));
        if (inviterSocket) inviterSocket.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, fromUserId));
      }
    });

    // Player B declines invite
    socket.on(EVENTS.GAME_INVITE_DECLINED, (data = {}) => {
      const { fromUserId } = data;
      const declinedBy = socket.data.user?.sub || socket.data.playerId;
      const declinedByName = socket.data.user?.name || socket.data.playerId || "Ẩn danh";

      const inviterSocket = findSocketByUserId(io, fromUserId);
      if (inviterSocket) {
        inviterSocket.emit(EVENTS.GAME_INVITE_DECLINED, {
          declinedBy, declinedByName,
        });
      }
    });

    // Player joins a game room by code
    socket.on(EVENTS.GAME_JOIN_BY_CODE, async (data = {}) => {
      const { code } = data;
      if (!code) return socket.emit(EVENTS.GAME_JOINED, { ok: false, error: "Thiếu mã phòng" });

      let entry = gameCodes.get(code);
      if (!entry) {
        // Mã tạo qua HTTP API (POST /api/game-invites) nằm trong DB chứ
        // không ở map nhớ tạm của socket — tra DB để mã nào cũng vào được.
        try {
          const sDoc = await gameSessionService.getSessionByCode(code);
          if (sDoc) entry = { gameId: sDoc.gameId, hostUserId: sDoc.hostUserId, sessionId: sDoc.id };
        } catch (_) { /* ignore */ }
      }
      if (!entry) return socket.emit(EVENTS.GAME_JOINED, { ok: false, error: "Mã phòng không hợp lệ hoặc đã hết hạn" });

      const { gameId, hostUserId, sessionId } = entry;
      const joinerName = socket.data.user?.name || socket.data.playerId || "Ẩn danh";
      const joinerId = socket.data.user?.sub || socket.data.playerId;

      // An toàn trẻ em: phụ huynh chỉ vào phòng của bé đã liên kết với mình.
      if (socket.data.user?.role === "parent" && hostUserId !== joinerId) {
        const linked = await parentService.isLinked(joinerId, hostUserId).catch(() => false);
        if (!linked) {
          return socket.emit(EVENTS.GAME_JOINED, { ok: false, error: "Bố/mẹ cần liên kết với bé chủ phòng trước khi vào chơi cùng." });
        }
      }

      // Join game session in DB
      if (sessionId) {
        try {
          await gameSessionService.joinSession(sessionId, {
            guestUserId: joinerId,
            guestName: joinerName,
          });
        } catch (e) {
          console.error("[socket] Failed to join game session by code:", e.message);
        }
      }

      // Join the socket room
      socket.join(roomName(gameId));
      socket.data.gameId = gameId;

      // Notify the host
      const hostSocket = findSocketByUserId(io, hostUserId);
      if (hostSocket) {
        hostSocket.emit(EVENTS.GAME_INVITE_ACCEPTED, {
          acceptedBy: joinerId,
          acceptedByName: joinerName,
          gameId,
          sessionId,
        });
      }

      if (sessionId) {
        const sess = { id: sessionId, hostUserId, guestUserId: joinerId, guestName: joinerName };
        registerCoopPresence(io, socket, sess, false);
        if (hostSocket) registerCoopPresence(io, hostSocket, sess, false);
        socket.join(xoRoomName(sessionId));
        if (hostSocket) hostSocket.join(xoRoomName(sessionId));
        const match = startXoMatch(sessionId, hostUserId, joinerId);
        socket.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, joinerId));
        if (hostSocket) hostSocket.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, hostUserId));
      }

      socket.emit(EVENTS.GAME_JOINED, { ok: true, gameId, hostUserId, sessionId });
    });

    // ===== Coop 2 máy — bridge chung cho 4 game coop HTML =====
    // Room riêng theo sessionId của lời mời (gameSessions), KHÔNG dùng
    // room theo gameId (mọi người chơi cùng game sẽ lẫn nước đi).
    // Chỉ host/guest của session mới vào được room và gửi nước đi.
    socket.on(EVENTS.COOP_JOIN, async (data = {}) => {
      const sessionId = data.sessionId;
      const userId = socket.data.user?.sub || socket.data.playerId;
      // KHÔNG từ chối lặng: client cần ack để biết mình có thật sự trong
      // room hay không (danh tính socket cũ/ẩn danh, guest chưa được ghi
      // nhận...) rồi tự nối lại với phiên mới và thử lại. Từ chối lặng
      // là gốc cảnh khách đứng lobby, host chơi với bot mang tên khách.
      const deny = (reason) => socket.emit(EVENTS.COOP_MOVE, {
        sessionId: sessionId || null, kind: "coop-join-denied", reason,
      });
      if (!sessionId) return deny("missing-session");
      if (!userId) return deny("anonymous");
      try {
        const session = await gameSessionService.getSession(sessionId);
        if (!session || session.status === "finished") return deny("session-not-found");
        if (session.hostUserId !== userId && session.guestUserId !== userId) return deny("not-a-member");
        // Presence theo session: phòng chờ (ready=false) và lobby trong
        // game (ready=true) dùng chung một đăng ký, không mất khi chuyển
        // màn hình. Phát game:presence cho cả room + ack cho người vừa vào.
        const wasInRoom = !!socket.data.coopSessions?.has(sessionId);
        registerCoopPresence(io, socket, session, data.ready === true, { instanceId: data.instanceId, displayName: data.displayName });
        const started = coopStarted.get(sessionId) || null;
        const entered = coopEntered.get(sessionId) || null;
        socket.emit(EVENTS.COOP_MOVE, {
          sessionId, kind: "coop-joined",
          entered: !!entered,
          enteredBy: entered?.by || null,
          enteredByName: entered?.byName || null,
          enteredByInstance: entered?.byInstance || null,
          isHost: session.hostUserId === userId,
          started: !!started,
          startMove: started?.move || null,
          // Kèm người bắt đầu: loader chuyển start vào iframe cần playerId,
          // thiếu nó game Quiz/Math/Memory/Nối Từ lọc bỏ start phát lại
          // (guest kẹt sảnh dù server đã ghi nhận ván bắt đầu).
          startedBy: started?.by || null,
          startedByName: started?.byName || null,
          startedByInstance: started?.byInstance || null,
        });
        socket.emit(EVENTS.COOP_MOVE, {
          sessionId, kind: "coop-role", isHost: session.hostUserId === userId,
        });
        // Vào muộn sau khi đồng đội đã bắt đầu → phát lại start cho riêng
        // người vừa vào để tự vào ván (cùng seed/chủ đề), không chờ nữa.
        const myInstance = data.instanceId || socket.id;
        if (started && (started.byInstance ? started.byInstance !== myInstance : started.by !== userId)) {
          socket.emit(EVENTS.COOP_MOVE, {
            ...started.move, sessionId, replayed: true,
            playerId: started.byInstance || started.by, userId: started.by,
            instanceId: started.byInstance || undefined, playerName: started.byName || "Bạn",
          });
        }
        // Chỉ báo khi socket này mới vào room — client hỏi lại trạng
        // thái mỗi 3 giây, báo mỗi lần sẽ làm lobby đồng đội render lại.
        if (!wasInRoom) {
          socket.to(`coop:${sessionId}`).emit(EVENTS.COOP_MOVE, {
            sessionId, kind: "partner-joined",
            playerId: data.instanceId || userId, userId,
            instanceId: data.instanceId || undefined,
            playerName: data.displayName || socket.data.user?.name || "Bạn",
          });
        }
      } catch (e) {
        console.error("[socket] coop join failed:", e.message);
        deny("server-error");
      }
    });

    socket.on(EVENTS.COOP_MOVE, async (data = {}) => {
      const { sessionId, move } = data;
      if (!sessionId || !move || typeof move !== "object") return;
      if (!socket.data.coopSessions?.has(sessionId)) {
        // Nước đi tới TRƯỚC COOP_JOIN: socket vừa nối lại (tự phục hồi danh
        // tính) mà client đã bấm BẮT ĐẦU trong lúc ngắt — emit bị đệm và
        // xả trước khi join kịp xử lý. Trước đây bỏ lặng nên start không
        // bao giờ tới đồng đội, khách đứng lobby mãi (test live 12/12:
        // phụ huynh thấy đủ 2 người, học sinh chơi một mình). Tự đăng ký
        // lại nếu đúng host/guest của session rồi relay như thường.
        const userId = socket.data.user?.sub || socket.data.playerId;
        if (!userId) return;
        try {
          const session = await gameSessionService.getSession(sessionId);
          if (!session || session.status === "finished") return;
          if (session.hostUserId !== userId && session.guestUserId !== userId) return;
          registerCoopPresence(io, socket, session, true, { instanceId: move.instanceId, displayName: move.playerName });
        } catch { return; }
      }
      // Ghi nhớ start để phát lại cho đồng đội vào muộn (xem COOP_JOIN).
      // First-start-wins: start thứ hai (máy kia cũng bấm, chủ đề khác)
      // không được ghi đè bộ câu hỏi/chủ đề của ván đang chạy.
      const myInstance = move.instanceId || socket.id;
      if (move.kind === "enter") {
        // Chỉ khi đủ người thật trong phòng mới kéo nhau vào game;
        // chưa đủ thì bỏ qua (nút phía client cũng đang disabled).
        const members = coopPresence.get(sessionId);
        if (!members || members.size < 2) return;
        const existing = coopEntered.get(sessionId);
        const payload = {
          kind: "enter", sessionId,
          playerId: myInstance,
          userId: socket.data.user?.sub || socket.data.playerId,
          instanceId: myInstance,
          playerName: move.playerName || socket.data.user?.name || "Bạn",
        };
        if (existing) {
          // Đã có người bấm trước: trả tín hiệu gốc cho người bấm sau
          // để máy đó cũng tự vào (first-enter-wins, không phát trùng).
          if (existing.byInstance !== myInstance) {
            socket.emit(EVENTS.COOP_MOVE, {
              kind: "enter", sessionId, replayed: true,
              playerId: existing.byInstance || existing.by, userId: existing.by,
              instanceId: existing.byInstance || undefined,
              playerName: existing.byName || "Bạn",
            });
          }
          return;
        }
        coopEntered.set(sessionId, {
          by: payload.userId, byName: payload.playerName,
          byInstance: myInstance, at: Date.now(),
        });
        socket.to(`coop:${sessionId}`).emit(EVENTS.COOP_MOVE, payload);
        emitCoopPresence(io, sessionId);
        return;
      }
      if (move.kind === "start" && coopStarted.has(sessionId)) {
        // Start thứ hai không ghi đè ván — nhưng phải trả start GỐC cho
        // riêng người vừa bấm để máy đó vào đúng bộ câu qOrder của host.
        // Trước đây bỏ lặng: guest bấm tay vào ván khác câu, điểm lệch.
        const started = coopStarted.get(sessionId);
        if (started.byInstance !== myInstance) {
          socket.emit(EVENTS.COOP_MOVE, {
            ...started.move, sessionId, replayed: true,
            playerId: started.byInstance || started.by, userId: started.by,
            instanceId: started.byInstance || undefined, playerName: started.byName || "Bạn",
          });
        }
        return;
      }
      if (move.kind === "start") {
        coopStarted.set(sessionId, {
          move, by: socket.data.user?.sub || socket.data.playerId,
          byName: move.playerName || socket.data.user?.name || "Bạn",
          byInstance: myInstance, at: Date.now(),
        });
      }
      const payload = {
        ...move,
        sessionId,
        // playerId = instance của tab gửi: game lọc "nước của mình" theo
        // playerId, mà userId hai tab chung phiên có thể trùng nhau.
        playerId: myInstance,
        userId: socket.data.user?.sub || socket.data.playerId,
        instanceId: myInstance,
        playerName: move.playerName || socket.data.user?.name || socket.data.playerId || "Bạn",
      };
      if (move.kind === "start") {
        // Phát cho CẢ room (kể cả người gửi — game phía host đã ở màn
        // playing nên tự bỏ qua) + presence kèm started: hai đường độc
        // lập đưa guest vào ván, một đường lỡ vẫn còn đường kia.
        socket.to(`coop:${sessionId}`).emit(EVENTS.COOP_MOVE, payload);
        emitCoopPresence(io, sessionId);
      } else {
        socket.to(`coop:${sessionId}`).emit(EVENTS.COOP_MOVE, payload);
      }
    });

    // Rời session coop tường minh (thoát hẳn khỏi phòng/ván).
    socket.on(EVENTS.COOP_LEAVE, (data = {}) => {
      if (data.sessionId) unregisterCoopPresence(io, socket, data.sessionId);
    });

    // Multiplayer game move sync (for board games like XO)
    socket.on(EVENTS.GAME_MOVE, (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      if (!gameId) return;
      const playerName = socket.data.user?.name || socket.data.playerId || "Ẩn danh";
      socket.to(roomName(gameId)).emit(EVENTS.GAME_MOVE, {
        ...data,
        playerName,
        playerId: socket.data.playerId || socket.data.user?.sub,
      });
    });

    // Generic state sync for multiplayer games
    socket.on(EVENTS.GAME_STATE_SYNC, (data = {}) => {
      const gameId = data.gameId || socket.data.gameId;
      if (!gameId) return;
      socket.to(roomName(gameId)).emit(EVENTS.GAME_STATE_SYNC, data);
    });

    // ===== XO (Caro) — nước đi được server xác thực & tự tính thắng thua =====
    socket.on(EVENTS.XO_MOVE, (data = {}) => {
      const { sessionId, row, col } = data;
      if (!sessionId || typeof row !== "number" || typeof col !== "number") return;

      const match = xoMatches.get(sessionId);
      if (!match || match.over) return;

      const userId = socket.data.user?.sub || socket.data.playerId;
      const myLetter = match.players.X === userId ? "X" : match.players.O === userId ? "O" : null;
      if (!myLetter) return; // không thuộc trận này — bỏ qua, không cho chèn nước đi vào trận của người khác
      if (myLetter !== match.turn) return; // không đúng lượt

      const key = xoCellKey(row, col);
      if (match.grid.has(key)) return; // ô đã có quân

      match.grid.set(key, myLetter);
      match.lastActivityAt = Date.now();

      const won = checkXoWin(match.grid, row, col, myLetter);
      if (won) {
        match.over = true;
        match.scores[myLetter]++;
      } else {
        match.turn = myLetter === "X" ? "O" : "X";
      }

      // Người gửi đã tự vẽ nước đi của mình (optimistic) — chỉ cần báo cho đối thủ
      socket.to(xoRoomName(sessionId)).emit(EVENTS.XO_MOVE_RESULT, { sessionId, row, col, player: myLetter });

      if (won) {
        io.to(xoRoomName(sessionId)).emit(EVENTS.XO_RESULT, {
          sessionId, winner: myLetter, winnerUserId: userId, scores: match.scores,
        });
        // Server tự cộng xu dựa trên kết quả nó tự tính — không tin số xu
        // do client khai báo qua "add-coins" nữa.
        addCoins(userId, 50).catch((e) => console.error("[socket] xo addCoins failed:", e.message));
      }
    });

    // Client xin đồng bộ lại toàn bộ bàn cờ (mới kết nối / vừa reconnect
    // sau khi rớt mạng / tải lại trang) — trả về trạng thái hiện tại thay
    // vì để ván đấu coi như mất trắng.
    socket.on(EVENTS.XO_SYNC_REQUEST, (data = {}) => {
      const { sessionId } = data;
      if (!sessionId) return;
      const match = xoMatches.get(sessionId);
      if (!match) return;
      socket.join(xoRoomName(sessionId));
      const userId = socket.data.user?.sub || socket.data.playerId;
      socket.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, userId));
    });

    // Chơi lại trong cùng phòng — reset bàn cờ ở server (điểm số giữ
    // nguyên), chỉ người trong trận mới được yêu cầu.
    socket.on(EVENTS.XO_REMATCH, (data = {}) => {
      const { sessionId } = data;
      if (!sessionId) return;
      const match = xoMatches.get(sessionId);
      if (!match) return;
      const userId = socket.data.user?.sub || socket.data.playerId;
      if (match.players.X !== userId && match.players.O !== userId) return;

      match.grid = new Map();
      match.turn = "X";
      match.over = false;
      match.lastActivityAt = Date.now();

      const hostSock = findSocketByUserId(io, match.players.X);
      const guestSock = findSocketByUserId(io, match.players.O);
      if (hostSock) hostSock.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, match.players.X));
      if (guestSock) guestSock.emit(EVENTS.XO_SYNC, xoSyncPayload(sessionId, match, match.players.O));
    });

    socket.on("disconnect", () => {
      // Hiện diện: socket cuối cùng của user ngắt → báo offline cho vòng
      // bạn bè/đối tác của họ. User ẩn danh (chơi game) không có presence.
      if (userId) {
        handlePresenceDisconnect(io, socket, userId).catch((e) =>
          console.error("[presence] disconnect failed:", e.message)
        );
      }
      const gameId = socket.data.gameId;
      if (gameId) removePlayer(io, socket, gameId);
      // Hiện diện session coop: báo cho đồng đội còn lại ngay khi ngắt.
      if (socket.data.coopSessions) {
        for (const sid of [...socket.data.coopSessions]) unregisterCoopPresence(io, socket, sid);
      }
    });
  });

  return io;
}

function createSession(gameId) {
  const session = {
    gameId,
    status: "waiting", // waiting | playing | finished
    questions: [],
    index: 0,
    players: new Map(), // playerId -> { id, name, score, correctAnswers }
    answered: new Set(),
    timer: null,
    questionStart: 0,
  };
  sessions.set(gameId, session);
  return session;
}

function removePlayer(io, socket, gameId) {
  const playerId = socket.data.playerId;
  const session = sessions.get(gameId);
  socket.data.gameId = null;
  socket.data.playerId = null;
  socket.leave(roomName(gameId));
  if (!session || !playerId) return;
  if (session.players.delete(playerId)) {
    io.to(roomName(gameId)).emit(EVENTS.PLAYER_LEFT, { players: playersList(session) });
  }
}

function playersList(session) {
  return [...session.players.values()].map(({ id, name, score, correctAnswers }) => ({ id, name, score, correctAnswers }));
}

function sortedPlayers(session) {
  return playersList(session).sort((a, b) => b.score - a.score);
}

function findSocketByUserId(io, userId) {
  for (const [, s] of io.sockets.sockets) {
    if (s.data.user?.sub === userId || s.data.playerId === userId) return s;
  }
  return null;
}

function startQuestion(io, gameId) {
  const session = sessions.get(gameId);
  if (!session || session.status !== "playing") return;
  const q = session.questions[session.index];
  if (!q) return advance(io, gameId);

  const duration = q.timeLimit || 20;
  session.answered = new Set();
  session.questionStart = Date.now();

  // Gửi câu hỏi KHÔNG kèm đáp án đúng và gameId cho học sinh
  const { correctAnswer, gameId: _gid, ...publicQuestion } = q;
  io.to(roomName(gameId)).emit(EVENTS.QUESTION_STARTED, {
    question: publicQuestion,
    index: session.index,
    duration,
  });

  session.timer = setTimeout(() => {
    io.to(roomName(gameId)).emit(EVENTS.QUESTION_ENDED, { index: session.index });
    advance(io, gameId);
  }, (duration + 1) * 1000);
}

function advance(io, gameId) {
  const session = sessions.get(gameId);
  if (!session || session.status !== "playing") return;

  const nextIndex = session.index + 1;
  if (nextIndex >= session.questions.length) {
    session.status = "finished";
    const leaderboard = sortedPlayers(session);
    io.to(roomName(gameId)).emit(EVENTS.GAME_FINISHED, { gameId, leaderboard });
    persistResults(session);
    return;
  }
  session.index = nextIndex;
  io.to(roomName(gameId)).emit(EVENTS.NEXT_QUESTION, { index: nextIndex });
  startQuestion(io, gameId);
}

// Lưu kết quả của từng người chơi vào CSDL (không làm chậm realtime)
async function persistResults(session) {
  const total = session.questions.length;
  for (const p of session.players.values()) {
    try {
      await resultService.submit({
        gameId: session.gameId,
        playerId: p.id,
        playerName: p.name,
        score: p.score,
        correctAnswers: p.correctAnswers,
        totalQuestions: total,
        accuracy: total ? Math.round((p.correctAnswers / total) * 100) : 0,
        completionTime: 0,
      });
    } catch (e) {
      console.error("[socket] Lỗi lưu kết quả:", e.message);
    }
  }
}
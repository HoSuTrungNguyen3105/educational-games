// Event names cho Socket.IO.
// Backend hiện tại chưa có Socket.IO — dùng danh sách chuẩn theo spec frontend.
// Khi backend phát triển, event name phải khớp với backend.
export const SOCKET_EVENTS = {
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
  // Cập nhật cảm xúc (reaction) của một tin nhắn DM — payload
  // { conversationId, messageId, reactions, userId, icon }.
  CHAT_REACTION: "chat:reaction",
  CHAT_TYPING: "chat:typing",
  CHAT_READ: "chat:read",

  // Hiện diện online — server chỉ gửi trong vòng bạn bè + đối tác DM 1-1.
  // SNAPSHOT: toàn bộ danh sách người trong vòng đang online (khi vừa nối).
  // ONLINE/OFFLINE: thay đổi của từng người sau đó.
  PRESENCE_SNAPSHOT: "presence:snapshot",
  PRESENCE_ONLINE: "presence:online",
  PRESENCE_OFFLINE: "presence:offline",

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
  // Hiện diện phòng chờ/lobby theo session coop — server phát danh sách
  // host+guest (tên, vai, sẵn sàng) mỗi khi vào/ra; phòng chờ hiển thị
  // theo đây thay vì đếm theo room gameId gắn với mount màn hình.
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

  // Game version — server bắn khi giáo viên publish bản mới (refactor_game.md GĐ4)
  GAME_VERSION_UPDATED: "game.version.updated",
};
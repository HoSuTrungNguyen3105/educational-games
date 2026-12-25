import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import * as notificationService from "../services/notificationService.js";
import * as gameSessionService from "../services/gameSessionService.js";
import * as parentService from "../services/parentService.js";
import { sendSuccess, sendError } from "../utils/response.js";

// Helper to generate code like socket.js
function generateGameCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// This will be injected from app.js after io is created — we store reference
let ioRef = null;
export function setGameInviteIO(io) { ioRef = io; }

const EVENTS = {
  GAME_INVITE_RECEIVED: "game:invite:received",
  GAME_INVITE_SEND: "game:invite:send",
};

function findSocketByUserId(io, userId) {
  if (!io) return null;
  for (const [, s] of io.sockets.sockets) {
    if (s.data?.user?.sub === userId || s.data?.playerId === userId) return s;
  }
  return null;
}

const router = Router();

// POST /api/game-invites — gửi lời mời chơi (HTTP, đảm bảo notification + push ngay cả khi socket chưa connect)
router.post("/", authenticate, async (req, res, next) => {
  try {
    const { toUserId, gameId, gameName, gameCode: clientCode, sessionId: clientSessionId } = req.body || {};
    if (!toUserId || !gameId) return sendError(res, "toUserId và gameId là bắt buộc", 400);

    const fromUserId = req.user.sub;
    if (String(toUserId) === String(fromUserId)) return sendError(res, "Không thể tự mời chính mình", 400);
    // Chưa kết bạn vẫn mời chơi trực tiếp được (Nguyên đổi luật
    // 14/12/2026) — nút Kết bạn chỉ là lựa chọn thêm ở giao diện.
    const fromUsername = req.user.username || "";
    const fromName = req.user.name || fromUsername || "Ẩn danh";

    // 1. Phiên chơi: chủ phòng đang ở phòng chờ sẵn (đã tạo mã/link) thì
    // mời thêm người vào ĐÚNG phòng đó — trước đây mỗi lời mời tạo một
    // session mới nên người được mời vào phòng khác với phòng chủ đang chờ.
    let session = null;
    if (clientSessionId) {
      const existing = await gameSessionService.getSession(clientSessionId).catch(() => null);
      if (existing && existing.hostUserId === fromUserId
        && String(existing.gameId) === String(gameId)
        && gameSessionService.isSessionJoinable(existing)) {
        session = existing;
      }
    }
    const gameCode = session?.gameCode || clientCode || generateGameCode();
    if (!session) {
      try {
        session = await gameSessionService.createSession({
          gameId, gameName, gameCode,
          hostUserId: fromUserId,
          hostName: fromName,
        });
      } catch (e) {
        console.error("[game-invites] createSession error:", e.message);
      }
    }
    const sessionId = session?.id || null;

    // 2. Save notification to DB + send FCM push (fire-and-forget inside createNotification)
    let notif = null;
    try {
      notif = await notificationService.createNotification({
        fromUserId, fromUsername, fromName,
        toUserId, gameId, gameName, gameCode,
        type: "game_invite",
        title: `👥 ${fromName} mời chơi`,
        message: gameName ? `${fromName} mời bạn chơi "${gameName}"` : `${fromName} mời bạn chơi cùng`,
        // Link mở thẳng game + mã phòng: người nhận (mọi vai trò) bấm vào
        // là tự join đúng phòng chờ của chủ phòng, không phải nhập mã tay.
        data: { sessionId, gameCode, link: `#/play/${gameId}?coop=${gameCode}` },
      });
    } catch (e) {
      console.error("[game-invites] createNotification error:", e.message);
    }

    // 2b. Also create a DM chat message so it appears in "Tin nhắn" (ConversationList)
    try {
      const { getDmConversationId, sendMessage } = await import("../services/chatService.js");
      const { getOrCreateDM } = await import("../services/conversationService.js");
      await getOrCreateDM(fromUserId, toUserId);
      const dmId = getDmConversationId(fromUserId, toUserId);
      await sendMessage({
        conversationId: dmId,
        senderId: fromUserId,
        playerName: fromName,
        content: `👥 ${fromName} mời bạn chơi "${gameName || 'XO'}" — Mã phòng: ${gameCode}. Vào mục "Tin nhắn" hoặc bấm "Chấp nhận" ở thông báo để tham gia!`,
      });
      // Ensure conversationMembers exists for listing
      const { addMember } = await import("../services/conversationService.js");
      await addMember(dmId, fromUserId, fromName);
      await addMember(dmId, toUserId, null);
    } catch (e) {
      console.error("[game-invites] DM message error:", e.message);
    }

    // 3. Try realtime delivery via socket nếu target đang online
    if (ioRef) {
      // Phát cho MỌI socket của user (room user:<id>), không chỉ socket
      // đầu tiên tìm thấy — socket cũ/tab khác giữ danh tính cũ sẽ nuốt
      // mất lời mời nếu chọn trúng nó (họ lỗi chuyển tài khoản 12/12).
      ioRef.to(`user:${toUserId}`).emit(EVENTS.GAME_INVITE_RECEIVED, {
          fromUserId, fromUsername, fromName,
          gameId, gameName, gameCode, sessionId,
        });
      // Register code for join-by-code on this io instance (mirror socket.js gameCodes)
      if (!ioRef._gameCodes) ioRef._gameCodes = new Map();
      if (gameCode) ioRef._gameCodes.set(gameCode, { gameId, hostUserId: fromUserId, sessionId, createdAt: Date.now() });
    }

    sendSuccess(res, { ok: true, sessionId, gameCode, notificationId: notif?.id }, "Đã gửi lời mời");
  } catch (e) {
    next(e);
  }
});

// POST /api/game-invites/room — tạo phòng coop + MÃ PHÒNG cho BẤT KỲ vai
// trò nào (học sinh/phụ huynh/giáo viên/admin) để mời người khác bằng mã
// hoặc link, không cần chọn người nhận trước. Trước đây phòng chỉ được
// tạo khi học sinh mời phụ huynh đã liên kết, nên admin vào phòng chờ
// không có mã/link mời ai được (Nguyên báo 13/12/2026).
router.post("/room", authenticate, async (req, res, next) => {
  try {
    const { gameId, gameName } = req.body || {};
    if (!gameId) return sendError(res, "gameId là bắt buộc", 400);
    const gameCode = generateGameCode();
    const session = await gameSessionService.createSession({
      gameId, gameName, gameCode,
      hostUserId: req.user.sub,
      hostName: req.user.name || req.user.username || "Chủ phòng",
    });
    if (ioRef) {
      if (!ioRef._gameCodes) ioRef._gameCodes = new Map();
      ioRef._gameCodes.set(gameCode, { gameId, hostUserId: req.user.sub, sessionId: session.id, createdAt: Date.now() });
    }
    sendSuccess(res, publicSession(session), "Đã tạo phòng chơi cùng nhau");
  } catch (e) {
    next(e);
  }
});

// ── Vào phòng bằng MÃ PHÒNG do học sinh tạo ─────────────────────────────
// Học sinh tạo lời mời (POST / ở trên) → nhận MÃ PHÒNG 6 ký tự đưa cho
// phụ huynh. Phụ huynh nhập mã này ở "Nhập mã game từ bé": tra cứu ở đây
// trước, nếu không phải mã phòng thì client mới lùi về mã vé của giáo viên.
// An toàn trẻ em: phụ huynh chỉ vào được phòng của bé ĐÃ LIÊN KẾT với mình.
// Độ tươi phòng (waiting 24h / active 2h) do gameSessionService định nghĩa
// dùng chung — pending và join-by-code không tự đặt hạn riêng nữa.
async function loadSessionForJoin(code, user) {
  const clean = String(code || "").trim().toUpperCase();
  if (!clean) return { error: "Thiếu mã phòng", status: 400 };
  const session = await gameSessionService.findSessionByCode(clean);
  if (!session || session.status === "finished") {
    return { error: "Không tìm thấy phòng chơi với mã này. Kiểm tra lại mã bé đưa nhé!", status: 404 };
  }
  if (!gameSessionService.isSessionJoinable(session)) {
    // Phòng cũ bỏ dở (đặc biệt active hàng giờ) — đóng luôn để không còn
    // hiện ở lưới Chơi cùng con, và báo hết hạn thay vì cho vào phòng trống.
    gameSessionService.expireStaleSessions([session]).catch(() => {});
    return { error: "Phòng chơi này đã hết hạn. Nhờ bé tạo phòng mới nhé!", status: 404 };
  }
  if (session.hostUserId !== user.sub && user.role === "parent") {
    // Chỉ bắt liên kết khi chủ phòng là HỌC SINH (an toàn trẻ em). Phòng
    // do giáo viên/admin/phụ huynh tạo và gửi mã/link mời tường minh thì
    // phụ huynh vào được bằng chính mã đó.
    let hostRole = null;
    try {
      const { getCollection } = await import("../db.js");
      const host = await getCollection("users").findOne({ id: session.hostUserId }, { projection: { role: 1 } });
      hostRole = host?.role || null;
    } catch { /* không tra được → giữ kiểm tra liên kết như cũ */ }
    const linked = hostRole && hostRole !== "student"
      ? true
      : await parentService.isLinked(user.sub, session.hostUserId).catch(() => false);
    if (!linked) {
      return {
        error: "Bố/mẹ chưa liên kết với bé chủ phòng. Hãy liên kết bằng mã liên kết 6 số của bé ở Góc phụ huynh trước, rồi quay lại nhập mã phòng nhé!",
        status: 403,
      };
    }
  }
  return { session };
}

function publicSession(session) {
  return {
    sessionId: session.id,
    gameId: session.gameId,
    gameName: session.gameName,
    gameCode: session.gameCode,
    hostUserId: session.hostUserId,
    hostName: session.hostName,
    status: session.status,
    createdAt: session.createdAt || null,
    updatedAt: session.updatedAt || null,
    // Client dựa vào hai field này để ẩn nút vào phòng khi hết hạn,
    // không tự tính lại hạn ở phía trình duyệt.
    joinable: gameSessionService.isSessionJoinable(session),
    expiresAt: (() => {
      const t = gameSessionService.sessionExpiresAt(session);
      return t ? new Date(t).toISOString() : null;
    })(),
  };
}

// GET /api/game-invites/by-code/:code — tra cứu phòng theo mã (chưa vào)
router.get("/by-code/:code", authenticate, async (req, res, next) => {
  try {
    const { session, error, status } = await loadSessionForJoin(req.params.code, req.user);
    if (error) return sendError(res, error, status);
    sendSuccess(res, publicSession(session));
  } catch (e) {
    next(e);
  }
});

// POST /api/game-invites/join-by-code — vào phòng theo mã + báo host realtime
router.post("/join-by-code", authenticate, async (req, res, next) => {
  try {
    const { session, error, status } = await loadSessionForJoin(req.body?.code, req.user);
    if (error) return sendError(res, error, status);

    let joined = session;
    if (session.status === "waiting" || !session.guestUserId) {
      joined = (await gameSessionService.joinSession(session.id, {
        guestUserId: req.user.sub,
        guestName: req.user.name || req.user.username || "Phụ huynh",
      })) || session;
    } else if (session.hostUserId !== req.user.sub && session.guestUserId && session.guestUserId !== req.user.sub) {
      return sendError(res, "Phòng này đã có người khác vào rồi.", 409);
    }

    if (ioRef && session.hostUserId !== req.user.sub) {
      ioRef.to(`user:${session.hostUserId}`).emit(EVENTS.GAME_INVITE_ACCEPTED, {
          acceptedBy: req.user.sub,
          acceptedByName: req.user.name || req.user.username || "Phụ huynh",
          gameId: session.gameId,
          sessionId: session.id,
        });
    }

    sendSuccess(res, publicSession(joined), "Đã vào phòng chơi cùng bé");
  } catch (e) {
    next(e);
  }
});

async function thumbnailsForInvites(rows) {
  const ids = [...new Set(rows.map((r) => String(r.gameId || "")).filter(Boolean))];
  if (!ids.length) return new Map();
  try {
    const { getCollection } = await import("../db.js");
    const { ObjectId } = await import("mongodb");
    const objectIds = ids.filter((id) => /^[0-9a-f]{24}$/i.test(id)).map((id) => new ObjectId(id));
    const games = await getCollection("games").find({
      $or: [{ id: { $in: ids } }, ...(objectIds.length ? [{ _id: { $in: objectIds } }] : [])],
    }).project({ id: 1, thumbnail: 1, image: 1 }).toArray();
    const map = new Map();
    for (const g of games) {
      const thumb = g.thumbnail || g.image || null;
      if (!thumb) continue;
      if (g.id) map.set(String(g.id), thumb);
      if (g._id) map.set(String(g._id), thumb);
    }
    return map;
  } catch { return new Map(); }
}

// GET /api/game-invites/pending — lời mời đang chờ của các con đã liên kết
// (trang Chơi cùng con của phụ huynh): chỉ phòng CÒN TƯƠI do con làm chủ
// (waiting ≤24h, active ≤2h kể từ cập nhật cuối — gameSessionService),
// mới nhất trước, mỗi (con, game) một phòng mới nhất. Phòng quá hạn bị
// đóng lười thành finished và không còn hiện kèm nút vào phòng nữa —
// trước đây mọi phòng active trong 24h đều hiện "Đang chơi" dù cũ hàng giờ.
router.get("/pending", authenticate, async (req, res, next) => {
  try {
    const children = req.user.role === "parent"
      ? await parentService.listChildren(req.user.sub).catch(() => [])
      : [];
    const childIds = (Array.isArray(children) ? children : children?.children || [])
      .map((c) => c.id || c.studentId).filter(Boolean);
    if (!childIds.length) return sendSuccess(res, { invites: [] });
    const { getCollection } = await import("../db.js");
    const now = Date.now();
    const since = new Date(now - gameSessionService.WAITING_TTL_MS).toISOString();
    const rows = await getCollection("gameSessions")
      .find({ hostUserId: { $in: childIds }, status: { $in: ["waiting", "active"] }, createdAt: { $gte: since } })
      .sort({ createdAt: -1 }).limit(50).toArray();
    const fresh = rows.filter((r) => gameSessionService.isSessionJoinable(r, now));
    if (fresh.length < rows.length) {
      gameSessionService.expireStaleSessions(rows, now).catch(() => {});
    }
    // Con bấm mời nhiều lần cùng một game → nhiều phòng waiting trùng;
    // chỉ giữ phòng mới nhất của mỗi (con, game).
    const thumbs = await thumbnailsForInvites(fresh);
    const seen = new Set();
    const invites = [];
    for (const r of fresh) {
      const key = `${r.hostUserId}:${r.gameId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      invites.push({ ...publicSession(r), guestUserId: r.guestUserId || null, thumbnail: thumbs.get(String(r.gameId)) || null });
      if (invites.length >= 20) break;
    }
    sendSuccess(res, { invites });
  } catch (e) { next(e); }
});

export default router;

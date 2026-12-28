import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import * as chatService from "../services/chatService.js";
import * as reactionService from "../services/reactionService.js";
import * as convService from "../services/conversationService.js";
import * as notificationService from "../services/notificationService.js";
import { sendSuccess, sendCreated, sendError, buildPagination } from "../utils/response.js";

const router = Router();

// Injected from server.js after initSocket — realtime emit for DM messages
let chatIO = null;
export function setChatIO(io) { chatIO = io; }

const CHAT_MESSAGE_EVENT = "chat:message";
const CHAT_REACTION_EVENT = "chat:reaction";

// Emit DM message to both participants' user rooms (realtime)
function emitDmMessage(conversationId, msg) {
  if (!chatIO || !conversationId?.startsWith("dm:")) return;
  const parts = conversationId.split(":");
  if (parts.length !== 3) return;
  const [, userA, userB] = parts;
  try {
    chatIO.to(`user:${userA}`).to(`user:${userB}`).emit(CHAT_MESSAGE_EVENT, msg);
  } catch (e) {
    console.error("[chat] emitDmMessage failed:", e.message);
  }
}

// Emit reaction update to both participants' user rooms (realtime) —
// payload nhẹ { conversationId, messageId, reactions, userId, icon } để
// phía còn lại cập nhật chip cảm xúc ngay, không cần tải lại tin nhắn.
function emitDmReaction(conversationId, payload) {
  if (!chatIO || !conversationId?.startsWith("dm:")) return;
  const parts = conversationId.split(":");
  if (parts.length !== 3) return;
  const [, userA, userB] = parts;
  try {
    chatIO.to(`user:${userA}`).to(`user:${userB}`).emit(CHAT_REACTION_EVENT, payload);
  } catch (e) {
    console.error("[chat] emitDmReaction failed:", e.message);
  }
}

async function ensureDmConversation(userId1, userId2) {
  const conv = await convService.getOrCreateDM(userId1, userId2);
  await convService.addMember(conv.id, userId1);
  await convService.addMember(conv.id, userId2);
  return conv;
}

// Phòng chat game (id thường): mọi tài khoản đã đăng nhập đều đọc/gửi được.
// Hội thoại DM (dm:userA:userB): chỉ hai người tham gia mới được truy cập.
function canAccessConversation(req, conversationId) {
  if (typeof conversationId !== "string" || !conversationId.startsWith("dm:")) return true;
  const parts = conversationId.split(":");
  return parts.length === 3 && (parts[1] === req.user?.sub || parts[2] === req.user?.sub);
}

router.get("/dm/:targetUserId/messages", authenticate, async (req, res, next) => {
  try {
    const { targetUserId } = req.params;
    const { limit, before } = req.query;
    const currentUserId = req.user.sub;
    const convId = chatService.getDmConversationId(currentUserId, targetUserId);
    const result = await chatService.listMessages(convId, { before, limit: Number(limit) });
    sendSuccess(res, result.items || [], "success", buildPagination({ total: result.total || 0 }));
  } catch (e) {
    next(e);
  }
});

router.post("/dm/:targetUserId/messages", authenticate, async (req, res, next) => {
  try {
    const { targetUserId } = req.params;
    const { content, clientMessageId, type, kind, sticker, enc } = req.body;
    const currentUserId = req.user.sub;
    const userName = req.user.name || "Ẩn danh";
    const userUsername = req.user.username || "";
    const convId = chatService.getDmConversationId(currentUserId, targetUserId);
    await ensureDmConversation(currentUserId, targetUserId);
    const msg = await chatService.sendMessage({
      conversationId: convId, senderId: currentUserId, playerName: userName, content, clientMessageId, type, kind, sticker, enc,
    });
    // Realtime: push message to both participants (admin/student chat pages)
    emitDmMessage(convId, msg);
    notificationService.createNotification({
      fromUserId: currentUserId,
      fromUsername: userUsername,
      fromName: userName,
      toUserId: targetUserId,
      type: "chat_message",
      title: `💬 ${userName}`,
      // Tin mã hóa đầu-cuối: server không có nội dung gốc — thông báo chỉ
      // ghi nhãn chung, không kèm ciphertext. msg.content đã là nhãn mô
      // tả khi gửi sticker (xem chatService).
      message: msg.enc ? "🔒 Tin nhắn đã được mã hóa" : (msg.content || "").substring(0, 100),
      gameId: convId,
      data: { conversationId: convId },
    }).catch((e) => console.error("[chat] createNotification failed:", e));
    sendCreated(res, msg);
  } catch (e) {
    next(e);
  }
});

// Thả / gỡ / đổi cảm xúc cho một tin nhắn DM (toggle — xem reactionService).
// Trả về tin nhắn đã cập nhật; đồng thời bắn "chat:reaction" tới cả hai phía.
router.post("/dm/:targetUserId/messages/:messageId/reaction", authenticate, async (req, res, next) => {
  try {
    const { targetUserId, messageId } = req.params;
    const { icon } = req.body || {};
    const currentUserId = req.user.sub;
    const convId = chatService.getDmConversationId(currentUserId, targetUserId);
    const result = await reactionService.toggleReaction({
      conversationId: convId, messageId, userId: currentUserId, icon,
    });
    emitDmReaction(convId, {
      conversationId: convId,
      messageId,
      reactions: result.reactions,
      userId: currentUserId,
      icon: result.myIcon,
    });
    sendSuccess(res, result.message);
  } catch (e) {
    next(e);
  }
});

router.get("/:conversationId/messages", authenticate, async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    if (!canAccessConversation(req, conversationId)) return sendError(res, "Forbidden", 403);
    const { limit, before } = req.query;
    const result = await chatService.listMessages(conversationId, { before, limit: Number(limit) });
    sendSuccess(res, result.items || [], "success", buildPagination({ total: result.total || 0 }));
  } catch (e) {
    next(e);
  }
});

router.post("/:conversationId/messages", authenticate, async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    if (!canAccessConversation(req, conversationId)) return sendError(res, "Forbidden", 403);
    const { content, clientMessageId, type, enc } = req.body || {};
    const senderId = req.user.sub;
    if (!senderId) return sendError(res, "Unauthorized", 401);
    const userName = req.user.name || "Ẩn danh";
    const userUsername = req.user.username || "";
    const msg = await chatService.sendMessage({
      conversationId, senderId, playerName: userName, content, clientMessageId, type, enc,
    });
    emitDmMessage(conversationId, msg);

    // Create notification for DM conversations
    if (conversationId.startsWith("dm:")) {
      const parts = conversationId.split(":");
      if (parts.length === 3) {
        const recipientId = parts[1] === senderId ? parts[2] : parts[1];
        if (recipientId && recipientId !== senderId) {
          notificationService.createNotification({
            fromUserId: senderId,
            fromUsername: userUsername,
            fromName: userName,
            toUserId: recipientId,
            type: "chat_message",
            title: `💬 ${userName}`,
            message: msg.enc ? "🔒 Tin nhắn đã được mã hóa" : (content || "").substring(0, 100),
            gameId: conversationId,
            data: { conversationId },
          }).catch((e) => console.error("[chat] createNotification failed:", e));
        }
      }
    }

    sendCreated(res, msg);
  } catch (e) {
    next(e);
  }
});

router.post("/:conversationId/read", authenticate, async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    if (!canAccessConversation(req, conversationId)) return sendError(res, "Forbidden", 403);
    const { messageId } = req.body || {};
    if (!messageId) return sendError(res, "Thiếu messageId", 400);
    await chatService.markRead(conversationId, req.user.sub, messageId);
    sendSuccess(res, { ok: true });
  } catch (e) {
    next(e);
  }
});

router.get("/:conversationId/unread", authenticate, async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    if (!canAccessConversation(req, conversationId)) return sendError(res, "Forbidden", 403);
    const unread = await chatService.getUnreadCount(conversationId, req.user.sub);
    sendSuccess(res, { unread });
  } catch (e) {
    next(e);
  }
});

export default router;

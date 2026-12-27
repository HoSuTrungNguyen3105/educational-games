import { apiFetch, getCurrentUser } from "./api.js";
import {
  configureChatCrypto,
  ensureIdentity,
  encryptMessage,
  queuePendingMessage,
  listPendingMessages,
  flushPendingMessages,
  E2EE_NO_PEER_KEY,
} from "../lib/chatCrypto.js";

// Nối tầng vận chuyển khóa công khai cho module E2EE: đăng khóa của mình
// (PUT /conversations/me/key) và lấy khóa của đối tác (GET
// /conversations/keys/:userId). Khóa riêng không đi qua đây.
configureChatCrypto({
  publishKey: (publicKey) =>
    apiFetch("/conversations/me/key", { method: "PUT", body: { publicKey } }),
  fetchKey: (userId) =>
    apiFetch(`/conversations/keys/${encodeURIComponent(userId)}`),
  postEncryptedDm: (targetUserId, enc, clientMessageId) =>
    apiFetch(`/chat/dm/${encodeURIComponent(targetUserId)}/messages`, {
      method: "POST",
      body: { enc, clientMessageId },
    }),
});

/**
 * Tạo (nếu chưa có) cặp khóa E2EE của user hiện tại và đăng khóa công
 * khai. Các màn hình chat gọi khi mở để người khác có thể mã hóa tin gửi
 * cho mình. Lỗi (mạng/trình duyệt cũ) không chặn việc dùng chat.
 */
export async function ensureChatIdentity() {
  const me = getCurrentUser();
  if (!me?.id) return;
  try {
    await ensureIdentity(me.id);
  } catch {
    /* E2EE chưa sẵn sàng trên thiết bị này — gửi tin sẽ báo rõ khi cần */
  }
  // Nhân tiện xả hàng chờ: đối tác nào đã có khóa thì các tin chờ của
  // mình tự động mã hóa và gửi thật ngay lúc này.
  try {
    await flushPendingMessages(me.id);
  } catch {
    /* hàng chờ còn đó, lần mở chat sau sẽ thử lại */
  }
}

/** Tin DM của mình đang chờ gửi cho đối tác này (chưa có khóa của họ). */
export function getQueuedDmMessages(peerId) {
  const me = getCurrentUser();
  if (!me?.id) return [];
  return listPendingMessages(me.id, peerId);
}

/** Thử xả hàng chờ ngay (khi quay lại tab, mở lại cuộc trò chuyện...). */
export async function flushDmOutbox() {
  const me = getCurrentUser();
  if (!me?.id) return [];
  try {
    return await flushPendingMessages(me.id);
  } catch {
    return [];
  }
}

export const chatApi = {
  async listMessages(conversationId, { before, limit = 30 } = {}) {
    const params = new URLSearchParams();
    if (before) params.set("before", before);
    if (limit) params.set("limit", String(limit));
    const qs = params.toString();
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/messages${qs ? `?${qs}` : ""}`);
  },

  async sendMessage(conversationId, { content, clientMessageId, type } = {}) {
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/messages`, {
      method: "POST",
      body: { content, clientMessageId, ...(type ? { type } : {}) },
    });
  },

  // Tương thích cả chữ ký cũ (conversationId, playerId, messageId) lẫn mới
  // (conversationId, messageId): server luôn lấy danh tính từ token.
  async markRead(conversationId, playerIdOrMessageId, maybeMessageId) {
    const messageId = maybeMessageId ?? playerIdOrMessageId;
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/read`, {
      method: "POST",
      body: { messageId },
    });
  },

  async getUnread(conversationId) {
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/unread`);
  },

  async listDmMessages(targetUserId, { before, limit = 30 } = {}) {
    const params = new URLSearchParams();
    if (before) params.set("before", before);
    if (limit) params.set("limit", String(limit));
    const qs = params.toString();
    return apiFetch(`/chat/dm/${encodeURIComponent(targetUserId)}/messages${qs ? `?${qs}` : ""}`);
  },

  // Gửi tin DM: MÃ HÓA ĐẦU-CUỐI ngay tại đây — nội dung gốc được mã hóa
  // bằng AES-256-GCM và chuyển thành chuỗi Binary (xem lib/chatCrypto)
  // rồi mới gửi; server chỉ nhận/lưu/chuyển tiếp ciphertext, không đọc
  // được nội dung.
  // Đối tác CHƯA có khóa công khai (chưa từng mở chat trên bản E2EE):
  // không chặn, không báo lỗi — tin vào hàng chờ trên máy mình và tự gửi
  // thật ngay khi họ có khóa (theo yêu cầu của Nguyên 2026-12-01: "gửi
  // cho tôi luôn, bên kia mở lên thì thấy thôi"). Trả về một bản ghi tạm
  // có cờ `queued` để UI hiển thị tin như đã gửi.
  // Đối tác ĐÃ BỊ XÓA thì encryptMessage ném E2EE_PEER_DELETED — UI xử lý
  // riêng (màn hình chat đã khóa ô nhập với tài khoản đã xóa).
  async sendDmMessage(targetUserId, { content, clientMessageId }) {
    const me = getCurrentUser();
    if (!me?.id) throw new Error("Chưa đăng nhập");
    let enc;
    try {
      enc = await encryptMessage(me.id, targetUserId, content);
    } catch (e) {
      if (e?.code === E2EE_NO_PEER_KEY) {
        queuePendingMessage(me.id, targetUserId, content, clientMessageId);
        return {
          id: clientMessageId,
          conversationId: `dm:${[me.id, targetUserId].sort().join(":")}`,
          senderId: me.id,
          playerName: me.name || "Ẩn danh",
          type: "text",
          kind: "text",
          reactions: [],
          content,
          clientMessageId,
          queued: true,
          createdAt: new Date().toISOString(),
        };
      }
      throw e;
    }
    return apiFetch(`/chat/dm/${encodeURIComponent(targetUserId)}/messages`, {
      method: "POST",
      body: { enc, clientMessageId },
    });
  },

  // Gửi sticker: đi qua đúng luồng gửi tin DM (server tự kiểm tra chặn và
  // lưu kind: "sticker" + nhãn mô tả) — sticker là id trong bộ emojiIcons.
  async sendDmSticker(targetUserId, { sticker, clientMessageId }) {
    return apiFetch(`/chat/dm/${encodeURIComponent(targetUserId)}/messages`, {
      method: "POST",
      body: { kind: "sticker", sticker, clientMessageId },
    });
  },

  // Thả / gỡ / đổi cảm xúc cho một tin nhắn DM (toggle phía server).
  // Trả về tin nhắn đã cập nhật (kèm mảng reactions mới).
  async toggleDmReaction(targetUserId, messageId, icon) {
    return apiFetch(
      `/chat/dm/${encodeURIComponent(targetUserId)}/messages/${encodeURIComponent(messageId)}/reaction`,
      { method: "POST", body: { icon } }
    );
  },
};

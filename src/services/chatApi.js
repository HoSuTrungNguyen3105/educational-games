import { apiFetch, getCurrentUser } from "./api.js";
import {
  configureChatCrypto,
  ensureIdentity,
  encryptMessage,
} from "../lib/chatCrypto.js";

// Nối tầng vận chuyển khóa công khai cho module E2EE: đăng khóa của mình
// (PUT /conversations/me/key) và lấy khóa của đối tác (GET
// /conversations/keys/:userId). Khóa riêng không đi qua đây.
configureChatCrypto({
  publishKey: (publicKey) =>
    apiFetch("/conversations/me/key", { method: "PUT", body: { publicKey } }),
  fetchKey: (userId) =>
    apiFetch(`/conversations/keys/${encodeURIComponent(userId)}`),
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
}

export const chatApi = {
  async listMessages(conversationId, { before, limit = 30 } = {}) {
    const params = new URLSearchParams();
    if (before) params.set("before", before);
    if (limit) params.set("limit", String(limit));
    const qs = params.toString();
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/messages${qs ? `?${qs}` : ""}`);
  },

  async sendMessage(conversationId, { content, senderId, playerName, clientMessageId }) {
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/messages`, {
      method: "POST",
      body: { content, senderId, playerName, clientMessageId },
    });
  },

  async markRead(conversationId, playerId, messageId) {
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/read`, {
      method: "POST",
      body: { playerId, messageId },
    });
  },

  async getUnread(conversationId, playerId) {
    return apiFetch(`/chat/${encodeURIComponent(conversationId)}/unread?playerId=${encodeURIComponent(playerId)}`);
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
  // được nội dung. Đối tác chưa có khóa công khai → encryptMessage ném
  // lỗi có code E2EE_NO_PEER_KEY / E2EE_PEER_DELETED để UI báo rõ.
  async sendDmMessage(targetUserId, { content, clientMessageId }) {
    const me = getCurrentUser();
    if (!me?.id) throw new Error("Chưa đăng nhập");
    const enc = await encryptMessage(me.id, targetUserId, content);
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

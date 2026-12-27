import { getCollection } from "../db.js";
import { isBlockedBetween } from "./blockService.js";
import { isReactionIcon, STICKER_CONTENT } from "./reactionService.js";

const MESSAGES = "messages";
const MAX_MESSAGE_LENGTH = 500;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

import { timeUid } from "../utils/id.js";

/**
 * Tạo conversationId cho DM giữa 2 user (deterministic).
 */
export function getDmConversationId(userId1, userId2) {
  const sorted = [userId1, userId2].sort();
  return `dm:${sorted[0]}:${sorted[1]}`;
}

/**
 * Lấy tin nhắn theo conversation (gameId), cursor-based pagination.
 * @param {string} gameId
 * @param {{ before?: string, limit?: number }} opts
 */
export async function listMessages(gameId, { before, limit } = {}) {
  const n = Math.min(Math.max(1, Number(limit) || DEFAULT_LIMIT), MAX_LIMIT);
  const query = { conversationId: gameId };
  if (before) {
    // Cursor = message id → tìm createdAt của nó rồi query older
    const cursor = await getCollection(MESSAGES).findOne({ id: before });
    if (cursor) {
      query.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, id: { $lt: cursor.id } },
      ];
    }
  }
  const items = await getCollection(MESSAGES)
    .find(query)
    .sort({ createdAt: -1, id: -1 })
    .limit(n + 1)
    .toArray();

  const hasMore = items.length > n;
  const sliced = hasMore ? items.slice(0, n) : items;
  const nextCursor = hasMore && sliced.length > 0 ? sliced[sliced.length - 1].id : null;

  return { items: sliced.reverse(), nextCursor, hasMore };
}

// ── Tin nhắn mã hóa đầu-cuối (E2EE) ─────────────────────────────────────
// Client mã hóa bằng AES-256-GCM (Web Crypto) rồi chuyển ciphertext + IV
// thành chuỗi Binary (0/1) mới gửi lên. Server CHỈ kiểm tra định dạng,
// lưu và chuyển tiếp — không có khóa nên không đọc được nội dung. Giới
// hạn độ dài tính theo ciphertext: plaintext tối đa MAX_MESSAGE_LENGTH ký
// tự (≤ 4 byte UTF-8/ký tự) + 16 byte auth tag → binary dài tối đa
// (500*4 + 16) * 8 ≈ 16.128 ký tự; chừa biên tới 25.000.
export const ENC_ALG = "A256GCM";
const ENC_IV_BINARY_LENGTH = 12 * 8; // IV 12 byte → 96 ký tự 0/1
const ENC_DATA_MAX_BINARY_LENGTH = 25000;

export function validateEnc(enc) {
  if (!enc || typeof enc !== "object") throw new Error("Dữ liệu mã hóa không hợp lệ");
  if (enc.v !== 1 || enc.alg !== ENC_ALG) throw new Error("Phiên bản mã hóa không được hỗ trợ");
  const { iv, data } = enc;
  if (typeof iv !== "string" || iv.length !== ENC_IV_BINARY_LENGTH || !/^[01]+$/.test(iv)) {
    throw new Error("IV của tin nhắn mã hóa không hợp lệ");
  }
  if (
    typeof data !== "string" ||
    data.length < 8 ||
    data.length % 8 !== 0 ||
    data.length > ENC_DATA_MAX_BINARY_LENGTH ||
    !/^[01]+$/.test(data)
  ) {
    throw new Error("Nội dung tin nhắn mã hóa không hợp lệ");
  }
  return { v: 1, alg: ENC_ALG, iv, data };
}

/**
 * Gửi tin nhắn mới. Hỗ trợ idempotency qua clientMessageId.
 */
export async function sendMessage({ conversationId, senderId, playerName, content, clientMessageId, type = "text", kind, sticker, enc }) {
  // kind: "text" (mặc định) | "sticker". Tin sticker không có nội dung chữ —
  // `sticker` là định danh biểu tượng trong tập cho phép (reactionService),
  // còn `content` lưu nhãn mô tả để danh sách cuộc trò chuyện / thông báo
  // hiển thị thay cho mã icon. Kiểm tra chặn ở dưới áp dụng như tin thường.
  const msgKind = kind === "sticker" ? "sticker" : "text";
  // Tin mã hóa: client KHÔNG gửi content gốc (yêu cầu E2EE) — validate
  // payload enc rồi lưu content rỗng. Có enc mà sai định dạng thì từ chối
  // thẳng, không âm thầm lưu như tin thường.
  const cleanEnc = enc != null ? validateEnc(enc) : null;
  let text = cleanEnc ? "" : String(content || "").trim();
  if (msgKind === "sticker") {
    if (!isReactionIcon(sticker)) throw new Error("Biểu tượng cảm xúc không hợp lệ");
    text = STICKER_CONTENT;
  } else if (!cleanEnc) {
    if (!text) throw new Error("Nội dung tin nhắn không được để trống");
    if (text.length > MAX_MESSAGE_LENGTH) throw new Error(`Tin nhắn tối đa ${MAX_MESSAGE_LENGTH} ký tự`);
  }
  if (!conversationId) throw new Error("Thiếu conversationId");
  if (!senderId) throw new Error("Thiếu senderId");

  // DM 1-1 (id dạng "dm:userA:userB"): một phía đã chặn phía kia → từ chối
  // gửi ở CẢ hai chiều. Đây là điểm chung duy nhất của mọi đường gửi tin
  // (REST /chat/dm, REST /chat/:id và socket) nên chặn tại đây là đủ; phòng
  // game (conversationId không có tiền tố "dm:") không bị ảnh hưởng. Lỗi
  // trung tính — người bị chặn không biết mình bị chặn (xem blockService).
  let dmOtherId = null;
  if (conversationId.startsWith("dm:")) {
    const parts = conversationId.split(":");
    if (parts.length === 3 && (parts[1] === senderId || parts[2] === senderId)) {
      dmOtherId = parts[1] === senderId ? parts[2] : parts[1];
      if (await isBlockedBetween(senderId, dmOtherId)) {
        throw new Error("Không thể gửi tin nhắn cho người này");
      }
    }
  }

  // Idempotency: nếu clientMessageId đã tồn tại → trả về message cũ
  if (clientMessageId) {
    const existing = await getCollection(MESSAGES).findOne({ clientMessageId });
    if (existing) return existing;
  }

  // Đối tác DM đã bị xóa tài khoản (không còn trong users) → không gửi
  // thêm tin mới vào cuộc trò chuyện cũ. Đặt SAU idempotency để lần gửi
  // lại của một tin ĐÃ lưu thành công vẫn trả về tin cũ thay vì lỗi.
  // Đây là điểm chung của mọi đường gửi (REST + socket + sticker) nên
  // chặn tại đây là đủ, kể cả khi client bỏ qua cờ `deleted`.
  if (dmOtherId) {
    const other = await getCollection("users").findOne(
      { id: dmOtherId },
      { projection: { _id: 0, id: 1 } },
    );
    if (!other) {
      throw new Error("Người dùng này đã bị xóa tài khoản nên không gửi tin nhắn được nữa");
    }
  }

  const msg = {
    id: timeUid("msg"),
    conversationId,
    senderId,
    playerName: String(playerName || "Ẩn danh").slice(0, 24),
    clientMessageId: clientMessageId || null,
    type,
    kind: msgKind,
    sticker: msgKind === "sticker" ? sticker : null,
    reactions: [],
    content: text,
    // Chỉ có ở tin mã hóa đầu-cuối: { v, alg, iv, data } đều là chuỗi
    // Binary (0/1) do client tạo; server không giải mã được.
    ...(cleanEnc ? { enc: cleanEnc } : {}),
    createdAt: new Date().toISOString(),
  };

  await getCollection(MESSAGES).insertOne({ ...msg });
  return msg;
}

/**
 * Đánh dấu đã đọc: lưu lastReadMessageId cho player trong conversation.
 */
export async function markRead(gameId, playerId, messageId) {
  if (!gameId || !playerId || !messageId) return;
  const col = getCollection(MESSAGES);
  // Lưu vào collection readStates (nhẹ, riêng biệt)
  const readCol = getCollection("chatReadStates");
  await readCol.updateOne(
    { conversationId: gameId, playerId },
    { $set: { lastReadMessageId: messageId, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

/**
 * Lấy unread count cho một player trong conversation.
 * Đếm số message mới hơn lastReadMessageId.
 */
export async function getUnreadCount(gameId, playerId) {
  if (!gameId || !playerId) return 0;
  const readCol = getCollection("chatReadStates");
  const state = await readCol.findOne({ conversationId: gameId, playerId });
  // "Chưa đọc" chỉ tính tin của NGƯỜI KHÁC — trước đây đếm cả tin do chính
  // player gửi (giống lỗi ở conversationService.listConversationsEnriched).
  if (!state?.lastReadMessageId) {
    // Chưa đọc gì → đếm tất cả tin đến
    return getCollection(MESSAGES).countDocuments({
      conversationId: gameId,
      senderId: { $ne: playerId },
    });
  }
  const cursor = await getCollection(MESSAGES).findOne({ id: state.lastReadMessageId });
  if (!cursor) return 0;
  return getCollection(MESSAGES).countDocuments({
    conversationId: gameId,
    senderId: { $ne: playerId },
    $or: [
      { createdAt: { $gt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { $gt: cursor.id } },
    ],
  });
}

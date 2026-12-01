import { getCollection } from "../db.js";

const CONVERSATIONS = "conversations";
const MEMBERS = "conversationMembers";
const MESSAGES = "messages";
const READ_STATES = "chatReadStates";

import { timeUid as uid } from "../utils/id.js";
import { escapeRegex } from "../utils/escapeRegex.js";

/**
 * Tạo hoặc lấy conversation DM giữa 2 user.
 * Dùng chung format "dm:userA:userB" với chatService.
 */
export async function getOrCreateDM(userId1, userId2) {
  const sorted = [userId1, userId2].sort();
  const convId = `dm:${sorted[0]}:${sorted[1]}`;

  const existing = await getCollection(CONVERSATIONS).findOne({ id: convId });
  if (existing) return existing;

  const conv = {
    id: convId,
    type: "dm",
    memberIds: sorted,
    name: null,
    createdAt: new Date().toISOString(),
  };
  await getCollection(CONVERSATIONS).updateOne(
    { id: convId },
    { $setOnInsert: conv },
    { upsert: true }
  );
  return conv;
}

/**
 * Thêm member vào conversation.
 */
export async function addMember(conversationId, userId, displayName) {
  await getCollection(MEMBERS).updateOne(
    { conversationId, userId },
    { $set: { conversationId, userId, displayName: displayName || null, joinedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

/**
 * Lấy danh sách conversation mà user tham gia.
 */
export async function listConversations(userId) {
  // 1) Tìm từ conversationMembers
  const memberDocs = await getCollection(MEMBERS)
    .find({ userId })
    .toArray();

  const memberConvIds = memberDocs.map((m) => m.conversationId);

  // 2) Nếu có memberConvIds → lấy conversations
  if (memberConvIds.length > 0) {
    const convs = await getCollection(CONVERSATIONS)
      .find({ id: { $in: memberConvIds } })
      .sort({ createdAt: -1 })
      .toArray();
    return convs;
  }

  // 3) Fallback: tìm từ messages collection (DM format)
  const regexA = new RegExp(`^dm:${escapeRegex(userId)}:[^:]+$`);
  const regexB = new RegExp(`^dm:[^:]+:${escapeRegex(userId)}$`);

  const dmMessages = await getCollection("messages")
    .find({
      $or: [
        { conversationId: { $regex: regexA } },
        { conversationId: { $regex: regexB } },
      ],
    })
    .project({ conversationId: 1, createdAt: 1 })
    .toArray();

  if (dmMessages.length === 0) return [];

  // Lấy unique conversationIds
  const convIdSet = new Set(dmMessages.map((m) => m.conversationId));
  const convIds = [...convIdSet];

  // Tìm conversations đã tồn tại
  const existingConvs = await getCollection(CONVERSATIONS)
    .find({ id: { $in: convIds } })
    .toArray();
  const existingMap = new Map(existingConvs.map((c) => [c.id, c]));

  const result = [];
  for (const convId of convIds) {
    const existing = existingMap.get(convId);
    if (existing) {
      result.push(existing);
    } else {
      // Tạo placeholder conversation
      const parts = convId.split(":");
      const memberIds = parts.length === 3 ? [parts[1], parts[2]].sort() : [];
      const placeholder = {
        id: convId,
        type: "dm",
        memberIds,
        name: null,
        createdAt: dmMessages.find((m) => m.conversationId === convId)?.createdAt || new Date().toISOString(),
      };
      await getCollection(CONVERSATIONS).updateOne(
        { id: convId },
        { $setOnInsert: placeholder },
        { upsert: true }
      );
      result.push(placeholder);
    }
  }

  return result.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

/**
 * Lấy danh sách conversation với last message + unread count.
 */
export async function listConversationsEnriched(userId) {
  const convs = await listConversations(userId);
  if (convs.length === 0) return [];

  const convIds = convs.map(c => c.id);

  // Get last message for each conversation
  const lastMessages = await getCollection(MESSAGES)
    .find({ conversationId: { $in: convIds } })
    .sort({ createdAt: -1 })
    .toArray();

  // Group by conversationId, keep only the latest
  const lastMsgMap = {};
  for (const msg of lastMessages) {
    if (!lastMsgMap[msg.conversationId]) {
      lastMsgMap[msg.conversationId] = msg;
    }
  }

  // Get unread counts
  const readStates = await getCollection(READ_STATES)
    .find({ conversationId: { $in: convIds }, playerId: userId })
    .toArray();
  const readStateMap = {};
  for (const rs of readStates) readStateMap[rs.conversationId] = rs;

  // Tóm tắt đối tác của các cuộc trò chuyện DM (id/username/name/avatar) —
  // client KHÔNG tự tra được qua GET /users/:id vì endpoint đó đòi quyền
  // users.view (chỉ giáo viên/admin có; học sinh bị 403), khiến danh sách
  // cuộc trò chuyện không hiện tên đối tác và bấm vào không mở được chat.
  // DTO mang sẵn `partner` thì client không cần gọi thêm API nào.
  const partnerIds = [...new Set(
    convs
      .filter((c) => c.type === "dm" && Array.isArray(c.memberIds))
      .map((c) => c.memberIds.find((id) => id !== userId))
      .filter(Boolean)
  )];
  const partnerById = new Map();
  if (partnerIds.length > 0) {
    const users = await getCollection("users")
      .find({ id: { $in: partnerIds } })
      .project({ _id: 0, id: 1, username: 1, name: 1, avatarLoadout: 1 })
      .toArray();
    for (const u of users) partnerById.set(u.id, { ...u, avatarLoadout: u.avatarLoadout || null });
  }

  const enriched = [];
  for (const conv of convs) {
    const lastMsg = lastMsgMap[conv.id];
    const readState = readStateMap[conv.id];
    let unread = 0;

    if (lastMsg) {
      // "Chưa đọc" chỉ tính tin ĐẾN (của người khác) — trước đây đếm cả tin
      // do CHÍNH user gửi nên vừa tự gửi 1 tin là huy hiệu đã hiện "1".
      if (!readState?.lastReadMessageId) {
        // Chưa đọc gì → đếm tất cả tin đến trong conv
        unread = await getCollection(MESSAGES).countDocuments({
          conversationId: conv.id,
          senderId: { $ne: userId },
        });
      } else {
        const readMsg = await getCollection(MESSAGES).findOne({ id: readState.lastReadMessageId });
        if (readMsg) {
          unread = await getCollection(MESSAGES).countDocuments({
            conversationId: conv.id,
            senderId: { $ne: userId },
            $or: [
              { createdAt: { $gt: readMsg.createdAt } },
              { createdAt: readMsg.createdAt, id: { $gt: readMsg.id } },
            ],
          });
        }
      }
    }

    const partnerId = conv.type === "dm" && Array.isArray(conv.memberIds)
      ? conv.memberIds.find((id) => id !== userId)
      : null;

    // Đối tác không còn trong collection users = tài khoản ĐÃ BỊ XÓA. Trả
    // placeholder có cờ `deleted` để client hiện "Người dùng đã bị xóa"
    // ngay trong danh sách thay vì tên cũ — và KHÔNG tự tra GET /users/:id
    // nữa (endpoint đó trả 404 cho user đã xóa, khiến bấm vào cuộc trò
    // chuyện không mở được gì).
    const partner = !partnerId
      ? null
      : partnerById.get(partnerId) || {
          id: partnerId,
          username: null,
          name: "Người dùng đã bị xóa",
          avatarLoadout: null,
          deleted: true,
        };

    enriched.push({
      ...conv,
      partner,
      lastMessage: lastMsg ? {
        // Tin mã hóa đầu-cuối (enc): danh sách chỉ cần biết CÓ tin mã hóa —
        // không trả ciphertext về danh sách, client hiện "🔒 Tin nhắn đã
        // mã hóa" thay cho nội dung.
        content: lastMsg.enc ? null : lastMsg.content,
        encrypted: !!lastMsg.enc,
        senderId: lastMsg.senderId,
        playerName: lastMsg.playerName,
        createdAt: lastMsg.createdAt,
      } : null,
      unread,
    });
  }

  // Sort by last message time (newest first), then by createdAt
  enriched.sort((a, b) => {
    const tA = a.lastMessage?.createdAt || a.createdAt || "";
    const tB = b.lastMessage?.createdAt || b.createdAt || "";
    return tB.localeCompare(tA);
  });

  return enriched;
}

/**
 * Lấy danh sách members của conversation.
 */
export async function listMembers(conversationId) {
  return getCollection(MEMBERS)
    .find({ conversationId })
    .toArray();
}

/**
 * Lưu khóa công khai chat (E2EE) của user. Client tạo cặp khóa ECDH trên
 * trình duyệt, chỉ gửi khóa CÔNG KHAI lên đây; khóa riêng không bao giờ
 * rời thiết bị nên server không thể đọc nội dung tin nhắn.
 */
export async function setChatPublicKey(userId, publicKey) {
  await getCollection("users").updateOne(
    { id: userId },
    { $set: { chatPublicKey: publicKey, chatPublicKeyAt: new Date().toISOString() } }
  );
}

/**
 * Lấy khóa công khai chat của một user:
 * - { userId, publicKey } khi user tồn tại (publicKey null nếu chưa từng
 *   mở chat trên client có E2EE — phía gửi sẽ báo "chưa sẵn sàng mã hóa").
 * - { userId, deleted: true } khi tài khoản đã bị xóa.
 */
export async function getChatPublicKey(userId) {
  const u = await getCollection("users")
    .findOne({ id: userId }, { projection: { _id: 0, id: 1, chatPublicKey: 1 } });
  if (!u) return { userId, deleted: true };
  return { userId, publicKey: u.chatPublicKey || null };
}

/**
 * Lấy conversation theo id.
 */
export async function getById(id) {
  return getCollection(CONVERSATIONS).findOne({ id });
}


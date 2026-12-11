import { getCollection } from "../db.js";

const COLLECTION = "gameSessions";
import { uid } from "../utils/id.js";

// ── Vòng đời phòng chơi ───────────────────────────────────────────────────
// Phòng không tự đóng khi hai bên thoát game (không ai gọi endSession), nên
// status waiting/active tồn tại vô hạn: lưới "Chơi cùng con" từng liệt kê
// 7/8 phòng "Đang chơi" cũ hàng giờ kèm nút vào phòng. Độ tươi là luật
// DUY NHẤT ở đây, dùng chung cho pending + join-by-code:
//   waiting: mã phòng sống 24h kể từ lúc tạo (như INVITE_TTL cũ).
//   active : quá 2h kể từ lần cập nhật cuối (lúc khách vào phòng) coi như
//            ván đã bỏ dở — không còn hiện/không vào lại được nữa.
export const WAITING_TTL_MS = 24 * 60 * 60 * 1000;
export const ACTIVE_TTL_MS = 2 * 60 * 60 * 1000;

export function sessionExpiresAt(session) {
  if (!session) return null;
  if (session.status === "waiting") {
    const t = new Date(session.createdAt).getTime();
    return Number.isFinite(t) ? t + WAITING_TTL_MS : null;
  }
  if (session.status === "active") {
    const t = new Date(session.updatedAt || session.createdAt).getTime();
    return Number.isFinite(t) ? t + ACTIVE_TTL_MS : null;
  }
  return null;
}

/** Phòng còn vào được không (waiting/active và chưa quá hạn tươi). */
export function isSessionJoinable(session, now = Date.now()) {
  const expiresAt = sessionExpiresAt(session);
  return expiresAt !== null && now <= expiresAt;
}

/** Đóng lười các phòng đã quá hạn tươi → finished, để status khớp thực tế. */
export async function expireStaleSessions(sessions, now = Date.now()) {
  const staleIds = (sessions || [])
    .filter((s) => (s.status === "waiting" || s.status === "active") && !isSessionJoinable(s, now))
    .map((s) => s.id)
    .filter(Boolean);
  if (!staleIds.length) return 0;
  const res = await getCollection(COLLECTION).updateMany(
    { id: { $in: staleIds }, status: { $in: ["waiting", "active"] } },
    { $set: { status: "finished", updatedAt: new Date(now).toISOString() } }
  );
  return res.modifiedCount || 0;
}

export async function createSession({ gameId, gameName, gameCode, hostUserId, hostName }) {
  const now = new Date().toISOString();
  const doc = {
    id: uid("session"),
    gameId,
    gameName,
    gameCode,
    hostUserId,
    hostName,
    guestUserId: null,
    guestName: null,
    status: "waiting",
    createdAt: now,
    updatedAt: now,
  };
  await getCollection(COLLECTION).insertOne(doc);
  return doc;
}

export async function joinSession(sessionId, { guestUserId, guestName }) {
  const now = new Date().toISOString();
  const result = await getCollection(COLLECTION).findOneAndUpdate(
    // waiting, hoặc active mà guest còn trống (khách vào sau khi phòng đã
    // chuyển active vì lý do khác) — vẫn ghi nhận guest, nếu không
    // COOP_JOIN sẽ từ chối khách thật vì guestUserId rỗng.
    { id: sessionId, $or: [{ status: "waiting" }, { status: "active", guestUserId: null }] },
    { $set: { guestUserId, guestName, status: "active", updatedAt: now } },
    { returnDocument: "after" }
  );
  return result;
}

export async function getSession(sessionId) {
  return getCollection(COLLECTION).findOne({ id: sessionId });
}

export async function getSessionByCode(gameCode) {
  return getCollection(COLLECTION).findOne({ gameCode, status: "waiting" });
}

export async function findSessionByCode(gameCode) {
  const rows = await getCollection(COLLECTION)
    .find({ gameCode })
    .sort({ createdAt: -1 })
    .limit(1)
    .toArray();
  return rows[0] || null;
}

export async function endSession(sessionId) {
  const now = new Date().toISOString();
  return getCollection(COLLECTION).findOneAndUpdate(
    { id: sessionId },
    { $set: { status: "finished", updatedAt: now } },
    { returnDocument: "after" }
  );
}

export async function getActiveSessionByUser(userId) {
  return getCollection(COLLECTION).findOne({
    $or: [{ hostUserId: userId }, { guestUserId: userId }],
    status: { $in: ["waiting", "active"] },
  });
}

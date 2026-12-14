import { MongoClient } from "mongodb";
import crypto from "node:crypto";
import { config } from "./config.js";

let client;
let db;
let sessionsCol;

const SESSION_ID_PREFIX = "sess_";

/**
 * Chốt chặn khi session store CHƯA kết nối (MongoDB local chưa chạy, hoặc
 * Atlas chập chờn): trước đây các hàm bên dưới lao thẳng vào
 * `sessionsCol.xxx` → TypeError "Cannot read properties of undefined" văng
 * ra khỏi async middleware của proxy → SẬP CẢ TIẾN TRÌNH API (Nguyên gặp
 * 07/12/2026: localhost 502 toàn bộ trong khi production vẫn chạy).
 * Đúng thiết kế đã ghi ở app.js — store mất thì "BFF login sẽ lỗi, API vẫn
 * chạy": hàm ĐỌC degrade về null, hàm DỌN DẸP bỏ qua, hàm GHI ném lỗi 503
 * để route auth (đã có try/catch) trả lỗi sạch thay vì giết tiến trình.
 */
function storeNotConnectedError() {
  return Object.assign(
    new Error("Session store chưa kết nối (MongoDB chưa sẵn sàng) — đăng nhập qua BFF tạm thời không dùng được."),
    { status: 503 }
  );
}
function requireSessionsCol() {
  if (!sessionsCol) throw storeNotConnectedError();
  return sessionsCol;
}

function generateSessionId() {
  return SESSION_ID_PREFIX + crypto.randomBytes(16).toString("hex");
}

export async function connectSessionStore() {
  if (db) return db;
  
  client = new MongoClient(config.mongoUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  });
  
  await client.connect();
  db = client.db(config.dbName);
  sessionsCol = db.collection(config.sessionCollection);
  
  // Create indexes
  await sessionsCol.createIndex({ userId: 1 });
  await sessionsCol.createIndex({ sessionId: 1 }, { unique: true });
  await sessionsCol.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  
  console.log("[BFF] Session store connected");
  return db;
}

export async function createSession(user, accessToken, encryptedRefreshToken, meta = {}) {
  const sessionId = generateSessionId();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.sessionCookieMaxAge);
  
  const session = {
    sessionId,
    userId: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    email: user.email || null,
    // Avatar (mã c/m) + giới tính: SPA cần ngay khung hình đầu để vẽ đúng
    // nhân vật; thiếu là profile/home rơi về SVG mặc định.
    avatar: user.avatar || null,
    gender: user.gender || null,
    ageCode: user.ageCode || null,
    accessToken,
    refreshToken: encryptedRefreshToken, // Store encrypted refresh token
    meta: {
      ua: (meta.ua || "").slice(0, 180),
      ip: (meta.ip || "").slice(0, 60),
    },
    createdAt: now,
    updatedAt: now,
    expiresAt,
    revoked: false,
  };
  
  await requireSessionsCol().insertOne(session);
  return { sessionId, session };
}

export async function getSession(sessionId) {
  if (!sessionId) return null;
  if (!sessionsCol) return null; // store chưa nối → coi như chưa đăng nhập, API vẫn chạy
  return sessionsCol.findOne({ sessionId, revoked: false });
}

export async function updateSessionTokens(sessionId, accessToken, encryptedRefreshToken) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + config.sessionCookieMaxAge);
  
  const result = await requireSessionsCol().findOneAndUpdate(
    { sessionId, revoked: false },
    {
      $set: {
        accessToken,
        refreshToken: encryptedRefreshToken,
        updatedAt: now,
        expiresAt,
      },
    },
    { returnDocument: "after" }
  );
  return result;
}

export async function revokeSession(sessionId) {
  await requireSessionsCol().updateOne(
    { sessionId },
    { $set: { revoked: true, updatedAt: new Date() } }
  );
}

export async function revokeAllUserSessions(userId, exceptSessionId = null) {
  const filter = { userId, revoked: false };
  if (exceptSessionId) {
    filter.sessionId = { $ne: exceptSessionId };
  }
  await requireSessionsCol().updateMany(filter, { $set: { revoked: true, updatedAt: new Date() } });
}

export async function cleanupExpiredSessions() {
  if (!sessionsCol) return; // chạy theo interval — store chưa nối thì bỏ qua, đừng văng lỗi
  await sessionsCol.deleteMany({ expiresAt: { $lt: new Date() } });
}

export async function closeSessionStore() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    sessionsCol = null;
  }
}
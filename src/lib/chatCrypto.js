// ── Mã hóa đầu-cuối (E2EE) cho tin nhắn DM ──────────────────────────────
//
// Thiết kế (theo yêu cầu của Nguyên, 2026-12-01):
//  1. Mọi tin nhắn được mã hóa bằng AES-256-GCM (Web Crypto API) TRÊN
//     TRÌNH DUYỆT trước khi gửi — server không bao giờ nhận nội dung gốc.
//  2. Ciphertext + IV được chuyển thành chuỗi Binary (0/1) để truyền đi
//     và lưu trữ; phía nhận chuyển ngược Binary → bytes rồi giải mã.
//     (Binary chỉ là định dạng truyền — bảo mật nằm ở AES-GCM, không nằm
//     ở lớp Binary.)
//  3. Khóa phiên của một cặp DM suy ra bằng ECDH (P-256) + HKDF từ cặp
//     khóa của hai người: mỗi user tạo MỘT cặp khóa trên trình duyệt,
//     khóa CÔNG KHAI đăng lên server (không phải bí mật), khóa RIÊNG chỉ
//     nằm trong localStorage của trình duyệt đó — không gửi kèm tin nhắn,
//     không lưu plaintext trên server, server không đọc được tin.
//  4. Mỗi tin dùng IV 12 byte ngẫu nhiên riêng; AES-GCM tự gắn auth tag
//     128-bit vào cuối ciphertext — sửa 1 bit là giải mã lỗi ngay.
//  5. TextEncoder/TextDecoder → Unicode đầy đủ (tiếng Việt, emoji).
//
// Giới hạn đã biết: khóa riêng gắn với trình duyệt/thiết bị đã tạo khóa.
// Đổi thiết bị hoặc xóa dữ liệu trình duyệt thì KHÔNG giải mã được tin cũ
// (client hiện "🔒 Không đọc được tin nhắn này") — đúng bản chất E2EE khi
// chưa có cơ chế sao lưu khóa.
//
// Module không import tầng API: nơi dùng (chatApi) gắn "transport" qua
// configureChatCrypto({ publishKey, fetchKey }) để tránh import vòng và
// để kiểm thử được bằng transport giả.

const subtle = globalThis.crypto?.subtle || null;

export const E2EE_NO_PEER_KEY = "E2EE_NO_PEER_KEY";
export const E2EE_PEER_DELETED = "E2EE_PEER_DELETED";
export const E2EE_NO_IDENTITY = "E2EE_NO_IDENTITY";
export const E2EE_UNSUPPORTED = "E2EE_UNSUPPORTED";

let transport = null;
export function configureChatCrypto(t) {
  transport = t;
}

function e2eeError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function requireCrypto() {
  if (!subtle || !globalThis.crypto?.getRandomValues) {
    throw e2eeError(E2EE_UNSUPPORTED, "Trình duyệt không hỗ trợ Web Crypto API");
  }
}

// ── Binary encoding: bytes ↔ chuỗi "0"/"1" ──────────────────────────────
export function bytesToBinary(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(2).padStart(8, "0");
  }
  return out;
}

export function binaryToBytes(bin) {
  if (typeof bin !== "string" || bin.length % 8 !== 0 || !/^[01]*$/.test(bin)) {
    throw new Error("Chuỗi Binary không hợp lệ");
  }
  const out = new Uint8Array(bin.length / 8);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(bin.slice(i * 8, i * 8 + 8), 2);
  }
  return out;
}

// ── Khóa danh tính (một cặp ECDH cho mỗi user, tạo trên trình duyệt) ────
const LS_PREFIX = "edu_e2ee_key_";
const identityCache = new Map(); // userId -> { privateKey, publicKeyJwk }

function lsGet(userId) {
  try {
    const raw = globalThis.localStorage?.getItem(LS_PREFIX + userId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function lsSet(userId, value) {
  try {
    globalThis.localStorage?.setItem(LS_PREFIX + userId, JSON.stringify(value));
  } catch {
    // Chế độ riêng tư / hết quota: khóa chỉ sống trong bộ nhớ phiên này —
    // reload trang là mất khóa (tin cũ không đọc lại được). Không chặn
    // người dùng chat vì lý do này.
  }
}

/**
 * Tải cặp khóa của user từ localStorage; chưa có thì tạo mới (ECDH P-256)
 * và đăng khóa công khai lên server. Trả về { privateKey, publicKeyJwk }.
 */
export async function ensureIdentity(userId) {
  requireCrypto();
  if (!userId) throw e2eeError(E2EE_NO_IDENTITY, "Chưa đăng nhập");
  if (identityCache.has(userId)) return identityCache.get(userId);

  let stored = lsGet(userId);
  if (!stored?.privateJwk || !stored?.publicJwk) {
    const pair = await subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" },
      true,
      ["deriveBits"]
    );
    const privateJwk = await subtle.exportKey("jwk", pair.privateKey);
    const publicJwk = await subtle.exportKey("jwk", pair.publicKey);
    stored = { privateJwk, publicJwk };
    lsSet(userId, stored);
  }

  const privateKey = await subtle.importKey(
    "jwk",
    stored.privateJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveBits"]
  );
  const identity = { privateKey, publicKeyJwk: stored.publicJwk };
  identityCache.set(userId, identity);

  // Đăng (lại) khóa công khai — server upsert nên gọi mỗi lần mở chat là
  // an toàn; lỗi mạng ở bước này không được chặn việc đọc tin cũ.
  if (transport?.publishKey) {
    try {
      await transport.publishKey(stored.publicJwk);
    } catch {
      /* bỏ qua — sẽ đăng lại ở lần mở chat sau */
    }
  }
  return identity;
}

// ── Khóa công khai của đối tác ───────────────────────────────────────────
const peerKeyCache = new Map(); // userId -> JWK | null (null = chưa có khóa)

async function fetchPeerPublicJwk(peerId) {
  if (peerKeyCache.has(peerId)) return peerKeyCache.get(peerId);
  if (!transport?.fetchKey) {
    throw e2eeError(E2EE_NO_PEER_KEY, "Chưa cấu hình đường lấy khóa công khai");
  }
  const res = await transport.fetchKey(peerId);
  if (res?.deleted) {
    throw e2eeError(E2EE_PEER_DELETED, "Người dùng đã bị xóa");
  }
  const jwk = res?.publicKey || null;
  peerKeyCache.set(peerId, jwk);
  return jwk;
}

// ── Khóa phiên DM: ECDH + HKDF → AES-256-GCM ────────────────────────────
const dmKeyCache = new Map(); // "a|b" (sorted) -> CryptoKey

async function deriveDmKey(myId, peerId) {
  const cacheKey = [myId, peerId].sort().join("|");
  if (dmKeyCache.has(cacheKey)) return dmKeyCache.get(cacheKey);

  const identity = await ensureIdentity(myId);
  const peerJwk = await fetchPeerPublicJwk(peerId);
  if (!peerJwk) {
    throw e2eeError(
      E2EE_NO_PEER_KEY,
      "Người này chưa mở chat trên phiên bản mới nên chưa có khóa mã hóa"
    );
  }
  const peerPublicKey = await subtle.importKey(
    "jwk",
    peerJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const sharedBits = await subtle.deriveBits(
    { name: "ECDH", public: peerPublicKey },
    identity.privateKey,
    256
  );
  const hkdfKey = await subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveKey"]);
  const dmKey = await subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new Uint8Array(0),
      info: new TextEncoder().encode("eduplay-dm-e2ee-v1"),
    },
    hkdfKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  dmKeyCache.set(cacheKey, dmKey);
  return dmKey;
}

// ── Mã hóa / giải mã một tin nhắn ────────────────────────────────────────
/**
 * Mã hóa plaintext để gửi cho peerId. Trả về payload enc:
 * { v: 1, alg: "A256GCM", iv: "<96 ký tự 0/1>", data: "<chuỗi 0/1>" } —
 * payload này (và chỉ payload này) được gửi lên server.
 */
export async function encryptMessage(myId, peerId, plaintext) {
  requireCrypto();
  const key = await deriveDmKey(myId, peerId);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plainBytes = new TextEncoder().encode(String(plaintext));
  const cipher = await subtle.encrypt({ name: "AES-GCM", iv }, key, plainBytes);
  return {
    v: 1,
    alg: "A256GCM",
    iv: bytesToBinary(iv),
    data: bytesToBinary(new Uint8Array(cipher)),
  };
}

/**
 * Giải mã một payload enc nhận từ peerId. Ném lỗi nếu khóa không khớp
 * hoặc dữ liệu bị sửa đổi (auth tag GCM không hợp lệ).
 */
export async function decryptMessage(myId, peerId, enc) {
  requireCrypto();
  const key = await deriveDmKey(myId, peerId);
  const iv = binaryToBytes(enc?.iv || "");
  const cipherBytes = binaryToBytes(enc?.data || "");
  const plain = await subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
  return new TextDecoder().decode(plain);
}

/** Xóa cache khóa (dùng khi đăng xuất / đổi tài khoản trên cùng máy). */
export function resetChatCryptoCache() {
  identityCache.clear();
  peerKeyCache.clear();
  dmKeyCache.clear();
}

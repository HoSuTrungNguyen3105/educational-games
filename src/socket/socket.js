import { io } from "socket.io-client";
import { API_BASE, getStoredSessionToken } from "../services/api.js";

// URL mặc định: lấy origin từ API_BASE (backend đã deploy) nếu chưa cấu hình VITE_SOCKET_URL
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE.replace(/\/api\/?$/, "");

// Một instance Socket.IO duy nhất dùng chung toàn frontend.
// Không gọi io() trong component; connect/disconnect do app điều khiển.
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  // Server socket xác thực bằng phiên BFF: gửi session token (cùng giá trị
  // header x-bff-session) trong handshake. Thiếu nó, socket là ẩn danh —
  // server từ chối vào room coop theo session (host/guest check) nên nước
  // đi 2 máy không bao giờ relay được (lỗi test live 11/12/2026).
  auth: (cb) => cb({ bffSession: getStoredSessionToken() }),
});

// ── Vào room coop theo session, có ack + tự phục hồi danh tính ─────────
// Server trả "coop-joined" khi vào được room, "coop-join-denied" khi bị
// từ chối (socket ẩn danh/danh tính cũ, guest chưa ghi nhận...). Bị từ
// chối thì nối lại socket để handshake đọc phiên BFF mới nhất rồi vào lại
// (tối đa 2 lần/session) — trước đây từ chối lặng nên khách đứng lobby
// mãi, host tưởng đồng đội đã vào và chơi với bot mang tên khách.
const desiredCoopJoins = new Map(); // sessionId -> { ready, retries }
let coopJoinWired = false;
function wireCoopJoinRecovery() {
  if (coopJoinWired) return;
  coopJoinWired = true;
  socket.on("game:coop:move", (data) => {
    if (!data?.sessionId) return;
    const want = desiredCoopJoins.get(data.sessionId);
    if (!want) return;
    if (data.kind === "coop-joined") { want.retries = 0; return; }
    if (data.kind === "coop-join-denied" && want.retries < 2) {
      want.retries += 1;
      // Danh tính socket có thể là phiên cũ (kết nối trước khi đăng nhập
      // / đổi tài khoản) → ngắt và nối lại, auth callback đọc token mới.
      try { socket.disconnect(); } catch { /* ignore */ }
      setTimeout(() => { try { socket.connect(); } catch { /* ignore */ } }, 300);
    }
  });
  // Mỗi lần (nối lại) đều đăng ký lại mọi session đang muốn vào — gồm cả
  // sau khi tự phục hồi danh tính ở trên.
  socket.on("connect", () => {
    for (const [sessionId, want] of desiredCoopJoins) {
      socket.emit("game:coop:join", { sessionId, ready: want.ready });
    }
  });
}
export function joinCoopRoom(sessionId, ready) {
  if (!sessionId) return;
  wireCoopJoinRecovery();
  const prev = desiredCoopJoins.get(sessionId);
  desiredCoopJoins.set(sessionId, { ready: !!ready || !!prev?.ready, retries: prev?.retries || 0 });
  if (!socket.connected) socket.connect();
  else socket.emit("game:coop:join", { sessionId, ready: !!ready });
}
export function leaveCoopRoom(sessionId) {
  if (!sessionId) return;
  desiredCoopJoins.delete(sessionId);
  if (socket.connected) socket.emit("game:coop:leave", { sessionId });
}

import { io } from "socket.io-client";
import { APP_BASE, getStoredSessionToken } from "../services/api.js";

// URL mặc định: ORIGIN của backend suy từ APP_BASE nếu chưa cấu hình
// VITE_SOCKET_URL. Trước đây suy từ API_BASE (= BFF_BASE, đuôi "/bff") bằng
// replace(/\/api\/?$/) không khớp gì cả, nên socket nối tới
// ".../educational-games/bff" — Socket.IO hiểu đường đó là NAMESPACE,
// server chỉ có namespace "/" → connect_error vĩnh viễn, nhãn Realtime ở
// dashboard admin đứng đỏ "Chưa kết nối" dù API HTTP vẫn chạy (API đi qua
// APP_BASE nên không lộ lỗi này). APP_BASE tương đối (dev qua Vite proxy)
// → cùng origin, để rỗng.
function defaultSocketUrl() {
  try {
    return new URL(APP_BASE).origin;
  } catch {
    return "";
  }
}
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || defaultSocketUrl();

// Một instance Socket.IO duy nhất dùng chung toàn frontend.
// Không gọi io() trong component; connect/disconnect do app điều khiển.
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  // Backend free ngủ dậy chậm: giữ nhịp nối lại vô hạn với backoff của
  // manager thay vì bỏ cuộc sau vài lần (nhãn trạng thái đọc từ sự kiện
  // connect/disconnect/connect_error nên luôn khớp thực tế).
  reconnection: true,
  reconnectionAttempts: Infinity,
  timeout: 20000,
  // Server socket xác thực bằng phiên BFF: gửi session token (cùng giá trị
  // header x-bff-session) trong handshake. Thiếu nó, socket là ẩn danh —
  // server từ chối vào room coop theo session (host/guest check) nên nước
  // đi 2 máy không bao giờ relay được (lỗi test live 11/12/2026).
  auth: (cb) => cb({ bffSession: getStoredSessionToken() }),
});

// ── Nối socket dùng chung ─────────────────────────────────────────────────
// Mọi nơi cần realtime (dashboard admin, phòng game...) gọi hai hàm này
// thay vì tự socket.connect() rải rác. Auth callback ở trên đọc phiên BFF
// MỚI NHẤT tại thời điểm handshake, nên "nối lại" là đủ để đổi danh tính
// sau khi đăng nhập/đổi tài khoản — không cần gán socket.auth thủ công.
export function ensureSocketConnected() {
  if (!socket.connected) {
    try { socket.connect(); } catch { /* manager tự nối lại theo backoff */ }
  }
  return socket.connected;
}

export function reconnectSocketWithFreshAuth() {
  try {
    if (socket.connected) socket.disconnect();
  } catch { /* ignore */ }
  // Nhịp ngắn để disconnect xong hẳn rồi mới handshake lại với phiên mới
  // (cùng cách coop-join recovery ở dưới đang làm).
  setTimeout(ensureSocketConnected, 300);
}

// ── Vào room coop theo session, có ack + tự phục hồi danh tính ─────────
// Server trả "coop-joined" khi vào được room, "coop-join-denied" khi bị
// từ chối (socket ẩn danh/danh tính cũ, guest chưa ghi nhận...). Bị từ
// chối thì nối lại socket để handshake đọc phiên BFF mới nhất rồi vào lại
// (tối đa 2 lần/session) — trước đây từ chối lặng nên khách đứng lobby
// mãi, host tưởng đồng đội đã vào và chơi với bot mang tên khách.
const desiredCoopJoins = new Map(); // sessionId -> { ready, retries, displayName }

// Danh tính theo TAB cho coop: hai tab cùng trình duyệt chung phiên đăng
// nhập (localStorage/cookie) nên userId hai phía có thể TRÙNG nhau —
// presence gộp thành 1 người, guard "start của mình" chặn luôn start của
// đồng đội, guest kẹt sảnh (test live 14/12 phòng JRQT7H/STM476).
// sessionStorage riêng theo tab: mỗi tab một instance ổn định qua reload.
let coopInstanceId = null;
export function getCoopInstanceId() {
  if (coopInstanceId) return coopInstanceId;
  try {
    coopInstanceId = sessionStorage.getItem("edu_coop_instance");
    if (!coopInstanceId) {
      coopInstanceId = `tab-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      sessionStorage.setItem("edu_coop_instance", coopInstanceId);
    }
  } catch {
    coopInstanceId = `tab-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  }
  return coopInstanceId;
}
let coopJoinWired = false;
function wireCoopJoinRecovery() {
  if (coopJoinWired) return;
  coopJoinWired = true;
  socket.on("game:coop:move", (data) => {
    if (!data?.sessionId) return;
    const want = desiredCoopJoins.get(data.sessionId);
    if (!want) return;
    if (data.kind === "coop-joined") { want.retries = 0; return; }
    if (data.kind === "coop-join-denied" && want.retries >= 2) {
      // Hết lượt tự phục hồi: bỏ ý định vào session này, nếu không mỗi lần
      // socket nối lại (đổi tài khoản/admin) lại join → denied → ngắt/nối
      // vòng lặp, nhãn Realtime admin kẹt "Đang kết nối…" (test 12/12).
      desiredCoopJoins.delete(data.sessionId);
      return;
    }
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
      socket.emit("game:coop:join", { sessionId, ready: want.ready, instanceId: getCoopInstanceId(), displayName: want.displayName || undefined });
    }
  });
}
export function joinCoopRoom(sessionId, ready, displayName) {
  if (!sessionId) return;
  wireCoopJoinRecovery();
  const prev = desiredCoopJoins.get(sessionId);
  const name = displayName || prev?.displayName || null;
  desiredCoopJoins.set(sessionId, { ready: !!ready || !!prev?.ready, retries: prev?.retries || 0, displayName: name });
  if (!socket.connected) socket.connect();
  else socket.emit("game:coop:join", { sessionId, ready: !!ready, instanceId: getCoopInstanceId(), displayName: name || undefined });
}
export function leaveCoopRoom(sessionId) {
  if (!sessionId) return;
  desiredCoopJoins.delete(sessionId);
  if (socket.connected) socket.emit("game:coop:leave", { sessionId });
}

// Đăng xuất / phiên hết hạn / đổi tài khoản: bỏ mọi ý định vào room coop
// của tài khoản cũ và ngắt socket — giữ lại thì socket danh tính mới cứ
// xin vào session của người cũ, bị denied và tự ngắt/nối lặp (admin kẹt
// "Đang kết nối…", coop của tài khoản sau dính session tài khoản trước).
if (typeof window !== "undefined") {
  window.addEventListener("edu-auth-expired", () => {
    desiredCoopJoins.clear();
    try { socket.disconnect(); } catch { /* ignore */ }
  });
}

// Phòng chờ đủ người: một bên bấm "Bắt đầu vào chơi" thì gửi tín hiệu
// enter để bên còn lại tự vào game luôn (server first-enter-wins +
// presence entered làm đường dự phòng khi lỡ push).
export function sendCoopEnter(sessionId, playerName) {
  if (!sessionId) return;
  ensureSocketConnected();
  socket.emit("game:coop:move", {
    sessionId,
    move: { kind: "enter", instanceId: getCoopInstanceId(), playerName: playerName || undefined },
  });
}

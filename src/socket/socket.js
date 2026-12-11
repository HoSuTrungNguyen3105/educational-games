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

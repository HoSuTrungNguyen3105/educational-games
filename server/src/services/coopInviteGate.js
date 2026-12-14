// ── Cổng mời chơi coop: ĐÃ GỠ (Nguyên đổi luật 14/12/2026) ─────────────
// Chưa kết bạn vẫn gửi lời mời chơi trực tiếp được; nút Kết bạn chỉ là
// lựa chọn thêm ở giao diện. File giữ lại để tương thích import cũ,
// không còn nơi nào dùng để chặn mời chơi.
export const NOT_FRIENDS_MESSAGE = "";

export async function canInviteToPlay(fromUserId, toUserId) {
  if (!fromUserId || !toUserId) return false;
  return String(fromUserId) !== String(toUserId);
}

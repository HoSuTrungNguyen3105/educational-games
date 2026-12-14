import * as friendService from "./friendService.js";
import * as parentService from "./parentService.js";

// ── Cổng mời chơi coop trực tiếp theo tên (Nguyên chốt 14/12/2026) ──────
// Chỉ mời chơi trực tiếp được người ĐÃ KẾT BẠN (friendships ACCEPTED).
// Chưa kết bạn → phải gửi lời mời kết bạn, phía kia đồng ý rồi mới mời
// chơi được. Áp dụng mọi vai trò (học sinh/phụ huynh/giáo viên/admin).
// Ngoại lệ giữ nguyên đường cũ:
// - Phụ huynh ↔ con ĐÃ LIÊN KẾT (parentLinks) mời nhau trực tiếp được
//   (đường "Mời bố/mẹ chơi cùng" và phụ huynh mời con).
// - Mã phòng + link mời KHÔNG qua cổng này (người nhận tự chủ động vào
//   phòng bằng mã/link chủ phòng gửi ngoài).
export const NOT_FRIENDS_MESSAGE =
  "Hai bạn chưa kết bạn nên chưa mời chơi trực tiếp được. Hãy gửi lời mời kết bạn trước, bạn ấy đồng ý rồi mới mời chơi nhé!";

export async function canInviteToPlay(fromUserId, toUserId) {
  if (!fromUserId || !toUserId) return false;
  if (String(fromUserId) === String(toUserId)) return false;
  const relation = await friendService.getRelation(fromUserId, toUserId).catch(() => null);
  if (relation?.status === "friends") return true;
  const [parentToChild, childToParent] = await Promise.all([
    parentService.isLinked(fromUserId, toUserId).catch(() => false),
    parentService.isLinked(toUserId, fromUserId).catch(() => false),
  ]);
  return !!(parentToChild || childToParent);
}

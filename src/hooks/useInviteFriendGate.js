import { useCallback, useState } from "react";
import { friendApi } from "../services/friendApi.js";

/**
 * Cổng kết bạn cho mời chơi trực tiếp (Nguyên chốt 14/12/2026): chỉ bạn
 * bè (hoặc phụ huynh↔con đã liên kết — server gắn canInvite) mới bấm
 * "Mời chơi" được. Chưa kết bạn → "Kết bạn"; đang chờ → trạng thái chờ;
 * họ đã mời mình → "Chấp nhận" rồi mới mời chơi. Dùng chung phòng chờ
 * (CoopRoomInvite) và panel mời trong game (CoopInvitePanel). Backend
 * chặn thật ở /api/game-invites + socket, hook này chỉ vẽ đúng nút.
 */
export function useInviteFriendGate() {
  const [overrides, setOverrides] = useState({}); // userId -> friendStatus sau thao tác
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");

  const statusFor = useCallback(
    (user) => overrides[user.id] || user.friendStatus || "none",
    [overrides]
  );
  const canInvite = useCallback(
    (user) => statusFor(user) === "friends" || !!user.linkedFamily,
    [statusFor]
  );

  /** Bấm nút chính của một người: mời chơi / kết bạn / chấp nhận tùy trạng thái. */
  const act = useCallback(async (user, onInvite) => {
    if (busyId) return;
    const status = overrides[user.id] || user.friendStatus || "none";
    if (status === "friends" || user.linkedFamily) {
      await onInvite?.(user);
      return;
    }
    if (status === "pending_out" || status === "pending_parent") return;
    setBusyId(user.id);
    setNotice("");
    try {
      if (status === "pending_in") {
        await friendApi.accept(user.id);
        setOverrides((prev) => ({ ...prev, [user.id]: "friends" }));
        setNotice(`Đã kết bạn với ${user.name || user.username} — giờ bấm Mời chơi được rồi!`);
      } else {
        const res = await friendApi.sendRequest(user.id);
        const next = res?.status === "ACCEPTED"
          ? "friends"
          : res?.heldForParent ? "pending_parent" : "pending_out";
        setOverrides((prev) => ({ ...prev, [user.id]: next }));
        setNotice(next === "friends"
          ? `Đã kết bạn với ${user.name || user.username} — giờ bấm Mời chơi được rồi!`
          : next === "pending_parent"
            ? "Lời mời kết bạn đang chờ phụ huynh duyệt. Duyệt xong và bạn ấy đồng ý thì mới mời chơi được."
            : `Đã gửi lời mời kết bạn tới ${user.name || user.username} — bạn ấy đồng ý thì mới mời chơi được.`);
      }
    } catch (e) {
      setNotice(e?.message || "Chưa gửi được lời mời kết bạn, thử lại nhé!");
    } finally {
      setBusyId(null);
    }
  }, [busyId, overrides]);

  return { statusFor, canInvite, act, busyId, notice, setNotice };
}

export const INVITE_BUTTON_LABELS = {
  friends: "Mời chơi",
  none: "Kết bạn",
  pending_out: "Đã gửi kết bạn",
  pending_parent: "Chờ phụ huynh duyệt",
  pending_in: "Chấp nhận kết bạn",
};

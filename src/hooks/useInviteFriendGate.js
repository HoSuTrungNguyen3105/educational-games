import { useCallback, useState } from "react";
import { friendApi } from "../services/friendApi.js";

/**
 * Trạng thái kết bạn cạnh nút mời chơi (Nguyên đổi luật 14/12/2026):
 * chưa kết bạn vẫn gửi lời mời chơi được, không chặn nữa. Hook này chỉ
 * lo nút Kết bạn/Đã gửi/Chấp nhận song song nút "Mời chơi" luôn bấm
 * được. Dùng chung phòng chờ (CoopRoomInvite) và panel mời trong game
 * (CoopInvitePanel).
 */
export function useInviteFriendGate() {
  const [overrides, setOverrides] = useState({}); // userId -> friendStatus sau thao tác
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");

  const statusFor = useCallback(
    (user) => overrides[user.id] || user.friendStatus || "none",
    [overrides]
  );
  /** Bấm nút kết bạn của một người: kết bạn / chấp nhận tùy trạng thái. */
  const act = useCallback(async (user) => {
    if (busyId) return;
    const status = overrides[user.id] || user.friendStatus || "none";
    if (status === "friends") return; // phụ huynh đã liên kết vẫn kết bạn được (Nguyên chốt 15/12)
    if (status === "pending_out" || status === "pending_parent") return;
    setBusyId(user.id);
    setNotice("");
    try {
      if (status === "pending_in") {
        await friendApi.accept(user.id);
        setOverrides((prev) => ({ ...prev, [user.id]: "friends" }));
        setNotice(`Đã kết bạn với ${user.name || user.username}!`);
      } else {
        const res = await friendApi.sendRequest(user.id);
        const next = res?.status === "ACCEPTED"
          ? "friends"
          : res?.heldForParent ? "pending_parent" : "pending_out";
        setOverrides((prev) => ({ ...prev, [user.id]: next }));
        setNotice(next === "friends"
          ? `Đã kết bạn với ${user.name || user.username}!`
          : next === "pending_parent"
            ? "Lời mời kết bạn đang chờ phụ huynh duyệt."
            : `Đã gửi lời mời kết bạn tới ${user.name || user.username}.`);
      }
    } catch (e) {
      setNotice(e?.message || "Chưa gửi được lời mời kết bạn, thử lại nhé!");
    } finally {
      setBusyId(null);
    }
  }, [busyId, overrides]);

  return { statusFor, act, busyId, notice, setNotice };
}

export const INVITE_BUTTON_LABELS = {
  none: "Kết bạn",
  pending_out: "Đã gửi kết bạn",
  pending_parent: "Chờ phụ huynh duyệt",
  pending_in: "Chấp nhận kết bạn",
};

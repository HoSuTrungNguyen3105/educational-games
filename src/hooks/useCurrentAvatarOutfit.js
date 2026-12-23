/**
 * useCurrentAvatarOutfit — nguồn sự thật DUY NHẤT cho avatar của tài khoản
 * đang đăng nhập trên các bề mặt chỉ-hiển-thị (Home, trang Pet).
 *
 * Phiên BFF (`userAuth.user`) thường KHÔNG có field `avatar`. Trước đây
 * trang Pet đọc thẳng `user.avatar` (trống) rồi `resolveOutfit()` lùi về
 * cache localStorage cũ — chọn Phi hành gia ở Hồ sơ nhưng reload trang Pet
 * vẫn hiện Rider trong cache. Hook này luôn nạp tươi `/api/auth/me`
 * (bỏ cache), trong lúc chờ trả `ready: false` để nơi gọi hiện skeleton
 * thay vì vẽ nhân vật cache/mặc định. API lỗi mới lùi về avatar trong
 * phiên/cache máy. Khách chưa đăng nhập dùng bộ đồ trên máy như cũ.
 */
import { useEffect, useMemo, useState } from "react";
import { resolveOutfit } from "../lib/dressUpAvatar.js";
import { userService } from "../services/api.js";
import { useUserAuthStore } from "../stores/userAuth.store.js";

export default function useCurrentAvatarOutfit() {
  const user = useUserAuthStore((s) => s.user);
  const patchUser = useUserAuthStore((s) => s.patchUser);
  const userId = user?.id ?? null;
  const sessionAvatar = user?.avatar ?? null;
  // { userId, status: "loading" | "ready" | "failed", avatar }
  const [state, setState] = useState({ userId, status: userId ? "loading" : "ready", avatar: null });

  useEffect(() => {
    if (!userId) {
      setState({ userId: null, status: "ready", avatar: null });
      return undefined;
    }
    let cancelled = false;
    setState({ userId, status: "loading", avatar: null });
    userService.getProfile({ _noCache: true })
      .then((profile) => {
        if (cancelled) return;
        const avatar = profile?.avatar ?? null;
        setState({ userId, status: "ready", avatar });
        // Đồng bộ auth store để mọi bề mặt đọc `user.avatar` sau này
        // (kể cả khi component này đã unmount) đều thấy đúng nhân vật.
        patchUser({ avatar });
      })
      .catch(() => {
        if (!cancelled) setState({ userId, status: "failed", avatar: null });
      });
    return () => { cancelled = true; };
  }, [userId, patchUser]);

  const ready = !userId || (state.userId === userId && state.status !== "loading");
  const avatarState = useMemo(() => {
    if (!ready) return null;
    try {
      if (!userId) return resolveOutfit(null, null).avatar.value;
      if (state.status === "ready") {
        // API đã trả lời: avatar trống nghĩa là CHƯA chọn — hiện mặc định,
        // tuyệt đối không lùi về cache Rider cũ trên máy.
        return resolveOutfit(state.avatar, null, {
          serverIsTruth: true,
          ignoreLocalAvatar: true,
        }).avatar.value;
      }
      // API lỗi: mới được lùi về avatar trong phiên, rồi cache máy.
      return resolveOutfit(sessionAvatar, null, {
        serverIsTruth: Boolean(sessionAvatar),
      }).avatar.value;
    } catch {
      return null;
    }
  }, [ready, userId, state.status, state.avatar, sessionAvatar]);

  return { avatarState, ready, failed: state.status === "failed" };
}

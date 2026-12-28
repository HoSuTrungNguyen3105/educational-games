/**
 * useCurrentAvatarOutfit — avatar tài khoản hiện NGAY từ diện mạo đã lưu
 * trên máy (localStorage, kiểm tra owner) / phiên, không skeleton ô trống
 * chờ API (Nguyên chốt 23/12/2026 ở trang Pet).
 *
 * Đồng bộ: mọi lần lưu ở Hồ sơ và mọi lần nạp /api/auth/me đều ghi lại
 * localStorage (writeLocalOutfit) nên bản trên máy luôn là bản mới nhất
 * đã biết. Mặc định vẫn làm tươi API ở nền rồi cập nhật + ghi local nếu
 * khác; `localOnly: true` (trang Pet) thì không gọi API chút nào, chỉ
 * đọc bản đã lưu trên máy.
 */
import { useEffect, useMemo, useState } from "react";
import {
  clearLocalOutfit, readLocalOutfit, resolveOutfit, writeLocalOutfit,
} from "../lib/dressUpAvatar.js";
import { userService } from "../services/api.js";
import { useUserAuthStore } from "../stores/userAuth.store.js";

function instantAvatar(userId, sessionAvatar) {
  try {
    const local = readLocalOutfit("avatar", userId == null ? "" : String(userId));
    if (local?.value) return local.value;
    if (sessionAvatar) return resolveOutfit(sessionAvatar, null, { serverIsTruth: true }).avatar.value;
    return resolveOutfit(null, null).avatar.value;
  } catch {
    return null;
  }
}

export default function useCurrentAvatarOutfit({ localOnly = false } = {}) {
  const user = useUserAuthStore((s) => s.user);
  const patchUser = useUserAuthStore((s) => s.patchUser);
  const userId = user?.id ?? null;
  const sessionAvatar = user?.avatar ?? null;
  const [apiAvatar, setApiAvatar] = useState(undefined); // undefined = chưa làm tươi

  useEffect(() => { setApiAvatar(undefined); }, [userId]);

  useEffect(() => {
    if (!userId || localOnly) return undefined;
    let cancelled = false;
    userService.getProfile({ _noCache: true })
      .then((profile) => {
        if (cancelled) return;
        const avatar = profile?.avatar ?? null;
        setApiAvatar(avatar);
        patchUser({ avatar });
        if (avatar) writeLocalOutfit("avatar", avatar, avatar.updatedAt, String(userId));
        else clearLocalOutfit("avatar", String(userId));
      })
      .catch(() => { /* giữ bản trên máy đang hiện */ });
    return () => { cancelled = true; };
  }, [userId, localOnly, patchUser]);

  const avatarState = useMemo(() => {
    if (apiAvatar !== undefined) {
      try {
        return resolveOutfit(apiAvatar, null, {
          serverIsTruth: true, ignoreLocalAvatar: true,
        }).avatar.value;
      } catch { return instantAvatar(userId, sessionAvatar); }
    }
    return instantAvatar(userId, sessionAvatar);
  }, [apiAvatar, userId, sessionAvatar]);

  const hasSelection = apiAvatar !== undefined
    ? Boolean(apiAvatar && typeof apiAvatar === "object")
    : Boolean(sessionAvatar || readLocalOutfit("avatar", userId == null ? "" : String(userId))?.value);
  return { avatarState, ready: true, failed: false, hasSelection };
}

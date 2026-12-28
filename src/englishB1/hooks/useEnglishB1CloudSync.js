// useEnglishB1CloudSync.js — gắn vòng đời đồng bộ cloud với tài khoản đăng nhập.
// Mount / đổi tài khoản → đồng bộ ngay; tiến độ đổi → debounce rồi đồng bộ;
// mất mạng / có mạng lại → cập nhật trạng thái và tự thử lại.

import { useEffect, useRef } from "react";
import { useEnglishB1Progress } from "../services/progressService.js";
import {
  markSyncOffline, syncEnglishB1Progress, useEnglishB1SyncState,
} from "../services/cloudSyncService.js";

function userIdOf(userAuth) {
  return userAuth?.user?.id || userAuth?.user?._id || null;
}

export function useEnglishB1CloudSync(userAuth) {
  const userId = userIdOf(userAuth);
  const progress = useEnglishB1Progress();
  const syncState = useEnglishB1SyncState();
  const skipAutoRef = useRef(true);

  useEffect(() => {
    skipAutoRef.current = true;
    if (!userId) {
      syncEnglishB1Progress(null);
      return;
    }
    syncEnglishB1Progress(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    if (skipAutoRef.current) {
      skipAutoRef.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      syncEnglishB1Progress(userId);
    }, 1400);
    return () => clearTimeout(timer);
  }, [progress, userId]);

  useEffect(() => {
    if (!userId || typeof window === "undefined") return undefined;
    const onOnline = () => syncEnglishB1Progress(userId);
    const onOffline = () => markSyncOffline();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [userId]);

  return syncState;
}

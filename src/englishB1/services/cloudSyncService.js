// cloudSyncService.js — đồng bộ tiến độ English B1 local-first lên tài khoản.
//
// - LocalStorage vẫn là nguồn chính khi offline; cloud chỉ là bản sao để đổi
//   máy / để phụ huynh đã liên kết xem tiến độ của con.
// - Không bao giờ gửi `speaking.recording` lên server.
// - Mọi lần ghi cloud đều gửi `baseUpdatedAt`; nếu server báo 409 (thiết bị
//   khác vừa ghi) thì gộp lại rồi thử lại, không ghi đè mất tiến độ.

import { useSyncExternalStore } from "react";
import { apiFetch } from "../../services/api.js";
import {
  applyCloudProgress, getProgress, resetProgress,
} from "./progressService.js";
import {
  hasProgressData, mergeProgress, progressSignature, sanitizeProgress,
} from "./progressMerge.js";

const META_KEY = "edu_english_b1_sync_v1";

function emptyMeta() {
  return { ownerUserId: null, lastSyncedAt: null, pendingReset: false };
}

function readMeta() {
  const base = emptyMeta();
  try {
    if (typeof localStorage === "undefined") return base;
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return base;
    return {
      ownerUserId: typeof parsed.ownerUserId === "string" && parsed.ownerUserId ? parsed.ownerUserId : null,
      lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null,
      pendingReset: parsed.pendingReset === true,
    };
  } catch {
    return base;
  }
}

function writeMeta(meta) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // localStorage đầy/bị chặn — vẫn đồng bộ trong phiên này.
  }
}

let meta = readMeta();
let state = {
  status: "idle",
  userId: null,
  lastSyncedAt: meta.lastSyncedAt,
  ownerUserId: meta.ownerUserId,
  error: "",
};
const listeners = new Set();
let activePromise = null;
let rerunRequested = false;
let rerunUserId = null;

function emit(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function useEnglishB1SyncState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function clearSyncUser() {
  if (state.status === "syncing") return;
  emit({ status: "idle", userId: null, error: "", ownerUserId: meta.ownerUserId });
}

export function markSyncOffline() {
  if (!state.userId) return;
  emit({ status: "offline", error: "Thiết bị đang ngoại tuyến — tiến độ vẫn lưu trên máy." });
}

function localCloudProgress() {
  return sanitizeProgress(getProgress(), { stripRecording: true });
}

function applyMergedIfChanged(merged) {
  const localSig = progressSignature(getProgress());
  const mergedSig = progressSignature(merged);
  if (localSig !== mergedSig) applyCloudProgress(merged);
}

async function pushProgress(userId, cloudProgress, remoteUpdatedAt) {
  let baseUpdatedAt = remoteUpdatedAt || null;
  let toPush = cloudProgress;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await apiFetch("/english-b1/progress", {
        method: "PUT",
        body: { progress: toPush, baseUpdatedAt },
      });
    } catch (err) {
      if (err?.status === 409 && attempt < 2) {
        // Thiết bị khác vừa ghi: gộp bản mới nhất của server rồi thử lại.
        const current = err?.data?.data;
        if (current?.progress) {
          const merged = mergeProgress(getProgress(), current.progress);
          applyMergedIfChanged(merged);
          toPush = localCloudProgress();
          baseUpdatedAt = current.updatedAt || null;
          if (progressSignature(current.progress) === progressSignature(toPush)) {
            return current;
          }
          continue;
        }
      }
      throw err;
    }
  }
  throw new Error("Không thể đồng bộ do dữ liệu thay đổi liên tục, hãy thử lại.");
}

async function runSync(userId) {
  meta = readMeta();
  if (meta.ownerUserId && meta.ownerUserId !== userId) {
    // Chỉ cho tài khoản mới "nhận" thiết bị nếu local chưa có dữ liệu học;
    // nếu local đang có dữ liệu của tài khoản cũ thì tuyệt đối không upload.
    if (hasProgressData(localCloudProgress())) {
      emit({
        status: "mismatch",
        userId,
        error: "Tiến độ trên thiết bị này đang gắn với tài khoản khác.",
        ownerUserId: meta.ownerUserId,
      });
      return state;
    }
    meta.ownerUserId = userId;
    writeMeta(meta);
  }
  if (!meta.ownerUserId) {
    meta.ownerUserId = userId;
    writeMeta(meta);
  }

  emit({ status: "syncing", userId, error: "", ownerUserId: meta.ownerUserId });

  try {
    if (meta.pendingReset) {
      // Xoá bản cloud trước khi GET để dữ liệu cũ không hồi sinh sau reset local.
      await apiFetch("/english-b1/progress", { method: "DELETE" });
      meta = { ...readMeta(), ownerUserId: userId, pendingReset: false };
      writeMeta(meta);
    }

    const remoteRes = await apiFetch("/english-b1/progress", { _noCache: true });
    const remote = remoteRes?.progress || null;
    let remoteUpdatedAt = remoteRes?.updatedAt || null;

    if (remote) {
      const merged = mergeProgress(getProgress(), remote);
      applyMergedIfChanged(merged);
    }

    let cloudProgress = localCloudProgress();
    const shouldPush = !!remote || hasProgressData(cloudProgress);
    if (shouldPush) {
      const remoteSig = remote ? progressSignature(remote) : null;
      const localSig = progressSignature(cloudProgress);
      if (remoteSig !== localSig) {
        const pushed = await pushProgress(userId, cloudProgress, remoteUpdatedAt);
        // Nếu người học vừa thao tác tiếp trong lúc gửi thì đẩy nốt bản mới nhất.
        const latestLocal = localCloudProgress();
        if (pushed?.progress && progressSignature(pushed.progress) !== progressSignature(latestLocal)) {
          remoteUpdatedAt = pushed.updatedAt || remoteUpdatedAt;
          await pushProgress(userId, latestLocal, remoteUpdatedAt);
        }
      }
    }

    const syncedAt = new Date().toISOString();
    meta = { ...readMeta(), ownerUserId: userId, lastSyncedAt: syncedAt };
    writeMeta(meta);
    emit({ status: "synced", userId, lastSyncedAt: syncedAt, error: "", ownerUserId: userId });
  } catch (err) {
    const offline = (typeof navigator !== "undefined" && navigator.onLine === false) || !err?.status;
    emit({
      status: offline ? "offline" : "error",
      userId,
      error: offline
        ? "Không có kết nối mạng — tiến độ vẫn được lưu trên máy."
        : (err?.message || "Không thể đồng bộ tiến độ."),
      ownerUserId: meta.ownerUserId,
    });
  }
  return state;
}

/**
 * Đồng bộ ngay. Không ném lỗi — luôn trả về state hiện tại để UI hiển thị.
 * @param {string|null} userId
 */
export function syncEnglishB1Progress(userId) {
  if (!userId) {
    clearSyncUser();
    return Promise.resolve(state);
  }

  if (activePromise) {
    rerunRequested = true;
    rerunUserId = userId;
    return activePromise;
  }

  activePromise = runSync(userId).finally(() => {
    activePromise = null;
    if (rerunRequested) {
      const nextUser = rerunUserId;
      rerunRequested = false;
      rerunUserId = null;
      if (nextUser) syncEnglishB1Progress(nextUser);
    }
  });
  return activePromise;
}

/**
 * Xoá tiến độ local + bản cloud của tài khoản hiện tại. Nếu offline, cờ
 * `pendingReset` được giữ lại để lần đồng bộ sau xoá nốt trên server.
 */
export async function resetEnglishB1Progress(userId) {
  // Chờ mọi lượt sync đang chạy (kể cả lượt xếp hàng) xong rồi mới xoá local,
  // tránh bản remote vừa tải về ghi đè lại ngay sau reset.
  while (activePromise) {
    try { await activePromise; } catch { /* ignore */ }
  }
  resetProgress();
  if (!userId) return { pending: false, status: state.status };

  meta = readMeta();
  meta.ownerUserId = userId;
  meta.pendingReset = true;
  writeMeta(meta);
  const result = await syncEnglishB1Progress(userId);
  const pending = readMeta().pendingReset;
  return { pending, status: result.status };
}

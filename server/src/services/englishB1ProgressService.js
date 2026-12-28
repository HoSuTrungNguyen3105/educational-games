// englishB1ProgressService.js — lưu bản đồng bộ tiến độ English B1 theo tài
// khoản (local-first: client vẫn lưu localStorage, cloud chỉ để đổi máy /
// phụ huynh đã liên kết xem). Không lưu bản ghi âm Speaking.
import { getCollection } from "../db.js";
import {
  hasProgressData, sanitizeProgress,
} from "../../../src/englishB1/services/progressMerge.js";

const COLLECTION = "englishB1Progress";
let indexPromise = null;

async function collection() {
  const col = getCollection(COLLECTION);
  if (!indexPromise) {
    indexPromise = Promise.resolve(col.createIndex({ userId: 1 }, { unique: true }))
      .catch(() => { /* index là tối ưu; vẫn chạy nếu DB chưa cho tạo */ });
  }
  await indexPromise;
  return col;
}

function toPublic(doc) {
  const progress = doc ? sanitizeProgress(doc.progress, { stripRecording: true }) : null;
  return {
    exists: !!doc,
    updatedAt: doc?.updatedAt || null,
    progress,
  };
}

function conflictError(doc) {
  const err = new Error("Tiến độ đã thay đổi trên thiết bị khác, hãy đồng bộ lại");
  err.status = 409;
  err.current = toPublic(doc);
  return err;
}

export async function getProgress(userId) {
  const doc = await (await collection()).findOne({ userId });
  return toPublic(doc);
}

/** Dữ liệu cho phụ huynh đã liên kết: chỉ trả bản đã làm sạch, kèm hasData. */
export async function getForParent(userId) {
  const doc = await (await collection()).findOne({ userId });
  const pub = toPublic(doc);
  return { ...pub, hasData: !!pub.progress && hasProgressData(pub.progress) };
}

/**
 * Lưu tiến độ với optimistic concurrency (`baseUpdatedAt`).
 * Lệch phiên bản → ném lỗi 409 kèm bản hiện tại (`err.current`).
 */
export async function saveProgress(userId, input, baseUpdatedAt = null) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    const err = new Error("Dữ liệu tiến độ không hợp lệ");
    err.status = 400;
    throw err;
  }
  const progress = sanitizeProgress(input, { stripRecording: true });
  const col = await collection();
  const now = new Date().toISOString();
  const existing = await col.findOne({ userId });

  if (!existing) {
    const doc = { userId, progress, updatedAt: now, createdAt: now };
    try {
      await col.insertOne(doc);
    } catch (err) {
      if (err?.code === 11000) {
        const current = await col.findOne({ userId });
        if (current) throw conflictError(current);
      }
      throw err;
    }
    return toPublic(doc);
  }

  if ((existing.updatedAt || null) !== (baseUpdatedAt || null)) {
    throw conflictError(existing);
  }
  const result = await col.updateOne(
    { _id: existing._id, updatedAt: existing.updatedAt },
    { $set: { progress, updatedAt: now } }
  );
  if (!result.matchedCount) {
    const current = await col.findOne({ userId });
    if (current) throw conflictError(current);
    return saveProgress(userId, input, null);
  }
  return { exists: true, updatedAt: now, progress };
}

export async function deleteProgress(userId) {
  await (await collection()).deleteOne({ userId });
  return { ok: true };
}

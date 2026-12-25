// Sao lưu / xoá dữ liệu theo phạm vi cho Vùng nguy hiểm trong Cài đặt.
// Chỉ route admin gọi tới đây; mọi thao tác đều ghi audit ở route.
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";
import { removeAllTemplates } from "./setupService.js";

// ── Mục 13: sao lưu tự động + thùng rác ──────────────────────────────────
// Snapshot JSON lưu trong Mongo: meta ở `auto_backups`, nội dung cắt khúc
// ~4 triệu ký tự ở `auto_backup_chunks` (tránh giới hạn 16MB/document).
// Bản ghi bị xoá theo phạm vi vào `data_trash` trước khi xoá thật.
// Ba collection nội bộ này KHÔNG vào snapshot và KHÔNG bị xoá ở phạm vi
// "all" — xoá toàn bộ dữ liệu không được xoá luôn bản sao lưu/thùng rác.
export const BACKUP_META_COLLECTION = "auto_backups";
export const BACKUP_CHUNK_COLLECTION = "auto_backup_chunks";
export const TRASH_COLLECTION = "data_trash";
const INTERNAL_COLLECTIONS = [BACKUP_META_COLLECTION, BACKUP_CHUNK_COLLECTION, TRASH_COLLECTION];
export const RESTORE_PHRASE = "KHOI PHUC SAO LUU";
export const TRASH_PURGE_PHRASE = "XOA VINH VIEN";
const CHUNK_CHARS = 4_000_000;

function envInt(name, fallback, min, max) {
  const n = Number.parseInt(process.env[name] || "", 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Giới hạn sao lưu/thùng rác — chỉnh qua biến môi trường, có trần an toàn. */
export function backupConfig() {
  return {
    autoEnabled: process.env.AUTO_BACKUP_ENABLED !== "false",
    intervalHours: envInt("AUTO_BACKUP_INTERVAL_HOURS", 24, 1, 24 * 30),
    maxSnapshots: envInt("AUTO_BACKUP_MAX_COUNT", 7, 1, 60),
    maxBytes: envInt("AUTO_BACKUP_MAX_MB", 50, 5, 2048) * 1024 * 1024,
    trashRetentionDays: envInt("TRASH_RETENTION_DAYS", 30, 1, 365),
    trashMaxBytes: envInt("TRASH_MAX_MB", 100, 5, 4096) * 1024 * 1024,
  };
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function badRequest(message, status = 400) {
  const e = new Error(message);
  e.status = status;
  return e;
}

const SECRET_RE = /(password|passwd|pwd|secret|token|authorization|cookie|apikey|api_key|credential|refresh|session|csrf|otp|reset)/i;
const BACKUP_SKIP = new Set(["refresh_tokens", "bff_sessions", "sessions", "system_metrics", "system_alerts", ...INTERNAL_COLLECTIONS]);
const PRESERVE_ALL = new Set([
  "roles", "permissions", "role_permissions", "system_config", "admin_logs", "seed_flags",
  "system_metrics", "system_alerts",
  ...INTERNAL_COLLECTIONS,
]);
// Khôi phục snapshot KHÔNG ghi đè các collection này: snapshot đã loại
// mật khẩu/token nên ghi đè `users` sẽ khoá mọi tài khoản; vai trò/quyền/
// cấu hình/nhật ký giữ nguyên trạng thái hiện tại.
const RESTORE_SKIP = new Set([...PRESERVE_ALL, "users", ...BACKUP_SKIP]);

export const DELETE_SCOPES = {
  games: {
    phrase: "XOA TRO CHOI",
    collections: ["games", "questions", "results", "game_versions"],
  },
  templates: {
    phrase: "XOA TEMPLATE",
    collections: ["templates"],
  },
  learning: {
    phrase: "XOA DU LIEU HOC TAP",
    collections: [
      "lessons", "subjects", "categories", "question_banks", "question_sets",
      "assignments", "submissions", "results", "wrong_answers", "attendance",
      "exam_results", "reading_progress", "chapter_pages", "chapters",
    ],
  },
  all: {
    phrase: "XOA TOAN BO DU LIEU",
    collections: null, // mọi collection trừ PRESERVE_ALL; users giữ admin hiện tại
  },
};

export function sanitizeBackupValue(value) {
  if (value == null || typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value.toJSON === "function" && value._bsontype) return value.toJSON();
  if (Array.isArray(value)) return value.map(sanitizeBackupValue);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SECRET_RE.test(k)) continue;
    out[k] = sanitizeBackupValue(v);
  }
  return out;
}

async function collectionNames(db) {
  const rows = await db.listCollections({}, { nameOnly: true }).toArray();
  return rows.map((r) => r.name).filter((n) => !n.startsWith("system.")).sort();
}

/** Stream JSON sao lưu toàn bộ collection (trừ phiên/token + trường bí mật). */
export async function streamBackup(res, actor) {
  const db = getDb();
  const names = (await collectionNames(db)).filter((n) => !BACKUP_SKIP.has(n));
  const counts = {};
  let bytes = 0;
  const write = (chunk) => { bytes += Buffer.byteLength(chunk); res.write(chunk); };
  write(JSON.stringify({
    app: "EduPlay", kind: "eduplay-backup", version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: actor?.username || actor?.name || null,
    note: "Không gồm mật khẩu, phiên đăng nhập, token hay khóa bí mật.",
  }).slice(0, -1));
  write(',"collections":{');
  for (let i = 0; i < names.length; i += 1) {
    const name = names[i];
    counts[name] = 0;
    write(`${i ? "," : ""}${JSON.stringify(name)}:[`);
    let first = true;
    for await (const doc of db.collection(name).find({})) {
      write(`${first ? "" : ","}${JSON.stringify(sanitizeBackupValue(doc))}`);
      first = false;
      counts[name] += 1;
    }
    write("]");
  }
  write("}}");
  res.end();
  return { counts, bytes, collections: names.length };
}

async function deleteCollections(db, names, existing) {
  const deleted = {};
  for (const name of names) {
    if (!existing.has(name)) { deleted[name] = 0; continue; }
    const r = await db.collection(name).deleteMany({});
    deleted[name] = r.deletedCount || 0;
  }
  return deleted;
}

/** Xoá đúng phạm vi đã khai báo; phrase phải khớp tuyệt đối.
 *  Trước khi xoá, bản ghi được chuyển vào thùng rác (data_trash) để khôi
 *  phục trong thời gian lưu giữ. Lưu thùng rác lỗi → huỷ toàn bộ thao tác
 *  xoá (không xoá khi chưa có bản khôi phục). Riêng file HTML/thumbnail
 *  template trên storage bị xoá thật — khôi phục thùng rác chỉ trả lại
 *  bản ghi template trong DB, không trả lại file. */
export async function deleteScope(scope, confirm, actor, db = getDb()) {
  const def = DELETE_SCOPES[scope];
  if (!def) throw badRequest("Phạm vi xoá không hợp lệ");
  if (String(confirm || "").trim() !== def.phrase) {
    throw badRequest(`Gõ đúng "${def.phrase}" để xác nhận`);
  }
  const existing = new Set(await collectionNames(db));

  // Xác định đúng tập bản ghi sẽ xoá để lưu thùng rác trước.
  const targets = [];
  let userFilter = null;
  if (scope === "all") {
    for (const name of existing) {
      if (!PRESERVE_ALL.has(name) && name !== "users" && name !== "templates") targets.push({ collection: name, filter: {} });
    }
    if (existing.has("templates")) targets.push({ collection: "templates", filter: {} });
    if (existing.has("users")) {
      const keep = [{ id: actor?.sub }, { id: actor?.id }, { username: actor?.username }]
        .filter((x) => Object.values(x)[0]);
      userFilter = keep.length ? { $nor: keep } : { role: { $ne: "admin" } };
      targets.push({ collection: "users", filter: userFilter });
    }
  } else {
    for (const name of def.collections) {
      if (existing.has(name)) targets.push({ collection: name, filter: {} });
    }
  }
  const trash = await archiveToTrash(db, { scope, actor, targets });

  let deleted = {};
  if ((scope === "templates" || scope === "all") && existing.has("templates")) {
    const r = await removeAllTemplates();
    deleted.templates = r.deleted || 0;
  }
  if (scope === "all") {
    const names = targets.map((t) => t.collection).filter((n) => n !== "templates" && n !== "users");
    deleted = { ...deleted, ...(await deleteCollections(db, names, existing)) };
    if (userFilter) {
      const r = await db.collection("users").deleteMany(userFilter);
      deleted.users = r.deletedCount || 0;
    }
  } else if (scope !== "templates") {
    deleted = await deleteCollections(db, def.collections, existing);
  }

  return {
    scope,
    deleted,
    total: Object.values(deleted).reduce((a, b) => a + b, 0),
    trashBatchId: trash?.batchId || null,
    trashCount: trash?.count || 0,
    trashExpiresAt: trash?.expiresAt || null,
    preserved: scope === "all"
      ? ["tài khoản admin hiện tại", "vai trò/quyền", "cấu hình hệ thống", "nhật ký thao tác", "cờ seed", "bản sao lưu tự động", "thùng rác"]
      : [],
  };
}


// ── Snapshot sao lưu ─────────────────────────────────────────────────────

/** Dựng JSON sao lưu (cùng định dạng streamBackup, đã loại bí mật). */
export async function buildSnapshotPayload(db, actor) {
  const names = (await collectionNames(db)).filter((n) => !BACKUP_SKIP.has(n));
  const collections = {};
  const counts = {};
  for (const name of names) {
    const docs = await db.collection(name).find({}).toArray();
    collections[name] = docs.map(sanitizeBackupValue);
    counts[name] = docs.length;
  }
  const json = JSON.stringify({
    app: "EduPlay", kind: "eduplay-backup", version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: actor?.username || actor?.name || null,
    note: "Không gồm mật khẩu, phiên đăng nhập, token hay khóa bí mật.",
    collections,
  });
  return { json, counts, bytes: Buffer.byteLength(json), collections: names.length };
}

function snapshotSummary(meta) {
  return {
    id: meta.id, kind: meta.kind, createdAt: meta.createdAt,
    createdBy: meta.createdBy || null, bytes: meta.bytes,
    collections: meta.collections, counts: meta.counts || {},
    totalDocs: Object.values(meta.counts || {}).reduce((a, b) => a + b, 0),
  };
}

/** Tạo snapshot, cắt khúc lưu Mongo, rồi tỉa theo giới hạn số bản/dung lượng. */
export async function createSnapshot({ db = getDb(), actor = null, kind = "manual" } = {}) {
  const payload = await buildSnapshotPayload(db, actor);
  const id = uid("bk");
  const chunks = [];
  for (let i = 0; i < payload.json.length; i += CHUNK_CHARS) {
    chunks.push({ snapshotId: id, seq: chunks.length, data: payload.json.slice(i, i + CHUNK_CHARS) });
  }
  if (!chunks.length) chunks.push({ snapshotId: id, seq: 0, data: "" });
  // Khúc ghi trước, meta ghi sau = điểm chốt: snapshot dở dang không hiện
  // trong danh sách, khúc mồ côi được pruneBackups dọn.
  await db.collection(BACKUP_CHUNK_COLLECTION).insertMany(chunks);
  const meta = {
    id, kind: kind === "auto" ? "auto" : "manual",
    createdAt: new Date(),
    createdBy: actor?.username || actor?.name || null,
    bytes: payload.bytes, collections: payload.collections,
    counts: payload.counts, chunkCount: chunks.length,
  };
  await db.collection(BACKUP_META_COLLECTION).insertOne(meta);
  const pruned = await pruneBackups(db);
  return { ...snapshotSummary(meta), pruned };
}

export async function listSnapshots(db = getDb()) {
  const metas = await db.collection(BACKUP_META_COLLECTION)
    .find({}).sort({ createdAt: -1 }).toArray();
  return { snapshots: metas.map(snapshotSummary), config: backupConfig() };
}

/** Đọc lại JSON snapshot từ các khúc; thiếu khúc → lỗi rõ ràng. */
export async function getSnapshotJson(id, db = getDb()) {
  const meta = await db.collection(BACKUP_META_COLLECTION).findOne({ id: String(id || "") });
  if (!meta) throw badRequest("Không tìm thấy bản sao lưu", 404);
  const chunks = await db.collection(BACKUP_CHUNK_COLLECTION)
    .find({ snapshotId: meta.id }).sort({ seq: 1 }).toArray();
  if (chunks.length !== meta.chunkCount) {
    throw badRequest("Bản sao lưu bị thiếu dữ liệu, không dùng được", 409);
  }
  return { meta, json: chunks.map((c) => c.data).join("") };
}

/** Giữ tối đa maxSnapshots bản TỰ ĐỘNG và tổng dung lượng maxBytes.
 *  Bản mới nhất không bao giờ bị tỉa; bản admin tạo tay chỉ bị tỉa khi
 *  vượt trần dung lượng và không còn bản tự động cũ hơn để xoá. */
export async function pruneBackups(db = getDb()) {
  const cfg = backupConfig();
  const metas = await db.collection(BACKUP_META_COLLECTION)
    .find({}).sort({ createdAt: -1 }).toArray();
  const keep = new Set(metas.length ? [metas[0].id] : []);
  let autoKept = 0;
  for (const m of metas) {
    if (m.kind === "auto") {
      autoKept += 1;
      if (autoKept <= cfg.maxSnapshots) keep.add(m.id);
    } else {
      keep.add(m.id);
    }
  }
  let totalBytes = metas.filter((m) => keep.has(m.id)).reduce((a, m) => a + (m.bytes || 0), 0);
  if (totalBytes > cfg.maxBytes) {
    const oldestFirst = [...metas].reverse();
    for (const m of [...oldestFirst.filter((x) => x.kind === "auto"), ...oldestFirst.filter((x) => x.kind !== "auto")]) {
      if (totalBytes <= cfg.maxBytes) break;
      if (!keep.has(m.id) || m.id === metas[0].id) continue;
      keep.delete(m.id);
      totalBytes -= m.bytes || 0;
    }
  }
  const removeIds = metas.filter((m) => !keep.has(m.id)).map((m) => m.id);
  if (removeIds.length) {
    await db.collection(BACKUP_META_COLLECTION).deleteMany({ id: { $in: removeIds } });
    await db.collection(BACKUP_CHUNK_COLLECTION).deleteMany({ snapshotId: { $in: removeIds } });
  }
  // Khúc mồ côi (snapshot tạo dở dang / meta đã bị xoá tay).
  const chunkOwners = await db.collection(BACKUP_CHUNK_COLLECTION).distinct("snapshotId");
  const orphanOwners = chunkOwners.filter((owner) => !metas.some((m) => m.id === owner));
  if (orphanOwners.length) {
    await db.collection(BACKUP_CHUNK_COLLECTION).deleteMany({ snapshotId: { $in: orphanOwners } });
  }
  return removeIds.length;
}

function restoreDoc(doc) {
  const out = { ...doc };
  if (typeof out._id === "string" && /^[0-9a-f]{24}$/i.test(out._id)) {
    try { out._id = new ObjectId(out._id); } catch { /* giữ nguyên chuỗi */ }
  }
  return out;
}

function docFilter(doc) {
  if (doc.id != null && doc.id !== "") return { id: doc.id };
  if (doc._id != null) return { _id: doc._id };
  return null;
}

/** Khôi phục snapshot theo kiểu GỘP: upsert từng bản ghi theo id/_id,
 *  không xoá bản ghi tạo sau snapshot, bỏ qua users/quyền/cấu hình/nhật ký
 *  (snapshot không có mật khẩu — ghi đè users sẽ khoá mọi tài khoản). */
export async function restoreSnapshot(id, confirm, actor, db = getDb()) {
  if (String(confirm || "").trim() !== RESTORE_PHRASE) {
    throw badRequest(`Gõ đúng "${RESTORE_PHRASE}" để xác nhận`);
  }
  const { meta, json } = await getSnapshotJson(id, db);
  let parsed;
  try { parsed = JSON.parse(json); } catch { throw badRequest("Bản sao lưu hỏng, không đọc được", 409); }
  if (parsed?.kind !== "eduplay-backup" || !parsed.collections) {
    throw badRequest("Bản sao lưu không đúng định dạng EduPlay", 409);
  }
  const restored = {};
  const skippedCollections = [];
  for (const [name, docs] of Object.entries(parsed.collections)) {
    if (RESTORE_SKIP.has(name) || !Array.isArray(docs)) { skippedCollections.push(name); continue; }
    let upserted = 0;
    let matched = 0;
    const ops = [];
    for (const raw of docs) {
      const doc = restoreDoc(raw);
      const filter = docFilter(doc);
      if (!filter) continue;
      const { _id, ...fields } = doc;
      ops.push({ updateOne: { filter, update: { $set: fields }, upsert: true } });
    }
    for (let i = 0; i < ops.length; i += 500) {
      const r = await db.collection(name).bulkWrite(ops.slice(i, i + 500), { ordered: false });
      upserted += r.upsertedCount || 0;
      matched += r.matchedCount || 0;
    }
    restored[name] = { inserted: upserted, updated: matched };
  }
  return {
    snapshotId: meta.id, snapshotCreatedAt: meta.createdAt,
    restored, skippedCollections,
    totalInserted: Object.values(restored).reduce((a, x) => a + x.inserted, 0),
    totalUpdated: Object.values(restored).reduce((a, x) => a + x.updated, 0),
  };
}

// ── Thùng rác ────────────────────────────────────────────────────────────

/** Chuyển bản ghi sắp xoá vào thùng rác (đã loại bí mật như sao lưu).
 *  Vượt trần dung lượng thùng rác → ném lỗi để huỷ thao tác xoá. */
export async function archiveToTrash(db, { scope, actor, targets }) {
  const cfg = backupConfig();
  const groups = [];
  let count = 0;
  let bytes = 0;
  for (const target of targets) {
    const docs = await db.collection(target.collection).find(target.filter).toArray();
    if (!docs.length) continue;
    const clean = docs.map(sanitizeBackupValue);
    const size = Buffer.byteLength(JSON.stringify(clean));
    groups.push({ collection: target.collection, docs: clean, bytes: size });
    count += clean.length;
    bytes += size;
  }
  if (!count) return null;
  const existingItems = await db.collection(TRASH_COLLECTION).find({}, { projection: { bytes: 1 } }).toArray();
  const existingBytes = existingItems.reduce((a, x) => a + (x.bytes || 0), 0);
  if (existingBytes + bytes > cfg.trashMaxBytes) {
    throw badRequest(
      `Thùng rác sẽ vượt giới hạn ${Math.round(cfg.trashMaxBytes / 1024 / 1024)}MB — ` +
      "hãy xoá vĩnh viễn các đợt cũ trong thùng rác (hoặc tăng TRASH_MAX_MB) rồi thử lại. Chưa xoá dữ liệu nào.",
      409,
    );
  }
  const batchId = uid("trash");
  const deletedAt = new Date();
  const expiresAt = new Date(deletedAt.getTime() + cfg.trashRetentionDays * 24 * 60 * 60 * 1000);
  const items = [];
  for (const group of groups) {
    // Cắt nhóm lớn thành nhiều document thùng rác theo dung lượng ước tính.
    let part = [];
    let partBytes = 0;
    const flush = () => {
      if (!part.length) return;
      items.push({
        id: uid("ti"), batchId, scope, collection: group.collection,
        docs: part, count: part.length, bytes: partBytes,
        deletedAt, deletedBy: actor?.username || actor?.name || null, expiresAt,
      });
      part = []; partBytes = 0;
    };
    for (const doc of group.docs) {
      const size = Buffer.byteLength(JSON.stringify(doc));
      if (part.length && partBytes + size > CHUNK_CHARS) flush();
      part.push(doc); partBytes += size;
    }
    flush();
  }
  await db.collection(TRASH_COLLECTION).insertMany(items);
  return { batchId, count, bytes, expiresAt };
}

export async function listTrash(db = getDb()) {
  await purgeExpiredTrash(db);
  const items = await db.collection(TRASH_COLLECTION).find({}, { projection: { docs: 0 } }).sort({ deletedAt: -1 }).toArray();
  const batches = new Map();
  for (const item of items) {
    let batch = batches.get(item.batchId);
    if (!batch) {
      batch = {
        batchId: item.batchId, scope: item.scope, deletedAt: item.deletedAt,
        deletedBy: item.deletedBy || null, expiresAt: item.expiresAt,
        total: 0, bytes: 0, collections: {},
      };
      batches.set(item.batchId, batch);
    }
    batch.total += item.count || 0;
    batch.bytes += item.bytes || 0;
    batch.collections[item.collection] = (batch.collections[item.collection] || 0) + (item.count || 0);
  }
  return { batches: [...batches.values()], config: backupConfig() };
}

/** Khôi phục một đợt xoá: chèn lại bản ghi chưa tồn tại, bản ghi đã có
 *  (trùng id/_id) giữ nguyên bản hiện tại và được đếm là bỏ qua. */
export async function restoreTrashBatch(batchId, actor, db = getDb()) {
  const items = await db.collection(TRASH_COLLECTION).find({ batchId: String(batchId || "") }).toArray();
  if (!items.length) throw badRequest("Không tìm thấy đợt xoá trong thùng rác", 404);
  const collections = {};
  let restored = 0;
  let skipped = 0;
  for (const item of items) {
    if (INTERNAL_COLLECTIONS.includes(item.collection)) continue;
    collections[item.collection] = collections[item.collection] || { restored: 0, skipped: 0 };
    for (const raw of item.docs || []) {
      const doc = restoreDoc(raw);
      const filter = docFilter(doc);
      const exists = filter ? await db.collection(item.collection).findOne(filter) : null;
      if (exists) {
        skipped += 1; collections[item.collection].skipped += 1;
        continue;
      }
      await db.collection(item.collection).insertOne(doc);
      restored += 1; collections[item.collection].restored += 1;
    }
  }
  await db.collection(TRASH_COLLECTION).deleteMany({ batchId: String(batchId || "") });
  return { batchId, scope: items[0].scope, restored, skipped, collections };
}

export async function purgeTrashBatch(batchId, confirm, db = getDb()) {
  if (String(confirm || "").trim() !== TRASH_PURGE_PHRASE) {
    throw badRequest(`Gõ đúng "${TRASH_PURGE_PHRASE}" để xác nhận`);
  }
  const items = await db.collection(TRASH_COLLECTION).find({ batchId: String(batchId || "") }, { projection: { count: 1, scope: 1 } }).toArray();
  if (!items.length) throw badRequest("Không tìm thấy đợt xoá trong thùng rác", 404);
  const count = items.reduce((a, x) => a + (x.count || 0), 0);
  await db.collection(TRASH_COLLECTION).deleteMany({ batchId: String(batchId || "") });
  return { batchId, purged: count, scope: items[0].scope };
}

/** Tự dọn thùng rác quá hạn lưu giữ. */
export async function purgeExpiredTrash(db = getDb(), now = new Date()) {
  const items = await db.collection(TRASH_COLLECTION).find({ expiresAt: { $lte: now } }, { projection: { count: 1 } }).toArray();
  if (!items.length) return 0;
  await db.collection(TRASH_COLLECTION).deleteMany({ expiresAt: { $lte: now } });
  return items.reduce((a, x) => a + (x.count || 0), 0);
}

// ── Lịch tự động (scheduler trong app.js gọi mỗi giờ) ────────────────────
let autoBackupRunning = false;

/** Tạo snapshot tự động nếu đã tới kỳ + dọn thùng rác quá hạn.
 *  Chống chạy chồng trong cùng process; nhiều instance cùng lúc có thể
 *  tạo trùng một bản — pruneBackups vẫn giữ đúng giới hạn. */
export async function runAutoBackupIfDue({ db = getDb(), now = new Date() } = {}) {
  const cfg = backupConfig();
  if (!cfg.autoEnabled) return { skipped: "disabled" };
  if (autoBackupRunning) return { skipped: "running" };
  autoBackupRunning = true;
  try {
    const purgedTrash = await purgeExpiredTrash(db, now);
    const latest = await db.collection(BACKUP_META_COLLECTION)
      .find({ kind: "auto" }).sort({ createdAt: -1 }).limit(1).toArray();
    const lastAt = latest[0]?.createdAt ? new Date(latest[0].createdAt).getTime() : 0;
    if (lastAt && now.getTime() - lastAt < cfg.intervalHours * 60 * 60 * 1000) {
      return { skipped: "not-due", purgedTrash, nextDueAt: new Date(lastAt + cfg.intervalHours * 60 * 60 * 1000) };
    }
    const snapshot = await createSnapshot({ db, actor: { username: "system" }, kind: "auto" });
    return { created: snapshot, purgedTrash };
  } finally {
    autoBackupRunning = false;
  }
}

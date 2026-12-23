// Sao lưu / xoá dữ liệu theo phạm vi cho Vùng nguy hiểm trong Cài đặt.
// Chỉ route admin gọi tới đây; mọi thao tác đều ghi audit ở route.
import { getDb } from "../db.js";
import { removeAllTemplates } from "./setupService.js";

const SECRET_RE = /(password|passwd|pwd|secret|token|authorization|cookie|apikey|api_key|credential|refresh|session|csrf|otp|reset)/i;
const BACKUP_SKIP = new Set(["refresh_tokens", "bff_sessions", "sessions"]);
const PRESERVE_ALL = new Set([
  "roles", "permissions", "role_permissions", "system_config", "admin_logs", "seed_flags",
]);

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

/** Xoá đúng phạm vi đã khai báo; phrase phải khớp tuyệt đối. */
export async function deleteScope(scope, confirm, actor) {
  const def = DELETE_SCOPES[scope];
  if (!def) {
    const e = new Error("Phạm vi xoá không hợp lệ");
    e.status = 400;
    throw e;
  }
  if (String(confirm || "").trim() !== def.phrase) {
    const e = new Error(`Gõ đúng "${def.phrase}" để xác nhận`);
    e.status = 400;
    throw e;
  }
  const db = getDb();
  const existing = new Set(await collectionNames(db));
  let deleted = {};

  if (scope === "templates" || scope === "all") {
    // Xoá kèm file HTML/thumbnail trên storage như nút cũ.
    if (existing.has("templates")) {
      const r = await removeAllTemplates();
      deleted.templates = r.deleted || 0;
    }
  }

  if (scope === "all") {
    const names = [...existing].filter((n) => !PRESERVE_ALL.has(n) && n !== "templates" && n !== "users");
    deleted = { ...deleted, ...(await deleteCollections(db, names, existing)) };
    if (existing.has("users")) {
      const keep = [{ id: actor?.sub }, { id: actor?.id }, { username: actor?.username }]
        .filter((x) => Object.values(x)[0]);
      const r = await db.collection("users").deleteMany(keep.length ? { $nor: keep } : { role: { $ne: "admin" } });
      deleted.users = r.deletedCount || 0;
    }
  } else if (scope !== "templates") {
    deleted = await deleteCollections(db, def.collections, existing);
  }

  return {
    scope,
    deleted,
    total: Object.values(deleted).reduce((a, b) => a + b, 0),
    preserved: scope === "all"
      ? ["tài khoản admin hiện tại", "vai trò/quyền", "cấu hình hệ thống", "nhật ký thao tác", "cờ seed"]
      : [],
  };
}

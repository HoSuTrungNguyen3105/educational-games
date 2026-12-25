// services/documentService.js
//
// Tài liệu giáo viên — Teacher Document Studio (Đợt 1: tầng dữ liệu + API).
// Khác AI Studio (bài học tương tác cho học sinh), đây là công cụ giáo viên
// soạn TÀI LIỆU GIẢNG DẠY: giáo án/phiếu bài tập kiểu Word và slide bài
// giảng kiểu PowerPoint. Mỗi tài liệu lưu NGUYÊN mã nguồn giáo viên đang
// soạn theo một trong hai chế độ:
//   • mode "html": mã HTML/CSS đầy đủ (kèm <style>).
//   • mode "json": JSON có cấu trúc (word = document blocks, powerpoint =
//     presentation slides — schema validate phía client trong đợt này).
// Việc chuyển đổi HTML ↔ JSON, render xem trước và xuất .docx diễn ra
// phía client (mô hình tài liệu trung gian dùng chung); server chỉ là nơi
// lưu trữ theo chủ sở hữu — bám đúng mẫu owner-scope của lessonService:
// authenticate + requireRoles ở route, kiểm tra owner tại service, admin
// là ngoại lệ.
import { getCollection } from "../db.js";

export const DOCUMENTS_COLLECTION = "documents";

export const DOC_TYPES = ["word", "powerpoint"];
export const DOC_MODES = ["html", "json"];
// Trần kích thước mã nguồn: 1MB — thừa cho giáo án/slide soạn tay, dưới
// trần body 10mb của app và cùng tinh thần các trần sẵn có (htmlMaxMb,
// MAX_PAGES_JSON_BYTES của lessons).
export const MAX_SOURCE_BYTES = 1024 * 1024;
export const MAX_NAME_LENGTH = 200;

import { uid } from "../utils/id.js";
import { matchesFolded, findNameDuplicate, duplicateNameError, nameKey } from "../utils/textFold.js";

function fail(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

const utf8Bytes = (s) => new TextEncoder().encode(s || "").length;

function serialize(doc) {
  if (!doc) return doc;
  const rest = { ...doc };
  delete rest._id;
  return rest;
}

// DTO danh sách: bỏ `source` (có thể tới 1MB) khỏi payload, thay bằng
// sourceBytes để client hiện độ lớn mà không tải nặng danh sách.
function serializeMeta(doc) {
  const rest = { ...doc };
  delete rest._id;
  const sourceBytes = utf8Bytes(rest.source);
  delete rest.source;
  return { ...rest, sourceBytes };
}

// ── Validate từng trường (dùng cho cả tạo mới lẫn cập nhật một phần) ────

function normName(v) {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") throw fail(400, "Tên tài liệu phải là chuỗi văn bản");
  return v.trim().slice(0, MAX_NAME_LENGTH);
}

function normDocType(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  if (!DOC_TYPES.includes(v)) {
    throw fail(400, `Loại tài liệu không hợp lệ — chỉ nhận ${DOC_TYPES.join(" hoặc ")} (nhận "${String(v)}")`);
  }
  return v;
}

function normMode(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  if (!DOC_MODES.includes(v)) {
    throw fail(400, `Chế độ soạn không hợp lệ — chỉ nhận ${DOC_MODES.join(" hoặc ")} (nhận "${String(v)}")`);
  }
  return v;
}

function normSource(v) {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") throw fail(400, "Mã nguồn tài liệu phải là chuỗi văn bản");
  const bytes = utf8Bytes(v);
  if (bytes > MAX_SOURCE_BYTES) {
    throw fail(400, `Mã nguồn quá lớn (${bytes} byte) — tối đa ${MAX_SOURCE_BYTES} byte (1MB)`);
  }
  return v;
}

async function loadOwnedDocument(id, actor) {
  const doc = await getCollection(DOCUMENTS_COLLECTION).findOne({ id: String(id || "") });
  if (!doc) throw fail(404, "Không tìm thấy tài liệu");
  if (doc.ownerId !== actor?.id && actor?.role !== "admin") {
    throw fail(403, "Chỉ chủ sở hữu mới thao tác được tài liệu này");
  }
  return doc;
}

// ── CRUD ────────────────────────────────────────────────────────────────

// Chống trùng tài liệu của CÙNG chủ sở hữu + cùng loại (Word/Slide cùng
// tên là hai tài liệu khác nhau, vẫn cho phép): tên gõ vào trùng chuẩn
// hoá không dấu → 409. Tên trống/mặc định không kiểm (luồng tạo nháp
// rồi đặt tên sau). Không đụng tài liệu của người khác.
async function assertNoDuplicateDocument(ownerId, name, docType, excludeId = null) {
  if (!nameKey(name)) return;
  const mine = await getCollection(DOCUMENTS_COLLECTION)
    .find({ ownerId, docType }, { projection: { id: 1, name: 1 } }).toArray();
  const dup = findNameDuplicate(mine, name, { excludeId, idField: "id" });
  if (dup) throw duplicateNameError("Tài liệu", dup.name);
}

export async function createDocument(ownerId, data = {}) {
  const now = new Date().toISOString();
  const explicitName = normName(data.name);
  const docType = normDocType(data.docType, "word");
  if (explicitName) await assertNoDuplicateDocument(ownerId, explicitName, docType);
  const doc = {
    id: uid("doc"),
    ownerId,
    name: explicitName || "Tài liệu chưa đặt tên",
    docType,
    mode: normMode(data.mode, "html"),
    source: normSource(data.source),
    createdAt: now,
    updatedAt: now,
  };
  await getCollection(DOCUMENTS_COLLECTION).insertOne(doc);
  return serialize(doc);
}

export async function listMyDocuments(ownerId, { search, docType, page = 1, perPage = 20 } = {}) {
  const coll = getCollection(DOCUMENTS_COLLECTION);
  const filter = { ownerId };
  if (docType) filter.docType = normDocType(docType, undefined);
  const p = Math.max(1, Number(page) || 1);
  const pp = Math.min(100, Math.max(1, Number(perPage) || 20));
  const s = String(search || "").trim();
  if (s) {
    // Có từ khoá: lọc GẬP DẤU trong bộ nhớ trên tài liệu của chính chủ
    // sở hữu (số lượng của một giáo viên nhỏ) — giữ đúng ngữ nghĩa ô tìm
    // kiếm của trang /dashboard/documents vốn lọc bằng matchesQuery phía
    // client trước khi trang chuyển phân trang xuống server. Regex cũ
    // không gập dấu nên gõ không dấu sẽ hụt tài liệu có dấu.
    const docs = await coll.find(filter).sort({ updatedAt: -1 }).toArray();
    const matched = docs.filter((d) => matchesFolded(s, d.name));
    return {
      items: matched.slice((p - 1) * pp, p * pp).map(serializeMeta),
      total: matched.length,
    };
  }
  const total = await coll.countDocuments(filter);
  const docs = await coll.find(filter)
    .sort({ updatedAt: -1 })
    .skip((p - 1) * pp)
    .limit(pp)
    .toArray();
  return { items: docs.map(serializeMeta), total };
}

export async function getDocumentForOwner(id, actor) {
  return serialize(await loadOwnedDocument(id, actor));
}

// Cập nhật MỘT PHẦN: chỉ trường nào có trong payload mới đổi (kèm
// validate), các trường còn lại giữ nguyên — client khi lưu chỉ gửi phần
// cần thiết (tên/loại/chế độ/mã nguồn).
export async function updateDocument(id, actor, data = {}) {
  const coll = getCollection(DOCUMENTS_COLLECTION);
  const doc = await loadOwnedDocument(id, actor);
  const patch = {};
  if ("name" in data) patch.name = normName(data.name) || doc.name;
  if ("docType" in data) patch.docType = normDocType(data.docType, doc.docType);
  // Đổi tên (hoặc đổi loại) thành trùng với tài liệu khác của chính chủ
  // → 409, giữ nguyên bản cũ. Chỉ sửa dấu cho chính nó thì được.
  const nextName = patch.name ?? doc.name;
  const nextType = patch.docType ?? doc.docType;
  if ((nameKey(nextName) !== nameKey(doc.name) || nextType !== doc.docType)
      && nextName !== "Tài liệu chưa đặt tên") {
    await assertNoDuplicateDocument(doc.ownerId, nextName, nextType, doc.id);
  }
  if ("mode" in data) patch.mode = normMode(data.mode, doc.mode);
  if ("source" in data) patch.source = normSource(data.source);
  patch.updatedAt = new Date().toISOString();
  await coll.updateOne({ id: doc.id }, { $set: patch });
  return serialize({ ...doc, ...patch });
}

export async function deleteDocument(id, actor) {
  const coll = getCollection(DOCUMENTS_COLLECTION);
  const doc = await loadOwnedDocument(id, actor);
  await coll.deleteOne({ id: doc.id });
  return { id: doc.id };
}

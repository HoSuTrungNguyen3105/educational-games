/**
 * pdfLibrary.js — thư viện PDF đã import trên máy người dùng (IndexedDB).
 *
 * Trình duyệt không cho web mở đường dẫn local tuỳ ý (vd F:\...) nên cách
 * chuẩn là File System Access API: lưu FileSystemFileHandle vào IndexedDB,
 * lần sau bấm card → xin quyền đọc lại → mở đúng file trên máy. Trình duyệt
 * không hỗ trợ handle (Firefox/Safari, kéo-thả cũ) thì lưu bản sao blob
 * trong IndexedDB để vẫn bấm mở lại được. Không gửi file lên server.
 */

const DB_NAME = "edu-pdf-library";
const STORE = "files";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(mode, run) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        t.oncomplete = () => { db.close(); resolve(req?.result); };
        t.onerror = () => { db.close(); reject(t.error); };
        t.onabort = () => { db.close(); reject(t.error); };
      }),
  );
}

const newId = () =>
  `pdf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Danh sách file đã import, mới mở gần nhất lên đầu (không kèm blob/handle nặng khi render card vẫn giữ để mở). */
export async function listPdfLibrary() {
  const all = (await tx("readonly", (s) => s.getAll())) || [];
  return all.sort(
    (a, b) => (b.lastOpenedAt || b.addedAt || 0) - (a.lastOpenedAt || a.addedAt || 0),
  );
}

export async function getPdfEntry(id) {
  if (!id) return null;
  return (await tx("readonly", (s) => s.get(id))) || null;
}

/**
 * Lưu file vừa import. Có handle thì chỉ lưu handle (mở lại đọc thẳng từ
 * đĩa, file sửa ngoài web cũng thấy bản mới); không có handle thì lưu blob.
 * Trùng tên + dung lượng + thời điểm sửa = cùng file → cập nhật bản ghi cũ.
 */
export async function savePdfToLibrary(file, handle = null) {
  const all = await listPdfLibrary();
  const dup = all.find(
    (e) => e.name === file.name && e.size === file.size && e.lastModified === file.lastModified,
  );
  const now = Date.now();
  const entry = {
    id: dup?.id || newId(),
    name: file.name,
    size: file.size,
    lastModified: file.lastModified || null,
    addedAt: dup?.addedAt || now,
    lastOpenedAt: now,
    pageCount: dup?.pageCount || null,
    handle: handle || dup?.handle || null,
    blob: handle || dup?.handle ? null : file,
  };
  try {
    await tx("readwrite", (s) => s.put(entry));
  } catch {
    // Handle không clone được ở một số trình duyệt → hạ xuống lưu blob.
    entry.handle = null;
    entry.blob = file;
    await tx("readwrite", (s) => s.put(entry));
  }
  return entry;
}

export async function touchPdfEntry(id, patch = {}) {
  const entry = await getPdfEntry(id);
  if (!entry) return null;
  const next = { ...entry, ...patch, lastOpenedAt: Date.now() };
  await tx("readwrite", (s) => s.put(next));
  return next;
}

export async function removePdfEntry(id) {
  await tx("readwrite", (s) => s.delete(id));
}

/**
 * Lấy File từ bản ghi thư viện.
 * Trả { file } khi mở được, { needPermission: true } khi handle cần người
 * dùng bấm cấp quyền (requestPermission đòi thao tác bấm thật), hoặc
 * { missing: true } khi file trên máy đã bị xoá/di chuyển.
 */
export async function fileFromEntry(entry, { requestPermission = false } = {}) {
  if (!entry) return { missing: true };
  if (entry.handle) {
    try {
      let perm = await entry.handle.queryPermission?.({ mode: "read" });
      if (perm !== "granted" && requestPermission) {
        perm = await entry.handle.requestPermission?.({ mode: "read" });
      }
      if (perm !== "granted") return { needPermission: true };
      return { file: await entry.handle.getFile() };
    } catch {
      if (!entry.blob) return { missing: true };
    }
  }
  if (entry.blob) {
    return {
      file: new File([entry.blob], entry.name, {
        type: "application/pdf",
        lastModified: entry.lastModified || Date.now(),
      }),
    };
  }
  return { missing: true };
}

/** Chọn file bằng File System Access (lấy được handle) nếu trình duyệt hỗ trợ. */
export async function pickPdfWithHandle() {
  if (typeof window === "undefined" || !window.showOpenFilePicker) return null;
  const [handle] = await window.showOpenFilePicker({
    types: [{ description: "Tài liệu PDF", accept: { "application/pdf": [".pdf"] } }],
    multiple: false,
  });
  return { handle, file: await handle.getFile() };
}

/** Kéo-thả: lấy handle từ DataTransferItem nếu trình duyệt hỗ trợ. */
export async function handleFromDrop(dataTransfer) {
  const item = dataTransfer?.items?.[0];
  if (item?.getAsFileSystemHandle) {
    try {
      const handle = await item.getAsFileSystemHandle();
      if (handle?.kind === "file") return handle;
    } catch { /* rơi xuống blob */ }
  }
  return null;
}

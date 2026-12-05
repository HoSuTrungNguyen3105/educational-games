// lib/cvStore.js — lưu CV (PDF/ảnh) của ứng viên vào IndexedDB để lần sau
// chỉ cần chọn lại, không phải upload lại. Dùng IndexedDB (không phải
// localStorage) vì CV có thể vài MB, vượt hạn localStorage.
//
// API:
//   saveCv(file)            -> Promise<{ id, name, type, size, savedAt }>
//   listCvs()               -> Promise<Array<{ id, name, type, size, savedAt }>>
//   getCvBlob(id)           -> Promise<Blob|null>
//   deleteCv(id)            -> Promise<void>

const DB_NAME = "eduplay_cv";
const STORE = "cvs";
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Trình duyệt không hỗ trợ lưu trữ cục bộ."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Không mở được kho lưu trữ."));
  });
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let result;
    try {
      result = fn(store);
    } catch (e) {
      reject(e);
      return;
    }
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error || new Error("Lỗi giao dịch lưu trữ."));
    t.onabort = () => reject(t.error || new Error("Giao dịch lưu trữ bị hủy."));
  });
}

function reqToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCv(file) {
  const db = await openDb();
  try {
    const id = "cv_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    const record = {
      id,
      name: file.name || "CV",
      type: file.type || "application/octet-stream",
      size: file.size || 0,
      savedAt: new Date().toISOString(),
      blob: file,
    };
    await tx(db, "readwrite", (store) => store.put(record));
    return { id, name: record.name, type: record.type, size: record.size, savedAt: record.savedAt };
  } finally {
    db.close();
  }
}

export async function listCvs() {
  const db = await openDb();
  try {
    const all = await tx(db, "readonly", (store) => reqToPromise(store.getAll()));
    return (all || [])
      .map((r) => ({ id: r.id, name: r.name, type: r.type, size: r.size, savedAt: r.savedAt }))
      .sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
  } finally {
    db.close();
  }
}

export async function getCvBlob(id) {
  const db = await openDb();
  try {
    const rec = await tx(db, "readonly", (store) => reqToPromise(store.get(id)));
    return rec?.blob || null;
  } finally {
    db.close();
  }
}

export async function deleteCv(id) {
  const db = await openDb();
  try {
    await tx(db, "readwrite", (store) => store.delete(id));
  } finally {
    db.close();
  }
}
// lib/cvText.js — đọc nội dung chữ từ CV đã upload (PDF) để AI dùng khi viết
// giới thiệu. Dùng pdfjs-dist (lazy) giống pdf-editor, xử lý hoàn toàn phía
// client. CV dạng ảnh (không có lớp chữ) → trả "" để caller tự xử lý.

import { getCvBlob } from "./cvStore.js";

let pdfjsLib = null;
let workerSrcPromise = null;

async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  if (!workerSrcPromise) {
    workerSrcPromise = import("pdfjs-dist/build/pdf.worker.min.mjs?url").then((m) => m.default);
  }
  const [mod, workerUrl] = await Promise.all([
    import("pdfjs-dist"),
    workerSrcPromise,
  ]);
  // pdfjs-dist bản ESM thuần (v5+/v6) KHÔNG có default export — module
  // namespace chính là thư viện; bản cũ qua lớp tương thích CJS thì nằm ở
  // .default. Nhận diện theo chính GlobalWorkerOptions (giống pdfLoader).
  const lib = mod?.GlobalWorkerOptions ? mod : mod?.default;
  lib.GlobalWorkerOptions.workerSrc = workerUrl;
  pdfjsLib = lib;
  return pdfjsLib;
}

function isPdfBlob(blob, name) {
  return blob?.type === "application/pdf" || /\.pdf$/i.test(name || "");
}

/** Đọc lớp chữ của một Blob PDF → chuỗi text (gộp các trang). Lỗi → "". */
export async function extractPdfText(blob) {
  if (!blob) return "";
  try {
    const lib = await loadPdfJs();
    const buf = await blob.arrayBuffer();
    const task = lib.getDocument({
      data: buf,
      isEvalSupported: false,
      disableAutoFetch: true,
      fontExtraProperties: true,
    });
    const pdfDoc = await task.promise;
    let text = "";
    const numPages = Math.min(pdfDoc.numPages, 5); // CV thường 1-3 trang
    for (let i = 1; i <= numPages; i += 1) {
      const page = await pdfDoc.getPage(i);
      const content = await page.getTextContent();
      for (const item of content.items || []) {
        if (item && typeof item.str === "string" && item.str.trim()) {
          text += item.str + " ";
        }
      }
    }
    try { await pdfDoc.destroy(); } catch { /* ignore */ }
    return text.replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

/**
 * Đọc text CV đã lưu trong IndexedDB.
 * @param {string} id     id CV (từ cvStore)
 * @param {string} type   MIME type của CV (để biết có phải PDF không)
 * @param {string} name   tên file (để nhận .pdf khi type rỗng)
 * @returns {Promise<string>} text CV, "" nếu không đọc được / không phải PDF
 */
export async function extractCvText(id, type, name) {
  if (!id) return "";
  try {
    const blob = await getCvBlob(id);
    if (!blob) return "";
    if (!isPdfBlob(blob, name) && type !== "application/pdf") return "";
    return await extractPdfText(blob);
  } catch {
    return "";
  }
}
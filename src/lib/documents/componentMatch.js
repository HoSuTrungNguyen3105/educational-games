// componentMatch.js — nhận diện một thành phần của Thư viện thành phần
// ĐÃ CÓ sẵn trong tài liệu hiện tại, để thư viện "Update" đúng phần tử
// đó tại chỗ thay vì chèn thêm một bản nữa (và ở chế độ HTML/CSS là
// chèn lên đầu trang khi con trỏ đang ở vị trí 0).
//
// Chữ ký nhận diện suy ra từ chính mẫu của thư viện (html()/word()/
// ppt()) nên không phải khai báo thêm ở từng mẫu: phần tử được coi là
// "đã có" khi nội dung đặc trưng của mẫu xuất hiện trong tài liệu —
// đúng với phần tử do thư viện vừa chèn, hoặc phần tử giống hệt mẫu
// trong tài liệu mẫu. Giáo viên sửa nội dung khác hẳn mẫu thì thẻ quay
// lại trạng thái "Tạo mới" (an toàn hơn là đoán bừa rồi ghi đè nhầm).

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "source", "track", "wbr",
]);

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function textChunks(html) {
  // Chuẩn hoá khoảng trắng y hệt stripTags để hai phía so khớp nhau.
  return String(html || "")
    .split(/<[^>]*>/)
    .map((s) => s.replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Khoảng [from, to) của phần tử bắt đầu tại `start` (đếm lồng thẻ cùng loại). */
function elementSpan(source, tag, start) {
  if (VOID_TAGS.has(tag)) {
    const end = source.indexOf(">", start);
    return end < 0 ? null : { from: start, to: end + 1 };
  }
  const re = new RegExp(`<\\/?${tag}\\b[^>]*>`, "gi");
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(source))) {
    const full = m[0];
    if (full.startsWith("</")) {
      depth -= 1;
      if (depth === 0) return { from: start, to: re.lastIndex };
    } else if (!full.endsWith("/>")) {
      depth += 1;
    }
  }
  return null;
}

/** Các phần tử GỐC (cấp ngoài cùng) của một đoạn HTML mẫu. */
function rootSlices(snippet) {
  const roots = [];
  const re = /<([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let m;
  while ((m = re.exec(snippet))) {
    if (snippet[m.index + 1] === "/") continue;
    const tag = m[1].toLowerCase();
    const span = elementSpan(snippet, tag, m.index);
    if (!span) break;
    roots.push({ tag, html: snippet.slice(span.from, span.to) });
    re.lastIndex = span.to;
  }
  return roots;
}

/** Thuộc tính đặc trưng trong thẻ mở (cho phần tử không có chữ, vd <hr>). */
function distinctiveAttr(openHtml) {
  const style = openHtml.match(/style="([^"]+)"/)?.[1];
  if (!style) return null;
  const parts = style.split(";").map((p) => p.trim()).filter(Boolean);
  return parts.find((p) => p.includes("solid")) || parts[0] || null;
}

/**
 * Tìm phần tử của `comp` trong mã HTML hiện tại.
 * Trả { from, to } bao trọn phần tử (gồm mọi phần tử gốc của mẫu) hoặc null.
 */
export function findComponentInHtml(source, comp) {
  if (!source || typeof comp?.html !== "function") return null;
  const roots = rootSlices(comp.html());
  if (!roots.length) return null;
  const first = roots[0];
  const firstChunks = textChunks(first.html);
  // Bảng lấy 2 ô chữ đầu làm chữ ký (nhiều mẫu bảng cùng bắt đầu "STT").
  const sig = first.tag === "table" ? firstChunks.slice(0, 2) : firstChunks.slice(0, 1);
  const sigAttr = sig.length === 0 ? distinctiveAttr(first.html) : null;
  if (!sig.length && !sigAttr) return null;

  const openRe = new RegExp(`<${first.tag}\\b`, "gi");
  let m;
  while ((m = openRe.exec(source))) {
    const span = elementSpan(source, first.tag, m.index);
    if (!span) continue;
    const slice = source.slice(span.from, span.to);
    if (sigAttr) {
      if (!slice.includes(sigAttr)) continue;
    } else if (!sig.every((s) => stripTags(slice).includes(s))) {
      continue;
    }
    // Mở rộng qua các phần tử gốc tiếp theo của mẫu (tiêu đề + đoạn phụ,
    // nhiều dòng kẻ trả lời…): phần tử kề tiếp theo phải đúng thứ tự thẻ
    // và chứa đúng đoạn chữ đặc trưng của nó trong mẫu.
    let to = span.to;
    let ok = true;
    for (let i = 1; i < roots.length; i += 1) {
      let j = to;
      while (j < source.length && /\s/.test(source[j])) j += 1;
      if (!new RegExp(`^<${roots[i].tag}\\b`, "i").test(source.slice(j, j + 40))) { ok = false; break; }
      const nspan = elementSpan(source, roots[i].tag, j);
      if (!nspan) { ok = false; break; }
      const nchunks = textChunks(roots[i].html);
      if (nchunks.length && !stripTags(source.slice(nspan.from, nspan.to)).includes(nchunks[0])) { ok = false; break; }
      to = nspan.to;
    }
    if (ok) return { from: span.from, to };
  }
  return null;
}

const SKIP_TOPLEVEL = new Set(["html", "head", "title", "meta", "link", "style", "script"]);

/** Các phần tử cấp 1 (gốc) trong một vùng mã HTML, bỏ qua thẻ khung/head. */
function collectTopLevel(region) {
  const spans = [];
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let m;
  while ((m = re.exec(region))) {
    const full = m[0];
    if (full.startsWith("<!--") || full.startsWith("</")) continue;
    const tag = m[1].toLowerCase();
    const span = elementSpan(region, tag, m.index);
    if (!span) break;
    if (!SKIP_TOPLEVEL.has(tag)) spans.push({ tag, from: span.from, to: span.to });
    re.lastIndex = span.to;
  }
  return spans;
}

/**
 * Danh sách khoảng [from, to) của các phần tử cấp 1 trong PHẦN THÂN của
 * tài liệu HTML — khớp 1-1 theo thứ tự với các phần tử con của .doc-page
 * trong khung Xem trước. Phục vụ chế độ đặt phần tử: giáo viên bấm vào
 * khoảng giữa hai phần tử trong preview → suy ra vị trí chèn trong mã.
 * Tài liệu đã có khung .doc-page bọc ngoài thì đi vào trong khung.
 */
export function htmlTopLevelSpans(source) {
  const src = String(source || "");
  let start = 0;
  let end = src.length;
  const bodyOpen = /<body\b[^>]*>/i.exec(src);
  if (bodyOpen) {
    start = bodyOpen.index + bodyOpen[0].length;
    const closeIdx = src.toLowerCase().indexOf("</body>", start);
    if (closeIdx >= 0) end = closeIdx;
  }
  const base = collectTopLevel(src.slice(start, end))
    .map((s) => ({ tag: s.tag, from: s.from + start, to: s.to + start }));
  if (base.length === 1 && base[0].tag === "div") {
    const openTagEnd = src.indexOf(">", base[0].from) + 1;
    if (/class=["'][^"']*\bdoc-page\b/.test(src.slice(base[0].from, openTagEnd))) {
      return collectTopLevel(src.slice(openTagEnd, base[0].to))
        .map((s) => ({ tag: s.tag, from: s.from + openTagEnd, to: s.to + openTagEnd }));
    }
  }
  return base;
}

// ── Chế độ Normal — tài liệu Word (khối JSON) ────────────────────────

function blockSignature(block) {
  if (!block || typeof block !== "object") return "";
  switch (block.type) {
    case "table":
      return `table|${(block.rows?.[0] || []).join("|")}`;
    case "list":
      return `list|${block.ordered ? 1 : 0}|${block.items?.[0] || ""}`;
    case "heading":
      return `heading|${block.level || 1}|${block.text || ""}`;
    case "paragraph":
      return `paragraph|${String(block.text || "").slice(0, 60)}`;
    default:
      return `${block.type}|`;
  }
}

/**
 * Tìm dãy khối của `comp` trong mảng blocks của tài liệu Word.
 * Trả vị trí bắt đầu (để thay đúng dãy đó) hoặc -1.
 */
export function findComponentInBlocks(blocks, comp) {
  if (!Array.isArray(blocks) || typeof comp?.word !== "function") return -1;
  const tpl = comp.word();
  if (!Array.isArray(tpl) || !tpl.length) return -1;
  const sigs = tpl.map(blockSignature);
  for (let i = 0; i + sigs.length <= blocks.length; i += 1) {
    let match = true;
    for (let k = 0; k < sigs.length; k += 1) {
      if (blockSignature(blocks[i + k]) !== sigs[k]) { match = false; break; }
    }
    if (match) return i;
  }
  return -1;
}

// ── Chế độ Normal — tài liệu PowerPoint (slide JSON) ─────────────────

export function findComponentInSlides(slides, comp) {
  if (!Array.isArray(slides) || typeof comp?.ppt !== "function") return -1;
  const tpl = comp.ppt();
  if (!tpl) return -1;
  return slides.findIndex((s) => s && s.type === tpl.type
    && (tpl.title == null || s.title === tpl.title));
}

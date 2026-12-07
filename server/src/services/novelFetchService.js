// services/novelFetchService.js
//
// Tải + bóc tách nội dung truyện từ web ngoài cho module Đọc Truyện (chỉ
// admin dùng, theo yêu cầu tay — KHÔNG cào hàng loạt, KHÔNG vượt paywall /
// CAPTCHA / chống bot). Mọi URL đều qua cổng kiểm tra SSRF: chỉ http/https,
// chặn IP nội bộ/reserved sau khi phân giải DNS, giới hạn redirect + dung
// lượng + thời gian chờ.
//
// Giới hạn đã biết: fetch của Node không "ghim" được IP đã kiểm tra vào kết
// nối thật (DNS có thể đổi giữa lúc kiểm tra và lúc nối — TOCTOU). Với công
// cụ admin nội bộ, mức bảo vệ này là hợp lý; không dùng cho nội dung lạ
// không tin cậy ở quy mô lớn.

import { lookup } from "node:dns/promises";

const MAX_REDIRECTS = 5;
const MAX_BYTES = 2_500_000;
const TIMEOUT_MS = 20_000;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

function ipv4Blocked(ip) {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b] = p;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local (metadata cloud)
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true;
  // Lưu ý: 198.18.0.0/15 (dải benchmark) KHÔNG chặn — một số proxy ra
  // ngoài ánh xạ DNS vào dải này; các dải nội bộ thật (RFC1918, loopback,
  // link-local gồm 169.254.169.254 metadata, ULA) đều đã chặn ở trên.
  if (a >= 224) return true; // multicast + reserved
  return false;
}

function ipBlocked(ip) {
  const s = String(ip || "").toLowerCase();
  if (s.includes(".")) {
    const v4 = s.startsWith("::ffff:") ? s.slice(7) : s;
    return ipv4Blocked(v4);
  }
  if (s === "::1" || s === "::") return true;
  if (s.startsWith("fe8") || s.startsWith("fe9") || s.startsWith("fea") || s.startsWith("feb")) return true; // fe80::/10
  if (s.startsWith("fc") || s.startsWith("fd")) return true; // fc00::/7
  return false;
}

/** Kiểm tra URL an toàn để tải. Ném Error với thông điệp tiếng Việt khi bị chặn. */
export async function assertSafeUrl(rawUrl) {
  let u;
  try {
    u = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error("URL không hợp lệ.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("Chỉ hỗ trợ URL http/https.");
  }
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Không cho phép tải từ địa chỉ nội bộ.");
  }
  let records;
  try {
    records = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error(`Không phân giải được tên miền ${host}.`);
  }
  if (!records.length) throw new Error(`Không phân giải được tên miền ${host}.`);
  for (const r of records) {
    if (ipBlocked(r.address)) {
      throw new Error("Địa chỉ đích thuộc dải IP nội bộ — đã chặn vì an toàn (SSRF).");
    }
  }
  return u;
}

/** Tải HTML với kiểm tra SSRF ở MỌI bước redirect, giới hạn dung lượng/thời gian. */
export async function fetchHtml(rawUrl) {
  let current = await assertSafeUrl(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    let res;
    try {
      res = await fetch(current.toString(), {
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          "User-Agent": UA,
          "Accept": "text/html,application/xhtml+xml",
          "Accept-Language": "vi,en;q=0.8",
        },
      });
    } catch (e) {
      clearTimeout(timer);
      if (e?.name === "AbortError") throw new Error("Tải trang quá thời gian chờ (20 giây).");
      throw new Error(`Không tải được trang: ${e?.message || e}`);
    }
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      clearTimeout(timer);
      const loc = res.headers.get("location");
      if (!loc) throw new Error("Trang chuyển hướng nhưng không cho địa chỉ đích.");
      if (hop === MAX_REDIRECTS) throw new Error("Quá nhiều lần chuyển hướng.");
      current = await assertSafeUrl(new URL(loc, current).toString());
      continue;
    }
    if (!res.ok) {
      clearTimeout(timer);
      throw new Error(`Trang trả lỗi HTTP ${res.status}.`);
    }
    const ctype = String(res.headers.get("content-type") || "");
    if (ctype && !/text\/html|xhtml|text\/plain/i.test(ctype)) {
      clearTimeout(timer);
      throw new Error(`Nội dung không phải trang web (${ctype}).`);
    }
    // Đọc theo luồng để cắt khi vượt dung lượng cho phép.
    const reader = res.body?.getReader();
    if (!reader) {
      const text = await res.text();
      clearTimeout(timer);
      if (text.length > MAX_BYTES) throw new Error("Trang quá lớn (>2,5 MB).");
      return { html: text, finalUrl: current.toString() };
    }
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX_BYTES) {
          ctrl.abort();
          throw new Error("Trang quá lớn (>2,5 MB).");
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      clearTimeout(timer);
    }
    return { html: Buffer.concat(chunks).toString("utf8"), finalUrl: current.toString() };
  }
  throw new Error("Quá nhiều lần chuyển hướng.");
}

// ---------- Bóc tách HTML (không dùng thư viện ngoài) ----------

export function decodeEntities(s) {
  return String(s || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function stripTags(html) {
  return decodeEntities(String(html || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function cleanHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
}

export function extractPageTitle(html) {
  const og = String(html).match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
    || String(html).match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  if (og) return decodeEntities(og[1]).trim();
  const t = String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return t ? stripTags(t[1]) : "";
}

export function extractCover(html, baseUrl) {
  const og = String(html).match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
    || String(html).match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  if (!og) return "";
  try { return new URL(decodeEntities(og[1]), baseUrl).toString(); } catch { return ""; }
}

function allLinks(html, baseUrl) {
  const out = [];
  const re = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = decodeEntities(m[1]).trim();
    if (!href || href.startsWith("#") || /^(javascript|mailto|tel):/i.test(href)) continue;
    let abs;
    try { abs = new URL(href, baseUrl).toString(); } catch { continue; }
    out.push({ url: abs, text: stripTags(m[2]) });
  }
  return out;
}

const CHAPTER_TEXT_RE = /^(chương|chuong|chap|chapter|tập|tap|hồi)\s*\d+/i;

function isChapterLink(link) {
  if (CHAPTER_TEXT_RE.test(link.text)) return true;
  return /(chuong|chapter|chap)[-_\/]?\d+/i.test(link.url) && link.text.length >= 2 && link.text.length <= 120;
}

/** Bóc tách trang MỤC LỤC: tên truyện + danh sách chương theo thứ tự xuất hiện. */
export function extractTocPage(html, pageUrl) {
  const clean = cleanHtml(html);
  const links = allLinks(clean, pageUrl).filter(isChapterLink);
  const seen = new Set();
  const chapters = [];
  for (const l of links) {
    if (seen.has(l.url)) continue;
    seen.add(l.url);
    chapters.push({ title: l.text || `Chương ${chapters.length + 1}`, url: l.url });
  }
  const h1 = clean.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = (h1 ? stripTags(h1[1]) : "") || extractPageTitle(clean);
  return { title: title.replace(/\s+[-|–]\s+.*$/, "").trim() || title, coverUrl: extractCover(clean, pageUrl), chapters };
}

/** Bóc tách trang NỘI DUNG một chương: các đoạn văn + link điều hướng. */
export function extractChapterPage(html, pageUrl) {
  const clean = cleanHtml(html);
  // 1) Ưu tiên các khối <p> đủ dài (đa số site truyện dùng <p> cho nội dung).
  const paragraphs = [];
  const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let m;
  while ((m = pRe.exec(clean))) {
    // Giữ dấu xuống dòng từ <br> trước khi lột thẻ: thơ/nội dung ngắt dòng
    // (vd Wikisource) nằm trong 1 <p> khổng lồ — tách thành từng dòng khi
    // khối quá dài, văn xuôi thường thì giữ nguyên đoạn.
    const withBreaks = m[1].replace(/<br\s*\/?>/gi, "\n");
    const t = stripTags(withBreaks);
    if (t.length >= 25 && t.length <= 800) { paragraphs.push(t); continue; }
    if (t.length > 800) {
      const lines = withBreaks.split("\n").map((x) => stripTags(x)).filter((x) => x.length >= 8);
      if (lines.length >= 3) { paragraphs.push(...lines); continue; }
      paragraphs.push(t);
    }
  }
  // 2) Dự phòng: khối div chứa nhiều chữ nhất, tách đoạn theo <br><br> / xuống dòng.
  if (paragraphs.length < 3) {
    let best = "";
    const dRe = /<div\b[^>]*>([\s\S]*?)<\/div>/gi;
    while ((m = dRe.exec(clean))) {
      // Tách đoạn theo <br> đôi TRƯỚC khi lột thẻ (stripTags gộp mọi khoảng trắng).
      const t = m[1].replace(/<br\s*\/?>(\s*<br\s*\/?>)+/gi, "\u0001");
      if (stripTags(t).length > stripTags(best).length) best = t;
    }
    const parts = best.split("\u0001").map((s) => stripTags(s)).filter((s) => s.length >= 25);
    if (parts.length > paragraphs.length) {
      paragraphs.length = 0;
      paragraphs.push(...parts);
    }
  }
  const links = allLinks(clean, pageUrl);
  const findByText = (res) => {
    const hit = links.find((l) => res.some((r) => r.test(l.text)));
    return hit ? hit.url : "";
  };
  // Du phong: URL danh so (vd .../chuong/1 -> .../chuong/2) — nhieu site nut
  // chuyen chuong chi la mui ten, khong co chu de khop.
  const numberedSibling = (delta) => {
    const m = pageUrl.match(/^(.*?)(\d+)([^\d]*)$/);
    if (!m) return "";
    const target = m[1] + String(Number(m[2]) + delta) + m[3];
    const hit = links.find((l) => l.url === target || l.url === target + "/");
    return hit ? hit.url : "";
  };
  const h1 = clean.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h2 = clean.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  // Ten truyen: link tro ve trang cha cua chuong (breadcrumb) thuong mang
  // ten truyen day du — chinh xac hon <title> (hay bi dinh ten site).
  let novelTitle = "";
  try {
    const u = new URL(pageUrl);
    // Thu ca trang cha (bo 1 doan cuoi) lan trang ong (bo 2 doan — vd
    // /truyen/<slug>/chuong/1 thi trang truyen o 2 cap tren).
    for (let depth = 1; depth <= 2 && !novelTitle; depth++) {
      let parentPath = u.pathname;
      for (let i = 0; i < depth; i++) parentPath = parentPath.replace(/\/[^/]+\/?$/, "");
      if (!parentPath || parentPath === "/") break;
      const crumb = links.find((l) => {
        try {
          const lu = new URL(l.url);
          return lu.origin === u.origin && lu.pathname.replace(/\/$/, "") === parentPath.replace(/\/$/, "")
            && l.text.length >= 4 && l.text.length <= 120
            && !/^(mục lục|trang chủ|home|danh sách chương)$/i.test(l.text);
        } catch { return false; }
      });
      if (crumb) novelTitle = crumb.text;
    }
  } catch { /* bo qua */ }
  return {
    chapterTitle: (h1 ? stripTags(h1[1]) : "") || (h2 ? stripTags(h2[1]) : "") || extractPageTitle(clean),
    novelTitle: novelTitle || extractPageTitle(clean),
    paragraphs,
    contentChars: paragraphs.reduce((s, p) => s + p.length, 0),
    nextChapterUrl: findByText([/chương\s*(sau|tiếp|tới)/i, /chap\s*(sau|tiếp)/i, /next\s*chapter/i, /^(sau|tiếp|tới|next)\s*(→|>|»|›)?$/i, /^(→|»|›|>>)$/]) || numberedSibling(1),
    prevChapterUrl: findByText([/chương\s*(trước|cũ)/i, /chap\s*trước/i, /prev(ious)?\s*chapter/i, /^(trước|prev)\s*(←|<|«|‹)?$/i, /^(←|«|‹|<<)$/]) || numberedSibling(-1),
    nextPageUrl: findByText([/trang\s*(sau|tiếp)/i, /next\s*page/i]),
  };
}

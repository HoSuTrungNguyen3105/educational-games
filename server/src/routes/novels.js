// routes/novels.js — Module Đọc Truyện & Sách Nói AI (chỉ admin).
//
// Luồng: admin dán URL nguồn (trang mục lục hoặc trang chương) → server tải
// + bóc tách qua novelFetchService (có chống SSRF) → lưu thư viện vào Mongo
// (novel_sources, novels, chapters, chapter_pages) → đọc tại web hoặc tạo
// file MP3 bằng ttsService, lưu Supabase Storage thư mục audiobooks/,
// metadata ở audio_files. Tiến độ đọc ở reading_progress, cấu hình giọng ở
// audio_settings. Key bí mật (nếu có) chỉ ở env phía server.

import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendCreated, sendError } from "../utils/response.js";
import { getCollection } from "../db.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";
import { fetchHtml, extractTocPage, extractChapterPage } from "../services/novelFetchService.js";
import { VOICES, resolveVoice, synthesizeLong, synthesizePreview, estimateDurationSec } from "../services/ttsService.js";
import { isSupabaseConfigured, saveAudioToSupabase, removeByUrl } from "../services/supabaseStorageService.js";

const router = Router();
router.use(authenticate, requireRoles("admin"));

const PAGE_TARGET_CHARS = 1500;
const MAX_CHAPTERS_IMPORT = 3000;
const MAX_AUDIO_TEXT_CHARS = 24000;

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function slugify(s) {
  return String(s || "truyen")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "truyen";
}

function fail(res, e, where) {
  return sendError(res, e?.message || `Lỗi ${where}.`, 400);
}

function userKey(req) {
  return String(req.user?.id || req.user?._id || req.user?.username || "admin");
}

/** Chia danh sách đoạn văn thành các "trang đọc" ~1500 ký tự. */
function buildPages(paragraphs) {
  const pages = [];
  let cur = [];
  let len = 0;
  for (const p of paragraphs) {
    cur.push(p);
    len += p.length;
    if (len >= PAGE_TARGET_CHARS) { pages.push(cur); cur = []; len = 0; }
  }
  if (cur.length) pages.push(cur);
  return pages.length ? pages : [[]];
}

/** Lấy nội dung 1 chương: cache chapter_pages trước, chưa có thì tải + bóc tách. */
async function loadChapterContent(chapter, fresh = false) {
  const pagesCol = getCollection("chapter_pages");
  if (!fresh) {
    const cached = await pagesCol.findOne({ chapterId: chapter.id });
    if (cached?.paragraphs?.length) return cached;
  }
  const { html, finalUrl } = await fetchHtml(chapter.url);
  const data = extractChapterPage(html, finalUrl);
  if (!data.paragraphs.length) {
    throw new Error("Không bóc tách được nội dung từ trang này (trang có thể chặn bot, cần đăng nhập, hoặc cấu trúc lạ).");
  }
  const doc = {
    chapterId: chapter.id,
    novelId: chapter.novelId,
    chapterTitle: data.chapterTitle || chapter.title,
    novelTitle: data.novelTitle || "",
    paragraphs: data.paragraphs,
    contentChars: data.contentChars,
    nextChapterUrl: data.nextChapterUrl || "",
    prevChapterUrl: data.prevChapterUrl || "",
    fetchedAt: new Date(),
  };
  await pagesCol.updateOne({ chapterId: chapter.id }, { $set: doc }, { upsert: true });
  await getCollection("chapters").updateOne({ id: chapter.id }, { $set: { status: "fetched" } });
  return doc;
}

async function getChapterOr404(res, chapterId) {
  const ch = await getCollection("chapters").findOne({ id: chapterId });
  if (!ch) { sendError(res, "Không tìm thấy chương.", 404); return null; }
  return ch;
}

// ---------------- Nguồn truyện ----------------

router.get("/sources", async (_req, res) => {
  const items = await getCollection("novel_sources").find({}).sort({ createdAt: -1 }).toArray();
  sendSuccess(res, items);
});

router.post("/sources", async (req, res) => {
  try {
    const { name, baseUrl, note } = req.body || {};
    if (!name || !baseUrl) return sendError(res, "Thiếu tên nguồn hoặc URL gốc.", 400);
    const doc = { id: makeId("nsrc"), name: String(name).trim(), baseUrl: String(baseUrl).trim(), note: String(note || ""), createdAt: new Date() };
    await getCollection("novel_sources").insertOne(doc);
    sendCreated(res, doc, "Đã thêm nguồn truyện.");
  } catch (e) { fail(res, e, "thêm nguồn"); }
});

router.delete("/sources/bulk", async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, async (id) => {
    const r = await getCollection("novel_sources").deleteOne({ id });
    if (!r.deletedCount) throw new Error("Không tìm thấy nguồn.");
  });
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/sources/:id", async (req, res) => {
  await getCollection("novel_sources").deleteOne({ id: req.params.id });
  sendSuccess(res, { ok: true }, "Đã xoá nguồn.");
});

/** Thử tải 1 URL và xem trước kết quả bóc tách — chưa lưu gì. */
router.post("/sources/test", async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return sendError(res, "Thiếu URL cần kiểm tra.", 400);
    const { html, finalUrl } = await fetchHtml(url);
    const toc = extractTocPage(html, finalUrl);
    if (toc.chapters.length >= 2) {
      return sendSuccess(res, {
        kind: "toc", title: toc.title, coverUrl: toc.coverUrl,
        chapterCount: toc.chapters.length,
        sampleChapters: toc.chapters.slice(0, 5),
      });
    }
    const ch = extractChapterPage(html, finalUrl);
    sendSuccess(res, {
      kind: "chapter", title: ch.novelTitle, chapterTitle: ch.chapterTitle,
      paragraphCount: ch.paragraphs.length, contentChars: ch.contentChars,
      sample: ch.paragraphs.slice(0, 2), nextChapterUrl: ch.nextChapterUrl,
    });
  } catch (e) { fail(res, e, "kiểm tra nguồn"); }
});

// ---------------- Thư viện truyện ----------------

router.get("/", async (_req, res) => {
  const novels = await getCollection("novels").find({}).sort({ updatedAt: -1 }).toArray();
  sendSuccess(res, novels);
});

router.post("/import", async (req, res) => {
  try {
    const { url, sourceId } = req.body || {};
    if (!url) return sendError(res, "Thiếu URL truyện cần nhập.", 400);
    const { html, finalUrl } = await fetchHtml(url);
    const toc = extractTocPage(html, finalUrl);
    const now = new Date();
    const novel = {
      id: makeId("novel"),
      title: toc.title || "Truyện chưa đặt tên",
      sourceUrl: finalUrl,
      sourceId: sourceId || "",
      coverUrl: toc.coverUrl || "",
      chapterCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    let chapterDocs = [];
    if (toc.chapters.length >= 1) {
      chapterDocs = toc.chapters.slice(0, MAX_CHAPTERS_IMPORT).map((c, i) => ({
        id: makeId(`ch${i}`), novelId: novel.id, index: i, title: c.title, url: c.url, status: "pending",
      }));
    } else {
      // URL trỏ thẳng vào 1 chương → truyện 1 chương.
      const ch = extractChapterPage(html, finalUrl);
      chapterDocs = [{ id: makeId("ch0"), novelId: novel.id, index: 0, title: ch.chapterTitle || "Chương 1", url: finalUrl, status: "pending" }];
      if (!toc.title && ch.novelTitle) novel.title = ch.novelTitle;
    }
    novel.chapterCount = chapterDocs.length;
    await getCollection("novels").insertOne(novel);
    if (chapterDocs.length) await getCollection("chapters").insertMany(chapterDocs);
    sendCreated(res, { ...novel, chaptersImported: chapterDocs.length }, "Đã nhập truyện vào thư viện.");
  } catch (e) { fail(res, e, "nhập truyện"); }
});

// ---------------- Cài đặt giọng đọc ----------------

const DEFAULT_SETTINGS = { provider: "edge", voiceId: "edge-hoaimy", rate: 1, pitch: 0, autoNextChapter: true };

router.get("/settings", async (_req, res) => {
  const doc = await getCollection("audio_settings").findOne({ key: "default" });
  sendSuccess(res, { ...DEFAULT_SETTINGS, ...(doc?.value || {}), voices: VOICES, supabaseConfigured: isSupabaseConfigured() });
});

router.put("/settings", async (req, res) => {
  try {
    const value = { ...DEFAULT_SETTINGS, ...(req.body || {}) };
    delete value.voices;
    delete value.supabaseConfigured;
    await getCollection("audio_settings").updateOne(
      { key: "default" }, { $set: { key: "default", value, updatedAt: new Date() } }, { upsert: true }
    );
    sendSuccess(res, value, "Đã lưu cài đặt giọng đọc.");
  } catch (e) { fail(res, e, "lưu cài đặt"); }
});

router.get("/:id", async (req, res) => {
  const novel = await getCollection("novels").findOne({ id: req.params.id });
  if (!novel) return sendError(res, "Không tìm thấy truyện.", 404);
  const chapters = await getCollection("chapters").find({ novelId: novel.id }).sort({ index: 1 }).toArray();
  const audios = await getCollection("audio_files").find({ novelId: novel.id }).toArray();
  const audioByChapter = {};
  for (const a of audios) audioByChapter[a.chapterId] = true;
  sendSuccess(res, {
    ...novel,
    chapters: chapters.map((c) => ({ id: c.id, index: c.index, title: c.title, status: c.status, hasAudio: Boolean(audioByChapter[c.id]) })),
  });
});

async function deleteNovelById(novelId) {
  const exists = await getCollection("novels").findOne({ id: novelId });
  if (!exists) throw new Error("Không tìm thấy truyện.");
  const audios = await getCollection("audio_files").find({ novelId }).toArray();
  for (const a of audios) { try { await removeByUrl(a.url); } catch { /* file có thể đã xoá tay */ } }
  await getCollection("audio_files").deleteMany({ novelId });
  await getCollection("chapter_pages").deleteMany({ novelId });
  await getCollection("chapters").deleteMany({ novelId });
  await getCollection("reading_progress").deleteMany({ novelId });
  await getCollection("novels").deleteOne({ id: novelId });
}

router.delete("/bulk", async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, deleteNovelById);
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/:id", async (req, res) => {
  try {
    const novelId = req.params.id;
    const audios = await getCollection("audio_files").find({ novelId }).toArray();
    for (const a of audios) { try { await removeByUrl(a.url); } catch { /* file có thể đã xoá tay */ } }
    await getCollection("audio_files").deleteMany({ novelId });
    await getCollection("chapter_pages").deleteMany({ novelId });
    await getCollection("chapters").deleteMany({ novelId });
    await getCollection("reading_progress").deleteMany({ novelId });
    await getCollection("novels").deleteOne({ id: novelId });
    sendSuccess(res, { ok: true }, "Đã xoá truyện khỏi thư viện.");
  } catch (e) { fail(res, e, "xoá truyện"); }
});

// ---------------- Nhập cả khoảng chương (vòng lặp tự chuyển trang) ----------------
//
// Admin dán URL chương bắt đầu + số chương cần chuyển → server chạy vòng
// lặp Ở NỀN: tải chương → bóc tách → lưu cache → đi tiếp theo link chương
// sau (hoặc danh sách mục lục nếu URL đầu là trang mục lục). Tiến độ ghi
// vào novel_jobs để frontend thăm dò. Giới hạn 200 chương/lượt; tiến trình
// chạy trong bộ nhớ của server — server ngủ/khởi động lại giữa chừng thì
// lượt chạy dừng, chạy lại sẽ nối tiếp (chương trùng URL được bỏ qua).

/** Suy danh sách URL chương bằng cách thay SỐ CUỐI trong đường dẫn URL
 *  (vd .../chuong/1 → .../chuong/2 ... .../chuong/100). Trả null nếu URL
 *  không chứa số nào trong đường dẫn. */
function buildNumberedUrls(startUrl, from, to) {
  let u;
  try { u = new URL(startUrl); } catch { return null; }
  const m = u.pathname.match(/^(.*?)(\d+)([^\d/]*)$/);
  if (!m) return null;
  const urls = [];
  for (let n = from; n <= to; n++) {
    const c = new URL(u.toString());
    c.pathname = m[1] + String(n) + m[3];
    c.search = "";
    c.hash = "";
    urls.push(c.toString());
  }
  return urls;
}

async function runRangeJob(jobId, novelId, plan) {
  const { startUrl, tocUrls } = plan;
  const total = plan.urls ? plan.urls.length : plan.total;
  const jobs = getCollection("novel_jobs");
  const chaptersCol = getCollection("chapters");
  const setJob = (patch) => jobs.updateOne({ id: jobId }, { $set: { ...patch, updatedAt: new Date() } });
  let done = 0;
  let failed = 0;
  try {
    let currentUrl = startUrl;
    for (let step = 0; step < total; step++) {
      const url = plan.urls ? plan.urls[step] : (tocUrls ? tocUrls[step] : currentUrl);
      if (!url) { await setJob({ status: "stopped", note: "Không còn link chương tiếp theo." }); break; }
      let ch = await chaptersCol.findOne({ novelId, url });
      if (!ch) {
        const idx = plan.urls ? (plan.indexBase + step) : await chaptersCol.countDocuments({ novelId });
        ch = { id: makeId(`ch${idx}`), novelId, index: idx, title: `Chương ${idx + 1}`, url, status: "pending" };
        await chaptersCol.insertOne(ch);
      }
      await setJob({ currentTitle: ch.title, currentUrl: url });
      try {
        const content = await loadChapterContent(ch);
        if (content.chapterTitle) {
          await chaptersCol.updateOne({ id: ch.id }, { $set: { title: content.chapterTitle } });
        }
        if (content.novelTitle) {
          const nv = await getCollection("novels").findOne({ id: novelId });
          if (nv && nv.title === "Truyện đang nhập...") {
            await getCollection("novels").updateOne({ id: novelId }, { $set: { title: content.novelTitle } });
          }
        }
        done += 1;
        currentUrl = content.nextChapterUrl || "";
      } catch (e) {
        failed += 1;
        await jobs.updateOne({ id: jobId }, { $push: { errors: { url, message: e?.message || String(e) } } });
        await setJob({ status: "stopped", note: "Dừng vì 1 chương tải lỗi (xem errors).", done, failed });
        break;
      }
      await setJob({ done, failed });
      await new Promise((r) => setTimeout(r, 300));
    }
    const totalChapters = await chaptersCol.countDocuments({ novelId });
    await getCollection("novels").updateOne({ id: novelId }, { $set: { chapterCount: totalChapters, updatedAt: new Date() } });
    const job = await jobs.findOne({ id: jobId });
    if (job && job.status === "running") await setJob({ status: "done", done, failed });
  } catch (e) {
    await setJob({ status: "error", note: e?.message || String(e), done, failed });
  }
}

router.post("/import-range", async (req, res) => {
  try {
    const { startUrl, count, fromNumber, toNumber, sourceId } = req.body || {};
    if (!startUrl) return sendError(res, "Thiếu URL chương bắt đầu.", 400);
    const url = String(startUrl).trim();
    // Che do theo KHOANG SO (uu tien): thay so cuoi URL tu fromNumber den
    // toNumber — dung mo hinh Nguyen yeu cau (dan .../chuong/1, nhap 1 -> 100).
    let urls = null;
    let indexBase = 0;
    let total;
    if (Number(fromNumber) && Number(toNumber)) {
      const from = Math.max(1, Number(fromNumber));
      const to = Number(toNumber);
      if (to < from) return sendError(res, "Số chương đến phải >= số chương bắt đầu.", 400);
      if (to - from + 1 > 200) return sendError(res, "Mỗi lượt chuyển tối đa 200 chương.", 400);
      urls = buildNumberedUrls(url, from, to);
      if (!urls) return sendError(res, "URL không có số trong đường dẫn để suy ra các chương (cần dạng .../chuong/1).", 400);
      total = urls.length;
      indexBase = from - 1;
    } else {
      total = Math.min(Math.max(1, Number(count) || 0), 200);
      if (!Number(count)) return sendError(res, "Hãy nhập số chương cần chuyển, hoặc khoảng Từ chương → Đến chương.", 400);
    }
    // Phân loại URL đầu (best effort): mục lục → có sẵn danh sách chương;
    // trang chương → lấy tên truyện từ breadcrumb. Lỗi tải ở bước này không
    // chặn — vòng lặp nền sẽ thử lại và ghi lỗi vào job.
    let tocUrls = null;
    let firstTitle = "";
    let coverUrl = "";
    try {
      const { html, finalUrl } = await fetchHtml(url);
      const toc = extractTocPage(html, finalUrl);
      const chap = extractChapterPage(html, finalUrl);
      if (toc.chapters.length >= 2 && chap.paragraphs.length < 5) {
        tocUrls = toc.chapters.map((c) => c.url);
        firstTitle = toc.title || "";
        coverUrl = toc.coverUrl || "";
      } else {
        firstTitle = chap.novelTitle || toc.title || "";
      }
    } catch { /* bỏ qua — job nền sẽ báo lỗi cụ thể */ }
    // Nối tiếp truyện đã có (trùng URL nguồn hoặc trùng chương đầu) — không tạo trùng.
    let novel = await getCollection("novels").findOne({ sourceUrl: url });
    if (!novel) {
      const ch0 = await getCollection("chapters").findOne({ url });
      if (ch0) novel = await getCollection("novels").findOne({ id: ch0.novelId });
    }
    if (!novel) {
      const now = new Date();
      novel = {
        id: makeId("novel"), title: firstTitle || "Truyện đang nhập...", sourceUrl: url,
        sourceId: sourceId || "", coverUrl, chapterCount: 0, createdAt: now, updatedAt: now,
      };
      await getCollection("novels").insertOne(novel);
    }
    const job = {
      id: makeId("job"), novelId: novel.id, total, done: 0, failed: 0, status: "running",
      currentTitle: "", currentUrl: url, errors: [], createdAt: new Date(), updatedAt: new Date(),
    };
    await getCollection("novel_jobs").insertOne(job);
    setImmediate(() => { runRangeJob(job.id, novel.id, { urls, indexBase, startUrl: url, total, tocUrls }).catch(() => {}); });
    sendCreated(res, { jobId: job.id, novelId: novel.id, title: novel.title, total }, "Đang chuyển các chương ở nền.");
  } catch (e) { fail(res, e, "nhập khoảng chương"); }
});

router.get("/jobs/:id", async (req, res) => {
  const job = await getCollection("novel_jobs").findOne({ id: req.params.id });
  if (!job) return sendError(res, "Không tìm thấy lượt chạy.", 404);
  sendSuccess(res, job);
});

// ---------------- Đọc chương ----------------

router.get("/chapters/:chapterId/content", async (req, res) => {
  try {
    const ch = await getChapterOr404(res, req.params.chapterId);
    if (!ch) return;
    const content = await loadChapterContent(ch, req.query.fresh === "1");
    const pages = buildPages(content.paragraphs);
    const page = Math.min(Math.max(1, Number(req.query.page) || 1), pages.length);
    const siblings = await getCollection("chapters")
      .find({ novelId: ch.novelId, index: { $in: [ch.index - 1, ch.index + 1] } }).toArray();
    const novel = await getCollection("novels").findOne({ id: ch.novelId });
    sendSuccess(res, {
      novelId: ch.novelId,
      novelTitle: novel?.title || "",
      chapterId: ch.id,
      chapterIndex: ch.index,
      chapterTitle: content.chapterTitle || ch.title,
      page,
      totalPages: pages.length,
      paragraphs: pages[page - 1],
      prevChapterId: siblings.find((s) => s.index === ch.index - 1)?.id || null,
      nextChapterId: siblings.find((s) => s.index === ch.index + 1)?.id || null,
    });
  } catch (e) { fail(res, e, "đọc chương"); }
});

// ---------------- Tiến độ đọc ----------------

router.get("/progress/all", async (req, res) => {
  const items = await getCollection("reading_progress")
    .find({ userId: userKey(req) }).sort({ updatedAt: -1 }).toArray();
  const out = [];
  for (const p of items) {
    const novel = await getCollection("novels").findOne({ id: p.novelId });
    const ch = await getCollection("chapters").findOne({ id: p.chapterId });
    out.push({ ...p, novelTitle: novel?.title || "(đã xoá)", chapterTitle: ch?.title || "" });
  }
  sendSuccess(res, out);
});

router.put("/progress", async (req, res) => {
  try {
    const { novelId, chapterId, page, paragraphIndex, audioPositionSec } = req.body || {};
    if (!novelId || !chapterId) return sendError(res, "Thiếu novelId/chapterId.", 400);
    const doc = {
      userId: userKey(req), novelId, chapterId,
      page: Number(page) || 1,
      paragraphIndex: Number(paragraphIndex) || 0,
      audioPositionSec: Number(audioPositionSec) || 0,
      updatedAt: new Date(),
    };
    await getCollection("reading_progress").updateOne(
      { userId: doc.userId, novelId }, { $set: doc }, { upsert: true }
    );
    sendSuccess(res, doc, "Đã lưu tiến độ.");
  } catch (e) { fail(res, e, "lưu tiến độ"); }
});

// ---------------- Audio (AI Audio Studio + Thư viện audio) ----------------

router.get("/audio/list", async (req, res) => {
  const filter = req.query.novelId ? { novelId: String(req.query.novelId) } : {};
  const items = await getCollection("audio_files").find(filter).sort({ createdAt: -1 }).toArray();
  sendSuccess(res, items);
});

router.post("/audio/preview", async (req, res) => {
  try {
    const { text, voiceId, rate, pitch } = req.body || {};
    const out = await synthesizePreview(text, { voiceId, rate, pitch });
    sendSuccess(res, out);
  } catch (e) { fail(res, e, "nghe thử giọng"); }
});

router.post("/audio/generate", async (req, res) => {
  try {
    if (!isSupabaseConfigured()) {
      return sendError(res, "Server chưa cấu hình Supabase Storage để lưu file MP3.", 503);
    }
    const { chapterId, chapterIds, scope = "chapter", page = 1, voiceId, rate = 1, pitch = 0, force = false } = req.body || {};
    const ids = Array.isArray(chapterIds) && chapterIds.length ? chapterIds : (chapterId ? [chapterId] : []);
    if (!ids.length) return sendError(res, "Chưa chọn chương để tạo audio.", 400);
    const voice = resolveVoice(voiceId);
    const created = [];
    for (const id of ids.slice(0, 10)) {
      const ch = await getCollection("chapters").findOne({ id });
      if (!ch) continue;
      const existing = await getCollection("audio_files").findOne({
        chapterId: id, scope, page: scope === "page" ? Number(page) : 0, voiceId: voice.id,
      });
      if (existing && !force) { created.push(existing); continue; }
      const content = await loadChapterContent(ch);
      const pages = buildPages(content.paragraphs);
      const usePages = scope === "page" ? [pages[Math.min(Math.max(1, Number(page)), pages.length) - 1]] : pages;
      const text = usePages.flat().join("\n").slice(0, MAX_AUDIO_TEXT_CHARS);
      const { buffer, providerUsed, voiceUsed } = await synthesizeLong(text, { voiceId, rate, pitch });
      const novel = await getCollection("novels").findOne({ id: ch.novelId });
      const base = `audiobooks/${slugify(novel?.title || "truyen")}/chapter-${String(ch.index + 1).padStart(3, "0")}${scope === "page" ? `-p${Number(page)}` : ""}.mp3`;
      const url = await saveAudioToSupabase(buffer, base);
      const doc = {
        id: existing?.id || makeId("aud"),
        novelId: ch.novelId,
        chapterId: id,
        novelTitle: novel?.title || "",
        chapterTitle: content.chapterTitle || ch.title,
        chapterIndex: ch.index,
        scope,
        page: scope === "page" ? Number(page) : 0,
        voiceId: voiceUsed,
        provider: providerUsed,
        url,
        durationSec: estimateDurationSec(buffer, providerUsed),
        sizeBytes: buffer.length,
        createdAt: existing?.createdAt || new Date(),
        updatedAt: new Date(),
      };
      await getCollection("audio_files").updateOne({ id: doc.id }, { $set: doc }, { upsert: true });
      created.push(doc);
    }
    sendCreated(res, created, `Đã tạo ${created.length} file audio.`);
  } catch (e) { fail(res, e, "tạo audio"); }
});

router.delete("/audio/bulk", async (req, res) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, async (id) => {
    const doc = await getCollection("audio_files").findOne({ id });
    if (!doc) throw new Error("Không tìm thấy file audio.");
    try { await removeByUrl(doc.url); } catch { /* bỏ qua nếu file đã mất */ }
    await getCollection("audio_files").deleteOne({ id: doc.id });
  });
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/audio/:id", async (req, res) => {
  try {
    const doc = await getCollection("audio_files").findOne({ id: req.params.id });
    if (doc) {
      try { await removeByUrl(doc.url); } catch { /* bỏ qua nếu file đã mất */ }
      await getCollection("audio_files").deleteOne({ id: doc.id });
    }
    sendSuccess(res, { ok: true }, "Đã xoá file audio.");
  } catch (e) { fail(res, e, "xoá audio"); }
});

export default router;

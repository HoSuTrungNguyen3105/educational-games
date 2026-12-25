import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { setupService } from '../services/setupService.js';
import { API_BASE, systemService } from '../services/api.js';

// Gốc API (bỏ hậu tố /api) — dùng để ghép URL file HTML do server lưu trên đĩa.
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, "");
// Bản production: ưu tiên VITE_SOCKET_URL (đúng quy ước socket.js — biến này
// trỏ tới server API đã deploy). Bản dev (API trỏ localhost): file /uploads
// nằm trên máy dev nên phải theo API_BASE, không theo VITE_SOCKET_URL.
const SOCKET_ORIGIN = (import.meta.env.VITE_SOCKET_URL || "").replace(/\/+$/, "");
const FILE_ORIGIN = /localhost|127\.0\.0\.1/.test(API_ORIGIN)
  ? API_ORIGIN
  : SOCKET_ORIGIN || API_ORIGIN;

const FALLBACK_TEMPLATE = { ring: "#F4B942", thumbnail: "", htmlUrl: "" };

export function useSubjects(refreshKey) {
  const [subjects, setSubjects] = useState([]);
  useEffect(() => {
    let active = true;
    setupService.listSubjects().then((list) => {
      if (!active) return;
      const names = Array.isArray(list) ? list.map(s => typeof s === "string" ? s : s.name) : [];
      setSubjects(names);
    });
    return () => { active = false; };
  }, [refreshKey]);
  return subjects;
}

// Như useSubjects nhưng giữ cả id: [{ id, name }] — dùng ở nơi cần nối môn
// học bằng subjectId (vd form tạo/sửa game). Item dạng chuỗi cũ → id = name.
export function useSubjectOptions(refreshKey) {
  const [options, setOptions] = useState([]);
  useEffect(() => {
    let active = true;
    setupService.listSubjects().then((list) => {
      if (!active) return;
      const opts = Array.isArray(list)
        ? list.map(s => (typeof s === "string" ? { id: s, name: s } : { id: s._id ?? s.id ?? s.name, name: s.name }))
        : [];
      setOptions(opts);
    });
    return () => { active = false; };
  }, [refreshKey]);
  return options;
}

export function useCategories(refreshKey) {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    let active = true;
    setupService.listCategories().then((list) => { if (active) setCategories(list); });
    return () => { active = false; };
  }, [refreshKey]);
  return categories;
}

/* Cache template dùng chung toàn app: trang chủ seed từ API gộp /api/home
 * (seedTemplates) nên các trang sau (Danh mục, vào game) khỏi gọi lại
 * /templates. Chỉ nạp mạng khi cache trống, khi nơi gọi truyền refreshKey
 * (trang quản trị cần bản mới), hoặc fetchTemplates() được gọi tường minh
 * (trang chủ dự phòng khi /api/home lỗi). */
let templatesCache = null;
let templatesInflight = null;
const templatesListeners = new Set();

export function seedTemplates(list) {
  if (!Array.isArray(list)) return;
  templatesCache = list;
  templatesListeners.forEach((fn) => fn(list));
}

export function fetchTemplates() {
  if (!templatesInflight) {
    templatesInflight = setupService.listTemplates()
      .then((list) => { seedTemplates(Array.isArray(list) ? list : []); return templatesCache; })
      .finally(() => { templatesInflight = null; });
  }
  return templatesInflight;
}

export function useTemplates(refreshKey, opts = {}) {
  const [templates, setTemplates] = useState(() => templatesCache || []);
  useEffect(() => {
    templatesListeners.add(setTemplates);
    if (templatesCache) setTemplates(templatesCache);
    // defer: trang chủ chờ seed từ /api/home, không tự gọi /templates.
    if (!opts.defer && (refreshKey !== undefined || !templatesCache)) {
      fetchTemplates().catch(() => {});
    }
    return () => { templatesListeners.delete(setTemplates); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);
  return templates;
}

export function useTemplate(game, refreshKey) {
  const templates = useTemplates(refreshKey);
  if (!game) return FALLBACK_TEMPLATE;
  if (game.templateId) {
    const tid = typeof game.templateId === "string" ? game.templateId : game.templateId?.$oid || game.templateId;
    return templates.find((t) => t._id === tid) || FALLBACK_TEMPLATE;
  }
  return templates.find((t) => t.slug === game.template || t.id === game.template) || FALLBACK_TEMPLATE;
}

/* ── HTML game: file trên Supabase Storage (link) hoặc HTML thô (dữ liệu cũ) ──
   `templates.htmlUrl` có 3 dạng:
     • URL tuyệt đối          → https://… (Supabase/R2/Firebase)
     • /uploads/html/x.html   → file dự phòng trên đĩa backend (gốc = API)
     • HTML thô               → bản ghi cũ chưa migration — dùng luôn
   Hàm này chuẩn hoá về HTML thô để mọi nơi chỉ cần 1 kiểu dữ liệu.          */

const htmlCache = new Map();   // url|key -> Promise<string>

/**
 * `htmlUrl` có 3 dạng:
 *   1. HTML thô            → "<!DOCTYPE html>..."  (template cũ chưa migration)
 *   2. URL tuyệt đối       → "https://…supabase.co/storage/v1/object/public/…"
 *   3. Đường dẫn cùng-origin → "/games/hocmachoi-bridge.html" (file tĩnh do
 *                             chính Vite/Render phục vụ — không cần Supabase)
 * Dạng 3 chỉ nhận đường dẫn bắt đầu bằng "/" và kết thúc bằng .html/.htm
 * nên không bao giờ nhầm với HTML thô.
 */
export function isHtmlUrl(value) {
  const v = String(value || "").trim();
  if (/^https?:\/\//i.test(v)) return true;
  return /^\/[\w\-./%]*\.html?$/i.test(v);
}

/** Ghép URL tuyệt đối: file /uploads/… nằm ở gốc API, còn lại giữ nguyên. */
export function resolveHtmlUrl(raw) {
  const v = String(raw || "").trim();
  if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith("/uploads/")) return `${FILE_ORIGIN}${v}`;
  return v; // đường dẫn tĩnh cùng-origin kiểu cũ (/games/…html)
}

/** Lấy HTML thô của 1 template. Trả "" nếu không có. */
export async function loadTemplateHtml(tpl, cacheKey) {
  const raw = String(tpl?.htmlUrl || "").trim();
  if (!raw) return "";
  if (!isHtmlUrl(raw)) return raw;               // HTML thô (template cũ)

  const url = resolveHtmlUrl(raw);
  const key = cacheKey || url;
  if (htmlCache.has(key)) return htmlCache.get(key);
  const p = fetch(url, { headers: { Accept: "text/html" } })
    .then((res) => (res.ok ? res.text() : ""))
    .catch(() => "");
  htmlCache.set(key, p);
  return p;
}

export function clearTemplateHtmlCache(key) {
  if (key) htmlCache.delete(key);
  else htmlCache.clear();
}

/**
 * Hook lấy HTML thô của template.
 * @returns {{ html: string, loading: boolean, error: boolean }}
 */
export function useTemplateHtml(tpl) {
  const raw = String(tpl?.htmlUrl || "").trim();
  const [html, setHtml] = useState(() => (raw && !isHtmlUrl(raw) ? raw : ""));
  const [loading, setLoading] = useState(() => Boolean(raw) && isHtmlUrl(raw));
  const [error, setError] = useState(false);

  useEffect(() => {
    const value = String(tpl?.htmlUrl || "").trim();
    if (!value) { setHtml(""); setLoading(false); setError(false); return; }
    if (!isHtmlUrl(value)) { setHtml(value); setLoading(false); setError(false); return; }

    let active = true;
    setLoading(true); setError(false);
    loadTemplateHtml(tpl).then((text) => {
      if (!active) return;
      setHtml(text || "");
      setError(!text);
      setLoading(false);
    });
    return () => { active = false; };
  }, [raw, tpl?._id]);

  return { html, loading, error };
}

export function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  // Server snapshot = false (SSR không có matchMedia); client hydrate rồi cập nhật.
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/**
 * useBulkSelection — chọn nhiều mục để xoá hàng loạt, DÙNG CHUNG cho các
 * trang quản lý dashboard (Người dùng, Trò chơi, Template, Câu hỏi, Nhiệm vụ,
 * Ticket, Bài tập…). Id là chuỗi bất kỳ (trang Câu hỏi dùng khoá ghép
 * "gameId::questionId").
 *
 * const sel = useBulkSelection();
 *   sel.isSelected(id) / sel.toggle(id) / sel.toggleAll(idsCủaTrang)
 *   sel.selected (mảng id) / sel.count / sel.clear() / sel.allSelected(ids)
 */
export function useBulkSelection() {
  const [selectedSet, setSelectedSet] = useState(() => new Set());
  const toggle = useCallback((id) => {
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);
  const toggleAll = useCallback((ids) => {
    const list = [...(ids || [])];
    if (list.length === 0) return;
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (list.every((id) => prev.has(id))) list.forEach((id) => next.delete(id));
      else list.forEach((id) => next.add(id));
      return next;
    });
  }, []);
  const clear = useCallback(() => setSelectedSet(new Set()), []);
  const isSelected = useCallback((id) => selectedSet.has(id), [selectedSet]);
  const allSelected = useCallback(
    (ids) => (ids || []).length > 0 && ids.every((id) => selectedSet.has(id)),
    [selectedSet]
  );
  return {
    selected: useMemo(() => [...selectedSet], [selectedSet]),
    count: selectedSet.size,
    toggle, toggleAll, clear, isSelected, allSelected,
  };
}

/**
 * bulkInChunks — tên giữ để không sửa mọi caller, nhưng nay gửi ĐÚNG MỘT
 * request { ids: [...] } cho toàn bộ danh sách (server nhận tối đa 5000 id),
 * không chia lô/gửi nhiều lần nữa.
 */
export async function bulkInChunks(ids, bulkFn) {
  const list = [...new Set(ids || [])];
  if (!list.length) return { deleted: [], deactivated: [], failed: [], updated: [] };
  const r = await bulkFn(list);
  return {
    deleted: Array.isArray(r?.deleted) ? r.deleted : [],
    deactivated: Array.isArray(r?.deactivated) ? r.deactivated : [],
    failed: Array.isArray(r?.failed) ? r.failed : [],
    updated: Array.isArray(r?.updated) ? r.updated : [],
  };
}

/**
 * useDirtySnapshot — theo dõi "có thay đổi chưa lưu" cho trang cấu hình
 * (Chương trình học, Vườn Thủ Hộ).
 *
 * Gốc lỗi cũ: baseline khởi tạo "" khi máy chủ chưa có bản lưu, nên vừa mở
 * trang đã báo "chưa lưu" dù chưa sửa gì. Hook này tách hai khái niệm:
 *  · baseline = ảnh chụp bản VỪA NẠP (kể cả bản mặc định) → dirty chỉ bật
 *    khi người dùng sửa khác bản đã nạp, sửa rồi hoàn nguyên thì tắt.
 *  · hasSaved = máy chủ đã có bản lưu chưa (trang tự giữ cờ này) → nút Lưu
 *    vẫn bấm được để lưu bản mặc định lần đầu mà không cần báo dirty giả.
 *
 * const snap = useDirtySnapshot();
 *   snap.markLoaded(value)  // sau khi nạp xong / lưu xong
 *   snap.isDirty(value)     // value hiện tại có khác bản đã nạp không
 *   snap.baseline           // chuỗi JSON bản đã nạp ("" = chưa nạp)
 * `serialize` tuỳ chọn cho trang cần dạng xuất chuẩn (vd vthOut của Vườn
 * Thủ Hộ) để so sánh đúng dạng sẽ ghi lên máy chủ.
 */
export function useDirtySnapshot(serialize = (v) => JSON.stringify(v)) {
  const [baseline, setBaseline] = useState("");
  const serializeRef = useRef(serialize);
  useEffect(() => { serializeRef.current = serialize; }, [serialize]);
  const markLoaded = useCallback((value) => {
    setBaseline(value == null ? "" : serializeRef.current(value));
  }, []);
  const isDirty = useCallback((value) => {
    if (value == null || baseline === "") return false;
    return serializeRef.current(value) !== baseline;
  }, [baseline]);
  return { baseline, markLoaded, isDirty };
}

/* ── Chế độ Sáng/Tối ──────────────────────────────────────────────────────
   Một store module-level duy nhất cho cả app (client + dashboard): trạng
   thái giữ ở đây, đồng bộ qua useSyncExternalStore nên mọi ThemeToggle /
   trang Cài đặt đều thấy cùng một giá trị. Lưu localStorage
   "eduplay-theme"; script trong <head> của index.html đọc khoá này và set
   dataset.theme TRƯỚC khi React chạy để không nháy sáng. Mặc định "light"
   — cố ý KHÔNG theo prefers-color-scheme để giao diện không tự đổi ngoài
   ý muốn của người dùng. */
const THEME_KEY = "eduplay-theme";
const themeListeners = new Set();

function readInitialTheme() {
  try {
    if (document.documentElement.dataset.theme === "dark") return "dark";
    if (window.localStorage.getItem(THEME_KEY) === "dark") return "dark";
  } catch { /* localStorage bị chặn — mặc định sáng */ }
  return "light";
}

let themeState = readInitialTheme();

function emitTheme() { themeListeners.forEach((fn) => fn()); }

function applyTheme(t) {
  themeState = t;
  try {
    if (t === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    window.localStorage.setItem(THEME_KEY, t);
  } catch { /* bỏ qua nếu storage bị chặn */ }
  emitTheme();
}

/** Đổi theme từ tab khác (event storage) → tab này theo ngay. */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== THEME_KEY) return;
    const t = e.newValue === "dark" ? "dark" : "light";
    if (t === themeState) return;
    themeState = t;
    try {
      if (t === "dark") document.documentElement.dataset.theme = "dark";
      else delete document.documentElement.dataset.theme;
    } catch { /* bỏ qua */ }
    emitTheme();
  });
}

export function useTheme() {
  const theme = useSyncExternalStore(
    useCallback((onChange) => {
      themeListeners.add(onChange);
      return () => themeListeners.delete(onChange);
    }, []),
    useCallback(() => themeState, []),
    useCallback(() => themeState, []),
  );
  const setTheme = useCallback((t) => applyTheme(t === "dark" ? "dark" : "light"), []);
  const toggle = useCallback(() => applyTheme(themeState === "dark" ? "light" : "dark"), []);
  return { theme, toggle, setTheme };
}

/* ── Màu tuỳ chỉnh của khu quản trị (Cài đặt → Giao diện) ────────────────
   Màu header/sidebar/body do ADMIN đặt ở system_config (nhóm appearance),
   áp cho MỌI tài khoản vào dashboard. Nạp MỘT LẦN cho cả phiên (cache
   module-level); lỗi/thiếu quyền → {} (TeacherLayout dùng màu mặc định). */
let adminAppearanceCache = null;
let adminAppearancePromise = null;
const adminAppearanceListeners = new Set();

/** Trang Cài đặt lưu màu xong gọi hàm này để khu quản trị đổi màu NGAY,
 *  không phải chờ tải lại trang (cache nạp một lần cho cả phiên). */
export function setAdminAppearance(appearance) {
  adminAppearanceCache = appearance || {};
  adminAppearancePromise = Promise.resolve(adminAppearanceCache);
  for (const fn of adminAppearanceListeners) fn(adminAppearanceCache);
}

export function useAdminAppearance() {
  const [appearance, setAppearance] = useState(() => adminAppearanceCache || {});
  useEffect(() => {
    let active = true;
    if (!adminAppearancePromise) {
      adminAppearancePromise = systemService.getConfig()
        .then((cfg) => { adminAppearanceCache = cfg?.appearance || {}; return adminAppearanceCache; })
        .catch(() => ({}));
    }
    adminAppearancePromise.then((a) => { if (active) setAppearance(a || {}); });
    const onChange = (a) => { if (active) setAppearance(a || {}); };
    adminAppearanceListeners.add(onChange);
    return () => { active = false; adminAppearanceListeners.delete(onChange); };
  }, []);
  return appearance;
}

export function useToast() {
  const [items, setItems] = useState([]);
  const itemsRef = useRef([]);
  useEffect(() => { itemsRef.current = items; }, [items]);
  const show = useCallback((message, type = "info", options = {}) => {
    const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, message, type, ...options };
    setItems((prev) => {
      const next = [...prev, item].slice(-3);
      for (const dropped of prev.slice(0, Math.max(0, prev.length + 1 - 3))) {
        window.clearTimeout(dropped._timer);
      }
      return next;
    });
    item._timer = window.setTimeout(() => {
      setItems((prev) => prev.filter((toast) => toast.id !== item.id));
    }, 2600);
  }, []);
  useEffect(() => () => {
    for (const item of itemsRef.current) window.clearTimeout(item._timer);
  }, []);
  const latest = items[items.length - 1] || null;
  return [latest ? { ...latest, items } : null, show];
}
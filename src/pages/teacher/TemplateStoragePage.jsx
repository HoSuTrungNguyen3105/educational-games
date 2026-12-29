import { useCallback, useEffect, useMemo, useState } from "react";
import { enumLabel, PUBLISH_STATUS_LABEL } from "../../lib/formatVi.js";
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Database, ExternalLink, FileCode2,
  Image as ImageIcon, Link2, Lock, RefreshCw, Trash2,
} from "lucide-react";
import { templateService } from "../../services/api.js";
import { Loader, EmptyState, Button, Input, Select, ConfirmModal } from "../../components/ui";

// Trang "Kho template": xem toàn bộ nơi lưu trữ của template — ảnh thumbnail
// (Supabase hay Cloudinary) và file HTML game (Supabase Storage) — gom từ
// chính dữ liệu API /templates. Ảnh/link nào hỏng sẽ được đánh dấu đỏ để
// admin biết mà sửa, thay vì phải đoán template nào đang trỏ đi đâu.

// Không hard-code địa chỉ/project nội bộ của kho lưu trữ vào frontend.

const isFileUrl = (url) => /^file:\/\//i.test(String(url || "").trim());
const isBlank = (url) => !String(url || "").trim();

function hostOf(url) {
  if (isBlank(url)) return "empty";
  if (isFileUrl(url)) return "file";
  if (/\.supabase\.co(?:\/|$)/i.test(url)) return "supabase";
  if (url.includes("cloudinary.com")) return "cloudinary";
  return "other";
}

// Phân loại "Cần dọn": file:// (đường dẫn máy cá nhân, trình duyệt không
// mở được), thiếu file HTML, thiếu thumbnail. Chỉ đánh dấu/lọc/ẩn khỏi
// nhóm dùng được — KHÔNG tự xoá hay sửa dữ liệu.
const ISSUE_LABEL = {
  file: "Link file://",
  "missing-html": "Thiếu HTML",
  "missing-thumb": "Thiếu thumbnail",
  "broken-thumb": "Ảnh không tải được",
  "broken-html": "HTML không mở được",
  duplicate: "Bản trùng",
};

const hasBuiltInHtml = (tpl) => /^(coop|learning)\/[^/]+\.html$/i.test(String(tpl?.fileName || "").trim());

function issuesOf(tpl, brokenThumbs, htmlStatus) {
  const issues = [];
  if (isFileUrl(tpl.thumbnail) || isFileUrl(tpl.htmlUrl)) issues.push("file");
  // Mẫu đóng gói sẵn (coop/learning) trống htmlUrl theo thiết kế — không
  // phải thiếu HTML. duplicateOf do API gắn: chỉ bản thừa mới vào Cần dọn,
  // bản đại diện vẫn ở nhóm Dùng được (picker dedupe cùng quy tắc).
  if (tpl.duplicateOf) issues.push("duplicate");
  if (isBlank(tpl.htmlUrl) && !hasBuiltInHtml(tpl)) issues.push("missing-html");
  if (isBlank(tpl.thumbnail)) issues.push("missing-thumb");
  else if (!isFileUrl(tpl.thumbnail) && brokenThumbs?.has(tpl._id)) issues.push("broken-thumb");
  if (htmlStatus?.[tpl._id] === "bad") issues.push("broken-html");
  return issues;
}

function IssueBadges({ issues }) {
  if (!issues.length) return null;
  return (
    <span className="template-storage__issue-badges">
      {issues.map((issue) => (
        <span key={issue} className="template-storage__issue-badge">
          <AlertTriangle className="template-storage__issue-icon" /> {ISSUE_LABEL[issue]}
        </span>
      ))}
    </span>
  );
}

const HOST_LABEL = {
  supabase: "Supabase",
  cloudinary: "Cloudinary",
  other: "Nơi khác",
  empty: "Chưa có",
  file: "file:// (đã khoá)",
};

function ThumbCard({ tpl, issues = [], onBroken }) {
  const thumbLocked = isFileUrl(tpl.thumbnail);
  return (
    <div className={`template-storage__panel admin-flat-shadow admin-bg-surface ${issues.length ? "template-storage__panel--2" : "template-storage__panel--3"}`}>
      {tpl.thumbnail && !thumbLocked ? (
        <img loading="lazy"
          src={tpl.thumbnail}
          alt={tpl.name}
          className="template-storage__image admin-bg-surface"
          onError={() => onBroken(tpl._id)}
        />
      ) : (
        <div className="template-storage__layout admin-flex-row admin-bg-surface">
          <ImageIcon className="template-storage__image-icon" />
        </div>
      )}
      <div className="template-storage__block">
        <div className="template-storage__text" title={tpl.name}>{tpl.name}</div>
        <IssueBadges issues={issues} />
        {thumbLocked ? (
          <span className="template-storage__locked-link">
            <Lock className="template-storage__issue-icon" /> Đã khoá mở file:// (đường dẫn nội bộ đã ẩn)
          </span>
        ) : tpl.thumbnail ? (
          <a
            href={tpl.thumbnail}
            target="_blank"
            rel="noreferrer"
            className="template-storage__link"
            title={tpl.thumbnail}
          >
            {tpl.thumbnail}
          </a>
        ) : (
          <span className="template-storage__locked-link">(chưa có thumbnail)</span>
        )}
      </div>
    </div>
  );
}

export default function TemplateStoragePage({ showToast, embedded = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [brokenThumbs, setBrokenThumbs] = useState(() => new Set());
  const [htmlStatus, setHtmlStatus] = useState({}); // id -> "ok" | "bad" | "unknown"
  const [checkingHtml, setCheckingHtml] = useState(false);
  // Mặc định chỉ hiện mẫu DÙNG ĐƯỢC; mẫu Cần dọn ẩn khỏi nhóm này và
  // thu gọn (bấm mới mở) khi xem Tất cả. Lọc riêng: usable|cleanup|all.
  const [view, setView] = useState("usable");
  const [issueFilter, setIssueFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [confirmCleanup, setConfirmCleanup] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setBrokenThumbs(new Set());
    setHtmlStatus({});
    try {
      const res = await templateService.list();
      const list = Array.isArray(res) ? res : res?.data || [];
      setItems(list);
    } catch (e) {
      setLoadError(e?.message || "Không tải được danh sách template");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const issuesById = useMemo(() => {
    const map = new Map();
    for (const t of items) map.set(t._id, issuesOf(t, brokenThumbs, htmlStatus));
    return map;
  }, [items, brokenThumbs, htmlStatus]);

  const cleanupItems = useMemo(
    () => items.filter((t) => (issuesById.get(t._id) || []).length > 0),
    [items, issuesById],
  );
  const usableItems = useMemo(
    () => items.filter((t) => (issuesById.get(t._id) || []).length === 0),
    [items, issuesById],
  );
  const issueCounts = useMemo(() => {
    const counts = { file: 0, "missing-html": 0, "missing-thumb": 0, duplicate: 0 };
    for (const issues of issuesById.values()) {
      for (const issue of issues) if (issue in counts) counts[issue] += 1;
    }
    return counts;
  }, [issuesById]);

  const visibleItems = useMemo(() => {
    let list = view === "cleanup" ? cleanupItems
      : view === "all" ? (cleanupOpen ? items : usableItems)
      : usableItems;
    if (issueFilter !== "all") {
      list = list.filter((t) => (issuesById.get(t._id) || []).includes(issueFilter));
    }
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((t) => String(t.name || "").toLowerCase().includes(q));
    return list;
  }, [view, cleanupOpen, items, usableItems, cleanupItems, issueFilter, issuesById, query]);

  const groups = useMemo(() => {
    const g = { supabase: [], cloudinary: [], other: [] };
    for (const t of visibleItems) {
      const h = hostOf(t.thumbnail);
      if (h === "supabase") g.supabase.push(t);
      else if (h === "cloudinary") g.cloudinary.push(t);
      else g.other.push(t);
    }
    return g;
  }, [visibleItems]);

  const deletableDuplicates = useMemo(() => items.filter((t) => t.duplicateOf && !(t.gamesCount > 0)), [items]);
  const keptDuplicates = useMemo(() => items.filter((t) => t.duplicateOf && t.gamesCount > 0), [items]);
  const doCleanupDuplicates = async () => {
    setCleaning(true);
    try {
      const r = await templateService.cleanupDuplicates();
      showToast?.(`Đã xóa ${r.deleted?.length || 0} bản trùng${r.skipped?.length ? `; giữ ${r.skipped.length} bản đang có game` : ""}${r.failed?.length ? `; ${r.failed.length} bản lỗi` : ""}`, r.failed?.length ? "error" : "success");
      setConfirmCleanup(false);
      await load();
    } catch (e) { showToast?.(e.message || "Không dọn được bản trùng", "error"); }
    finally { setCleaning(false); }
  };

  const htmlCount = useMemo(() => items.filter((t) => hostOf(t.htmlUrl) === "supabase").length, [items]);
  const htmlBadCount = useMemo(() => Object.values(htmlStatus).filter((s) => s === "bad").length, [htmlStatus]);

  const markBrokenThumb = useCallback((id) => {
    setBrokenThumbs((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const checkHtmlLinks = async () => {
    setCheckingHtml(true);
    const results = {};
    // file:// bị khoá mở/kiểm tra (đường dẫn máy cá nhân); thiếu HTML
    // đã thuộc nhóm Cần dọn, không gọi fetch.
    for (const t of items) if (isFileUrl(t.htmlUrl)) results[t._id] = "locked";
    const queue = items.filter((t) => t.htmlUrl && !isFileUrl(t.htmlUrl));
    let cursor = 0;
    const worker = async () => {
      while (cursor < queue.length) {
        const tpl = queue[cursor++];
        try {
          const r = await fetch(tpl.htmlUrl, { method: "HEAD" });
          results[tpl._id] = r.ok ? "ok" : "bad";
        } catch {
          // Trình duyệt chặn đọc trực tiếp (CORS) không có nghĩa link chết —
          // chỉ đánh dấu "chưa xác minh", không báo hỏng oan.
          results[tpl._id] = "unknown";
        }
        setHtmlStatus({ ...results });
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    setCheckingHtml(false);
    const bad = Object.values(results).filter((s) => s === "bad").length;
    if (bad > 0) showToast?.(`Có ${bad} file HTML không mở được — xem dấu đỏ trong danh sách.`, "error");
    else showToast?.("Đã kiểm tra xong link HTML.", "success");
  };

  if (loading) return <Loader />;

  return (
    <div className="template-storage__block--2">
      <div className="template-storage__layout--3 admin-flex-row">
        <h1 className="template-storage__title admin-flex-row">
          <Database className="template-storage__database" /> {embedded ? "Kho lưu trữ & cần dọn" : "Kho mẫu & lưu trữ"}
        </h1>
        <span className="template-storage__text--2 admin-flex-grow" />
        <Button
          type="button"
          onClick={load}
          className="template-storage__button admin-bg-surface"
        >
          <RefreshCw className="template-storage__refresh-cw" /> Tải lại
        </Button>
      </div>
      <p className="template-storage__text--3">
        Toàn bộ nơi lưu trữ của mẫu trò chơi: ảnh thumbnail và file HTML game. Mẫu cũ lưu ảnh trên Supabase,
        mẫu mới lưu trên Cloudinary — trang này gom lại để kiểm tra, ảnh/link hỏng sẽ hiện dấu đỏ.
      </p>

      {loadError ? (
        <div className="template-storage__panel--4 admin-bg-surface admin-accent-surface">
          {loadError}
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có mẫu trò chơi nào" />
      ) : (
        <>
          <div className="template-storage__layout--4 admin-flex-row">
            <span className="template-storage__badge admin-flat-shadow admin-bg-surface admin-pill">Tổng mẫu: <b>{items.length}</b></span>
            <span className="template-storage__badge admin-flat-shadow admin-bg-surface admin-pill">Dùng được: <b>{usableItems.length}</b></span>
            <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Cần dọn: <b>{cleanupItems.length}</b></span>
            <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Link file://: <b>{issueCounts.file}</b></span>
            <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Thiếu HTML: <b>{issueCounts["missing-html"]}</b></span>
            <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Thiếu thumbnail: <b>{issueCounts["missing-thumb"]}</b></span>
            <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Bản trùng: <b>{issueCounts.duplicate}</b></span>
            <span className="template-storage__badge admin-flat-shadow admin-bg-surface admin-pill">File HTML trên Supabase: <b>{htmlCount}</b></span>
            {brokenThumbs.size > 0 && (
              <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Ảnh hỏng: {brokenThumbs.size}</span>
            )}
            {htmlBadCount > 0 && (
              <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">HTML hỏng: {htmlBadCount}</span>
            )}
          </div>

          {cleanupItems.length > 0 && (
            <div className="template-storage__cleanup-warning" role="alert">
              <AlertTriangle className="template-storage__cleanup-warning-icon" />
              <p>
                Có <b>{cleanupItems.length} mẫu cần dọn</b> (link file://, thiếu HTML hoặc thiếu thumbnail).
                Bản trùng không có game gắn có thể xoá ngay; bản đại diện và bản đang có game luôn được giữ.
                Mẫu thiếu file/link file:// vẫn cần admin sửa hoặc tải lại file.
              </p>
            </div>
          )}

          {deletableDuplicates.length > 0 && (
            <div className="template-storage__toolbar">
              <Button type="button" disabled={cleaning} onClick={() => setConfirmCleanup(true)} className="template-storage__button--2 admin-white-text admin-bg-surface">
                <Trash2 className="template-storage__link2" /> Xoá {deletableDuplicates.length} bản trùng không có game
              </Button>
              {keptDuplicates.length > 0 && <span>Giữ {keptDuplicates.length} bản trùng đang có game gắn.</span>}
            </div>
          )}

          <div className="template-storage__toolbar">
            <div className="template-storage__view-tabs" role="tablist" aria-label="Lọc mẫu theo tình trạng">
              {[
                ["usable", `Dùng được (${usableItems.length})`],
                ["cleanup", `Cần dọn (${cleanupItems.length})`],
                ["all", `Tất cả (${items.length})`],
              ].map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  onClick={() => { setView(value); if (value !== "all") setCleanupOpen(false); }}
                  className={`template-storage__view-tab${view === value ? " template-storage__view-tab--active" : ""}`}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Select
              variant="plain"
              eventChange
              value={issueFilter}
              onChange={(e) => {
                setIssueFilter(e.target.value);
                if (e.target.value !== "all") setView("cleanup");
              }}
              aria-label="Lọc theo vấn đề"
              className="template-storage__field"
            >
              <option value="all">Mọi vấn đề</option>
              <option value="file">Link file://</option>
              <option value="missing-html">Thiếu HTML</option>
              <option value="missing-thumb">Thiếu thumbnail</option>
              <option value="broken-thumb">Ảnh không tải được</option>
              <option value="broken-html">HTML không mở được</option>
              <option value="duplicate">Bản trùng</option>
            </Select>
            <Input
              variant="plain"
              eventChange
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên mẫu…"
              aria-label="Tìm theo tên mẫu"
              className="template-storage__field"
            />
          </div>

          {view === "all" && cleanupItems.length > 0 && (
            <Button
              type="button"
              aria-expanded={cleanupOpen}
              onClick={() => setCleanupOpen((open) => !open)}
              className="template-storage__cleanup-toggle"
            >
              {cleanupOpen
                ? <ChevronDown className="template-storage__issue-icon" />
                : <ChevronRight className="template-storage__issue-icon" />}
              Mẫu cần dọn ({cleanupItems.length}) — {cleanupOpen ? "thu gọn" : "đang thu gọn, bấm để xem"}
            </Button>
          )}

          {visibleItems.length === 0 && (
            <EmptyState title={view === "cleanup" ? "Không có mẫu nào cần dọn theo bộ lọc này" : "Không có mẫu dùng được theo bộ lọc này"} />
          )}

          {[
            ["supabase", "Ảnh thumbnail — Supabase", "template-storage__badge--5 admin-bg-surface admin-accent-surface"],
            ["cloudinary", "Ảnh thumbnail — Cloudinary", "template-storage__badge--6 admin-bg-surface admin-accent-surface"],
            ["other", "Ảnh thumbnail — Nơi khác / chưa có", "template-storage__badge--7 admin-bg-surface"],
          ].map(([key, title, badgeCls]) => (
            groups[key].length > 0 && (
              <section key={key} className="template-storage__section">
                <h2 className="template-storage__section-title admin-flex-row">
                  <ImageIcon className="template-storage__image-icon--2" /> {title}
                  <span className={`template-storage__text--4 admin-pill ${badgeCls}`}>{groups[key].length}</span>
                </h2>
                <div className="template-storage__grid">
                  {groups[key].map((t) => (
                    <ThumbCard key={t._id} tpl={t} issues={issuesById.get(t._id) || []} onBroken={markBrokenThumb} />
                  ))}
                </div>
              </section>
            )
          ))}

          <section className="template-storage__section--2">
            <div className="template-storage__layout--5 admin-flex-row">
              <h2 className="template-storage__section-title--2 admin-flex-row">
                <FileCode2 className="template-storage__file-code2" /> File HTML template
                <span className="template-storage__badge--8 admin-bg-surface admin-accent-surface admin-pill">{visibleItems.length}</span>
              </h2>
              <span className="template-storage__text--2 admin-flex-grow" />
              <Button
                type="button"
                onClick={checkHtmlLinks}
                disabled={checkingHtml}
                className="template-storage__button--2 admin-white-text admin-bg-surface"
              >
                <Link2 className="template-storage__link2" /> {checkingHtml ? "Đang kiểm tra…" : "Kiểm tra tất cả link HTML"}
              </Button>
            </div>
            <div className="template-storage__panel--5 admin-flat-shadow admin-bg-surface">
              {visibleItems.map((t, i) => {
                const st = htmlStatus[t._id];
                return (
                  <div key={t._id} className={`template-storage__layout--6 admin-flex-row ${i > 0 ? "template-storage__panel--6" : ""}`}>
                    <span className="template-storage__text--5 admin-flex-grow admin-min-width-zero">
                      <span className="template-storage__text--6" title={t.name}>{t.name}</span>
                      <span className="template-storage__text--7" title={t.htmlUrl || ""}>
                        {t.fileName || "—"} · {HOST_LABEL[hostOf(t.htmlUrl)]} · v{t.version ?? 1} · {enumLabel(PUBLISH_STATUS_LABEL, t.status)} · {t.gamesCount ?? 0} game
                      </span>
                      <IssueBadges issues={issuesById.get(t._id) || []} />
                    </span>
                    {st === "ok" && <span className="template-storage__text--8"><CheckCircle2 className="template-storage__check-circle2" /> Mở được</span>}
                    {st === "bad" && <span className="template-storage__text--9"><AlertTriangle className="template-storage__alert-triangle--2" /> Không mở được</span>}
                    {st === "unknown" && <span className="template-storage__text--10">Chưa xác minh</span>}
                    {(st === "locked" || isFileUrl(t.htmlUrl)) ? (
                      <span className="template-storage__locked-link">
                        <Lock className="template-storage__issue-icon" /> Đã khoá mở file://
                      </span>
                    ) : t.htmlUrl ? (
                      <a
                        href={t.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="template-storage__link--3 admin-bg-surface"
                      >
                        <ExternalLink className="template-storage__external-link--2" /> Mở file
                      </a>
                    ) : hasBuiltInHtml(t) ? (
                      <span className="template-storage__locked-link">HTML đóng gói sẵn</span>
                    ) : (
                      <span className="template-storage__locked-link">Thiếu HTML</span>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="template-storage__text--11">
              File HTML của mọi template đang lưu trong bucket <b>edu-game-templates</b>, thư mục <b>templates/</b> trên Supabase;
              ảnh thumbnail nằm ở thư mục <b>thumbnails/</b> của cùng bucket (với các template cũ) hoặc trên Cloudinary (template mới).
            </p>
          </section>
        </>
      )}
      <ConfirmModal open={confirmCleanup} title="Xoá bản trùng mẫu trò chơi"
        message={`Xoá ${deletableDuplicates.length} bản trùng/chung cơ chế không có game gắn? Bản đại diện đang dùng và mọi game liên quan được giữ nguyên.`}
        confirmLabel="Xoá bản trùng" busy={cleaning}
        onConfirm={doCleanupDuplicates} onClose={() => setConfirmCleanup(false)} />
    </div>
  );
}

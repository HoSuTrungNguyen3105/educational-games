import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, CheckCircle2, Database, ExternalLink, FileCode2,
  Image as ImageIcon, Link2, RefreshCw,
} from "lucide-react";
import { templateService } from "../../services/api.js";
import { Loader, EmptyState } from "../../components/ui";

// Trang "Kho template": xem toàn bộ nơi lưu trữ của template — ảnh thumbnail
// (Supabase hay Cloudinary) và file HTML game (Supabase Storage) — gom từ
// chính dữ liệu API /templates. Ảnh/link nào hỏng sẽ được đánh dấu đỏ để
// admin biết mà sửa, thay vì phải đoán template nào đang trỏ đi đâu.

const SUPABASE_HOST = "jztnkwssoluetuxodqpo.supabase.co";
const SUPABASE_DASHBOARD_URL =
  "https://supabase.com/dashboard/project/jztnkwssoluetuxodqpo/storage/files/buckets/edu-game-templates";

function hostOf(url) {
  if (!url) return "empty";
  if (url.includes(SUPABASE_HOST)) return "supabase";
  if (url.includes("cloudinary.com")) return "cloudinary";
  return "other";
}

const HOST_LABEL = {
  supabase: "Supabase",
  cloudinary: "Cloudinary",
  other: "Nơi khác",
  empty: "Chưa có",
};

function ThumbCard({ tpl, broken, onBroken }) {
  return (
    <div className={`template-storage__panel admin-flat-shadow admin-bg-surface ${broken ? "template-storage__panel--2" : "template-storage__panel--3"}`}>
      {tpl.thumbnail ? (
        <img loading="lazy"
          src={tpl.thumbnail}
          alt={tpl.name}
          loading="lazy"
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
        {broken && (
          <div className="template-storage__layout--2 admin-flex-row">
            <AlertTriangle className="template-storage__alert-triangle" /> Ảnh không tải được
          </div>
        )}
        <a
          href={tpl.thumbnail || undefined}
          target="_blank"
          rel="noreferrer"
          className="template-storage__link"
          title={tpl.thumbnail || ""}
        >
          {tpl.thumbnail || "(chưa có thumbnail)"}
        </a>
      </div>
    </div>
  );
}

export default function TemplateStoragePage({ showToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [brokenThumbs, setBrokenThumbs] = useState(() => new Set());
  const [htmlStatus, setHtmlStatus] = useState({}); // id -> "ok" | "bad" | "unknown"
  const [checkingHtml, setCheckingHtml] = useState(false);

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

  const groups = useMemo(() => {
    const g = { supabase: [], cloudinary: [], other: [] };
    for (const t of items) {
      const h = hostOf(t.thumbnail);
      if (h === "supabase") g.supabase.push(t);
      else if (h === "cloudinary") g.cloudinary.push(t);
      else g.other.push(t);
    }
    return g;
  }, [items]);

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
    const queue = items.filter((t) => t.htmlUrl);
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
          <Database className="template-storage__database" /> Kho template
        </h1>
        <span className="template-storage__text--2 admin-flex-grow" />
        <a
          href={SUPABASE_DASHBOARD_URL}
          target="_blank"
          rel="noreferrer"
          className="template-storage__link--2 admin-white-text admin-bg-surface admin-accent-surface"
        >
          <ExternalLink className="template-storage__external-link" /> Mở kho Supabase
        </a>
        <button
          type="button"
          onClick={load}
          className="template-storage__button admin-bg-surface"
        >
          <RefreshCw className="template-storage__refresh-cw" /> Tải lại
        </button>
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
            <span className="template-storage__badge--2 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Thumbnail trên Supabase: <b>{groups.supabase.length}</b></span>
            <span className="template-storage__badge--3 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Thumbnail trên Cloudinary: <b>{groups.cloudinary.length}</b></span>
            <span className="template-storage__badge admin-flat-shadow admin-bg-surface admin-pill">File HTML trên Supabase: <b>{htmlCount}</b></span>
            {brokenThumbs.size > 0 && (
              <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">Ảnh hỏng: {brokenThumbs.size}</span>
            )}
            {htmlBadCount > 0 && (
              <span className="template-storage__badge--4 admin-flat-shadow admin-bg-surface admin-accent-surface admin-pill">HTML hỏng: {htmlBadCount}</span>
            )}
          </div>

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
                    <ThumbCard key={t._id} tpl={t} broken={brokenThumbs.has(t._id)} onBroken={markBrokenThumb} />
                  ))}
                </div>
              </section>
            )
          ))}

          <section className="template-storage__section--2">
            <div className="template-storage__layout--5 admin-flex-row">
              <h2 className="template-storage__section-title--2 admin-flex-row">
                <FileCode2 className="template-storage__file-code2" /> File HTML template
                <span className="template-storage__badge--8 admin-bg-surface admin-accent-surface admin-pill">{items.length}</span>
              </h2>
              <span className="template-storage__text--2 admin-flex-grow" />
              <button
                type="button"
                onClick={checkHtmlLinks}
                disabled={checkingHtml}
                className="template-storage__button--2 admin-white-text admin-bg-surface"
              >
                <Link2 className="template-storage__link2" /> {checkingHtml ? "Đang kiểm tra…" : "Kiểm tra tất cả link HTML"}
              </button>
            </div>
            <div className="template-storage__panel--5 admin-flat-shadow admin-bg-surface">
              {items.map((t, i) => {
                const st = htmlStatus[t._id];
                return (
                  <div key={t._id} className={`template-storage__layout--6 admin-flex-row ${i > 0 ? "template-storage__panel--6" : ""}`}>
                    <span className="template-storage__text--5 admin-flex-grow admin-min-width-zero">
                      <span className="template-storage__text--6" title={t.name}>{t.name}</span>
                      <span className="template-storage__text--7" title={t.htmlUrl || ""}>
                        {t.fileName || "—"} · {HOST_LABEL[hostOf(t.htmlUrl)]} · v{t.version ?? 1} · {t.status} · {t.gamesCount ?? 0} game
                      </span>
                    </span>
                    {st === "ok" && <span className="template-storage__text--8"><CheckCircle2 className="template-storage__check-circle2" /> Mở được</span>}
                    {st === "bad" && <span className="template-storage__text--9"><AlertTriangle className="template-storage__alert-triangle--2" /> Không mở được</span>}
                    {st === "unknown" && <span className="template-storage__text--10">Chưa xác minh</span>}
                    {t.htmlUrl && (
                      <a
                        href={t.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="template-storage__link--3 admin-bg-surface"
                      >
                        <ExternalLink className="template-storage__external-link--2" /> Mở file
                      </a>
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
    </div>
  );
}

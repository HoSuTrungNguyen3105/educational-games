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
    <div className={`edu-overflow-hidden edu-rounded-2xl edu-border edu-bg-white edu-shadow-sm ${broken ? "edu-border-rose-300 edu-ring-1 edu-ring-rose-200" : "edu-border-slate-200"}`}>
      {tpl.thumbnail ? (
        <img loading="lazy"
          src={tpl.thumbnail}
          alt={tpl.name}
          loading="lazy"
          className="edu-h-28 edu-w-full edu-bg-slate-100 edu-object-cover"
          onError={() => onBroken(tpl._id)}
        />
      ) : (
        <div className="edu-flex edu-h-28 edu-w-full edu-items-center edu-justify-center edu-bg-slate-100 edu-text-slate-400">
          <ImageIcon className="edu-h-8 edu-w-8" />
        </div>
      )}
      <div className="edu-px-3 edu-py-2">
        <div className="edu-truncate edu-text-13px edu-font-bold edu-text-slate-800" title={tpl.name}>{tpl.name}</div>
        {broken && (
          <div className="edu-mt-0-5-f8e47d edu-flex edu-items-center edu-gap-1 edu-text-11px edu-font-bold edu-text-rose-600">
            <AlertTriangle className="edu-h-3 edu-w-3" /> Ảnh không tải được
          </div>
        )}
        <a
          href={tpl.thumbnail || undefined}
          target="_blank"
          rel="noreferrer"
          className="edu-mt-0-5-f8e47d edu-block edu-truncate edu-text-11px edu-text-blue-600 edu-hover-underline"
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
    <div className="edu-mx-auto edu-max-w-6xl edu-px-4 edu-py-5">
      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
        <h1 className="edu-flex edu-items-center edu-gap-2 edu-text-xl edu-font-extrabold edu-text-slate-800">
          <Database className="edu-h-5 edu-w-5 edu-text-blue-600" /> Kho template
        </h1>
        <span className="edu-flex-1" />
        <a
          href={SUPABASE_DASHBOARD_URL}
          target="_blank"
          rel="noreferrer"
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-lg edu-bg-emerald-600 edu-px-3 edu-py-2 edu-text-13px edu-font-bold edu-text-white edu-hover-bg-emerald-700"
        >
          <ExternalLink className="edu-h-4 edu-w-4" /> Mở kho Supabase
        </a>
        <button
          type="button"
          onClick={load}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-lg edu-bg-slate-100 edu-px-3 edu-py-2 edu-text-13px edu-font-bold edu-text-slate-700 edu-hover-bg-slate-200"
        >
          <RefreshCw className="edu-h-4 edu-w-4" /> Tải lại
        </button>
      </div>
      <p className="edu-mt-1-cc2c9a edu-text-13px edu-text-slate-500">
        Toàn bộ nơi lưu trữ của mẫu trò chơi: ảnh thumbnail và file HTML game. Mẫu cũ lưu ảnh trên Supabase,
        mẫu mới lưu trên Cloudinary — trang này gom lại để kiểm tra, ảnh/link hỏng sẽ hiện dấu đỏ.
      </p>

      {loadError ? (
        <div className="edu-mt-4 edu-rounded-xl edu-border edu-border-rose-200 edu-bg-rose-50 edu-px-4 edu-py-3 edu-text-sm edu-font-semibold edu-text-rose-700">
          {loadError}
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có mẫu trò chơi nào" />
      ) : (
        <>
          <div className="edu-mt-4 edu-flex edu-flex-wrap edu-gap-2">
            <span className="edu-rounded-full edu-border edu-border-slate-200 edu-bg-white edu-px-3 edu-py-1 edu-text-12-5px edu-shadow-sm">Tổng mẫu: <b>{items.length}</b></span>
            <span className="edu-rounded-full edu-border edu-border-amber-200 edu-bg-amber-50 edu-px-3 edu-py-1 edu-text-12-5px edu-shadow-sm">Thumbnail trên Supabase: <b>{groups.supabase.length}</b></span>
            <span className="edu-rounded-full edu-border edu-border-blue-200 edu-bg-blue-50 edu-px-3 edu-py-1 edu-text-12-5px edu-shadow-sm">Thumbnail trên Cloudinary: <b>{groups.cloudinary.length}</b></span>
            <span className="edu-rounded-full edu-border edu-border-slate-200 edu-bg-white edu-px-3 edu-py-1 edu-text-12-5px edu-shadow-sm">File HTML trên Supabase: <b>{htmlCount}</b></span>
            {brokenThumbs.size > 0 && (
              <span className="edu-rounded-full edu-border edu-border-rose-200 edu-bg-rose-50 edu-px-3 edu-py-1 edu-text-12-5px edu-font-bold edu-text-rose-700 edu-shadow-sm">Ảnh hỏng: {brokenThumbs.size}</span>
            )}
            {htmlBadCount > 0 && (
              <span className="edu-rounded-full edu-border edu-border-rose-200 edu-bg-rose-50 edu-px-3 edu-py-1 edu-text-12-5px edu-font-bold edu-text-rose-700 edu-shadow-sm">HTML hỏng: {htmlBadCount}</span>
            )}
          </div>

          {[
            ["supabase", "Ảnh thumbnail — Supabase", "edu-bg-amber-100 edu-text-amber-800"],
            ["cloudinary", "Ảnh thumbnail — Cloudinary", "edu-bg-blue-100 edu-text-blue-800"],
            ["other", "Ảnh thumbnail — Nơi khác / chưa có", "edu-bg-slate-100 edu-text-slate-700"],
          ].map(([key, title, badgeCls]) => (
            groups[key].length > 0 && (
              <section key={key} className="edu-mt-6">
                <h2 className="edu-mb-2 edu-flex edu-items-center edu-gap-2 edu-text-15px edu-font-extrabold edu-text-slate-800">
                  <ImageIcon className="edu-h-4 edu-w-4 edu-text-slate-500" /> {title}
                  <span className={`edu-rounded-full edu-px-2 edu-py-0-5 edu-text-11px edu-font-bold ${badgeCls}`}>{groups[key].length}</span>
                </h2>
                <div className="edu-grid edu-grid-cols-2 edu-gap-3 edu-sm-grid-cols-3 edu-lg-grid-cols-4">
                  {groups[key].map((t) => (
                    <ThumbCard key={t._id} tpl={t} broken={brokenThumbs.has(t._id)} onBroken={markBrokenThumb} />
                  ))}
                </div>
              </section>
            )
          ))}

          <section className="edu-mt-8">
            <div className="edu-mb-2 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
              <h2 className="edu-flex edu-items-center edu-gap-2 edu-text-15px edu-font-extrabold edu-text-slate-800">
                <FileCode2 className="edu-h-4 edu-w-4 edu-text-slate-500" /> File HTML template
                <span className="edu-rounded-full edu-bg-emerald-100 edu-px-2 edu-py-0-5 edu-text-11px edu-font-bold edu-text-emerald-800">{items.length}</span>
              </h2>
              <span className="edu-flex-1" />
              <button
                type="button"
                onClick={checkHtmlLinks}
                disabled={checkingHtml}
                className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-lg edu-bg-slate-800 edu-px-3 edu-py-1-5 edu-text-12-5px edu-font-bold edu-text-white edu-hover-bg-slate-900 edu-disabled-opacity-50"
              >
                <Link2 className="edu-h-3-5 edu-w-3-5" /> {checkingHtml ? "Đang kiểm tra…" : "Kiểm tra tất cả link HTML"}
              </button>
            </div>
            <div className="edu-overflow-hidden edu-rounded-2xl edu-border edu-border-slate-200 edu-bg-white edu-shadow-sm">
              {items.map((t, i) => {
                const st = htmlStatus[t._id];
                return (
                  <div key={t._id} className={`edu-flex edu-flex-wrap edu-items-center edu-gap-x-3 edu-gap-y-1 edu-px-4 edu-py-2-5 edu-text-13px ${i > 0 ? "edu-border-t edu-border-slate-100" : ""}`}>
                    <span className="edu-min-w-0-179d12 edu-flex-1">
                      <span className="edu-block edu-truncate edu-font-bold edu-text-slate-800" title={t.name}>{t.name}</span>
                      <span className="edu-block edu-truncate edu-text-11-5px edu-text-slate-500" title={t.htmlUrl || ""}>
                        {t.fileName || "—"} · {HOST_LABEL[hostOf(t.htmlUrl)]} · v{t.version ?? 1} · {t.status} · {t.gamesCount ?? 0} game
                      </span>
                    </span>
                    {st === "ok" && <span className="edu-inline-flex edu-items-center edu-gap-1 edu-text-11-5px edu-font-bold edu-text-emerald-600"><CheckCircle2 className="edu-h-3-5 edu-w-3-5" /> Mở được</span>}
                    {st === "bad" && <span className="edu-inline-flex edu-items-center edu-gap-1 edu-text-11-5px edu-font-bold edu-text-rose-600"><AlertTriangle className="edu-h-3-5 edu-w-3-5" /> Không mở được</span>}
                    {st === "unknown" && <span className="edu-text-11-5px edu-font-semibold edu-text-slate-400">Chưa xác minh</span>}
                    {t.htmlUrl && (
                      <a
                        href={t.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="edu-inline-flex edu-items-center edu-gap-1 edu-rounded-md edu-bg-slate-100 edu-px-2 edu-py-1 edu-text-12px edu-font-bold edu-text-slate-700 edu-hover-bg-slate-200"
                      >
                        <ExternalLink className="edu-h-3-5 edu-w-3-5" /> Mở file
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="edu-mt-2-2c9310 edu-text-12px edu-text-slate-400">
              File HTML của mọi template đang lưu trong bucket <b>edu-game-templates</b>, thư mục <b>templates/</b> trên Supabase;
              ảnh thumbnail nằm ở thư mục <b>thumbnails/</b> của cùng bucket (với các template cũ) hoặc trên Cloudinary (template mới).
            </p>
          </section>
        </>
      )}
    </div>
  );
}

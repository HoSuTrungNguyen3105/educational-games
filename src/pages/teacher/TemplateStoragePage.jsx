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
    <div className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${broken ? "border-rose-300 ring-1 ring-rose-200" : "border-slate-200"}`}>
      {tpl.thumbnail ? (
        <img loading="lazy"
          src={tpl.thumbnail}
          alt={tpl.name}
          loading="lazy"
          className="h-28 w-full bg-slate-100 object-cover"
          onError={() => onBroken(tpl._id)}
        />
      ) : (
        <div className="flex h-28 w-full items-center justify-center bg-slate-100 text-slate-400">
          <ImageIcon className="h-8 w-8" />
        </div>
      )}
      <div className="px-3 py-2">
        <div className="truncate text-[13px] font-bold text-slate-800" title={tpl.name}>{tpl.name}</div>
        {broken && (
          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-rose-600">
            <AlertTriangle className="h-3 w-3" /> Ảnh không tải được
          </div>
        )}
        <a
          href={tpl.thumbnail || undefined}
          target="_blank"
          rel="noreferrer"
          className="mt-0.5 block truncate text-[11px] text-blue-600 hover:underline"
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
    <div className="mx-auto max-w-6xl px-4 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-800">
          <Database className="h-5 w-5 text-blue-600" /> Kho template
        </h1>
        <span className="flex-1" />
        <a
          href={SUPABASE_DASHBOARD_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[13px] font-bold text-white hover:bg-emerald-700"
        >
          <ExternalLink className="h-4 w-4" /> Mở kho Supabase
        </a>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[13px] font-bold text-slate-700 hover:bg-slate-200"
        >
          <RefreshCw className="h-4 w-4" /> Tải lại
        </button>
      </div>
      <p className="mt-1 text-[13px] text-slate-500">
        Toàn bộ nơi lưu trữ của template: ảnh thumbnail và file HTML game. Template cũ lưu ảnh trên Supabase,
        template mới lưu trên Cloudinary — trang này gom lại để kiểm tra, ảnh/link hỏng sẽ hiện dấu đỏ.
      </p>

      {loadError ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {loadError}
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có template nào" />
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[12.5px] shadow-sm">Tổng template: <b>{items.length}</b></span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[12.5px] shadow-sm">Thumbnail trên Supabase: <b>{groups.supabase.length}</b></span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[12.5px] shadow-sm">Thumbnail trên Cloudinary: <b>{groups.cloudinary.length}</b></span>
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[12.5px] shadow-sm">File HTML trên Supabase: <b>{htmlCount}</b></span>
            {brokenThumbs.size > 0 && (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[12.5px] font-bold text-rose-700 shadow-sm">Ảnh hỏng: {brokenThumbs.size}</span>
            )}
            {htmlBadCount > 0 && (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[12.5px] font-bold text-rose-700 shadow-sm">HTML hỏng: {htmlBadCount}</span>
            )}
          </div>

          {[
            ["supabase", "Ảnh thumbnail — Supabase", "bg-amber-100 text-amber-800"],
            ["cloudinary", "Ảnh thumbnail — Cloudinary", "bg-blue-100 text-blue-800"],
            ["other", "Ảnh thumbnail — Nơi khác / chưa có", "bg-slate-100 text-slate-700"],
          ].map(([key, title, badgeCls]) => (
            groups[key].length > 0 && (
              <section key={key} className="mt-6">
                <h2 className="mb-2 flex items-center gap-2 text-[15px] font-extrabold text-slate-800">
                  <ImageIcon className="h-4 w-4 text-slate-500" /> {title}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeCls}`}>{groups[key].length}</span>
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {groups[key].map((t) => (
                    <ThumbCard key={t._id} tpl={t} broken={brokenThumbs.has(t._id)} onBroken={markBrokenThumb} />
                  ))}
                </div>
              </section>
            )
          ))}

          <section className="mt-8">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-slate-800">
                <FileCode2 className="h-4 w-4 text-slate-500" /> File HTML template
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">{items.length}</span>
              </h2>
              <span className="flex-1" />
              <button
                type="button"
                onClick={checkHtmlLinks}
                disabled={checkingHtml}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-[12.5px] font-bold text-white hover:bg-slate-900 disabled:opacity-50"
              >
                <Link2 className="h-3.5 w-3.5" /> {checkingHtml ? "Đang kiểm tra…" : "Kiểm tra tất cả link HTML"}
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {items.map((t, i) => {
                const st = htmlStatus[t._id];
                return (
                  <div key={t._id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px] ${i > 0 ? "border-t border-slate-100" : ""}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-slate-800" title={t.name}>{t.name}</span>
                      <span className="block truncate text-[11.5px] text-slate-500" title={t.htmlUrl || ""}>
                        {t.fileName || "—"} · {HOST_LABEL[hostOf(t.htmlUrl)]} · v{t.version ?? 1} · {t.status} · {t.gamesCount ?? 0} game
                      </span>
                    </span>
                    {st === "ok" && <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" /> Mở được</span>}
                    {st === "bad" && <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-rose-600"><AlertTriangle className="h-3.5 w-3.5" /> Không mở được</span>}
                    {st === "unknown" && <span className="text-[11.5px] font-semibold text-slate-400">Chưa xác minh</span>}
                    {t.htmlUrl && (
                      <a
                        href={t.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[12px] font-bold text-slate-700 hover:bg-slate-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Mở file
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[12px] text-slate-400">
              File HTML của mọi template đang lưu trong bucket <b>edu-game-templates</b>, thư mục <b>templates/</b> trên Supabase;
              ảnh thumbnail nằm ở thư mục <b>thumbnails/</b> của cùng bucket (với các template cũ) hoặc trên Cloudinary (template mới).
            </p>
          </section>
        </>
      )}
    </div>
  );
}

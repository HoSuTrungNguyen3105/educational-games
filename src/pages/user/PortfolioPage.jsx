// pages/user/PortfolioPage.jsx
//
// Mục 8 — Portfolio của bé: nơi khoe bài làm/thành tích (mục tự động từ
// bài nộp, ván điểm cao, bài học hoàn thành, thành tựu + mục bé tự thêm),
// bé ghim mục nổi bật / ẩn mục không muốn khoe. Phụ huynh ĐÃ LIÊN KẾT và
// giáo viên của lớp xem + nhận xét (comment) từng mục hoặc cả portfolio;
// bé trả lời ngay tại đây. Quyền chốt ở Backend (/api/portfolio) — trang
// chỉ hiển thị theo `viewer` API trả về, sửa URL cũng không xem được bé khác.
//
// Đường vào: /portfolio (bé xem của mình; phụ huynh chọn con đã liên kết),
// /portfolio/:studentId (phụ huynh/giáo viên/admin xem một bé theo quyền).

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award, BookOpenCheck, Eye, EyeOff, FolderHeart, Gamepad2, LoaderCircle,
  MessageCircle, Pin, PinOff, Plus, Send, Trash2, Trophy,
} from "lucide-react";
import { navigate } from "../../lib/router.js";
import { portfolioApi } from "../../services/portfolioApi.js";
import { parentApi } from "../../services/parentApi.js";
import { ConfirmModal } from "../../components/ui";
import StudentPageHeader from "../../components/student/StudentPageHeader.jsx";

const KIND_ICON = {
  assignment: BookOpenCheck, lesson: BookOpenCheck, game: Gamepad2,
  achievement: Trophy, certificate: Award,
};
const ROLE_LABEL = {
  student: "Bé", parent: "Phụ huynh", teacher: "Giáo viên", admin: "Quản trị",
};
const ENTRY_KINDS = [
  { id: "work", label: "Bài làm" }, { id: "art", label: "Tranh / sáng tạo" },
  { id: "project", label: "Dự án" }, { id: "certificate", label: "Chứng nhận" },
  { id: "other", label: "Khác" },
];

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? ""
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function PortfolioPage({ userAuth, studentId, onUserLogin, showToast }) {
  const user = userAuth?.user;
  const [data, setData] = useState(null);
  // Giáo viên/admin mở /portfolio không kèm mã học sinh → báo ngay từ đầu,
  // không cần effect setState đồng bộ.
  const noTarget = !!user && !studentId && user.role !== "student" && user.role !== "parent";
  const [state, setState] = useState(noTarget ? "error" : "loading"); // loading|ready|error|pick-child
  const [children, setChildren] = useState([]);
  const [error, setError] = useState(noTarget
    ? "Hãy mở portfolio từ hồ sơ của một học sinh (đường dẫn /portfolio/<mã học sinh>)."
    : null);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", kind: "work", linkUrl: "", imageUrl: "" });
  const [openComments, setOpenComments] = useState(null); // entryKey đang mở, "general" = chung
  const [draft, setDraft] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  const targetId = studentId || (user?.role === "student" ? user.id : null);

  const load = useCallback(async () => {
    if (!user) return;
    if (!targetId) {
      // Phụ huynh vào /portfolio chưa chọn con → liệt kê con đã liên kết.
      if (user.role === "parent") {
        try {
          setChildren(await parentApi.children());
          setState("pick-child");
        } catch (e) {
          setError(e?.message || "Không tải được danh sách con đã liên kết.");
          setState("error");
        }
      }
      return;
    }
    try {
      setData(await portfolioApi.ofStudent(targetId));
      setState("ready");
    } catch (e) {
      setError(e?.message || "Không tải được portfolio.");
      setState("error");
    }
  }, [user, targetId]);

  useEffect(() => {
    if (!user || noTarget) return undefined;
    let alive = true;
    const request = targetId ? portfolioApi.ofStudent(targetId) : parentApi.children();
    request
      .then((res) => {
        if (!alive) return;
        if (targetId) { setData(res); setState("ready"); }
        else { setChildren(res); setState("pick-child"); }
      })
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Không tải được portfolio.");
        setState("error");
      });
    return () => { alive = false; };
  }, [user, targetId, noTarget]);

  const commentsByKey = useMemo(() => {
    const map = new Map();
    for (const c of data?.comments || []) {
      const k = c.entryKey || "general";
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(c);
    }
    return map;
  }, [data]);

  async function act(fn, okMsg) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      if (okMsg) showToast?.(okMsg);
      await load();
    } catch (e) {
      showToast?.(e?.message || "Thao tác chưa thành công, thử lại nhé.");
    } finally {
      setBusy(false);
    }
  }

  function togglePin(item) {
    const pinned = data.items.filter((i) => i.pinned).map((i) => i.key);
    const hidden = data.items.filter((i) => i.hidden).map((i) => i.key);
    const next = item.pinned ? pinned.filter((k) => k !== item.key) : [...pinned, item.key];
    act(() => portfolioApi.saveState(next, hidden), item.pinned ? "Đã bỏ ghim" : "Đã ghim lên đầu portfolio");
  }

  function toggleHidden(item) {
    const pinned = data.items.filter((i) => i.pinned).map((i) => i.key);
    const hidden = data.items.filter((i) => i.hidden).map((i) => i.key);
    const next = item.hidden ? hidden.filter((k) => k !== item.key) : [...hidden, item.key];
    act(() => portfolioApi.saveState(pinned, next),
      item.hidden ? "Đã hiện lại mục này" : "Đã ẩn — phụ huynh/giáo viên sẽ không thấy mục này");
  }

  function submitEntry(e) {
    e.preventDefault();
    act(async () => {
      await portfolioApi.addEntry(form);
      setForm({ title: "", description: "", kind: "work", linkUrl: "", imageUrl: "" });
      setShowAdd(false);
    }, "Đã thêm vào portfolio của bé");
  }

  function submitComment(entryKey) {
    const body = draft.trim();
    if (!body) return;
    act(async () => {
      await portfolioApi.comment(data.student.id, body, entryKey === "general" ? null : entryKey);
      setDraft("");
    }, "Đã gửi nhận xét");
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <FolderHeart className="mx-auto mb-4 h-14 w-14 text-violet-600" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-ink">Đăng nhập để xem portfolio</h1>
        <p className="mt-2 text-sm text-[#8A7C63]">
          Portfolio chỉ mở cho bé, phụ huynh đã liên kết và giáo viên của lớp.
        </p>
        <button type="button" onClick={onUserLogin}
          className="mt-5 rounded-full bg-violet-600 px-5 py-2.5 font-semibold text-white shadow">
          Đăng nhập
        </button>
      </div>
    );
  }

  const commentBox = (entryKey) => (
    <div className="mt-3 border-t border-black/5 pt-3">
      {(commentsByKey.get(entryKey) || []).map((c) => (
        <div key={c.id} className="mb-2 flex items-start gap-2 text-sm">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
            {(c.authorName || "?").slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <b>{c.authorName}</b>{" "}
            <span className="text-xs text-[#8A7C63]">
              {ROLE_LABEL[c.authorRole] || c.authorRole} · {fmtDate(c.createdAt)}
            </span>
            <p className="whitespace-pre-wrap text-ink">{c.body}</p>
          </div>
          {c.mine && (
            <button type="button" aria-label="Xoá nhận xét của mình" disabled={busy}
              onClick={() => act(() => portfolioApi.deleteComments([c.id]), "Đã xoá nhận xét")}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#8A7C63] hover:bg-red-50 hover:text-red-600">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      <div className="flex items-end gap-2">
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={500}
          placeholder={data?.viewer?.isSelf ? "Trả lời nhận xét…" : "Viết lời nhận xét, động viên bé…"}
          aria-label="Nội dung nhận xét"
          className="min-h-[40px] flex-1 resize-none rounded-2xl bg-[#f6f3ec] px-3 py-2 text-sm text-ink outline-none" />
        <button type="button" disabled={busy || !draft.trim()} onClick={() => submitComment(entryKey)}
          aria-label="Gửi nhận xét"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-600 text-white disabled:opacity-40">
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-5">
      <StudentPageHeader
        title={data?.viewer?.isSelf ? "Portfolio của bé" : "Portfolio của con"}
        subtitle="Bài làm, thành tích và những điều bé tự hào nhất"
        onBack={() => navigate(user.role === "parent" ? "/parent" : "/")}
        actions={data?.viewer?.canEdit ? (
          <button type="button" onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-1.5 rounded-full bg-violet-600 px-3.5 py-2 text-sm font-bold text-white shadow">
            <Plus className="h-4 w-4" aria-hidden="true" /> Thêm mục
          </button>
        ) : null}
      />

      {state === "loading" && (
        <p className="flex items-center gap-2 py-10 text-sm font-semibold text-[#8A7C63]">
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> Đang tải portfolio…
        </p>
      )}
      {state === "error" && (
        <div className="rounded-3xl bg-red-50 px-4 py-4 text-sm font-semibold text-red-700" role="alert">
          {error}{" "}
          <button type="button" className="underline" onClick={load}>Thử lại</button>
        </div>
      )}
      {state === "pick-child" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {children.length === 0 && (
            <p className="text-sm text-[#8A7C63]">Chưa có con nào được liên kết với tài khoản này.</p>
          )}
          {children.map((c) => (
            <button key={c.id} type="button" onClick={() => navigate(`/portfolio/${c.id}`)}
              className="rounded-3xl bg-white px-4 py-4 text-left shadow-sm hover:shadow">
              <b className="font-display text-lg text-ink">{c.name || c.username}</b>
              <span className="block text-sm text-[#8A7C63]">Xem portfolio & nhận xét →</span>
            </button>
          ))}
        </div>
      )}

      {state === "ready" && data && (
        <>
          <p className="mb-4 text-sm text-[#8A7C63]">
            <b className="text-ink">{data.student.name}</b> · {data.summary.totalItems} mục
            {data.summary.pinned > 0 ? ` · ${data.summary.pinned} mục đã ghim` : ""}
            {` · ${data.summary.comments} nhận xét`}
          </p>

          {showAdd && data.viewer.canEdit && (
            <form onSubmit={submitEntry} className="mb-5 grid gap-2 rounded-3xl bg-white p-4 shadow-sm">
              <input required maxLength={120} value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Tiêu đề (vd: Tranh vẽ gia đình em)" aria-label="Tiêu đề mục"
                className="rounded-2xl bg-[#f6f3ec] px-3 py-2.5 text-ink outline-none" />
              <textarea maxLength={1000} rows={2} value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Kể một chút về mục này…" aria-label="Mô tả mục"
                className="resize-none rounded-2xl bg-[#f6f3ec] px-3 py-2.5 text-ink outline-none" />
              <div className="grid gap-2 sm:grid-cols-3">
                <select value={form.kind} aria-label="Loại mục"
                  onChange={(e) => setForm({ ...form, kind: e.target.value })}
                  className="rounded-2xl bg-[#f6f3ec] px-3 py-2.5 text-ink outline-none">
                  {ENTRY_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                </select>
                <input value={form.imageUrl} inputMode="url"
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="Link ảnh (https://…)" aria-label="Link ảnh"
                  className="rounded-2xl bg-[#f6f3ec] px-3 py-2.5 text-ink outline-none" />
                <input value={form.linkUrl} inputMode="url"
                  onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                  placeholder="Link bài/sản phẩm (https://…)" aria-label="Link đính kèm"
                  className="rounded-2xl bg-[#f6f3ec] px-3 py-2.5 text-ink outline-none" />
              </div>
              <button type="submit" disabled={busy}
                className="justify-self-end rounded-full bg-violet-600 px-5 py-2.5 font-bold text-white disabled:opacity-40">
                Thêm vào portfolio
              </button>
            </form>
          )}

          {data.items.length === 0 ? (
            <div className="rounded-3xl bg-white px-4 py-10 text-center shadow-sm">
              <FolderHeart className="mx-auto mb-3 h-12 w-12 text-violet-300" aria-hidden="true" />
              <p className="font-semibold text-ink">Portfolio đang trống</p>
              <p className="mt-1 text-sm text-[#8A7C63]">
                Bài tập đã nộp, ván chơi điểm cao và thành tựu sẽ tự hiện ở đây.
                {data.viewer.canEdit ? " Bé cũng có thể tự thêm tranh, dự án của mình." : ""}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.items.map((it) => {
                const Icon = KIND_ICON[it.kind] || FolderHeart;
                const count = (commentsByKey.get(it.key) || []).length;
                return (
                  <article key={it.key}
                    className={`rounded-3xl bg-white p-4 shadow-sm ${it.hidden ? "opacity-55" : ""}`}>
                    {it.imageUrl && (
                      <img src={it.imageUrl} alt={it.title} loading="lazy"
                        className="mb-3 max-h-52 w-full rounded-2xl object-cover" />
                    )}
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-700">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <b className="block truncate text-ink" title={it.title}>{it.title}</b>
                        <span className="text-xs font-semibold text-violet-600">
                          {it.kindLabel}{it.pinned ? " · Đã ghim" : ""}{it.hidden ? " · Đang ẩn" : ""}
                        </span>
                        {it.detail && <p className="mt-1 text-sm text-[#8A7C63]">{it.detail}</p>}
                        <span className="text-xs text-[#8A7C63]">{fmtDate(it.at)}</span>
                        {it.linkUrl && (
                          <a href={it.linkUrl} target="_blank" rel="noreferrer"
                            className="mt-1 block text-sm font-semibold text-violet-700 underline">
                            Mở link đính kèm
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <button type="button"
                        onClick={() => { setOpenComments(openComments === it.key ? null : it.key); setDraft(""); }}
                        className="flex items-center gap-1 rounded-full bg-[#f6f3ec] px-3 py-1.5 text-xs font-bold text-ink">
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Nhận xét{count ? ` (${count})` : ""}
                      </button>
                      {data.viewer.canEdit && (
                        <>
                          <button type="button" disabled={busy} onClick={() => togglePin(it)}
                            className="flex items-center gap-1 rounded-full bg-[#f6f3ec] px-3 py-1.5 text-xs font-bold text-ink">
                            {it.pinned
                              ? <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                              : <Pin className="h-3.5 w-3.5" aria-hidden="true" />}
                            {it.pinned ? "Bỏ ghim" : "Ghim"}
                          </button>
                          <button type="button" disabled={busy} onClick={() => toggleHidden(it)}
                            className="flex items-center gap-1 rounded-full bg-[#f6f3ec] px-3 py-1.5 text-xs font-bold text-ink">
                            {it.hidden
                              ? <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                            {it.hidden ? "Hiện lại" : "Ẩn"}
                          </button>
                          {it.source === "custom" && (
                            <button type="button" disabled={busy} onClick={() => setPendingDelete(it)}
                              className="flex items-center gap-1 rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Xoá
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    {openComments === it.key && commentBox(it.key)}
                  </article>
                );
              })}
            </div>
          )}

          <section className="mt-5 rounded-3xl bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <MessageCircle className="h-5 w-5 text-violet-600" aria-hidden="true" />
              Lời nhắn cho {data.viewer.isSelf ? "bé" : data.student.name}
            </h2>
            {commentBox("general")}
          </section>
        </>
      )}

      <ConfirmModal
        open={!!pendingDelete}
        title="Xoá mục này khỏi portfolio?"
        message={`“${pendingDelete?.title || ""}” và các nhận xét gắn vào mục này sẽ bị xoá.`}
        confirmLabel="Xoá"
        busy={busy}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => act(async () => {
          await portfolioApi.deleteEntries([pendingDelete.id]);
          setPendingDelete(null);
        }, "Đã xoá mục khỏi portfolio")}
      />
    </div>
  );
}

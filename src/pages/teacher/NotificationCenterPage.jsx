/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { Megaphone, Send, History, Search, X, Trash2, CalendarClock, UserRound, GraduationCap, Users, BookOpen, School, Globe, Contact, Smartphone } from "lucide-react";
import { useUserSearch, ROLE_LABELS } from "../../hooks/useUserSearch.js";
import { classService } from "../../services/api.js";
import { adminNotifyApi } from "../../services/adminNotifyApi.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import { Loader, EmptyState, ErrorState, ConfirmModal } from "../../components/ui";

// Trung tâm gửi thông báo (Nguyên giao 2026-12-11): admin/giáo viên gửi
// thông báo tới học sinh/phụ huynh của một lớp hoặc toàn trường; lịch sử
// các lượt đã gửi nằm ngay dưới. Backend chặn phạm vi: giáo viên chỉ lớp
// mình phụ trách, toàn trường chỉ admin.

const AUDIENCES = [
  { id: "user", label: "Cá nhân (chọn từng người)", short: "Cá nhân", icon: UserRound, needsUser: true },
  { id: "class-students", label: "Học sinh của lớp", short: "Học sinh lớp", icon: BookOpen, needsClass: true },
  { id: "class-parents", label: "Phụ huynh của lớp", short: "Phụ huynh lớp", icon: Users, needsClass: true },
  { id: "all-students", label: "Tất cả học sinh", short: "Mọi học sinh", icon: GraduationCap, adminOnly: true },
  { id: "all-parents", label: "Tất cả phụ huynh", short: "Mọi phụ huynh", icon: Contact, adminOnly: true },
  { id: "all-teachers", label: "Tất cả giáo viên", short: "Mọi giáo viên", icon: School, adminOnly: true },
  { id: "everyone", label: "Toàn trường (HS + phụ huynh + GV)", short: "Toàn trường", icon: Globe, adminOnly: true },
];
const AUDIENCE_BY_ID = Object.fromEntries(AUDIENCES.map((a) => [a.id, a]));

const inputCls = "w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800 outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition disabled:opacity-50";
const labelCls = "block text-sm font-semibold text-slate-700 mb-1.5";
const panelCls = "bg-white rounded-2xl border border-slate-200";
const fmt = (d) => new Date(d).toLocaleString("vi-VN");

export default function NotificationCenterPage({ showToast }) {
  const user = useUserAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";
  const [classes, setClasses] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ audience: "class-students", classId: "", title: "", message: "", link: "", scheduleAt: "", repeat: "none" });
  const [scheduled, setScheduled] = useState([]);
  const [busy, setBusy] = useState(false);
  const [recipients, setRecipients] = useState([]);
  const userSearch = useUserSearch();
  const [formError, setFormError] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deleting, setDeleting] = useState(false);
  const [pendingDeleteIds, setPendingDeleteIds] = useState([]);
  const [deleteError, setDeleteError] = useState("");
  const [tab, setTab] = useState("history");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cls, hist, sched] = await Promise.all([
        classService.list().catch(() => []),
        adminNotifyApi.listBroadcasts(),
        adminNotifyApi.listScheduled().catch(() => []),
      ]);
      setScheduled(Array.isArray(sched) ? sched : []);
      const list = Array.isArray(cls) ? cls : cls?.items || [];
      setClasses(list);
      setHistory(Array.isArray(hist) ? hist : []);
      setForm((f) => ({ ...f, classId: f.classId || list[0]?.id || "" }));
    } catch (e) {
      setError(e.message || "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const audience = AUDIENCE_BY_ID[form.audience];
  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const toggleSelected = (id) => setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allSelected = history.length > 0 && history.every((h) => selectedIds.has(h.id));
  const toggleSelectAll = () => setSelectedIds(allSelected ? new Set() : new Set(history.map((h) => h.id)));

  function askDeleteBroadcasts(ids) {
    if (!ids.length || deleting) return;
    setDeleteError("");
    setPendingDeleteIds(ids);
  }

  async function deleteBroadcasts() {
    const ids = pendingDeleteIds;
    if (!ids.length || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const result = await adminNotifyApi.deleteBroadcasts(ids);
      const deleted = result?.deletedBroadcasts ?? 0;
      if (!deleted) throw new Error("Máy chủ chưa xoá được thông báo nào. Hãy tải lại trang rồi thử lại.");
      setHistory((h) => h.filter((x) => !ids.includes(x.id)));
      setSelectedIds(new Set());
      setPendingDeleteIds([]);
      if (showToast) showToast(`Đã xoá ${deleted} thông báo`, "success");
    } catch (err) {
      const msg = err.message || "Xoá thông báo thất bại";
      setDeleteError(msg);
      if (showToast) showToast(msg, "error");
    } finally {
      setDeleting(false);
    }
  }

  async function cancelScheduled(item) {
    try {
      await adminNotifyApi.cancelScheduled(item.id);
      setScheduled((list) => list.filter((x) => x.id !== item.id));
      if (showToast) showToast("Đã huỷ lịch gửi", "success");
    } catch (err) {
      if (showToast) showToast(err.message || "Huỷ lịch gửi thất bại", "error");
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const payload = {
        audience: form.audience,
        classId: audience?.needsClass ? form.classId : undefined,
        recipientUserIds: audience?.needsUser ? recipients.map((u) => u.id) : undefined,
        title: form.title.trim(),
        message: form.message.trim(),
        link: form.link.trim() || undefined,
      };
      if (form.scheduleAt) {
        const item = await adminNotifyApi.scheduleBroadcast({
          ...payload,
          sendAt: new Date(form.scheduleAt).toISOString(),
          repeat: form.repeat,
        });
        if (showToast) showToast(`Đã hẹn gửi lúc ${fmt(item.sendAt)}${item.repeat === "weekly" ? " (lặp hằng tuần)" : ""}`, "success");
        setScheduled((list) => [...list, item].sort((a, b) => a.sendAt.localeCompare(b.sendAt)));
        setTab("scheduled");
      } else {
        const record = await adminNotifyApi.sendBroadcast(payload);
        if (showToast) showToast(`Đã gửi thông báo tới ${record.sentCount} người`, "success");
        setHistory((h) => [record, ...h]);
        setTab("history");
      }
      setForm((f) => ({ ...f, title: "", message: "", link: "", scheduleAt: "", repeat: "none" }));
      setRecipients([]);
      userSearch.reset();
    } catch (err) {
      setFormError(err.message || "Gửi thông báo thất bại.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="py-16 flex justify-center"><Loader label="Đang tải trung tâm thông báo..." /></div>;
  if (error) return <ErrorState subtitle={error} onRetry={load} />;

  const className = classes.find((c) => c.id === form.classId)?.name;
  const target = audience?.needsUser
    ? `${recipients.length} người đã chọn`
    : audience?.needsClass ? `${audience.short} ${className || ""}` : audience?.short;

  return (
    <div className="space-y-5 max-w-6xl">
      <header className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Trung tâm thông báo</h1>
          <p className="text-sm text-slate-500">
            {isAdmin ? "Gửi tới hộp thư và điện thoại của mọi lớp hoặc toàn trường." : "Gửi tới hộp thư và điện thoại của lớp bạn phụ trách."}
          </p>
        </div>
      </header>

      <form onSubmit={submit} className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
        <div className={`${panelCls} p-5 sm:p-6 space-y-5`}>
          <fieldset>
            <legend className={labelCls}>Gửi tới</legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AUDIENCES.filter((a) => isAdmin || !a.adminOnly).map((a) => {
                const Icon = a.icon;
                const active = form.audience === a.id;
                return (
                  <button key={a.id} type="button" title={a.label} aria-pressed={active}
                    onClick={() => setForm({ ...form, audience: a.id })}
                    className={`flex flex-col items-start gap-2 p-3 rounded-xl border text-left text-sm font-semibold transition focus-visible:ring-4 focus-visible:ring-blue-200 outline-none ${active ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50"}`}>
                    <Icon className="w-5 h-5" />
                    {a.short}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {audience?.needsClass && (
            <div>
              <label className={labelCls}>Lớp</label>
              <select value={form.classId} onChange={setField("classId")} className={inputCls}>
                {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}

          {audience?.needsUser && (
            <div>
              <label className={labelCls}>Người nhận</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={userSearch.query} onChange={(e) => userSearch.onQueryChange(e.target.value)}
                  placeholder="Nhập tên hoặc tên đăng nhập…" className={`${inputCls} pl-9`} />
              </div>
              {recipients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {recipients.map((u) => (
                    <span key={u.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                      {u.name || u.username} ({ROLE_LABELS[u.role] || u.role})
                      <button type="button" aria-label={`Bỏ ${u.name || u.username}`} onClick={() => setRecipients(recipients.filter((x) => x.id !== u.id))}>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {userSearch.query.trim().length >= 2 && (
                <div className="mt-2 rounded-lg border border-slate-200 divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {userSearch.searching && <p className="px-3 py-2.5 text-sm text-slate-400">Đang tìm…</p>}
                  {!userSearch.searching && userSearch.results.length === 0 && (
                    <p className="px-3 py-2.5 text-sm text-slate-400">Không tìm thấy người nào khớp.</p>
                  )}
                  {userSearch.results.map((u) => {
                    const picked = recipients.some((x) => x.id === u.id);
                    return (
                      <button key={u.id} type="button" disabled={picked}
                        onClick={() => { setRecipients([...recipients, u]); userSearch.reset(); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-slate-50 disabled:opacity-50">
                        <span className="font-semibold text-slate-800">{u.name || u.username}</span>
                        <span className="text-xs text-slate-400">@{u.username}, {ROLE_LABELS[u.role] || u.role}</span>
                        <span className="ml-auto text-xs font-bold text-blue-600">{picked ? "Đã chọn" : "Chọn"}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="text-xs text-slate-400 mt-1.5">
                {isAdmin ? "Gửi riêng cho từng học sinh, phụ huynh hoặc giáo viên đã chọn." : "Giáo viên gửi riêng cho học sinh lớp mình và phụ huynh của các em."}
              </p>
            </div>
          )}

          <div>
            <div className="flex justify-between items-baseline">
              <label className={labelCls}>Tiêu đề</label>
              <span className="text-xs text-slate-400 tabular-nums">{form.title.length}/120</span>
            </div>
            <input value={form.title} onChange={setField("title")} placeholder="Ví dụ: 📢 Thông báo nghỉ học ngày mai" maxLength={120} className={inputCls} required />
          </div>
          <div>
            <div className="flex justify-between items-baseline">
              <label className={labelCls}>Nội dung</label>
              <span className="text-xs text-slate-400 tabular-nums">{form.message.length}/1000</span>
            </div>
            <textarea value={form.message} onChange={setField("message")} placeholder="Nội dung thông báo gửi tới người nhận..." rows={5} maxLength={1000} className={`${inputCls} resize-y`} required />
          </div>
          <div>
            <label className={labelCls}>Link khi bấm vào thông báo (không bắt buộc)</label>
            <input value={form.link} onChange={setField("link")} placeholder="Ví dụ: #/parent/assignments" className={inputCls} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Hẹn giờ gửi (để trống = gửi ngay)</label>
              <input type="datetime-local" value={form.scheduleAt} onChange={setField("scheduleAt")} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Lặp lại</label>
              <select value={form.repeat} onChange={setField("repeat")} disabled={!form.scheduleAt} className={inputCls}>
                <option value="none">Không lặp</option>
                <option value="weekly">Hằng tuần (cùng giờ, cùng thứ)</option>
              </select>
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-4 space-y-3">
          <div className="rounded-[2rem] bg-slate-900 p-3">
            <div className="rounded-[1.5rem] bg-gradient-to-b from-blue-200 to-indigo-100 px-3 py-5 min-h-[300px]">
              <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 mb-4">
                <Smartphone className="w-3.5 h-3.5" /> Xem trước trên điện thoại
              </p>
              <div className="rounded-2xl bg-white/90 p-3 break-words">
                <p className="text-sm font-bold text-slate-900">{form.title || "Tiêu đề thông báo"}</p>
                <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap line-clamp-6">{form.message || "Nội dung bạn nhập sẽ hiện ở đây."}</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-slate-500 text-center">Gửi tới: <b className="text-slate-800">{target}</b></p>
          {formError && <p role="alert" className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm font-semibold">{formError}</p>}
          <button type="submit"
            disabled={busy || (audience?.needsClass && !form.classId) || (audience?.needsUser && recipients.length === 0)}
            className="w-full inline-flex justify-center items-center gap-2 py-3 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition disabled:opacity-50">
            {form.scheduleAt ? <CalendarClock className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            {busy ? "Đang xử lý..." : form.scheduleAt ? "Hẹn giờ gửi" : "Gửi thông báo"}
          </button>
        </aside>
      </form>

      <section className={panelCls}>
        <div className="flex flex-wrap items-center gap-2 px-5 border-b border-slate-200">
          {[["history", "Đã gửi", History, history.length], ["scheduled", "Đang hẹn giờ", CalendarClock, scheduled.length]].map(([id, label, Icon, count]) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
              className={`flex items-center gap-2 py-3.5 px-2 -mb-px border-b-2 text-sm font-bold ${tab === id ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <Icon className="w-4 h-4" /> {label}
              <span className="px-1.5 rounded-md bg-slate-100 text-xs text-slate-600">{count}</span>
            </button>
          ))}
          {tab === "history" && history.length > 0 && (
            <div className="ml-auto flex items-center gap-3 py-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 cursor-pointer">
                <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="w-4 h-4 accent-blue-600" />
                Chọn tất cả
              </label>
              <button type="button" disabled={selectedIds.size === 0 || deleting} onClick={() => askDeleteBroadcasts([...selectedIds])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 disabled:opacity-40">
                <Trash2 className="w-3.5 h-3.5" /> {deleting ? "Đang xoá..." : `Xoá đã chọn (${selectedIds.size})`}
              </button>
            </div>
          )}
        </div>

        <div className="px-5 divide-y divide-slate-100">
          {tab === "history" && history.length === 0 && (
            <EmptyState title="Chưa gửi thông báo nào" subtitle="Các lượt gửi sẽ hiện ở đây kèm số người đã nhận." />
          )}
          {tab === "history" && history.map((h) => {
            const Icon = AUDIENCE_BY_ID[h.audience]?.icon || Megaphone;
            return (
              <div key={h.id} className="py-4 flex gap-3">
                <input type="checkbox" aria-label={`Chọn thông báo ${h.title}`} checked={selectedIds.has(h.id)} onChange={() => toggleSelected(h.id)} className="w-4 h-4 mt-2.5 shrink-0 accent-blue-600" />
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-slate-900">{h.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5 whitespace-pre-wrap">{h.message}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-400">
                    <span className="font-semibold text-blue-700">{[AUDIENCE_BY_ID[h.audience]?.label || h.audience, h.className, h.recipientLabel].filter(Boolean).join(", ")}</span>
                    <span>{h.sentCount} người nhận</span>
                    <span>{fmt(h.createdAt)}</span>
                    {h.fromName && <span>Người gửi: {h.fromName}</span>}
                  </div>
                </div>
                <button type="button" aria-label={`Xoá thông báo ${h.title}`} disabled={deleting} onClick={() => askDeleteBroadcasts([h.id])}
                  className="shrink-0 self-start p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}

          {tab === "scheduled" && scheduled.length === 0 && (
            <EmptyState title="Chưa có lịch gửi" subtitle="Chọn giờ ở mục “Hẹn giờ gửi” để tạo lịch." />
          )}
          {tab === "scheduled" && scheduled.map((item) => (
            <div key={item.id} className="py-4 flex gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0"><CalendarClock className="w-4 h-4" /></div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-slate-900">{item.payload?.title}</p>
                <p className="text-sm text-slate-500 mt-0.5 whitespace-pre-wrap">{item.payload?.message}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-400">
                  <span className="font-semibold text-amber-700">{AUDIENCE_BY_ID[item.payload?.audience]?.label || item.payload?.audience}</span>
                  <span>Gửi lúc {fmt(item.sendAt)}</span>
                  {item.repeat === "weekly" && <span>Lặp hằng tuần</span>}
                </div>
              </div>
              <button type="button" onClick={() => cancelScheduled(item)} className="shrink-0 self-start px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100">
                Huỷ lịch
              </button>
            </div>
          ))}
        </div>
      </section>

      <ConfirmModal
        open={pendingDeleteIds.length > 0}
        title={pendingDeleteIds.length === 1 ? "Xoá thông báo" : `Xoá ${pendingDeleteIds.length} thông báo`}
        message={deleteError || (pendingDeleteIds.length === 1
          ? "Xoá thông báo này khỏi lịch sử và hộp thư người nhận?"
          : `Xoá ${pendingDeleteIds.length} thông báo đã chọn khỏi lịch sử và hộp thư người nhận?`)}
        confirmLabel={deleting ? "Đang xoá..." : "Xoá"}
        onConfirm={deleteBroadcasts}
        onClose={() => { if (!deleting) { setPendingDeleteIds([]); setDeleteError(""); } }}
      />
    </div>
  );
}
/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { BellRing, Send, History, Search, X, Trash2, Clock } from "lucide-react";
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
  { id: "user", label: "Cá nhân (chọn từng người)", needsUser: true },
  { id: "class-students", label: "Học sinh của lớp", needsClass: true },
  { id: "class-parents", label: "Phụ huynh của lớp", needsClass: true },
  { id: "all-students", label: "Tất cả học sinh", adminOnly: true },
  { id: "all-parents", label: "Tất cả phụ huynh", adminOnly: true },
  { id: "all-teachers", label: "Tất cả giáo viên", adminOnly: true },
  { id: "everyone", label: "Toàn trường (HS + phụ huynh + GV)", adminOnly: true },
];
const AUDIENCE_LABEL = Object.fromEntries(AUDIENCES.map((a) => [a.id, a.label]));

const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#3B82F6] transition-colors";
const labelCls = "block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5";
const cardCls = "bg-white rounded-2xl border border-slate-200 shadow-sm";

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

  const audience = AUDIENCES.find((a) => a.id === form.audience);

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
        if (showToast) showToast(`Đã hẹn gửi lúc ${new Date(item.sendAt).toLocaleString("vi-VN")}${item.repeat === "weekly" ? " (lặp hằng tuần)" : ""}`, "success");
        setScheduled((list) => [...list, item].sort((a, b) => a.sendAt.localeCompare(b.sendAt)));
      } else {
        const record = await adminNotifyApi.sendBroadcast(payload);
        if (showToast) showToast(`Đã gửi thông báo tới ${record.sentCount} người`, "success");
        setHistory((h) => [record, ...h]);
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

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
          <BellRing className="w-5 h-5 text-[#3B82F6]" /> Trung tâm gửi thông báo
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Gửi thông báo tới hộp thư + điện thoại của người nhận.
          {isAdmin ? " Bạn gửi được cho mọi lớp và toàn trường." : " Giáo viên gửi cho lớp mình phụ trách; gửi toàn trường là quyền của quản trị viên."}
        </p>
      </div>

      <form onSubmit={submit} className={`${cardCls} p-5 space-y-4`}>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Gửi tới</label>
            <select
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
              className={inputCls}
            >
              {AUDIENCES.filter((a) => isAdmin || !a.adminOnly).map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
          </div>
          {audience?.needsUser && (
            <div>
              <label className={labelCls}>Người nhận (tìm theo tên)</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={userSearch.query}
                  onChange={(e) => userSearch.onQueryChange(e.target.value)}
                  placeholder="Nhập tên hoặc tên đăng nhập…"
                  className={`${inputCls} pl-9`}
                />
              </div>
              {recipients.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {recipients.map((u) => (
                    <span key={u.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                      {u.name || u.username} · {ROLE_LABELS[u.role] || u.role}
                      <button type="button" aria-label={`Bỏ ${u.name || u.username}`} onClick={() => setRecipients(recipients.filter((x) => x.id !== u.id))}>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {userSearch.query.trim().length >= 2 && (
                <div className="mt-2 rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {userSearch.searching && <p className="px-3 py-2.5 text-sm text-slate-400">Đang tìm…</p>}
                  {!userSearch.searching && userSearch.results.length === 0 && (
                    <p className="px-3 py-2.5 text-sm text-slate-400">Không tìm thấy người nào khớp.</p>
                  )}
                  {userSearch.results.map((u) => {
                    const picked = recipients.some((x) => x.id === u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        disabled={picked}
                        onClick={() => { setRecipients([...recipients, u]); userSearch.reset(); }}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-slate-50 disabled:opacity-50"
                      >
                        <span className="font-semibold text-[#1E293B]">{u.name || u.username}</span>
                        <span className="text-xs text-slate-400">@{u.username} · {ROLE_LABELS[u.role] || u.role}</span>
                        <span className="ml-auto text-xs font-bold text-[#3B82F6]">{picked ? "Đã chọn" : "Chọn"}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="text-xs text-slate-400 mt-1.5">
                {isAdmin ? "Gửi riêng cho từng học sinh/phụ huynh/giáo viên đã chọn." : "Giáo viên gửi riêng cho học sinh lớp mình và phụ huynh của các em."}
              </p>
            </div>
          )}
          {audience?.needsClass && (
            <div>
              <label className={labelCls}>Lớp</label>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
                className={inputCls}
              >
                {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className={labelCls}>Tiêu đề</label>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Ví dụ: 📢 Thông báo nghỉ học ngày mai"
            maxLength={120}
            className={inputCls}
            required
          />
        </div>
        <div>
          <label className={labelCls}>Nội dung</label>
          <textarea
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Nội dung thông báo gửi tới người nhận..."
            rows={4}
            maxLength={1000}
            className={`${inputCls} resize-y`}
            required
          />
        </div>
        <div>
          <label className={labelCls}>Link khi bấm vào thông báo (không bắt buộc)</label>
          <input
            value={form.link}
            onChange={(e) => setForm({ ...form, link: e.target.value })}
            placeholder="Ví dụ: #/parent/assignments"
            className={inputCls}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Hẹn giờ gửi (để trống = gửi ngay)</label>
            <input
              type="datetime-local"
              value={form.scheduleAt}
              onChange={(e) => setForm({ ...form, scheduleAt: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Lặp lại</label>
            <select
              value={form.repeat}
              onChange={(e) => setForm({ ...form, repeat: e.target.value })}
              disabled={!form.scheduleAt}
              className={inputCls}
            >
              <option value="none">Không lặp</option>
              <option value="weekly">Hằng tuần (cùng giờ, cùng thứ)</option>
            </select>
          </div>
        </div>

        {formError && (
          <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{formError}</p>
        )}
        <button
          type="submit"
          disabled={busy || (audience?.needsClass && !form.classId) || (audience?.needsUser && recipients.length === 0)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] transition-colors disabled:opacity-50"
        >
          <Send className="w-4 h-4" /> {busy ? "Đang xử lý..." : form.scheduleAt ? "Hẹn giờ gửi" : "Gửi thông báo"}
        </button>
      </form>

      {scheduled.length > 0 && (
        <div className={`${cardCls} p-5`}>
          <h2 className="font-bold text-[#1E293B] flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-slate-400" /> Đang hẹn giờ ({scheduled.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {scheduled.map((item) => (
              <div key={item.id} className="py-3 flex gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm text-[#1E293B]">{item.payload?.title}</p>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                      {AUDIENCE_LABEL[item.payload?.audience] || item.payload?.audience}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Gửi lúc {new Date(item.sendAt).toLocaleString("vi-VN")}{item.repeat === "weekly" ? " · lặp hằng tuần" : ""}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5 whitespace-pre-wrap">{item.payload?.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => cancelScheduled(item)}
                  className="shrink-0 self-start px-3 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                >
                  Huỷ lịch
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={`${cardCls} p-5`}>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <h2 className="font-bold text-[#1E293B] flex items-center gap-2">
            <History className="w-4 h-4 text-slate-400" /> Lịch sử đã gửi
          </h2>
          {history.length > 0 && (
            <div className="ml-auto flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 cursor-pointer">
                <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="w-4 h-4 accent-[#3B82F6]" />
                Chọn tất cả
              </label>
              <button
                type="button"
                disabled={selectedIds.size === 0 || deleting}
                onClick={() => askDeleteBroadcasts([...selectedIds])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" /> {deleting ? "Đang xoá..." : `Xoá đã chọn (${selectedIds.size})`}
              </button>
            </div>
          )}
        </div>
        {history.length === 0 && (
          <EmptyState title="Chưa gửi thông báo nào" subtitle="Các lượt gửi sẽ hiện ở đây kèm số người đã nhận." />
        )}
        <div className="divide-y divide-slate-100">
          {history.map((h) => (
            <div key={h.id} className="py-3 flex gap-3">
              <input
                type="checkbox"
                aria-label={`Chọn thông báo ${h.title}`}
                checked={selectedIds.has(h.id)}
                onChange={() => toggleSelected(h.id)}
                className="w-4 h-4 mt-1 shrink-0 accent-[#3B82F6]"
              />
              <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-sm text-[#1E293B]">{h.title}</p>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {AUDIENCE_LABEL[h.audience] || h.audience}{h.className ? ` · ${h.className}` : ""}{h.recipientLabel ? ` · ${h.recipientLabel}` : ""}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {h.sentCount} người nhận · {new Date(h.createdAt).toLocaleString("vi-VN")}
                  {h.fromName ? ` · ${h.fromName}` : ""}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5 whitespace-pre-wrap">{h.message}</p>
              </div>
              <button
                type="button"
                aria-label={`Xoá thông báo ${h.title}`}
                disabled={deleting}
                onClick={() => askDeleteBroadcasts([h.id])}
                className="shrink-0 self-start p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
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

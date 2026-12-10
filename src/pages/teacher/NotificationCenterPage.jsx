/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { BellRing, Send, History } from "lucide-react";
import { classService } from "../../services/api.js";
import { adminNotifyApi } from "../../services/adminNotifyApi.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import { Loader, EmptyState, ErrorState } from "../../components/ui";

// Trung tâm gửi thông báo (Nguyên giao 2026-12-11): admin/giáo viên gửi
// thông báo tới học sinh/phụ huynh của một lớp hoặc toàn trường; lịch sử
// các lượt đã gửi nằm ngay dưới. Backend chặn phạm vi: giáo viên chỉ lớp
// mình phụ trách, toàn trường chỉ admin.

const AUDIENCES = [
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
  const [form, setForm] = useState({ audience: "class-students", classId: "", title: "", message: "", link: "" });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cls, hist] = await Promise.all([
        classService.list().catch(() => []),
        adminNotifyApi.listBroadcasts(),
      ]);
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

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const record = await adminNotifyApi.sendBroadcast({
        audience: form.audience,
        classId: audience?.needsClass ? form.classId : undefined,
        title: form.title.trim(),
        message: form.message.trim(),
        link: form.link.trim() || undefined,
      });
      if (showToast) showToast(`Đã gửi thông báo tới ${record.sentCount} người`, "success");
      setForm((f) => ({ ...f, title: "", message: "", link: "" }));
      setHistory((h) => [record, ...h]);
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

        {formError && (
          <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">{formError}</p>
        )}
        <button
          type="submit"
          disabled={busy || (audience?.needsClass && !form.classId)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] transition-colors disabled:opacity-50"
        >
          <Send className="w-4 h-4" /> {busy ? "Đang gửi..." : "Gửi thông báo"}
        </button>
      </form>

      <div className={`${cardCls} p-5`}>
        <h2 className="font-bold text-[#1E293B] flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-slate-400" /> Lịch sử đã gửi
        </h2>
        {history.length === 0 && (
          <EmptyState title="Chưa gửi thông báo nào" subtitle="Các lượt gửi sẽ hiện ở đây kèm số người đã nhận." />
        )}
        <div className="divide-y divide-slate-100">
          {history.map((h) => (
            <div key={h.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-sm text-[#1E293B]">{h.title}</p>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {AUDIENCE_LABEL[h.audience] || h.audience}{h.className ? ` · ${h.className}` : ""}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {h.sentCount} người nhận · {new Date(h.createdAt).toLocaleString("vi-VN")}
                  {h.fromName ? ` · ${h.fromName}` : ""}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5 whitespace-pre-wrap">{h.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

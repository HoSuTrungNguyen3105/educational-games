/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback } from "react";
import { NotebookPen, FileText, MessageCircle, Send, Check, X } from "lucide-react";
import { classService } from "../../services/api.js";
import { contactBookApi } from "../../services/parentApi.js";
import { Loader, EmptyState, ErrorState } from "../../components/ui";

// Sổ liên lạc điện tử phía giáo viên (Nguyên giao 2026-12-20): duyệt đơn
// xin nghỉ của phụ huynh, trả lời tin nhắn, viết nhận xét cho từng học sinh.
// Backend chặn phạm vi: giáo viên chỉ lớp mình phụ trách, admin tất cả.

const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#3B82F6] transition-colors";
const cardCls = "bg-white rounded-2xl border border-slate-200 shadow-sm";
const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Đã duyệt", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Từ chối", cls: "bg-red-100 text-red-700" },
};

export default function ContactBookPage({ showToast }) {
  const [tab, setTab] = useState("leave");
  const [leave, setLeave] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [lv, ib, cls] = await Promise.all([
        contactBookApi.leaveRequests(),
        contactBookApi.inbox().catch(() => []),
        classService.list().catch(() => []),
      ]);
      setLeave(Array.isArray(lv) ? lv : []);
      setInbox(Array.isArray(ib) ? ib : []);
      setClasses(Array.isArray(cls) ? cls : cls?.items || []);
    } catch (e) {
      setError(e.message || "Không tải được sổ liên lạc.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pendingCount = leave.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
          <NotebookPen className="w-5 h-5 text-[#3B82F6]" /> Sổ liên lạc
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Đơn xin nghỉ, tin nhắn phụ huynh và nhận xét học sinh của các lớp bạn phụ trách.
        </p>
      </div>

      <div className="flex gap-2">
        {[
          { id: "leave", label: `Đơn xin nghỉ${pendingCount ? ` (${pendingCount} chờ)` : ""}`, icon: FileText },
          { id: "messages", label: "Tin nhắn phụ huynh", icon: MessageCircle },
          { id: "comments", label: "Nhận xét học sinh", icon: NotebookPen },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-colors ${tab === t.id ? "bg-[#3B82F6] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader label="Đang tải sổ liên lạc..." /></div>
      ) : error ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : (
        <>
          {tab === "leave" && <LeaveTab leave={leave} reload={load} showToast={showToast} />}
          {tab === "messages" && <MessagesTab inbox={inbox} showToast={showToast} />}
          {tab === "comments" && <CommentsTab classes={classes} showToast={showToast} />}
        </>
      )}
    </div>
  );
}

function LeaveTab({ leave, reload, showToast }) {
  const [busyId, setBusyId] = useState("");
  async function decide(item, approve) {
    setBusyId(item.id);
    try {
      await contactBookApi.decideLeave(item.id, approve);
      showToast?.(approve ? "Đã duyệt đơn, ghi vắng có phép vào điểm danh" : "Đã từ chối đơn xin nghỉ", "success");
      reload();
    } catch (e) {
      showToast?.(e.message || "Xử lý đơn thất bại", "error");
    } finally { setBusyId(""); }
  }
  return (
    <div className={`${cardCls} p-5`}>
      {leave.length === 0 ? (
        <EmptyState title="Chưa có đơn xin nghỉ nào" subtitle="Phụ huynh gửi đơn từ trang Phụ huynh sẽ hiện ở đây để bạn duyệt." />
      ) : (
        <div className="divide-y divide-slate-100">
          {leave.map((r) => (
            <div key={r.id} className="py-3 flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#1E293B]">{r.studentName}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${LEAVE_META[r.status]?.cls}`}>
                    {LEAVE_META[r.status]?.label || r.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    {r.dateFrom === r.dateTo ? r.dateFrom : `${r.dateFrom} → ${r.dateTo}`}
                    {r.parentName ? ` · phụ huynh ${r.parentName}` : ""}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">{r.reason}</p>
              </div>
              {r.status === "pending" && (
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => decide(r, true)} disabled={busyId === r.id}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50">
                    <Check className="w-3.5 h-3.5" /> Duyệt
                  </button>
                  <button onClick={() => decide(r, false)} disabled={busyId === r.id}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 disabled:opacity-50">
                    <X className="w-3.5 h-3.5" /> Từ chối
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MessagesTab({ inbox, showToast }) {
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const openThread = useCallback(async (item) => {
    setActive(item);
    try {
      setMessages(await contactBookApi.studentMessages(item.studentId));
    } catch (e) {
      showToast?.(e.message || "Không tải được tin nhắn", "error");
    }
  }, [showToast]);

  async function submit(e) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    setBusy(true);
    try {
      await contactBookApi.sendStudentMessage(active.studentId, text.trim());
      setText("");
      setMessages(await contactBookApi.studentMessages(active.studentId));
    } catch (err) {
      showToast?.(err.message || "Gửi tin nhắn thất bại", "error");
    } finally { setBusy(false); }
  }

  if (!inbox.length) {
    return (
      <div className={`${cardCls} p-5`}>
        <EmptyState title="Chưa có tin nhắn phụ huynh nào" subtitle="Phụ huynh nhắn từ trang Phụ huynh sẽ hiện ở đây theo từng học sinh." />
      </div>
    );
  }
  return (
    <div className="grid sm:grid-cols-[240px_1fr] gap-4 items-start">
      <div className={`${cardCls} p-2`}>
        {inbox.map((item) => (
          <button key={item.studentId} onClick={() => openThread(item)}
            className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors ${active?.studentId === item.studentId ? "bg-blue-50" : "hover:bg-slate-50"}`}>
            <p className="font-semibold text-sm text-[#1E293B]">{item.studentName}</p>
            <p className="text-xs text-slate-400 truncate">
              {item.lastFromRole === "parent" ? "Phụ huynh: " : "Bạn: "}{item.lastMessage}
            </p>
          </button>
        ))}
      </div>
      <div className={`${cardCls} p-5`}>
        {!active ? (
          <EmptyState title="Chọn một học sinh" subtitle="Chọn học sinh bên trái để xem và trả lời tin nhắn của phụ huynh." />
        ) : (
          <>
            <h2 className="font-bold text-[#1E293B] mb-3">Phụ huynh của {active.studentName}</h2>
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.fromRole === "teacher" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.fromRole === "teacher" ? "bg-[#3B82F6] text-white" : "bg-slate-100 text-[#1E293B]"}`}>
                    <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                    <p className={`text-[11px] mt-1 ${m.fromRole === "teacher" ? "text-white/70" : "text-slate-400"}`}>
                      {m.fromRole === "teacher" ? "Bạn" : m.fromName || "Phụ huynh"} · {new Date(m.createdAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={submit} className="flex gap-2 mt-4">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
                placeholder="Trả lời phụ huynh..." className={inputCls} />
              <button type="submit" disabled={busy || !text.trim()}
                className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] disabled:opacity-50">
                <Send className="w-4 h-4" /> Gửi
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function CommentsTab({ classes, showToast }) {
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!classId) { setStudents([]); return; }
    classService.getStudents(classId)
      .then((list) => {
        const arr = Array.isArray(list) ? list : list?.items || [];
        setStudents(arr);
        setStudentId(arr[0]?.id || "");
      })
      .catch(() => setStudents([]));
  }, [classId]);

  const loadComments = useCallback(async () => {
    if (!studentId) { setComments([]); return; }
    try {
      setComments(await contactBookApi.studentComments(studentId));
    } catch { setComments([]); }
  }, [studentId]);

  useEffect(() => { loadComments(); }, [loadComments]);

  async function submit(e) {
    e.preventDefault();
    if (!studentId || !content.trim()) return;
    setBusy(true);
    try {
      await contactBookApi.createComment(studentId, content.trim());
      showToast?.("Đã gửi nhận xét tới phụ huynh", "success");
      setContent("");
      loadComments();
    } catch (err) {
      showToast?.(err.message || "Gửi nhận xét thất bại", "error");
    } finally { setBusy(false); }
  }

  return (
    <div className={`${cardCls} p-5 space-y-4`}>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Lớp</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
            {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Học sinh</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
            {students.length === 0 && <option value="">Lớp chưa có học sinh</option>}
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <textarea required rows={3} maxLength={1000} value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nhận xét về học tập, chuyên cần, thái độ của học sinh... Phụ huynh sẽ nhận thông báo ngay."
          className={`${inputCls} resize-y`} />
        <button type="submit" disabled={busy || !studentId || !content.trim()}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] disabled:opacity-50">
          <Send className="w-4 h-4" /> {busy ? "Đang gửi..." : "Gửi nhận xét"}
        </button>
      </form>
      {comments.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-bold text-[#1E293B]">Nhận xét đã gửi</h3>
          {comments.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-sm text-[#1E293B] whitespace-pre-wrap">{c.content}</p>
              <p className="text-xs text-slate-400 mt-2">{c.teacherName || "Giáo viên"} · {new Date(c.createdAt).toLocaleString("vi-VN")}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

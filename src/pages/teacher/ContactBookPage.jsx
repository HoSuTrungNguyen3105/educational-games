/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  NotebookPen, FileText, MessageCircle, Send, Check, X, Search, UserPlus,
  CheckCircle2, RotateCcw, UserRoundCheck,
} from "lucide-react";
import { classService, statsService } from "../../services/api.js";
import { contactBookApi } from "../../services/parentApi.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import { Loader, EmptyState, ErrorState } from "../../components/ui";

// Sổ liên lạc điện tử phía giáo viên/admin: duyệt đơn xin nghỉ của phụ
// huynh, trả lời tin nhắn theo từng phụ huynh của từng em, viết nhận xét.
// Backend chặn phạm vi: giáo viên chỉ lớp mình phụ trách, admin tất cả;
// phụ huynh chỉ thấy con đã liên kết (trang phụ huynh riêng).
// ParentMessagesPanel được dùng lại ở Trung tâm liên lạc (tab Tin nhắn
// phụ huynh) để không có hai bản sao giao diện/logic.

const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#3B82F6] transition-colors";
const cardCls = "bg-white rounded-2xl border border-slate-200 shadow-sm";
const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Đã duyệt", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Từ chối", cls: "bg-red-100 text-red-700" },
};

/** Chuẩn ngày hiển thị dd/MM/yyyy (nhận cả "yyyy-MM-dd" lẫn ISO đầy đủ). */
export function fmtDate(value) {
  if (!value) return "—";
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m && String(value).length <= 10) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
export function fmtDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}
const norm = (v) => String(v || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase();
const matches = (q, ...values) => !q || values.some((v) => norm(v).includes(norm(q)));
const sameLocalDay = (iso, day) => {
  if (!day) return true;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return local === day;
};

function FilterBar({ search, setSearch, searchPlaceholder, children }) {
  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder} className={`${inputCls} pl-9`} />
      </div>
      {children}
    </div>
  );
}
const selectCls = "px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#3B82F6]";

export default function ContactBookPage({ showToast, initialTab = "leave" }) {
  const user = useUserAuthStore((s) => s.user);
  const [tab, setTab] = useState(initialTab);
  const [leave, setLeave] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Số đơn chờ duyệt CHÍNH XÁC từ metricsService (list đơn bị cắt 100 bản
  // ghi nên đếm trên list sẽ thiếu khi đơn chờ vượt trần). Chỉ số liệu,
  // không đổi logic duyệt đơn/tin nhắn.
  const [pendingExact, setPendingExact] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const [lv, ib, cls, todo] = await Promise.all([
        contactBookApi.leaveRequests(),
        contactBookApi.inbox().catch(() => []),
        classService.list().catch(() => []),
        statsService.todoCounts().catch(() => null),
      ]);
      setPendingExact(typeof todo?.leavePending === "number" ? todo.leavePending : null);
      setLeave(Array.isArray(lv) ? lv : []);
      setInbox(Array.isArray(ib) ? ib : []);
      setClasses(Array.isArray(cls) ? cls : cls?.items || []);
    } catch (e) {
      setError(e.message || "Không tải được sổ liên lạc.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pendingCount = pendingExact ?? leave.filter((r) => r.status === "pending").length;
  const unreadCount = inbox.reduce((sum, t) => sum + (t.unreadCount || 0), 0);
  const badge = (n, tone) => n > 0 && (
    <span className={`min-w-[20px] h-5 px-1 rounded-full text-[11px] font-bold inline-flex items-center justify-center ${tone}`}>{n}</span>
  );

  return (
    <div className="space-y-4 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
          <NotebookPen className="w-5 h-5 text-[#3B82F6]" /> Sổ liên lạc
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Đơn xin nghỉ, tin nhắn phụ huynh và nhận xét học sinh
          {user?.role === "admin" ? " của mọi lớp." : " của các lớp bạn phụ trách."}
          {" "}Số chờ duyệt đếm toàn bộ đơn chờ trong phạm vi này.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "leave", label: "Đơn xin nghỉ", icon: FileText, count: pendingCount, tone: "bg-amber-500 text-white" },
          { id: "messages", label: "Tin nhắn phụ huynh", icon: MessageCircle, count: unreadCount, tone: "bg-red-500 text-white" },
          { id: "comments", label: "Nhận xét học sinh", icon: NotebookPen, count: 0, tone: "" },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-colors ${tab === t.id ? "bg-[#3B82F6] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
            <t.icon className="w-4 h-4" /> {t.label} {badge(t.count, tab === t.id ? "bg-white text-[#2563EB]" : t.tone)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center"><Loader label="Đang tải sổ liên lạc..." /></div>
      ) : error ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : (
        <>
          {tab === "leave" && <LeaveTab leave={leave} classes={classes} reload={() => load(true)} showToast={showToast} />}
          {tab === "messages" && (
            <ParentMessagesPanel inbox={inbox} classes={classes} user={user} reload={() => load(true)} showToast={showToast} />
          )}
          {tab === "comments" && <CommentsTab classes={classes} showToast={showToast} />}
        </>
      )}
    </div>
  );
}

function LeaveTab({ leave, classes, reload, showToast }) {
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [status, setStatus] = useState("all");
  const [day, setDay] = useState("");

  const filtered = useMemo(() => leave
    .filter((r) => matches(search, r.studentName, r.parentName, r.reason, r.className))
    .filter((r) => !classId || r.classId === classId)
    .filter((r) => status === "all" || r.status === status)
    .filter((r) => !day || (r.dateFrom <= day && day <= r.dateTo))
    .sort((a, b) => (a.status === "pending") === (b.status === "pending")
      ? String(b.createdAt).localeCompare(String(a.createdAt))
      : a.status === "pending" ? -1 : 1),
  [leave, search, classId, status, day]);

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
    <div className="space-y-3">
      <FilterBar search={search} setSearch={setSearch} searchPlaceholder="Tìm học sinh, phụ huynh, lý do...">
        <select value={classId} onChange={(e) => setClassId(e.target.value)} className={selectCls} aria-label="Lọc theo lớp">
          <option value="">Mọi lớp</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls} aria-label="Lọc theo trạng thái">
          <option value="all">Mọi trạng thái</option>
          <option value="pending">Chờ duyệt</option>
          <option value="approved">Đã duyệt</option>
          <option value="rejected">Từ chối</option>
        </select>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={selectCls}
          aria-label="Lọc đơn có ngày nghỉ này" title="Đơn có ngày nghỉ này" />
      </FilterBar>
      <div className={`${cardCls} p-5`}>
        {filtered.length === 0 ? (
          <EmptyState title={leave.length ? "Không có đơn nào khớp bộ lọc" : "Chưa có đơn xin nghỉ nào"}
            subtitle={leave.length ? "Thử xoá bớt điều kiện lọc." : "Phụ huynh gửi đơn từ trang Phụ huynh sẽ hiện ở đây để bạn duyệt."} />
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#1E293B]">{r.studentName}</span>
                    {r.className && <span className="text-xs text-slate-400">Lớp {r.className}</span>}
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${LEAVE_META[r.status]?.cls || "bg-slate-100 text-slate-600"}`}>
                      {LEAVE_META[r.status]?.label || r.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">{r.reason}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Nghỉ {r.dateFrom === r.dateTo ? fmtDate(r.dateFrom) : `${fmtDate(r.dateFrom)} → ${fmtDate(r.dateTo)}`}
                    {r.parentName ? ` · phụ huynh ${r.parentName}` : ""}
                    {r.createdAt ? ` · gửi ${fmtDateTime(r.createdAt)}` : ""}
                    {r.decidedByName ? ` · xử lý bởi ${r.decidedByName}` : ""}
                  </p>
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
    </div>
  );
}

/**
 * Tin nhắn phụ huynh theo từng luồng (học sinh × phụ huynh): chưa đọc thật,
 * đã xử lý, giao việc, và nhắn riêng phụ huynh của bất kỳ em nào trong
 * phạm vi (kể cả chưa từng nhắn) qua danh bạ học sinh.
 * Dùng ở Sổ liên lạc và Trung tâm liên lạc.
 */
export function ParentMessagesPanel({ inbox: inboxProp, classes: classesProp, user, reload: reloadProp, showToast, onCountsChange }) {
  const [localInbox, setLocalInbox] = useState(null);
  const [localClasses, setLocalClasses] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [handledFilter, setHandledFilter] = useState("all");
  const [day, setDay] = useState("");
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [directory, setDirectory] = useState([]);
  const [directoryQuery, setDirectoryQuery] = useState("");
  const [directoryLoading, setDirectoryLoading] = useState(false);

  const inbox = inboxProp ?? localInbox ?? [];
  const classes = classesProp ?? localClasses;

  const loadLocal = useCallback(async () => {
    try {
      const [ib, cls] = await Promise.all([
        contactBookApi.inbox(),
        classService.list().catch(() => []),
      ]);
      setLocalInbox(Array.isArray(ib) ? ib : []);
      setLocalClasses(Array.isArray(cls) ? cls : cls?.items || []);
    } catch (e) {
      setLocalInbox([]);
      showToast?.(e.message || "Không tải được tin nhắn phụ huynh", "error");
    }
  }, [showToast]);

  useEffect(() => { if (inboxProp === undefined) loadLocal(); }, [inboxProp, loadLocal]);
  const reload = reloadProp || loadLocal;

  useEffect(() => {
    onCountsChange?.({ unread: inbox.reduce((sum, t) => sum + (t.unreadCount || 0), 0) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inbox]);

  const filtered = useMemo(() => inbox
    .filter((t) => matches(search, t.studentName, t.parentName, t.lastMessage, t.className, t.assigneeName))
    .filter((t) => !classId || t.classId === classId)
    .filter((t) => handledFilter === "all" || (handledFilter === "handled") === Boolean(t.handled))
    .filter((t) => sameLocalDay(t.lastAt, day)),
  [inbox, search, classId, handledFilter, day]);

  const openThread = useCallback(async (item) => {
    setActive(item);
    setMessages([]);
    try {
      setMessages(await contactBookApi.studentMessages(item.studentId, item.parentId));
      if (item.unreadCount) reload();
    } catch (e) {
      showToast?.(e.message || "Không tải được tin nhắn", "error");
    }
  }, [reload, showToast]);

  async function submit(e) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    setBusy(true);
    try {
      await contactBookApi.sendStudentMessage(active.studentId, text.trim(), active.parentId);
      setText("");
      setMessages(await contactBookApi.studentMessages(active.studentId, active.parentId));
      reload();
    } catch (err) {
      showToast?.(err.message || "Gửi tin nhắn thất bại", "error");
    } finally { setBusy(false); }
  }

  async function patchThread(data, successText) {
    if (!active?.parentId) return;
    setBusy(true);
    try {
      const state = await contactBookApi.updateThread(active.studentId, { parentId: active.parentId, ...data });
      setActive((a) => ({ ...a, ...state }));
      showToast?.(successText, "success");
      reload();
    } catch (err) {
      showToast?.(err.message || "Cập nhật luồng thất bại", "error");
    } finally { setBusy(false); }
  }

  const loadDirectory = useCallback(async (q, cls) => {
    setDirectoryLoading(true);
    try {
      setDirectory(await contactBookApi.students({ q, classId: cls }));
    } catch (e) {
      setDirectory([]);
      showToast?.(e.message || "Không tải được danh bạ học sinh", "error");
    } finally { setDirectoryLoading(false); }
  }, [showToast]);

  useEffect(() => {
    if (!directoryOpen) return undefined;
    const t = setTimeout(() => loadDirectory(directoryQuery.trim(), classId), 300);
    return () => clearTimeout(t);
  }, [directoryOpen, directoryQuery, classId, loadDirectory]);

  const threadKeyOf = (t) => `${t.studentId}::${t.parentId || ""}`;
  const assignOptions = useMemo(() => {
    const list = [...(active?.assignees || [])];
    if (user?.id && !list.some((a) => a.id === user.id)) {
      list.unshift({ id: user.id, name: `${user.fullName || user.name || "Tôi"} (tôi)` });
    }
    return list;
  }, [active, user]);

  return (
    <div className="space-y-3">
      <FilterBar search={search} setSearch={setSearch} searchPlaceholder="Tìm học sinh, phụ huynh, nội dung...">
        <select value={classId} onChange={(e) => setClassId(e.target.value)} className={selectCls} aria-label="Lọc theo lớp">
          <option value="">Mọi lớp</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={handledFilter} onChange={(e) => setHandledFilter(e.target.value)} className={selectCls} aria-label="Lọc trạng thái xử lý">
          <option value="all">Mọi trạng thái</option>
          <option value="open">Chưa xử lý</option>
          <option value="handled">Đã xử lý</option>
        </select>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={selectCls}
          aria-label="Lọc theo ngày tin cuối" title="Ngày tin nhắn cuối" />
        <button type="button" onClick={() => setDirectoryOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3B82F6] text-white text-sm font-bold hover:bg-[#2563EB]">
          <UserPlus className="w-4 h-4" /> Nhắn phụ huynh học sinh
        </button>
      </FilterBar>

      {directoryOpen && (
        <div className={`${cardCls} p-4 space-y-3`}>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={directoryQuery} onChange={(e) => setDirectoryQuery(e.target.value)} autoFocus
              placeholder="Tìm học sinh trong phạm vi của bạn..." className={`${inputCls} pl-9`} />
          </div>
          {directoryLoading ? (
            <p className="text-sm text-slate-400">Đang tìm...</p>
          ) : directory.length === 0 ? (
            <p className="text-sm text-slate-400">Không có học sinh nào khớp.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {directory.map((st) => (
                <div key={st.studentId} className="py-2.5 flex flex-wrap items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-[#1E293B]">{st.studentName}</p>
                    <p className="text-xs text-slate-400">{st.className ? `Lớp ${st.className}` : "Chưa thuộc lớp"}</p>
                  </div>
                  {st.parents.length === 0 ? (
                    <span className="text-xs text-slate-400">Chưa có phụ huynh liên kết</span>
                  ) : st.parents.map((parent) => (
                    <button key={parent.id} type="button"
                      onClick={() => {
                        setDirectoryOpen(false);
                        openThread({
                          studentId: st.studentId, studentName: st.studentName,
                          parentId: parent.id, parentName: parent.name,
                          classId: st.classId, className: st.className,
                          assignees: st.assignees, handled: false, unreadCount: 0,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100">
                      <MessageCircle className="w-3.5 h-3.5" /> {parent.name}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-[280px_1fr] gap-4 items-start">
        <div className={`${cardCls} p-2 max-h-[70vh] overflow-y-auto`}>
          {filtered.length === 0 ? (
            <EmptyState title={inbox.length ? "Không có luồng nào khớp bộ lọc" : "Chưa có tin nhắn phụ huynh nào"}
              subtitle={inbox.length ? "Thử xoá bớt điều kiện lọc." : "Phụ huynh nhắn từ trang Phụ huynh sẽ hiện ở đây, hoặc bấm “Nhắn phụ huynh học sinh” để nhắn trước."} />
          ) : filtered.map((item) => (
            <button key={threadKeyOf(item)} onClick={() => openThread(item)}
              className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors ${active && threadKeyOf(active) === threadKeyOf(item) ? "bg-blue-50" : "hover:bg-slate-50"}`}>
              <span className="flex items-center gap-2">
                <span className="font-semibold text-sm text-[#1E293B] truncate flex-1">
                  {item.parentName || "Phụ huynh"} · {item.studentName}
                </span>
                {item.unreadCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                    {item.unreadCount}
                  </span>
                )}
              </span>
              <span className="block text-xs text-slate-400 truncate mt-0.5">
                {item.lastFromRole === "parent" ? `${item.parentName || "Phụ huynh"}: ` : "Bạn: "}{item.lastMessage}
              </span>
              <span className="flex flex-wrap gap-x-2 text-[11px] text-slate-400 mt-1">
                {item.className && <span>Lớp {item.className}</span>}
                <span>{fmtDateTime(item.lastAt)}</span>
                {item.handled
                  ? <span className="text-emerald-600 font-semibold">Đã xử lý{item.handledByName ? ` · ${item.handledByName}` : ""}</span>
                  : <span className="text-amber-600 font-semibold">Chưa xử lý</span>}
                {item.assigneeName && <span>· Giao: {item.assigneeName}</span>}
              </span>
            </button>
          ))}
        </div>

        <div className={`${cardCls} p-5`}>
          {!active ? (
            <EmptyState title="Chọn một luồng tin nhắn" subtitle="Chọn phụ huynh bên trái để xem, trả lời, đánh dấu đã xử lý hoặc giao việc." />
          ) : (
            <>
              <div className="flex flex-wrap items-start gap-3 mb-3">
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-[#1E293B]">
                    {active.parentName || "Phụ huynh"} — phụ huynh của {active.studentName}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {active.className ? `Lớp ${active.className} · ` : ""}
                    {active.handled
                      ? `Đã xử lý${active.handledByName ? ` bởi ${active.handledByName}` : ""}${active.handledAt ? ` lúc ${fmtDateTime(active.handledAt)}` : ""}`
                      : "Chưa xử lý"}
                    {active.assigneeName ? ` · Đang giao: ${active.assigneeName}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <UserRoundCheck className="w-4 h-4" /> Giao việc
                    <select value={active.assigneeId || ""} disabled={busy}
                      onChange={(e) => patchThread({ assigneeId: e.target.value || null },
                        e.target.value ? "Đã giao việc xử lý luồng này" : "Đã bỏ giao việc")}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none">
                      <option value="">Chưa giao</option>
                      {assignOptions.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </label>
                  {active.handled ? (
                    <button type="button" disabled={busy} onClick={() => patchThread({ handled: false }, "Đã mở lại luồng")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 disabled:opacity-50">
                      <RotateCcw className="w-3.5 h-3.5" /> Mở lại
                    </button>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => patchThread({ handled: true }, "Đã đánh dấu đã xử lý")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã xử lý
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
                {messages.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-6">Chưa có tin nhắn nào trong luồng này. Gửi lời nhắn đầu tiên ở ô bên dưới.</p>
                )}
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.fromRole === "teacher" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${m.fromRole === "teacher" ? "bg-[#3B82F6] text-white" : "bg-slate-100 text-[#1E293B]"}`}>
                      <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                      <p className={`text-[11px] mt-1 ${m.fromRole === "teacher" ? "text-white/70" : "text-slate-400"}`}>
                        {m.fromRole === "teacher" ? m.fromName || "Giáo viên" : m.fromName || active.parentName || "Phụ huynh"} · {fmtDateTime(m.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={submit} className="flex gap-2 mt-4">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
                  placeholder={`Trả lời ${active.parentName || "phụ huynh"}...`} className={inputCls} />
                <button type="submit" disabled={busy || !text.trim()}
                  className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#3B82F6] text-white text-sm font-bold rounded-full hover:bg-[#2563EB] disabled:opacity-50">
                  <Send className="w-4 h-4" /> Gửi
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function CommentsTab({ classes, showToast }) {
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [commentSearch, setCommentSearch] = useState("");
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

  const visibleStudents = useMemo(
    () => students.filter((s) => matches(studentSearch, s.name, s.fullName, s.username)),
    [students, studentSearch],
  );
  const visibleComments = useMemo(
    () => comments.filter((c) => matches(commentSearch, c.content, c.teacherName)),
    [comments, commentSearch],
  );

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
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Lớp</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
            {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Tìm học sinh</label>
          <input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Nhập tên học sinh..." className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Học sinh</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
            {visibleStudents.length === 0 && <option value="">Không có học sinh khớp</option>}
            {visibleStudents.map((s) => <option key={s.id} value={s.id}>{s.fullName || s.name}</option>)}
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
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-bold text-[#1E293B]">Nhận xét đã gửi</h3>
            <input value={commentSearch} onChange={(e) => setCommentSearch(e.target.value)}
              placeholder="Tìm trong nhận xét..." className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-[#3B82F6]" />
          </div>
          {visibleComments.length === 0 && <p className="text-sm text-slate-400">Không có nhận xét nào khớp.</p>}
          {visibleComments.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-sm text-[#1E293B] whitespace-pre-wrap">{c.content}</p>
              <p className="text-xs text-slate-400 mt-2">{c.teacherName || "Giáo viên"} · {fmtDateTime(c.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

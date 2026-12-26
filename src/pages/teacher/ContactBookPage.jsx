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
import { formatDateVN, formatDateTimeVN } from "../../lib/formatVi.js";

// Sổ liên lạc điện tử phía giáo viên/admin: duyệt đơn xin nghỉ của phụ
// huynh, trả lời tin nhắn theo từng phụ huynh của từng em, viết nhận xét.
// Backend chặn phạm vi: giáo viên chỉ lớp mình phụ trách, admin tất cả;
// phụ huynh chỉ thấy con đã liên kết (trang phụ huynh riêng).
// ParentMessagesPanel được dùng lại ở Trung tâm liên lạc (tab Tin nhắn
// phụ huynh) để không có hai bản sao giao diện/logic.

const inputCls = "edu-w-full edu-px-3-5 edu-py-2-5 edu-rounded-xl edu-border edu-border-slate-200 edu-bg-white edu-text-sm edu-outline-none edu-focus-border-3b82f6 edu-transition-colors";
const cardCls = "edu-bg-white edu-rounded-2xl edu-border edu-border-slate-200 edu-shadow-sm";
const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "edu-bg-amber-100 edu-text-amber-700" },
  approved: { label: "Đã duyệt", cls: "edu-bg-emerald-100 edu-text-emerald-700" },
  rejected: { label: "Từ chối", cls: "edu-bg-red-100 edu-text-red-700" },
};

/** Chuẩn ngày hiển thị dd/MM/yyyy (nhận cả "yyyy-MM-dd" lẫn ISO đầy đủ). */
export function fmtDate(value) {
  if (!value) return "—";
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m && String(value).length <= 10) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return formatDateVN(d);
}
export function fmtDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return formatDateTimeVN(d);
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
    <div className="edu-flex edu-flex-wrap edu-gap-2">
      <div className="edu-relative edu-flex-1 edu-min-w-200px">
        <Search className="edu-w-4 edu-h-4 edu-absolute edu-left-3 edu-top-1-2 edu-translate-y-1-2 edu-text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder} className={`${inputCls} edu-pl-9`} />
      </div>
      {children}
    </div>
  );
}
const selectCls = "edu-px-3 edu-py-2-5 edu-rounded-xl edu-border edu-border-slate-200 edu-bg-white edu-text-sm edu-outline-none edu-focus-border-3b82f6";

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
        classService.list() /* không nuốt lỗi thành []: hiện lỗi thật + Thử lại */,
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
    <span className={`edu-min-w-20px edu-h-5 edu-px-1 edu-rounded-full edu-text-11px edu-font-bold edu-inline-flex edu-items-center edu-justify-center ${tone}`}>{n}</span>
  );

  return (
    <div className="edu-space-y-4 edu-max-w-5xl">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b edu-flex edu-items-center edu-gap-2">
          <NotebookPen className="edu-w-5 edu-h-5 edu-text-3b82f6" /> Sổ liên lạc
        </h1>
        <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">
          Đơn xin nghỉ, tin nhắn phụ huynh và nhận xét học sinh
          {user?.role === "admin" ? " của mọi lớp." : " của các lớp bạn phụ trách."}
          {" "}Số chờ duyệt đếm toàn bộ đơn chờ trong phạm vi này.
        </p>
      </div>

      <div className="edu-flex edu-flex-wrap edu-gap-2">
        {[
          { id: "leave", label: "Đơn xin nghỉ", icon: FileText, count: pendingCount, tone: "edu-bg-amber-500 edu-text-white" },
          { id: "messages", label: "Tin nhắn phụ huynh", icon: MessageCircle, count: unreadCount, tone: "edu-bg-red-500 edu-text-white" },
          { id: "comments", label: "Nhận xét học sinh", icon: NotebookPen, count: 0, tone: "" },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2 edu-rounded-full edu-text-sm edu-font-bold edu-transition-colors ${tab === t.id ? "edu-bg-3b82f6 edu-text-white" : "edu-bg-white edu-border edu-border-slate-200 edu-text-slate-600 edu-hover-bg-slate-50"}`}>
            <t.icon className="edu-w-4 edu-h-4" /> {t.label} {badge(t.count, tab === t.id ? "edu-bg-white edu-text-2563eb" : t.tone)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="edu-py-16 edu-flex edu-justify-center"><Loader label="Đang tải sổ liên lạc..." /></div>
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
    <div className="edu-space-y-3">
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
      <div className={`${cardCls} edu-p-5`}>
        {filtered.length === 0 ? (
          <EmptyState title={leave.length ? "Không có đơn nào khớp bộ lọc" : "Chưa có đơn xin nghỉ nào"}
            subtitle={leave.length ? "Thử xoá bớt điều kiện lọc." : "Phụ huynh gửi đơn từ trang Phụ huynh sẽ hiện ở đây để bạn duyệt."} />
        ) : (
          <div className="edu-divide-y edu-divide-slate-100">
            {filtered.map((r) => (
              <div key={r.id} className="edu-py-3 edu-flex edu-flex-wrap edu-items-start edu-gap-3">
                <div className="edu-min-w-0-179d12 edu-flex-1">
                  <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                    <span className="edu-font-semibold edu-text-sm edu-text-1e293b">{r.studentName}</span>
                    {r.className && <span className="edu-text-xs edu-text-slate-400">Lớp {r.className}</span>}
                    <span className={`edu-px-2-5 edu-py-0-5 edu-rounded-full edu-text-xs edu-font-bold ${LEAVE_META[r.status]?.cls || "edu-bg-slate-100 edu-text-slate-600"}`}>
                      {LEAVE_META[r.status]?.label || r.status}
                    </span>
                  </div>
                  <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">{r.reason}</p>
                  <p className="edu-text-xs edu-text-slate-400 edu-mt-1-cc2c9a">
                    Nghỉ {r.dateFrom === r.dateTo ? fmtDate(r.dateFrom) : `${fmtDate(r.dateFrom)} → ${fmtDate(r.dateTo)}`}
                    {r.parentName ? ` · phụ huynh ${r.parentName}` : ""}
                    {r.createdAt ? ` · gửi ${fmtDateTime(r.createdAt)}` : ""}
                    {r.decidedByName ? ` · xử lý bởi ${r.decidedByName}` : ""}
                  </p>
                </div>
                {r.status === "pending" && (
                  <div className="edu-flex edu-gap-2 edu-shrink-0">
                    <button onClick={() => decide(r, true)} disabled={busyId === r.id}
                      className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3-5 edu-py-1-5 edu-rounded-full edu-bg-emerald-600 edu-text-white edu-text-xs edu-font-bold edu-hover-bg-emerald-700 edu-disabled-opacity-50">
                      <Check className="edu-w-3-5 edu-h-3-5" /> Duyệt
                    </button>
                    <button onClick={() => decide(r, false)} disabled={busyId === r.id}
                      className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3-5 edu-py-1-5 edu-rounded-full edu-bg-red-50 edu-text-red-600 edu-text-xs edu-font-bold edu-hover-bg-red-100 edu-disabled-opacity-50">
                      <X className="edu-w-3-5 edu-h-3-5" /> Từ chối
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
        classService.list() /* không nuốt lỗi thành []: hiện lỗi thật + Thử lại */,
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
    <div className="edu-space-y-3">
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
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2-5 edu-rounded-xl edu-bg-3b82f6 edu-text-white edu-text-sm edu-font-bold edu-hover-bg-2563eb">
          <UserPlus className="edu-w-4 edu-h-4" /> Nhắn phụ huynh học sinh
        </button>
      </FilterBar>

      {directoryOpen && (
        <div className={`${cardCls} edu-p-4 edu-space-y-3`}>
          <div className="edu-relative">
            <Search className="edu-w-4 edu-h-4 edu-absolute edu-left-3 edu-top-1-2 edu-translate-y-1-2 edu-text-slate-400" />
            <input value={directoryQuery} onChange={(e) => setDirectoryQuery(e.target.value)} autoFocus
              placeholder="Tìm học sinh trong phạm vi của bạn..." className={`${inputCls} edu-pl-9`} />
          </div>
          {directoryLoading ? (
            <p className="edu-text-sm edu-text-slate-400">Đang tìm...</p>
          ) : directory.length === 0 ? (
            <p className="edu-text-sm edu-text-slate-400">Không có học sinh nào khớp.</p>
          ) : (
            <div className="edu-divide-y edu-divide-slate-100 edu-max-h-72 edu-overflow-y-auto">
              {directory.map((st) => (
                <div key={st.studentId} className="edu-py-2-5 edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                  <div className="edu-min-w-0-179d12 edu-flex-1">
                    <p className="edu-font-semibold edu-text-sm edu-text-1e293b">{st.studentName}</p>
                    <p className="edu-text-xs edu-text-slate-400">{st.className ? `Lớp ${st.className}` : "Chưa thuộc lớp"}</p>
                  </div>
                  {st.parents.length === 0 ? (
                    <span className="edu-text-xs edu-text-slate-400">Chưa có phụ huynh liên kết</span>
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
                      className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-full edu-bg-blue-50 edu-text-blue-700 edu-text-xs edu-font-bold edu-hover-bg-blue-100">
                      <MessageCircle className="edu-w-3-5 edu-h-3-5" /> {parent.name}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="edu-grid edu-sm-grid-cols-280px-1fr edu-gap-4 edu-items-start">
        <div className={`${cardCls} edu-p-2 edu-max-h-70vh edu-overflow-y-auto`}>
          {filtered.length === 0 ? (
            <EmptyState title={inbox.length ? "Không có luồng nào khớp bộ lọc" : "Chưa có tin nhắn phụ huynh nào"}
              subtitle={inbox.length ? "Thử xoá bớt điều kiện lọc." : "Phụ huynh nhắn từ trang Phụ huynh sẽ hiện ở đây, hoặc bấm “Nhắn phụ huynh học sinh” để nhắn trước."} />
          ) : filtered.map((item) => (
            <button key={threadKeyOf(item)} onClick={() => openThread(item)}
              className={`edu-w-full edu-text-left edu-px-3 edu-py-2-5 edu-rounded-xl edu-transition-colors ${active && threadKeyOf(active) === threadKeyOf(item) ? "edu-bg-blue-50" : "edu-hover-bg-slate-50"}`}>
              <span className="edu-flex edu-items-center edu-gap-2">
                <span className="edu-font-semibold edu-text-sm edu-text-1e293b edu-truncate edu-flex-1">
                  {item.parentName || "Phụ huynh"} · {item.studentName}
                </span>
                {item.unreadCount > 0 && (
                  <span className="edu-min-w-20px edu-h-5 edu-px-1 edu-rounded-full edu-bg-red-500 edu-text-white edu-text-11px edu-font-bold edu-inline-flex edu-items-center edu-justify-center edu-shrink-0">
                    {item.unreadCount}
                  </span>
                )}
              </span>
              <span className="edu-block edu-text-xs edu-text-slate-400 edu-truncate edu-mt-0-5-f8e47d">
                {item.lastFromRole === "parent" ? `${item.parentName || "Phụ huynh"}: ` : "Bạn: "}{item.lastMessage}
              </span>
              <span className="edu-flex edu-flex-wrap edu-gap-x-2 edu-text-11px edu-text-slate-400 edu-mt-1-cc2c9a">
                {item.className && <span>Lớp {item.className}</span>}
                <span>{fmtDateTime(item.lastAt)}</span>
                {item.handled
                  ? <span className="edu-text-emerald-600 edu-font-semibold">Đã xử lý{item.handledByName ? ` · ${item.handledByName}` : ""}</span>
                  : <span className="edu-text-amber-600 edu-font-semibold">Chưa xử lý</span>}
                {item.assigneeName && <span>· Giao: {item.assigneeName}</span>}
              </span>
            </button>
          ))}
        </div>

        <div className={`${cardCls} edu-p-5`}>
          {!active ? (
            <EmptyState title="Chọn một luồng tin nhắn" subtitle="Chọn phụ huynh bên trái để xem, trả lời, đánh dấu đã xử lý hoặc giao việc." />
          ) : (
            <>
              <div className="edu-flex edu-flex-wrap edu-items-start edu-gap-3 edu-mb-3">
                <div className="edu-min-w-0-179d12 edu-flex-1">
                  <h2 className="edu-font-bold edu-text-1e293b">
                    {active.parentName || "Phụ huynh"} — phụ huynh của {active.studentName}
                  </h2>
                  <p className="edu-text-xs edu-text-slate-400">
                    {active.className ? `Lớp ${active.className} · ` : ""}
                    {active.handled
                      ? `Đã xử lý${active.handledByName ? ` bởi ${active.handledByName}` : ""}${active.handledAt ? ` lúc ${fmtDateTime(active.handledAt)}` : ""}`
                      : "Chưa xử lý"}
                    {active.assigneeName ? ` · Đang giao: ${active.assigneeName}` : ""}
                  </p>
                </div>
                <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                  <label className="edu-inline-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-semibold edu-text-slate-500">
                    <UserRoundCheck className="edu-w-4 edu-h-4" /> Giao việc
                    <select value={active.assigneeId || ""} disabled={busy}
                      onChange={(e) => patchThread({ assigneeId: e.target.value || null },
                        e.target.value ? "Đã giao việc xử lý luồng này" : "Đã bỏ giao việc")}
                      className="edu-px-2 edu-py-1-5 edu-rounded-lg edu-border edu-border-slate-200 edu-bg-white edu-text-xs edu-outline-none">
                      <option value="">Chưa giao</option>
                      {assignOptions.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </label>
                  {active.handled ? (
                    <button type="button" disabled={busy} onClick={() => patchThread({ handled: false }, "Đã mở lại luồng")}
                      className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-full edu-bg-slate-100 edu-text-slate-600 edu-text-xs edu-font-bold edu-hover-bg-slate-200 edu-disabled-opacity-50">
                      <RotateCcw className="edu-w-3-5 edu-h-3-5" /> Mở lại
                    </button>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => patchThread({ handled: true }, "Đã đánh dấu đã xử lý")}
                      className="edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-full edu-bg-emerald-600 edu-text-white edu-text-xs edu-font-bold edu-hover-bg-emerald-700 edu-disabled-opacity-50">
                      <CheckCircle2 className="edu-w-3-5 edu-h-3-5" /> Đã xử lý
                    </button>
                  )}
                </div>
              </div>
              <div className="edu-space-y-3 edu-max-h-50vh edu-overflow-y-auto edu-pr-1">
                {messages.length === 0 && (
                  <p className="edu-text-sm edu-text-slate-400 edu-text-center edu-py-6">Chưa có tin nhắn nào trong luồng này. Gửi lời nhắn đầu tiên ở ô bên dưới.</p>
                )}
                {messages.map((m) => (
                  <div key={m.id} className={`edu-flex ${m.fromRole === "teacher" ? "edu-justify-end" : "edu-justify-start"}`}>
                    <div className={`edu-max-w-80 edu-rounded-2xl edu-px-4 edu-py-2-5 ${m.fromRole === "teacher" ? "edu-bg-3b82f6 edu-text-white" : "edu-bg-slate-100 edu-text-1e293b"}`}>
                      <p className="edu-text-sm edu-whitespace-pre-wrap">{m.content}</p>
                      <p className={`edu-text-11px edu-mt-1-cc2c9a ${m.fromRole === "teacher" ? "edu-text-white-70" : "edu-text-slate-400"}`}>
                        {m.fromRole === "teacher" ? m.fromName || "Giáo viên" : m.fromName || active.parentName || "Phụ huynh"} · {fmtDateTime(m.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={submit} className="edu-flex edu-gap-2 edu-mt-4">
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
                  placeholder={`Trả lời ${active.parentName || "phụ huynh"}...`} className={inputCls} />
                <button type="submit" disabled={busy || !text.trim()}
                  className="edu-shrink-0 edu-inline-flex edu-items-center edu-gap-1-5 edu-px-5 edu-py-2-5 edu-bg-3b82f6 edu-text-white edu-text-sm edu-font-bold edu-rounded-full edu-hover-bg-2563eb edu-disabled-opacity-50">
                  <Send className="edu-w-4 edu-h-4" /> Gửi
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
    <div className={`${cardCls} edu-p-5 edu-space-y-4`}>
      <div className="edu-grid edu-sm-grid-cols-3 edu-gap-4">
        <div>
          <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">Lớp</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
            {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">Tìm học sinh</label>
          <input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Nhập tên học sinh..." className={inputCls} />
        </div>
        <div>
          <label className="edu-block edu-text-xs edu-font-bold edu-text-slate-500 edu-uppercase edu-tracking-wide edu-mb-1-5">Học sinh</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
            {visibleStudents.length === 0 && <option value="">Không có học sinh khớp</option>}
            {visibleStudents.map((s) => <option key={s.id} value={s.id}>{s.fullName || s.name}</option>)}
          </select>
        </div>
      </div>
      <form onSubmit={submit} className="edu-space-y-3">
        <textarea required rows={3} maxLength={1000} value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nhận xét về học tập, chuyên cần, thái độ của học sinh... Phụ huynh sẽ nhận thông báo ngay."
          className={`${inputCls} edu-resize-y`} />
        <button type="submit" disabled={busy || !studentId || !content.trim()}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-5 edu-py-2-5 edu-bg-3b82f6 edu-text-white edu-text-sm edu-font-bold edu-rounded-full edu-hover-bg-2563eb edu-disabled-opacity-50">
          <Send className="edu-w-4 edu-h-4" /> {busy ? "Đang gửi..." : "Gửi nhận xét"}
        </button>
      </form>
      {comments.length > 0 && (
        <div className="edu-space-y-3">
          <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
            <h3 className="edu-font-bold edu-text-1e293b">Nhận xét đã gửi</h3>
            <input value={commentSearch} onChange={(e) => setCommentSearch(e.target.value)}
              placeholder="Tìm trong nhận xét..." className="edu-px-3 edu-py-1-5 edu-rounded-lg edu-border edu-border-slate-200 edu-text-sm edu-outline-none edu-focus-border-3b82f6" />
          </div>
          {visibleComments.length === 0 && <p className="edu-text-sm edu-text-slate-400">Không có nhận xét nào khớp.</p>}
          {visibleComments.map((c) => (
            <div key={c.id} className="edu-rounded-2xl edu-border edu-border-slate-100 edu-bg-slate-50 edu-p-4">
              <p className="edu-text-sm edu-text-1e293b edu-whitespace-pre-wrap">{c.content}</p>
              <p className="edu-text-xs edu-text-slate-400 edu-mt-2-2c9310">{c.teacherName || "Giáo viên"} · {fmtDateTime(c.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

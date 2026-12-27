/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  NotebookPen, FileText, MessageCircle, Send, Check, X, Search, UserPlus,
  CheckCircle2, RotateCcw, UserRoundCheck,
} from "lucide-react";
import { classService, statsService } from "../../services/api.js";
import { contactBookApi } from "../../services/parentApi.js";
import { useUserAuthStore } from "../../stores/userAuth.store.js";
import { Loader, EmptyState, ErrorState, Button, Input, Select } from "../../components/ui";
import { formatDateVN, formatDateTimeVN } from "../../lib/formatVi.js";

// Sổ liên lạc điện tử phía giáo viên/admin: duyệt đơn xin nghỉ của phụ
// huynh, trả lời tin nhắn theo từng phụ huynh của từng em, viết nhận xét.
// Backend chặn phạm vi: giáo viên chỉ lớp mình phụ trách, admin tất cả;
// phụ huynh chỉ thấy con đã liên kết (trang phụ huynh riêng).
// ParentMessagesPanel được dùng lại ở Trung tâm liên lạc (tab Tin nhắn
// phụ huynh) để không có hai bản sao giao diện/logic.

const inputCls = "contact-book__field admin-bg-surface";
const cardCls = "contact-book__card admin-flat-shadow admin-bg-surface";
const LEAVE_META = {
  pending: { label: "Chờ duyệt", cls: "contact-book__cls admin-bg-surface admin-accent-surface" },
  approved: { label: "Đã duyệt", cls: "contact-book__cls--2 admin-bg-surface admin-accent-surface" },
  rejected: { label: "Từ chối", cls: "contact-book__cls--3 admin-bg-surface admin-accent-surface" },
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
    <div className="contact-book__layout admin-flex-row">
      <div className="contact-book__block admin-flex-grow admin-relative">
        <Search className="contact-book__search" />
        <Input variant="plain" eventChange value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder} className={`${inputCls} contact-book__field--2`} />
      </div>
      {children}
    </div>
  );
}
const selectCls = "contact-book__select admin-bg-surface";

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
    <span className={`contact-book__text admin-pill ${tone}`}>{n}</span>
  );

  return (
    <div className="contact-book__block--2">
      <div>
        <h1 className="contact-book__title admin-flex-row">
          <NotebookPen className="contact-book__notebook-pen" /> Sổ liên lạc
        </h1>
        <p className="contact-book__text--2">
          Đơn xin nghỉ, tin nhắn phụ huynh và nhận xét học sinh
          {user?.role === "admin" ? " của mọi lớp." : " của các lớp bạn phụ trách."}
          {" "}Số chờ duyệt đếm toàn bộ đơn chờ trong phạm vi này.
        </p>
      </div>

      <div className="contact-book__layout admin-flex-row">
        {[
          { id: "leave", label: "Đơn xin nghỉ", icon: FileText, count: pendingCount, tone: "contact-book__tone admin-white-text admin-bg-surface admin-accent-surface" },
          { id: "messages", label: "Tin nhắn phụ huynh", icon: MessageCircle, count: unreadCount, tone: "contact-book__tone--2 admin-white-text admin-bg-surface admin-accent-surface" },
          { id: "comments", label: "Nhận xét học sinh", icon: NotebookPen, count: 0, tone: "" },
        ].map((t) => (
          <Button key={t.id} onClick={() => setTab(t.id)}
            className={`contact-book__button admin-pill ${tab === t.id ? "contact-book__button--2 admin-white-text admin-bg-surface" : "contact-book__button--3 admin-bg-surface"}`}>
            <t.icon className="contact-book__block--3" /> {t.label} {badge(t.count, tab === t.id ? "contact-book__badge admin-bg-surface" : t.tone)}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="contact-book__layout--2 admin-flex-row"><Loader label="Đang tải sổ liên lạc..." /></div>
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
    <div className="contact-book__block--4">
      <FilterBar search={search} setSearch={setSearch} searchPlaceholder="Tìm học sinh, phụ huynh, lý do...">
        <Select variant="plain" eventChange value={classId} onChange={(e) => setClassId(e.target.value)} className={selectCls} aria-label="Lọc theo lớp">
          <option value="">Mọi lớp</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select variant="plain" eventChange value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls} aria-label="Lọc theo trạng thái">
          <option value="all">Mọi trạng thái</option>
          <option value="pending">Chờ duyệt</option>
          <option value="approved">Đã duyệt</option>
          <option value="rejected">Từ chối</option>
        </Select>
        <Input variant="plain" eventChange type="date" value={day} onChange={(e) => setDay(e.target.value)} className={selectCls}
          aria-label="Lọc đơn có ngày nghỉ này" title="Đơn có ngày nghỉ này" />
      </FilterBar>
      <div className={`${cardCls} contact-book__block--5`}>
        {filtered.length === 0 ? (
          <EmptyState title={leave.length ? "Không có đơn nào khớp bộ lọc" : "Chưa có đơn xin nghỉ nào"}
            subtitle={leave.length ? "Thử xoá bớt điều kiện lọc." : "Phụ huynh gửi đơn từ trang Phụ huynh sẽ hiện ở đây để bạn duyệt."} />
        ) : (
          <div className="contact-book__block--6">
            {filtered.map((r) => (
              <div key={r.id} className="contact-book__layout--3 admin-flex-row">
                <div className="contact-book__block--7 admin-flex-grow admin-min-width-zero">
                  <div className="contact-book__layout--4 admin-flex-row">
                    <span className="contact-book__text--3">{r.studentName}</span>
                    {r.className && <span className="contact-book__text--4">Lớp {r.className}</span>}
                    <span className={`contact-book__text--5 admin-pill ${LEAVE_META[r.status]?.cls || "contact-book__text--6 admin-bg-surface"}`}>
                      {LEAVE_META[r.status]?.label || r.status}
                    </span>
                  </div>
                  <p className="contact-book__text--2">{r.reason}</p>
                  <p className="contact-book__text--7">
                    Nghỉ {r.dateFrom === r.dateTo ? fmtDate(r.dateFrom) : `${fmtDate(r.dateFrom)} → ${fmtDate(r.dateTo)}`}
                    {r.parentName ? ` · phụ huynh ${r.parentName}` : ""}
                    {r.createdAt ? ` · gửi ${fmtDateTime(r.createdAt)}` : ""}
                    {r.decidedByName ? ` · xử lý bởi ${r.decidedByName}` : ""}
                  </p>
                </div>
                {r.status === "pending" && (
                  <div className="contact-book__layout--5 admin-flex-row">
                    <Button onClick={() => decide(r, true)} disabled={busyId === r.id}
                      className="contact-book__button--4 admin-white-text admin-bg-surface admin-accent-surface admin-pill">
                      <Check className="contact-book__check" /> Duyệt
                    </Button>
                    <Button onClick={() => decide(r, false)} disabled={busyId === r.id}
                      className="contact-book__button--5 admin-bg-surface admin-accent-surface admin-pill">
                      <X className="contact-book__x" /> Từ chối
                    </Button>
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
    <div className="contact-book__block--4">
      <FilterBar search={search} setSearch={setSearch} searchPlaceholder="Tìm học sinh, phụ huynh, nội dung...">
        <Select variant="plain" eventChange value={classId} onChange={(e) => setClassId(e.target.value)} className={selectCls} aria-label="Lọc theo lớp">
          <option value="">Mọi lớp</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select variant="plain" eventChange value={handledFilter} onChange={(e) => setHandledFilter(e.target.value)} className={selectCls} aria-label="Lọc trạng thái xử lý">
          <option value="all">Mọi trạng thái</option>
          <option value="open">Chưa xử lý</option>
          <option value="handled">Đã xử lý</option>
        </Select>
        <Input variant="plain" eventChange type="date" value={day} onChange={(e) => setDay(e.target.value)} className={selectCls}
          aria-label="Lọc theo ngày tin cuối" title="Ngày tin nhắn cuối" />
        <Button type="button" onClick={() => setDirectoryOpen((v) => !v)}
          className="contact-book__button--6 admin-white-text admin-bg-surface">
          <UserPlus className="contact-book__user-plus" /> Nhắn phụ huynh học sinh
        </Button>
      </FilterBar>

      {directoryOpen && (
        <div className={`${cardCls} contact-book__block--8`}>
          <div className="contact-book__block--9 admin-relative">
            <Search className="contact-book__search" />
            <Input variant="plain" eventChange value={directoryQuery} onChange={(e) => setDirectoryQuery(e.target.value)} autoFocus
              placeholder="Tìm học sinh trong phạm vi của bạn..." className={`${inputCls} contact-book__field--2`} />
          </div>
          {directoryLoading ? (
            <p className="contact-book__text--8">Đang tìm...</p>
          ) : directory.length === 0 ? (
            <p className="contact-book__text--8">Không có học sinh nào khớp.</p>
          ) : (
            <div className="contact-book__block--10">
              {directory.map((st) => (
                <div key={st.studentId} className="contact-book__layout--6 admin-flex-row">
                  <div className="contact-book__block--7 admin-flex-grow admin-min-width-zero">
                    <p className="contact-book__text--3">{st.studentName}</p>
                    <p className="contact-book__text--4">{st.className ? `Lớp ${st.className}` : "Chưa thuộc lớp"}</p>
                  </div>
                  {st.parents.length === 0 ? (
                    <span className="contact-book__text--4">Chưa có phụ huynh liên kết</span>
                  ) : st.parents.map((parent) => (
                    <Button key={parent.id} type="button"
                      onClick={() => {
                        setDirectoryOpen(false);
                        openThread({
                          studentId: st.studentId, studentName: st.studentName,
                          parentId: parent.id, parentName: parent.name,
                          classId: st.classId, className: st.className,
                          assignees: st.assignees, handled: false, unreadCount: 0,
                        });
                      }}
                      className="contact-book__button--7 admin-bg-surface admin-accent-surface admin-pill">
                      <MessageCircle className="contact-book__message-circle" /> {parent.name}
                    </Button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="contact-book__grid">
        <div className={`${cardCls} contact-book__block--11`}>
          {filtered.length === 0 ? (
            <EmptyState title={inbox.length ? "Không có luồng nào khớp bộ lọc" : "Chưa có tin nhắn phụ huynh nào"}
              subtitle={inbox.length ? "Thử xoá bớt điều kiện lọc." : "Phụ huynh nhắn từ trang Phụ huynh sẽ hiện ở đây, hoặc bấm “Nhắn phụ huynh học sinh” để nhắn trước."} />
          ) : filtered.map((item) => (
            <Button key={threadKeyOf(item)} onClick={() => openThread(item)}
              className={`contact-book__button--8 ${active && threadKeyOf(active) === threadKeyOf(item) ? "contact-book__button--9 admin-bg-surface admin-accent-surface" : "contact-book__button--10"}`}>
              <span className="contact-book__text--9 admin-flex-row">
                <span className="contact-book__text--10 admin-flex-grow">
                  {item.parentName || "Phụ huynh"} · {item.studentName}
                </span>
                {item.unreadCount > 0 && (
                  <span className="contact-book__badge--2 admin-white-text admin-bg-surface admin-accent-surface admin-pill">
                    {item.unreadCount}
                  </span>
                )}
              </span>
              <span className="contact-book__text--11">
                {item.lastFromRole === "parent" ? `${item.parentName || "Phụ huynh"}: ` : "Bạn: "}{item.lastMessage}
              </span>
              <span className="contact-book__text--12 admin-flex-row">
                {item.className && <span>Lớp {item.className}</span>}
                <span>{fmtDateTime(item.lastAt)}</span>
                {item.handled
                  ? <span className="contact-book__text--13">Đã xử lý{item.handledByName ? ` · ${item.handledByName}` : ""}</span>
                  : <span className="contact-book__text--14">Chưa xử lý</span>}
                {item.assigneeName && <span>· Giao: {item.assigneeName}</span>}
              </span>
            </Button>
          ))}
        </div>

        <div className={`${cardCls} contact-book__block--5`}>
          {!active ? (
            <EmptyState title="Chọn một luồng tin nhắn" subtitle="Chọn phụ huynh bên trái để xem, trả lời, đánh dấu đã xử lý hoặc giao việc." />
          ) : (
            <>
              <div className="contact-book__layout--7 admin-flex-row">
                <div className="contact-book__block--7 admin-flex-grow admin-min-width-zero">
                  <h2 className="contact-book__section-title">
                    {active.parentName || "Phụ huynh"} — phụ huynh của {active.studentName}
                  </h2>
                  <p className="contact-book__text--4">
                    {active.className ? `Lớp ${active.className} · ` : ""}
                    {active.handled
                      ? `Đã xử lý${active.handledByName ? ` bởi ${active.handledByName}` : ""}${active.handledAt ? ` lúc ${fmtDateTime(active.handledAt)}` : ""}`
                      : "Chưa xử lý"}
                    {active.assigneeName ? ` · Đang giao: ${active.assigneeName}` : ""}
                  </p>
                </div>
                <div className="contact-book__layout--4 admin-flex-row">
                  <label className="contact-book__label">
                    <UserRoundCheck className="contact-book__user-round-check" /> Giao việc
                    <Select variant="plain" eventChange value={active.assigneeId || ""} disabled={busy}
                      onChange={(e) => patchThread({ assigneeId: e.target.value || null },
                        e.target.value ? "Đã giao việc xử lý luồng này" : "Đã bỏ giao việc")}
                      className="contact-book__select--2 admin-bg-surface">
                      <option value="">Chưa giao</option>
                      {assignOptions.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </Select>
                  </label>
                  {active.handled ? (
                    <Button type="button" disabled={busy} onClick={() => patchThread({ handled: false }, "Đã mở lại luồng")}
                      className="contact-book__button--11 admin-bg-surface admin-pill">
                      <RotateCcw className="contact-book__rotate-ccw" /> Mở lại
                    </Button>
                  ) : (
                    <Button type="button" disabled={busy} onClick={() => patchThread({ handled: true }, "Đã đánh dấu đã xử lý")}
                      className="contact-book__button--12 admin-white-text admin-bg-surface admin-accent-surface admin-pill">
                      <CheckCircle2 className="contact-book__check-circle2" /> Đã xử lý
                    </Button>
                  )}
                </div>
              </div>
              <div className="contact-book__block--12">
                {messages.length === 0 && (
                  <p className="contact-book__text--15">Chưa có tin nhắn nào trong luồng này. Gửi lời nhắn đầu tiên ở ô bên dưới.</p>
                )}
                {messages.map((m) => (
                  <div key={m.id} className={`contact-book__layout--8 admin-flex-row ${m.fromRole === "teacher" ? "contact-book__block--13" : "contact-book__block--14"}`}>
                    <div className={`contact-book__panel ${m.fromRole === "teacher" ? "contact-book__panel--2 admin-white-text admin-bg-surface" : "contact-book__panel--3 admin-bg-surface"}`}>
                      <p className="contact-book__text--16">{m.content}</p>
                      <p className={`contact-book__text--17 ${m.fromRole === "teacher" ? "contact-book__text--18" : "contact-book__text--19"}`}>
                        {m.fromRole === "teacher" ? m.fromName || "Giáo viên" : m.fromName || active.parentName || "Phụ huynh"} · {fmtDateTime(m.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={submit} className="contact-book__form admin-flex-row">
                <Input variant="plain" eventChange value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
                  placeholder={`Trả lời ${active.parentName || "phụ huynh"}...`} className={inputCls} />
                <Button type="submit" disabled={busy || !text.trim()}
                  className="contact-book__button--13 admin-white-text admin-bg-surface admin-pill">
                  <Send className="contact-book__send" /> Gửi
                </Button>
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
    <div className={`${cardCls} contact-book__block--15`}>
      <div className="contact-book__grid--2">
        <div>
          <label className="contact-book__label--2">Lớp</label>
          <Select variant="plain" eventChange value={classId} onChange={(e) => setClassId(e.target.value)} className={inputCls}>
            {classes.length === 0 && <option value="">Chưa có lớp nào</option>}
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div>
          <label className="contact-book__label--2">Tìm học sinh</label>
          <Input variant="plain" eventChange value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)}
            placeholder="Nhập tên học sinh..." className={inputCls} />
        </div>
        <div>
          <label className="contact-book__label--2">Học sinh</label>
          <Select variant="plain" eventChange value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputCls}>
            {visibleStudents.length === 0 && <option value="">Không có học sinh khớp</option>}
            {visibleStudents.map((s) => <option key={s.id} value={s.id}>{s.fullName || s.name}</option>)}
          </Select>
        </div>
      </div>
      <form onSubmit={submit} className="contact-book__form--2">
        <Input type="textarea" variant="plain" eventChange required rows={3} maxLength={1000} value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nhận xét về học tập, chuyên cần, thái độ của học sinh... Phụ huynh sẽ nhận thông báo ngay."
          className={`${inputCls} contact-book__textarea`} />
        <Button type="submit" disabled={busy || !studentId || !content.trim()}
          className="contact-book__button--14 admin-white-text admin-bg-surface admin-pill">
          <Send className="contact-book__send" /> {busy ? "Đang gửi..." : "Gửi nhận xét"}
        </Button>
      </form>
      {comments.length > 0 && (
        <div className="contact-book__block--4">
          <div className="contact-book__layout--9 admin-flex-row">
            <h3 className="contact-book__subsection-title">Nhận xét đã gửi</h3>
            <Input variant="plain" eventChange value={commentSearch} onChange={(e) => setCommentSearch(e.target.value)}
              placeholder="Tìm trong nhận xét..." className="contact-book__field--3" />
          </div>
          {visibleComments.length === 0 && <p className="contact-book__text--8">Không có nhận xét nào khớp.</p>}
          {visibleComments.map((c) => (
            <div key={c.id} className="contact-book__panel--4 admin-bg-surface">
              <p className="contact-book__text--20">{c.content}</p>
              <p className="contact-book__text--21">{c.teacherName || "Giáo viên"} · {fmtDateTime(c.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

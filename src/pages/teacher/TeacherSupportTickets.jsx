// TeacherSupportTickets.jsx — trang /teacher-support "Hỗ trợ lớp" dành cho giáo viên.
//
// Học sinh gửi ticket từ nút "Hỗ trợ" ở trang chủ → server tự gán ticket cho
// giáo viên phụ trách lớp của học sinh (không có lớp → về admin tổng).
// Giáo viên mở trang này CHỈ thấy ticket được gán cho mình — danh sách lấy từ
// GET /api/support/tickets/assigned (lọc theo assigneeId phía server).
// Tài khoản có quyền `support_all` (admin tổng) gọi cùng endpoint sẽ thấy hết.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supportService } from "../../services/api.js";
import { useModalParam } from "../../hooks/useModalParam.js";
import {
  ErrorState,
  GhostButton,
  IconClose,
  Loader,
  ManagementHeader,
  Modal,
  PrimaryButton,
  SearchInput,
  Select,
  cardGridClass,
  tableWrapClass,
  useViewMode,
  ViewToggle,
} from "../../components/ui";
import RangePagination from "../../components/RangePagination.jsx";
import {
  TICKET_PAGE_SIZE, PRIORITY_OPTIONS, STATUS_OPTIONS, formatTicketDate, sameDay,
} from "../../components/support/ticketShared.js";
import { PriorityBadge, StatusBadge } from "../../components/support/TicketBadges.jsx";
import { rangeAll } from "../../lib/rangePagination.js";
import { Filter, Eye } from "lucide-react";


const EMPTY_FILTERS = { code: "", title: "", content: "", sender: "", priority: "all", status: "all", createdDay: "" };

export default function TeacherSupportTickets({ user, showToast, embedded = false }) {
  const canView = user?.role === "admin" || user?.role === "teacher" || (user?.permissions || []).includes("support.view");
  const modalParam = useModalParam();
  const [mode, setMode] = useViewMode("teacher-support-tickets", "list");

  const [tickets, setTickets] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [range, setRange] = useState({ from: 1, size: TICKET_PAGE_SIZE });

  const [detail, setDetail] = useState(null);
  const [detailForm, setDetailForm] = useState({ status: "open", priority: "medium", reply: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError(null);
    // Lọc + cắt trang phía client trên toàn bộ ticket được gán → from/to "lấy tất cả".
    supportService.assigned(rangeAll())
      .then((res) => setTickets(res.items || []))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setRange((r) => ({ ...r, from: 1 }));
  };

  const byId = useMemo(() => new Map((tickets || []).map((t) => [t.id, t])), [tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (tickets || []).filter((t) => {
      if (q && ![t.code, t.title, t.content, t.username, t.userName, t.className].some((v) => String(v || "").toLowerCase().includes(q))) return false;
      if (filters.code && !String(t.code || "").toLowerCase().includes(filters.code.trim().toLowerCase())) return false;
      if (filters.title && !String(t.title || "").toLowerCase().includes(filters.title.trim().toLowerCase())) return false;
      if (filters.content && !String(t.content || "").toLowerCase().includes(filters.content.trim().toLowerCase())) return false;
      if (filters.sender && ![t.userName, t.username].some((v) => String(v || "").toLowerCase().includes(filters.sender.trim().toLowerCase()))) return false;
      if (filters.priority !== "all" && t.priority !== filters.priority) return false;
      if (filters.status !== "all" && t.status !== filters.status) return false;
      if (!sameDay(t.createdAt, filters.createdDay)) return false;
      return true;
    });
  }, [tickets, search, filters]);

  const total = filtered.length;
  const fromRecord = total === 0 ? 1 : Math.min(Math.max(1, range.from), total);
  const toRecord = Math.min(fromRecord + range.size - 1, total);
  const pageItems = filtered.slice(fromRecord - 1, toRecord);

  const changeRange = (from, to) => {
    const size = Math.max(1, (Number(to) || from) - (Number(from) || 1) + 1);
    setRange({ from: Math.max(1, Number(from) || 1), size });
  };
  const prevPage = () => setRange((r) => ({ ...r, from: Math.max(1, r.from - r.size) }));
  const nextPage = () => setRange((r) => ({
    ...r,
    from: Math.min(Math.floor((Math.max(total, 1) - 1) / r.size) * r.size + 1, r.from + r.size),
  }));

  // ── Modal chi tiết (?m=tSupportDetail&tid=…) ──────────────────────────
  const openDetail = (ticket) => {
    setDetail(ticket);
    setDetailForm({ status: ticket.status || "open", priority: ticket.priority || "medium", reply: ticket.reply || "" });
    modalParam.open("tSupportDetail", { tid: ticket.id });
  };
  const closeDetail = () => {
    setDetail(null);
    modalParam.close("tSupportDetail");
  };

  const saveDetail = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = await supportService.updateAssigned(detail.id, detailForm);
      setTickets((prev) => (prev || []).map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
      showToast?.("Đã cập nhật ticket", "success");
      closeDetail();
    } catch (e) {
      showToast?.(e.message || "Lỗi cập nhật ticket", "error");
    } finally {
      setSaving(false);
    }
  };

  const restoredRef = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => {
      if (restoredRef.current || !tickets) return;
      restoredRef.current = true;
      if (modalParam.modal !== "tSupportDetail") return;
      const ticket = byId.get(modalParam.params.get("tid"));
      if (!ticket) return;
      setDetail(ticket);
      setDetailForm({ status: ticket.status || "open", priority: ticket.priority || "medium", reply: ticket.reply || "" });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickets]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (modalParam.modal !== "tSupportDetail" && detail) setDetail(null);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalParam.modal]);

  if (!canView) {
    return (
      <div>
        <ManagementHeader subtitle="Hệ thống" title="Hỗ trợ lớp" />
        <div className="note-card edu-p-6 edu-text-sm edu-text-8a7c63 edu-font-body">
          Bạn không có quyền xem trang này (cần quyền <span className="edu-font-mono edu-text-ink">support.view</span>).
        </div>
      </div>
    );
  }

  const filterActive = search || Object.entries(filters).some(([k, v]) => (k === "priority" || k === "status" ? v !== "all" : v));
  const clearFilters = () => { setSearch(""); setFilters(EMPTY_FILTERS); setRange({ from: 1, size: TICKET_PAGE_SIZE }); };
  const cellInput = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-px-2-5 edu-py-1-5 edu-text-xs edu-font-body edu-outline-none edu-focus-border-teal";

  return (
    <div className="edu-space-y-4">
      <div className="edu-page-head-row">
        {embedded
          ? <p className="edu-text-sm edu-text-8a7c63 edu-font-body">Ticket được gán cho bạn phụ trách — lọc theo người gửi, trạng thái, ưu tiên và ngày.</p>
          : <ManagementHeader subtitle="Hệ thống" title="Hỗ trợ lớp" />}
        <div className="edu-page-title__actions">
          <SearchInput value={search} onChange={setSearch} placeholder="Tìm ticket" className="edu-w-48" />
          <button
            type="button"
            onClick={clearFilters}
            disabled={!filterActive}
            title="Xoá bộ lọc"
            className="edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-inline-flex edu-items-center edu-justify-center edu-text-ink-60 edu-hover-text-ticket edu-disabled-opacity-40 edu-transition"
          >
            <Filter className="edu-w-4 edu-h-4" />
          </button>
          <ViewToggle mode={mode} onChange={setMode} />
          <RangePagination
            fromRecord={fromRecord}
            toRecord={toRecord}
            totalItems={total}
            onRangeChange={changeRange}
            onPrevPage={prevPage}
            onNextPage={nextPage}
            disabled={total === 0}
          />
        </div>
      </div>

      <p className="edu-text-xs edu-text-8a7c63 edu-font-body">
        Chỉ hiện các ticket học sinh lớp bạn gửi (ticket được gán cho giáo viên phụ trách lớp).
      </p>

      {error && !tickets ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : !tickets ? (
        <Loader label="Đang tải ticket..." />
      ) : total === 0 ? (
        <div className="note-card edu-py-14 edu-text-center edu-text-sm edu-text-8a7c63 edu-font-body">
          Chưa có ticket nào được gán cho bạn.
        </div>
      ) : (
        <>
          <div className={`note-card edu-overflow-x-auto ${tableWrapClass(mode)}`}>
            <table className="edu-w-full edu-min-w-1000px">
              <thead>
                <tr className="edu-text-left edu-text-8a7c63 edu-font-mono edu-text-11px edu-uppercase edu-border-b edu-border-ink-10">
                  <th className="edu-py-2-5 edu-pl-4 edu-pr-3 edu-font-medium edu-w-32">Mã ticket</th>
                  <th className="edu-py-2-5 edu-pr-4 edu-font-medium">Tiêu đề</th>
                  <th className="edu-py-2-5 edu-pr-4 edu-font-medium">Nội dung</th>
                  <th className="edu-py-2-5 edu-pr-3 edu-font-medium edu-w-36">Ưu tiên</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-36">Trạng thái</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-32">Người gửi</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-32">Ngày tạo</th>
                  <th className="edu-py-2-5 edu-pl-3 edu-pr-4 edu-font-medium edu-text-right edu-w-16">Thao tác</th>
                </tr>
                <tr className="edu-border-b edu-border-ink-10">
                  <td className="edu-py-2 edu-pl-4 edu-pr-3">
                    <input className={cellInput} placeholder="Tìm kiếm" value={filters.code} onChange={(e) => setFilter("code", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-pr-4">
                    <input className={cellInput} placeholder="Tìm kiếm" value={filters.title} onChange={(e) => setFilter("title", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-pr-4">
                     <input className={cellInput} placeholder="Tìm kiếm" value={filters.content} onChange={(e) => setFilter("content", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-pr-3">
                    <Select className={cellInput} value={filters.priority} onChange={(v) => setFilter("priority", v)} options={[{ value: "all", label: "Tất cả" }, ...PRIORITY_OPTIONS]} />
                  </td>
                  <td className="edu-py-2 edu-px-3">
                    <Select className={cellInput} value={filters.status} onChange={(v) => setFilter("status", v)} options={[{ value: "all", label: "Tất cả" }, ...STATUS_OPTIONS]} />
                  </td>
                  <td className="edu-py-2 edu-px-3">
                    <input className={cellInput} placeholder="Tìm người gửi" value={filters.sender} onChange={(e) => setFilter("sender", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-px-3">
                    <input type="date" className={cellInput} value={filters.createdDay} onChange={(e) => setFilter("createdDay", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-pl-3 edu-pr-4" />
                </tr>
              </thead>
              <tbody>
                {pageItems.map((t) => (
                  <tr key={t.id} className="edu-border-b edu-border-ink-5 edu-last-border-0 edu-hover-bg-ink-0-02 edu-cursor-pointer" onClick={() => openDetail(t)}>
                    <td className="edu-py-3 edu-pl-4 edu-pr-3 edu-text-xs edu-font-mono edu-text-ink">{t.code}</td>
                    <td className="edu-py-3 edu-pr-4 edu-text-sm edu-font-body edu-text-ink edu-max-w-220px edu-truncate" title={t.title}>{t.title}</td>
                    <td className="edu-py-3 edu-pr-4 edu-text-xs edu-font-body edu-text-ink-70 edu-max-w-300px edu-truncate" title={t.content}>{t.content}</td>
                    <td className="edu-py-3 edu-pr-3"><PriorityBadge value={t.priority} /></td>
                    <td className="edu-py-3 edu-px-3"><StatusBadge value={t.status} /></td>
                    <td className="edu-py-3 edu-px-3 edu-text-xs edu-font-body edu-text-ink-70 edu-truncate" title={`${t.userName || ""} ${t.username || ""}`}>
                      {t.userName || t.username || "—"}
                      {t.className ? <span className="edu-text-ink-40"> · Lớp {t.className}</span> : null}
                    </td>
                    <td className="edu-py-3 edu-px-3 edu-text-xs edu-text-8a7c63 edu-font-body edu-whitespace-nowrap">{formatTicketDate(t.createdAt)}</td>
                    <td className="edu-py-3 edu-pl-3 edu-pr-4 edu-text-right" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => openDetail(t)} title="Xem chi tiết" className="edu-w-8 edu-h-8 edu-rounded-lg edu-inline-flex edu-items-center edu-justify-center edu-text-ink-45 edu-hover-text-teal edu-hover-bg-teal-10 edu-transition">
                        <Eye className="edu-w-4 edu-h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={cardGridClass(mode)}>
            {pageItems.map((t) => (
              <button key={t.id} type="button" onClick={() => openDetail(t)} className="note-card edu-p-4 edu-text-left">
                <div className="edu-flex edu-items-center edu-justify-between edu-gap-2">
                  <span className="edu-text-xs edu-font-mono edu-text-ink">{t.code}</span>
                  <StatusBadge value={t.status} />
                </div>
                <p className="edu-font-display edu-text-sm edu-text-ink edu-mt-1-5 edu-line-clamp-1">{t.title}</p>
                <p className="edu-text-xs edu-font-body edu-text-ink-60 edu-mt-1-cc2c9a edu-line-clamp-2">{t.content}</p>
                <p className="edu-text-11px edu-text-8a7c63 edu-font-body edu-mt-1-5">
                  Người gửi: {t.userName || t.username || "—"}{t.className ? ` · Lớp ${t.className}` : ""}
                </p>
                <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-mt-2-5">
                  <PriorityBadge value={t.priority} />
                  <span className="edu-text-11px edu-text-8a7c63 edu-font-body">{formatTicketDate(t.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {detail && (
        <Modal onClose={closeDetail} wide contentStyle={{ maxWidth: "min(860px, 95vw)" }}>
          <div className="edu-flex edu-items-start edu-justify-between edu-gap-3">
            <div>
              <h3 className="edu-font-display edu-text-xl edu-text-ink">Chi tiết ticket hỗ trợ</h3>
              <p className="edu-text-xs edu-text-8a7c63 edu-font-body edu-mt-0-5-f8e47d">
                Cập nhật trạng thái và trả lời cho {detail.userName || detail.username || "người gửi"}.
              </p>
            </div>
            <button type="button" onClick={closeDetail} title="Đóng" className="edu-w-8 edu-h-8 edu-rounded-lg edu-inline-flex edu-items-center edu-justify-center edu-text-ink-45 edu-hover-text-ticket edu-hover-bg-ticket-10 edu-transition">
              <IconClose className="edu-w-5 edu-h-5" />
            </button>
          </div>

          <div className="edu-grid edu-grid-cols-1 edu-sm-grid-cols-2 edu-gap-x-6 edu-gap-y-4 edu-mt-4">
            <div>
              <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Mã ticket</p>
              <p className="edu-text-sm edu-font-mono edu-text-ink edu-mt-0-5-f8e47d">{detail.code}</p>
            </div>
            <div>
              <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Người gửi</p>
              <p className="edu-text-sm edu-font-body edu-text-ink edu-mt-0-5-f8e47d">
                {detail.userName || detail.username || "—"}
                {detail.username ? <span className="edu-text-8a7c63"> · @{detail.username}</span> : null}
                {detail.className ? <span className="edu-text-8a7c63"> · Lớp {detail.className}</span> : null}
                {detail.userRole ? <span className="edu-text-8a7c63"> · {{ admin: "Quản trị viên", teacher: "Giáo viên", parent: "Phụ huynh", student: "Học sinh" }[detail.userRole] || detail.userRole}</span> : null}
              </p>
            </div>
            <div>
              <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Tiêu đề</p>
              <p className="edu-text-sm edu-font-body edu-text-ink edu-mt-0-5-f8e47d">{detail.title}</p>
            </div>
            <div>
              <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Ngày tạo</p>
              <p className="edu-text-sm edu-font-body edu-text-ink edu-mt-0-5-f8e47d">{formatTicketDate(detail.createdAt)}</p>
            </div>
            <div className="edu-sm-col-span-2">
              <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Nội dung</p>
              <p className="edu-text-sm edu-font-body edu-text-ink-80 edu-mt-0-5-f8e47d edu-whitespace-pre-wrap edu-break-words edu-max-h-40 edu-overflow-y-auto">{detail.content || "—"}</p>
            </div>
            <div>
              <Select
                label="Ưu tiên"
                value={detailForm.priority}
                onChange={(v) => setDetailForm((f) => ({ ...f, priority: v }))}
                options={PRIORITY_OPTIONS}
              />
            </div>
            <div>
              <Select
                label="Trạng thái"
                value={detailForm.status}
                onChange={(v) => setDetailForm((f) => ({ ...f, status: v }))}
                options={STATUS_OPTIONS}
              />
            </div>
            <div className="edu-sm-col-span-2">
              <label className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1">Phản hồi</label>
              <textarea
                value={detailForm.reply}
                onChange={(e) => setDetailForm((f) => ({ ...f, reply: e.target.value }))}
                rows={3}
                placeholder="Nội dung trả lời người gửi (không bắt buộc)"
                className="edu-w-full edu-rounded-xl edu-border edu-border-ink-15 edu-bg-paper edu-px-3 edu-py-2 edu-text-sm edu-font-body edu-outline-none edu-focus-border-teal edu-resize-y"
              />
            </div>
          </div>

          <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-mt-4">
            <p className="edu-text-11px edu-text-8a7c63 edu-font-body">Cập nhật lần gần nhất: {formatTicketDate(detail.updatedAt)}</p>
            <div className="edu-flex edu-items-center edu-gap-2">
              <GhostButton onClick={closeDetail}>Đóng</GhostButton>
              <PrimaryButton onClick={saveDetail} disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu"}
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// SupportTicketManagement.jsx — trang /dashboard/support quản lý ticket hỗ trợ.
//
// Bố cục theo mẫu trang hỗ trợ HiWeb (ảnh yêu cầu):
//   · Thanh trên: tiêu đề, ô "Tìm ticket", nút Tạo, nút xuất CSV, nút xoá bộ lọc,
//     chuyển bảng/thẻ, phân trang dạng khoảng "1-25 / 37" với mũi tên trước/sau.
//   · Bảng: mỗi cột có ô lọc riêng (Mã ticket, Tiêu đề, Nội dung, Ưu tiên,
//     Trạng thái, Ngày tạo, Cập nhật).
//   · Modal chi tiết ticket mở bằng cách bấm dòng — đồng bộ lên URL qua
//     useModalParam (?m=supportDetail&tid=…), đóng thì xoá params.
//
// API: server/src/routes/support.js — chỉ role admin gọi được nhóm /admin/*.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supportService } from "../../services/api.js";
import { useModalParam } from "../../hooks/useModalParam.js";
import {
  BulkDeleteBar,
  Checkbox,
  ConfirmModal,
  ErrorState,
  GhostButton,
  IconAdd,
  IconClose,
  Loader,
  ManagementHeader,
  Modal,
  PrimaryButton,
  SearchInput,
  Select,
  GridCard,
  tableWrapClass,
  useViewMode,
  ViewToggle,
} from "../../components/ui";
import { useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import RangePagination from "../../components/RangePagination.jsx";
import {
  TICKET_PAGE_SIZE, PRIORITY_OPTIONS, STATUS_OPTIONS, priorityLabel, statusLabel, statusTone, formatTicketDate, sameDay,
} from "../../components/support/ticketShared.js";
import { PriorityBadge, StatusBadge } from "../../components/support/TicketBadges.jsx";
import { rangeAll } from "../../lib/rangePagination.js";
import { Download, Eye, Filter, Trash2 } from "lucide-react";


const EMPTY_FILTERS = { code: "", title: "", content: "", priority: "all", status: "all", assignee: "all", sender: "", createdDay: "", updatedDay: "" };
const EMPTY_FORM = { title: "", content: "", priority: "medium" };

/** Ticket được server gán sẵn: GV chủ nhiệm lớp người gửi, hoặc admin tổng. */
const ASSIGNEE_OPTIONS = [
  { value: "all", label: "Tất cả" },
  { value: "teacher", label: "Giáo viên" },
  { value: "admin", label: "Admin tổng" },
];
const assigneeLabel = (t) => (t.assigneeType === "teacher" ? (t.assigneeName || t.assigneeUsername || "Giáo viên") : "Admin tổng");

export default function SupportTicketManagement({ user, showToast, embedded = false }) {
  const isAdmin = user?.role === "admin";
  const modalParam = useModalParam();
  const [mode, setMode] = useViewMode("support-tickets", "grid");

  const [tickets, setTickets] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [range, setRange] = useState({ from: 1, size: TICKET_PAGE_SIZE });

  const [detail, setDetail] = useState(null);        // ticket đang mở modal
  const [detailForm, setDetailForm] = useState({ status: "open", priority: "medium", reply: "" });
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ ...EMPTY_FORM });
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, item: null });

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setRange((r) => ({ ...r, from: 1 }));
  };

  const load = useCallback(() => {
    setError(null);
    // Lọc + cắt trang + xuất CSV đều chạy trên toàn bộ ticket ở client →
    // from/to "lấy tất cả" (xem lib/rangePagination.js).
    supportService.list(rangeAll())
      .then((res) => setTickets(res.items || []))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const byId = useMemo(() => new Map((tickets || []).map((t) => [t.id, t])), [tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (tickets || []).filter((t) => {
      if (q && ![t.code, t.title, t.content, t.username, t.userName, t.className, t.assigneeName].some((v) => String(v || "").toLowerCase().includes(q))) return false;
      if (filters.code && !String(t.code || "").toLowerCase().includes(filters.code.trim().toLowerCase())) return false;
      if (filters.title && !String(t.title || "").toLowerCase().includes(filters.title.trim().toLowerCase())) return false;
      if (filters.content && !String(t.content || "").toLowerCase().includes(filters.content.trim().toLowerCase())) return false;
      if (filters.priority !== "all" && t.priority !== filters.priority) return false;
      if (filters.status !== "all" && t.status !== filters.status) return false;
      if (filters.sender && ![t.userName, t.username].some((v) => String(v || "").toLowerCase().includes(filters.sender.trim().toLowerCase()))) return false;
      if (filters.assignee !== "all") {
        const type = t.assigneeType === "teacher" ? "teacher" : "admin";
        if (type !== filters.assignee) return false;
      }
      if (!sameDay(t.createdAt, filters.createdDay)) return false;
      if (!sameDay(t.updatedAt, filters.updatedDay)) return false;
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

  // ── Modal chi tiết (đồng bộ ?m=supportDetail&tid=…) ──────────────────
  const openDetail = (ticket) => {
    setDetail(ticket);
    setDetailForm({ status: ticket.status || "open", priority: ticket.priority || "medium", reply: ticket.reply || "" });
    modalParam.open("supportDetail", { tid: ticket.id });
  };
  const closeDetail = () => {
    setDetail(null);
    modalParam.close("supportDetail");
  };

  const saveDetail = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = await supportService.update(detail.id, detailForm);
      setTickets((prev) => (prev || []).map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
      showToast?.("Đã cập nhật ticket", "success");
      closeDetail();
    } catch (e) {
      showToast?.(e.message || "Lỗi cập nhật ticket", "error");
    } finally {
      setSaving(false);
    }
  };

  // ── Modal tạo ────────────────────────────────────────────────────────
  const openCreate = () => {
    setCreateForm({ ...EMPTY_FORM });
    setCreateError("");
    setCreateOpen(true);
    modalParam.open("supportCreate");
  };
  const closeCreate = () => {
    setCreateOpen(false);
    modalParam.close("supportCreate");
  };
  const submitCreate = async () => {
    if (!createForm.title.trim() || !createForm.content.trim()) {
      setCreateError("Vui lòng nhập tiêu đề và nội dung");
      return;
    }
    setCreating(true);
    try {
      await supportService.create(createForm);
      closeCreate();
      showToast?.("Đã tạo ticket hỗ trợ", "success");
      load();
    } catch (e) {
      setCreateError(e.message || "Không tạo được ticket");
    } finally {
      setCreating(false);
    }
  };

  // ── Xoá ──────────────────────────────────────────────────────────────
  const openDelete = (ticket) => {
    setConfirm({ open: true, item: ticket });
    modalParam.open("supportDelete", { tid: ticket.id });
  };
  const closeDelete = () => {
    setConfirm({ open: false, item: null });
    modalParam.close("supportDelete");
  };
  const doDelete = async () => {
    const item = confirm.item;
    if (!item) return;
    try {
      await supportService.remove(item.id);
      showToast?.("Đã xóa ticket", "success");
      setTickets((prev) => (prev || []).filter((t) => t.id !== item.id));
    } catch (e) {
      showToast?.(e.message || "Lỗi xóa ticket", "error");
    } finally {
      closeDelete();
    }
  };

  // ── Xoá hàng loạt (chọn nhiều) ─────────────────────────────────────
  // Không có endpoint removeAll riêng cho ticket: "Xóa tất cả" = gọi
  // bulk với toàn bộ id đang có (helper gửi một request ids).
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const reportBulkTickets = (r) => {
    if (r.failed.length) {
      showToast?.(`Đã xóa ${r.deleted.length} ticket, ${r.failed.length} không xóa được`, r.deleted.length ? "info" : "error");
    } else {
      showToast?.(`Đã xóa ${r.deleted.length} ticket`, "success");
    }
  };

  const doBulkRemoveTickets = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => supportService.bulkRemoveTickets(ids));
      reportBulkTickets(r);
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || "Lỗi xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const doBulkStatusTickets = (status) => async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => supportService.bulkUpdateTickets(ids, { status }));
      if (r.failed.length) {
        showToast?.(`Đã cập nhật ${r.updated.length} ticket, ${r.failed.length} không thực hiện được`, r.updated.length ? "info" : "error");
      } else {
        showToast?.(`Đã chuyển ${r.updated.length} ticket sang “${statusLabel(status)}”`, "success");
      }
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || "Lỗi cập nhật hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const doRemoveAllTickets = async () => {
    const ids = (tickets || []).map((t) => t.id);
    if (!ids.length) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(ids, (chunk) => supportService.bulkRemoveTickets(chunk));
      reportBulkTickets(r);
      sel.clear(); load();
    } catch (e) { showToast?.(e.message || "Lỗi xóa toàn bộ", "error"); }
    finally { setBulkDeleting(false); }
  };

  // ── Mở modal từ URL (reload / dán link có ?m=…) — setTimeout(...,0) để
  // không setState đồng bộ trong thân effect (convention của repo) ────────
  const restoredRef = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => {
      if (restoredRef.current || !tickets) return;
      restoredRef.current = true;
      const m = modalParam.modal;
      const tid = modalParam.params.get("tid");
      if (!m) return;
      if (m === "supportCreate") { setCreateForm({ ...EMPTY_FORM }); setCreateOpen(true); return; }
      const ticket = byId.get(tid);
      if (!ticket) return;
      if (m === "supportDetail") {
        setDetail(ticket);
        setDetailForm({ status: ticket.status || "open", priority: ticket.priority || "medium", reply: ticket.reply || "" });
      }
      else if (m === "supportDelete") setConfirm({ open: true, item: ticket });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickets]);

  // Nút Back của trình duyệt (params mất đi) → đóng modal đang mở.
  useEffect(() => {
    const t = setTimeout(() => {
      const m = modalParam.modal;
      if (m !== "supportDetail" && detail) setDetail(null);
      if (m !== "supportCreate" && createOpen) setCreateOpen(false);
      if (m !== "supportDelete" && confirm.open) setConfirm({ open: false, item: null });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalParam.modal]);

  const exportCsv = () => {
    const head = ["Mã ticket", "Tiêu đề", "Nội dung", "Ưu tiên", "Trạng thái", "Người nhận", "Người gửi", "Ngày tạo", "Cập nhật"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((t) => [t.code, t.title, t.content, priorityLabel(t.priority), statusLabel(t.status), assigneeLabel(t), t.userName ? `${t.userName} (${t.username || ""})` : t.username, formatTicketDate(t.createdAt), formatTicketDate(t.updatedAt)].map(esc).join(","));
    const blob = new Blob(["\uFEFF" + [head.map(esc).join(","), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "support-tickets.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div>
        <ManagementHeader subtitle="Hệ thống" title="Quản lý hỗ trợ" />
        <div className="note-card edu-p-6 edu-text-sm edu-text-8a7c63 edu-font-body">
          Chỉ tài khoản <span className="edu-font-mono edu-text-ink">admin</span> mới xem được trang này.
        </div>
      </div>
    );
  }

  const filterActive = search || Object.entries(filters).some(([k, v]) => (k === "priority" || k === "status" || k === "assignee" ? v !== "all" : v));
  const clearFilters = () => { setSearch(""); setFilters(EMPTY_FILTERS); setRange({ from: 1, size: TICKET_PAGE_SIZE }); };

  const cellInput = "edu-w-full edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-px-2-5 edu-py-1-5 edu-text-xs edu-font-body edu-outline-none edu-focus-border-teal";

  return (
    <div className="edu-space-y-4">
      {/* Thanh trên: tiêu đề + công cụ */}
      <div className="edu-page-head-row">
        {embedded
          ? <p className="edu-text-sm edu-text-8a7c63 edu-font-body">Mọi ticket hỗ trợ của mọi lớp — lọc theo người gửi, trạng thái, ưu tiên, người nhận và ngày.</p>
          : <ManagementHeader subtitle="Hệ thống" title="Quản lý hỗ trợ" />}
        <div className="edu-page-title__actions">
          <SearchInput value={search} onChange={setSearch} placeholder="Tìm ticket" className="edu-w-48" />
          <PrimaryButton onClick={openCreate} className="edu-imp-px-4 edu-imp-py-2 edu-text-sm edu-flex edu-items-center edu-gap-1-5">
            <IconAdd className="edu-w-4 edu-h-4" />
            Tạo
          </PrimaryButton>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!total}
            title="Xuất CSV"
            className="edu-w-9 edu-h-9 edu-rounded-lg edu-border edu-border-ink-15 edu-bg-paper edu-inline-flex edu-items-center edu-justify-center edu-text-ink-60 edu-hover-text-teal edu-disabled-opacity-40 edu-transition"
          >
            <Download className="edu-w-4 edu-h-4" />
          </button>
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

      {error && !tickets ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : !tickets ? (
        <Loader label="Đang tải ticket..." />
      ) : total === 0 ? (
        <div className="note-card edu-py-14 edu-text-center edu-text-sm edu-text-8a7c63 edu-font-body">
          Chưa có ticket hỗ trợ nào.
        </div>
      ) : (
        <>
          <BulkDeleteBar count={sel.count} itemLabel="ticket" deleting={bulkDeleting}
            onDeleteSelected={doBulkRemoveTickets} onDeleteAll={doRemoveAllTickets} onClear={sel.clear}
            actions={[
              { key: "processing", label: "Đang xử lý", onAction: doBulkStatusTickets("processing") },
              { key: "done", label: "Hoàn thành", onAction: doBulkStatusTickets("done") },
              { key: "closed", label: "Đóng", onAction: doBulkStatusTickets("closed") },
            ]} />
          {/* Dạng bảng (desktop) */}
          <div className={`note-card edu-overflow-x-auto ${tableWrapClass(mode)}`}>
            <table className="edu-w-full edu-min-w-1160px">
              <thead>
                <tr className="edu-text-left edu-text-8a7c63 edu-font-mono edu-text-11px edu-uppercase edu-border-b edu-border-ink-10">
                  <th className="edu-py-2-5 edu-pl-4 edu-pr-2 edu-font-medium edu-w-10">
                    <Checkbox checked={sel.allSelected(pageItems.map((t) => t.id))} onChange={() => sel.toggleAll(pageItems.map((t) => t.id))} />
                  </th>
                  <th className="edu-py-2-5 edu-pl-4 edu-pr-3 edu-font-medium edu-w-32">Mã ticket</th>
                  <th className="edu-py-2-5 edu-pr-4 edu-font-medium">Tiêu đề</th>
                  <th className="edu-py-2-5 edu-pr-4 edu-font-medium">Nội dung</th>
                  <th className="edu-py-2-5 edu-pr-3 edu-font-medium edu-w-32">Ưu tiên</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-32">Trạng thái</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-40">Người gửi</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-36">Người nhận</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-32">Ngày tạo</th>
                  <th className="edu-py-2-5 edu-px-3 edu-font-medium edu-w-32">Cập nhật</th>
                  <th className="edu-py-2-5 edu-pl-3 edu-pr-4 edu-font-medium edu-text-right edu-w-20">Thao tác</th>
                </tr>
                {/* Hàng lọc theo cột */}
                <tr className="edu-border-b edu-border-ink-10">
                  <td className="edu-py-2 edu-pl-4 edu-pr-2" />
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
                    <Select className={cellInput} value={filters.assignee} onChange={(v) => setFilter("assignee", v)} options={ASSIGNEE_OPTIONS} />
                  </td>
                  <td className="edu-py-2 edu-px-3">
                    <input type="date" className={cellInput} value={filters.createdDay} onChange={(e) => setFilter("createdDay", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-px-3">
                    <input type="date" className={cellInput} value={filters.updatedDay} onChange={(e) => setFilter("updatedDay", e.target.value)} />
                  </td>
                  <td className="edu-py-2 edu-pl-3 edu-pr-4" />
                </tr>
              </thead>
              <tbody>
                {pageItems.map((t) => (
                  <tr key={t.id} className="edu-border-b edu-border-ink-5 edu-last-border-0 edu-hover-bg-ink-0-02 edu-cursor-pointer" onClick={() => openDetail(t)}>
                    <td className="edu-py-3 edu-pl-4 edu-pr-2" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={sel.isSelected(t.id)} onChange={() => sel.toggle(t.id)} />
                    </td>
                    <td className="edu-py-3 edu-pl-4 edu-pr-3 edu-text-xs edu-font-mono edu-text-ink">{t.code}</td>
                    <td className="edu-py-3 edu-pr-4 edu-text-sm edu-font-body edu-text-ink edu-max-w-220px edu-truncate" title={t.title}>{t.title}</td>
                    <td className="edu-py-3 edu-pr-4 edu-text-xs edu-font-body edu-text-ink-70 edu-max-w-320px edu-truncate" title={t.content}>{t.content}</td>
                    <td className="edu-py-3 edu-pr-3"><PriorityBadge value={t.priority} /></td>
                    <td className="edu-py-3 edu-px-3"><StatusBadge value={t.status} /></td>
                    <td className="edu-py-3 edu-px-3 edu-text-xs edu-font-body edu-text-ink-70 edu-max-w-160px edu-truncate" title={`${t.userName || ""} ${t.username || ""}`}>
                      {t.userName || t.username || "—"}
                      {t.className ? <span className="edu-text-ink-40"> · Lớp {t.className}</span> : null}
                    </td>
                    <td className="edu-py-3 edu-px-3 edu-text-xs edu-font-body edu-text-ink-70 edu-max-w-140px edu-truncate" title={assigneeLabel(t)}>{assigneeLabel(t)}</td>
                    <td className="edu-py-3 edu-px-3 edu-text-xs edu-text-8a7c63 edu-font-body edu-whitespace-nowrap">{formatTicketDate(t.createdAt)}</td>
                    <td className="edu-py-3 edu-px-3 edu-text-xs edu-text-8a7c63 edu-font-body edu-whitespace-nowrap">{formatTicketDate(t.updatedAt)}</td>
                    <td className="edu-py-3 edu-pl-3 edu-pr-4 edu-text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="edu-inline-flex edu-items-center edu-gap-1">
                        <button type="button" onClick={() => openDetail(t)} title="Xem chi tiết" className="edu-w-8 edu-h-8 edu-rounded-lg edu-inline-flex edu-items-center edu-justify-center edu-text-ink-45 edu-hover-text-teal edu-hover-bg-teal-10 edu-transition">
                          <Eye className="edu-w-4 edu-h-4" />
                        </button>
                        <button type="button" onClick={() => openDelete(t)} title="Xóa ticket" className="edu-w-8 edu-h-8 edu-rounded-lg edu-inline-flex edu-items-center edu-justify-center edu-text-ink-45 edu-hover-text-ticket edu-hover-bg-ticket-10 edu-transition">
                          <Trash2 className="edu-w-4 edu-h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Dạng thẻ (mobile luôn hiện; desktop khi chọn Lưới) */}
          <div className={`edu-management-grid ${mode === "list" ? "edu-md-hidden" : ""}`}>
            {pageItems.map((t) => (
              <GridCard
                key={t.id}
                title={t.title}
                badge={{ label: statusLabel(t.status), tone: statusTone(t.status) }}
                mono={t.code}
                description={t.content || undefined}
                meta={`Người gửi: ${t.userName || t.username || "—"}${t.className ? ` (Lớp ${t.className})` : ""} · Ưu tiên: ${priorityLabel(t.priority)} · Nhận: ${assigneeLabel(t)} · ${formatTicketDate(t.createdAt)}`}
                extra={<Checkbox checked={sel.isSelected(t.id)} onChange={() => sel.toggle(t.id)} label="Chọn để xóa" />}
                footerActions={[
                  { label: "Xem & trả lời", icon: <Eye />, onClick: () => openDetail(t), tone: "blue" },
                  { label: "Xoá", icon: <Trash2 />, onClick: () => openDelete(t), tone: "red" },
                ]}
              />
            ))}
          </div>
        </>
      )}

      {/* Modal chi tiết ticket — bố cục theo ảnh 2 (lưới nhãn + giá trị) */}
      {detail && (
        <Modal onClose={closeDetail} wide contentStyle={{ maxWidth: "min(860px, 95vw)" }}>
          <div className="edu-flex edu-items-start edu-justify-between edu-gap-3">
            <div>
              <h3 className="edu-font-display edu-text-xl edu-text-ink">Chi tiết ticket hỗ trợ</h3>
              <p className="edu-text-xs edu-text-8a7c63 edu-font-body edu-mt-0-5-f8e47d">
                Cập nhật trạng thái, ưu tiên và câu trả lời cho người gửi.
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
              <p className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Người nhận</p>
              <p className="edu-text-sm edu-font-body edu-text-ink edu-mt-0-5-f8e47d">{assigneeLabel(detail)}</p>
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

      {/* Modal tạo ticket */}
      {createOpen && (
        <Modal onClose={closeCreate}>
          <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-3">Tạo ticket hỗ trợ</h3>
          <form
            onSubmit={(e) => { e.preventDefault(); submitCreate(); }}
            className="edu-space-y-3"
          >
            <div>
              <label className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Tiêu đề</label>
              <input
                value={createForm.title}
                onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="VD: Không vào được game Vườn Thủ Hộ"
                autoComplete="off"
                className="edu-w-full note-card edu-px-4 edu-py-2-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-rounded-2xl edu-text-sm edu-outline-none"
              />
            </div>
            <div>
              <label className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63">Nội dung</label>
              <textarea
                value={createForm.content}
                onChange={(e) => setCreateForm((f) => ({ ...f, content: e.target.value }))}
                rows={4}
                placeholder="Mô tả vấn đề..."
                className="edu-w-full note-card edu-px-4 edu-py-2-5 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-rounded-2xl edu-text-sm edu-outline-none edu-resize-y"
              />
            </div>
            <Select
              label="Ưu tiên"
              value={createForm.priority}
              onChange={(v) => setCreateForm((f) => ({ ...f, priority: v }))}
              options={PRIORITY_OPTIONS}
            />
            {createError && <p className="edu-text-ticket edu-text-sm">{createError}</p>}
            <div className="edu-flex edu-justify-end edu-gap-2 edu-pt-1">
              <GhostButton type="button" onClick={closeCreate}>Hủy</GhostButton>
              <PrimaryButton type="submit" disabled={creating}>
                {creating ? "Đang tạo..." : "Tạo ticket"}
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      <UserReportsSection showToast={showToast} />

      <ConfirmModal
        open={confirm.open}
        title="Xóa ticket"
        message={confirm.item ? `Xóa ticket "${confirm.item.code}" — ${confirm.item.title}?` : ""}
        onConfirm={doDelete}
        onClose={closeDelete}
        confirmLabel="Xóa"
      />
    </div>
  );
}

// ── Báo cáo người dùng (an toàn cho bé) ──────────────────────────────────
// Mục riêng dưới bảng ticket: báo cáo học sinh gửi từ màn hình chat, lưu ở
// collection `reports` (server/src/services/reportService.js) — KHÔNG trộn
// vào ticket hỗ trợ vì ticket không có "người bị báo cáo". Giữ tối thiểu:
// danh sách + đánh dấu đã xử lý/mở lại.
const REPORT_REASON_LABELS = {
  harassment: "Quấy rối",
  bad_language: "Ngôn từ xấu",
  scam: "Lừa đảo",
  other: "Khác",
};

function UserReportsSection({ showToast }) {
  const [reports, setReports] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadReports = useCallback(() => {
    supportService.listReports(rangeAll())
      .then((res) => setReports(res.items || []))
      .catch(() => setReports([]));
  }, []);

  useEffect(() => {
    const t = setTimeout(loadReports, 0);
    return () => clearTimeout(t);
  }, [loadReports]);

  const setStatus = async (report, status) => {
    setBusyId(report.id);
    try {
      const updated = await supportService.updateReport(report.id, { status });
      setReports((prev) => (prev || []).map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
      showToast?.(status === "resolved" ? "Đã đánh dấu báo cáo là đã xử lý" : "Đã mở lại báo cáo", "success");
    } catch (e) {
      showToast?.(e.message || "Không cập nhật được báo cáo", "error");
    } finally {
      setBusyId(null);
    }
  };

  if (reports === null) return null;

  return (
    <div className="note-card edu-p-4 edu-sm-p-5">
      <h3 className="edu-font-display edu-text-base edu-text-ink edu-mb-1">
        Báo cáo người dùng · {reports.length}
      </h3>
      <p className="edu-text-xs edu-text-8a7c63 edu-font-body edu-mb-3">
        Báo cáo học sinh gửi từ màn hình trò chuyện khi bị quấy rối. Xử lý xong hãy đánh dấu để danh sách gọn lại.
      </p>
      {reports.length === 0 ? (
        <p className="edu-text-sm edu-text-8a7c63 edu-font-body edu-py-3 edu-text-center">Chưa có báo cáo nào.</p>
      ) : (
        <div className="edu-space-y-2">
          {reports.map((r) => (
            <div key={r.id} className="edu-flex edu-flex-wrap edu-items-center edu-gap-3 edu-px-3-5 edu-py-2-5 edu-rounded-2xl edu-border edu-border-ink-10 edu-bg-paper">
              <div className="edu-flex-1 edu-min-w-220px">
                <p className="edu-text-sm edu-font-body edu-text-ink">
                  <span className="edu-font-semibold">{r.reportedName || r.reportedUsername || r.reportedId}</span>
                  {r.reportedUsername ? <span className="edu-text-8a7c63"> (@{r.reportedUsername})</span> : null}
                  {" — "}{REPORT_REASON_LABELS[r.reason] || r.reason}
                </p>
                <p className="edu-text-xs edu-text-8a7c63 edu-font-body">
                  Người báo cáo: {r.reporterName || r.reporterUsername || r.reporterId} · {formatTicketDate(r.createdAt)}
                  {r.note ? ` · "${r.note}"` : ""}
                </p>
              </div>
              {r.status === "resolved" ? (
                <>
                  <span className="edu-px-2 edu-py-0-5 edu-rounded-md edu-text-11px edu-font-mono edu-bg-2f9e44-10 edu-text-2f9e44">Đã xử lý</span>
                  <GhostButton onClick={() => setStatus(r, "open")} disabled={busyId === r.id}>Mở lại</GhostButton>
                </>
              ) : (
                <>
                  <span className="edu-px-2 edu-py-0-5 edu-rounded-md edu-text-11px edu-font-mono edu-bg-ticket-10 edu-text-ticket">Chưa xử lý</span>
                  <PrimaryButton onClick={() => setStatus(r, "resolved")} disabled={busyId === r.id} className="edu-imp-px-3-5 edu-imp-py-1-5 edu-text-xs">
                    Đánh dấu đã xử lý
                  </PrimaryButton>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

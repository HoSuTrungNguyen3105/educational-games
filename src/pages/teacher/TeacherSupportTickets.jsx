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
import { ErrorState, IconClose, Loader, ManagementHeader, Modal, Select, cardGridClass, tableWrapClass, useViewMode, ViewToggle, Button, Input } from "../../components/ui";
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
        <div className="teacher-support-tickets__text admin-muted-text note-card">
          Bạn không có quyền xem trang này (cần quyền <span className="teacher-support-tickets__text--2">support.view</span>).
        </div>
      </div>
    );
  }

  const filterActive = search || Object.entries(filters).some(([k, v]) => (k === "priority" || k === "status" ? v !== "all" : v));
  const clearFilters = () => { setSearch(""); setFilters(EMPTY_FILTERS); setRange({ from: 1, size: TICKET_PAGE_SIZE }); };
  const cellInput = "teacher-support-tickets__cell-input admin-paper-surface admin-bg-surface";

  return (
    <div className="teacher-support-tickets__block">
      <div className="edu-page-head-row">
        {embedded
          ? <p className="teacher-support-tickets__text--3 admin-muted-text">Ticket được gán cho bạn phụ trách — lọc theo người gửi, trạng thái, ưu tiên và ngày.</p>
          : <ManagementHeader subtitle="Hệ thống" title="Hỗ trợ lớp" />}
        <div className="edu-page-title__actions">
          <Input variant="search" value={search} onChange={setSearch} placeholder="Tìm ticket" className="teacher-support-tickets__search-input" />
          <Button
            type="button"
            onClick={clearFilters}
            disabled={!filterActive}
            title="Xoá bộ lọc"
            className="teacher-support-tickets__button admin-muted-text admin-paper-surface admin-bg-surface"
          >
            <Filter className="teacher-support-tickets__filter" />
          </Button>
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

      <p className="teacher-support-tickets__text--4 admin-muted-text">
        Chỉ hiện các ticket học sinh lớp bạn gửi (ticket được gán cho giáo viên phụ trách lớp).
      </p>

      {error && !tickets ? (
        <ErrorState subtitle={error} onRetry={load} />
      ) : !tickets ? (
        <Loader label="Đang tải ticket..." />
      ) : total === 0 ? (
        <div className="teacher-support-tickets__text--5 admin-muted-text note-card">
          Chưa có ticket nào được gán cho bạn.
        </div>
      ) : (
        <>
          <div className={`teacher-support-tickets__block--2 note-card ${tableWrapClass(mode)}`}>
            <table className="teacher-support-tickets__table">
              <thead>
                <tr className="teacher-support-tickets__table-row admin-muted-text">
                  <th className="teacher-support-tickets__header-cell">Mã ticket</th>
                  <th className="teacher-support-tickets__header-cell--2">Tiêu đề</th>
                  <th className="teacher-support-tickets__header-cell--2">Nội dung</th>
                  <th className="teacher-support-tickets__header-cell--3">Ưu tiên</th>
                  <th className="teacher-support-tickets__header-cell--4">Trạng thái</th>
                  <th className="teacher-support-tickets__header-cell--5">Người gửi</th>
                  <th className="teacher-support-tickets__header-cell--5">Ngày tạo</th>
                  <th className="teacher-support-tickets__header-cell--6">Thao tác</th>
                </tr>
                <tr className="teacher-support-tickets__table-row--2">
                  <td className="teacher-support-tickets__cell">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.code} onChange={(e) => setFilter("code", e.target.value)} />
                  </td>
                  <td className="teacher-support-tickets__cell--2">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.title} onChange={(e) => setFilter("title", e.target.value)} />
                  </td>
                  <td className="teacher-support-tickets__cell--2">
                     <Input variant="plain" eventChange className={cellInput} placeholder="Tìm kiếm" value={filters.content} onChange={(e) => setFilter("content", e.target.value)} />
                  </td>
                  <td className="teacher-support-tickets__cell--3">
                    <Select className={cellInput} value={filters.priority} onChange={(v) => setFilter("priority", v)} options={[{ value: "all", label: "Tất cả" }, ...PRIORITY_OPTIONS]} />
                  </td>
                  <td className="teacher-support-tickets__cell--4">
                    <Select className={cellInput} value={filters.status} onChange={(v) => setFilter("status", v)} options={[{ value: "all", label: "Tất cả" }, ...STATUS_OPTIONS]} />
                  </td>
                  <td className="teacher-support-tickets__cell--4">
                    <Input variant="plain" eventChange className={cellInput} placeholder="Tìm người gửi" value={filters.sender} onChange={(e) => setFilter("sender", e.target.value)} />
                  </td>
                  <td className="teacher-support-tickets__cell--4">
                    <Input variant="plain" eventChange type="date" className={cellInput} value={filters.createdDay} onChange={(e) => setFilter("createdDay", e.target.value)} />
                  </td>
                  <td className="teacher-support-tickets__cell--5" />
                </tr>
              </thead>
              <tbody>
                {pageItems.map((t) => (
                  <tr key={t.id} className="teacher-support-tickets__table-row--3" onClick={() => openDetail(t)}>
                    <td className="teacher-support-tickets__cell--6">{t.code}</td>
                    <td className="teacher-support-tickets__cell--7" title={t.title}>{t.title}</td>
                    <td className="teacher-support-tickets__cell--8 admin-muted-text" title={t.content}>{t.content}</td>
                    <td className="teacher-support-tickets__cell--9"><PriorityBadge value={t.priority} /></td>
                    <td className="teacher-support-tickets__cell--10"><StatusBadge value={t.status} /></td>
                    <td className="teacher-support-tickets__cell--11 admin-muted-text" title={`${t.userName || ""} ${t.username || ""}`}>
                      {t.userName || t.username || "—"}
                      {t.className ? <span className="teacher-support-tickets__text--6 admin-muted-text"> · Lớp {t.className}</span> : null}
                    </td>
                    <td className="teacher-support-tickets__cell--12 admin-muted-text">{formatTicketDate(t.createdAt)}</td>
                    <td className="teacher-support-tickets__cell--13" onClick={(e) => e.stopPropagation()}>
                      <Button type="button" onClick={() => openDetail(t)} title="Xem chi tiết" className="teacher-support-tickets__button--2 admin-muted-text">
                        <Eye className="teacher-support-tickets__eye" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={cardGridClass(mode)}>
            {pageItems.map((t) => (
              <Button key={t.id} type="button" onClick={() => openDetail(t)} className="teacher-support-tickets__button--3 note-card">
                <div className="teacher-support-tickets__layout admin-flex-row">
                  <span className="teacher-support-tickets__text--7">{t.code}</span>
                  <StatusBadge value={t.status} />
                </div>
                <p className="teacher-support-tickets__text--8">{t.title}</p>
                <p className="teacher-support-tickets__text--9 admin-muted-text">{t.content}</p>
                <p className="teacher-support-tickets__text--10 admin-muted-text">
                  Người gửi: {t.userName || t.username || "—"}{t.className ? ` · Lớp ${t.className}` : ""}
                </p>
                <div className="teacher-support-tickets__layout--2 admin-flex-row">
                  <PriorityBadge value={t.priority} />
                  <span className="teacher-support-tickets__text--11 admin-muted-text">{formatTicketDate(t.createdAt)}</span>
                </div>
              </Button>
            ))}
          </div>
        </>
      )}

      {detail && (
        <Modal onClose={closeDetail} wide contentStyle={{ maxWidth: "min(860px, 95vw)" }}>
          <div className="teacher-support-tickets__layout--3 admin-flex-row">
            <div>
              <h3 className="teacher-support-tickets__subsection-title">Chi tiết ticket hỗ trợ</h3>
              <p className="teacher-support-tickets__text--12 admin-muted-text">
                Cập nhật trạng thái và trả lời cho {detail.userName || detail.username || "người gửi"}.
              </p>
            </div>
            <Button type="button" onClick={closeDetail} title="Đóng" className="teacher-support-tickets__button--4 admin-muted-text">
              <IconClose className="teacher-support-tickets__icon-close" />
            </Button>
          </div>

          <div className="teacher-support-tickets__grid">
            <div>
              <p className="teacher-support-tickets__text--13 admin-muted-text">Mã ticket</p>
              <p className="teacher-support-tickets__text--14">{detail.code}</p>
            </div>
            <div>
              <p className="teacher-support-tickets__text--13 admin-muted-text">Người gửi</p>
              <p className="teacher-support-tickets__text--15">
                {detail.userName || detail.username || "—"}
                {detail.username ? <span className="teacher-support-tickets__text--16 admin-muted-text"> · @{detail.username}</span> : null}
                {detail.className ? <span className="teacher-support-tickets__text--16 admin-muted-text"> · Lớp {detail.className}</span> : null}
                {detail.userRole ? <span className="teacher-support-tickets__text--16 admin-muted-text"> · {{ admin: "Quản trị viên", teacher: "Giáo viên", parent: "Phụ huynh", student: "Học sinh" }[detail.userRole] || detail.userRole}</span> : null}
              </p>
            </div>
            <div>
              <p className="teacher-support-tickets__text--13 admin-muted-text">Tiêu đề</p>
              <p className="teacher-support-tickets__text--15">{detail.title}</p>
            </div>
            <div>
              <p className="teacher-support-tickets__text--13 admin-muted-text">Ngày tạo</p>
              <p className="teacher-support-tickets__text--15">{formatTicketDate(detail.createdAt)}</p>
            </div>
            <div className="teacher-support-tickets__block--3">
              <p className="teacher-support-tickets__text--13 admin-muted-text">Nội dung</p>
              <p className="teacher-support-tickets__text--17 admin-muted-text">{detail.content || "—"}</p>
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
            <div className="teacher-support-tickets__block--3">
              <label className="teacher-support-tickets__label admin-muted-text">Phản hồi</label>
              <Input type="textarea" variant="plain" eventChange
                value={detailForm.reply}
                onChange={(e) => setDetailForm((f) => ({ ...f, reply: e.target.value }))}
                rows={3}
                placeholder="Nội dung trả lời người gửi (không bắt buộc)"
                className="teacher-support-tickets__textarea admin-paper-surface admin-bg-surface"
              />
            </div>
          </div>

          <div className="teacher-support-tickets__layout--4 admin-flex-row">
            <p className="teacher-support-tickets__text--11 admin-muted-text">Cập nhật lần gần nhất: {formatTicketDate(detail.updatedAt)}</p>
            <div className="teacher-support-tickets__layout--5 admin-flex-row">
              <Button variant="ghost" onClick={closeDetail}>Đóng</Button>
              <Button variant="primary" onClick={saveDetail} disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

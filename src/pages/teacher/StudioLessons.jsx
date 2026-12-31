import { useCallback, useEffect, useState } from "react";
import { BarChart3, Copy, Link2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { navigate } from "../../lib/router.js";
import { lessonService } from "../../services/lessonService.js";
import { useSubjectOptions, useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import { BulkDeleteBar, Checkbox, ConfirmModal, FormModal, GridCard, RowActions, ManagementHeader, ManagementTable, Button, Select } from "../../components/ui";
import LessonProgressModal from "./studio/LessonProgressModal.jsx";
import "../../styles/pages/teacher/studio/studio.css";
import { useRangePager } from "../../hooks/useRangePager.js";
import { formatDateTimeVN } from "../../lib/formatVi.js";

// StudioLessons — danh sách bài học của giáo viên tại
// /dashboard/ai-lesson-creator (menu "Tạo bài học AI", tách khỏi AI Studio
// cũ theo REFACTOR_AI_STUDIO.md), dùng đúng kit lưới dùng chung
// (ManagementTable + GridCard) như các trang quản lý khác. Tạo mới xong
// vào thẳng editor; nhân bản ghép từ GET (bản đầy đủ) + POST tạo mới vì
// API không có endpoint clone riêng.
//
// Phân trang PHÍA SERVER theo mẫu trang /dashboard/permissions: trang
// gọi listMine kèm ?from=&to= + search/status (server đã hỗ trợ sẵn) và
// hiện cụm RangePagination dùng chung qua prop serverPager của
// ManagementTable — tìm kiếm/lọc chạy trên toàn phạm vi vai trò: admin
// thấy mọi bài học (khớp tổng ở Tổng quan/metrics), giáo viên chỉ bài
// của mình; subtitle hiện tổng/xuất bản/nháp của đúng phạm vi đó
// (pagination.lessonCounts, không đổi theo bộ lọc).

const PER_PAGE = 10;

const CREATE_FIELDS = [
  { name: "title", label: "Tên bài học", placeholder: "VD: Bảng nhân 4 — Toán lớp 3" },
  { name: "subjectId", label: "Môn học", type: "select", options: [{ value: "", label: "— Chọn môn học —" }] },
  {
    name: "grade", label: "Lớp", type: "select",
    options: [
      { value: "", label: "Chưa phân lớp" },
      ...[1, 2, 3, 4, 5].map((g) => ({ value: String(g), label: `Lớp ${g}` })),
    ],
  },
];

function fmtDate(iso) {
  return formatDateTimeVN(iso);
}

function StatusBadge({ status }) {
  return status === "published"
    ? <span className="edu-grid-badge edu-grid-badge--mint">Đã xuất bản</span>
    : <span className="edu-grid-badge edu-grid-badge--gold">Nháp</span>;
}

export default function StudioLessons({ showToast }) {
  const [lessons, setLessons] = useState(null);
  const [total, setTotal] = useState(0);
  // Đếm trên TOÀN phạm vi vai trò (admin: toàn hệ thống — khớp Tổng quan;
  // giáo viên: bài của mình), không theo tìm kiếm/lọc trạng thái.
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: "", subjectId: "", grade: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [progressLesson, setProgressLesson] = useState(null);
  const { askConfirm, confirmProps } = useConfirm();

  // Chọn nhiều: xóa hàng loạt + Xuất bản/Gỡ xuất bản hàng loạt
  // (PATCH /lessons/bulk — server đi qua đúng publish/unpublish đơn lẻ).
  const sel = useBulkSelection();
  const [bulkBusy, setBulkBusy] = useState(false);
  const reportBulk = (r, okLabel, okKey) => {
    const parts = [];
    if (r[okKey]?.length) parts.push(`${okLabel} ${r[okKey].length} bài học`);
    if (r.failed.length) parts.push(`${r.failed.length} không thực hiện được`);
    showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r[okKey]?.length ? "error" : undefined);
  };
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkBusy(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => lessonService.bulkRemove(ids));
      reportBulk(r, "Đã xóa", "deleted");
      sel.clear(); load();
    } catch (e) { showToast?.(e?.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkBusy(false); }
  };
  const doBulkStatus = (status) => async () => {
    if (!sel.count) return;
    setBulkBusy(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => lessonService.bulkUpdate(ids, { status }));
      reportBulk(r, status === "published" ? "Đã xuất bản" : "Đã gỡ xuất bản", "updated");
      sel.clear(); load();
    } catch (e) { showToast?.(e?.message || "Không thể cập nhật hàng loạt", "error"); }
    finally { setBulkBusy(false); }
  };
  // Môn học lấy từ API /subjects — select chọn theo _id (subjectId);
  // bài học chỉ lưu subjectId, tên môn tra từ id khi hiển thị.
  const subjectOptions = useSubjectOptions();
  const createFields = CREATE_FIELDS.map((f) => (f.name === "subjectId"
    ? { ...f, options: [{ value: "", label: "— Chọn môn học —" }, ...subjectOptions.map((s) => ({ value: s.id, label: s.name }))] }
    : f));
  const pager = useRangePager(total, PER_PAGE);

  // Link học sinh vào thẳng bài (#/lessons/:id) — chỉ có ý nghĩa khi bài
  // đã xuất bản (học sinh phải đăng nhập, xem LessonListPage/LessonPlayPage).
  const copyLink = async (item) => {
    const url = `${window.location.origin}${window.location.pathname}#/lessons/${item.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast?.("Đã sao chép link bài học — gửi link này cho học sinh", "success");
    } catch {
      showToast?.(`Link bài học: ${url}`, "success");
    }
  };

  const load = useCallback(async () => {
    try {
      const res = await lessonService.listMine({
        ...pager.range,
        search: debouncedQuery || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
      setLessons(res?.data || []);
      setTotal(res?.pagination?.total ?? (res?.data || []).length);
      if (res?.pagination?.lessonCounts) setCounts(res.pagination.lessonCounts);
      setError("");
    } catch (e) {
      setError(e?.message || "Không tải được danh sách bài học");
    }
    // pager.range suy ra từ page hiện tại — load chạy lại khi trang đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pager.range.from, pager.range.to, debouncedQuery, statusFilter]);

  // Nạp dữ liệu khi mở trang — pattern chuẩn của khu dashboard (như
  // ImageLibrary/useCrudList); rule set-state-in-effect của bộ lint hiện
  // tại bắt cả pattern này ở code cũ nên tắt riêng cho dòng này.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  // Gõ tìm kiếm: chờ 350ms rồi về trang 1 với từ khoá mới (mẫu Permissions).
  useEffect(() => {
    const t = setTimeout(() => {
      pager.setPage(1);
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Xoá/nhân bản làm tổng co lại: trang vượt quá trang cuối thì lùi về.
  useEffect(() => {
    if (total > 0 && pager.page > pager.totalPages) pager.setPage(pager.totalPages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const submitCreate = async () => {
    if (!form.title.trim()) { setCreateError("Vui lòng nhập tên bài học"); return; }
    setCreating(true);
    setCreateError("");
    try {
      const pickedSubject = subjectOptions.find((s) => s.id === form.subjectId);
      const lesson = await lessonService.create({
        title: form.title.trim(),
        subjectId: pickedSubject ? pickedSubject.id : null,
        grade: form.grade === "" ? null : Number(form.grade),
        pages: [{ id: `page-${Math.random().toString(36).slice(2, 9)}`, title: "Trang 1", elements: [] }],
      });
      setCreateOpen(false);
      setForm({ title: "", subjectId: "", grade: "" });
      showToast?.("Đã tạo bài học", "success");
      navigate(`/dashboard/ai-lesson-creator/${lesson.id}`);
    } catch (e) {
      setCreateError(e?.message || "Tạo bài học thất bại");
    } finally { setCreating(false); }
  };

  const duplicate = async (item) => {
    setBusyId(item.id);
    try {
      const full = await lessonService.get(item.id);
      const created = await lessonService.create({
        title: `${full.title || "Bài học"} (bản sao)`.slice(0, 200),
        subjectId: full.subjectId || null,
        grade: full.grade ?? null,
        description: full.description || "",
        objectives: Array.isArray(full.objectives)?full.objectives:[], schemaVersion:2, assets:full.assets||[],
        pages: full.pages || [],
      });
      showToast?.("Đã nhân bản bài học", "success");
      await load();
      return created;
    } catch (e) {
      showToast?.(e?.message || "Nhân bản thất bại", "error");
    } finally { setBusyId(null); }
  };

  const askRemove = (item) => {
    askConfirm({
      title: "Xoá bài học",
      message: `Xoá bài học "${item.title || "(chưa có tên)"}"? Hành động này không thể hoàn tác.`,
      onConfirm: async () => {
        try {
          await lessonService.remove(item.id);
          showToast?.("Đã xoá bài học", "success");
          load();
        } catch (e) {
          showToast?.(e?.message || "Xoá thất bại", "error");
        }
      },
    });
  };

  return (
    <div>
      <ManagementHeader title="Tạo bài học" subtitle={counts
        ? `${counts.scope === "all" ? "Toàn hệ thống" : "Bài của tôi"}: tổng ${counts.total} bài học · ${counts.published} đã xuất bản · ${counts.draft} nháp`
        : "Soạn bài học tương tác: trang, câu hỏi và game — xuất bản cho học sinh học ngay trong EduPlay"}>
        <Button variant="primary" className="studio-lessons__primary-button" onClick={() => navigate("/dashboard/ai-lesson-creator/generate")}>
          <Sparkles className="studio-lessons__sparkles" /> Tạo bài học với AI
        </Button>
        <Select variant="plain" eventChange value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); pager.setPage(1); }}
          className="studio-lessons__select admin-panel-surface admin-bg-surface note-card">
          <option value="all">Tất cả trạng thái</option>
          <option value="draft">Bản nháp</option>
          <option value="published">Đã xuất bản</option>
        </Select>
      </ManagementHeader>

      <BulkDeleteBar count={sel.count} itemLabel="bài học" deleting={bulkBusy}
        onDeleteSelected={doBulkRemove} onClear={sel.clear}
        actions={[
          { key: "publish", label: "Xuất bản", onAction: doBulkStatus("published") },
          { key: "unpublish", label: "Gỡ xuất bản", onAction: doBulkStatus("draft") },
        ]} />

      <ManagementTable
        viewKey="studio-lessons"
        data={lessons}
        serverPager={pager.props}
        error={error && !lessons ? error : null}
        onRetry={load}
        emptyLabel={query || statusFilter !== "all"
          ? "Không có bài học nào khớp bộ lọc."
          : "Chưa có bài học nào — bấm “Bài học mới” để soạn bài đầu tiên."}
        onCreate={() => { setCreateError(""); setCreateOpen(true); }}
        addLabel="Bài học mới"
        search={{ value: query, onChange: setQuery, placeholder: "Tìm bài học, môn học…" }}
        headers={[<Checkbox key="sel-all" checked={sel.allSelected((lessons ?? []).map((l) => l.id))} onChange={() => sel.toggleAll((lessons ?? []).map((l) => l.id))} />, "Tên bài học", "Môn", "Lớp", "Trạng thái", "Trang", "Cập nhật", ""]}
        renderGridCard={(lesson) => (
          <GridCard
            key={lesson.id}
            title={lesson.title || "(Chưa có tên)"}
            badge={lesson.status === "published"
              ? { label: "Đã xuất bản", tone: "mint" }
              : { label: "Nháp", tone: "gold" }}
            mono={subjectOptions.find((s) => s.id === lesson.subjectId)?.name || undefined}
            description={lesson.description || undefined}
            media={lesson.coverImage
              ? <img src={lesson.coverImage} alt="" className="studio-lessons__management-table" />
              : undefined}
            extra={(
              <div className="studio-lessons__management-table--2 admin-flex-row">
                <Checkbox checked={sel.isSelected(lesson.id)} onChange={() => sel.toggle(lesson.id)} label="Chọn để xóa / cập nhật" />
                {lesson.status === "published" && (
                  <Button type="button" onClick={() => copyLink(lesson)}
                    className="studio-lessons__management-table--3">
                    <Link2 className="studio-lessons__management-table--4" /> Sao chép link cho học sinh
                  </Button>
                )}
              </div>
            )}
            meta={`${lesson.pageCount} trang · ${lesson.elementCount} phần tử · Cập nhật ${fmtDate(lesson.updatedAt)}`}
            footerActions={[
              { label: "Soạn bài", icon: <Pencil />, onClick: () => navigate(`/dashboard/ai-lesson-creator/${lesson.id}`), tone: "blue" },
              { label: "Tiến độ", icon: <BarChart3 />, onClick: () => setProgressLesson(lesson), tone: "muted" },
              { label: busyId === lesson.id ? "Đang sao…" : "Nhân bản", icon: <Copy />, onClick: () => duplicate(lesson), tone: "muted" },
              { label: "Xoá", icon: <Trash2 />, onClick: () => askRemove(lesson), tone: "red" },
            ]}
          />
        )}
        renderRow={(lesson) => (
          <tr key={lesson.id} className="studio-lessons__management-table--5">
            <td className="studio-lessons__management-table--6">
              <Checkbox checked={sel.isSelected(lesson.id)} onChange={() => sel.toggle(lesson.id)} />
            </td>
            <td className="studio-lessons__management-table--7">{lesson.title || "(Chưa có tên)"}</td>
            <td className="studio-lessons__management-table--8">{subjectOptions.find((s) => s.id === lesson.subjectId)?.name || "—"}</td>
            <td className="studio-lessons__management-table--8">{lesson.grade ? `Lớp ${lesson.grade}` : "—"}</td>
            <td className="studio-lessons__management-table--6"><StatusBadge status={lesson.status} /></td>
            <td className="studio-lessons__management-table--8">{lesson.pageCount}</td>
            <td className="studio-lessons__management-table--8">{fmtDate(lesson.updatedAt)}</td>
            <td className="studio-lessons__management-table--6">
              <RowActions variant="icon" actions={[
                { label: "Soạn bài", icon: <Pencil />, onClick: () => navigate(`/dashboard/ai-lesson-creator/${lesson.id}`), tone: "muted" },
                { label: "Tiến độ học sinh", icon: <BarChart3 />, onClick: () => setProgressLesson(lesson), tone: "muted" },
                ...(lesson.status === "published" ? [{ label: "Sao chép link cho học sinh", icon: <Link2 />, onClick: () => copyLink(lesson), tone: "muted" }] : []),
                { label: "Nhân bản", icon: <Copy />, onClick: () => duplicate(lesson), tone: "muted" },
                { label: "Xoá", icon: <Trash2 />, onClick: () => askRemove(lesson), tone: "red" },
              ]} />
            </td>
          </tr>
        )}
      />

      <FormModal
        open={createOpen}
        title="bài học"
        fields={createFields}
        values={form}
        onChange={(name, value) => setForm((f) => ({ ...f, [name]: value }))}
        onSubmit={submitCreate}
        onClose={() => setCreateOpen(false)}
        error={createError}
        saving={creating}
      />

      {progressLesson && (
        <LessonProgressModal lesson={progressLesson} onClose={() => setProgressLesson(null)} />
      )}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}

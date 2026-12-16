import { useCallback, useEffect, useState } from "react";
import { BarChart3, Copy, Database, Link2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { navigate } from "../../lib/router.js";
import { lessonService } from "../../services/lessonService.js";
import { useSubjectOptions, useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import {
  BulkDeleteBar, Checkbox, ConfirmModal, FormModal, GridCard, IconButton, ManagementHeader, ManagementTable, PrimaryButton,
} from "../../components/ui";
import LessonProgressModal from "./studio/LessonProgressModal.jsx";
import "./studio/studio.css";
import { useRangePager } from "../../hooks/useRangePager.js";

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
// ManagementTable — tìm kiếm/lọc chạy trên toàn bộ bài của giáo viên.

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
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
}

function StatusBadge({ status }) {
  return status === "published"
    ? <span className="edu-grid-badge edu-grid-badge--mint">Đã xuất bản</span>
    : <span className="edu-grid-badge edu-grid-badge--gold">Nháp</span>;
}

export default function StudioLessons({ showToast }) {
  const [lessons, setLessons] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: "", subjectId: "", grade: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [seeding, setSeeding] = useState(false);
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
        objectives: full.objectives || "",
        pages: full.pages || [],
      });
      showToast?.("Đã nhân bản bài học", "success");
      await load();
      return created;
    } catch (e) {
      showToast?.(e?.message || "Nhân bản thất bại", "error");
    } finally { setBusyId(null); }
  };

  // Seed bài học từ file seed.js trong code vào DB (chỉ admin; server
  // idempotent theo seedKey + tiêu đề nên bấm lại không nhân bản).
  const askSeedFromFile = () => {
    askConfirm({
      title: "Seed bài học từ seed.js",
      message: "Nạp các bài học có sẵn trong file seed của code vào cơ sở dữ liệu? Bài đã có sẽ được bỏ qua, bài đã sửa không bị ghi đè.",
      confirmLabel: "Seed ngay",
      onConfirm: async () => {
        setSeeding(true);
        try {
          const r = await lessonService.seedFromFile();
          showToast?.(
            `Đã seed từ seed.js: thêm mới ${r?.created ?? 0} bài, bỏ qua ${r?.skipped ?? 0} bài đã có`,
            "success",
          );
          load();
        } catch (e) {
          showToast?.(e?.message || "Seed bài học thất bại", "error");
        } finally { setSeeding(false); }
      },
    });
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
      <ManagementHeader title="Tạo bài học" subtitle="Soạn bài học tương tác: trang, câu hỏi và game — xuất bản cho học sinh học ngay trong EduPlay">
        <PrimaryButton className="inline-flex items-center gap-2" onClick={() => navigate("/dashboard/ai-lesson-creator/generate")}>
          <Sparkles className="w-4 h-4" /> Tạo bài học với AI
        </PrimaryButton>
        <PrimaryButton className="inline-flex items-center gap-2" onClick={askSeedFromFile} disabled={seeding}>
          <Database className="w-4 h-4" /> {seeding ? "Đang seed…" : "Seed bài học từ seed.js"}
        </PrimaryButton>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); pager.setPage(1); }}
          className="note-card px-3 py-2 text-sm border-ink/10 bg-paper2">
          <option value="all">Tất cả trạng thái</option>
          <option value="draft">Bản nháp</option>
          <option value="published">Đã xuất bản</option>
        </select>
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
              ? <img src={lesson.coverImage} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0 border border-ink/10" />
              : undefined}
            extra={(
              <div className="flex flex-col items-start gap-1">
                <Checkbox checked={sel.isSelected(lesson.id)} onChange={() => sel.toggle(lesson.id)} label="Chọn để xóa / cập nhật" />
                {lesson.status === "published" && (
                  <button type="button" onClick={() => copyLink(lesson)}
                    className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2F6FED] hover:underline">
                    <Link2 className="w-3.5 h-3.5" /> Sao chép link cho học sinh
                  </button>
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
          <tr key={lesson.id} className="border-b border-ink/5 last:border-0">
            <td className="px-5 py-3">
              <Checkbox checked={sel.isSelected(lesson.id)} onChange={() => sel.toggle(lesson.id)} />
            </td>
            <td className="px-5 py-3 font-body font-semibold text-ink">{lesson.title || "(Chưa có tên)"}</td>
            <td className="px-5 py-3 font-body text-ink">{subjectOptions.find((s) => s.id === lesson.subjectId)?.name || "—"}</td>
            <td className="px-5 py-3 font-body text-ink">{lesson.grade ? `Lớp ${lesson.grade}` : "—"}</td>
            <td className="px-5 py-3"><StatusBadge status={lesson.status} /></td>
            <td className="px-5 py-3 font-body text-ink">{lesson.pageCount}</td>
            <td className="px-5 py-3 font-body text-ink">{fmtDate(lesson.updatedAt)}</td>
            <td className="px-5 py-3">
              <div className="flex items-center justify-end gap-2">
                <IconButton title="Soạn bài" onClick={() => navigate(`/dashboard/ai-lesson-creator/${lesson.id}`)}><Pencil /></IconButton>
                <IconButton title="Tiến độ học sinh" onClick={() => setProgressLesson(lesson)}><BarChart3 /></IconButton>
                {lesson.status === "published" && (
                  <IconButton title="Sao chép link cho học sinh" onClick={() => copyLink(lesson)}><Link2 /></IconButton>
                )}
                <IconButton title="Nhân bản" onClick={() => duplicate(lesson)}><Copy /></IconButton>
                <IconButton title="Xoá" tone="danger" onClick={() => askRemove(lesson)}><Trash2 /></IconButton>
              </div>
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

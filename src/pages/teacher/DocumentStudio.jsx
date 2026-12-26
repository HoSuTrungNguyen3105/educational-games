import { useCallback, useEffect, useState } from "react";
import { Copy, FileText, LayoutTemplate, Pencil, Presentation, Trash2, Upload } from "lucide-react";
import { navigate } from "../../lib/router.js";
import { documentService } from "../../services/documentService.js";
import { templateSourceFor } from "../../lib/documents/templates.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import { useBulkSelection, bulkInChunks } from "../../lib/hooks.js";
import {
  BulkDeleteBar, Checkbox, ConfirmModal, FormModal, GridCard, IconButton, ManagementHeader, ManagementTable,
} from "../../components/ui";
import DocumentUploadModal from "./documents/DocumentUploadModal.jsx";
import { useRangePager } from "../../hooks/useRangePager.js";
import { formatDateTimeVN } from "../../lib/formatVi.js";

// DocumentStudio — danh sách tài liệu của Teacher Document Studio tại
// /dashboard/documents, dùng đúng kit lưới dùng chung (ManagementTable +
// GridCard) như các trang quản lý khác. Tạo mới: chọn loại Word /
// PowerPoint và chế độ soạn (HTML/CSS hoặc JSON), tài liệu được nạp sẵn
// MẪU tương ứng để giáo viên sửa ngay. Nhân bản = GET bản đầy đủ + POST.
//
// Phân trang PHÍA SERVER theo mẫu trang /dashboard/permissions: trang gọi
// listMine kèm ?from=&to= + search/docType (server đã hỗ trợ sẵn các tham
// số này) và hiện cụm RangePagination dùng chung qua prop serverPager của
// ManagementTable — tìm kiếm/lọc chạy trên toàn bộ tài liệu của giáo viên,
// không chỉ trong trang đang xem.

const PER_PAGE = 10;

const CREATE_FIELDS = [
  { name: "name", label: "Tên tài liệu", placeholder: "VD: Phiếu bài tập Toán — Tuần 5" },
  {
    name: "docType", label: "Loại tài liệu", type: "select",
    options: [
      { value: "word", label: "Word (trang A4, xuất .docx)" },
      { value: "powerpoint", label: "PowerPoint (slide)" },
    ],
  },
  {
    name: "mode", label: "Chế độ soạn", type: "select",
    options: [
      { value: "html", label: "HTML/CSS (trình soạn mã)" },
      { value: "json", label: "JSON (dữ liệu cấu trúc)" },
    ],
  },
];

function fmtDate(iso) {
  return formatDateTimeVN(iso);
}

function fmtSize(bytes) {
  if (!bytes && bytes !== 0) return "—";
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

const typeLabel = (t) => (t === "powerpoint" ? "PowerPoint" : "Word");
const modeLabel = (m) => (m === "json" ? "JSON" : "HTML/CSS");

export default function DocumentStudio({ showToast }) {
  const [docs, setDocs] = useState(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: "", docType: "word", mode: "html" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();
  const pager = useRangePager(total, PER_PAGE);

  const load = useCallback(async () => {
    try {
      const res = await documentService.listMine({
        ...pager.range,
        search: debouncedQuery || undefined,
        docType: typeFilter !== "all" ? typeFilter : undefined,
      });
      setDocs(res?.data || []);
      setTotal(res?.pagination?.total ?? (res?.data || []).length);
      setError("");
    } catch (e) {
      setError(e?.message || "Không tải được danh sách tài liệu");
    }
    // pager.range suy ra từ page hiện tại — load chạy lại khi trang đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pager.range.from, pager.range.to, debouncedQuery, typeFilter]);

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

  // Xoá/nhân bản làm tổng co lại: nếu trang hiện tại vượt quá trang cuối
  // thì lùi về trang cuối (pager tự kẹp khi tính khoảng, đây là đồng bộ
  // state để lần nạp sau dùng đúng trang).
  useEffect(() => {
    if (total > 0 && pager.page > pager.totalPages) pager.setPage(pager.totalPages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const submitCreate = async () => {
    if (!form.name.trim()) { setCreateError("Vui lòng nhập tên tài liệu"); return; }
    setCreating(true);
    setCreateError("");
    try {
      const doc = await documentService.create({
        name: form.name.trim(),
        docType: form.docType,
        mode: form.mode,
        source: templateSourceFor(form.docType, form.mode),
      });
      setCreateOpen(false);
      setForm({ name: "", docType: "word", mode: "html" });
      showToast?.("Đã tạo tài liệu", "success");
      navigate(`/dashboard/documents/${doc.id}`);
    } catch (e) {
      setCreateError(e?.message || "Tạo tài liệu thất bại");
    } finally { setCreating(false); }
  };

  const createFromUpload = async (result) => {
    try {
      const doc = await documentService.create({
        name: result.name,
        docType: result.docType,
        mode: result.mode,
        source: result.source,
      });
      // File .pptx mang theo tỷ lệ slide gốc — tài liệu không có trường
      // tỷ lệ riêng nên chuyển qua sessionStorage cho editor đọc một
      // lần khi mở (đúng mẫu nháp phiên của AI Studio).
      if (result.ratio) {
        try { sessionStorage.setItem(`docstudio.ratio.${doc.id}`, result.ratio); } catch { /* bỏ qua */ }
      }
      setUploadOpen(false);
      showToast?.("Đã nhập tài liệu từ file", "success");
      navigate(`/dashboard/documents/${doc.id}`);
    } catch (e) {
      showToast?.(e?.message || "Tạo tài liệu từ file thất bại", "error");
    }
  };

  const duplicate = async (item) => {
    setBusyId(item.id);
    try {
      const full = await documentService.get(item.id);
      await documentService.create({
        name: `${full.name || "Tài liệu"} (bản sao)`.slice(0, 200),
        docType: full.docType,
        mode: full.mode,
        source: full.source || "",
      });
      showToast?.("Đã nhân bản tài liệu", "success");
      await load();
    } catch (e) {
      showToast?.(e?.message || "Nhân bản thất bại", "error");
    } finally { setBusyId(null); }
  };

  // Chọn nhiều để xóa hàng loạt (endpoint DELETE /documents/bulk).
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => documentService.bulkRemove(ids));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} tài liệu`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast?.(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear(); load();
    } catch (e) { showToast?.(e?.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };

  const askRemove = (item) => {
    askConfirm({
      title: "Xoá tài liệu",
      message: `Xoá tài liệu "${item.name || "(chưa có tên)"}"? Hành động này không thể hoàn tác.`,
      onConfirm: async () => {
        try {
          await documentService.remove(item.id);
          showToast?.("Đã xoá tài liệu", "success");
          load();
        } catch (e) {
          showToast?.(e?.message || "Xoá thất bại", "error");
        }
      },
    });
  };

  return (
    <div>
      <ManagementHeader title="Soạn tài liệu" subtitle="Soạn tài liệu Word (trang A4, xuất .docx thật) và PowerPoint bằng mã HTML/CSS hoặc JSON — xem trước trực tiếp khi soạn">
        <button type="button" onClick={() => navigate("/dashboard/documents/templates")}
          className="note-card edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-2 edu-text-sm edu-font-body edu-font-semibold edu-border-ink-10 edu-bg-white edu-hover-bg-paper2 edu-transition">
          <LayoutTemplate className="edu-w-4 edu-h-4" /> Thư viện mẫu
        </button>
        <button type="button" onClick={() => setUploadOpen(true)}
          className="note-card edu-inline-flex edu-items-center edu-gap-1-5 edu-px-3 edu-py-2 edu-text-sm edu-font-body edu-font-semibold edu-border-ink-10 edu-bg-white edu-hover-bg-paper2 edu-transition">
          <Upload className="edu-w-4 edu-h-4" /> Tải file lên
        </button>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); pager.setPage(1); }}
          className="note-card edu-px-3 edu-py-2 edu-text-sm edu-border-ink-10 edu-bg-paper2">
          <option value="all">Tất cả loại</option>
          <option value="word">Word</option>
          <option value="powerpoint">PowerPoint</option>
        </select>
      </ManagementHeader>

      <BulkDeleteBar count={sel.count} itemLabel="tài liệu" deleting={bulkDeleting}
        onDeleteSelected={doBulkRemove} onClear={sel.clear} />

      <ManagementTable
        viewKey="teacher-documents"
        data={docs}
        serverPager={pager.props}
        error={error && !docs ? error : null}
        onRetry={load}
        emptyLabel={query || typeFilter !== "all"
          ? "Không có tài liệu nào khớp bộ lọc."
          : "Chưa có tài liệu nào — bấm “Tài liệu mới” để soạn tài liệu đầu tiên."}
        onCreate={() => { setCreateError(""); setCreateOpen(true); }}
        addLabel="Tài liệu mới"
        search={{ value: query, onChange: setQuery, placeholder: "Tìm tài liệu…" }}
        headers={[<Checkbox key="sel-all" checked={sel.allSelected((docs ?? []).map((d) => d.id))} onChange={() => sel.toggleAll((docs ?? []).map((d) => d.id))} />, "Tên tài liệu", "Loại", "Chế độ", "Kích thước", "Cập nhật", ""]}
        renderGridCard={(doc) => (
          <GridCard
            key={doc.id}
            title={doc.name || "(Chưa có tên)"}
            badge={doc.docType === "powerpoint"
              ? { label: "PowerPoint", tone: "gold" }
              : { label: "Word", tone: "blue" }}
            mono={modeLabel(doc.mode)}
            meta={`${fmtSize(doc.sourceBytes)} · Cập nhật ${fmtDate(doc.updatedAt)}`}
            extra={<Checkbox checked={sel.isSelected(doc.id)} onChange={() => sel.toggle(doc.id)} label="Chọn để xóa" />}
            footerActions={[
              { label: "Soạn thảo", icon: <Pencil />, onClick: () => navigate(`/dashboard/documents/${doc.id}`), tone: "blue" },
              { label: busyId === doc.id ? "Đang sao…" : "Nhân bản", icon: <Copy />, onClick: () => duplicate(doc), tone: "muted" },
              { label: "Xoá", icon: <Trash2 />, onClick: () => askRemove(doc), tone: "red" },
            ]}
          />
        )}
        renderRow={(doc) => (
          <tr key={doc.id} className="edu-border-b edu-border-ink-5 edu-last-border-0">
            <td className="edu-px-5 edu-py-3">
              <Checkbox checked={sel.isSelected(doc.id)} onChange={() => sel.toggle(doc.id)} />
            </td>
            <td className="edu-px-5 edu-py-3 edu-font-body edu-font-semibold edu-text-ink">
              <span className="edu-inline-flex edu-items-center edu-gap-2">
                {doc.docType === "powerpoint" ? <Presentation className="edu-w-4 edu-h-4 edu-text-ink-50" /> : <FileText className="edu-w-4 edu-h-4 edu-text-ink-50" />}
                {doc.name || "(Chưa có tên)"}
              </span>
            </td>
            <td className="edu-px-5 edu-py-3 edu-font-body edu-text-ink">{typeLabel(doc.docType)}</td>
            <td className="edu-px-5 edu-py-3 edu-font-body edu-text-ink">{modeLabel(doc.mode)}</td>
            <td className="edu-px-5 edu-py-3 edu-font-body edu-text-ink">{fmtSize(doc.sourceBytes)}</td>
            <td className="edu-px-5 edu-py-3 edu-font-body edu-text-ink">{fmtDate(doc.updatedAt)}</td>
            <td className="edu-px-5 edu-py-3">
              <div className="edu-flex edu-items-center edu-justify-end edu-gap-2">
                <IconButton title="Soạn thảo" onClick={() => navigate(`/dashboard/documents/${doc.id}`)}><Pencil /></IconButton>
                <IconButton title="Nhân bản" onClick={() => duplicate(doc)}><Copy /></IconButton>
                <IconButton title="Xoá" tone="danger" onClick={() => askRemove(doc)}><Trash2 /></IconButton>
              </div>
            </td>
          </tr>
        )}
      />

      <FormModal
        open={createOpen}
        title="tài liệu"
        fields={CREATE_FIELDS}
        values={form}
        onChange={(name, value) => setForm((f) => ({ ...f, [name]: value }))}
        onSubmit={submitCreate}
        onClose={() => setCreateOpen(false)}
        error={createError}
        saving={creating}
      />

      <DocumentUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onImported={createFromUpload}
      />

      <ConfirmModal {...confirmProps} />
    </div>
  );
}

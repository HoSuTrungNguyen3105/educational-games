import { useEffect, useRef, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { setupService } from '../../services/setupService.js'
import { BulkDeleteBar, Checkbox, GridCard, IconButton, ManagementHeader, ManagementTable, ConfirmModal, FormModal } from '../../components/ui'
import { useBulkSelection, bulkInChunks } from '../../lib/hooks.js'
import { useCrudList } from '../../hooks/useCrudList.js'
import { rangeForPage } from '../../lib/rangePagination.js'
import { useRangePager } from '../../hooks/useRangePager.js'

const FIELDS = [
  { name: "id", label: "ID (không dấu, không khoảng trắng)", placeholder: "VD: quiz, puzzle, adventure" },
  { name: "label", label: "Tên hiển thị", placeholder: "VD: Trắc nghiệm, Pseudo code" },
];

const EMPTY = { id: "", label: "" };

// Phân trang PHÍA SERVER theo mẫu trang /dashboard/permissions: danh
// sách nạp theo ?from=&to= kèm ?q= (server lọc trước khi cắt — xem
// routes/setup.js), cụm RangePagination dùng chung hiện qua prop
// serverPager của ManagementTable.
const PER_PAGE = 10;

export default function CategoryManagement({ showToast }) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  // page/từ khoá mới nhất cho fetchList của useCrudList đọc (hook giữ
  // options trong ref nhưng closure tạo ở lần render đầu sẽ đóng băng
  // state nếu đọc trực tiếp).
  const pagerRef = useRef({ page: 1, q: "" });
  const {
    items: categories, total, error, load,
    form, setField, editingId, saving, modalOpen,
    openCreate, openEdit, closeModal, submit,
    confirmProps, askRemove, askRemoveAll,
  } = useCrudList({
    // fetchList đọc page/từ khoá MỚI NHẤT qua closure (useCrudList giữ
    // options trong ref) và trả { items, total } cho hook.
    fetchList: () => setupService.listCategoriesPaged(
      rangeForPage(pagerRef.current.page, PER_PAGE),
      { q: pagerRef.current.q },
    ),
    onSave: (form, editingId) => editingId
      ? setupService.updateCategory(editingId, { label: form.label })
      : setupService.createCategory({ id: form.id.trim(), label: form.label }),
    onRemove: (cat) => setupService.removeCategory(cat.id),
    onRemoveAll: () => setupService.removeAllCategories(),
    emptyForm: EMPTY,
    toForm: (cat) => ({ id: cat.id, label: cat.label }),
    validate: (form) => (!form.id.trim() || !form.label.trim()) ? "Vui lòng nhập đầy đủ ID và tên" : null,
    describe: (cat) => `${cat.label} (${cat.id})`,
    removeTitle: "Xóa category",
    messages: { created: "Đã tạo category mới", updated: "Đã cập nhật category", removed: "Đã xóa category" },
    showToast,
  });

  const pager = useRangePager(total ?? 0, PER_PAGE);

  // Chọn nhiều để xóa hàng loạt (endpoint DELETE /categories/bulk).
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const doBulkRemove = async () => {
    if (!sel.count) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => setupService.bulkRemoveCategories(ids));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} category`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear(); load();
    } catch (err) { showToast(err.message || "Không thể xóa hàng loạt", "error"); }
    finally { setBulkDeleting(false); }
  };
  // Đồng bộ page/từ khoá mới nhất vào ref cho fetchList đọc (effect này
  // khai trước effect nạp lại bên dưới nên ref luôn kịp cập nhật).
  useEffect(() => {
    pagerRef.current = { page: pager.page, q: debouncedQuery };
  }, [pager.page, debouncedQuery]);

  // Gõ tìm kiếm: chờ 350ms rồi về trang 1 với từ khoá mới (mẫu Permissions).
  useEffect(() => {
    const t = setTimeout(() => {
      pager.setPage(1);
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Đổi trang/từ khoá → nạp lại đoạn tương ứng (lần mount đầu do
  // useCrudList tự nạp nên bỏ qua).
  const firstLoadRef = useRef(true);
  useEffect(() => {
    if (firstLoadRef.current) { firstLoadRef.current = false; return; }
    load();
  }, [pager.page, debouncedQuery, load]);

  return (
    <div>
      <ManagementHeader subtitle="Quản lý danh mục" title="Categories" />

      <BulkDeleteBar count={sel.count} itemLabel="category" deleting={bulkDeleting}
        onDeleteSelected={doBulkRemove} onClear={sel.clear} />

      <ManagementTable
        viewKey="categories"
        data={categories}
        serverPager={pager.props}
        error={error && !categories ? error : null}
        onRetry={load}
        emptyLabel={query ? "Không tìm thấy category nào khớp tìm kiếm." : "Chưa có category nào."}
        onCreate={openCreate}
        search={{ value: query, onChange: setQuery, placeholder: "Tìm kiếm" }}
        onRemoveAll={categories && categories.length > 0 ? () => askRemoveAll("TẤT CẢ category") : null}
        headers={[<Checkbox key="sel-all" checked={sel.allSelected((categories ?? []).map((c) => c.id))} onChange={() => sel.toggleAll((categories ?? []).map((c) => c.id))} />, "ID", "Tên hiển thị", ""]}
        renderGridCard={(cat, idx) => (
          <GridCard
            key={cat.id}
            title={cat.label}
            badge={{ label: "Hoạt động", tone: "mint" }}
            mono={cat.id}
            meta={`Thứ tự: ${idx}`}
            onEdit={() => openEdit(cat)}
            onRemove={() => askRemove(cat)}
            extra={<Checkbox checked={sel.isSelected(cat.id)} onChange={() => sel.toggle(cat.id)} label="Chọn để xóa" />}
          />
        )}
        renderRow={(cat) => (
          <tr key={cat.id} className="border-b border-ink/5 last:border-0">
            <td className="px-5 py-3">
              <Checkbox checked={sel.isSelected(cat.id)} onChange={() => sel.toggle(cat.id)} />
            </td>
            <td className="px-5 py-3 font-mono text-ink">{cat.id}</td>
            <td className="px-5 py-3 font-body text-ink">{cat.label}</td>
            <td className="px-5 py-3">
              <div className="flex items-center justify-end gap-2">
                <IconButton title="Chỉnh sửa" onClick={() => openEdit(cat)}><Pencil /></IconButton>
                <IconButton title="Xóa" tone="danger" onClick={() => askRemove(cat)}><Trash2 /></IconButton>
              </div>
            </td>
          </tr>
        )}
      />

      <FormModal open={modalOpen} title="Category" fields={FIELDS} values={form} onChange={setField}
        onSubmit={submit} onClose={closeModal} error={error} saving={saving} editId={editingId} />

      <ConfirmModal {...confirmProps} />
    </div>
  );
}

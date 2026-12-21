import { useEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { BulkDeleteBar } from "./BulkDeleteBar.jsx";
import { GridCard } from "./GridCard.jsx";
import { ManagementTable } from "./ManagementTable.jsx";
import { Checkbox } from "../forms/Checkbox.jsx";
import { FormModal } from "../forms/FormModal.jsx";
import { IconButton } from "../buttons/IconButton.jsx";
import { ManagementHeader } from "../layout/ManagementHeader.jsx";
import { ConfirmModal } from "../overlay/ConfirmModal.jsx";
import { useBulkSelection, bulkInChunks } from "../../../lib/hooks.js";
import { useCrudList } from "../../../hooks/useCrudList.js";
import { rangeForPage } from "../../../lib/rangePagination.js";
import { useRangePager } from "../../../hooks/useRangePager.js";

/**
 * CrudManagementPage — trang quản trị CRUD dùng chung (danh sách phân trang
 * phía server + tìm kiếm + lưới/bảng + chọn nhiều xoá hàng loạt + form
 * thêm/sửa + xác nhận xoá). Trang cụ thể chỉ truyền cấu hình qua props,
 * không lặp lại logic nữa (mẫu: Danh mục, Môn học).
 *
 * Props chính:
 *   title, subtitle, viewKey, itemLabel, formTitle
 *   fields, emptyForm                    — form thêm/sửa (FormModal)
 *   fetchPaged(range, { q })             — trả { items, total, pagination? }
 *   onSave(form, editingId), onRemove(item)
 *   onRemoveAll, removeAllLabel          — tuỳ chọn, nút Xoá tất cả
 *   onBulkRemove(ids)                    — tuỳ chọn, xoá hàng loạt theo id
 *   toForm(item), idOf(item), validate(form), describe(item)
 *   removeTitle, messages                — chữ cho hộp xác nhận/toast
 *   columns: [{ header, cell(item, idx), className? }]
 *   card: { title(item), mono?(item), badge?, meta?(item, idx) }
 *   emptyLabel, searchEmptyLabel, perPage (mặc định 10), showToast
 */
export function CrudManagementPage({
  title, subtitle, viewKey, itemLabel, formTitle,
  fields, emptyForm, fetchPaged, onSave, onRemove,
  onRemoveAll, removeAllLabel, onBulkRemove,
  toForm, idOf, validate, describe, removeTitle, messages,
  columns, card, emptyLabel, searchEmptyLabel,
  perPage = 10, showToast,
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  // page/từ khoá mới nhất cho fetchList của useCrudList đọc (hook giữ
  // options trong ref nhưng closure tạo ở lần render đầu sẽ đóng băng
  // state nếu đọc trực tiếp).
  const pagerRef = useRef({ page: 1, q: "" });
  const keyOf = idOf || ((item) => item.id ?? item._id ?? item.name);

  const {
    items, total, error, load,
    form, setField, editingId, saving, modalOpen,
    openCreate, openEdit, closeModal, submit,
    confirmProps, askRemove, askRemoveAll,
  } = useCrudList({
    fetchList: () => fetchPaged(
      rangeForPage(pagerRef.current.page, perPage),
      { q: pagerRef.current.q },
    ),
    onSave,
    onRemove,
    onRemoveAll,
    emptyForm,
    toForm,
    idOf,
    validate,
    describe,
    removeTitle,
    messages,
    showToast,
  });

  const pager = useRangePager(total ?? 0, perPage);

  // Chọn nhiều để xoá hàng loạt (chỉ khi trang truyền onBulkRemove).
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const doBulkRemove = async () => {
    if (!sel.count || !onBulkRemove) return;
    setBulkDeleting(true);
    try {
      const r = await bulkInChunks(sel.selected, (ids) => onBulkRemove(ids));
      const parts = [];
      if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} ${itemLabel}`);
      if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
      showToast(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
      sel.clear();
      load();
    } catch (err) {
      showToast(err.message || "Không thể xóa hàng loạt", "error");
    } finally {
      setBulkDeleting(false);
    }
  };

  // Đồng bộ page/từ khoá mới nhất vào ref cho fetchList đọc (effect này
  // khai trước effect nạp lại bên dưới nên ref luôn kịp cập nhật).
  useEffect(() => {
    pagerRef.current = { page: pager.page, q: debouncedQuery };
  }, [pager.page, debouncedQuery]);

  // Gõ tìm kiếm: chờ 350ms rồi về trang 1 với từ khoá mới.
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

  const pageKeys = (items ?? []).map(keyOf);

  return (
    <div>
      <ManagementHeader subtitle={subtitle} title={title} />

      {onBulkRemove && (
        <BulkDeleteBar count={sel.count} itemLabel={itemLabel} deleting={bulkDeleting}
          onDeleteSelected={doBulkRemove} onClear={sel.clear} />
      )}

      <ManagementTable
        viewKey={viewKey}
        data={items}
        serverPager={pager.props}
        error={error && !items ? error : null}
        onRetry={load}
        emptyLabel={query ? (searchEmptyLabel || emptyLabel) : emptyLabel}
        onCreate={openCreate}
        search={{ value: query, onChange: setQuery, placeholder: "Tìm kiếm" }}
        onRemoveAll={onRemoveAll && items && items.length > 0
          ? () => askRemoveAll(removeAllLabel || `TẤT CẢ ${itemLabel}`)
          : null}
        headers={[
          onBulkRemove
            ? <Checkbox key="sel-all" checked={sel.allSelected(pageKeys)} onChange={() => sel.toggleAll(pageKeys)} />
            : "",
          ...columns.map((c) => c.header),
          "",
        ]}
        renderGridCard={(item, idx) => (
          <GridCard
            key={keyOf(item)}
            title={card.title(item)}
            badge={card.badge || { label: "Hoạt động", tone: "mint" }}
            mono={card.mono ? card.mono(item) : undefined}
            meta={card.meta ? card.meta(item, idx) : `Thứ tự: ${idx}`}
            onEdit={() => openEdit(item)}
            onRemove={() => askRemove(item)}
            extra={onBulkRemove
              ? <Checkbox checked={sel.isSelected(keyOf(item))} onChange={() => sel.toggle(keyOf(item))} label="Chọn để xóa" />
              : undefined}
          />
        )}
        renderRow={(item, idx) => (
          <tr key={keyOf(item)} className="border-b border-ink/5 last:border-0">
            <td className="px-5 py-3">
              {onBulkRemove && (
                <Checkbox checked={sel.isSelected(keyOf(item))} onChange={() => sel.toggle(keyOf(item))} />
              )}
            </td>
            {columns.map((c, i) => (
              <td key={i} className={c.className || "px-5 py-3 font-body text-ink"}>
                {c.cell(item, idx)}
              </td>
            ))}
            <td className="px-5 py-3">
              <div className="flex items-center justify-end gap-2">
                <IconButton title="Chỉnh sửa" onClick={() => openEdit(item)}><Pencil /></IconButton>
                <IconButton title="Xóa" tone="danger" onClick={() => askRemove(item)}><Trash2 /></IconButton>
              </div>
            </td>
          </tr>
        )}
      />

      <FormModal open={modalOpen} title={formTitle || title} fields={fields} values={form} onChange={setField}
        onSubmit={submit} onClose={closeModal} error={error} saving={saving} editId={editingId} />

      <ConfirmModal {...confirmProps} />
    </div>
  );
}

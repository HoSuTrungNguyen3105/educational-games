import { useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { BulkDeleteBar } from "./BulkDeleteBar.jsx";
import { GridCard } from "./GridCard.jsx";
import { ManagementTable } from "./ManagementTable.jsx";
import { Checkbox } from "../forms/Checkbox.jsx";
import { FormModal } from "../forms/FormModal.jsx";
import { IconButton } from "../buttons/IconButton.jsx";
import { PrimaryButton } from "../buttons/PrimaryButton.jsx";
import { ManagementHeader } from "../layout/ManagementHeader.jsx";
import { ConfirmModal } from "../overlay/ConfirmModal.jsx";
import { useBulkSelection, bulkInChunks } from "../../../lib/hooks.js";
import { useCrudList } from "../../../hooks/useCrudList.js";
import { rangeForPage } from "../../../lib/rangePagination.js";
import { useRangePager } from "../../../hooks/useRangePager.js";

import { Button } from "../buttons/Button.jsx";
/**
 * CrudManagementPage — trang quản trị CRUD dùng chung (danh sách + tìm kiếm
 * + lưới/bảng + chọn nhiều xoá hàng loạt + form thêm/sửa + xác nhận xoá).
 * Trang cụ thể chỉ truyền cấu hình qua props, không lặp lại logic nữa
 * (mẫu: Danh mục, Môn học, Loại cây, Nhiệm vụ).
 *
 * Hai chế độ danh sách:
 *   mode="server" (mặc định): fetchPaged(range, { q }) trả
 *     { items, total, pagination?, extra? } — server lọc + cắt ?from=&to=.
 *   mode="client": fetchAll() trả toàn bộ mảng, lọc bằng
 *     filterItem(item, query), phân trang phía client (perPage mục/trang).
 *
 * Props chính:
 *   title, subtitle, viewKey, itemLabel, formTitle, tableTitle,
 *   tableCount ("total" | "filtered" | số), createLabel, searchPlaceholder,
 *   hideCreateInTable, headerActions(ctx), beforeTable(ctx)
 *   fields + emptyForm                    — form chuẩn (FormModal), hoặc
 *   renderForm(ctx)                       — form tuỳ biến (Modal riêng),
 *     ctx = { form, setField, editingId, saving, submit, closeModal, error }
 *   onSave(form, editingId), onRemove(item)
 *   onRemoveAll + removeAllLabel          — nút Xoá tất cả ở đầu bảng
 *   onBulkRemove(ids)                     — xoá hàng loạt mục đã chọn
 *   onBulkRemoveAll()                     — nút Xoá tất cả trên BulkDeleteBar
 *   formatBulkResult(result, itemLabel)   — tuỳ biến toast sau xoá hàng loạt
 *   toForm(item), idOf(item), validate(form), describe(item)
 *   removeTitle, messages, actions ("icon" | "text")
 *   columns: [{ header, cell(item, idx), className? }]
 *   card: { title(item), mono?, badge?, description?, media?, extra?, meta? }
 *     (mỗi mục là giá trị hoặc hàm (item, idx) => giá trị)
 *   emptyLabel, searchEmptyLabel, perPage, showToast
 * ctx của headerActions/beforeTable: { items, total, extra, error, load, openCreate }
 */
export function CrudManagementPage({
  title, subtitle, viewKey, itemLabel, formTitle, tableTitle, tableCount,
  createLabel, searchPlaceholder, hideCreateInTable, headerActions, beforeTable,
  mode = "server", fetchPaged, fetchAll, filterItem,
  fields, emptyForm, renderForm, onSave, onRemove,
  onRemoveAll, removeAllLabel, onBulkRemove, onBulkRemoveAll, formatBulkResult,
  toForm, idOf, validate, describe, removeTitle, removeMessage, removedMessage,
  messages, actions = "icon", actionsHeader, rowClassName, rowActions,
  onCreate, onEditItem, bulkActions, deps, afterTable,
  columns, card, emptyLabel, searchEmptyLabel,
  perPage = 10, showToast,
}) {
  const clientMode = mode === "client";
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  // page/từ khoá mới nhất cho fetchList của useCrudList đọc (hook giữ
  // options trong ref nhưng closure tạo ở lần render đầu sẽ đóng băng
  // state nếu đọc trực tiếp).
  const pagerRef = useRef({ page: 1, q: "" });
  const keyOf = idOf || ((item) => item.id ?? item._id ?? item.name);

  const {
    items, total, extra, error, load,
    form, setField, editingId, saving, modalOpen,
    openCreate, openEdit, closeModal, submit,
    confirmProps, askRemove, askRemoveAll,
  } = useCrudList({
    fetchList: clientMode
      ? () => fetchAll()
      : () => fetchPaged(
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
    removeMessage,
    removedMessage,
    messages,
    showToast,
  });

  const pager = useRangePager(total ?? 0, perPage);

  const filtered = useMemo(() => {
    if (!clientMode) return items;
    if (!items) return items;
    if (!query.trim() || !filterItem) return items;
    return items.filter((item) => filterItem(item, query));
  }, [clientMode, items, query, filterItem]);

  // Chọn nhiều để xoá hàng loạt (chỉ khi trang truyền onBulkRemove).
  const sel = useBulkSelection();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const reportBulk = (r) => {
    if (formatBulkResult) {
      const out = formatBulkResult(r, itemLabel);
      if (out) showToast(out.message ?? out, out.type);
      return;
    }
    const parts = [];
    if (r.deleted.length) parts.push(`Đã xóa ${r.deleted.length} ${itemLabel}`);
    if (r.failed.length) parts.push(`${r.failed.length} không xóa được`);
    showToast(parts.join("; ") || "Không có gì thay đổi", r.failed.length && !r.deleted.length ? "error" : undefined);
  };
  const runBulk = async (fn) => {
    setBulkDeleting(true);
    try {
      const r = await fn();
      reportBulk(r);
      sel.clear();
      load();
    } catch (err) {
      showToast(err.message || "Không thể xóa hàng loạt", "error");
    } finally {
      setBulkDeleting(false);
    }
  };
  const doBulkRemove = () => {
    if (!sel.count || !onBulkRemove) return;
    runBulk(() => bulkInChunks(sel.selected, (ids) => onBulkRemove(ids)));
  };
  const doBulkRemoveAll = () => {
    if (!onBulkRemoveAll) return;
    runBulk(() => onBulkRemoveAll());
  };
  // Hành động hàng loạt ngoài xoá (vd đổi trạng thái): mỗi action nhận
  // ids theo lô, kết quả báo qua formatResult riêng hoặc mặc định.
  const bulkActionDefs = (bulkActions || []).map((a) => ({
    key: a.key,
    label: a.label,
    confirmTitle: a.confirmTitle,
    confirmMessage: a.confirmMessage,
    danger: a.danger,
    onAction: () => {
      if (!sel.count) return;
      setBulkDeleting(true);
      bulkInChunks(sel.selected, (ids) => a.onAction(ids))
        .then((r) => {
          if (a.formatResult) {
            const out = a.formatResult(r);
            if (out) showToast(out.message ?? out, out.type);
          } else {
            const parts = [];
            if (r.updated?.length) parts.push(`Đã cập nhật ${r.updated.length} ${itemLabel}`);
            if (r.failed?.length) parts.push(`${r.failed.length} không thực hiện được`);
            showToast(parts.join("; ") || "Không có gì thay đổi", r.failed?.length && !r.updated?.length ? "error" : undefined);
          }
          sel.clear();
          load();
        })
        .catch((err) => showToast(err.message || "Không thể cập nhật hàng loạt", "error"))
        .finally(() => setBulkDeleting(false));
    },
  }));

  // Đồng bộ page/từ khoá mới nhất vào ref cho fetchList đọc (effect này
  // khai trước effect nạp lại bên dưới nên ref luôn kịp cập nhật).
  useEffect(() => {
    pagerRef.current = { page: pager.page, q: debouncedQuery };
  }, [pager.page, debouncedQuery]);

  // Gõ tìm kiếm (server mode): chờ 350ms rồi về trang 1 với từ khoá mới.
  useEffect(() => {
    if (clientMode) return undefined;
    const t = setTimeout(() => {
      pager.setPage(1);
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, clientMode]);

  // Đổi trang/từ khoá → nạp lại đoạn tương ứng (lần mount đầu do
  // useCrudList tự nạp nên bỏ qua).
  const firstLoadRef = useRef(true);
  useEffect(() => {
    if (clientMode) return;
    if (firstLoadRef.current) { firstLoadRef.current = false; return; }
    load();
  }, [clientMode, pager.page, debouncedQuery, load]);

  // Bộ lọc/sắp xếp ngoài (deps) đổi → về trang 1 và nạp lại với cấu hình mới.
  const depsFirstRef = useRef(true);
  useEffect(() => {
    if (!deps) return;
    if (depsFirstRef.current) { depsFirstRef.current = false; return; }
    pagerRef.current = { ...pagerRef.current, page: 1 };
    pager.setPage(1);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps || []);

  const pageKeys = (filtered ?? []).map(keyOf);
  const ctx = { items: filtered, total, extra, error, load, openCreate };
  const count = tableCount === "total" ? (total ?? 0)
    : tableCount === "filtered" ? (filtered?.length ?? 0)
    : tableCount;
  const cardValue = (value, item, idx) => (typeof value === "function" ? value(item, idx, { sel, keyOf }) : value);

  return (
    <div className="data-crud-management-page__block">
      <ManagementHeader subtitle={subtitle} title={title}>
        {headerActions ? headerActions(ctx) : (!hideCreateInTable && (
          <Button variant="primary" onClick={onCreate || openCreate}>{createLabel || "+ Thêm mới"}</Button>
        ))}
      </ManagementHeader>

      {beforeTable ? beforeTable(ctx) : null}

      {onBulkRemove && (
        <BulkDeleteBar count={sel.count} itemLabel={itemLabel} deleting={bulkDeleting}
          onDeleteSelected={doBulkRemove}
          onDeleteAll={onBulkRemoveAll ? doBulkRemoveAll : undefined}
          onClear={sel.clear} actions={bulkActionDefs} />
      )}

      <ManagementTable
        viewKey={viewKey}
        title={tableTitle}
        count={count}
        data={filtered}
        serverPager={clientMode ? undefined : pager.props}
        pageSize={clientMode ? perPage : undefined}
        error={error && !items ? error : null}
        onRetry={load}
        emptyLabel={query ? (searchEmptyLabel || emptyLabel) : emptyLabel}
        onCreate={undefined}
        createLabel={createLabel}
        search={{ value: query, onChange: setQuery, placeholder: searchPlaceholder || "Tìm kiếm" }}
        onRemoveAll={onRemoveAll && items && items.length > 0
          ? () => askRemoveAll(removeAllLabel || `TẤT CẢ ${itemLabel}`)
          : null}
        headers={[
          onBulkRemove
            ? <Checkbox key="sel-all" checked={sel.allSelected(pageKeys)} onChange={() => sel.toggleAll(pageKeys)} />
            : "",
          ...columns.map((c) => c.header),
          actionsHeader,
        ]}
        renderGridCard={(item, idx) => (
          <GridCard
            key={keyOf(item)}
            title={cardValue(card.title, item, idx)}
            badge={cardValue(card.badge, item, idx) || { label: "Hoạt động", tone: "mint" }}
            mono={cardValue(card.mono, item, idx)}
            description={cardValue(card.description, item, idx)}
            media={cardValue(card.media, item, idx)}
            meta={cardValue(card.meta, item, idx) ?? `Thứ tự: ${idx}`}
            onEdit={() => (onEditItem ? onEditItem(item) : openEdit(item))}
            onRemove={() => askRemove(item)}
            extra={card.extra
              ? cardValue(card.extra, item, idx)
              : onBulkRemove
                ? <Checkbox checked={sel.isSelected(keyOf(item))} onChange={() => sel.toggle(keyOf(item))} label="Chọn để xóa" />
                : undefined}
          />
        )}
        renderRow={(item, idx) => (
          <tr key={keyOf(item)} className={rowClassName || "data-crud-management-page__management-table"}>
            <td className="data-crud-management-page__management-table--2">
              {onBulkRemove && (
                <Checkbox checked={sel.isSelected(keyOf(item))} onChange={() => sel.toggle(keyOf(item))} />
              )}
            </td>
            {columns.map((c, i) => (
              <td key={i} className={c.className || "data-crud-management-page__management-table--3"}>
                {c.cell(item, idx)}
              </td>
            ))}
            <td className="data-crud-management-page__management-table--2">
              {actions === "text" ? (
                <div className="data-crud-management-page__management-table--4 admin-flex-row">
                  <Button onClick={() => (onEditItem ? onEditItem(item) : openEdit(item))} className="data-crud-management-page__management-table--5">Sửa</Button>
                  <Button onClick={() => askRemove(item)} className="data-crud-management-page__management-table--6">Xóa</Button>
                </div>
              ) : (
                <div className="data-crud-management-page__management-table--4 admin-flex-row">
                  {rowActions ? rowActions(item) : null}
                  <Button variant="icon" title="Chỉnh sửa" onClick={() => (onEditItem ? onEditItem(item) : openEdit(item))}><Pencil /></Button>
                  <Button variant="icon" title="Xóa" tone="danger" onClick={() => askRemove(item)}><Trash2 /></Button>
                </div>
              )}
            </td>
          </tr>
        )}
      />

      {afterTable ? (typeof afterTable === "function" ? afterTable(ctx) : afterTable) : null}

      {renderForm
        ? (modalOpen ? renderForm({ form, setField, editingId, saving, submit, closeModal, error }) : null)
        : fields ? (
          <FormModal open={modalOpen} title={formTitle || title} fields={fields} values={form} onChange={setField}
            onSubmit={submit} onClose={closeModal} error={error} saving={saving} editId={editingId} />
        ) : null}

      <ConfirmModal {...confirmProps} />
    </div>
  );
}

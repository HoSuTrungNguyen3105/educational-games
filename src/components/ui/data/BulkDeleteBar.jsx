import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ConfirmModal } from "../overlay/ConfirmModal.jsx";

import { Button } from "../buttons/Button.jsx";
/**
 * BulkDeleteBar — thanh "chọn nhiều để xoá" DÙNG CHUNG cho các trang quản
 * lý dashboard, đi cặp với hook useBulkSelection (src/lib/hooks.js).
 * Chỉ hiện khi đã chọn ít nhất 1 mục. Cả hai thao tác xoá đều qua
 * ConfirmModal dùng chung (không dùng window.confirm).
 *
 * <BulkDeleteBar
 *   count={sel.count}
 *   itemLabel="trò chơi"
 *   deleting={deleting}
 *   onDeleteSelected={...}          // bắt buộc
 *   onDeleteAll={...}               // tùy chọn — không truyền thì ẩn nút
 *   onClear={sel.clear}
 * />
 *
 * Trang cha tự gọi API, reload danh sách, clear selection và showToast kết
 * quả trong các handler; component này chỉ lo hiển thị + xác nhận.
 *
 * `actions` (tuỳ chọn): các hành động CẬP NHẬT hàng loạt ngoài xoá —
 * [{ key, label, confirmTitle?, confirmMessage?, onAction }] — mỗi hành
 * động là một nút riêng, bấm thì hỏi xác nhận rồi gọi onAction. Dùng cho
 * các thao tác kiểu "Xuất bản", "Đóng", "Chuyển trạng thái" trên các mục
 * đã chọn.
 */
export function BulkDeleteBar({ count, onDeleteSelected, onDeleteAll, onClear, deleting = false, itemLabel = "mục", actions = [], deleteLabel = "Xóa đã chọn", confirmTitle, confirmMessage }) {
  const [confirmKind, setConfirmKind] = useState(null); // 'selected' | 'all' | key của action

  if (!count) return null;

  const btnBase = "data-bulk-delete-bar__btn-base";

  return (
    <div className="data-bulk-delete-bar__layout admin-flex-row admin-bg-surface admin-accent-surface note-card">
      <span className="data-bulk-delete-bar__text">Đã chọn {count} {itemLabel}</span>
      {actions.map((a) => (
        <Button
          key={a.key}
          type="button"
          disabled={deleting}
          onClick={() => setConfirmKind(a.key)}
          className={`${btnBase} data-bulk-delete-bar__button admin-bg-surface`}
        >
          {a.label}
        </Button>
      ))}
      <Button
        type="button"
        disabled={deleting}
        onClick={() => setConfirmKind("selected")}
        className={`${btnBase} data-bulk-delete-bar__button--2 admin-border-danger admin-bg-surface`}
      >
        <Trash2 className="data-bulk-delete-bar__trash2" /> {deleting ? "Đang xử lý..." : deleteLabel}
      </Button>
      {onDeleteAll && (
        <Button
          type="button"
          disabled={deleting}
          onClick={() => setConfirmKind("all")}
          className={`${btnBase} data-bulk-delete-bar__button--3 admin-border-ticket admin-white-text admin-bg-surface admin-accent-surface`}
        >
          <Trash2 className="data-bulk-delete-bar__trash2" /> Xóa tất cả
        </Button>
      )}
      <Button
        type="button"
        disabled={deleting}
        onClick={onClear}
        className={`${btnBase} data-bulk-delete-bar__button--4 admin-muted-text admin-bg-surface`}
      >
        Bỏ chọn
      </Button>

      <ConfirmModal
        open={confirmKind === "selected"}
        title={confirmTitle || `Xóa ${count} ${itemLabel} đã chọn`}
        message={confirmMessage || `Xóa ${count} ${itemLabel} đã chọn? Thao tác này không thể hoàn tác.`}
        confirmLabel={deleteLabel}
        onConfirm={() => { setConfirmKind(null); onDeleteSelected?.(); }}
        onClose={() => setConfirmKind(null)}
      />
      {actions.map((a) => (
        <ConfirmModal
          key={a.key}
          open={confirmKind === a.key}
          title={a.confirmTitle || `${a.label} ${count} ${itemLabel} đã chọn`}
          message={a.confirmMessage || `${a.label} ${count} ${itemLabel} đã chọn?`}
          confirmLabel={a.label}
          danger={a.danger ?? false}
          onConfirm={() => { setConfirmKind(null); a.onAction?.(); }}
          onClose={() => setConfirmKind(null)}
        />
      ))}
      <ConfirmModal
        open={confirmKind === "all"}
        title={`Xóa tất cả ${itemLabel}`}
        message={`Xóa TOÀN BỘ ${itemLabel} trong danh sách? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa tất cả"
        onConfirm={() => { setConfirmKind(null); onDeleteAll?.(); }}
        onClose={() => setConfirmKind(null)}
      />
    </div>
  );
}

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ConfirmModal } from "../overlay/ConfirmModal.jsx";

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
export function BulkDeleteBar({ count, onDeleteSelected, onDeleteAll, onClear, deleting = false, itemLabel = "mục", actions = [] }) {
  const [confirmKind, setConfirmKind] = useState(null); // 'selected' | 'all' | key của action

  if (!count) return null;

  const btnBase = "edu-inline-flex edu-items-center edu-justify-center edu-gap-1 edu-rounded-xl edu-border edu-px-3 edu-py-2 edu-text-xs edu-font-semibold edu-text-center edu-whitespace-normal edu-transition edu-disabled-opacity-50 edu-max-sm-flex-1 edu-max-sm-basis-calc-50-4px";

  return (
    <div className="note-card edu-p-2-5 edu-bg-amber-50 edu-border-amber-200 edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-text-sm">
      <span className="edu-font-semibold edu-text-amber-800 edu-max-sm-basis-full">Đã chọn {count} {itemLabel}</span>
      {actions.map((a) => (
        <button
          key={a.key}
          type="button"
          disabled={deleting}
          onClick={() => setConfirmKind(a.key)}
          className={`${btnBase} edu-bg-white edu-text-ink edu-border-ink-15 edu-hover-bg-ink-5`}
        >
          {a.label}
        </button>
      ))}
      <button
        type="button"
        disabled={deleting}
        onClick={() => setConfirmKind("selected")}
        className={`${btnBase} edu-bg-white edu-text-red-600 edu-border-red-200 edu-hover-bg-red-50`}
      >
        <Trash2 className="edu-w-3-5 edu-h-3-5" /> {deleting ? "Đang xóa..." : "Xóa đã chọn"}
      </button>
      {onDeleteAll && (
        <button
          type="button"
          disabled={deleting}
          onClick={() => setConfirmKind("all")}
          className={`${btnBase} edu-bg-ticket edu-text-white edu-border-ticket edu-hover-bg-ticket-90`}
        >
          <Trash2 className="edu-w-3-5 edu-h-3-5" /> Xóa tất cả
        </button>
      )}
      <button
        type="button"
        disabled={deleting}
        onClick={onClear}
        className={`${btnBase} edu-bg-white edu-text-ink-70 edu-border-ink-15`}
      >
        Bỏ chọn
      </button>

      <ConfirmModal
        open={confirmKind === "selected"}
        title={`Xóa ${count} ${itemLabel} đã chọn`}
        message={`Xóa ${count} ${itemLabel} đã chọn? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa đã chọn"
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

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

  const btnBase = "inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold text-center whitespace-normal transition disabled:opacity-50 max-sm:flex-1 max-sm:basis-[calc(50%-4px)]";

  return (
    <div className="note-card p-2.5 bg-amber-50 border-amber-200 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-amber-800 max-sm:basis-full">Đã chọn {count} {itemLabel}</span>
      {actions.map((a) => (
        <button
          key={a.key}
          type="button"
          disabled={deleting}
          onClick={() => setConfirmKind(a.key)}
          className={`${btnBase} bg-white text-ink border-ink/15 hover:bg-ink/5`}
        >
          {a.label}
        </button>
      ))}
      <button
        type="button"
        disabled={deleting}
        onClick={() => setConfirmKind("selected")}
        className={`${btnBase} bg-white text-red-600 border-red-200 hover:bg-red-50`}
      >
        <Trash2 className="w-3.5 h-3.5" /> {deleting ? "Đang xóa..." : "Xóa đã chọn"}
      </button>
      {onDeleteAll && (
        <button
          type="button"
          disabled={deleting}
          onClick={() => setConfirmKind("all")}
          className={`${btnBase} bg-ticket text-white border-ticket hover:bg-ticket/90`}
        >
          <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
        </button>
      )}
      <button
        type="button"
        disabled={deleting}
        onClick={onClear}
        className={`${btnBase} bg-white text-ink/70 border-ink/15`}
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

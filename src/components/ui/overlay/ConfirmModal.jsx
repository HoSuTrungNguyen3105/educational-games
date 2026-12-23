import { Modal } from "./Modal.jsx";
import { GhostButton } from "../buttons/GhostButton.jsx";

export function ConfirmModal({ open, title, message, onConfirm, onClose, confirmLabel = "Xóa", danger = true, children, confirmDisabled = false, busy = false }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose}>
      <h3 className="font-display text-lg text-ink mb-1">{title}</h3>
      <p className="text-sm text-[#8A7C63] mb-4">{message}</p>
      {children}
      <div className="flex justify-end gap-2">
        <GhostButton onClick={onClose} disabled={busy}>Hủy</GhostButton>
        <button onClick={onConfirm} disabled={busy || confirmDisabled}
          className={`font-display font-semibold rounded-2xl px-5 py-3 active:scale-[0.98] transition shadow-[0_3px_0_rgba(0,0,0,0.18)] disabled:opacity-40 disabled:pointer-events-none ${danger ? "bg-ticket text-white hover:bg-ticket/90" : "bg-ink text-paper hover:bg-ink2"
            }`}>
          {busy ? "Đang xử lý…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

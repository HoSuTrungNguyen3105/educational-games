import { Modal } from "./Modal.jsx";
import { GhostButton } from "../buttons/GhostButton.jsx";

export function ConfirmModal({ open, title, message, onConfirm, onClose, confirmLabel = "Xóa", danger = true, children, confirmDisabled = false, busy = false }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose}>
      <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-1">{title}</h3>
      <p className="edu-text-sm edu-text-8a7c63 edu-mb-4">{message}</p>
      {children}
      <div className="edu-flex edu-justify-end edu-gap-2">
        <GhostButton onClick={onClose} disabled={busy}>Hủy</GhostButton>
        <button onClick={onConfirm} disabled={busy || confirmDisabled}
          className={`edu-font-display edu-font-semibold edu-rounded-2xl edu-px-5 edu-py-3 edu-active-scale-0-98 edu-transition edu-shadow-0-3px-0-rgba-0-0-0-0-18 edu-disabled-opacity-40 edu-disabled-pointer-events-none ${danger ? "edu-bg-ticket edu-text-white edu-hover-bg-ticket-90" : "edu-bg-ink edu-text-paper edu-hover-bg-ink2"
            }`}>
          {busy ? "Đang xử lý…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

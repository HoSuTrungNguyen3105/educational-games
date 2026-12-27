import { Modal } from "./Modal.jsx";
import { GhostButton } from "../buttons/GhostButton.jsx";

import { Button } from "../buttons/Button.jsx";
export function ConfirmModal({ open, title, message, onConfirm, onClose, confirmLabel = "Xóa", danger = true, children, confirmDisabled = false, busy = false }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose}>
      <h3 className="overlay-confirm-modal__subsection-title">{title}</h3>
      <p className="overlay-confirm-modal__text admin-muted-text">{message}</p>
      {children}
      <div className="overlay-confirm-modal__layout admin-flex-row">
        <Button variant="ghost" onClick={onClose} disabled={busy}>Hủy</Button>
        <Button onClick={onConfirm} disabled={busy || confirmDisabled}
          className={`overlay-confirm-modal__button admin-flat-shadow ${danger ? "overlay-confirm-modal__button--2 admin-white-text admin-bg-surface admin-accent-surface" : "overlay-confirm-modal__button--3 admin-ink-surface admin-bg-surface admin-accent-surface"
            }`}>
          {busy ? "Đang xử lý…" : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

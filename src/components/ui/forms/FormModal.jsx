import { Modal } from "../overlay/Modal.jsx";
import { Field } from "./Field.jsx";
import { FormField } from "./FormField.jsx";
import { GhostButton } from "../buttons/GhostButton.jsx";
import { PrimaryButton } from "../buttons/PrimaryButton.jsx";

import { Button } from "../buttons/Button.jsx";
export function FormModal({ open, title, fields, values, onChange, onSubmit, onClose, error, saving, editId, savingLabel, wide, extraButtons }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose} wide={wide}>
      <h3 className="forms-form-modal__subsection-title">{editId ? "Sửa " + title : "Thêm " + title}</h3>
      <form onSubmit={e => { e.preventDefault(); onSubmit(); }}>
        <div className={`forms-form-modal__grid ${wide ? "forms-form-modal__block" : ""}`}>
          {fields.map(f => (
            <Field key={f.name} label={f.label} className={f.full ? "forms-form-modal__field" : ""}>
              <FormField field={f} value={values[f.name]} onChange={onChange} />
            </Field>
          ))}
        </div>
        {error && <p className="forms-form-modal__text">{error}</p>}
        <div className="forms-form-modal__layout admin-flex-row">
          {extraButtons}
          <Button variant="ghost" onClick={onClose} type="button">Hủy</Button>
          <Button variant="primary" type="submit" disabled={saving}>{saving ? (savingLabel || "Đang lưu...") : editId ? "Cập nhật" : "Thêm mới"}</Button>
        </div>
      </form>
    </Modal>
  );
}

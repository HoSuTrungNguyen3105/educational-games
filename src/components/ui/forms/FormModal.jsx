import { Modal } from "../overlay/Modal.jsx";
import { Field } from "./Field.jsx";
import { FormField } from "./FormField.jsx";
import { GhostButton } from "../buttons/GhostButton.jsx";
import { PrimaryButton } from "../buttons/PrimaryButton.jsx";

export function FormModal({ open, title, fields, values, onChange, onSubmit, onClose, error, saving, editId, savingLabel, wide, extraButtons }) {
  if (!open) return null;
  return (
    <Modal onClose={onClose} wide={wide}>
      <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-3">{editId ? "Sửa " + title : "Thêm " + title}</h3>
      <form onSubmit={e => { e.preventDefault(); onSubmit(); }}>
        <div className={`edu-grid edu-gap-x-4 edu-gap-y-2 ${wide ? "edu-sm-grid-cols-2" : ""}`}>
          {fields.map(f => (
            <Field key={f.name} label={f.label} className={f.full ? "edu-sm-col-span-2" : ""}>
              <FormField field={f} value={values[f.name]} onChange={onChange} />
            </Field>
          ))}
        </div>
        {error && <p className="edu-text-ticket edu-text-sm edu-mt-2-2c9310">{error}</p>}
        <div className="edu-mt-3 edu-flex edu-items-center edu-gap-2 edu-justify-end">
          {extraButtons}
          <GhostButton onClick={onClose} type="button">Hủy</GhostButton>
          <PrimaryButton type="submit" disabled={saving}>{saving ? (savingLabel || "Đang lưu...") : editId ? "Cập nhật" : "Thêm mới"}</PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

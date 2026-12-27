import { Input } from "./Input.jsx";

/** Checkbox = Input type="checkbox" dùng chung + nhãn, giao diện cũ. */
export function Checkbox({ checked, onChange, className = "", disabled = false, label, id }) {
  return (
    <div className="forms-checkbox__layout admin-flex-row">
      <Input
        variant="plain"
        type="checkbox"
        id={id}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className={`forms-checkbox__field ${disabled ? "forms-checkbox__field--2" : ""} ${className}`}
      />
      {label && (
        <label htmlFor={id} className={`forms-checkbox__label ${disabled ? "forms-checkbox__label--2" : "forms-checkbox__label--3"}`}>
          {label}
        </label>
      )}
    </div>
  );
}

export function Checkbox({ checked, onChange, className = "", disabled = false, label, id }) {
  return (
    <div className="forms-checkbox__layout admin-flex-row">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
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

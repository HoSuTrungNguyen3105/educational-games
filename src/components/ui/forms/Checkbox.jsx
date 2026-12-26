export function Checkbox({ checked, onChange, className = "", disabled = false, label, id }) {
  return (
    <div className="edu-flex edu-items-center edu-gap-2">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className={`edu-w-4 edu-h-4 edu-accent-violet-600 edu-shrink-0 edu-cursor-pointer ${disabled ? "edu-opacity-50 edu-cursor-not-allowed" : ""} ${className}`}
      />
      {label && (
        <label htmlFor={id} className={`edu-text-sm edu-text-ink ${disabled ? "edu-opacity-50 edu-cursor-not-allowed" : "edu-cursor-pointer"}`}>
          {label}
        </label>
      )}
    </div>
  );
}

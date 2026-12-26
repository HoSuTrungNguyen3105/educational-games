export function Select({
  value,
  onChange,
  options = [],
  className = "",
  disabled = false,
  id,
  label,
  hint,
  full = false,
  ...rest
}) {
  const baseClass = "edu-w-full edu-rounded-xl edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-bg-paper2 edu-text-ink edu-font-body edu-text-sm edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-50 edu-transition";
  const selectClass = `${baseClass} ${disabled ? "edu-opacity-50 edu-cursor-not-allowed" : ""} ${className}`;

  const handleChange = (e) => {
    onChange(e.target.value);
  };

  const selectElement = (
    <select
      id={id}
      value={value}
      onChange={handleChange}
      disabled={disabled}
      className={selectClass}
      {...rest}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  if (label) {
    return (
      <div className={full ? "edu-w-full" : ""}>
        {label && (
          <label htmlFor={id} className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1">
            {label}
          </label>
        )}
        {selectElement}
        {hint && <p className="edu-text-10px edu-text-b7a987 edu-mt-0-5-f8e47d">{hint}</p>}
      </div>
    );
  }

  return selectElement;
}

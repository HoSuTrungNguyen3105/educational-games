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
  const baseClass = "forms-select__base admin-panel-surface admin-bg-surface";
  const selectClass = `${baseClass} ${disabled ? "forms-select__select" : ""} ${className}`;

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
      <div className={full ? "forms-select__block" : ""}>
        {label && (
          <label htmlFor={id} className="forms-select__label admin-muted-text">
            {label}
          </label>
        )}
        {selectElement}
        {hint && <p className="forms-select__text admin-muted-text">{hint}</p>}
      </div>
    );
  }

  return selectElement;
}

import { forwardRef } from "react";

export const Input = forwardRef(({
  type = "text",
  value,
  onChange,
  placeholder = "",
  className = "",
  disabled = false,
  maxLength,
  min,
  max,
  step,
  id,
  label,
  hint,
  full = false,
  variant = "default",
  rows,
  onKeyDown,
  ...rest
}, ref) => {
  const getBaseClass = () => {
    if (variant === "dark") {
      return "forms-input__get-base admin-white-text bg-white/8";
    }
    if (variant === "minimal") {
      return "forms-input__get-base--2 admin-bg-surface";
    }
    return "forms-input__get-base--3 admin-panel-surface admin-bg-surface";
  };

  const baseClass = getBaseClass();
  const inputClass = `${baseClass} ${disabled ? "forms-input__field" : ""} ${className}`;

  const handleChange = (e) => {
    if (type === "number") {
      onChange(e.target.value ? parseFloat(e.target.value) : "");
    } else {
      onChange(e.target.value);
    }
  };

  const inputElement = type === "textarea" ? (
    <textarea
      id={id}
      ref={ref}
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      rows={rows || 3}
      className={inputClass}
      onKeyDown={onKeyDown}
      {...rest}
    />
  ) : (
    <input
      type={type}
      id={id}
      ref={ref}
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      min={min}
      max={max}
      step={step}
      className={inputClass}
      onKeyDown={onKeyDown}
      {...rest}
    />
  );

  if (label) {
    return (
      <div className={full ? "forms-input__block" : ""}>
        {label && (
          <label htmlFor={id} className="forms-input__label admin-muted-text">
            {label}
          </label>
        )}
        {inputElement}
        {hint && <p className="forms-input__text admin-muted-text">{hint}</p>}
      </div>
    );
  }

  return inputElement;
});

Input.displayName = "Input";

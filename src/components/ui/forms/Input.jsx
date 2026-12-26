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
      return "edu-w-full edu-rounded-xl edu-border edu-border-white-20 edu-px-3 edu-py-2 bg-white/8 edu-text-white edu-font-body edu-text-sm edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-50 edu-transition";
    }
    if (variant === "minimal") {
      return "edu-w-full edu-px-3 edu-py-2 edu-bg-transparent edu-text-ink edu-font-body edu-text-sm edu-focus-outline-none";
    }
    return "edu-w-full edu-rounded-xl edu-border edu-border-ink-15 edu-px-3 edu-py-2 edu-bg-paper2 edu-text-ink edu-font-body edu-text-sm edu-focus-outline-none edu-focus-ring-2 edu-focus-ring-gold-40 edu-focus-border-gold-50 edu-transition";
  };

  const baseClass = getBaseClass();
  const inputClass = `${baseClass} ${disabled ? "edu-opacity-50 edu-cursor-not-allowed" : ""} ${className}`;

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
      <div className={full ? "edu-w-full" : ""}>
        {label && (
          <label htmlFor={id} className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-leading-tight edu-block edu-mb-1">
            {label}
          </label>
        )}
        {inputElement}
        {hint && <p className="edu-text-10px edu-text-b7a987 edu-mt-0-5-f8e47d">{hint}</p>}
      </div>
    );
  }

  return inputElement;
});

Input.displayName = "Input";

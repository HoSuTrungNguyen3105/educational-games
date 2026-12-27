import { forwardRef } from "react";

/**
 * Select — ô chọn DUY NHẤT của admin/giáo viên/phụ huynh. Mọi trang
 * import component này (không dùng thẻ <select> thô, guard chặn).
 *   options: [{ value, label, disabled? }] hoặc children <option> như cũ.
 *   variant: "default" (khung admin chuẩn) | "plain" (chỉ className
 *     semantic của trang — giữ nguyên style đã làm).
 *   eventChange: true → onChange nhận event gốc; mặc định nhận value.
 *   label/hint/full: nhãn + gợi ý bọc ngoài như trước.
 */
export const Select = forwardRef(function Select(
  {
    value,
    onChange,
    options,
    children,
    className = "",
    disabled = false,
    id,
    label,
    hint,
    full = false,
    variant = "default",
    eventChange = false,
    ...rest
  },
  ref,
) {
  const baseClass = variant === "plain" ? "" : "forms-select__base admin-panel-surface admin-bg-surface";
  const selectClass = [baseClass, disabled && variant !== "plain" ? "forms-select__select" : "", className]
    .filter(Boolean)
    .join(" ");
  const element = (
    <select
      id={id}
      ref={ref}
      value={value}
      onChange={(e) => onChange && (eventChange ? onChange(e) : onChange(e.target.value))}
      disabled={disabled}
      className={selectClass}
      {...rest}
    >
      {options
        ? options.map((option) => (
            <option key={String(option.value)} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))
        : children}
    </select>
  );
  if (label) {
    return (
      <div className={full ? "forms-select__block" : ""}>
        <label htmlFor={id} className="forms-select__label admin-muted-text">
          {label}
        </label>
        {element}
        {hint && <p className="forms-select__text admin-muted-text">{hint}</p>}
      </div>
    );
  }
  return element;
});

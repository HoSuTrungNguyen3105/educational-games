import { forwardRef, useState } from "react";
import { Eye, EyeOff, Search, X } from "lucide-react";
import { Button } from "../buttons/Button.jsx";

/**
 * Input — ô nhập DUY NHẤT của admin/giáo viên/phụ huynh (kể cả textarea
 * qua type="textarea", checkbox/radio/file/color/range/date… qua type).
 * Mọi trang import component này (không dùng thẻ thô, guard
 * check-admin-parent-css chặn). Khác biệt giao diện qua props:
 *   variant: "default" (khung admin chuẩn) | "dark" | "minimal" |
 *     "plain" (chỉ className semantic của trang — giữ nguyên style đã làm) |
 *     "search" (kính lúp + nút xoá, onChange nhận giá trị) |
 *     "password" (nút hiện/ẩn, onChange nhận event gốc, fieldClass cho ô)
 *   eventChange: true → onChange nhận event gốc như thẻ thô cũ;
 *     mặc định onChange nhận giá trị (số đã parse với type="number",
 *     boolean với type="checkbox").
 *   label/hint/full: nhãn + gợi ý bọc ngoài như trước.
 * Mọi prop còn lại chuyển thẳng xuống thẻ thật.
 */
const VARIANT_CLASS = {
  default: "forms-input__get-base--3 admin-panel-surface admin-bg-surface",
  dark: "forms-input__get-base admin-white-text bg-white/8",
  minimal: "forms-input__get-base--2 admin-bg-surface",
  plain: "",
};

export const Input = forwardRef(function Input(
  {
    type = "text",
    value,
    onChange,
    className = "",
    disabled = false,
    id,
    label,
    hint,
    full = false,
    variant = "default",
    eventChange = false,
    fieldClass,
    placeholder,
    rows,
    children,
    ...rest
  },
  ref,
) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const baseClass = VARIANT_CLASS[variant] ?? VARIANT_CLASS.default;
  const inputClass = [baseClass, disabled && variant !== "plain" ? "forms-input__field" : "", className]
    .filter(Boolean)
    .join(" ");

  const handleChange = (e) => {
    if (!onChange) return;
    if (eventChange) {
      onChange(e);
    } else if (type === "number") {
      onChange(e.target.value ? parseFloat(e.target.value) : "");
    } else if (type === "checkbox") {
      onChange(e.target.checked);
    } else {
      onChange(e.target.value);
    }
  };

  const element = type === "textarea" ? (
    <textarea
      id={id}
      ref={ref}
      value={value}
      onChange={handleChange}
      disabled={disabled}
      placeholder={placeholder}
      rows={rows || 3}
      className={inputClass}
      {...rest}
    >
      {children}
    </textarea>
  ) : (
    <input
      type={type}
      id={id}
      ref={ref}
      value={value}
      onChange={handleChange}
      disabled={disabled}
      placeholder={placeholder}
      className={inputClass}
      {...rest}
    />
  );

  if (variant === "search") {
    return (
      <div className={`forms-search-input__block admin-relative ${className}`}>
        <Search className="forms-search-input__search admin-muted-text" />
        <input
          id={id}
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange && (eventChange ? onChange(e) : onChange(e.target.value))}
          placeholder={placeholder || "Tìm kiếm..."}
          disabled={disabled}
          className="forms-search-input__field admin-panel-surface admin-bg-surface"
          {...rest}
        />
        {value && (
          <Button onClick={() => onChange && onChange(eventChange ? { target: { value: "" } } : "")}
            className="forms-search-input__button admin-muted-text" title="Xóa tìm kiếm">
            <X className="forms-search-input__x" />
          </Button>
        )}
      </div>
    );
  }
  if (variant === "password") {
    return (
      <div className={`forms-password-input__block admin-relative ${className}`}>
        <input
          id={id}
          ref={ref}
          type={passwordVisible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange && onChange(e)}
          placeholder={placeholder}
          disabled={disabled}
          className={`${fieldClass || "forms-password-input__field-class note-card"} forms-password-input__field`}
          {...rest}
        />
        <Button onClick={() => setPasswordVisible((v) => !v)}
          className="forms-password-input__button admin-muted-text"
          title={passwordVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
          {passwordVisible ? <EyeOff className="forms-password-input__eye-off" /> : <Eye className="forms-password-input__eye" />}
        </Button>
      </div>
    );
  }
  if (label) {
    return (
      <div className={full ? "forms-input__block" : ""}>
        <label htmlFor={id} className="forms-input__label admin-muted-text">
          {label}
        </label>
        {element}
        {hint && <p className="forms-input__text admin-muted-text">{hint}</p>}
      </div>
    );
  }
  return element;
});

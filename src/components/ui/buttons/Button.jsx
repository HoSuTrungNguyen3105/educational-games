import { forwardRef } from "react";

/**
 * Button — nút bấm DUY NHẤT của admin/giáo viên/phụ huynh.
 * Mọi trang import component này (không dùng thẻ <button> thô, guard
 * check-admin-parent-css chặn). Khác biệt giao diện truyền qua props:
 *   variant: "plain" (mặc định — chỉ className semantic của trang, giữ
 *     nguyên style đã làm) | "primary" | "ghost" | "icon" | "danger"
 *   size: "sm" | "md" | "lg" (chỉ cộng class semantic ui-button--<size>
 *     khi trang muốn; mặc định không đổi kích thước hiện tại)
 * Mọi prop còn lại (onClick, disabled, title, aria-*, style, data-*)
 * chuyển thẳng xuống thẻ button thật.
 */
const VARIANT_CLASS = {
  plain: "",
  primary: "buttons-primary-button__button admin-ink-surface admin-flat-shadow admin-bg-surface admin-accent-surface",
  ghost: "buttons-ghost-button__button admin-outline-button",
  icon: "buttons-icon-button__button admin-flex-row admin-pill edu-icon-btn",
  danger: "buttons-ghost-button__button admin-outline-button ui-button--danger",
};

export const Button = forwardRef(function Button(
  { variant = "plain", size, tone, className = "", type = "button", style, title, children, ...rest },
  ref,
) {
  const variantClass = VARIANT_CLASS[variant] ?? "";
  const toneClass = variant === "icon" && tone === "danger" ? "edu-icon-danger" : "";
  const sizeClass = size ? `ui-button--${size}` : "";
  // Primary cũ căn giữa nội dung bằng inline style — giữ nguyên.
  const mergedStyle = variant === "primary"
    ? { display: "flex", justifyContent: "center", ...style }
    : style;
  return (
    <button
      ref={ref}
      type={type}
      title={title}
      aria-label={rest["aria-label"] || (variant === "icon" ? title : undefined)}
      style={mergedStyle}
      className={[variantClass, toneClass, sizeClass, className].filter(Boolean).join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
});

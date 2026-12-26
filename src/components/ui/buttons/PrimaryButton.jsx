export function PrimaryButton({ children, onClick, className = "", disabled, type = "button" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
    style={{
      display:"flex", justifyContent:"center"
    }}
      className={`edu-font-display edu-font-semibold edu-rounded-2xl edu-px-5 edu-py-3 edu-bg-ink edu-text-paper edu-hover-bg-ink2 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40 edu-disabled-cursor-not-allowed edu-shadow-0-3px-0-rgba-0-0-0-0-18 ${className}`}>
      {children}
    </button>
  );
}

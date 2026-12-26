export function GhostButton({ children, onClick, className = "", disabled, type = "button" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`edu-font-display edu-font-semibold edu-rounded-2xl edu-px-5 edu-py-3 edu-border-2 edu-border-ink-20 edu-text-ink edu-hover-bg-ink-5 edu-active-scale-0-98 edu-transition edu-disabled-opacity-40 ${className}`}>
      {children}
    </button>
  );
}

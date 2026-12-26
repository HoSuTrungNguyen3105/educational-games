export function PrimaryButton({ children, onClick, className = "", disabled, type = "button" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
    style={{
      display:"flex", justifyContent:"center"
    }}
      className={`buttons-primary-button__button admin-ink-surface admin-flat-shadow admin-bg-surface admin-accent-surface ${className}`}>
      {children}
    </button>
  );
}

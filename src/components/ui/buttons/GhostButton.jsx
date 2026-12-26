export function GhostButton({ children, onClick, className = "", disabled, type = "button" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`buttons-ghost-button__button admin-outline-button ${className}`}>
      {children}
    </button>
  );
}

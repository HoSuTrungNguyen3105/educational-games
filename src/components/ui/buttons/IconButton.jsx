export function IconButton({ children, onClick, title, className = "", tone = "default" }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title}
      className={`buttons-icon-button__button admin-flex-row admin-pill edu-icon-btn ${tone === "danger" ? "edu-icon-danger" : ""} ${className}`}>
      {children}
    </button>
  );
}

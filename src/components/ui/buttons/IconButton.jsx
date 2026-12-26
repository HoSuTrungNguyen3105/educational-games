export function IconButton({ children, onClick, title, className = "", tone = "default" }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title}
      className={`edu-icon-btn edu-w-9 edu-h-9 edu-rounded-full edu-flex edu-items-center edu-justify-center edu-border edu-border-ink-15 edu-text-ink edu-hover-bg-ink-5 edu-transition ${tone === "danger" ? "edu-icon-danger" : ""} ${className}`}>
      {children}
    </button>
  );
}

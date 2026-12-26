
export function Field({ label, hint, children, className = "" }) {
  return (
    <div className={className}>
      <label className="forms-field__label admin-muted-text">{label}</label>
      {children}
      {hint && <p className="forms-field__text admin-muted-text">{hint}</p>}
    </div>
  );
}

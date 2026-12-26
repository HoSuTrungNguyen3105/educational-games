
export function Field({ label, hint, children, className = "" }) {
  return (
    <div className={className}>
      <label className="edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-leading-tight">{label}</label>
      {children}
      {hint && <p className="edu-text-10px edu-text-b7a987 edu-mt-0-5-f8e47d">{hint}</p>}
    </div>
  );
}

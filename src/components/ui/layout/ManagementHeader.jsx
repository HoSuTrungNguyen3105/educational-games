export function ManagementHeader({ subtitle, title, children }) {
  return (
    <div className="edu-page-title">
      <div className="edu-page-title__text">
        <h1>{title}</h1>
        {subtitle && <p className="edu-page-subtitle">{subtitle}</p>}
      </div>
      {children && <div className="edu-page-title__actions">{children}</div>}
    </div>
  );
}

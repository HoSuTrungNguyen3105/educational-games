
export function Toast({ toast }) {
  if (!toast) return null;
  const cls = toast.type === "error" ? "feedback-toast__cls admin-white-text admin-bg-surface admin-accent-surface" : toast.type === "success" ? "feedback-toast__cls--2 admin-white-text admin-bg-surface admin-accent-surface" : "feedback-toast__cls--3 admin-ink-surface admin-bg-surface admin-accent-surface";
  return <div className={`feedback-toast__panel admin-flat-shadow anim-pop ${cls}`}>{toast.message}</div>;
}

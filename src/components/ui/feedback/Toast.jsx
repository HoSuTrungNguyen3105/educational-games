
export function Toast({ toast }) {
  if (!toast) return null;
  const cls = toast.type === "error" ? "edu-bg-ticket edu-text-white" : toast.type === "success" ? "edu-bg-teal edu-text-white" : "edu-bg-ink edu-text-paper";
  return <div className={`edu-fixed edu-bottom-6 edu-left-1-2 edu-translate-x-1-2 edu-z-100 edu-px-5 edu-py-3 edu-rounded-2xl edu-shadow-lg edu-font-body edu-text-sm anim-pop ${cls}`}>{toast.message}</div>;
}

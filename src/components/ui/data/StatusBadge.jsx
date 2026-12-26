
export function StatusBadge({ status }) {
  const map = {
    published: { label: "Đã xuất bản", cls: "edu-bg-teal-15 edu-text-teal edu-border-teal-30" },
    draft: { label: "Bản nháp", cls: "edu-bg-gold-15 edu-text-8a6a10 edu-border-gold-40" },
  };
  const s = map[status] || map.draft;
  return <span className={`badge-status edu-text-11px edu-uppercase edu-px-2-5 edu-py-1 edu-rounded-full edu-border ${s.cls}`}>{s.label}</span>;
}

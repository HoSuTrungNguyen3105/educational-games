
export function StatusBadge({ status }) {
  const map = {
    published: { label: "Đã xuất bản", cls: "data-status-badge__cls admin-bg-surface admin-accent-surface" },
    draft: { label: "Bản nháp", cls: "data-status-badge__cls--2 admin-bg-surface admin-accent-surface" },
  };
  const s = map[status] || map.draft;
  return <span className={`data-status-badge__text admin-pill badge-status ${s.cls}`}>{s.label}</span>;
}

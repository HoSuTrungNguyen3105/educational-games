// TicketBadges.jsx — huy hiệu ưu tiên/trạng thái ticket dùng chung 2 trang ticket.
import { priorityLabel, statusLabel } from "./ticketShared.js";

export function PriorityBadge({ value }) {
  const cls =
    value === "high" ? "bg-ticket/10 text-ticket"
    : value === "low" ? "bg-ink/5 text-ink/60"
    : "bg-gold/15 text-[#8A6D1C]";
  return <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-mono ${cls}`}>{priorityLabel(value)}</span>;
}

export function StatusBadge({ value }) {
  const cls =
    value === "open" ? "bg-teal/10 text-teal"
    : value === "processing" ? "bg-gold/15 text-[#8A6D1C]"
    : value === "pending" ? "bg-ink/5 text-ink/60"
    : value === "done" ? "bg-[#2F9E44]/10 text-[#2F9E44]"
    : "bg-ink/5 text-ink/40";
  return <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-mono ${cls}`}>{statusLabel(value)}</span>;
}


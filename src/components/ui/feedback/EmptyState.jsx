import { Ticket } from "lucide-react";

export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="feedback-empty-state__layout admin-flex-row">
      <div className="feedback-empty-state__text float-slow">
        {icon ?? <Ticket />}
      </div>
      <h3 className="feedback-empty-state__subsection-title">{title}</h3>
      {subtitle && <p className="feedback-empty-state__text--2 admin-muted-text">{subtitle}</p>}
      {action}
    </div>
  );
}

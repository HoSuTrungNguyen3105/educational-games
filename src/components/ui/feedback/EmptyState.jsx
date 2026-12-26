import { Ticket } from "lucide-react";

export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="edu-flex edu-flex-col edu-items-center edu-justify-center edu-text-center edu-py-16 edu-px-6 edu-gap-3">
      <div className="edu-text-5xl float-slow edu-svg-w-12 edu-svg-h-12 edu-svg-mx-auto">
        {icon ?? <Ticket />}
      </div>
      <h3 className="edu-font-display edu-text-lg edu-text-ink">{title}</h3>
      {subtitle && <p className="edu-text-sm edu-text-8a7c63 edu-max-w-sm">{subtitle}</p>}
      {action}
    </div>
  );
}

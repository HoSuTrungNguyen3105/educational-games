import { StatCard } from "./StatCard.jsx";

export function StatGrid({ stats, className = "" }) {
  return (
    <div className={`edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-2 edu-sm-gap-3 ${className}`}>
      {stats.map((s) => (
        <StatCard key={s.label} {...s} />
      ))}
    </div>
  );
}

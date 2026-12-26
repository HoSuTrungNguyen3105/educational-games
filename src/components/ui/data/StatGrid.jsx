import { StatCard } from "./StatCard.jsx";

export function StatGrid({ stats, className = "" }) {
  return (
    <div className={`data-stat-grid__grid ${className}`}>
      {stats.map((s) => (
        <StatCard key={s.label} {...s} />
      ))}
    </div>
  );
}

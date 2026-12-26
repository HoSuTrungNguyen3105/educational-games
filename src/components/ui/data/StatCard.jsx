import { StampToken } from "../layout/StampToken.jsx";

export function StatCard({ icon, value, label, ring, className = "" }) {
  return (
    <div className={`data-stat-card__block note-card edu-stat-card ${className}`}>
      {ring ? (
        <StampToken icon={icon} ring={ring} size={36} fontSize={16} />
      ) : (
        <div className="edu-stat-icon">{icon}</div>
      )}
      <div className="edu-stat-value">{value}</div>
      <div className="edu-stat-label">{label}</div>
    </div>
  );
}

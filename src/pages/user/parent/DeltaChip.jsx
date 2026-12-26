export default function DeltaChip({ current, prev, suffix = "", invert = false }) {
  if (current == null || prev == null) return null;
  const diff = current - prev;
  if (diff === 0) return <span className="delta-chip__text">bằng tuần trước</span>;
  const good = invert ? diff < 0 : diff > 0;
  return (
    <span className={`delta-chip__text--2 ${good ? "delta-chip__text--3" : "delta-chip__text--4"}`}>
      {diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{suffix} so với tuần trước
    </span>
  );
}

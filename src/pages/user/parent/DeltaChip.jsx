export default function DeltaChip({ current, prev, suffix = "", invert = false }) {
  if (current == null || prev == null) return null;
  const diff = current - prev;
  if (diff === 0) return <span className="edu-text-11px edu-font-semibold edu-text-slate-400">bằng tuần trước</span>;
  const good = invert ? diff < 0 : diff > 0;
  return (
    <span className={`edu-text-11px edu-font-bold ${good ? "edu-text-emerald-600" : "edu-text-red-500"}`}>
      {diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{suffix} so với tuần trước
    </span>
  );
}

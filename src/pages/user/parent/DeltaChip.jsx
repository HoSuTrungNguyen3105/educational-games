export default function DeltaChip({ current, prev, suffix = "", invert = false }) {
  if (current == null || prev == null) return null;
  const diff = current - prev;
  if (diff === 0) return <span className="text-[11px] font-semibold text-slate-400">bằng tuần trước</span>;
  const good = invert ? diff < 0 : diff > 0;
  return (
    <span className={`text-[11px] font-bold ${good ? "text-emerald-600" : "text-red-500"}`}>
      {diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{suffix} so với tuần trước
    </span>
  );
}

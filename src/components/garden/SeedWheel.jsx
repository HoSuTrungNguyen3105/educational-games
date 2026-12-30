import { useMemo } from "react";
import PlantIcon from "./PlantIcon.jsx";

// Vòng quay hạt giống: mỗi ô rộng đúng tỉ lệ % admin set ở backend.
// Server quyết định cây trúng; vòng chỉ quay animation dừng đúng ô đó.
const SEGMENT_COLORS = [
  "#FDE68A", "#FBCFE8", "#BBF7D0", "#FED7AA", "#A7F3D0", "#F5D0FE",
  "#FECACA", "#BAE6FD", "#D9F99D", "#DDD6FE", "#FEF08A", "#E9D5FF",
];

export function wheelSegments(types) {
  let start = 0;
  return (types || [])
    .filter((t) => Number(t.spinChancePercent) > 0)
    .map((t, i) => {
      const chance = Number(t.spinChancePercent) || 0;
      const seg = { type: t, chance, start, center: start + chance * 1.8, color: SEGMENT_COLORS[i % SEGMENT_COLORS.length] };
      start += chance * 3.6;
      return seg;
    });
}

export default function SeedWheel({ types, rotation = 0, spinning = false }) {
  const segments = useMemo(() => wheelSegments(types), [types]);
  const gradient = segments.length
    ? `conic-gradient(${segments.map((s) => `${s.color} ${s.start}deg ${s.start + s.chance * 3.6}deg`).join(", ")})`
    : "#E7F6EC";
  return (
    <div className="relative mx-auto w-[min(78vw,340px)] aspect-square select-none" aria-label="Vòng quay hạt giống">
      <div className="absolute left-1/2 -top-1 z-10 -translate-x-1/2 text-2xl leading-none drop-shadow" aria-hidden="true">▼</div>
      <div
        className="absolute inset-0 rounded-full border-8 border-emerald-500 shadow-xl overflow-hidden"
        style={{
          background: gradient,
          transform: `rotate(${rotation}deg)`,
          transition: spinning ? "transform 4s cubic-bezier(0.12, 0.67, 0.1, 1)" : "none",
        }}
      >
        {segments.map((s) => {
          const rad = ((s.center - 90) * Math.PI) / 180;
          const r = s.chance >= 10 ? 36 : 39;
          return (
            <div
              key={s.type.id}
              className="absolute flex flex-col items-center -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${50 + Math.cos(rad) * r}%`, top: `${50 + Math.sin(rad) * r}%` }}
              title={`${s.type.name} · ${s.chance}% · ${s.type.seedPrice ?? 0} xu`}
            >
              <PlantIcon icon={s.type.icon || s.type.id} palette={s.type.palette} size={s.chance >= 7 ? 34 : 26} />
              <span className="text-[10px] font-extrabold text-emerald-900 bg-white/75 rounded-full px-1 leading-4">{s.chance}%</span>
            </div>
          );
        })}
      </div>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-white border-4 border-emerald-500 shadow flex items-center justify-center text-2xl" aria-hidden="true">🌱</div>
    </div>
  );
}

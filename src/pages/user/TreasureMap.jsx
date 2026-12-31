import { AlertTriangle, Check, Lock, Play } from "lucide-react";

/* Bản đồ kho báu: cuộn giấy da, biển, đảo cát và đường nét đứt nối các chặng. */
const ROW = 184; // chiều cao mỗi chặng (px)
const TOP = 96;  // chỗ cho thuyền xuất phát
const END = 150; // chỗ cho kho báu
const XS = [24, 74, 30, 78, 22, 70]; // vị trí ngang (%) để đường đi uốn lượn
const INK = "#5b3a10";

const ART = {
  palm: (
    <>
      <ellipse cx="32" cy="56" rx="24" ry="6" fill="#e9c77e" />
      <path d="M30 55q-1-18 6-31" fill="none" stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 24Q22 12 8 24q15-3 28 0Q30 6 14 6q15 6 22 18Q42 5 58 10q-14 3-22 14 14-7 24 6-12-7-24-6Z" fill="#3f9142" stroke="#2f7233" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
  shark: (
    <>
      <path d="M6 38q18-20 40-6l12-12-3 17 5 11-14-5Q26 54 6 38Z" fill="#4f87ad" />
      <path d="M26 27l8-15 6 17Z" fill="#3d7196" />
      <path d="M8 38q18 8 34 3-16 12-34-3Z" fill="#e8f4f8" />
      <circle cx="17" cy="35" r="2.2" fill="#14222e" />
    </>
  ),
  ship: (
    <>
      <path d="M31 6v36" stroke={INK} strokeWidth="3" />
      <path d="M34 10q18 10 16 26H34ZM28 14Q12 22 13 36h15Z" fill="#fff8e8" stroke="#b98d4f" strokeWidth="1.5" />
      <path d="M31 6l13 4-13 5Z" fill="#c0262d" />
      <path d="M7 42h50L47 55H17Z" fill="#8a4f1d" />
      <path d="M4 58q7-5 14 0t14 0 14 0 14 0" fill="none" stroke="#3b8fb5" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  mountain: (
    <>
      <path d="M4 52L24 18l12 20 8-12 16 26Z" fill="#a9743d" />
      <path d="M24 18l-7 12 6-2 4 4 4-3Z" fill="#fff8e8" />
    </>
  ),
  compass: (
    <>
      <circle cx="32" cy="32" r="24" fill="none" stroke="#9a6a2c" strokeWidth="1.5" strokeDasharray="2 4" />
      <path d="M32 4l6 22 22 6-22 6-6 22-6-22-22-6 22-6Z" fill="#c98a2e" stroke={INK} strokeWidth="1" />
      <path d="M32 4l6 22-6 6ZM60 32l-22 6-6-6ZM32 60l-6-22 6-6ZM4 32l22-6 6 6Z" fill={INK} opacity=".55" />
    </>
  ),
  chest: (
    <>
      <path d="M8 26C8 4 56 4 56 26Z" fill="#a8561a" stroke={INK} strokeWidth="2" />
      <rect x="8" y="26" width="48" height="28" rx="4" fill="#8a4314" stroke={INK} strokeWidth="2" />
      <path d="M8 27h48M19 12v42M45 12v42" stroke="#f5b93a" strokeWidth="4" />
      <rect x="26" y="22" width="12" height="14" rx="3" fill="#fde08a" stroke={INK} strokeWidth="2" />
    </>
  ),
};

function Art({ name, className = "", style }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`pointer-events-none ${className}`} style={style}>
      {ART[name]}
    </svg>
  );
}

/* Trục cuộn giấy ở đầu và cuối bản đồ */
function Roll() {
  const knob = "h-9 w-3 shrink-0 rounded-md bg-[#7a461b]";
  return (
    <div aria-hidden="true" className="relative z-20 flex items-center">
      <span className={knob} />
      <span className="h-7 flex-1 rounded-full shadow-lg"
        style={{ background: "linear-gradient(#c99551, #fbe7bb 35%, #e7bd76 65%, #a97433)" }} />
      <span className={knob} />
    </div>
  );
}

export default function TreasureMap({
  map, skills, activeSubject, masteredCount, currentIdx,
  statusMap, levelLabel, onPickSubject, onStart, showToast,
}) {
  const height = TOP + skills.length * ROW + END;
  const points = [
    [50, 56],
    ...skills.map((_, i) => [XS[i % XS.length], TOP + i * ROW + ROW / 2]),
    [50, TOP + skills.length * ROW + 50],
  ];
  const reached = currentIdx === -1 ? points.length : currentIdx + 1;
  const percent = skills.length ? Math.round((masteredCount / skills.length) * 100) : 0;

  return (
    <section aria-label="Bản đồ kho báu tri thức" className="mx-auto w-full max-w-3xl">
      <Roll />
      <div className="relative mx-3 sm:mx-5 -my-2 overflow-hidden border-x-4 border-[#b98544] px-3 pt-7 pb-6 sm:px-8"
        style={{
          background: "radial-gradient(ellipse at center, #fcebc0 45%, #f0d193 82%, #d4a45c 100%)",
          boxShadow: "inset 0 0 40px rgba(122,70,27,.45)",
        }}>
        <header className="text-center">
          <h2 className="font-display text-2xl sm:text-3xl" style={{ color: INK }}>Bản đồ kho báu tri thức</h2>
          <p className="mt-1 text-sm text-[#7c5a26]">
            {activeSubject
              ? `Môn ${activeSubject}: đã chinh phục ${masteredCount}/${skills.length} chặng (${percent}%)`
              : "Chọn môn để bắt đầu hải trình."}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {(map.subjects || []).map((sub) => (
              <button key={sub} type="button" onClick={() => onPickSubject(sub)}
                className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold ${activeSubject === sub
                  ? "border-[#5b3a10] bg-[#8a4f1d] text-white shadow" : "border-[#b98544] bg-[#fff6dc] text-[#6b4314] hover:bg-white"}`}>
                {sub}{map.placements?.[sub] ? ` · ${levelLabel[map.placements[sub].level] || ""}` : ""}
              </button>
            ))}
            {activeSubject && (
              <button type="button" onClick={() => onStart("placement", { subject: activeSubject })}
                className="rounded-full border-2 border-teal-800 bg-teal-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow">
                {map.placements?.[activeSubject] ? "Kiểm tra xếp lớp lại" : "Kiểm tra xếp lớp môn này"}
              </button>
            )}
          </div>
        </header>

        {skills.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#7c5a26]">Chưa có chặng nào. Ngân hàng câu hỏi môn này đang trống.</p>
        ) : (
          <ol className="relative mt-4" style={{ height }}>
            {/* đường đi: đỏ là đã qua, nâu nhạt là chưa tới */}
            <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
              {points.slice(1).map(([x, y], i) => {
                const [px, py] = points[i];
                const mid = (py + y) / 2;
                return (
                  <path key={i} d={`M${px} ${py}C${px} ${mid} ${x} ${mid} ${x} ${y}`} fill="none"
                    stroke={i < reached ? "#b4232a" : "#a98550"} strokeWidth={i < reached ? 4 : 3}
                    strokeDasharray="10 9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                );
              })}
            </svg>

            <Art name="ship" className="absolute left-1/2 top-0 w-20 -translate-x-1/2" />
            <Art name="compass" className="absolute right-0 top-0 w-16 sm:w-24 opacity-80" />

            {skills.map((sk, i) => {
              const st = statusMap[sk.status] || statusMap["not-started"];
              const done = sk.status === "mastered";
              const current = i === currentIdx;
              const locked = !done && !current && sk.status === "not-started";
              const x = XS[i % XS.length];
              const onLeft = x < 50;
              const y = TOP + i * ROW + ROW / 2;
              const decor = ["palm", "shark", "mountain", "ship"][i % 4];
              return (
                <li key={`${sk.subject}-${sk.skill}`}>
                  {/* trang trí nằm giữa hai chặng */}
                  <Art name={decor} className="absolute w-11 sm:w-16 opacity-90"
                    style={{ top: y + 54, [onLeft ? "right" : "left"]: "6%" }} />

                  {/* hòn đảo + nút chặng */}
                  <div className="absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: y }}>
                    <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute -inset-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)]">
                      <path d="M48 4C72 2 97 22 94 47s-6 46-36 48S8 86 6 60 22 6 48 4Z" fill="#9fd3d6" opacity=".7" />
                      <path d="M50 12C70 10 88 28 86 49S76 85 54 87 14 76 15 55 30 14 50 12Z" fill="#e9c77e" stroke="#b98544" strokeWidth="1.5" />
                    </svg>
                    {current && <span aria-hidden="true" className="absolute inset-3 rounded-full bg-amber-400 opacity-70 motion-safe:animate-ping" />}
                    <button type="button"
                      aria-label={locked ? `Chặng ${i + 1}: ${sk.skill}, đang khoá` : `Chặng ${i + 1}: ${sk.skill}, ${st.label}, bấm để luyện`}
                      onClick={() => locked
                        ? showToast?.(`Chặng ${i + 1} đang khoá, bé chinh phục chặng trước đã nhé!`, "error")
                        : onStart("practice", { skill: sk.skill, mode: sk.bottleneck ? "remediation" : "practice" })}
                      className={`absolute inset-3 flex items-center justify-center rounded-full border-4 shadow-lg transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-700 ${
                        done ? "border-emerald-700 bg-emerald-500 text-white"
                        : current ? "border-amber-600 bg-amber-300 text-amber-950"
                        : locked ? "border-[#a98f60] bg-[#d9c8a0] text-[#7d6640]"
                        : "border-sky-700 bg-sky-300 text-sky-950"}`}>
                      {done ? <Check className="h-8 w-8" strokeWidth={3.5} />
                        : locked ? <Lock className="h-7 w-7" />
                        : sk.bottleneck ? <AlertTriangle className="h-7 w-7" />
                        : <Play className="h-7 w-7" fill="currentColor" />}
                    </button>
                    {current && (
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-[#5b3a10] bg-[#b4232a] px-2 py-0.5 text-[11px] font-extrabold text-white shadow">
                        🏴‍☠️ Bé ở đây
                      </span>
                    )}
                  </div>

                  {/* bảng tên chặng */}
                  <div className="absolute -translate-y-1/2 rounded-xl border-2 border-[#b98544] bg-[#fff8e6]/95 px-3 py-2 shadow-md"
                    style={{
                      top: y, width: `min(16rem, calc(${onLeft ? 100 - x : x}% - 3.75rem))`,
                      [onLeft ? "left" : "right"]: `calc(${onLeft ? x : 100 - x}% + 3.75rem)`,
                    }}>
                    <p className="text-[11px] font-extrabold text-[#b4232a]">Chặng {i + 1}</p>
                    <h3 className="font-display text-sm leading-snug line-clamp-2 sm:text-base" style={{ color: INK }}>{sk.skill}</h3>
                    <p className="text-[11px] text-[#7c5a26]">
                      {st.label} · {sk.questionCount} câu{sk.grades?.length ? ` · Lớp ${sk.grades.join(", ")}` : ""}
                      {sk.dueCount ? ` · 📕 ${sk.dueCount} đến hạn` : ""}
                    </p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#b98544]/30">
                      <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${sk.mastery ?? 0}%` }} />
                    </div>
                    {!locked && sk.mastery != null && (
                      <p className="mt-0.5 text-[11px] text-[#7c5a26]">Thành thạo {sk.mastery}%, đúng {sk.accuracy}%</p>
                    )}
                  </div>
                </li>
              );
            })}

            <li className="absolute inset-x-0 flex flex-col items-center text-center" style={{ top: TOP + skills.length * ROW + 20 }}>
              <Art name="chest" className="w-24 drop-shadow-lg" />
              <span className="mt-1 rounded-full bg-[#8a4f1d] px-4 py-1.5 text-xs font-extrabold text-white shadow">
                {currentIdx === -1 ? "🎉 Bé đã tìm được kho báu!" : "Kho báu đang chờ bé ở cuối hải trình"}
              </span>
            </li>
          </ol>
        )}
      </div>
      <Roll />
    </section>
  );
}

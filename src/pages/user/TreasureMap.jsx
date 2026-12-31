import { AlertTriangle, Check, Lock, Play } from "lucide-react";

/* Bản đồ kho báu tri thức — full width, nền là ẢNH bản đồ riêng
 * (public/maps/learning-path-world.svg). Đường đi NGOẰN NGOÈO như bản đồ
 * kho báu: node so le uốn lượn qua rừng, núi tuyết, sa mạc, thành phố
 * sách, biển ngọc, đảo kho báu, nối bằng đường cong nét đứt, không xếp
 * hàng ngang thẳng. Chặng hiện tại có chấm nhấp nháy + nhân vật của bé. */
const MAP_BG = `${import.meta.env.BASE_URL}maps/learning-path-world.svg?v=20261231`;
const STEP_Y = 148, TOP = 118, BOTTOM = 168, INK = "#4a2f10";
/* Toạ độ waypoint ngoằn ngoèo (x % + lệch y): đường rẽ trái, vòng phải,
 * men qua từng khu vực như bản đồ kho báu, không bao giờ thẳng hàng. */
const WAYPOINT_X = [15, 37, 61, 85, 69, 45, 21, 38, 63, 86, 67, 42];
const WAYPOINT_DY = [0, -26, 18, -14, 26, -20, 12, -28, 20, -10, 24, -16];
const waypoint = (i) => ({ x: WAYPOINT_X[i % WAYPOINT_X.length], y: TOP + i * STEP_Y + WAYPOINT_DY[i % WAYPOINT_DY.length] });
/* Đường cong mượt qua mọi waypoint (Catmull-Rom -> Bezier). */
function smoothRoute(pts) {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x * 10} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = (p1.x + (p2.x - p0.x) / 6) * 10, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = (p2.x - (p3.x - p1.x) / 6) * 10, c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x * 10} ${p2.y}`;
  }
  return d;
}
const ART = {
  palm: (<><ellipse cx="32" cy="56" rx="24" ry="6" fill="#e9c77e" /><path d="M30 55q-1-18 6-31" fill="none" stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round" /><path d="M36 24Q22 12 8 24q15-3 28 0Q30 6 14 6q15 6 22 18Q42 5 58 10q-14 3-22 14 14-7 24 6-12-7-24-6Z" fill="#2f9e44" stroke="#237032" strokeWidth="2" /></>),
  pine: (<><path d="M32 4 48 30H39l11 16H38v12h-12V46H14l11-16h-9Z" fill="#1f7a3d" stroke="#14532d" strokeWidth="2" /><rect x="28" y="56" width="8" height="6" fill="#8a5a2b" /></>),
  tree: (<><rect x="29" y="38" width="6" height="20" rx="2" fill="#8a5a2b" /><circle cx="32" cy="26" r="20" fill="#37b24d" /><circle cx="18" cy="34" r="12" fill="#2f9e44" /><circle cx="46" cy="34" r="12" fill="#40c057" /><circle cx="26" cy="22" r="3" fill="#ff6b6b" /><circle cx="40" cy="30" r="3" fill="#ffd43b" /></>),
  mountain: (<><path d="M2 56 24 14l12 20 8-12 18 34Z" fill="#9775fa" stroke="#7048e8" strokeWidth="2" /><path d="M24 14l-8 13 7-3 4 5 5-4Z" fill="#fff" /></>),
  volcano: (<><path d="M8 56 26 22h12l18 34Z" fill="#e8590c" stroke="#a61e4d" strokeWidth="2" /><path d="M26 22q6 8 12 0l-3 12q-3-5-6 0Z" fill="#ffd43b" /><circle cx="32" cy="12" r="5" fill="#868e96" opacity=".7" /></>),
  house: (<><path d="M10 32 32 12l22 20Z" fill="#e03131" /><rect x="16" y="32" width="32" height="24" fill="#ffe8cc" stroke="#d9480f" strokeWidth="2" /><rect x="27" y="42" width="10" height="14" fill="#8a5a2b" /><rect x="19" y="37" width="7" height="7" fill="#74c0fc" /><rect x="39" y="37" width="7" height="7" fill="#74c0fc" /></>),
  castle: (<><rect x="14" y="26" width="36" height="32" fill="#ced4da" stroke="#868e96" strokeWidth="2" /><path d="M12 26h10v-8h6v8h8v-8h6v8h10v6H12Z" fill="#adb5bd" /><path d="M32 18V6l12 4-12 4" fill="#e03131" /><path d="M26 58v-12a6 6 0 0 1 12 0v12Z" fill="#5f3dc4" /></>),
  lighthouse: (<><path d="M24 58 28 18h8l4 40Z" fill="#fff" stroke="#e03131" strokeWidth="2" /><path d="M26 38h12l1 10H25ZM27 24h10l1 8H26Z" fill="#e03131" /><rect x="26" y="10" width="12" height="9" fill="#ffd43b" stroke="#f08c00" strokeWidth="2" /><path d="M38 14l18-6-4 12Z" fill="#fff3bf" opacity=".8" /></>),
  cactus: (<><path d="M28 58V18a6 6 0 0 1 12 0v40Z" fill="#2f9e44" stroke="#237032" strokeWidth="2" /><path d="M28 34H18a5 5 0 0 1-5-5V18M40 28h8a5 5 0 0 0 5-5v-8" fill="none" stroke="#2f9e44" strokeWidth="7" strokeLinecap="round" /><circle cx="34" cy="12" r="4" fill="#ff8fab" /></>),
  ship: (<><path d="M31 6v36" stroke={INK} strokeWidth="3" /><path d="M34 10q18 10 16 26H34ZM28 14Q12 22 13 36h15Z" fill="#fff8e8" stroke="#b98d4f" strokeWidth="1.5" /><path d="M31 6l13 4-13 5Z" fill="#e03131" /><path d="M7 42h50L47 55H17Z" fill="#8a4f1d" /><path d="M4 58q7-5 14 0t14 0 14 0 14 0" fill="none" stroke="#1971c2" strokeWidth="3" strokeLinecap="round" /></>),
  shark: (<><path d="M6 38q18-20 40-6l12-12-3 17 5 11-14-5Q26 54 6 38Z" fill="#4dabf7" /><path d="M26 27l8-15 6 17Z" fill="#1971c2" /><path d="M8 38q18 8 34 3-16 12-34-3Z" fill="#e7f5ff" /><circle cx="17" cy="35" r="2.2" fill="#14222e" /></>),
  whale: (<><path d="M6 40q10-22 34-18l14-10-2 14q8 8 2 16-16 14-48-2Z" fill="#748ffc" /><path d="M10 42q20 10 40 2-18 12-40-2Z" fill="#dbe4ff" /><circle cx="18" cy="36" r="2.4" fill="#14222e" /><path d="M30 20q-2-10 4-14M36 20q2-10 9-12" stroke="#74c0fc" strokeWidth="3" fill="none" strokeLinecap="round" /></>),
  compass: (<><circle cx="32" cy="32" r="24" fill="none" stroke="#9a6a2c" strokeWidth="1.5" strokeDasharray="2 4" /><path d="M32 4l6 22 22 6-22 6-6 22-6-22-22-6 22-6Z" fill="#fab005" stroke={INK} strokeWidth="1" /></>),
  chest: (<><path d="M8 26C8 4 56 4 56 26Z" fill="#a8561a" stroke={INK} strokeWidth="2" /><rect x="8" y="26" width="48" height="28" rx="4" fill="#8a4314" stroke={INK} strokeWidth="2" /><path d="M8 27h48M19 12v42M45 12v42" stroke="#ffd43b" strokeWidth="4" /><rect x="26" y="22" width="12" height="14" rx="3" fill="#ffe066" stroke={INK} strokeWidth="2" /></>),
  cloud: (<><ellipse cx="24" cy="40" rx="18" ry="11" fill="#fff" opacity=".92" /><ellipse cx="42" cy="34" rx="16" ry="13" fill="#fff" opacity=".92" /><ellipse cx="34" cy="44" rx="20" ry="9" fill="#e7f5ff" /></>),
};
function Art({ name, className = "", style }) {
  return <svg viewBox="0 0 64 64" aria-hidden="true" className={`pointer-events-none ${className}`} style={style}>{ART[name]}</svg>;
}
const REGIONS = ["🌲 Rừng Xanh", "🏔️ Núi Tuyết", "🏜️ Sa Mạc Vàng", "🏙️ Thành Phố Sách", "🌊 Biển Ngọc", "🏝️ Đảo Kho Báu"];

export default function TreasureMap({ map, skills, activeSubject, masteredCount, currentIdx, statusMap, levelLabel, onPickSubject, onStart, showToast, userGender }) {
  const points = skills.map((_, i) => waypoint(i));
  const height = TOP + Math.max(0, skills.length - 1) * STEP_Y + BOTTOM;
  const start = { x: 6, y: TOP - 64 };
  const last = points[points.length - 1] || start;
  const chest = { x: last.x < 50 ? Math.min(86, last.x + 26) : Math.max(14, last.x - 26), y: last.y + 132 };
  const route = [start, ...points, chest];
  const reached = currentIdx === -1 ? route.length : currentIdx + 1;
  const percent = skills.length ? Math.round((masteredCount / skills.length) * 100) : 0;

  return (
    <section aria-label="Bản đồ thế giới tri thức" className="w-full">
      <div className="relative w-full overflow-hidden rounded-[2rem] border-4 border-[#b98544] shadow-md"
        style={{ background: "linear-gradient(180deg,#a5d8ff 0%,#d0ebff 34%,#fff3bf 72%,#ffe8a3 100%)" }}>
        <header className="relative z-20 px-4 pt-5 sm:px-8 text-center">
          <h2 className="font-display text-2xl sm:text-3xl" style={{ color: INK }}>🗺️ Bản đồ thế giới tri thức</h2>
          <p className="mt-1 text-sm font-semibold text-[#7c5a26]">
            {activeSubject ? `Môn ${activeSubject}: đã chinh phục ${masteredCount}/${skills.length} chặng (${percent}%) — bấm vào chặng đang sáng để luyện ngay!` : "Chọn môn để bắt đầu hải trình."}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {(map.subjects || []).map((sub) => (
              <button key={sub} type="button" onClick={() => onPickSubject(sub)}
                className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold ${activeSubject === sub ? "border-[#5b3a10] bg-[#8a4f1d] text-white shadow" : "border-[#b98544] bg-[#fff6dc]/95 text-[#6b4314] hover:bg-white"}`}>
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
          <p className="relative z-10 py-14 text-center text-sm font-semibold text-[#7c5a26]">Chưa có chặng nào. Ngân hàng câu hỏi môn này đang trống.</p>
        ) : (
          <div>
            <div className="relative w-full" style={{ height, backgroundImage: `url(${MAP_BG})`, backgroundSize: "100% auto", backgroundRepeat: "repeat-y", backgroundPosition: "top center" }}>
              <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none">
                <path d={smoothRoute(route)} fill="none" stroke="#fff8e6" strokeWidth="12" strokeDasharray="14 11" strokeLinecap="round" opacity=".9" vectorEffect="non-scaling-stroke" />
                <path d={smoothRoute(route.slice(0, reached + 1))} fill="none" stroke="#e03131" strokeWidth="6.5" strokeDasharray="14 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={smoothRoute(route.slice(reached))} fill="none" stroke="#8a6a35" strokeWidth="5.5" strokeDasharray="14 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                {/* Dấu X kho báu cuối đường như bản đồ kho báu */}
                <g stroke="#e03131" strokeWidth="9" strokeLinecap="round">
                  <path d={`M${chest.x * 10 - 20} ${chest.y - 58} L${chest.x * 10 + 20} ${chest.y - 18}`} />
                  <path d={`M${chest.x * 10 + 20} ${chest.y - 58} L${chest.x * 10 - 20} ${chest.y - 18}`} />
                </g>
              </svg>

              {REGIONS.map((name, ri) => {
                const at = points[Math.min(points.length - 1, Math.floor((ri * Math.max(1, points.length)) / REGIONS.length))] || start;
                return (
                  <span key={name} aria-hidden="true" className="absolute z-[5] -translate-x-1/2 whitespace-nowrap rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-extrabold text-[#6b4314] shadow-sm"
                    style={{ left: `${at.x < 50 ? Math.min(88, at.x + 24) : Math.max(12, at.x - 24)}%`, top: at.y - 66 }}>{name}</span>
                );
              })}
                            <Art name="compass" className="absolute right-3 top-1 z-[6] w-16 sm:w-20 opacity-90" />
              <Art name="ship" className="absolute z-[6] w-16 -translate-x-1/2 -translate-y-1/2" style={{ left: `${start.x}%`, top: start.y - 34 }} />

              <ol>
                {skills.map((sk, i) => {
                  const st = statusMap[sk.status] || statusMap["not-started"];
                  const done = sk.status === "mastered", current = i === currentIdx;
                  const locked = !done && !current && sk.status === "not-started";
                  const { x, y } = points[i];
                  const labelRight = x < 52;
                  return (
                    <li key={`${sk.subject}-${sk.skill}`}>
                      <div className="absolute z-10 h-20 w-20 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: y }}>
                        <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute -inset-2.5 h-[calc(100%+1.25rem)] w-[calc(100%+1.25rem)]">
                          <path d="M48 4C72 2 97 22 94 47s-6 46-36 48S8 86 6 60 22 6 48 4Z" fill="#74c0fc" opacity=".65" />
                          <path d="M50 12C70 10 88 28 86 49S76 85 54 87 14 76 15 55 30 14 50 12Z" fill="#ffe8a3" stroke="#b98544" strokeWidth="1.5" />
                        </svg>
                        {current && (<>
                          <span aria-hidden="true" data-testid="current-stage-ping" className="absolute -inset-3 rounded-full bg-red-500 opacity-60 motion-safe:animate-ping" />
                          <span aria-hidden="true" className="absolute -inset-1 rounded-full border-4 border-red-500 motion-safe:animate-pulse" />
                          <span aria-hidden="true" data-testid="current-stage-dot" className="absolute -right-1 -top-1 z-20 h-5 w-5 rounded-full border-[3px] border-white bg-red-600 shadow-lg motion-safe:animate-pulse" />
                          <img aria-hidden="true" alt="" src={`${import.meta.env.BASE_URL}avatars/gender-${userGender === "female" || userGender === "girl" ? "girl" : "boy"}.svg?v=20261229`}
                            className="absolute -top-14 left-1/2 z-20 h-12 w-12 -translate-x-1/2 rounded-full border-[3px] border-white bg-white/90 shadow-xl motion-safe:animate-bounce" />
                        </>)}
                        <button type="button"
                          aria-label={locked ? `Chặng ${i + 1}: ${sk.skill}, đang khoá` : `Chặng ${i + 1}: ${sk.skill}, ${st.label}, bấm để luyện`}
                          onClick={() => locked ? showToast?.(`Chặng ${i + 1} đang khoá, bé chinh phục chặng trước đã nhé!`, "error")
                            : onStart("practice", { skill: sk.skill, mode: sk.bottleneck ? "remediation" : "practice" })}
                          className={`absolute inset-2 flex items-center justify-center rounded-full border-4 shadow-lg transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-700 ${
                            done ? "border-emerald-700 bg-emerald-500 text-white" : current ? "border-amber-600 bg-amber-300 text-amber-950"
                            : locked ? "border-[#a98f60] bg-[#e6d7b4] text-[#7d6640]" : "border-sky-700 bg-sky-300 text-sky-950"}`}>
                          {done ? <Check className="h-7 w-7" strokeWidth={3.5} /> : locked ? <Lock className="h-6 w-6" />
                            : sk.bottleneck ? <AlertTriangle className="h-6 w-6" /> : <Play className="h-6 w-6" fill="currentColor" />}
                        </button>
                        {current && <span className="absolute -top-[4.7rem] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-[#5b3a10] bg-[#e03131] px-2 py-0.5 text-[11px] font-extrabold text-white shadow">🏴‍☠️ Bé ở đây</span>}
                      </div>
                      <div className="absolute z-10 w-36 sm:w-44 rounded-xl border-2 border-[#b98544] bg-[#fff8e6]/95 px-3 py-2 text-center shadow-md"
                        style={{ left: `${x}%`, top: y, transform: labelRight ? "translate(3.4rem,-50%)" : "translate(calc(-100% - 3.4rem),-50%)" }}>
                        <p className="text-[11px] font-extrabold text-[#e03131]">CHẶNG {i + 1}</p>
                        <h3 className="font-display text-sm leading-snug line-clamp-2" style={{ color: INK }}>{sk.skill}</h3>
                        <p className="text-[11px] font-semibold text-[#7c5a26]">
                          {st.label} · {sk.questionCount} câu{sk.grades?.length ? ` · Lớp ${sk.grades.join(", ")}` : ""}{sk.dueCount ? ` · 📕 ${sk.dueCount} đến hạn` : ""}
                        </p>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#b98544]/30">
                          <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${sk.mastery ?? 0}%` }} />
                        </div>
                        {!locked && sk.mastery != null && <p className="mt-0.5 text-[11px] text-[#7c5a26]">Thành thạo {sk.mastery}%, đúng {sk.accuracy}%</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="absolute z-10 flex -translate-x-1/2 flex-col items-center text-center" style={{ left: `${chest.x}%`, top: chest.y - 34 }}>
                <Art name="chest" className="w-20 drop-shadow-lg" />
                <span className="mt-1 whitespace-nowrap rounded-full bg-[#8a4f1d] px-4 py-1.5 text-xs font-extrabold text-white shadow">
                  {currentIdx === -1 ? "🎉 Bé đã tìm được kho báu!" : "Kho báu đang chờ bé ở cuối hải trình"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

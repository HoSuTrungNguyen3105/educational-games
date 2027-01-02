import { AlertTriangle, Check, Lock, Play } from "lucide-react";

/* Bản đồ kho báu tri thức — ẢNH AI NGANG landscape learning-path-world-v3.svg
 * phủ TOÀN BỘ khung ngang full width (backgroundSize cover, no-repeat),
 * KHÔNG cột dọc giữa, node/đường/nhãn nằm hết TRÊN ảnh. Đường NGOẰN NGOÈO
 * lượn trái-phải qua sông bằng cầu, xuống hàng dưới như bản đồ kho báu.
 * Chặng hiện tại có chấm nhấp nháy + nhân vật của bé. */
const INK = "#4a2f10";
/* Waypoint theo % khung ngang: hàng lượn snake so le, lệch y từng node. */
const WAYPOINT_DY = [0, -4, 3, -3, 4, -4, 2, -5, 3, -2, 5, -3, 4, -4];
function layoutPoints(n) {
  const cols = n <= 4 ? Math.max(1, n) : 5;
  const rows = Math.max(1, Math.ceil(n / cols));
  const pts = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols), colInRow = i % cols;
    const col = row % 2 ? cols - 1 - colInRow : colInRow;
    const x = cols === 1 ? 50 : 13 + (col * 74) / (cols - 1);
    const y = rows === 1 ? 46 + WAYPOINT_DY[i % WAYPOINT_DY.length]
      : 16 + (row * 62) / (rows - 1) + WAYPOINT_DY[i % WAYPOINT_DY.length] * 0.7;
    return { x, y };
  });
  return { pts, rows };
}
/* Đường cong mượt qua mọi waypoint (Catmull-Rom -> Bezier). */
function smoothRoute(pts) {
  if (pts.length < 2) return "";
  let d = `M${pts[0].x * 10} ${pts[0].y * 10}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = (p1.x + (p2.x - p0.x) / 6) * 10, c1y = (p1.y + (p2.y - p0.y) / 6) * 10;
    const c2x = (p2.x - (p3.x - p1.x) / 6) * 10, c2y = (p2.y - (p3.y - p1.y) / 6) * 10;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x * 10} ${p2.y * 10}`;
  }
  return d;
}
/* Khu vực tương ứng theo môn học: mỗi vùng một cảnh 2D riêng (màu đất,
 * đồ trang trí, ký hiệu môn), đường đi qua sông/cầu/núi/rừng/biển. */
const Z = (name, glyph) => ({ name, glyph });
const SUBJECT_ZONES = [
  { match: /toán/i, zones: [
    Z("🔢 Thung Lũng Số", "1 2 3"),
    Z("🌉 Cầu Phép Tính", "+ − × ÷"),
    Z("🔺 Núi Hình Học", "△ ○ □"),
    Z("🍕 Rừng Phân Số", "½ ¼ ¾"),
    Z("📏 Hồ Đo Lường", "cm kg ℓ"),
    Z("🏙️ Thành Phố Logic", "? ! ="),
    Z("🏝️ Đảo Kho Báu Toán", "★ 100"),
  ]},
  { match: /tiếng việt|ngữ văn|văn/i, zones: [
    Z("🌲 Rừng Chữ Cái", "a ă â b"),
    Z("🌊 Sông Thơ", "thơ ca"),
    Z("🏡 Làng Sách", "truyện"),
    Z("🏔️ Núi Chính Tả", "s x d gi"),
    Z("🌾 Đồng Truyện Kể", "kể chuyện"),
    Z("🏙️ Thành Phố Văn Hay", "văn hay"),
    Z("🏝️ Đảo Kho Báu Chữ", "★ A+"),
  ]},
  { match: /tiếng anh|english/i, zones: [
    Z("⚓ Cảng ABC", "A B C"),
    Z("🏙️ Phố Từ Vựng", "cat dog"),
    Z("🌉 Cầu Hội Thoại", "Hello!"),
    Z("🏔️ Núi Ngữ Pháp", "is are"),
    Z("🌊 Biển Nghe Nói", "listen"),
    Z("🎡 Thành Phố Hello", "Hi! Bye!"),
    Z("🏝️ Đảo Kho Báu Anh", "★ Star"),
  ]},
  { match: /khoa học|tự nhiên/i, zones: [
    Z("🌲 Rừng Sinh Thái", "🌿 🦋"),
    Z("🌋 Núi Lửa Thí Nghiệm", "🧪 🔥"),
    Z("🌊 Sông Nước", "💧 🌧"),
    Z("☀️ Đồng Năng Lượng", "☀ ⚡"),
    Z("🌊 Biển Sinh Vật", "🐠 🐙"),
    Z("🚀 Trạm Vũ Trụ", "★ ☾"),
    Z("🏝️ Đảo Kho Báu Khoa Học", "★ 🔭"),
  ]},
  { match: /địa|lịch sử|xã hội/i, zones: [
    Z("🌾 Đồng Bằng", "🌾 🏡"),
    Z("🌊 Sông Lớn", "🌉 ⛵"),
    Z("🏔️ Núi Cao", "🏔 🌲"),
    Z("🏜️ Sa Mạc Vàng", "☀ 🐪"),
    Z("🏙️ Thành Phố", "🏙 🚗"),
    Z("🌊 Biển Đảo", "🏝 🐠"),
    Z("🏝️ Đảo Kho Báu", "★ 🗺"),
  ]},
];
const GENERIC_ZONES = SUBJECT_ZONES[4].zones;
const zonesForSubject = (sub) => (SUBJECT_ZONES.find((g) => g.match.test(sub || "")) || {}).zones || GENERIC_ZONES;
const STAGES_PER_ZONE = 3;

export default function TreasureMap({ map, skills, activeSubject, masteredCount, currentIdx, statusMap, levelLabel, onPickSubject, onStart, showToast, userGender }) {
  const { pts: points, rows } = layoutPoints(skills.length);
  const start = { x: 5, y: points[0] ? Math.max(10, points[0].y - 8) : 40 };
  const last = points[points.length - 1] || start;
  const chest = { x: Math.min(93, last.x + 9), y: Math.min(88, last.y + 10) };
  const route = [start, ...points, chest];
  const reached = currentIdx === -1 ? route.length : currentIdx + 1;
  const percent = skills.length ? Math.round((masteredCount / skills.length) * 100) : 0;
  const subjectZones = zonesForSubject(activeSubject);
  const zoneCount = Math.max(1, Math.ceil(skills.length / STAGES_PER_ZONE));
  /* Khung NGANG landscape: 1 hàng 16/7, nhiều hàng cao dần nhưng vẫn ngang. */
  const aspect = rows <= 1 ? "16 / 7" : rows === 2 ? "16 / 9" : rows === 3 ? "16 / 11" : "4 / 3";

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
                className="rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold text-white shadow" style={{ backgroundColor: "#0d9488", borderColor: "#115e59", color: "#fff" }}>
                {map.placements?.[activeSubject] ? "Kiểm tra xếp lớp lại" : "Kiểm tra xếp lớp môn này"}
              </button>
            )}
          </div>
        </header>

        {skills.length === 0 ? (
          <p className="relative z-10 py-14 text-center text-sm font-semibold text-[#7c5a26]">Chưa có chặng nào. Ngân hàng câu hỏi môn này đang trống.</p>
        ) : (
          <div className="overflow-x-auto">
            {/* Ảnh NGANG phủ toàn khung, mobile cuộn ngang giữ node trên ảnh */}
            <div data-testid="learning-map-landscape" className="relative w-full min-w-[860px]"
              style={{ aspectRatio: aspect, backgroundImage: `url(${import.meta.env.BASE_URL}maps/learning-path-world-v3.svg)`,
                backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}>
              {/* Nhãn khu vực theo môn học, rải ngang trên ảnh */}
              {Array.from({ length: Math.min(zoneCount, subjectZones.length) }, (_, zi) => {
                const zone = subjectZones[zi];
                const zx = zoneCount === 1 ? 50 : 10 + (zi * 80) / Math.max(1, Math.min(zoneCount, subjectZones.length) - 1);
                return (
                  <span key={zi} aria-hidden="true" className="absolute top-3 z-[5] -translate-x-1/2 whitespace-nowrap rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-[#6b4314] shadow" style={{ left: `${zx}%` }}>
                    {zone.name} <span className="opacity-60">{zone.glyph}</span>
                  </span>
                );
              })}
              <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 1000 1000" preserveAspectRatio="none">
                <path d={smoothRoute(route)} fill="none" stroke="#fff8e6" strokeWidth="12" strokeDasharray="14 11" strokeLinecap="round" opacity=".9" vectorEffect="non-scaling-stroke" />
                <path d={smoothRoute(route.slice(0, reached + 1))} fill="none" stroke="#e03131" strokeWidth="6.5" strokeDasharray="14 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={smoothRoute(route.slice(reached))} fill="none" stroke="#8a6a35" strokeWidth="5.5" strokeDasharray="14 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <g stroke="#e03131" strokeWidth="9" strokeLinecap="round">
                  <path d={`M${chest.x * 10 - 20} ${chest.y * 10 - 58} L${chest.x * 10 + 20} ${chest.y * 10 - 18}`} />
                  <path d={`M${chest.x * 10 + 20} ${chest.y * 10 - 58} L${chest.x * 10 - 20} ${chest.y * 10 - 18}`} />
                </g>
              </svg>
              <span aria-hidden="true" className="absolute z-[6] -translate-x-1/2 -translate-y-1/2 text-4xl drop-shadow" style={{ left: `${start.x}%`, top: `${start.y}%` }}>⛵</span>

              <ol>
                {skills.map((sk, i) => {
                  const st = statusMap[sk.status] || statusMap["not-started"];
                  const done = sk.status === "mastered", current = i === currentIdx;
                  const locked = !done && !current && sk.status === "not-started";
                  const { x, y } = points[i];
                  const labelRight = x < 52;
                  return (
                    <li key={`${sk.subject}-${sk.skill}`}>
                      <div className="absolute z-10 h-20 w-20 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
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
                        style={{ left: `${x}%`, top: `${y}%`, transform: labelRight ? "translate(3.4rem,-50%)" : "translate(calc(-100% - 3.4rem),-50%)" }}>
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

              <div className="absolute z-10 flex -translate-x-1/2 flex-col items-center text-center" style={{ left: `${chest.x}%`, top: `${chest.y}%` }}>
                <span aria-hidden="true" className="text-5xl drop-shadow-lg">🧰</span>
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

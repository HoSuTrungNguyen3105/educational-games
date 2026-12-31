import { AlertTriangle, Check, Lock, Play } from "lucide-react";

/* Bản đồ kho báu tri thức — full width, MỘT ẢNH AI liền mạch duy nhất learning-path-world-v2.svg phủ toàn
 * bản đồ KHÔNG lặp/trải dài: làng sách -> qua sông bằng cầu -> ruộng bậc
 * thang -> núi tuyết/khoa học -> sa mạc -> thành phố sách/cảng -> đảo kho
 * báu. Khu vực theo MÔN HỌC trong cùng ảnh, nhãn vùng đổi theo môn.
 * Đường đi NGOẰN NGOÈO qua sông rồi lượn trái-phải xuống dưới.
 * Chặng hiện tại có chấm nhấp nháy + nhân vật của bé. */
const STEP_Y = 168, TOP = 118, BOTTOM = 180, INK = "#4a2f10";
/* Toạ độ waypoint ngoằn ngoèo (x % + lệch y): đường rẽ trái, vòng phải,
 * men qua từng khu vực như bản đồ kho báu, không bao giờ thẳng hàng. */
const WAYPOINT_X = [13, 46, 80, 54, 22, 57, 87, 60, 28, 14, 49, 83, 56, 24];
const WAYPOINT_DY = [0, -34, 22, -18, 30, -26, 16, -36, 24, -12, 32, -20, 18, -28];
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
/* Nhãn khu vực tương ứng theo môn học trên cùng một ảnh liền mạch. */
const Z = (name, bg, art, glyph) => ({ name, bg, art, glyph });
const SUBJECT_ZONES = [
  { match: /toán/i, zones: [
    Z("🔢 Thung Lũng Số", "linear-gradient(160deg,#d3f9d8,#8ce99a 55%,#69db7c)", ["tree","pine"], "1 2 3"),
    Z("🌉 Cầu Phép Tính", "linear-gradient(160deg,#d0ebff,#74c0fc 55%,#4dabf7)", ["ship","cloud"], "+ − × ÷"),
    Z("🔺 Núi Hình Học", "linear-gradient(160deg,#e5dbff,#b197fc 55%,#9775fa)", ["mountain","pine"], "△ ○ □"),
    Z("🍕 Rừng Phân Số", "linear-gradient(160deg,#fff3bf,#ffd43b 55%,#fab005)", ["tree","cactus"], "½ ¼ ¾"),
    Z("📏 Hồ Đo Lường", "linear-gradient(160deg,#c5f6fa,#66d9e8 55%,#3bc9db)", ["whale","lighthouse"], "cm kg ℓ"),
    Z("🏙️ Thành Phố Logic", "linear-gradient(160deg,#ffe8cc,#ffa94d 55%,#fd7e14)", ["house","castle"], "? ! ="),
    Z("🏝️ Đảo Kho Báu Toán", "linear-gradient(160deg,#fff0f6,#faa2c1 55%,#f06595)", ["palm","chest"], "★ 100"),
  ]},
  { match: /tiếng việt|ngữ văn|văn/i, zones: [
    Z("🌲 Rừng Chữ Cái", "linear-gradient(160deg,#d3f9d8,#8ce99a 55%,#51cf66)", ["tree","pine"], "a ă â b"),
    Z("🌊 Sông Thơ", "linear-gradient(160deg,#d0ebff,#74c0fc 55%,#339af0)", ["ship","cloud"], "thơ ca"),
    Z("🏡 Làng Sách", "linear-gradient(160deg,#ffe8cc,#ffc078 55%,#ff922b)", ["house","tree"], "truyện"),
    Z("🏔️ Núi Chính Tả", "linear-gradient(160deg,#e5dbff,#b197fc 55%,#845ef7)", ["mountain","pine"], "s x d gi"),
    Z("🌾 Đồng Truyện Kể", "linear-gradient(160deg,#fff3bf,#ffe066 55%,#fcc419)", ["cactus","tree"], "kể chuyện"),
    Z("🏙️ Thành Phố Văn Hay", "linear-gradient(160deg,#ffe3e3,#ffa8a8 55%,#ff6b6b)", ["castle","house"], "văn hay"),
    Z("🏝️ Đảo Kho Báu Chữ", "linear-gradient(160deg,#e6fcf5,#63e6be 55%,#20c997)", ["palm","chest"], "★ A+"),
  ]},
  { match: /tiếng anh|english/i, zones: [
    Z("⚓ Cảng ABC", "linear-gradient(160deg,#d0ebff,#74c0fc 55%,#228be6)", ["ship","lighthouse"], "A B C"),
    Z("🏙️ Phố Từ Vựng", "linear-gradient(160deg,#ffe8cc,#ffa94d 55%,#f76707)", ["house","castle"], "cat dog"),
    Z("🌉 Cầu Hội Thoại", "linear-gradient(160deg,#d3f9d8,#69db7c 55%,#37b24d)", ["cloud","tree"], "Hello!"),
    Z("🏔️ Núi Ngữ Pháp", "linear-gradient(160deg,#e5dbff,#9775fa 55%,#7048e8)", ["mountain","pine"], "is are"),
    Z("🌊 Biển Nghe Nói", "linear-gradient(160deg,#c5f6fa,#4dd0e1 55%,#15aabf)", ["whale","shark"], "listen"),
    Z("🎡 Thành Phố Hello", "linear-gradient(160deg,#fff0f6,#f783ac 55%,#e64980)", ["castle","house"], "Hi! Bye!"),
    Z("🏝️ Đảo Kho Báu Anh", "linear-gradient(160deg,#fff3bf,#ffd43b 55%,#f08c00)", ["palm","chest"], "★ Star"),
  ]},
  { match: /khoa học|tự nhiên/i, zones: [
    Z("🌲 Rừng Sinh Thái", "linear-gradient(160deg,#d3f9d8,#51cf66 55%,#2f9e44)", ["tree","pine"], "🌿 🦋"),
    Z("🌋 Núi Lửa Thí Nghiệm", "linear-gradient(160deg,#ffe3e3,#ff8787 55%,#e03131)", ["volcano","mountain"], "🧪 🔥"),
    Z("🌊 Sông Nước", "linear-gradient(160deg,#d0ebff,#4dabf7 55%,#1971c2)", ["ship","whale"], "💧 🌧"),
    Z("☀️ Đồng Năng Lượng", "linear-gradient(160deg,#fff3bf,#ffd43b 55%,#f59f00)", ["cactus","cloud"], "☀ ⚡"),
    Z("🌊 Biển Sinh Vật", "linear-gradient(160deg,#c5f6fa,#3bc9db 55%,#1098ad)", ["shark","whale"], "🐠 🐙"),
    Z("🚀 Trạm Vũ Trụ", "linear-gradient(160deg,#dbe4ff,#748ffc 55%,#4263eb)", ["castle","cloud"], "★ ☾"),
    Z("🏝️ Đảo Kho Báu Khoa Học", "linear-gradient(160deg,#e6fcf5,#38d9a9 55%,#0ca678)", ["palm","chest"], "★ 🔭"),
  ]},
  { match: /địa|lịch sử|xã hội/i, zones: [
    Z("🌾 Đồng Bằng", "linear-gradient(160deg,#e9fac8,#a9e34b 55%,#82c91e)", ["tree","house"], "🌾 🏡"),
    Z("🌊 Sông Lớn", "linear-gradient(160deg,#d0ebff,#74c0fc 55%,#1c7ed6)", ["ship","cloud"], "🌉 ⛵"),
    Z("🏔️ Núi Cao", "linear-gradient(160deg,#e5dbff,#b197fc 55%,#7950f2)", ["mountain","pine"], "🏔 🌲"),
    Z("🏜️ Sa Mạc Vàng", "linear-gradient(160deg,#fff3bf,#ffd43b 55%,#e67700)", ["cactus","palm"], "☀ 🐪"),
    Z("🏙️ Thành Phố", "linear-gradient(160deg,#ffe8cc,#ffa94d 55%,#e8590c)", ["house","castle"], "🏙 🚗"),
    Z("🌊 Biển Đảo", "linear-gradient(160deg,#c5f6fa,#22b8cf 55%,#0b7285)", ["lighthouse","shark"], "🏝 🐠"),
    Z("🏝️ Đảo Kho Báu", "linear-gradient(160deg,#fff0f6,#faa2c1 55%,#d6336c)", ["palm","chest"], "★ 🗺"),
  ]},
];
const GENERIC_ZONES = SUBJECT_ZONES[4].zones;
const zonesForSubject = (sub) => (SUBJECT_ZONES.find((g) => g.match.test(sub || "")) || {}).zones || GENERIC_ZONES;
const STAGES_PER_ZONE = 3;

export default function TreasureMap({ map, skills, activeSubject, masteredCount, currentIdx, statusMap, levelLabel, onPickSubject, onStart, showToast, userGender }) {
  const points = skills.map((_, i) => waypoint(i));
  const height = TOP + Math.max(0, skills.length - 1) * STEP_Y + BOTTOM;
  const start = { x: 6, y: TOP - 64 };
  const last = points[points.length - 1] || start;
  const chest = { x: 82, y: height - 70 };
  const route = [start, ...points, chest];
  const reached = currentIdx === -1 ? route.length : currentIdx + 1;
  const percent = skills.length ? Math.round((masteredCount / skills.length) * 100) : 0;
  const subjectZones = zonesForSubject(activeSubject);
  const zoneCount = Math.max(1, Math.ceil(skills.length / STAGES_PER_ZONE));
  const zoneOf = (i) => subjectZones[Math.min(subjectZones.length - 1, Math.floor(i / STAGES_PER_ZONE))];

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
            <div className="relative w-full" style={{ height, backgroundImage: `url(${import.meta.env.BASE_URL}maps/learning-path-world-v2.svg)`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", backgroundPosition: "center" }}>
              {/* Nhãn vùng theo môn trên một ảnh liền mạch, không lặp nền */}
              {Array.from({ length: zoneCount }, (_, zi) => {
                const zone = subjectZones[Math.min(subjectZones.length - 1, zi)];
                const top = zi === 0 ? 0 : TOP + (zi * STAGES_PER_ZONE - 0.5) * STEP_Y - 40;
                const bandH = (zi === zoneCount - 1 ? height : TOP + ((zi + 1) * STAGES_PER_ZONE - 0.5) * STEP_Y - 40) - top;
                return (
                  <div key={zi} aria-hidden="true" className="absolute left-0 w-full" style={{ top, height: bandH }}>
                    <span className="absolute left-3 top-9 z-[5] whitespace-nowrap rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-[#6b4314] shadow">{zone.name}</span>
                    <span className="absolute right-4 top-12 select-none text-3xl font-extrabold text-white/50">{zone.glyph}</span>
                  </div>
                );
              })}
              <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none">
                {/* Đường NGOẰN NGOÈO qua sông bằng cầu rồi lượn trái-phải xuống dưới */}
                <path d={smoothRoute(route)} fill="none" stroke="#fff8e6" strokeWidth="12" strokeDasharray="14 11" strokeLinecap="round" opacity=".9" vectorEffect="non-scaling-stroke" />
                <path d={smoothRoute(route.slice(0, reached + 1))} fill="none" stroke="#e03131" strokeWidth="6.5" strokeDasharray="14 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path d={smoothRoute(route.slice(reached))} fill="none" stroke="#8a6a35" strokeWidth="5.5" strokeDasharray="14 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                {/* Dấu X kho báu cuối đường như bản đồ kho báu */}
                <g stroke="#e03131" strokeWidth="9" strokeLinecap="round">
                  <path d={`M${chest.x * 10 - 20} ${chest.y - 58} L${chest.x * 10 + 20} ${chest.y - 18}`} />
                  <path d={`M${chest.x * 10 + 20} ${chest.y - 58} L${chest.x * 10 - 20} ${chest.y - 18}`} />
                </g>
              </svg>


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
